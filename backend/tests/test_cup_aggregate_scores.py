"""Global goal totals require a real second leg, never a group-stage guess."""
from datetime import datetime, timedelta, timezone

from app.aggregate_scores import aggregate_scores
from app.db import session_scope
from app.models import Fixture, League, Team

NOW = datetime(2026, 10, 20, 20, tzinfo=timezone.utc)


def seed(league_id=13, round="Semi-finals", first_status="FT"):
    with session_scope() as s:
        s.add(League(source="demo", id=league_id, name="Libertadores",
                     country="World", season=2026))
        for id, name in ((1, "Boca Juniors"), (2, "Palmeiras")):
            s.add(Team(source="demo", id=id, name=name))
        s.flush()
        first = Fixture(source="demo", id=101, league_id=league_id,
            season=2026, round=round, kickoff=NOW-timedelta(days=7),
            home_id=2, away_id=1, status=first_status,
            home_goals=2, away_goals=1)
        second = Fixture(source="demo", id=102, league_id=league_id,
            season=2026, round=round, kickoff=NOW,
            home_id=1, away_id=2, status="2H",
            home_goals=1, away_goals=0)
        s.add_all([first, second])


def test_verified_knockout_second_leg_global_in_current_home_order():
    seed()
    with session_scope() as s:
        rows = list(s.query(Fixture).order_by(Fixture.id))
        assert aggregate_scores(s, rows, "demo") == {102: {"home": 2, "away": 2}}


def test_no_aggregate_from_group_games_or_unfinished_first_leg():
    seed(round="Group A")
    with session_scope() as s:
        assert not aggregate_scores(s, s.query(Fixture).all(), "demo")


def test_first_leg_must_be_completed():
    seed(first_status="1H")
    with session_scope() as s:
        assert aggregate_scores(s, s.query(Fixture).all(), "demo") == {}


def test_current_first_leg_does_not_show_an_unplayed_global():
    seed()
    with session_scope() as s:
        second = s.get(Fixture, ("demo", 102))
        second.status = "NS"
        assert aggregate_scores(s, s.query(Fixture).all(), "demo") == {}
