"""Competition-first highlights from curated YouTube channel RSS.

No paid YouTube API, no video scraping or rehosting. A video is accepted only
after a completed fixture, matching both clubs, competition (when stated), and
a plausible publication date. Approved organizer channels outrank broadcasters.
Admin-reviewed additional channels can be enabled with HIGHLIGHTS_CHANNELS_JSON.
Visitors only read PostgreSQL snapshots. No user-triggered YouTube searches.
"""
import json
import logging
import os
import re
import unicodedata
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from xml.etree import ElementTree as ET

import httpx
from sqlalchemy import case, select
from .db import session_scope
from .ingest import upsert
from .models import Fixture, SportSnapshot, Team, utcnow

log = logging.getLogger("latente.youtube")
YOUTUBE_ID = re.compile(r"^[A-Za-z0-9_-]{11}$")
CHANNEL_ID = re.compile(r"^UC[A-Za-z0-9_-]{22}$")
ATOM = "{http://www.w3.org/2005/Atom}"
YT = "{http://www.youtube.com/xml/schemas/2015}"
FINISHED = frozenset({"FT", "AET", "PEN"})
INTERNATIONAL_CUPS = frozenset({2, 3, 848, 13, 11, 16})
PRIORITY_LEAGUES = frozenset({
    128, 129, 130, 134, 13, 11, 253, 39, 140, 135, 78, 61, 2, 3,
    1, 16,
    848, 94, 88, 71, 72, 239, 265, 268, 242, 281, 250, 262, 4, 9, 45,
})
ARGENTINA = frozenset({128, 129, 130, 134})
EUROPE = frozenset({39, 140, 135, 78, 61, 2, 3, 848, 94, 88, 45})
AMERICAS = PRIORITY_LEAGUES - ARGENTINA - EUROPE - {253}
HIGHLIGHT_WORDS = re.compile(
    r"\b(highlights?|resumen(?:es)?|goles|goals|todos los goles|"
    r"all goals|match highlights|full highlights|mejores momentos|"
    r"melhores momentos|resumo(?:s)?|gols)\b", re.I)
INVALID_WORDS = re.compile(
    r"\b(preview|previa|prediction|prediccion|simulacion|simulation|"
    r"videojuego|fifa 2[0-9]|eafc|reaction|reaccion|watchalong|"
    r"en vivo|live stream|directo|trailer|ao vivo|simulacao|previsao|reacao)\b", re.I)
# Explicit competition contradictions must block accidental same-team matching.
COMPETITION_MARKERS = {
    13: ("libertadores",),
    11: ("sudamericana",),
    2: ("champions league",),
    3: ("europa league",),
    848: ("conference league",),
    16: ("concacaf champions cup", "concacaf champions league", "concachampions"),
    253: ("major league soccer", "mls"),
    39: ("premier league",),
}
EXCLUSIVE_MARKERS = tuple(dict.fromkeys(
    token for tokens in COMPETITION_MARKERS.values() for token in tokens))

@dataclass(frozen=True)
class Channel:
    channel_id: str
    name: str
    league_ids: frozenset[int]
    kind: str  # organizer (official) or broadcaster
    priority: int = 0

