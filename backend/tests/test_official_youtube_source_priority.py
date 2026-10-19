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


def test_channel_catalog_drops_broken_feeds_and_uses_real_traceable_ids():
    by_name={ch.name:ch for ch in CHANNELS}
    assert by_name["Major League Soccer"].channel_id=="UCSZbXT5TLLW_i-5W8FZpFsg"
    assert by_name["UEFA"].channel_id=="UCyGa1YEx9ST66rYrJTGIKOw"
    assert by_name["ESPN Brasil"].channel_id=="UCw5-xj3AKqEizC7MvHaIPqA"
    assert by_name["Major League Soccer"].league_ids==frozenset({253})
    assert by_name["UEFA"].league_ids.issuperset({2,3,848})
    assert "UCG5qGWdu8nIRZqJ_GgDwQ-w" not in [ch.channel_id for ch in CHANNELS]
    assert all(ch.channel_id.startswith("UC") and len(ch.channel_id)==24 for ch in CHANNELS)


def test_original_conmebol_competition_feeds_are_enabled():
    # Channel IDs traceable to the tournament accounts, not a generic
    # unverified search result or a copied iframe from another website.
    by_name={channel.name:channel for channel in CHANNELS}
    cups={"CONMEBOL Sudamericana":(11,"UCw7eDYHnA-2PIr-qIldYeBQ"),
          "CONMEBOL Libertadores":(13,"UClgFf9mS1mZI2D_vo-ZTpmQ")}
    for name,(league,channel_id) in cups.items():
        assert by_name[name].channel_id==channel_id
        assert by_name[name].league_ids==frozenset({league})
        assert by_name[name].kind=="organizer"
