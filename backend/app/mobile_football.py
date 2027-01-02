"""Read only the public daily football lists, never fan out to match pages.

The mobile feed supplies no kickoff while live. Require one existing fixture
with the exact competition, local match date, sides, and a plausible clock.
"""
from collections import defaultdict
from datetime import timedelta
from html import unescape
import re
from zoneinfo import ZoneInfo

ZONE = ZoneInfo("Europe/Prague")  # default CET/CEST clock of the mobile lists
LEAGUES = {
    "ENGLAND: Premier League": 39, "SPAIN: LaLiga": 140,
    "ITALY: Serie A": 135, "GERMANY: Bundesliga": 78, "FRANCE: Ligue 1": 61,
    "PORTUGAL: Liga Portugal": 94, "NETHERLANDS: Eredivisie": 88,
    "ARGENTINA: Liga Profesional": 128, "BRAZIL: Serie A": 71, "USA: MLS": 253,
    "EUROPE: Champions League": 2, "EUROPE: Europa League": 3,
    "SOUTH AMERICA: Copa Libertadores": 13, "SOUTH AMERICA: Copa Sudamericana": 11,
}
ALIASES = {39: {"nottingham": "nottingham forest", "hull": "hull city",
                "newcastle united": "newcastle", "tottenham hotspur": "tottenham",
                "leeds united": "leeds", "ipswich town": "ipswich",
                "brighton hove albion": "brighton"}}
LIVE_CLASS = re.compile(r"""(?:^|\s)class=["']live["']""")
FINAL_CLASS = re.compile(r"""(?:^|\s)class=["']fin["']""")


def clean(fragment):
    return " ".join(unescape(re.sub(r"<[^>]*>", "", fragment)).split())


def _rows(html, label):
    heading = re.search(r"<h2[^>]*>(.*?)</h2>", html, re.S)
    body = re.search(r"""<div\s+id=["']score-data["'][^>]*>(.*?)</div>""", html, re.S)
    if not heading or clean(heading[1]) != f"Football » {label} » All Games" or not body:
        raise ValueError("Unrecognized daily football list")
    for block in re.split(r"<h4[^>]*>", body[1])[1:]:
        heading, _, rows = block.partition("</h4>")
        league = LEAGUES.get(clean(heading.split("<a")[0]).split(" - ")[0])
        if not league:
            continue
        for row in re.split(r"<br\s*/?>", rows):
            if len(row) > 4096:
                continue
            m = re.search(r"<span\b([^>]*)>(.*?)</span>(.*?)<a\b([^>]*)>(.*?)</a>", row, re.S)
            if not m:
                continue
            event = re.search(r"/match/([A-Za-z0-9_-]{4,32})/", m[4])
            score = re.fullmatch(r"(\d{1,2})\s*-\s*(\d{1,2})", clean(m[5]))
            home, _, away = clean(m[3]).partition(" - ")
            live = LIVE_CLASS.search(m[1]) and LIVE_CLASS.search(m[4])
            if not (event and score and home and away and (live or FINAL_CLASS.search(m[4]))):
                continue
            yield league, home, away, clean(m[2]), bool(live), {
                "id": event[1], "home_goals": int(score[1]), "away_goals": int(score[2]),
            }


def _phase(clock, live, kickoff, now):
    age = (now - kickoff).total_seconds() / 60
    if not live:
        if age >= 90 and clock == kickoff.astimezone(ZONE).strftime("%H:%M"):
            return "FT", None
        return None
    if not -5 <= age <= 165:
        return None
    if clock.lower() in {"ht", "half time", "half-time", "break"}:
        return ("HT", 45) if 40 <= age <= 90 else None
    match = re.fullmatch(r"(\d{1,2})(?:\+\d{0,2})?['’]", clock)
    if not match:
        return None
    minute = int(match[1])
    if not 1 <= minute <= 90 or not -5 <= age - minute <= 50:
        return None
    return ("1H" if minute <= 45 else "2H"), minute


def verified_scores(html, label, fixtures, now, normalize):
    def key(league, home, away):
        names = ALIASES.get(league, {})
        a, b = normalize(home), normalize(away)
        return league, names.get(a, a), names.get(b, b)

    day = now.astimezone(ZONE).date() - timedelta(days=int(label == "Yesterday"))
    existing, reported = defaultdict(list), defaultdict(list)
    for f in fixtures:
        if f["kickoff"].astimezone(ZONE).date() == day:
            existing[key(f["league_id"], f["home"], f["away"])].append(f)
    for league, home, away, clock, live, event in _rows(html, label):
        reported[key(league, home, away)].append((clock, live, event))
    for identity, matches in existing.items():
        rows = reported[identity]
        if len(matches) != 1 or len(rows) != 1:
            continue
        f = matches[0]
        clock, live, event = rows[0]
        phase = _phase(clock, live, f["kickoff"], now)
        if phase:
            yield f, dict(event, status=phase[0], elapsed=phase[1])
