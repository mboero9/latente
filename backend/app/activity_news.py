"""Recent photo-backed sports headlines from attributable publisher RSS feeds.

This is on-demand, half-hour cached discovery. Only headlines from the last
36 hours are eligible for the current news panels. Stories enter the public response ONLY when the linked
publisher article and its 640x360 photo can actually be fetched and resized.
Google News is used by the editorial agent for *discovery*, not as a substitute
for a publisher article URL. Reuters has no active public RSS endpoint.
"""
from __future__ import annotations

import hashlib
import html
import re
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from functools import lru_cache
from urllib.parse import urlparse
from zoneinfo import ZoneInfo
import xml.etree.ElementTree as ET

import httpx
from fastapi import APIRouter, HTTPException, Request

from .news_photos import _article_url, _make_thumb

router = APIRouter()
ARG_TZ = ZoneInfo("America/Argentina/Buenos_Aires")
# Verified active section feeds, not fabricated feeds for unavailable sports.
OLE = ("https://www.ole.com.ar/rss/ultimas-noticias/", "Olé", True)
GE_BR = ("https://pox.globo.com/rss/ge/", "ge.globo", True)
ATHLETIC = ("https://www.nytimes.com/athletic/rss/news/", "The Athletic", True)
SOURCE_RSS: dict[str, tuple[tuple[str, str, bool], ...]] = {
    "futbol": (OLE, GE_BR,
        ("https://feeds.bbci.co.uk/sport/football/rss.xml", "BBC Sport", False),
        ("https://www.skysports.com/rss/11095", "Sky Sports", False)),
    "nba": (OLE, ("https://www.espn.com/espn/rss/nba/news", "ESPN", False), ATHLETIC),
    "rugby": (OLE,
        ("https://feeds.bbci.co.uk/sport/rugby-union/rss.xml", "BBC Sport", False),
        ("https://www.theguardian.com/sport/rugby-union/rss", "The Guardian", False)),
    "tenis": (OLE,
        ("https://feeds.bbci.co.uk/sport/tennis/rss.xml", "BBC Sport", False),
        ("https://www.theguardian.com/sport/tennis/rss", "The Guardian", False)),
    "nfl": (("https://www.espn.com/espn/rss/nfl/news", "ESPN", False),
        ("https://www.skysports.com/rss/12118", "Sky Sports", False), ATHLETIC),
    "nhl": (("https://thehockeynews.com/rss/THNHOME/full/", "The Hockey News", False),
        ("https://www.espn.com/espn/rss/nhl/news", "ESPN", False), ATHLETIC),
    "f1": (("https://es.motorsport.com/rss/f1/news/", "Motorsport.com ES", False),
        OLE, ("https://feeds.bbci.co.uk/sport/formula1/rss.xml", "BBC Sport", False),
        ("https://www.theguardian.com/sport/formulaone/rss", "The Guardian", False),
        ("https://www.skysports.com/rss/12433", "Sky Sports", False)),
    "mlb": (("https://www.espn.com/espn/rss/mlb/news", "ESPN", False),
        ("https://www.mlb.com/feeds/news/rss.xml", "MLB", False), ATHLETIC),
    "wnba": (("https://www.espn.com/espn/rss/wnba/news", "ESPN", False), ATHLETIC),
    "basketball": (OLE,
        ("https://feeds.bbci.co.uk/sport/basketball/rss.xml", "BBC Sport", False), ATHLETIC),
    "cricket": (("https://feeds.bbci.co.uk/sport/cricket/rss.xml", "BBC Sport", False),
        ("https://www.theguardian.com/sport/cricket/rss", "The Guardian", False),
        ("https://www.skysports.com/rss/12123", "Sky Sports", False)),
    "golf": (("https://feeds.bbci.co.uk/sport/golf/rss.xml", "BBC Sport", False),
        ("https://www.theguardian.com/sport/golf/rss", "The Guardian", False),
        ("https://www.skysports.com/rss/12176", "Sky Sports", False)),
    "boxing": (("https://feeds.bbci.co.uk/sport/boxing/rss.xml", "BBC Sport", False),
        ("https://www.skysports.com/rss/12183", "Sky Sports", False)),
    "mma": (("https://feeds.bbci.co.uk/sport/mixed-martial-arts/rss.xml", "BBC Sport", False),
        ("https://www.mmafighting.com/rss/current", "MMA Fighting", False), ATHLETIC),
    "motogp": (("https://es.motorsport.com/rss/motogp/news/", "Motorsport.com ES", False),
        ("https://www.autosport.com/rss/motogp/news/", "Autosport", False), OLE),
    "hockey": (OLE,), "handball": (OLE,), "volleyball": (OLE,),
    "badminton": (OLE,),
    "poker": (("https://www.pokernews.com/rss.php?subset=q1ZKVLJS0lLSUSpRsjLQUSotBnKLiouVagE=", "PokerNews", False), OLE),
    "afl": (("https://www.afl.com.au/rss", "AFL", False),),
}

