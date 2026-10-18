"""Optional YouTube Data API fallback for verified channel recent uploads.

Disabled until the owner sets YOUTUBE_API_KEY in Railway ingest variables.
Only 2 low-cost list calls per channel on RSS failure: channels.list
(contentDetails) and playlistItems.list (snippet/contentDetails). No search.list
(100 quota units) and no speculative video IDs.

Never log the key or request URLs containing the key. The httpx request logger
is suppressed for API-key requests before any requests are issued.
"""
import logging
import os
import re
from datetime import datetime
import httpx

log=logging.getLogger("latente.youtube_data")
ID=re.compile(r"^[A-Za-z0-9_-]{11}$")
CHANNEL=re.compile(r"^UC[A-Za-z0-9_-]{22}$")

def channel_uploads(channel_id, client=None):
    key=os.getenv("YOUTUBE_API_KEY","").strip()
    if not key:
        return None  # Not configured: caller should retain RSS failure.
    if not CHANNEL.fullmatch(str(channel_id)):
        raise ValueError("youtube_data_invalid_channel")
    # Prevent httpx from logging a GET URL containing an API key. Do not
    # include raw exception objects in logs as they may include the URL.
    logging.getLogger("httpx").setLevel(logging.WARNING)
    owned=client is None
    http=client or httpx.Client(timeout=httpx.Timeout(7,connect=3),
                  follow_redirects=False,trust_env=False)
    try:
        # Confirm the channel identity returned by Google's own API before
        # trusting any upload from its uploads playlist.
        first=http.get("https://www.googleapis.com/youtube/v3/channels",
             params={"part":"contentDetails","id":channel_id,"key":key})
        first.raise_for_status()
        rows=first.json().get("items") or []
        row=next((x for x in rows if x.get("id")==channel_id),None)
        if not row:
            raise ValueError("youtube_data_channel_not_found")
        playlist=((row.get("contentDetails") or {}).get("relatedPlaylists") or {}).get("uploads")
        if not isinstance(playlist,str) or not playlist.startswith("UU"):
            raise ValueError("youtube_data_uploads_missing")
        response=http.get("https://www.googleapis.com/youtube/v3/playlistItems",
             params={"part":"snippet,contentDetails","playlistId":playlist,
                     "maxResults":50,"key":key})
        response.raise_for_status()
        results=[]
        for entry in (response.json().get("items") or [])[:50]:
            snippet=entry.get("snippet") or {}
            detail=entry.get("contentDetails") or {}
            # Cross-check owner, not only the uploader or title.
            owner=snippet.get("videoOwnerChannelId") or snippet.get("channelId")
            if owner!=channel_id:
                continue
            ident=(snippet.get("resourceId") or {}).get("videoId") or detail.get("videoId")
            timestamp=detail.get("videoPublishedAt") or snippet.get("publishedAt")
            title=snippet.get("title")
            if not (ID.fullmatch(str(ident)) and title and timestamp):
                continue
            try:
                posted=datetime.fromisoformat(timestamp.replace("Z","+00:00"))
            except (ValueError,AttributeError):
                continue
            if posted.tzinfo:
                results.append({"video_id":ident,"title":title[:180],
                                "published_at":posted,"channel_id":channel_id})
        log.info("youtube_data_channel_valid uploads_returned=%s",len(results))
        return results
    except (httpx.HTTPError,ValueError,TypeError,KeyError) as exc:
        log.info("youtube_data_unavailable reason=%s",type(exc).__name__)
        raise ValueError("youtube_data_unavailable") from None
    finally:
        if owned:
            http.close()
