#!/usr/bin/env python3
"""Latente: hourly WEB-only sports editorial cards. No Instagram publishing.

All facts are from the Latente API snapshots and dated, attributed RSS items.
A missing/invalid source creates no card; unchanged fingerprints create no
duplicate JPEG or deployment. GitHub Actions pushes only changed website assets.
"""
from __future__ import annotations

import hashlib
from concurrent.futures import ThreadPoolExecutor, as_completed
import html
import json
import logging
import os
import re
import time
from datetime import date, datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.parse import urlencode, urlparse
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo
import xml.etree.ElementTree as ET

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "frontend" / "public"
DEST = PUBLIC / "social" / "hora"
IMAGES = DEST / "img"
DATA = DEST / "data.json"
STATE = ROOT / "marketing" / "social-hourly-state.json"
LOGO = PUBLIC / "latente-logo-3d.png"
TZ = ZoneInfo("America/Argentina/Buenos_Aires")
BASE = "https://latente.ar"
ORDER = ("futbol", "nba", "rugby", "tenis", "nfl", "nhl")
SPORT_LABEL = {"futbol": "FÚTBOL", "nba": "NBA", "rugby": "RUGBY",
               "tenis": "TENIS", "nfl": "NFL", "nhl": "NHL",
               "f1": "FÓRMULA 1", "mlb": "MLB", "wnba": "WNBA",
               "basketball": "BÁSQUET", "golf": "GOLF", "cricket": "CRICKET",
               "boxing": "BOXEO", "mma": "MMA", "motogp": "MOTOGP",
               "hockey":"HOCKEY CÉSPED","handball":"HANDBALL",
               "volleyball":"VÓLEY","badminton":"BÁDMINTON",
               "poker":"PÓKER","afl":"FÚTBOL AUSTRALIANO"}
# RSS solamente; el cron NO agrega nuevas consultas a API-Sports.
NEWS_ONLY_ORDER = ("f1", "mlb", "wnba", "basketball", "golf", "cricket", "boxing", "mma", "motogp",
                   "hockey", "handball", "volleyball", "badminton", "poker", "afl")
NEWS_ORDER = ORDER + NEWS_ONLY_ORDER
SOURCE_FEEDS = {
    "futbol": ("https://www.ole.com.ar/rss/ultimas-noticias/",
               "https://feeds.bbci.co.uk/sport/football/rss.xml",
               "https://www.espn.com/espn/rss/soccer/news"),
    "nba": ("https://feeds.bbci.co.uk/sport/basketball/rss.xml",
            "https://www.espn.com/espn/rss/nba/news"),
    "rugby": ("https://feeds.bbci.co.uk/sport/rugby-union/rss.xml",
              "https://www.espn.com/espn/rss/rugby/news"),
    "tenis": ("https://feeds.bbci.co.uk/sport/tennis/rss.xml",
              "https://www.espn.com/espn/rss/tennis/news"),
    "nfl": ("https://feeds.bbci.co.uk/sport/american-football/rss.xml",
            "https://www.espn.com/espn/rss/nfl/news"),
    "nhl": ("https://thehockeynews.com/rss/THNHOME/full/",
            "https://www.espn.com/espn/rss/nhl/news"),
    "f1": ("https://es.motorsport.com/rss/f1/news/",
           "https://feeds.bbci.co.uk/sport/formula1/rss.xml",),
    "mlb": ("https://www.espn.com/espn/rss/mlb/news",),
    "wnba": ("https://www.espn.com/espn/rss/wnba/news",),
    "basketball": ("https://feeds.bbci.co.uk/sport/basketball/rss.xml",),
    "golf": ("https://feeds.bbci.co.uk/sport/golf/rss.xml",),
    "cricket": ("https://feeds.bbci.co.uk/sport/cricket/rss.xml",),
    "boxing": ("https://feeds.bbci.co.uk/sport/boxing/rss.xml",),
    "mma": ("https://feeds.bbci.co.uk/sport/mixed-martial-arts/rss.xml",),
    "motogp": ("https://es.motorsport.com/rss/motogp/news/",
               "https://feeds.bbci.co.uk/sport/motorsport/rss.xml",),
    "afl": ("https://www.afl.com.au/rss",),
}

