"""Regressions for false HTTP 200 YouTube feeds and expired ORM snapshots.

These tests use only local fakes: no external YouTube/API keys.
"""
from datetime import datetime,timezone
import xml.etree.ElementTree as ET
import pytest
from app.youtube_highlights import parse_feed,_fetch

CHANNEL="UCSZbXT5TLLW_i-5W8FZpFsg"
YT="http://www.youtube.com/xml/schemas/2015"

def feed(channel=CHANNEL):
    return (f'<feed xmlns="http://www.w3.org/2005/Atom" '
            f'xmlns:yt="{YT}"><yt:channelId>{channel}</yt:channelId>'
            '<entry><yt:videoId>dQw4w9WgXcQ</yt:videoId>'
            '<title>Team A vs Team B highlights</title>'
            '<published>2026-10-18T12:00:00Z</published></entry></feed>').encode()

def test_strict_feed_rejects_http200_xml_without_real_channel_identity():
    bad=b"<feed/>"
    assert parse_feed(bad,CHANNEL)==[]
    with pytest.raises(ValueError,match="youtube_feed_invalid"):
        parse_feed(bad,CHANNEL,strict=True)
    with pytest.raises(ValueError,match="youtube_feed_invalid"):
        parse_feed(feed("UC"+"b"*22),CHANNEL,strict=True)
    assert parse_feed(feed(),CHANNEL,strict=True)[0]["video_id"]=="dQw4w9WgXcQ"

def test_atom_accepts_exact_channel_without_uc_prefix_but_no_other_identity():
    # Actual production RSS returned 'SZbXT...' for 'UCSZbXT...':
    # the Atom channelId was missing exactly the standard UC prefix.
    bare=CHANNEL[2:]
    assert len(bare)==22
    assert parse_feed(feed(bare),CHANNEL,strict=True)[0]["video_id"]=="dQw4w9WgXcQ"
    # Wrong channel with the same length must still be rejected.
    with pytest.raises(ValueError,match="youtube_feed_invalid"):
        parse_feed(feed("b"*22),CHANNEL,strict=True)
    with pytest.raises(ValueError,match="youtube_feed_invalid"):
        parse_feed(feed(""),CHANNEL,strict=True)


def test_alternate_official_atom_endpoint_only_after_invalid_primary(monkeypatch):
    import app.youtube_highlights as yt
    class Response:
        status_code=200
        headers={"content-type":"text/xml"}
        def __init__(self,body):self.content=body
        def raise_for_status(self):pass
    class Client:
        def __init__(self,*args,**kwargs):self.urls=[]
        def __enter__(self):return self
        def __exit__(self,*args):pass
        def get(self,url,params):
            calls.append((url,params["channel_id"]))
            return Response(b"<feed/>" if "/xml/feeds/" not in url else feed())
    calls=[]
    monkeypatch.setattr(yt.httpx,"Client",Client)
    rows=_fetch(CHANNEL)
    assert len(rows)==1
    assert calls==[
        ("https://www.youtube.com/feeds/videos.xml",CHANNEL),
        ("https://www.youtube.com/xml/feeds/videos.xml",CHANNEL)
    ]

def test_rugby_snapshot_rows_are_materialized_inside_db_context():
    from pathlib import Path
    source=(Path(__file__).resolve().parents[1]/"app"/"multi_highlights.py").read_text()
    assert "records=[(row.ref,row.data)" in source
    assert "for ref,data in records:" in source
    assert "for snapshot in snapshots:" not in source

def test_no_video_claims_without_validated_snapshot():
    from pathlib import Path
    ui=(Path(__file__).resolve().parents[2]/"frontend"/"src"/"match-youtube-highlights.tsx").read_text()
    assert 'Buscar resumen de este partido en YouTube' in ui
    assert 'target="_blank" rel="noopener noreferrer"' in ui
    # Only a verified fixture ID creates a player. The empty state shows
    # a clearly labeled external search, not an embedded random result.
    assert '{id && video ?' in ui
    assert 'match-youtube-unavailable' in ui
    assert 'href={youtubeSearch}' in ui
    assert 'youtube-nocookie.com/embed/' in ui
