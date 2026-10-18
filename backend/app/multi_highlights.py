"""Compact, licensed-platform match highlights for NBA, NHL, MLB and rugby.

Read only officially identified YouTube uploads. The scheduled ingest checks a
bounded set of ESPN scoreboards and rugby snapshots (not on reader requests).
Require finished match, matching both opponents, a goal/highlight/recap title,
and a publication date after the real match. Persist a per-sport/video key so
identical ESPN and rugby numeric IDs can never overwrite each other.
No downloading, copying media, automated uploads or guessing YouTube IDs.
"""
import logging
import re
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
import httpx
from sqlalchemy import select

from .db import session_scope
from .ingest import upsert
from .models import SportSnapshot, utcnow
from .youtube_highlights import (
    Channel, CHANNEL_ID, YOUTUBE_ID, _fetch as fetch_rss,
    choose_video, valid_title, norm
)
from .espn_scores import ESPN_SITE, US_SPORTS, normalize_games
from .public_sports import _get

log=logging.getLogger("latente.multi_highlights")
SPORTS=frozenset(("nba","nhl","mlb","rugby"))
EVENT_ID=re.compile(r"^[A-Za-z0-9_~-]{1,90}$")
# Official channel IDs cross-checked with linked NBA, NHL, MLB and World Rugby
# Wikidata listings. Other broadcasters can be added only once verified.
CHANNELS=(
    Channel("UCWJ2lWNubArHWmf3FIHbfcQ","NBA",frozenset(),"organizer"),
    Channel("UCqFMzb-4AUf6WAIbl132QKA","NHL",frozenset(),"organizer"),
    Channel("UCoLrcjPV5PbUrUyXq5mjc_A","MLB",frozenset(),"organizer"),
    Channel("UCE28rwYoaV7jvU6GVzdu_GQ","World Rugby",frozenset(),"organizer"),
)
SPORT_CHANNEL=dict(zip(("nba","nhl","mlb","rugby"),CHANNELS))
# ESPN Brasil is a secondary, already known legitimate publisher.
# Apply only if an exact fixture match is found; official channels win.
ESPN_FALLBACK=Channel("UCw5-xj3AKqEizC7MvHaIPqA","ESPN Brasil",
                      frozenset(),"broadcaster")
RUGBY_DATASETS=frozenset(("games","rugbyapi_games","espn_games","thesportsdb_games"))
RUGBY_PRIORITY=frozenset((
    "championship","six-nations","super-rugby-americas","urba",
    "super-rugby","premiership","top-14","urc","champions","world-cup",
    "mlr","test-matches"
))
CLOSED=frozenset(("post","final","finished","ft","aet","pen"))
# ESPN sometimes returns "Game Recap" instead of "Highlights".
RECAP=re.compile(r"\b(game recap|match recap|recap|highlights?|goles|goals|"
                 r"resumen|best plays|condensed game)\b",re.I)
REJECT=re.compile(r"\b(preview|prediction|watchalong|reaction|training|"
                  r"top 10|season recap|compilation|all season|"
                  r"videojuego|nba 2k|nhl 2[0-9]|mlb the show)\b",re.I)

def is_finished(game):
    return bool(game.get("completed") or
        (game.get("state") or "").lower()=="post" or
        norm(game.get("status")) in CLOSED)

def rugby_done(game):
    return is_finished(game) or bool(re.search(
        r"\b(final|finished|full time|after overtime|ft|ended)\b",
        str(game.get("status") or ""),re.I))

def published_at(raw):
    try:
        when=datetime.fromisoformat(str(raw or "").replace("Z","+00:00"))
        return when.replace(tzinfo=timezone.utc) if when.tzinfo is None else when
    except (ValueError,TypeError):
        return None

def match_video(video,game):
    kickoff=published_at(game.get("date"))
    stamp=video.get("published_at")
    title=str(video.get("title") or "")
    if (not kickoff or not isinstance(stamp,datetime) or
        not game.get("home") or not game.get("away") or
        not is_finished(game)):
        return False
    # Official video can be posted only following the match, allowing slight
    # clock discrepancy, never an old replay presented as the new game.
    # Minimum game duration prevents pre-game shows and mid-game clips from
    # being mislabeled as a full postmatch highlights video.
    elapsed=timedelta(minutes=90 if game.get("league")=="NBA" else 60)
    if not kickoff+elapsed<=stamp<=kickoff+timedelta(days=5):
        return False
    return bool(valid_title(title,game["home"],game["away"]) or
        (norm(game["home"]) in norm(title) and
         norm(game["away"]) in norm(title) and
         RECAP.search(norm(title)) and not REJECT.search(norm(title))))