# General RSS feeds must explicitly match the sport. Dedicated section feeds
# already identify their own sport and do not need keyword guesses.
SPORT_WORDS: dict[str, re.Pattern[str]] = {
    "futbol": re.compile(r"\b(fútbol|futbol|futebol|brasileirão|brasileirao|football|soccer|boca|river|racing|flamengo|palmeiras|corinthians|santos|botafogo|fluminense|grêmio|gremio|cruzeiro|são paulo|selección argentina|libertadores|sudamericana|premier league|champions league|liga argentina|clausura|messi)\b", re.I),
    "nba": re.compile(r"\b(nba|celtics|lakers|knicks|warriors|cavaliers|bulls|basketball)\b", re.I),
    "rugby": re.compile(r"\b(rugby|pumas|all blacks|six nations|wallabies)\b", re.I),
    "tenis": re.compile(r"\b(tenis|tennis|atp|wta|alcaraz|sinner|zverev)\b", re.I),
    "nfl": re.compile(r"\b(nfl|super bowl|patriots|49ers|chiefs|eagles)\b", re.I),
    "nhl": re.compile(r"\b(nhl|hockey sobre hielo|ice hockey|oilers|maple leafs)\b", re.I),
    "f1": re.compile(r"\b(f1|fórmula 1|formula one|formula 1|colapinto|verstappen|leclerc|norris)\b", re.I),
    "mlb": re.compile(r"\b(mlb|béisbol|baseball|yankees|dodgers|mets)\b", re.I),
    "wnba": re.compile(r"\b(wnba|caitlin clark|indiana fever|las vegas aces)\b", re.I),
    "basketball": re.compile(r"\b(básquet|baloncesto|fiba|euroliga|basketball)\b", re.I),
    "cricket": re.compile(r"\b(cricket|ipl|icc)\b", re.I),
    "golf": re.compile(r"\b(golf|pga|masters|mcilroy)\b", re.I),
    "boxing": re.compile(r"\b(boxeo|boxing|canelo|wbc)\b", re.I),
    "mma": re.compile(r"\b(mma|ufc|artes marciales)\b", re.I),
    "motogp": re.compile(r"\b(motogp|moto gp|márquez|marquez|bagnaia|acosta)\b", re.I),
    "hockey": re.compile(r"\b(hockey sobre césped|leonas|leones|fih|pro league)\b", re.I),
    "handball": re.compile(r"\b(handball|balonmano|ihf)\b", re.I),
    "volleyball": re.compile(r"\b(vóley|voley|voleibol|volleyball|fivb)\b", re.I),
    "badminton": re.compile(r"\b(bádminton|badminton|bwf)\b", re.I),
    "poker": re.compile(r"\b(póker|poker|wsop|triton)\b", re.I),
    "afl": re.compile(r"\b(australian football|australian rules|afl)\b", re.I),
}

