"""Cached live-only supplement for the small home scoreboard.

Read the public mobile live lists, never detail pages. They give an observation
time, not a kickoff, so these rows must not be imported into fixture history.
"""
import asyncio
from datetime import datetime, timezone
from html import unescape
import re
import time

import httpx

# The field-hockey and ice-hockey feeds are unrelated.
SPORTS = {
    "nba": ("basketball", "Basketball"),
    "rugby": ("rugby-union", "Rugby Union"),
    "hockey": ("field-hockey", "Field hockey"),
    "boxing": ("boxing", "Boxing"),
    "tennis": ("tennis", "Tennis"),
    "nfl": ("american-football", "Am. football"),
    "mlb": ("baseball", "Baseball"),
}
SOURCE = "Flashscore.mobi"
_CACHE = {}
_LOCK = asyncio.Lock()


def _text(fragment):
    return " ".join(unescape(re.sub(r"<[^>]*>", "", fragment)).split())


def _phase(label, sport):
    if re.search(r"postpon|cancel|abandon|susp|delay|interrupted|finished|^FT$|^final|^KO|^TKO", label, re.I):
        return None
    if label.lower() in {"ht", "half time", "half-time", "break", "interval"}:
        return "Descanso"
    if sport == "nba":
        quarter = re.fullmatch(r"([1-4])(?:st|nd|rd|th) Quarter", label, re.I)
        if quarter:
            return f"Cuarto {quarter[1]}"
        if label.lower() in {"ot", "overtime", "extra time"}:
            return "Prórroga"
        if label.lower() in {"halftime", "quarter break"}:
            return "Descanso"
        return None
    if re.fullmatch(r"\d{1,3}\+?['’]|\d{1,2}:\d{2}", label):
        return label
    number = re.search(r"\d{1,2}", label)
    if number:
        unit = {"rugby": "Tiempo", "hockey": "Cuarto", "nfl": "Cuarto",
                "mlb": "Entrada", "boxing": "Round", "tennis": "Set"}[sport]
        return f"{unit} {number.group()}"
    return "En juego"


def parse_live(sport, html, observed):
    """Require the right sport, LIVE filter, live phase and live score link."""
    heading = re.search(r"<h2[^>]*>(.*?)</h2>", html, re.S)
    section = re.search(r"""<div\s+id=["']score-data["'][^>]*>(.*?)</div>""", html, re.S)
    if not section or not heading or _text(heading[1]) != f"{SPORTS[sport][1]} » Today » LIVE":
        raise ValueError("Unrecognized live list")
    games = {}
    for block in re.split(r"<h4[^>]*>", section[1])[1:]:
        header, _, rows = block.partition("</h4>")
        league = _text(header.split("<a")[0])
        if sport == "nba" and not re.fullmatch(r"USA:\s*NBA(?:\s*-\s*(?:Regular Season|Play Offs|Playoffs|Finals))?", league, re.I):
            continue
        if sport in {"nfl", "mlb"} and not re.match(rf"^USA:\s*{sport}(?:\s*-|$)", league, re.I):
            continue
        for row in re.split(r"<br\s*/?>", rows):
            if len(row) > 4096:
                continue
            match = re.search(r"<span\b([^>]*)>(.*?)</span>(.*?)<a\b([^>]*)>(.*?)</a>", row, re.S)
            if not match or not all(re.search(r"""class=["']live["']""", attrs)
                                    for attrs in (match[1], match[4])):
                continue
            event = re.search(r"/match/([A-Za-z0-9_-]{4,32})/", match[4])
            phase = _phase(_text(match[2]), sport)
            home, _, away = _text(match[3]).partition(" - ")
            if not event or not phase or not home or not away or max(len(home), len(away)) > 100:
                continue
            score = re.fullmatch(r"(\d{1,3})\s*-\s*(\d{1,3})", _text(match[5]))
            if sport == "nba" and not score:
                continue
            # A bout is never a points tally inferred from the round number.
            if sport == "boxing":
                score = None
            games[event[1]] = {
                "id": f"fs-{sport}-{event[1]}", "home": home, "away": away,
                "state": "in", "completed": False, "status_detail": phase,
                "home_score": int(score[1]) if score else None,
                "away_score": int(score[2]) if score else None,
                "observed_at": observed.isoformat(), "provider": SOURCE,
                "league": league[:100],
            }
    return list(games.values())[:80]


async def _load(client, sport):
    path = SPORTS[sport][0]
    ttl = 180
    try:
        async with asyncio.timeout(4):
            response = await client.get(f"https://www.flashscore.mobi/{path}/?s=2")
        if response.status_code in (403, 429):
            ttl = 900
        response.raise_for_status()
        if len(response.content) > 1_000_000 or int(response.headers.get("age", "0")) > 120:
            raise ValueError("Invalid live response")
        now = datetime.now(timezone.utc)
        games = parse_live(sport, response.text, now)
        result = {"available": True, "games": games, "updated_at": now.isoformat()}
        ttl = 45 if games else 120
    except (httpx.HTTPError, TimeoutError, ValueError):
        result = {"available": False, "games": []}
    _CACHE[sport] = (time.monotonic() + ttl, result)


async def live_sports():
    # One refresh per expired sport per worker, including empty days and failures.
    async with _LOCK:
        due = [sport for sport in SPORTS if _CACHE.get(sport, (0,))[0] <= time.monotonic()]
        if due:
            async with httpx.AsyncClient(timeout=3, follow_redirects=False, trust_env=False,
                                         headers={"User-Agent": "Latente/1.0 (+https://latente.ar/)"}) as client:
                await asyncio.gather(*(_load(client, sport) for sport in due))
        return {sport: _CACHE[sport][1] for sport in SPORTS}
