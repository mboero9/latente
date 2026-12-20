from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.ingest import reconcile_afa_final, save_fixtures
from app.models import Base, Fixture, League


def test_afa_final_survives_stale_provider_refresh():
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)
    with Session(engine) as s:
        s.add(League(source="api", id=517, name="Trofeo", country="Argentina", season=2027))
        s.commit()
        raw = {
            "league": {"id": 517, "season": 2027},
            "fixture": {"id": 1657303, "date": "2026-12-19T22:30:00Z",
                        "status": {"short": "2H", "elapsed": 90}},
            "teams": {"home": {"id": 435, "name": "River Plate"},
                      "away": {"id": 440, "name": "Belgrano"}},
            "score": {"halftime": {"home": 1, "away": 0}},
        }
        for _ in range(2):
            save_fixtures(s, [raw], None)
            s.commit()
            row = s.get(Fixture, ("api", 1657303))
            assert (row.status, row.season, row.home_goals, row.away_goals) == ("FT", 2026, 4, 0)
            assert row.score["fulltime"] == {"home": 4, "away": 0}
            assert row.score["halftime"]["home"] == 1
            stamp = row.updated_at
            reconcile_afa_final(s)
            assert row.updated_at == stamp
        row.away_id = 111
        row.status = "NS"
        s.commit()
        reconcile_afa_final(s)
        assert row.status == "NS"
