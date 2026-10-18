"""Find *actual* post-match YouTube summaries in official channel RSS feeds.

No YouTube Data API key, scraping of video files, third-party search engines,
re-hosting of footage, or user-triggered YouTube searches. The cron checks only
a few known official channels. A video appears only when BOTH teams match
the upload's title and its publication window overlaps a finished fixture.
RSS feeds expose only recent uploads: incomplete coverage is expected.
"""
import logging
import re
import unicodedata
from datetime import datetime, timedelta, timezone
from xml.etree import ElementTree as ET

import httpx
from sqlalchemy import select, and_
from .db import session_scope
from .ingest import upsert
from .models import Fixture, SportSnapshot, Team, utcnow

log=logging.getLogger("latente.youtube")
YOUTUBE_ID=re.compile(r"^[a-zA-Z0-9_-]{11}$")
CHANNEL_ID=re.compile(r"^UC[a-zA-Z0-9_-]{22}$")
# Public, identified channels: verified official Premier League, broadcaster
# ESPN Deportes and FOX Soccer. Optional extensions through env JSON require
# editorial review; never mix random search results with verified videos.
CHANNELS=(
    ("UCG5qGWdu8nIRZqJ_GgDwQ-w","Premier League",frozenset({39})),
    ("UC08mnbiC4FykqpHqbEWgFcg","ESPN Deportes",frozenset()),
    ("UCooTLkxcpnTNx6vfOovfBFA","FOX Soccer",frozenset({253,262})),
)
FINISHED=frozenset({"FT","AET","PEN"})
# Restrict lookups to important Argentine, MLS, European and American
# competitions. There can be thousands of global matches in eight days;
# a raw limit(450) would silently hide the matches we prioritize.
PRIORITY_LEAGUES=frozenset({
    128,129,130,13,11,253,39,140,135,78,61,2,3,848,94,88,
    71,72,239,265,268,242,281,250,262,4,9,45,
})
HIGHLIGHT_WORDS=re.compile(
    r"\b(highlights?|resumen(?:es)?|goles|goals|todos los goles|"
    r"all goals|match highlights|full highlights|mejores momentos)\b", re.I,
)
INVALID_WORDS=re.compile(
    r"\b(preview|previa|prediction|prediccion|simulacion|simulation|"
    r"videojuego|fifa 2[0-9]|eafc|reaction|reaccion|watchalong|"
    r"en vivo|live stream|directo|trailer)\b", re.I,
)
ATOM="{http://www.w3.org/2005/Atom}"
YT="{http://www.youtube.com/xml/schemas/2015}"

def norm(value):
    v="".join(c for c in unicodedata.normalize("NFKD",str(value or "").casefold())
              if not unicodedata.combining(c))
    v=re.sub(r"\b(fc|cf|sc|ac|club de futbol|football club|soccer club)\b"," ",v)
    return re.sub(r"[^a-z0-9]+"," ",v).strip()

def valid_title(title,home,away):
    raw=norm(title)
    a,b=norm(home),norm(away)
    # Avoid 'Inter' matching every international or 'River' matching
    # an unrelated historical clip. Both clubs must be explicit.
    return bool(a and b and a!=b and len(a)>=4 and len(b)>=4 and
                a in raw and b in raw and HIGHLIGHT_WORDS.search(norm(title)) and
                not INVALID_WORDS.search(norm(title)))

def parse_feed(xml_data,expected_channel):
    # Bound untrusted network payload, XML ElementTree does not fetch DTDs.
    if len(xml_data)>400_000:
        return []
    root=ET.fromstring(xml_data)
    channel=root.findtext(YT+"channelId") or ""
    if channel!=expected_channel:
        log.warning("youtube_feed_channel_mismatch")
        return []
    videos=[]
    for entry in root.findall(ATOM+"entry")[:20]:
        video_id=entry.findtext(YT+"videoId") or ""
        title=entry.findtext(ATOM+"title") or ""
        published=entry.findtext(ATOM+"published") or ""
        try:
            timestamp=datetime.fromisoformat(published.replace("Z","+00:00"))
        except ValueError:
            continue
        if YOUTUBE_ID.fullmatch(video_id) and timestamp.tzinfo:
            videos.append({"video_id":video_id,"title":title[:180],
                           "published_at":timestamp,"channel_id":channel})
    return videos

