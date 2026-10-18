"""Video matching requires two clubs, a finished fixture and correct date."""
from datetime import datetime,timezone,timedelta
from types import SimpleNamespace
from app.youtube_highlights import norm,valid_title,fit,parse_feed,YOUTUBE_ID

def test_reject_generic_or_wrong_pair_even_on_authorized_channel():
    assert valid_title("GOLES Inter Miami CF vs Atlanta United | Resumen", "Inter Miami CF","Atlanta United")
    assert valid_title("Man City vs Arsenal Match Highlights","Manchester City","Arsenal") is False
    assert not valid_title("Real Madrid v Barcelona goles","Boca Juniors","River Plate")
    assert not valid_title("Inter Miami training reaction vs Atlanta United","Inter Miami","Atlanta United")
    assert not valid_title("LA Galaxy vs Inter Miami FIFA 27 Highlights","LA Galaxy","Inter Miami")
    assert not valid_title("Highlights Inter Miami vs Orlando City","Inter Miami","Atlanta United")

def test_only_after_finished_match_no_old_video():
    now=datetime(2026,10,17,22,tzinfo=timezone.utc)
    fixture=SimpleNamespace(status="FT",kickoff=now,league_id=253)
    video={"title":"Inter Miami - Atlanta United | RESUMEN y goles","published_at":now+timedelta(hours=3)}
    assert fit(video,fixture,"Inter Miami","Atlanta United")
    fixture.status="1H"
    assert not fit(video,fixture,"Inter Miami","Atlanta United")
    fixture.status="FT"
    video["published_at"]=now-timedelta(days=7)
    assert not fit(video,fixture,"Inter Miami","Atlanta United")

def test_secure_atom_feed_valid_channel_and_id():
    channel="UCG5qGWdu8nIRZqJ_GgDwQ-w"
    xml=f"""<feed xmlns="http://www.w3.org/2005/Atom"
        xmlns:yt="http://www.youtube.com/xml/schemas/2015">
      <yt:channelId>{channel}</yt:channelId><entry>
      <yt:videoId>dQw4w9WgXcQ</yt:videoId><title>Arsenal vs Chelsea Highlights</title>
      <published>2026-10-17T22:00:00+00:00</published></entry></feed>""".encode()
    assert len(parse_feed(xml,channel))==1
    assert parse_feed(xml,"UC08mnbiC4FykqpHqbEWgFcg")==[]
    assert YOUTUBE_ID.fullmatch("javascript:") is None
