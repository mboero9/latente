"""Bounded public video metadata archive; no videos or API keys are stored.

YouTube RSS exposes only a channel's latest uploads. Retain nine days of
already verified channel metadata so a recap does not disappear from discovery
when newer uploads push it out of that feed. This runs in the existing cron.
"""
import logging
import re
from datetime import datetime, timedelta
from xml.etree import ElementTree as ET

import httpx
from .db import session_scope
from .models import SportSnapshot

log = logging.getLogger("latente.youtube_archive")
VIDEO_ID = re.compile(r"^[A-Za-z0-9_-]{11}$")
CHANNEL_ID = re.compile(r"^UC[A-Za-z0-9_-]{22}$")
MAX_UPLOADS = 500


def merge_uploads(channel_id, cached, fresh, now):
    """Keep channel identity, exact IDs and aware timestamps across restarts."""
    result = {}
    for item in [*cached, *fresh]:
        if not isinstance(item, dict) or item.get("channel_id") != channel_id:
            continue
        ident, title = item.get("video_id"), item.get("title")
        if not VIDEO_ID.fullmatch(str(ident)) or not isinstance(title, str) or not title:
            continue
        stamp = item.get("published_at")
        if isinstance(stamp, str):
            try:
                stamp = datetime.fromisoformat(stamp.replace("Z", "+00:00"))
            except ValueError:
                continue
        if (not isinstance(stamp, datetime) or not stamp.tzinfo or
                not now-timedelta(days=9) <= stamp <= now+timedelta(minutes=5)):
            continue
        result[ident] = {"video_id": ident, "channel_id": channel_id,
                         "title": title[:180], "published_at": stamp}
    return sorted(result.values(), key=lambda item: item["published_at"],
                  reverse=True)[:MAX_UPLOADS]


def recent_uploads(channel_id, fetch, now):
    if not CHANNEL_ID.fullmatch(str(channel_id)):
        raise ValueError("invalid_channel_id")
    with session_scope() as db:
        row = db.get(SportSnapshot, ("football", "youtube_uploads", channel_id))
        cached = list(row.data) if row and row.data else []
    try:
        fresh = fetch(channel_id)
    except (httpx.HTTPError, TimeoutError, ValueError, ET.ParseError):
        retained = merge_uploads(channel_id, cached, [], now)
        if not retained:
            raise
        log.info("youtube_archive_feed_unavailable retained=%s", len(retained))
        return retained
    merged = merge_uploads(channel_id, cached, fresh, now)
    packed = [{**item, "published_at": item["published_at"].isoformat()}
              for item in merged]
    with session_scope() as db:
        row = db.get(SportSnapshot, ("football", "youtube_uploads", channel_id))
        if row is None:
            db.add(SportSnapshot(sport="football", dataset="youtube_uploads",
                ref=channel_id, provider="youtube_rss", data=packed,
                source_count=len(packed), updated_at=now,
                note="Public channel metadata retained for nine days"))
        else:
            row.data, row.source_count, row.updated_at = packed, len(packed), now
    return merged