def fit(video,fixture,home,away):
    kickoff=fixture.kickoff
    if not kickoff:
        return False
    if kickoff.tzinfo is None:
        kickoff=kickoff.replace(tzinfo=timezone.utc)
    dt=video["published_at"]
    return (fixture.status in FINISHED
        and kickoff-timedelta(hours=2) <= dt <= kickoff+timedelta(days=7)
        and valid_title(video["title"],home,away))

def sync_once(fetch=None, now=None):
    """At most three public RSS calls, no additional API-Football credits."""
    return sync_bounded(now or utcnow(),fetch)

def sync_bounded(now,fetch=None):
    with session_scope() as db:
        fixtures=list(db.scalars(select(Fixture).where(
            Fixture.source=="api",Fixture.status.in_(FINISHED),
            Fixture.league_id.in_(PRIORITY_LEAGUES),
            Fixture.kickoff>=now-timedelta(days=8),Fixture.kickoff<=now
        ).order_by(Fixture.kickoff.desc()).limit(450)))
        # ORM instances expire at transaction commit; extract safe immutable
        # fields before exiting the session (cron workers use short sessions).
        from types import SimpleNamespace
        fixtures=[SimpleNamespace(id=f.id,home_id=f.home_id,away_id=f.away_id,
            league_id=f.league_id,status=f.status,kickoff=f.kickoff) for f in fixtures]
        team_ids={id for f in fixtures for id in (f.home_id,f.away_id)}
        teams={t.id:t.name for t in db.scalars(select(Team).where(
            Team.source=="api",Team.id.in_(team_ids)))}
        existing={int(s.ref) for s in db.scalars(select(SportSnapshot).where(
            SportSnapshot.sport=="football",
            SportSnapshot.dataset=="youtube",
        )) if s.ref.isdigit()}
    candidates=[f for f in fixtures if f.id not in existing and
                f.home_id in teams and f.away_id in teams]
    if not candidates:
        return {"channels":0,"matched":0,"pending":0}
    read=fetch or _fetch
    matched=0
    attempted=0
    for channel_id,name,league_filter in CHANNELS:
        if not CHANNEL_ID.fullmatch(channel_id):
            continue
        eligible=[f for f in candidates if not league_filter or
                  f.league_id in league_filter]
        if not eligible:
            continue
        try:
            videos=read(channel_id)
        except (httpx.HTTPError,TimeoutError,ValueError,ET.ParseError):
            log.info("youtube_feed_unavailable source=%s",name)
            continue
        attempted+=1
        for fixture in eligible:
            possible=[v for v in videos if fit(v,fixture,teams[fixture.home_id],
                                               teams[fixture.away_id])]
            if not possible:
                continue
            newest=max(possible,key=lambda v:v["published_at"])
            with session_scope() as db:
                if db.get(SportSnapshot,("football","youtube",str(fixture.id))):
                    continue
                upsert(db,SportSnapshot,dict(
                    sport="football",dataset="youtube",ref=str(fixture.id),
                    provider="youtube_rss",source_count=1,updated_at=utcnow(),
                    data=[{"video_id":newest["video_id"],"title":newest["title"],
                           "channel":name,
                           "published_at":newest["published_at"].isoformat()}],
                    note="Uploaded to identified channel; matching teams and date",
                ))
            matched+=1
            candidates.remove(fixture)
    return {"channels":attempted,"matched":matched,"pending":len(candidates)}

def _fetch(channel_id):
    url="https://www.youtube.com/feeds/videos.xml"
    with httpx.Client(timeout=httpx.Timeout(6,connect=3),follow_redirects=False,
                      trust_env=False,headers={"User-Agent":"LatenteRSS/1.0"}) as client:
        response=client.get(url,params={"channel_id":channel_id})
        response.raise_for_status()
        return parse_feed(response.content,channel_id)

def saved_highlight(db,fixture_id):
    row=db.get(SportSnapshot,("football","youtube",str(fixture_id)))
    if not row or not row.data:
        return None
    video=row.data[0]
    if not YOUTUBE_ID.fullmatch(str(video.get("video_id") or "")):
        return None
    return video