# The previous guessed IDs returned HTTP 404 on Railway (18 Oct 2026);
# retire them. The three IDs below are traceable to public channel profiles:
# MLS via feedspot -> youtube.com/channel/UCSZbXT5TLLW_i-5W8FZpFsg
# UEFA via Wikidata Q35572 -> youtube.com/channel/UCyGa1YEx9ST66rYrJTGIKOw
# ESPN Brasil via SpeakRJ channel profile -> UCw5-xj3AKqEizC7MvHaIPqA
# An organizational channel is allowed only for its own competitions.
CHANNELS = (
    # Official CONMEBOL competition channels (distinct Spanish accounts).
    # Profile references, checked against public channel listings:
    # https://vidiq.com/youtube-stats/channel/UClgFf9mS1mZI2D_vo-ZTpmQ/
    # https://vidiq.com/youtube-stats/channel/UCw7eDYHnA-2PIr-qIldYeBQ/
    Channel("UClgFf9mS1mZI2D_vo-ZTpmQ", "CONMEBOL Libertadores",
            frozenset({13}), "organizer"),
    Channel("UCw7eDYHnA-2PIr-qIldYeBQ", "CONMEBOL Sudamericana",
            frozenset({11}), "organizer"),
    # TNT Sports Argentina, channel ID published by its public YouTube profile
    # https://www.speakrj.com/audit/report/UCI5RY8G0ar-hLIaUJvx58Lw/youtube/media-stats
    Channel("UCI5RY8G0ar-hLIaUJvx58Lw", "TNT Sports Argentina",
            frozenset({128,129,130,134}), "broadcaster"),
    Channel("UCSZbXT5TLLW_i-5W8FZpFsg", "Major League Soccer", frozenset({253}), "organizer"),
    Channel("UCyGa1YEx9ST66rYrJTGIKOw", "UEFA", frozenset({2,3,848,4}), "organizer"),
    # Public channel pages verified on 20 Oct 2026:
    # https://www.youtube.com/channel/UCqn7r-so0mBLaJTtTms9dAQ
    # https://www.youtube.com/channel/UCET00YnetHT7tOpu12v8jxg
    # https://www.youtube.com/channel/UC4i_9WvfPRTuRWEaWyfKuFw
    Channel("UCqn7r-so0mBLaJTtTms9dAQ", "Concacaf",
            frozenset({16}), "organizer"),
    Channel("UCET00YnetHT7tOpu12v8jxg", "CBS Sports Golazo",
            frozenset({2,3,848}), "broadcaster"),
    Channel("UC4i_9WvfPRTuRWEaWyfKuFw", "TNT Sports Football",
            frozenset({2,3,848}), "broadcaster"),
    Channel("UCw5-xj3AKqEizC7MvHaIPqA", "ESPN Brasil",
            frozenset({13,11,39,140,135,71,72}), "broadcaster"),
)

def configured_channels():
    """Optional verified channel IDs approved by the site administrator.

    Example: [{"channel_id":"UC...","name":"CONMEBOL Sudamericana",
               "league_ids":[11],"kind":"organizer"}].
    Invalid entries fail closed. Never trust anonymous YouTube search results.
    """
    raw = os.getenv("HIGHLIGHTS_CHANNELS_JSON", "")
    if not raw:
        return CHANNELS
    try:
        items = json.loads(raw)
        if not isinstance(items, list):
            raise ValueError("Expected a JSON array")
        extra = []
        for item in items[:15]:
            if not isinstance(item, dict):
                continue
            cid = item.get("channel_id")
            name = item.get("name")
            ids = item.get("league_ids")
            kind = item.get("kind")
            if (not isinstance(cid,str) or not CHANNEL_ID.fullmatch(cid) or
                not isinstance(name,str) or not 2 <= len(name) <= 70 or
                not isinstance(ids,list) or not ids or
                any(type(i) is not int or i not in PRIORITY_LEAGUES for i in ids) or
                kind not in ("organizer","broadcaster")):
                continue
            extra.append(Channel(cid,name,frozenset(ids),kind))
        base_ids = {source.channel_id for source in CHANNELS}
        return CHANNELS + tuple(source for source in extra
            if source.channel_id not in base_ids)
    except (json.JSONDecodeError, ValueError, TypeError):
        log.warning("youtube_channels_invalid_config")
        return CHANNELS

def norm(value):
    value = "".join(c for c in unicodedata.normalize("NFKD",str(value or "").casefold())
                    if not unicodedata.combining(c))
    value = value.translate(str.maketrans({"ø":"o", "ł":"l", "ß":"ss"}))
    value = re.sub(r"\b(fc|cf|sc|ac|club de futbol|football club|soccer club)\b", " ", value)
    return re.sub(r"[^a-z0-9]+", " ", value).strip()

def valid_title(title,home,away):
    raw = norm(title)
    a,b = norm(home),norm(away)
    return bool(a and b and a != b and len(a) >= 4 and len(b) >= 4 and
                a in raw and b in raw and HIGHLIGHT_WORDS.search(raw) and
                not INVALID_WORDS.search(raw))

# Explicit aliases only. Never reduce a club to a generic "United", "City",
# "Real" or "Atletico": that would confuse different fixtures and clubs.
TEAM_NAME_GROUPS = (
    frozenset({"manchester city", "man city"}),
    frozenset({"manchester united", "man utd", "man united"}),
    frozenset({"paris saint germain", "paris sg", "psg"}),
    frozenset({"bayern munchen", "bayern munich"}),
    frozenset({"atletico madrid", "atletico de madrid", "atleti madrid"}),
    frozenset({"sporting", "sporting cp", "sporting lisbon", "sporting lisboa"}),
    frozenset({"borussia monchengladbach", "borussia m gladbach"}),
    frozenset({"as roma", "roma"}),
    frozenset({"psv eindhoven", "psv"}),
    frozenset({"slavia praha", "slavia prague", "slavia praga"}),
    frozenset({"borussia dortmund", "dortmund"}),
    frozenset({"vfb stuttgart", "stuttgart"}),
)