# Country-level editorial relevance. No IP address or location is stored.
# A sport panel never borrows headlines from another discipline.
COUNTRY_SPORTS: dict[str, tuple[str, ...]] = {
    "AR": ("futbol", "rugby", "hockey", "nba", "f1", "tenis", "basketball"),
    "BR": ("futbol", "volleyball", "f1", "mma", "nba", "basketball"),
    "US": ("nba", "nfl", "nhl", "mlb", "wnba", "futbol", "basketball"),
    "CA": ("nhl", "nba", "mlb", "futbol", "tenis"),
    "IN": ("cricket", "badminton", "hockey", "futbol", "tenis"),
    "GB": ("futbol", "rugby", "cricket", "f1", "tenis"),
    "AU": ("afl", "cricket", "rugby", "tenis", "f1"),
    "ES": ("futbol", "basketball", "tenis", "f1", "motogp"),
    "MX": ("futbol", "boxing", "f1", "nba", "mlb"),
    "FR": ("futbol", "rugby", "tenis", "f1", "basketball"),
    "DE": ("futbol", "f1", "handball", "basketball", "tenis"),
    "JP": ("mlb", "futbol", "f1", "tenis", "basketball"),
}
# Keys are actual news categories rather than inferred geography.
COUNTRY_TOPICS: dict[str, dict[str, re.Pattern[str]]] = {
    "AR": {
        "futbol": re.compile(r"\b(boca|river|racing|independiente|san lorenzo|huracán|huracan|estudiantes|liga profesional|primera nacional|copa argentina|torneo clausura|selección argentina|argentin[ao])\b", re.I),
        "rugby": re.compile(r"\b(los pumas|pumas|jaguares|urba|argentin[ao])\b", re.I),
        "hockey": re.compile(r"\b(las leonas|los leones|leonas|leones|argentin[ao])\b", re.I),
        "f1": re.compile(r"\b(colapinto|argentin[ao])\b", re.I),
        "nba": re.compile(r"\b(argentin[ao]|campazzo|deck)\b", re.I),
    },
    "BR": {
        "futbol": re.compile(r"\b(brasil|brasileir[aoã]|flamengo|palmeiras|corinthians|santos|botafogo|fluminense|grêmio|gremio|cruzeiro|são paulo|vasco|bahia|atletico mineiro|atlético-mg|seleção brasileira)\b", re.I),
        "volleyball": re.compile(r"\b(brasil|brasileir[aoã]|superliga)\b", re.I),
        "f1": re.compile(r"\b(brasil|brasileir[aoã]|bortoleto)\b", re.I),
    },
    "US": {
        "nba": re.compile(r"\b(nba|lakers|celtics|warriors|knicks|bulls)\b", re.I),
        "nfl": re.compile(r"\b(nfl|super bowl|chiefs|patriots|eagles)\b", re.I),
        "nhl": re.compile(r"\b(nhl|rangers|bruins|penguins|red wings)\b", re.I),
        "futbol": re.compile(r"\b(mls|inter miami|la galaxy|usmnt|united states)\b", re.I),
    },
    "IN": {
        "cricket": re.compile(r"\b(india|indian|ipl|bcci|kohli|rohit|mumbai|chennai|kolkata|delhi)\b", re.I),
        "hockey": re.compile(r"\b(india|indian)\b", re.I),
        "badminton": re.compile(r"\b(india|indian|sindhu|sen)\b", re.I),
    },
}
DEFAULT_SPORTS = ("futbol", "nba", "f1", "rugby", "tenis", "cricket")


def _country_code(request: Request, requested: str | None = None) -> str:
    # Prefer the edge's country over the language, which can differ from
    # where a visitor is actually browsing. Explicit country is only a
    # fallback for a deployment not behind Cloudflare.
    edge = (request.headers.get("cf-ipcountry") or "").upper()
    if len(edge) == 2 and edge.isalpha() and edge not in {"XX", "T1"}:
        return edge
    explicit = (requested or "").strip().upper()
    if len(explicit) == 2 and explicit.isalpha() and explicit not in {"XX", "T1"}:
        return explicit
    locale = re.match(r"^[a-zA-Z]{2,3}[-_]([a-zA-Z]{2})\b",
                      request.headers.get("accept-language", ""))
    return locale.group(1).upper() if locale else "ZZ"


def _story_relevance(article: dict, country: str) -> int:
    keywords = COUNTRY_TOPICS.get(country, {}).get(article["sport"])
    if keywords and keywords.search(article["title"] + " " + article.get("summary", "")):
        return 2
    if country == "BR" and article.get("source") == "ge.globo":
        return 1
    if country == "AR" and article.get("source") == "Olé":
        return 1
    return 0


def _sport_order(country: str) -> tuple[str, ...]:
    proposed = COUNTRY_SPORTS.get(country, DEFAULT_SPORTS)
    # Exclude unavailable categories; don't fetch unrelated sport headlines.
    return tuple(s for s in proposed if s in SOURCE_RSS)


def _short_text(markup: str, limit: int = 210) -> str:
    raw = re.sub(r"<[^>]+>", " ", html.unescape(markup or ""))
    return re.sub(r"\s+", " ", raw).strip()[:limit].strip()

def _feed_date(item: ET.Element) -> datetime | None:
    raw = (item.findtext("pubDate") or item.findtext("{http://purl.org/dc/elements/1.1/}date")
           or item.findtext("{http://www.w3.org/2005/Atom}published") or "")
    try:
        parsed = parsedate_to_datetime(raw)
        return parsed.astimezone(timezone.utc) if parsed.tzinfo else None
    except (TypeError, ValueError, IndexError):
        try:
            parsed = datetime.fromisoformat(raw.replace("Z", "+00:00"))
            return parsed.astimezone(timezone.utc) if parsed.tzinfo else None
        except (TypeError, ValueError):
            return None