def read_us_games(sport,now,fetch=None):
    """Three bounded scoreboard days, called ONLY by ten-minute ingest."""
    reader=fetch or _get
    games={}
    for shift in (0,-1,-2):
        day=(now+timedelta(days=shift)).strftime("%Y%m%d")
        try:
            raw=reader(f"{ESPN_SITE}/{US_SPORTS[sport]}/scoreboard",
                       {"dates":day,"limit":250})
        except (httpx.HTTPError,ValueError,KeyError,TypeError) as exc:
            log.info("scoreboard_video_window_unavailable sport=%s code=%s",
                     sport,type(exc).__name__)
            continue
        for row in normalize_games(raw,sport.upper()):
            if is_finished(row) and row.get("id") and EVENT_ID.fullmatch(row["id"]):
                games[row["id"]]=row
    return list(games.values())

def read_rugby_games(now):
    """Uses the already-imported snapshot store; no new rugby quota."""
    year=str(now.year)
    with session_scope() as db:
        # SQLAlchemy expires mapped rows after transaction commit. Copy the
        # minimal immutable fields while the session is still open; otherwise
        # read_rugby_games() raises DetachedInstanceError on the first row.
        records=[(row.ref,row.data) for row in db.scalars(
            select(SportSnapshot).where(
                SportSnapshot.sport=="rugby",
                SportSnapshot.dataset.in_(RUGBY_DATASETS),
            ).order_by(SportSnapshot.updated_at.desc()).limit(180))]
    matches={}
    for ref,data in records:
        if not isinstance(data,list) or not ref.endswith(":"+year):
            continue
        slug=ref.split(":",1)[0]
        if slug not in RUGBY_PRIORITY:
            continue
        for g in data:
            if not isinstance(g,dict) or not g.get("id") or not rugby_done(g):
                continue
            ident=str(g["id"])
            if not EVENT_ID.fullmatch(ident):
                continue
            when=published_at(g.get("date"))
            if not when or not now-timedelta(days=5)<=when<=now:
                continue
            g={**g,"id":ident,"state":"post","completed":True}
            key=f"{slug}~{ident}"
            matches[key]=g
    return list(matches.items())

def verified_snapshot(sport,event_id):
    if sport not in SPORTS or not EVENT_ID.fullmatch(str(event_id)):
        return None
    with session_scope() as db:
        row=db.get(SportSnapshot,(sport,"youtube",str(event_id)))
        if not row or not row.data or not isinstance(row.data,list):
            return None
        item=row.data[0]
        if not isinstance(item,dict) or not YOUTUBE_ID.fullmatch(
                str(item.get("video_id") or "")):
            return None
        return item

def sync_once(now=None,espn_fetch=None,youtube_fetch=None,rugby_games=None):
    now=now or utcnow()
    rss=youtube_fetch or fetch_rss
    report={"channels":0,"checked":0,"matched":0,"unavailable":[]}
    feed_cache={}
    for sport in ("nba","nhl","mlb","rugby"):
        primary=SPORT_CHANNEL[sport]
        sources=[primary]
        if sport in ("nba","nhl","mlb"):
            sources.append(ESPN_FALLBACK)
        games=(rugby_games if rugby_games is not None else read_rugby_games(now)
               ) if sport=="rugby" else [
                  (str(g["id"]),g) for g in read_us_games(sport,now,espn_fetch)]
        if not games:
            continue
        games=[(str(key),data) for key,data in games]
        report["checked"]+=len(games)
        feed_matches={}
        for channel in sources:
            if not CHANNEL_ID.fullmatch(channel.channel_id):
                continue
            if channel.channel_id not in feed_cache:
                try:
                    feed_cache[channel.channel_id]=rss(channel.channel_id)
                except (httpx.HTTPError,TimeoutError,ValueError) as exc:
                    feed_cache[channel.channel_id]=None
                    report["unavailable"].append(channel.name)
                    log.info("multisport_video_feed_unavailable source=%s reason=%s",
                             channel.name,type(exc).__name__)
                else:
                    report["channels"]+=1
            videos=feed_cache[channel.channel_id] or []
            for ident,game in games:
                for video in videos:
                    if match_video(video,game):
                        feed_matches.setdefault(ident,[]).append((channel,video))
        for ident,game in games:
            candidates=feed_matches.get(ident)
            if not candidates:
                continue
            channel,video=choose_video(candidates)
            payload={
                "video_id":video["video_id"],"title":video["title"],
                "channel":channel.name,"channel_id":channel.channel_id,
                "source_kind":channel.kind,"published_at":video["published_at"].isoformat()
            }
            with session_scope() as db:
                old=db.get(SportSnapshot,(sport,"youtube",str(ident)))
                if old and old.data:
                    prior=old.data[0]
                    if prior.get("video_id")==payload["video_id"]:
                        continue
                    # A secondary source must never replace the organizer.
                    if (prior.get("source_kind")=="organizer" and
                        channel.kind!="organizer"):
                        continue
                upsert(db,SportSnapshot,{
                    "sport":sport,"dataset":"youtube","ref":str(ident),
                    "provider":"youtube_rss","source_count":1,
                    "updated_at":utcnow(),"data":[payload],
                    "note":"Finished game: teams and date match a named league or broadcaster",
                })
            report["matched"]+=1
    return report