def team_names(name):
    canonical = norm(name)
    for group in TEAM_NAME_GROUPS:
        if canonical in group:
            return group
    return frozenset({canonical}) if len(canonical) >= 4 else frozenset()

TEAM_CATEGORY = re.compile(
    r"\b(women(?:s)?|femenin[oa]s?|feminin[oaes]*|youth|reserves?|reservas?|"
    r"u ?(?:1[5-9]|2[0-3])|sub ?(?:1[5-9]|2[0-3]))\b")

def valid_fixture_title(title, home, away):
    raw = norm(title)
    # Do not attach women's, youth or reserve recaps to the senior men's game.
    if TEAM_CATEGORY.search(raw) and not TEAM_CATEGORY.search(norm(home + " " + away)):
        return False
    home_names, away_names = team_names(home), team_names(away)
    if (not home_names or not away_names or norm(home) == norm(away) or
            not HIGHLIGHT_WORDS.search(raw) or INVALID_WORDS.search(raw)):
        return False
    padded = " " + raw + " "
    return any(a != b and " " + a + " " in padded and " " + b + " " in padded
               for a in home_names for b in away_names)

def parse_feed(xml_data,expected_channel,strict=False):
    if len(xml_data)>400_000:
        if strict: raise ValueError("youtube_feed_oversized")
        return []
    root=ET.fromstring(xml_data)
    channel=root.findtext(YT+"channelId") or ""
    # Some working Atom responses on Railway expose yt:channelId as the
    # 22-character identifier without the standard "UC" prefix, despite
    # being served at the URL for the original 24-character channel ID.
    # Accept ONLY that exact canonical equivalent, never an arbitrary
    # mismatched/empty channel or an invalid XML envelope.
    full_id=bool(CHANNEL_ID.fullmatch(str(expected_channel)))
    correct_channel=full_id and channel in (expected_channel,expected_channel[2:])
    if root.tag!=ATOM+"feed" or not correct_channel:
        log.warning("youtube_feed_invalid root=%s has_channel=%s correct_channel=%s actual_channel=%s",
                    root.tag[:75],bool(channel),correct_channel,channel[:24])
        if strict: raise ValueError("youtube_feed_invalid")
        return []
    result = []
    for entry in root.findall(ATOM+"entry")[:20]:
        video_id = entry.findtext(YT+"videoId") or ""
        title = entry.findtext(ATOM+"title") or ""
        published = entry.findtext(ATOM+"published") or ""
        try:
            timestamp = datetime.fromisoformat(published.replace("Z","+00:00"))
        except ValueError:
            continue
        if YOUTUBE_ID.fullmatch(video_id) and timestamp.tzinfo:
            result.append({"video_id":video_id,"title":title[:180],
                           "published_at":timestamp,"channel_id":expected_channel})
    return result

def competition_compatible(title,league_id):
    normalized = norm(title)
    padded = " " + normalized + " "
    found = {marker for marker in EXCLUSIVE_MARKERS
             if " " + marker + " " in padded}
    # "CONCACAF Champions League" contains "Champions League", but is NOT UEFA.
    # Keep the most specific phrase when competition markers overlap.
    present = {marker for marker in found if not any(
        marker != other and " " + marker + " " in " " + other + " "
        for other in found)}
    expected = set(COMPETITION_MARKERS.get(league_id,()))
    # If the uploader named an explicitly different competition, reject.
    if present and not (present & expected):
        return False
    # Multiple explicit competitions (e.g. a season compilation) are ambiguous.
    if present - expected:
        return False
    return True

def fit(video,fixture,home,away):
    kickoff = fixture.kickoff
    if not kickoff or fixture.status not in FINISHED:
        return False
    if kickoff.tzinfo is None:
        kickoff = kickoff.replace(tzinfo=timezone.utc)
    stamp = video["published_at"]
    return (kickoff+timedelta(minutes=75) <= stamp <= kickoff+timedelta(days=7)
            and valid_fixture_title(video["title"],home,away)
            and competition_compatible(video["title"],fixture.league_id))

