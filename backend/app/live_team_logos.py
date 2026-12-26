"""Bounded identity-only artwork lookup for live-list rows without badges.

TheSportsDB is already a Latente data source; look up only current participants.
Names and sports must match exactly after normalization, not by guessed IDs.
Cache positive/negative results and cap requests globally in each worker.
"""
import asyncio
import time
import unicodedata
from urllib.parse import urlparse

import httpx

BASE = "https://www.thesportsdb.com/api/v1/json/123"
HOSTS = {"www.thesportsdb.com", "r2.thesportsdb.com", "thesportsdb.com"}
SPORTS = {"rugby": {"rugby", "rugby union"}, "hockey": {"field hockey"},
          "nfl": {"american football"}, "mlb": {"baseball"},
          "tennis": {"tennis"}, "boxing": {"boxing"}}
INDIVIDUAL = {"tennis", "boxing"}
_CACHE = {}
_NEXT_BATCH = 0.0


def _key(value):
    return " ".join("".join(c for c in unicodedata.normalize("NFKD", str(value or "")).casefold()
                         if not unicodedata.combining(c)).split())


def _image(value):
    if not isinstance(value, str):
        return None
    try:
        parsed = urlparse(value)
        return value if parsed.scheme == "https" and parsed.hostname in HOSTS else None
    except ValueError:
        return None


def matched_logo(sport, name, payload):
    if not isinstance(payload, dict) or sport not in SPORTS:
        return None
    player = sport in INDIVIDUAL
    rows = payload.get("player" if player else "teams")
    if not isinstance(rows, list):
        return None
    matches = [r for r in rows if isinstance(r, dict) and
               _key(r.get("strSport")) in SPORTS[sport] and
               _key(r.get("strPlayer" if player else "strTeam")) == _key(name)]
    if len(matches) != 1:
        return None
    row = matches[0]
    if player:
        return _image(row.get("strCutout")) or _image(row.get("strThumb"))
    return _image(row.get("strBadge")) or _image(row.get("strTeamBadge"))


async def _lookup(client, sport, name):
    player = sport in INDIVIDUAL
    path, param = ("searchplayers.php", "p") if player else ("searchteams.php", "t")
    try:
        async with asyncio.timeout(2):
            response = await client.get(BASE + "/" + path, params={param: name})
        response.raise_for_status()
        if len(response.content) > 1_000_000:
            return None
        return matched_logo(sport, name, response.json())
    except (httpx.HTTPError, TimeoutError, ValueError):
        return None


async def enrich_live_logos(feeds):
    global _NEXT_BATCH
    now = time.monotonic()
    names = {}
    for sport, feed in feeds.items():
        if sport not in SPORTS:
            continue
        for game in feed.get("games", []):
            for field in ("home", "away"):
                name = game.get(field)
                if isinstance(name, str) and name.strip() and not game.get(field + "_logo"):
                    names[(sport, _key(name))] = name
    # No unbounded traffic or long-running artwork requests in the score path.
    for key in list(_CACHE):
        if _CACHE[key][0] <= now:
            del _CACHE[key]
    missing = [key for key in names if key not in _CACHE]
    if missing and now >= _NEXT_BATCH:
        _NEXT_BATCH = now + 60
        batch = missing[:4]
        async with httpx.AsyncClient(timeout=2, follow_redirects=False, trust_env=False) as client:
            values = await asyncio.gather(*(_lookup(client, key[0], names[key]) for key in batch))
        for key, value in zip(batch, values):
            if len(_CACHE) >= 2000:
                _CACHE.pop(next(iter(_CACHE)))
            _CACHE[key] = (now + (7 * 86400 if value else 3600), value)
    for sport, feed in feeds.items():
        for game in feed.get("games", []):
            for side in ("home", "away"):
                value = _CACHE.get((sport, _key(game.get(side))))
                if value and value[1] and not game.get(side+"_logo"):
                    game[side+"_logo"] = value[1]
