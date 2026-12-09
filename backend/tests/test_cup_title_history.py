from datetime import datetime, timezone, timedelta
from types import SimpleNamespace
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from app.db import Base
from app.models import Fixture, League, Team
from app.cup_title_history import final_winner, cup_titles, CUPS
from app.f1_archive import archive_champions

NOW=datetime(2027,12,1,tzinfo=timezone.utc)
def row(**kw):
    base=dict(round="Final",status="FT",home_id=1,away_id=2,
              home_goals=1,away_goals=0,score={},
              kickoff=NOW-timedelta(days=2),updated_at=NOW-timedelta(days=1))
    return SimpleNamespace(**(base|kw))

def test_single_final_is_not_a_leader_or_first_leg():
    assert final_winner([row()],NOW)==1
    assert final_winner([row(round="Semi-finals")],NOW) is None
    assert final_winner([row(round="Final - 1st Leg")],NOW) is None
    assert final_winner([row(),row()],NOW) is None
    assert final_winner([row(status="1H")],NOW) is None
    assert final_winner([row(home_goals=0,away_goals=0)],NOW) is None
    assert final_winner([row(kickoff=NOW)],NOW) is None
    assert final_winner([row(updated_at=NOW-timedelta(days=3))],NOW) is None
    assert final_winner([row(status="PEN",home_goals=1,away_goals=1,score={"penalty":{"home":3,"away":4}})],NOW)==2
    assert final_winner([row(status="PEN",home_goals=1,away_goals=1)],NOW) is None
    assert 128 not in CUPS

def test_reads_only_consecutive_new_persisted_final():
    engine=create_engine("sqlite://")
    Base.metadata.create_all(engine)
    with Session(engine) as db:
        db.add(League(source="api",id=13,name="Libertadores",country="World",kind="Cup",season=2027,seasons=[2026,2027]))
        db.add_all([Team(source="api",id=1,name="Palmeiras",country="Brazil"),Team(source="api",id=2,name="Boca Juniors",country="Argentina")])
        db.flush()
        db.add(Fixture(source="api",id=123,league_id=13,season=2027,**vars(row())))
        db.commit()
        data=cup_titles(db,13,NOW)
        assert len(data)==1 and data[0]["edition"]=="2027" and data[0]["winner"]=="Palmeiras"
        assert data[0]["fixture_id"]==123 and data[0]["source"]=="API-Sports / API-Football"
        db.add(Fixture(source="api",id=124,league_id=13,season=2027,**vars(row(round="Final - 2nd Leg"))))
        db.commit()
        assert cup_titles(db,13,NOW)==[]

def test_f1_2026_verified_not_live_leader():
    assert archive_champions(2026)["drivers"][0]["name"]=="Kimi Antonelli"
    assert archive_champions(2026)["constructors"][0]["name"]=="Mercedes"
    assert archive_champions(2025)["through"]==2025