def region_rank(league_id):
    if league_id in ARGENTINA: return 0
    if league_id == 253: return 1
    if league_id in EUROPE: return 2
    if league_id in AMERICAS: return 3
    return 4

def fixture_importance(fixture):
    round_name = norm(fixture.round)
    return 100 if any(x in round_name for x in (
        "final","semifinal","quarter","octavos","eliminatorias")) else 0

def fixture_priority(fixture):
    return (0 if fixture.league_id in INTERNATIONAL_CUPS else 1,
            region_rank(fixture.league_id), -fixture_importance(fixture),
            -fixture.kickoff.timestamp())

def source_rank(source):
    return 0 if source.kind == "organizer" else 1

def choose_video(options):
    """Quality first, publication time second. Do not confuse newer with official."""
    return min(options,key=video_priority)

def video_priority(pair):
    source, video = pair
    recap = re.search(r"\b(highlights?|resumen(?:es)?|resumo(?:s)?|"
                      r"mejores momentos|melhores momentos)\b", norm(video["title"]))
    return (source_rank(source), 0 if recap else 1,
            -video["published_at"].timestamp())

def ranked_videos(options, limit=3):
    """Retain trusted alternatives for regional and embedded playback failures."""
    if limit < 1:
        return []
    ordered = sorted(options, key=video_priority)
    seen, sources, result = set(), set(), []
    # Different uploaders improve the chance of different territorial rights.
    for diverse in (True, False):
        for source, video in ordered:
            if (video["video_id"] in seen or
                    (diverse and source.channel_id in sources)):
                continue
            seen.add(video["video_id"])
            sources.add(source.channel_id)
            result.append((source, video))
            if len(result) == limit:
                return result
    return result

def sync_once(fetch=None, now=None):
    return sync_bounded(now or utcnow(),fetch)

def sync_bounded(now,fetch=None):
    """One existing 10-min Railway cron; never query YouTube from a visitor."""
    with session_scope() as db:
        fixtures = list(db.scalars(select(Fixture).where(
            Fixture.source=="api", Fixture.status.in_(FINISHED),
            Fixture.league_id.in_(PRIORITY_LEAGUES),
            Fixture.kickoff>=now-timedelta(days=8), Fixture.kickoff<=now
        ).order_by(case((Fixture.league_id.in_(INTERNATIONAL_CUPS), 0),
                       else_=1), Fixture.kickoff.desc()).limit(1000)))
        fixtures = [SimpleNamespace(id=f.id,home_id=f.home_id,away_id=f.away_id,
            league_id=f.league_id,status=f.status,kickoff=f.kickoff,round=f.round)
            for f in fixtures]
        fixtures.sort(key=fixture_priority)
        fixtures = fixtures[:450]
        team_ids = {team_id for f in fixtures for team_id in (f.home_id,f.away_id)}
        teams = {t.id:t.name for t in db.scalars(select(Team).where(
            Team.source=="api",Team.id.in_(team_ids)))}
        snapshot_rows = list(db.scalars(select(SportSnapshot).where(
            SportSnapshot.sport=="football",SportSnapshot.dataset=="youtube",
            SportSnapshot.ref.in_([str(f.id) for f in fixtures])
        )))
        existing = {int(row.ref):row.data for row in snapshot_rows
                    if row.ref.isdigit() and row.data}
    # Even an official recap needs alternatives: regional rights can block it.
    pending = [f for f in fixtures if f.home_id in teams and f.away_id in teams]
    if not pending:
        return {"channels":0,"matched":0,"pending":0}
    channels = configured_channels()
    # Global broadcasts are fallback only; specific organizer feeds checked first.
    channels = sorted(channels,key=lambda ch:(source_rank(ch),ch.priority,ch.name))
    from .youtube_upload_archive import recent_uploads
    read = fetch or (lambda channel_id: recent_uploads(channel_id, _fetch, now))
    options = {}
    known_channels = {source.channel_id: source for source in channels}
    for fixture in pending:
        for previous in existing.get(fixture.id, []):
            if not isinstance(previous, dict):
                continue
            source = known_channels.get(previous.get("channel_id"))
            if not source or fixture.league_id not in source.league_ids:
                continue
            try:
                video = {**previous, "published_at": datetime.fromisoformat(
                    previous["published_at"].replace("Z", "+00:00"))}
            except (KeyError, ValueError, TypeError, AttributeError):
                continue
            if (YOUTUBE_ID.fullmatch(str(video.get("video_id"))) and
                    video["published_at"].tzinfo and
                    fit(video,fixture,teams[fixture.home_id],teams[fixture.away_id])):
                options.setdefault(fixture.id, []).append((source,video))
    attempted = 0
    for source in channels:
        eligible = [f for f in pending if (not source.league_ids or
                    f.league_id in source.league_ids)]
        if not eligible or not CHANNEL_ID.fullmatch(source.channel_id):
            continue
        try:
            videos = read(source.channel_id)
        except (httpx.HTTPError,TimeoutError,ValueError,ET.ParseError):
            log.info("youtube_feed_unavailable source=%s",source.name)
            continue
        attempted += 1
        log.info("youtube_feed_checked source=%s uploads=%s latest=%s",
                 source.name, len(videos),
                 max((video["published_at"] for video in videos), default=None))
        for fixture in eligible:
            for video in videos:
                if fit(video,fixture,teams[fixture.home_id],teams[fixture.away_id]):
                    options.setdefault(fixture.id,[]).append((source,video))
    matched, covered = 0, 0
    for fixture in pending:
        eligible = options.get(fixture.id,[])
        if not eligible:
            continue
        covered += 1
        payload = [{"video_id":video["video_id"],"title":video["title"],
            "channel":source.name,"channel_id":source.channel_id,
            "source_kind":source.kind,"league_id":fixture.league_id,
            "published_at":video["published_at"].isoformat()}
            for source,video in ranked_videos(eligible)]
        if existing.get(fixture.id, []) == payload:
            continue
        with session_scope() as db:
            upsert(db,SportSnapshot,dict(sport="football",dataset="youtube",
                ref=str(fixture.id),provider="youtube_rss",
                source_count=len({item["channel_id"] for item in payload}),
                updated_at=utcnow(),data=payload,
                note="Teams, competition and date matched against trusted channel"))
        log.info("youtube_highlight_saved fixture=%s candidates=%s sources=%s",
                 fixture.id, len(payload), ",".join(item["channel"] for item in payload))
        matched += 1
    return {"channels":attempted,"matched":matched,"pending":len(pending)-covered}