# Google News search is a fallback index, NOT a claim of primary-source fact checking.
# Search by explicit discipline; the linked publisher is identified on each card.
GOOGLE_NEWS_QUERIES = {
    "futbol": '"fútbol" "liga argentina" OR "libertadores"',
    "nba": '"NBA" resultados',
    "rugby": '"rugby" "Los Pumas" OR "Six Nations"',
    "tenis": '"ATP" OR "WTA" tenis',
    "nfl": '"NFL" football',
    "nhl": '"NHL" hockey',
    "f1": '"Fórmula 1" pilotos',
    "mlb": '"MLB" béisbol',
    "wnba": '"WNBA" baloncesto',
    "basketball": '"FIBA" baloncesto',
    "golf": '"PGA Tour" golf',
    "cricket": '"ICC" cricket',
    "boxing": '"boxeo" "WBC" OR "WBA"',
    "mma": '"UFC" artes marciales mixtas',
    "motogp": '"MotoGP" carrera',
    "hockey": '"hockey sobre césped" "Leonas" OR "Leones"',
    "handball": '"handball" "IHF" OR "Argentina"',
    "volleyball": '"voleibol" "FIVB" OR "Volleyball World"',
    "badminton": '"bádminton" "BWF"',
    "poker": '"póker" "WSOP" OR "PokerStars"',
    "afl": '"AFL" "Australian rules football"',
}

def google_news_feed(sport: str) -> str:
    return "https://news.google.com/rss/search?" + urlencode({
        "q": GOOGLE_NEWS_QUERIES[sport] + " when:7d",
        "hl": "es-419", "gl": "AR", "ceid": "AR:es-419",
    })

def rss_image(item: ET.Element) -> str:
    # Only images explicitly provided by the RSS publisher are displayed.
    for node in item.iter():
        name = node.tag.rsplit("}", 1)[-1].lower()
        url = node.attrib.get("url", "")
        if name not in ("thumbnail", "content", "enclosure") or not url:
            continue
        if name == "enclosure" and not node.attrib.get("type", "").startswith("image/"):
            continue
        host = (urlparse(url).hostname or "").lower()
        if urlparse(url).scheme == "https" and host and "." in host and len(url) < 1200:
            return url
    return ""


# Explicitly dated, source-backed editorial rescue edition.
# Editorial rescue items expire after one calendar day; no week-old archives.
CURATED_NEWS = [
    {"sport":"f1","title":"La F1 anticipa cinco claves del Gran Premio de Las Vegas 2026",
     "source":"Formula 1","source_url":"https://www.formula1.com/en/latest/article/its-race-week-5-storylines-were-excited-about-ahead-of-the-2026-las-vegas-grand-prix.3fjavheTbHD8fjZI0i7BWd",
     "date":"2026-11-16",
     "summary":"La Fórmula 1 llega a Las Vegas para la 21.ª fecha de 2026. Chris Medland repasa los cinco temas principales de la previa del Gran Premio.",
     "thumb_image":"/social/hora/thumbs/f1-las-vegas-2026-demo.webp"},
]

def curated_news(now: datetime, sport: str) -> list[dict]:
    today = now.astimezone(TZ).date()
    found = []
    for row in CURATED_NEWS:
        if row["sport"] != sport:
            continue
        item_day = date.fromisoformat(row["date"])
        if not timedelta(0) <= (today - item_day) <= timedelta(days=NEWS_ARCHIVE_DAYS):
            continue
        item = {"kind":"noticias", "sport":sport,
                "id":"curated-" + sport + "-" + row["date"].replace("-", ""),
                "title":row["title"],"detail":"Noticia publicada por la fuente indicada.",
                "competition":SPORT_LABEL[sport], "source":row["source"],
                "source_url":row["source_url"],"date":row["date"],"verified":True}
        if row.get("summary"):
            item["summary"] = row["summary"]
        if row.get("thumb_image"):
            item["thumb_image"] = row["thumb_image"]
        found.append(item)
    return found

TRUSTED_NEWS_HOSTS = {"www.bbc.co.uk", "www.bbc.com", "www.espn.com",
                      "www.espn.co.uk", "www.espn.in", "feeds.bbci.co.uk",
                      "thehockeynews.com", "www.thehockeynews.com",
                      "www.afl.com.au", "www.ole.com.ar", "es.motorsport.com", "news.google.com"}
FOOTBALL_RANK = {128: 0, 13: 1, 11: 2, 130: 3, 2: 4, 3: 5,
                 39: 6, 140: 7, 135: 8, 78: 9, 61: 10, 71: 11}
RUGBY_PRIORITY = ("urba", "championship", "top-14", "premiership",
                  "six-nations", "urc", "test-matches")
