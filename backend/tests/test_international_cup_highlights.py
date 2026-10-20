"""Continental recap discovery must find the correct game, not a similarly named cup."""
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

from app.youtube_highlights import (
    CHANNELS, INTERNATIONAL_CUPS, competition_compatible, fixture_priority,
    fit, valid_fixture_title,
)

NOW = datetime(2026, 10, 20, 19, tzinfo=timezone.utc)


def fixture(league_id=2, status="FT", **extra):
    return SimpleNamespace(league_id=league_id, status=status, kickoff=NOW,
                           round=extra.get("round", "League Stage"))


def clip(title, hours=2):
    return {"video_id": "abcdefghijk", "title": title,
            "published_at": NOW + timedelta(hours=hours)}


def test_all_requested_cups_have_narrow_trusted_sources():
    assert INTERNATIONAL_CUPS == {2,3,848,13,11,16}
    by_name = {source.name: source for source in CHANNELS}
    assert by_name["Concacaf"].channel_id == "UCqn7r-so0mBLaJTtTms9dAQ"
    assert by_name["Concacaf"].league_ids == {16}
    assert by_name["Concacaf"].kind == "organizer"
    for name in ("CBS Sports Golazo", "TNT Sports Football"):
        assert by_name[name].league_ids == {2,3,848}
        assert by_name[name].kind == "broadcaster"
    for league in INTERNATIONAL_CUPS:
        assert any(league in source.league_ids for source in CHANNELS)


def test_concacaf_champions_league_is_not_uefa_champions_league():
    for title in (
        "Monterrey vs Inter Miami | CONCACAF Champions Cup Highlights",
        "Monterrey vs Inter Miami | CONCACAF Champions League Highlights",
        "Monterrey vs Inter Miami | Concachampions resumen",
    ):
        assert competition_compatible(title, 16)
        assert not competition_compatible(title, 2)
        assert fit(clip(title), fixture(16), "Monterrey", "Inter Miami CF")
    assert not competition_compatible(
        "Real Madrid vs Arsenal UEFA Champions League highlights", 16)
    assert not competition_compatible(
        "Boca Juniors vs Racing Libertadores y Sudamericana highlights", 13)


def test_known_broadcast_aliases_match_only_complete_team_names():
    assert valid_fixture_title("Man City vs Arsenal UCL Highlights", "Manchester City", "Arsenal")
    assert valid_fixture_title("PSG vs Bayern Munich highlights", "Paris Saint Germain", "Bayern München")
    assert not valid_fixture_title("Man City vs Chelsea highlights", "Manchester City", "Arsenal")
    assert not valid_fixture_title("Manchester United vs Arsenal highlights", "Manchester City", "Arsenal")
    assert not valid_fixture_title("Man City vs Arsenal preview", "Manchester City", "Arsenal")
    assert not valid_fixture_title("Man City vs Arsenal EAFC Highlights", "Manchester City", "Arsenal")
    assert not valid_fixture_title("Real Madrid vs Everton Highlights", "Real Madrid", "Everton Women")
    assert not valid_fixture_title("Arsenal Women vs Chelsea Women Highlights", "Arsenal", "Chelsea")


def test_only_completed_matches_with_postkickoff_recaps_are_accepted():
    title = "Real Madrid vs Arsenal UEFA Champions League Highlights"
    assert fit(clip(title), fixture(), "Real Madrid", "Arsenal")
    for status in ("NS", "1H", "HT", "2H", "ET", "P", "SUSP", "PST", "CANC"):
        assert not fit(clip(title), fixture(status=status), "Real Madrid", "Arsenal")
    for hours in (-2, 0, .5, 24*8):
        assert not fit(clip(title, hours), fixture(), "Real Madrid", "Arsenal")


def test_continental_games_survive_a_large_domestic_recap_queue():
    domestic = [fixture(128) for _ in range(500)]
    cups = [fixture(league) for league in INTERNATIONAL_CUPS]
    selected = sorted(domestic + cups, key=fixture_priority)[:450]
    assert set(INTERNATIONAL_CUPS).issubset({row.league_id for row in selected})