def _fetch(channel_id):
    # The legacy and /xml paths both serve public Atom when reachable.
    # Try /xml only when the primary returns an invalid envelope; never
    # bypass channel-id or XML validation to manufacture YouTube matches.
    if not CHANNEL_ID.fullmatch(str(channel_id)):
        raise ValueError("invalid_channel_id")
    urls=("https://www.youtube.com/feeds/videos.xml",
          "https://www.youtube.com/xml/feeds/videos.xml")
    with httpx.Client(timeout=httpx.Timeout(6,connect=3),
        follow_redirects=False,trust_env=False,
        headers={"User-Agent":"LatenteRSS/1.2",
                 "Accept":"application/atom+xml,application/xml,text/xml"}) as client:
        last_error=None
        for url in urls:
            try:
                response=client.get(url,params={"channel_id":channel_id})
                response.raise_for_status()
                content_type=response.headers.get("content-type","").lower()
                if not any(kind in content_type for kind in ("xml","atom")):
                    log.warning("youtube_feed_non_xml status=%s content_type=%s",
                                response.status_code,content_type[:70])
                    raise ValueError("youtube_feed_non_xml")
                return parse_feed(response.content,channel_id,strict=True)
            except (httpx.HTTPError,ET.ParseError,ValueError) as exc:
                last_error=exc
                log.info("youtube_feed_path_failed path=%s reason=%s",
                         url.split(".com",1)[-1],type(exc).__name__)
        # RSS occasionally returns HTTP 200 with a different channel's
        # Atom feed on hosting/CDN routes. Never trust mismatched content.
        # Optional official uploads playlist API fallback requires an API key
        # explicitly provided by the owner; absent by default.
        from .youtube_data_fallback import channel_uploads
        uploads=channel_uploads(channel_id)
        if uploads is not None:
            return uploads
        raise ValueError("youtube_feed_unavailable") from last_error

def saved_highlight(db,fixture_id):
    row=db.get(SportSnapshot,("football","youtube",str(fixture_id)))
    if not row or not row.data:
        return None
    videos=[video for video in row.data if isinstance(video,dict) and
            YOUTUBE_ID.fullmatch(str(video.get("video_id") or ""))]
    if not videos:
        return None
    video=dict(videos[0])
    if len(videos)>1:
        video["alternatives"]=[dict(item) for item in videos[1:3]]
    return video