MAX_NEWS_PER_SPORT = 3
NEWS_LOOKBACK_HOURS = 36
NEWS_ARCHIVE_DAYS = 1
MAX_MATCHES_PER_SPORT = 8
MAX_BYTES = 8_000_000
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
log = logging.getLogger("latente.social_hourly")


def fetch(url: str, *, max_bytes: int = 2_000_000) -> bytes:
    if urlparse(url).scheme != "https":
        raise ValueError("Solo HTTPS")
    request = Request(url, headers={"Accept": "application/json, application/rss+xml, application/xml",
                                    "User-Agent": "LatenteEditorialBot/1.0 (https://latente.ar)"})
    for attempt in range(3):
        try:
            with urlopen(request, timeout=16) as response:
                if response.status != 200:
                    raise ValueError("Respuesta no exitosa")
                result = response.read(max_bytes + 1)
            if len(result) > max_bytes:
                raise ValueError("Fuente demasiado grande")
            return result
        except (OSError, ValueError):
            if attempt == 2:
                raise
            time.sleep(attempt + 1)
    raise RuntimeError("Fuente inalcanzable")


def api(path: str) -> dict:
    item = json.loads(fetch(BASE + path))
    if not isinstance(item, dict) or not isinstance(item.get("data"), (dict, list)):
        raise ValueError("Formato API inválido")
    return item


def parse_datetime(raw: object) -> datetime | None:
    if not isinstance(raw, str) or not raw.strip():
        return None
    try:
        t = datetime.fromisoformat(raw.replace("Z", "+00:00"))
        return t if t.tzinfo is not None else None
    except ValueError:
        return None


def local_day(raw: str) -> str:
    moment = parse_datetime(raw)
    return moment.astimezone(TZ).date().isoformat() if moment else ""


def time_arg(raw: str) -> str:
    moment = parse_datetime(raw)
    return moment.astimezone(TZ).strftime("%H:%M") if moment else ""


def clean(value: object, limit=190) -> str:
    if not isinstance(value, str):
        return ""
    return re.sub(r"\s+", " ", html.unescape(value)).strip()[:limit]


