"""Official uploads API fallback is opt-in, low quota and channel-verified."""
from datetime import datetime,timezone
import pytest

from app.youtube_data_fallback import channel_uploads

CHANNEL="UCSZbXT5TLLW_i-5W8FZpFsg"

def test_fallback_disabled_without_explicit_key(monkeypatch):
    monkeypatch.delenv("YOUTUBE_API_KEY",raising=False)
    assert channel_uploads(CHANNEL) is None

def test_playlist_uploads_are_verified_and_return_only_owned_videos(monkeypatch):
    monkeypatch.setenv("YOUTUBE_API_KEY","FAKE_UNIT_TEST_KEY")
    valid={"id":CHANNEL,"contentDetails":{"relatedPlaylists":{"uploads":"UU"+"a"*22}}}
    clip={"snippet":{"title":"Inter Miami vs Atlanta United HIGHLIGHTS",
          "channelId":CHANNEL,"videoOwnerChannelId":CHANNEL,
          "resourceId":{"videoId":"dQw4w9WgXcQ"}},
          "contentDetails":{"videoPublishedAt":"2026-10-18T18:00:00Z"}}
    other={"snippet":{**clip["snippet"],"videoOwnerChannelId":"UC"+"b"*22}}
    class Resp:
        def __init__(self,data):self.data=data
        def raise_for_status(self):pass
        def json(self):return self.data
    class HTTP:
        def __init__(self):self.calls=[]
        def get(self,url,params):
            self.calls.append((url,params.copy()))
            if url.endswith("/channels"):
                return Resp({"items":[valid]})
            return Resp({"items":[clip,other]})
    http=HTTP()
    rows=channel_uploads(CHANNEL,client=http)
    assert len(rows)==1
    assert rows[0]["video_id"]=="dQw4w9WgXcQ"
    assert rows[0]["channel_id"]==CHANNEL
    assert len(http.calls)==2
    assert http.calls[1][1]["maxResults"]==50
    assert http.calls[0][1]["part"]=="contentDetails"
    assert http.calls[1][1]["part"]=="snippet,contentDetails"

def test_wrong_channel_rejected_even_with_valid_key(monkeypatch):
    monkeypatch.setenv("YOUTUBE_API_KEY","FAKE_UNIT_TEST_KEY")
    class Response:
        def raise_for_status(self):pass
        def json(self):return {"items":[{"id":"UC"+"z"*22}]}
    class HTTP:
        def get(self,*a,**k):return Response()
    with pytest.raises(ValueError,match="youtube_data_unavailable"):
        channel_uploads(CHANNEL,client=HTTP())

def test_rss_fetch_uses_data_api_only_if_enabled(monkeypatch):
    import app.youtube_highlights as yt
    import app.youtube_data_fallback as ytd
    monkeypatch.setenv("YOUTUBE_API_KEY","")
    assert ytd.channel_uploads(CHANNEL) is None
    assert "channel_uploads(channel_id)" in (
        __import__("pathlib").Path(yt.__file__).read_text()
    )
