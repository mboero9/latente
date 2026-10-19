"""Regression: historical F1 constructor flags and honest league record scopes."""
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.db import Base
from app.f1_archive import archive_champions
from app.models import League, Team, Fixture, Scorer
from app.league_history_stats import imported_history

ROOT=Path(__file__).resolve().parents[2]


def test_historic_constructor_country_is_team_country_not_drivers():
    champs={row["year"]:row for row in archive_champions(2025)["constructors"]}
    assert champs[2025]["name"] == "McLaren"
    assert champs[2025]["nationality"] == "British"
    assert champs[2023]["name"] == "Red Bull"
    assert champs[2023]["nationality"] == "Austrian"
    assert champs[2021]["nationality"] == "German"   # Mercedes
    assert champs[2007]["nationality"] == "Italian"  # Ferrari
    assert champs[1971]["nationality"] == "British"  # Tyrrell
    assert champs[1969]["nationality"] == "French"   # Matra
    assert all(row["nationality"] for row in champs.values())
    history=(ROOT/"backend/app/f1_history.py").read_text()
    assert "CONSTRUCTOR_NATIONALITIES.get(row" in history


def test_database_history_aggregates_finished_games_without_inventing_titles():
    eng=create_engine("sqlite+pysqlite:///:memory:",
                      connect_args={"check_same_thread":False},
                      poolclass=StaticPool)
    Base.metadata.create_all(eng)
    with Session(eng) as db:
        db.add(League(source="api",id=253,name="MLS",country="USA",
                      kind="League",season=2026,seasons=[2025,2026]))
        db.add_all([
            Team(source="api",id=1,name="Inter Miami CF",code="MIA"),
            Team(source="api",id=2,name="Nashville SC",code="NSH"),
        ])
        db.flush()
        for game_id, season, h, a in [(101,2025,3,1),(102,2026,2,2)]:
            db.add(Fixture(source="api",id=game_id,league_id=253,
                season=season,kickoff=datetime(season,7,1,tzinfo=timezone.utc),
                home_id=1,away_id=2,status="FT",home_goals=h,away_goals=a))
        db.add(Fixture(source="api",id=103,league_id=253,
            season=2026,kickoff=datetime(2026,10,21,tzinfo=timezone.utc),
            home_id=2,away_id=1,status="NS",home_goals=None,away_goals=None))
        db.add(Scorer(source="api",league_id=253,season=2026,
            player_id=10,team_id=1,name="Lionel Messi",rank=1,goals=25))
        db.commit()
        result=imported_history(db,253,"api")
    assert result["matches_used"]==2
    assert result["seasons_recorded"]==[2025,2026]
    assert result["clubs"][0]["team"]=="Inter Miami CF"
    assert result["clubs"][0]["wins"]==1 and result["clubs"][0]["draws"]==1
    assert result["scorers"][0]["goals"]==25
    assert result["partial"] is True
    assert "no equivalen a títulos" in result["methodology"]
    eng.dispose()


def test_historic_ui_includes_official_winners_and_explicit_import_limits():
    raw=(ROOT/"frontend/src/league-honours.ts").read_text()
    ui=(ROOT/"frontend/src/other-sports.tsx").read_text()
    for league_id in (253,128,39,140,135,61,71,78,2,11):
        assert f"  {league_id}:{{" in raw
    assert 'edition:"2025",winner:"Inter Miami CF"' in raw
    assert 'edition:"2024",winner:"LA Galaxy"' in raw
    assert 'edition:"2025/26",winner:"Arsenal"' in raw
    assert 'edition:"Apertura 2026",winner:"Belgrano (Córdoba)"' in raw
    assert 'leagueHonours(league.id)' in ui
    assert "/history/stats" in ui
    assert "Campeones oficiales" in ui
    assert "Solo se suman" in ui
    assert "no implica título de campeón" in ui
    assert "NO el historial" in ui