def keyify(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()[:22]


def accept_game(sport: str, match: dict, day: str, league: str, source: str) -> dict | None:
    if not isinstance(match, dict):
        return None
    event_id = str(match.get("id") or "").strip()
    kickoff = match.get("date") or match.get("kickoff") or ""
    if not event_id or local_day(str(kickoff)) != day:
        return None
    home = match.get("home")
    away = match.get("away")
    if isinstance(home, dict):
        home = home.get("name")
    if isinstance(away, dict):
        away = away.get("name")
    home, away = clean(home, 60), clean(away, 60)
    if not home or not away or home == away:
        return None
    game_league = clean(match.get("league") if isinstance(match.get("league"), str) else league, 70)
    if not game_league:
        return None
    status = clean(match.get("status"), 45)
    completed = bool(match.get("completed")) or status.upper() in {"FT", "AET", "PEN"}
    hs, as_ = match.get("home_score", match.get("home_goals")), match.get("away_score", match.get("away_goals"))
    # Show scores only after confirmed completion; don't mistake a partial score for final.
    score = (str(hs) + " – " + str(as_)) if completed and type(hs) is int and type(as_) is int else ""
    title = home + " vs. " + away
    return {"kind": "partidos", "sport": sport, "id": "game:" + sport + ":" + event_id,
            "title": title, "detail": "Final: " + score if score else "Inicio: " + time_arg(str(kickoff)) + " (ARG)",
            "competition": game_league, "source": source, "source_url": BASE + ("/partidos-hoy/" if sport == "futbol" else "/#/sport/" + sport),
            "date": day, "time_arg": time_arg(str(kickoff)), "home": home, "away": away,
            "status": "FINAL" if score else "PROGRAMADO / EN JUEGO",
            "score": score, "verified": True}


def football_today(day: str) -> list:
    rows = []
    offset = 0
    while offset < 1800:
        payload = api("/api/fixtures?" + urlencode({
            "date": day, "tz": "America/Argentina/Buenos_Aires", "limit": 300, "offset": offset}))
        meta = payload.get("meta") or {}
        if meta.get("mode") != "api" or meta.get("stale"):
            raise ValueError("Fútbol: snapshot no verificado o modo demo")
        data = payload["data"]
        if not isinstance(data, list):
            raise ValueError("Fútbol: lista inválida")
        for m in data:
            if not isinstance(m, dict) or m.get("league_id") not in FOOTBALL_RANK:
                continue
            lg = m.get("league") or {}
            league = lg.get("name") if isinstance(lg, dict) else ""
            m = dict(m)
            m["date"] = m.get("kickoff")
            rows.append((FOOTBALL_RANK[m["league_id"]], accept_game(
                "futbol", m, day, league, "Latente / API-Football")))
        offset += len(data)
        if not data or offset >= int(meta.get("total") or 0):
            break
    rows.sort(key=lambda item: item[0])
    return [x for _, x in rows if x][:MAX_MATCHES_PER_SPORT]


def espn_today(sport: str, day: str) -> list:
    endpoint = "tennis" if sport == "tenis" else sport
    payload = api("/api/scoreboard/" + endpoint + "?" + urlencode({"day": day}))
    info = payload["data"]
    if not isinstance(info, dict) or not info.get("available") or info.get("stale"):
        return []
    if info.get("provider") not in {"ESPN", "API-Sports"}:
        return []
    source = info["provider"] + " / Latente"
    games = [accept_game(sport, m, day, clean(m.get("league")) or SPORT_LABEL[sport], source)
             for m in info.get("games", []) if isinstance(m, dict)]
    return sorted((x for x in games if x), key=lambda g: g["time_arg"])[:MAX_MATCHES_PER_SPORT]


def rugby_today(day: str) -> list:
    result, used = [], set()
    # The existing local Rugby API carries real competition and status data.
    for comp in RUGBY_PRIORITY:
        try:
            info = api("/api/rugby/" + comp)["data"]
            if not isinstance(info, dict) or not info.get("available"):
                continue
            name = clean(info.get("league_name")) or comp
            for m in info.get("games", []):
                game = accept_game("rugby", m, day, name, clean(info.get("provider")) or "Latente Rugby")
                if game and game["id"] not in used:
                    used.add(game["id"])
                    result.append(game)
        except (OSError, ValueError, KeyError) as exc:
            log.warning("Rugby %s: %s", comp, type(exc).__name__)
    return sorted(result, key=lambda g: g["time_arg"])[:MAX_MATCHES_PER_SPORT]


def rss_items(sport: str, now: datetime) -> list:
    candidates = []
    valid_feeds = 0
    for feed in (*SOURCE_FEEDS.get(sport, ()), google_news_feed(sport)):
        try:
            root = ET.fromstring(fetch(feed))
            valid_feeds += 1
            for item in root.findall(".//item"):
                title = clean(item.findtext("title"), 175)
                url = clean(item.findtext("link"), 600)
                raw = item.findtext("pubDate")
                if not title or not url or not raw:
                    continue
                # Motorsport mezcla disciplinas; evitar titulares de F1 dentro de MotoGP.
                if sport == "motogp" and not re.search(r"\b(motogp|moto gp|marquez|bagnaia|acosta)\b", title, re.I):
                    continue
                host = (urlparse(url).hostname or "").lower()
                if urlparse(url).scheme != "https" or host not in TRUSTED_NEWS_HOSTS:
                    continue
                # Google News can help the editor discover links, but its RSS
                # URL is not a direct publisher article or validated photo.
                if host == "news.google.com":
                    continue
                if host == "www.ole.com.ar" and sport == "futbol" and not re.search(
                    r"\b(fútbol|futbol|boca|river|clausura|messi|liga|libertadores|sudamericana|selección|gol|fixture)\b", title, re.I):
                    continue
                published = parsedate_to_datetime(raw)
                if published.tzinfo is None:
                    continue
                age = now - published.astimezone(timezone.utc)
                if not timedelta(0) <= age <= timedelta(hours=NEWS_LOOKBACK_HOURS):
                    continue
                publisher = clean(item.findtext("source"), 90)
                source = ("Google Noticias · " + publisher if host == "news.google.com" and publisher
                          else "Google Noticias" if host == "news.google.com"
                          else "BBC Sport" if "bbc" in host
                          else "The Hockey News" if "hockeynews" in host
                          else "Olé" if "ole.com.ar" in host
                          else "Motorsport.com ES" if "motorsport.com" in host
                          else "ESPN")
                # Use the publisher's own RSS description as a short factual excerpt.
                # Never synthesize a story from its headline.
                rss_description = item.findtext("description") or ""
                rss_summary = clean(re.sub(r"<[^>]*>", " ", rss_description), 165)
                if rss_summary.strip().casefold() == title.strip().casefold():
                    rss_summary = ""
                candidates.append({
                    "kind": "noticias", "sport": sport, "id": "news:" + keyify(url),
                    "title": title, "detail": "Titular atribuido. Leer la noticia en su fuente.",
                    "competition": SPORT_LABEL[sport], "source": source,
                    "source_url": url, "published_at": published.isoformat(),
                    "date": published.astimezone(TZ).date().isoformat(), "verified": True,
                    "summary": rss_summary, "source_image": rss_image(item)})
        except (OSError, ValueError, ET.ParseError, TypeError) as exc:
            log.warning("RSS %s (%s): %s", sport, feed, type(exc).__name__)
    if valid_feeds == 0:
        raise ValueError("Sin RSS disponibles para " + sport)
    # Prioritize newest and avoid a link occurring twice en la misma consulta.
    ranked = sorted(candidates, key=lambda x: x["published_at"], reverse=True)
    return list({x["id"]: x for x in ranked}.values())[:MAX_NEWS_PER_SPORT]


def fingerprint(item: dict) -> str:
    # No timestamp generated by the bot: updates only when substantive facts change.
    base = {k: item.get(k) for k in
            ("id", "kind", "sport", "date", "published_at", "title", "detail", "competition", "time_arg", "score", "status", "source_url", "source_image", "summary", "thumb_image")}
    return hashlib.sha256(json.dumps(base, sort_keys=True, ensure_ascii=False).encode()).hexdigest()


def fnt(size: int, bold=False):
    return ImageFont.truetype(FONT_BOLD if bold else FONT, size=size)


def fit_lines(draw, text: str, font, width: int, limit: int) -> list[str]:
    result = []
    line = ""
    for word in text.split():
        candidate = (line + " " + word).strip()
        if draw.textbbox((0, 0), candidate, font=font)[2] > width and line:
            result.append(line)
            line = word
        else:
            line = candidate
    if line:
        result.append(line)
    if len(result) > limit:
        result = result[:limit]
        while result[-1] and draw.textbbox((0, 0), result[-1] + "…", font=font)[2] > width:
            result[-1] = result[-1][:-1]
        result[-1] += "…"
    return result


def render(item: dict, output: Path) -> None:
    if not LOGO.is_file():
        raise RuntimeError("No existe logo Latente original")
    image = Image.new("RGB", (1080, 1350), "#081727")
    draw = ImageDraw.Draw(image)
    accent = "#0ce5ed" if item["kind"] == "noticias" else "#ffa029"
    draw.polygon([(500, 0), (1080, 0), (1080, 570), (870, 445)], fill="#0c2942")
    draw.polygon([(0, 1010), (280, 1120), (1080, 790), (1080, 1350), (0, 1350)],
                 fill="#10243a")
    for i in range(14):
        draw.line([(0, 540 + i * 3), (1080, 350 + i * 6)], fill="#123d53", width=2)
    draw.rounded_rectangle((45, 42, 1035, 230), 27, fill="#122a3c", outline=accent, width=4)
    with Image.open(LOGO) as logo:
        logo = logo.convert("RGBA")
        logo.thumbnail((790, 162), Image.Resampling.LANCZOS)
        x = (1080 - logo.width) // 2
        image.paste(logo, (x, 56 + (166 - logo.height) // 2), logo)
    draw.rounded_rectangle((54, 274, 1026, 345), 18, fill=accent)
    header = ("# NOTICIAS | " if item["kind"] == "noticias" else "# PARTIDOS DEL DÍA | ") + SPORT_LABEL[item["sport"]]
    draw.text((84, 286), header, font=fnt(31, True), fill="#041521")
    draw.text((72, 390), item["date"] + "  |  HORA ARGENTINA", font=fnt(33), fill="#b2d3e1")
    draw.rounded_rectangle((54, 480, 1026, 990), 36, fill="#123044", outline=accent, width=5)
    titlefont = fnt(67 if item["kind"] == "noticias" else 59, True)
    for i, line in enumerate(fit_lines(draw, item["title"], titlefont, 860, 5)):
        draw.text((94, 550 + i * 87), line, font=titlefont, fill="white")
    if item["kind"] == "partidos":
        draw.text((94, 885), clean(item["competition"], 48), font=fnt(29), fill=accent)
        draw.text((94, 940), clean(item["detail"], 48), font=fnt(27, True), fill="#d4ecf4")
    else:
        draw.text((94, 940), "FUENTE: " + item["source"], font=fnt(29, True), fill=accent)
    draw.text((60, 1052), "# " + SPORT_LABEL[item["sport"]] + " | " + item["kind"].upper(),
              font=fnt(34, True), fill="#d5f6ff")
    draw.rounded_rectangle((50, 1130, 1030, 1260), 24, fill="#fa9c24")
    draw.text((90, 1170), "SEGUÍ TODO EN LATENTE.AR", font=fnt(41, True), fill="#101c2b")
    draw.text((58, 1301), "Datos atribuidos y verificados | Latente", font=fnt(23), fill="#bad5dd")
    output.parent.mkdir(parents=True, exist_ok=True)
    image.save(output, "JPEG", quality=83, optimize=True, subsampling=1)
    with Image.open(output) as check:
        if check.format != "JPEG" or check.size != (1080, 1350):
            raise RuntimeError("JPEG inválido")
    if output.stat().st_size >= MAX_BYTES:
        raise RuntimeError("JPEG demasiado grande")


def load_json(path: Path, default: dict) -> dict:
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
        return value if isinstance(value, dict) else default
    except (FileNotFoundError, ValueError):
        return default


def legacy_cards(value: object) -> list[dict]:
    """Read either historical container, ignoring malformed individual entries."""
    rows = value.values() if isinstance(value, dict) else value if isinstance(value, list) else []
    return [dict(row) for row in rows if isinstance(row, dict)
            and isinstance(row.get("id"), str) and row["id"].strip()
            and row.get("kind") in {"noticias", "partidos"}
            and row.get("sport") in NEWS_ORDER
            and all(isinstance(row.get(k), str) and row[k].strip()
                    for k in ("title", "date", "competition", "detail", "source", "source_url"))
            and urlparse(row["source_url"]).scheme == "https"]


def validate_jpeg(path: Path) -> None:
    if not path.is_file() or not 0 < path.stat().st_size < MAX_BYTES:
        raise ValueError("JPEG ausente o tamaño inválido: " + path.name)
    with Image.open(path) as image:
        if image.format != "JPEG" or image.size != (1080, 1350):
            raise ValueError("Formato o dimensiones inválidos: " + path.name)
        image.verify()
    with Image.open(path) as image:
        image.load()  # verify() alone does not detect truncated pixel streams.


def image_card(item: dict) -> dict:
    """Rebuild missing, legacy SVG, or corrupt images using verified card facts."""
    digest = fingerprint(item)
    filename = keyify(item["id"]) + "-" + digest[:12] + ".jpg"
    path = IMAGES / filename
    try:
        validate_jpeg(path)
    except (OSError, ValueError):
        temporary = path.with_suffix(".jpg.tmp")
        try:
            render(item, temporary)
            validate_jpeg(temporary)
            os.replace(temporary, path)
        finally:
            temporary.unlink(missing_ok=True)
    return {**item, "image": "/social/hora/img/" + filename,
            "fingerprint": digest, "image_sha256": hashlib.sha256(path.read_bytes()).hexdigest()}


def material(payload: dict) -> list[tuple]:
    return [(c.get("id"), c.get("fingerprint"), c.get("image"), c.get("image_sha256"))
            for c in legacy_cards(payload.get("items"))]


def validate_edition(payload: dict, *, now: datetime | None = None,
                     public: Path | None = None, images: bool = True) -> None:
    """Fail closed on stale or incomplete editions before committing any assets."""
    now = now or datetime.now(timezone.utc)
    public = public or PUBLIC
    checked = parse_datetime(payload.get("source_checked_at"))
    if not checked or not timedelta(minutes=-5) <= now - checked <= timedelta(hours=3):
        raise ValueError("Edición desactualizada: última consulta supera tres horas")
    if payload.get("date_arg") != now.astimezone(TZ).date().isoformat():
        raise ValueError("La edición no corresponde al día de Argentina")
    rows = payload.get("items")
    if not isinstance(rows, list) or not rows or len(legacy_cards(rows)) != len(rows):
        raise ValueError("Edición vacía o tarjetas incompletas")
    seen = set()
    for card in rows:
        if card["id"] in seen:
            raise ValueError("Tarjeta duplicada: " + card["id"])
        seen.add(card["id"])
        if card.get("fingerprint") != fingerprint(card):
            raise ValueError("Fingerprint inválido: " + card["id"])
        expected = "/social/hora/img/" + keyify(card["id"]) + "-" + card["fingerprint"][:12] + ".jpg"
        if card.get("image") != expected:
            raise ValueError("Ruta JPEG inválida: " + card["id"])
        if card["kind"] == "partidos":
            if card["date"] != payload["date_arg"]:
                raise ValueError("Partido de otra fecha: " + card["id"])
        else:
            published = parse_datetime(card.get("published_at"))
            if published:
                recent = timedelta(0) <= now - published <= timedelta(hours=NEWS_LOOKBACK_HOURS)
            else:
                try:
                    recent = 0 <= (now.astimezone(TZ).date() - date.fromisoformat(card["date"])).days <= NEWS_ARCHIVE_DAYS
                except ValueError:
                    recent = False
            if not recent:
                raise ValueError("Noticia desactualizada: " + card["id"])
        if images:
            path = public / expected.lstrip("/")
            validate_jpeg(path)
            if card.get("image_sha256") != hashlib.sha256(path.read_bytes()).hexdigest():
                raise ValueError("Hash JPEG inválido: " + card["id"])


def atomic_json(path: Path, payload: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix + ".tmp")
    temporary.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    os.replace(temporary, path)


def main() -> None:
    now = datetime.now(timezone.utc)
    day = now.astimezone(TZ).date().isoformat()
    previous = load_json(STATE, {"schema_version": 1, "fingerprints": {}, "cards": {}})
    old = load_json(DATA, {})
    seen = previous.get("fingerprints")
    seen = dict(seen) if isinstance(seen, dict) else {}
    # The old public JSON may be the only surviving state after an interrupted run.
    cards = {c["id"]: c for c in legacy_cards(old.get("items"))}
    cards.update({c["id"]: c for c in legacy_cards(previous.get("cards"))})
    all_items = {"noticias": {s: [] for s in NEWS_ORDER}, "partidos": {s: [] for s in ORDER}}
    errors = []
    successful = 0
    source_status = {}
    # Independent feeds must not block one another: a slow RSS host cannot
    # exhaust the entire scheduled job before other sports are consulted.
    with ThreadPoolExecutor(max_workers=8) as pool:
        futures = {pool.submit(rss_items, sport, now): sport for sport in NEWS_ORDER}
        for future in as_completed(futures):
            sport = futures[future]
            try:
                all_items["noticias"][sport] = future.result()
                successful += 1
                source_status["news:" + sport] = {"ok": True, "items": len(all_items["noticias"][sport])}
            except Exception as exc:
                errors.append("news:" + sport + ":" + type(exc).__name__)
                source_status["news:" + sport] = {"ok": False, "items": 0}
                log.warning("Noticias %s: %s", sport, str(exc)[:160])
    # When a feed has gaps, show a dated and sourced item from the verified
    # editorial rescue edition, never an invented same-day headline.
    for sport in NEWS_ORDER:
        have={x.get("source_url") for x in all_items["noticias"][sport]}
        for item in curated_news(now, sport):
            if len(all_items["noticias"][sport]) >= MAX_NEWS_PER_SPORT:
                break
            if item["source_url"] not in have:
                all_items["noticias"][sport].append(item)
                have.add(item["source_url"])
    def load_matches(sport):
        return (football_today(day) if sport == "futbol" else rugby_today(day)
                if sport == "rugby" else espn_today(sport, day))
    with ThreadPoolExecutor(max_workers=6) as pool:
        futures = {pool.submit(load_matches, sport): sport for sport in ORDER}
        for future in as_completed(futures):
            sport = futures[future]
            try:
                all_items["partidos"][sport] = future.result()
                successful += 1
                source_status["matches:" + sport] = {"ok": True, "items": len(all_items["partidos"][sport])}
            except Exception as exc:
                errors.append("matches:" + sport + ":" + type(exc).__name__)
                source_status["matches:" + sport] = {"ok": False, "items": 0}
                log.warning("Partidos %s: %s", sport, str(exc)[:160])
    if successful < 6:
        raise RuntimeError("Fuentes insuficientes: sin publicación. " + ", ".join(errors))
    if not any(rows for sports in all_items.values() for rows in sports.values()):
        raise RuntimeError("Sin información reciente de fuentes: no se renueva la fecha de contenido viejo")
    changed = 0
    selected = []
    selected_ids = set()
    IMAGES.mkdir(parents=True, exist_ok=True)
    for kind in ("noticias", "partidos"):
        for sport in (NEWS_ORDER if kind == "noticias" else ORDER):
            for item in all_items[kind][sport]:
                if item["id"] in selected_ids:
                    continue
                digest = fingerprint(item)
                changed += int(seen.get(item["id"]) != digest)
                if seen.get(item["id"]) != digest:
                    log.info("Actualización %s: %s", sport, item["title"])
                seen[item["id"]] = digest
                cards[item["id"]] = image_card({**item, "last_verified_at": now.isoformat(), "caption": (
                                         "# " + SPORT_LABEL[sport] + " | " + item["title"]
                                         + " | " + item["competition"] + " | " + item["detail"]
                                         + " | Fuente: " + item["source"]
                                         + " | " + item["source_url"]
                                         + " | https://latente.ar")})
                selected.append(cards[item["id"]])
                selected_ids.add(item["id"])
    # During brief feed outages, retain only truly recent attributed stories.
    # Match cards remain same-day only; archived match scores never pass as live.
    for kind in ("noticias", "partidos"):
        for sport in (NEWS_ORDER if kind == "noticias" else ORDER):
            count = sum(c.get("kind") == kind and c.get("sport") == sport for c in selected)
            if kind == "partidos" and source_status.get("matches:" + sport, {}).get("ok"):
                continue
            prior_cards = sorted(cards.values(), key=lambda c:c.get("published_at") or c.get("date") or "", reverse=True)
            for prior in prior_cards:
                if kind == "noticias" and count >= MAX_NEWS_PER_SPORT:
                    break
                if kind == "partidos":
                    verified = parse_datetime(prior.get("last_verified_at"))
                    age_ok = prior.get("date") == day and verified is not None and timedelta(0) <= now - verified <= timedelta(hours=2)
                else:
                    published = parse_datetime(prior.get("published_at"))
                    if published:
                        age_ok = timedelta(0) <= now - published.astimezone(timezone.utc) <= timedelta(hours=NEWS_LOOKBACK_HOURS)
                    else:
                        try:
                            article_day = date.fromisoformat(prior.get("date", ""))
                            days_old = (now.astimezone(TZ).date() - article_day).days
                            age_ok = 0 <= days_old <= NEWS_ARCHIVE_DAYS
                        except (ValueError, TypeError):
                            age_ok = False
                approved_rescue_urls = {x["source_url"] for x in CURATED_NEWS}
                if (prior.get("kind") == "noticias"
                        and str(prior.get("id", "")).startswith("curated-")
                        and prior.get("source_url") not in approved_rescue_urls):
                    continue
                if (age_ok and prior.get("kind") == kind and prior.get("sport") == sport
                        and prior["id"] not in selected_ids):
                    prior = image_card({**prior, "retained": True})
                    cards[prior["id"]] = prior
                    selected.append(prior)
                    selected_ids.add(prior["id"])
                    count += 1
    # Strict ordering regardless of chronological order of provider responses.
    selected.sort(key=lambda c: (0 if c["kind"] == "noticias" else 1,
                                 NEWS_ORDER.index(c["sport"]), c.get("time_arg") or "",
                                 c.get("title") or ""))
    checked_at = datetime.now(timezone.utc).isoformat()
    payload = {"schema_version": 2, "date_arg": day, "timezone": str(TZ),
               "source_checked_at": checked_at, "order": list(NEWS_ORDER),
               "items": selected, "source_errors": errors, "source_status": source_status}
    DEST.mkdir(parents=True, exist_ok=True)
    new_content = material(old) != material(payload) or old.get("date_arg") != day
    payload["generated_at"] = checked_at if new_content else old.get("generated_at", old.get("source_checked_at", checked_at))
    validate_edition(payload)
    atomic_json(DATA, payload)
    log.info("Edición validada: %s tarjetas, %s cambios; fuentes consultadas %s", len(selected), changed, checked_at)
    # Keep the compact fingerprint history (never repeat known stories), but
    # discard old card details and unreferenced JPEGs to bound repo growth.
    keep_images = {Path(c['image']).name for c in selected}
    for jpg in IMAGES.glob('*.jpg'):
        if jpg.name not in keep_images:
            jpg.unlink()
    cards = {k: v for k, v in cards.items() if v.get('id') in {c['id'] for c in selected}}
    previous.update(schema_version=2, fingerprints=seen, cards=cards,
                    last_success_at=checked_at, source_status=source_status)
    # Never rewrite state if identical (prevents needless Git commits).
    text = json.dumps(previous, ensure_ascii=False, indent=2) + "\n"
    if not STATE.exists() or STATE.read_text(encoding="utf-8") != text:
        atomic_json(STATE, previous)


if __name__ == "__main__":
    main()