def _read_feed(sport: str, source: tuple[str, str, bool], lookback_hours: int = 36) -> list[dict]:
    url, publisher, generic = source
    try:
        with httpx.Client(timeout=httpx.Timeout(6.0), follow_redirects=False, trust_env=False,
                          headers={"User-Agent":"LatenteNews/1.0 RSS reader",
                                   "Accept":"application/rss+xml,application/xml,text/xml,*/*"}) as client:
            response = client.get(url)
        if response.status_code != 200 or len(response.content) > 2_000_000:
            return []
        root = ET.fromstring(response.content)
        cutoff = datetime.now(timezone.utc) - timedelta(hours=lookback_hours)
        result: list[dict] = []
        for item in root.findall(".//item")[:35]:
            title = _short_text(item.findtext("title") or "", 180)
            address = (item.findtext("link") or "").strip()
            if not title or not _article_url(address):
                continue
            published = _feed_date(item)
            if published is None or published < cutoff or published > datetime.now(timezone.utc) + timedelta(minutes=10):
                continue
            description = _short_text(item.findtext("description") or "")
            if description.casefold() == title.casefold():
                description = ""
            if not description or len(description) < 34:
                continue
            if generic and not SPORT_WORDS[sport].search(title + " " + description):
                continue
            if sport == "motogp" and not SPORT_WORDS[sport].search(title + " " + description):
                continue
            # An excerpt from RSS is source text, not a made-up factual claim.
            result.append({
                "kind": "noticias", "sport": sport,
                "id": "feed:" + hashlib.sha256(address.encode()).hexdigest()[:20],
                "title": title, "summary": description,
                "source": publisher, "source_url": address,
                "date": published.astimezone(ARG_TZ).date().isoformat(),
                "published_at": published.isoformat(), "verified": True,
                "language": "es" if publisher in ("Olé", "Motorsport.com ES") else "en",
            })
            if len(result) >= 12:
                break
        return result
    except (httpx.HTTPError, ET.ParseError, UnicodeError, ValueError):
        return []

def _sport_news(sport: str, limit: int, lookback_hours: int = 36, country: str = "ZZ") -> list[dict]:
    feeds = SOURCE_RSS.get(sport, ())
    if not feeds:
        return []
    candidates: dict[str, dict] = {}
    with ThreadPoolExecutor(max_workers=min(len(feeds), 4)) as pool:
        for rows in pool.map(lambda source: _read_feed(sport, source, lookback_hours), feeds):
            for row in rows:
                candidates.setdefault(row["source_url"], row)
    # Local topics rank ahead of international headlines *within this sport*.
    # Never compensate for missing local news with another discipline.
    ranked = sorted(candidates.values(), key=lambda x: (
        -_story_relevance(x, country),
        -datetime.fromisoformat(x["published_at"]).timestamp(),
    ))
    # Limit upstream photo downloads per visit. Photos must resolve to the
    # actual publisher article, and _make_thumb enforces media host allowlists.
    checked: dict[str, bool] = {}
    with ThreadPoolExecutor(max_workers=5) as pool:
        futures = {pool.submit(_make_thumb, a["source_url"], a["title"]):a["source_url"]
                   for a in ranked[:(12 if limit>=3 else 7)]}
        for future in as_completed(futures):
            try:
                checked[futures[future]] = bool(future.result())
            except Exception:
                checked[futures[future]] = False
    selected = [a for a in ranked if checked.get(a["source_url"])]
    for article in selected:
        article["photo_verified"] = True
        article["photo_credit"] = article["source"]
    return selected[:limit]

@lru_cache(maxsize=180)
def _activity_snapshot(scope: str, bucket: int, country: str = "ZZ") -> dict:
    if scope == "all":
        selected = _sport_order(country)[:6]
        with ThreadPoolExecutor(max_workers=min(len(selected), 6)) as pool:
            batches = list(pool.map(lambda s: _sport_news(s, 2, country=country), selected))
        # One story per preferred sport first, then the remaining local stories.
        # This avoids a busy league suppressing a country's other sports.
        featured = [batch[0] for batch in batches if batch]
        secondary = [row for batch in batches for row in batch[1:]]
        stories = (featured + secondary)[:10]
        return {"items":stories,"scope":"all","country":country,"target":10,
                "available":len(stories),"updated_at":datetime.now(timezone.utc).isoformat()}
    stories = _sport_news(scope, 3, country=country)
    return {"items":stories,"scope":scope,"country":country,"target":3,
            "available":len(stories),"updated_at":datetime.now(timezone.utc).isoformat()}

@router.get("/api/news/activity/{sport}")
def current_photo_news(sport: str, request: Request, country: str | None = None):
    if sport not in SOURCE_RSS and sport != "all":
        raise HTTPException(404, "Disciplina desconocida")
    # Half-hour country-scoped cache: no IP is retained in its keys.
    code = _country_code(request, country)
    return _activity_snapshot(sport, int(time.time() // 1800), code)
