"""Bounded official LPF fallback; only factual scores from public Primera articles."""
import re
from datetime import date, timedelta
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit
from urllib.robotparser import RobotFileParser
from zoneinfo import ZoneInfo

from .espn_football_fallback import normalized_team, _apply_match

ORIGIN = "https://www.ligaprofesional.ar"
UA = "Latente"
TZ = ZoneInfo("America/Argentina/Buenos_Aires")
PATH = re.compile(r"^/notas/primera/(\d{4})/(\d{2})/(\d{2})/[\w-]+/$")
MONTHS = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()
DAY = re.compile(r"^(?:lunes|martes|miércoles|jueves|viernes|sábado|domingo)\s+(\d{1,2})\s+de\s+(" + "|".join(MONTHS) + r")$", re.I)
SCORE = re.compile(r"^(En juego|Finalizado|Final|Tiempo completo)\s*[:–-]?\s*(.+?)\s+(\d{1,2})\s*[–—-]\s*(.+?)\s+(\d{1,2})(?:\s+\((?:ESPN|TNT)[^()]*\))?$", re.I)


class Article(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links, self.lines = [], []
        self.in_p = False
        self.parts = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "a" and attrs.get("href"):
            self.links.append(attrs["href"])
        if tag == "p":
            self.in_p = "wp-block-paragraph" in attrs.get("class", "").split()
            self.parts = []
        elif self.in_p and tag == "br":
            self.parts.append("\n")

    def handle_data(self, data):
        if self.in_p:
            self.parts.append(data)

    def handle_endtag(self, tag):
        if tag == "p" and self.in_p:
            self.lines.extend(" ".join(line.split()) for line in "".join(self.parts).splitlines())
            self.in_p = False


def article_urls(html, now):
    parser = Article()
    parser.feed(html)
    result = []
    today = now.astimezone(TZ).date()
    for raw in parser.links:
        url = urljoin(ORIGIN, raw)
        parts = urlsplit(url)
        match = PATH.fullmatch(parts.path)
        if parts.scheme != "https" or parts.netloc != urlsplit(ORIGIN).netloc or not match:
            continue
        try:
            published = date(*map(int, match.groups()))
        except ValueError:
            continue
        if not today - timedelta(days=10) <= published <= today:
            continue
        url = ORIGIN + parts.path
        if url not in result:
            result.append(url)
    return result[:3]


def parse_scores(html, url, fixtures, now):
    path = PATH.fullmatch(urlsplit(url).path)
    if not path:
        return []
    parser = Article()
    parser.feed(html)
    day = None
    result = {}
    ambiguous = set()
    today = now.astimezone(TZ).date()
    for line in parser.lines:
        date_match = DAY.fullmatch(line)
        if date_match:
            try:
                day = date(int(path[1]), MONTHS.index(date_match[2].lower()) + 1, int(date_match[1]))
            except ValueError:
                day = None
            continue
        match = SCORE.fullmatch(line)
        if not day or not match or day != today:
            continue
        state, home, hg, away, ag = match.groups()
        status = "LIVE" if state.lower() == "en juego" else "FT"
        if int(hg) > 50 or int(ag) > 50:
            continue
        # Do not interpret a tied knockout final as a completed regulation result.
        if status == "FT" and hg == ag:
            continue
        candidates = [f for f in fixtures if f["league_id"] == 128
                      and f["kickoff"].astimezone(TZ).date() == day
                      and normalized_team(f["home"]) == normalized_team(home)
                      and normalized_team(f["away"]) == normalized_team(away)
                      and f["kickoff"] <= now <= f["kickoff"] + timedelta(hours=3 if status == "LIVE" else 7)]
        if len(candidates) != 1:
            continue
        fixture = candidates[0]
        event = dict(id=url, home=normalized_team(home), away=normalized_team(away),
                     kickoff=fixture["kickoff"], status=status, elapsed=None,
                     home_goals=int(hg), away_goals=int(ag))
        # Don't re-stamp an unchanged live article as fresh on every poll.
        if fixture.get("backup_provider") == "LPF" and status == "LIVE" and (
                fixture.get("home_goals"), fixture.get("away_goals"), fixture.get("status")) == (
                int(hg), int(ag), "LIVE"):
            continue
        if fixture["id"] in result and result[fixture["id"]][1] != event:
            ambiguous.add(fixture["id"])
        result[fixture["id"]] = (fixture, event)
    return [pair for key, pair in result.items() if key not in ambiguous]


def refresh_lpf(client, fixtures, now):
    fixtures = [f for f in fixtures if f["league_id"] == 128 and f["kickoff"] <= now
                and (f.get("status") in ("NS", "TBD") or f.get("backup_provider") == "LPF"
                     or f["updated_at"] <= now - timedelta(minutes=3))]
    if not fixtures:
        return set(), 0
    def read(url):
        response = client.get(url, headers={"Cache-Control": "no-cache"})
        response.raise_for_status()
        if len(response.content) > 2_000_000 or int(response.headers.get("Age", "0")) > 120:
            raise ValueError("stale or oversized LPF response")
        return response.text
    robots = RobotFileParser()
    robots.parse(read(ORIGIN + "/robots.txt").splitlines())
    if not robots.can_fetch(UA, ORIGIN + "/"):
        return set(), 1
    events, conflicting = {}, set()
    for url in article_urls(read(ORIGIN + "/"), now):
        if not robots.can_fetch(UA, url):
            continue
        for fixture, event in parse_scores(read(url), url, fixtures, now):
            key = fixture["id"]
            if key in events and any(events[key][1][k] != event[k] for k in ("status", "home_goals", "away_goals")):
                conflicting.add(key)
            events[key] = fixture, event
    applied = {key for key, (fixture, event) in events.items()
               if key not in conflicting and _apply_match(fixture, event, now, provider="LPF")}
    return applied, 0
