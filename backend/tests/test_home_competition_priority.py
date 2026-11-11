"""Regressions for major competitions being displaced before SQL pagination."""
from datetime import date, datetime, timezone
import pytest

from app.db import session_scope
from app.main import fixtures
from app.models import Fixture, League, Team


@pytest.fixture(autouse=True)
def seeded_live_clock(monkeypatch):
    # Ranking tests run during this seeded matchday, not days after it.
    monkeypatch.setattr("app.live_window.utcnow", lambda: datetime(2026,10,20,20,30,tzinfo=timezone.utc))


def seed_day(all_live=False):
    leagues=[
        (906,"Reserve League","Argentina"),
        (14,"UEFA Youth League","World"),
        (1200,"Liga MX U21","Mexico"),
        (703,"Professional Development League","England"),
        (701,"Liga Revelação U23","Portugal"),
        (2,"UEFA Champions League","World"),
        (13,"CONMEBOL Libertadores","World"),
        (3,"UEFA Europa League","World"),
        (128,"Liga Profesional Argentina","Argentina"),
        (11,"CONMEBOL Sudamericana","World"),
        (39,"Premier League","England"),
        (308,"Division 1","Saudi-Arabia"),
    ]
    with session_scope() as db:
        db.add_all([Team(source="demo",id=1,name="Local"),
                    Team(source="demo",id=2,name="Visitante")])
        db.add_all([League(source="demo",id=id,name=name,country=country,
                           season=2026) for id,name,country in leagues])
        db.flush()
        for id,name,country in leagues:
            # Early live reserves must not hide later scheduled major games.
            early=id in (906,14,1200,703,701,308)
            db.add(Fixture(source="demo",id=id,league_id=id,season=2026,
                kickoff=datetime(2026,10,20,19 if early else 20,tzinfo=timezone.utc),
                home_id=1,away_id=2,status="LIVE" if early or all_live else "NS",
                updated_at=datetime(2026,10,20,20,30,tzinfo=timezone.utc)))


def feed(limit=300,offset=0,live=False,league_id=None):
    return fixtures(day=date(2026,10,20),tz="UTC",league_id=league_id,
                    live=live,limit=limit,offset=offset)


def test_majors_lead_before_limit_and_offset():
    seed_day()
    first=feed(limit=4)
    assert [r["league_id"] for r in first["data"]]==[2,13,3,128]
    assert first["meta"]["total"]==12
    assert [r["league_id"] for r in feed(limit=3,offset=4)["data"]]==[11,39,308]


def test_live_reserves_and_youth_stay_available_below_senior_matches():
    seed_day()
    ids=[r["league_id"] for r in feed(live=True)["data"]]
    assert ids[0]==308
    assert set(ids[1:])=={906,14,1200,703,701}
    assert [r["league_id"] for r in feed(league_id=906)["data"]]==[906]


def test_major_order_is_the_same_when_all_competitions_are_live():
    seed_day(all_live=True)
    ids=[r["league_id"] for r in feed(live=True)["data"]]
    assert ids[:6]==[2,13,3,128,11,39]
    assert set(ids[-5:])=={906,14,1200,703,701}
