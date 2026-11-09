"""Paid sponsor band for Latente's generated sports cards.

The sponsor comes only from marketing/sponsor.json, which the site owner edits
when a deal is signed. A card carries the band only while the deal is active
for that date and sport, and its caption then starts with a clear advertising
disclosure. An invalid file never breaks the hourly cards: it is reported and
the cards are rendered without a sponsor.
"""
from __future__ import annotations

import hashlib
import json
import logging
from datetime import date
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
CONFIG = ROOT / "marketing" / "sponsor.json"
LOGO_DIRS = (ROOT / "marketing" / "sponsors", ROOT / "frontend" / "public" / "sponsors")
LOGO_TYPES = {".png", ".jpg", ".jpeg", ".webp"}
MAX_LOGO_BYTES = 2_000_000
SPORTS = {"futbol", "nba", "rugby", "tenis", "nfl", "nhl"}
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
log = logging.getLogger("latente.sponsor")


def _text(value, minimum, maximum, field):
    if not isinstance(value, str):
        raise ValueError(f"{field} must be text")
    value = " ".join(value.split())
    if not minimum <= len(value) <= maximum:
        raise ValueError(f"{field} must have {minimum}-{maximum} characters")
    return value


def _day(value, field):
    if not isinstance(value, str):
        raise ValueError(f"{field} must be a YYYY-MM-DD date")
    try:
        return date.fromisoformat(value)
    except ValueError as exc:
        raise ValueError(f"{field} must be a YYYY-MM-DD date") from exc


def _logo(value):
    if value is None:
        return None
    if not isinstance(value, str) or not value.strip():
        raise ValueError("logo must be a repository path or null")
    path = (ROOT / value.strip()).resolve()
    if not any(path.is_relative_to(folder.resolve()) for folder in LOGO_DIRS):
        raise ValueError("logo must live in marketing/sponsors/ or frontend/public/sponsors/")
    if path.suffix.lower() not in LOGO_TYPES or not path.is_file():
        raise ValueError("logo must be an existing PNG, JPEG or WebP file")
    if path.stat().st_size > MAX_LOGO_BYTES:
        raise ValueError("logo must be smaller than 2 MB")
    with Image.open(path) as image:
        image.verify()
    return path


def parse(config):
    """Validates the whole file; returns the sponsor, or None when it is switched off."""
    if not isinstance(config, dict):
        raise ValueError("sponsor.json must be an object")
    if config.get("active") is not True:
        return None
    start, end = _day(config.get("start"), "start"), _day(config.get("end"), "end")
    if end < start:
        raise ValueError("end must not be before start")
    sports = config.get("sports") or []
    if not isinstance(sports, list) or not set(sports) <= SPORTS:
        raise ValueError("sports must be a list from: " + ", ".join(sorted(SPORTS)))
    sponsor = {
        "name": _text(config.get("name"), 2, 40, "name"),
        "label": _text(config.get("label") or "Presentado por", 2, 30, "label"),
        "logo": _logo(config.get("logo")),
        "start": start, "end": end, "sports": frozenset(sports),
    }
    digest = hashlib.sha256(json.dumps(
        [sponsor["name"], sponsor["label"], str(start), str(end), sorted(sports)]).encode())
    if sponsor["logo"]:
        digest.update(sponsor["logo"].read_bytes())
    sponsor["key"] = digest.hexdigest()[:8]
    return sponsor


def load(today, path=CONFIG):
    """Sponsor active on `today` (Argentina date), or None. Never raises."""
    try:
        sponsor = parse(json.loads(Path(path).read_text(encoding="utf-8")))
    except FileNotFoundError:
        return None
    except (ValueError, OSError) as exc:
        log.warning("Sponsor ignorado, revisar marketing/sponsor.json: %s", exc)
        return None
    if sponsor and sponsor["start"] <= today <= sponsor["end"]:
        return sponsor
    return None


def applies(sponsor, sport):
    return bool(sponsor) and (not sponsor["sports"] or sport in sponsor["sports"])


def caption_prefix(sponsor):
    return "Publicidad · " + sponsor["label"] + " " + sponsor["name"] + " | "


def _font(size, bold=False):
    return ImageFont.truetype(FONT_BOLD if bold else FONT, size=size)


def draw_band(image, sponsor, box, accent):
    """Draws "<label> <logo or name>" inside box = (left, top, right, bottom)."""
    left, top, right, bottom = box
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle(box, 22, fill="#f2f8fc", outline=accent, width=3)
    middle = (top + bottom) // 2
    label = sponsor["label"].upper()
    label_font = _font(24, True)
    draw.text((left + 32, middle), label, font=label_font, fill="#30506a", anchor="lm")
    x = left + 32 + int(draw.textlength(label, font=label_font)) + 28
    width, height = right - 32 - x, bottom - top - 26
    if sponsor["logo"]:
        with Image.open(sponsor["logo"]) as logo:
            logo = logo.convert("RGBA")
            logo.thumbnail((min(width, 440), height), Image.Resampling.LANCZOS)
            image.paste(logo, (x, middle - logo.height // 2), logo)
        return
    for size in range(46, 25, -2):
        face = _font(size, True)
        if draw.textlength(sponsor["name"], font=face) <= width:
            draw.text((x, middle), sponsor["name"], font=face, fill="#0b2236", anchor="lm")
            return
    raise ValueError("Sponsor name cannot fit legibly")
