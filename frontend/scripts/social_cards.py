"""Render verified Latente social cards. Never publishes or downloads third-party media.

Only ready items with evidence and original graphics are emitted. Drafts, expired
items and rights-pending footage cannot become public assets through this tool.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image, ImageDraw, ImageFont

WIDTH, HEIGHT = 1080, 1350
SLUG = re.compile(r"[a-z0-9][a-z0-9-]{0,79}\Z")
KINDS = {"news", "meme"}


def timestamp(value):
    if not isinstance(value, str):
        raise ValueError("Timestamp required")
    result = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if result.tzinfo is None:
        raise ValueError("Timezone required")
    return result.astimezone(timezone.utc)


def https_url(value):
    if not isinstance(value, str):
        return False
    parsed = urlsplit(value)
    return parsed.scheme == "https" and bool(parsed.hostname) and not parsed.username


def checked_text(item, key, limit):
    value = item.get(key)
    if not isinstance(value, str) or not value.strip() or len(value) > limit:
        raise ValueError(f"Invalid {key}")
    return value.strip()


def validate_item(item, now):
    if not isinstance(item, dict):
        raise ValueError("Item must be an object")
    if item.get("status") != "ready":
        return False
    if not SLUG.fullmatch(str(item.get("id", ""))):
        raise ValueError("Unsafe item id")
    if item.get("kind") not in KINDS:
        raise ValueError("Only original news/meme cards are supported")
    checked_text(item, "event_key", 180)
    checked_text(item, "headline", 110)
    checked_text(item, "summary", 260)
    checked_text(item, "caption", 2200)
    checked_text(item, "category", 55)
    datetime.strptime(checked_text(item, "date", 10), "%Y-%m-%d")
    verification = item.get("verification", {})
    if verification.get("status") != "confirmed":
        raise ValueError("Evidence must be confirmed")
    verified = timestamp(verification.get("verified_at"))
    if not 0 <= (now - verified).total_seconds() <= 30 * 3600:
        raise ValueError("Evidence is stale or in the future")
    if timestamp(item.get("expires_at")) <= now:
        return False
    rights = item.get("visual_rights", {})
    if rights != {"type": "original_graphic", "owner": "Latente"}:
        raise ValueError("Only original Latente graphics are allowed")
    sources = item.get("sources", [])
    if not isinstance(sources, list):
        raise ValueError("Invalid sources")
    for source in sources:
        if not isinstance(source, dict) or not https_url(source.get("url")):
            raise ValueError("Source must have an HTTPS evidence URL")
        checked_text(source, "name", 70)
    if item["kind"] == "news":
        domains = {urlsplit(source["url"]).hostname for source in sources}
        primary = any(source.get("primary") is True for source in sources)
        if not sources or not (primary or len(domains) >= 2):
            raise ValueError("News needs a primary source or two independent sources")
    if item["kind"] == "meme" and item.get("original_joke") is not True:
        raise ValueError("Meme must have original text")
    return True


def font(size, bold=True):
    suffix = "-Bold" if bold else ""
    candidates = [
        Path(f"/usr/share/fonts/truetype/dejavu/DejaVuSans{suffix}.ttf"),
        Path(f"/usr/share/fonts/truetype/liberation2/LiberationSans{'-Bold' if bold else '-Regular'}.ttf"),
    ]
    for path in candidates:
        if path.exists():
            return ImageFont.truetype(str(path), size)
    raise ValueError("Install DejaVu Sans fonts before rendering")


def wrapped(draw, text, face, max_width):
    lines = []
    for paragraph in text.splitlines():
        line = ""
        for word in paragraph.split():
            if draw.textlength(word, font=face) > max_width:
                return None
            candidate = (line + " " + word).strip()
            if draw.textlength(candidate, font=face) > max_width:
                lines.append(line)
                line = word
            else:
                line = candidate
        lines.append(line)
    return lines


def text_block(draw, text, box, maximum, minimum, color, bold=True):
    x, y, width, height = box
    for size in range(maximum, minimum - 1, -2):
        face = font(size, bold)
        lines = wrapped(draw, text, face, width)
        line_height = int(size * 1.27)
        if lines is not None and len(lines) * line_height <= height:
            for line in lines:
                draw.text((x, y), line, font=face, fill=color)
                y += line_height
            return
    raise ValueError("Text cannot fit legibly; shorten it before publishing")


def render_card(item, logo, destination):
    base = Image.new("RGB", (WIDTH, HEIGHT), "#061426")
    draw = ImageDraw.Draw(base)
    for y in range(HEIGHT):
        draw.line((0, y, WIDTH, y), fill=(6, 20 + y * 15 // HEIGHT, 38 + y * 21 // HEIGHT))
    draw.rectangle((0, 0, WIDTH, 12), fill="#37c7ef")
    draw.arc((460, 270, 1320, 1130), 215, 315, fill="#175578", width=3)
    mark = Image.open(logo).convert("RGBA")
    mark.thumbnail((540, 180), Image.Resampling.LANCZOS)
    base.paste(mark, (64, 57), mark)
    text_block(draw, item["category"].upper(), (70, 285, 940, 85), 32, 26, "#56d5ff")
    title_color = "#ffd371" if item.get("kind") == "meme" else "#ffffff"
    text_block(draw, item["headline"], (68, 425, 940, 270), 78, 48, title_color)
    draw.rounded_rectangle((64, 735, 1016, 1080), 25, fill="#04111f", outline="#21688c", width=2)
    text_block(draw, item["summary"], (90, 765, 900, 275), 43, 32, "#effaff", bold=False)
    sources = ", ".join(dict.fromkeys(source["name"] for source in item.get("sources", [])))
    credit = "Fuentes: " + sources if sources else "Humor original de Latente"
    text_block(draw, credit, (70, 1135, 940, 90), 27, 23, "#bad3e1", bold=False)
    date = datetime.strptime(item["date"], "%Y-%m-%d").strftime("%d/%m/%Y")
    draw.text((70, 1262), "LATENTE.CFD", font=font(29), fill="#56d5ff")
    draw.text((805, 1262), date, font=font(25, False), fill="#bad3e1")
    base.save(destination, "JPEG", quality=91, optimize=True, progressive=True)
    if destination.stat().st_size > 8_000_000:
        raise ValueError("JPEG exceeds Instagram limit")


def build(manifest, logo, output, now=None):
    now = now or datetime.now(timezone.utc)
    payload = json.loads(Path(manifest).read_text())
    if payload.get("schema_version") != 1 or not isinstance(payload.get("items"), list):
        raise ValueError("Invalid queue schema")
    if len(payload["items"]) > 200:
        raise ValueError("Archive old queue entries before adding new cards")
    selected, ids, events, skipped = [], set(), set(), []
    # A rejected item must not block other independent items.
    for index, item in enumerate(payload["items"]):
        try:
            if not validate_item(item, now):
                continue
            if item["id"] in ids or item["event_key"] in events:
                raise ValueError("Duplicate id or event")
            ids.add(item["id"])
            events.add(item["event_key"])
            selected.append(item)
        except (ValueError, TypeError, KeyError) as exc:
            skipped.append({"position": index, "reason": str(exc)})
    output = Path(output)
    output.mkdir(parents=True, exist_ok=True)
    public = []
    for item in selected:
        try:
            digest = hashlib.sha256(json.dumps(item, ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:16]
            filename = item["id"] + "-" + digest + ".jpg"
            target = output / filename
            render_card(item, logo, target)
            public.append({
                "id": item["id"], "kind": item["kind"], "event_key": item["event_key"],
                "date": item["date"], "image_path": "/instagram/automatico/" + filename,
                "image_sha256": hashlib.sha256(target.read_bytes()).hexdigest(),
                "caption": item["caption"], "source_urls": [source["url"] for source in item["sources"]],
            })
        except (ValueError, OSError) as exc:
            if target.exists():
                target.unlink()
            skipped.append({"id": item["id"], "reason": str(exc)})
    result = {"schema_version": 1, "items": public}
    (output / "index.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
    return {"rendered": len(public), "skipped": skipped, "index": result}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--manifest", required=True)
    parser.add_argument("--logo", required=True)
    parser.add_argument("--output", required=True)
    args = parser.parse_args()
    report = build(args.manifest, args.logo, args.output)
    print(json.dumps({"rendered": report["rendered"], "skipped": report["skipped"]}, ensure_ascii=False))


if __name__ == "__main__":
    main()
