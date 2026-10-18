"""Coverage of competition-specific trusted RSS channels and persisted highlights."""
from datetime import datetime,timezone,timedelta
from types import SimpleNamespace
from app.youtube_highlights import (
    CHANNELS, Channel, choose_video, competition_compatible,
    configured_channels, fit, region_rank, source_rank, valid_title
)

NOW=datetime(2026,10,17,21,tzinfo=timezone.utc)
def clip(title, delta=2):
    return {"video_id":"x"*11,"title":title,"published_at":NOW+timedelta(hours=delta)}

def test_competition_rules_stop_cross_cup_false_positives():
    fixture=SimpleNamespace(status="FT",league_id=11,kickoff=NOW)
    assert fit(clip("Boca Juniors vs Vasco da Gama HIGHLIGHTS CONMEBOL SUDAMERICANA"),
               fixture,"Boca Juniors","Vasco da Gama")
    assert not fit(clip("Boca Juniors vs Vasco da Gama Highlights COPA LIBERTADORES"),
                   fixture,"Boca Juniors","Vasco da Gama")
    assert not fit(clip("Boca Juniors vs Racing Club Highlights Sudamericana"),
                   fixture,"Boca Juniors","Vasco da Gama")
    assert not fit(clip("Boca Juniors vs Vasco da Gama FIFA 27 GOALS"),
                   fixture,"Boca Juniors","Vasco da Gama")
    assert not fit(clip("Boca Juniors vs Vasco da Gama Highlights",delta=-48),
                   fixture,"Boca Juniors","Vasco da Gama")
    fixture.status="2H"
    assert not fit(clip("Boca Juniors vs Vasco da Gama HIGHLIGHTS"),
                   fixture,"Boca Juniors","Vasco da Gama")

def test_official_upload_outweighs_more_recent_broadcaster():
    official=Channel("UC"+"a"*22,"Liga",frozenset({11}),"organizer")
    broadcaster=Channel("UC"+"b"*22,"TV",frozenset(),"broadcaster")
    chosen=choose_video([(broadcaster,clip("Boca vs Vasco GOLES",5)),
                         (official,clip("Boca vs Vasco HIGHLIGHTS",2))])
    assert chosen[0].name=="Liga"
    assert source_rank(official)==0 and source_rank(broadcaster)==1

def test_region_order_is_argentina_mls_europe_america():
    assert [region_rank(x) for x in (128,253,39,13)]==[0,1,2,3]

def test_admin_channel_json_validation_is_fail_closed(monkeypatch):
    monkeypatch.setenv("HIGHLIGHTS_CHANNELS_JSON",
        '[{"channel_id":"UCabcdefghijklmnopqrstuv",'
        '"name":"CONMEBOL Sudamericana","league_ids":[11],'
        '"kind":"organizer"},'
        '{"channel_id":"javascript:bad","name":"Fake",'
        '"league_ids":[11],"kind":"organizer"}]')
    sources=configured_channels()
    assert len(sources)==len(CHANNELS)+1
    assert sources[-1].name=="CONMEBOL Sudamericana"
    assert sources[-1].league_ids==frozenset({11})
    monkeypatch.setenv("HIGHLIGHTS_CHANNELS_JSON",'{"bad":true}')
    assert configured_channels()==CHANNELS
