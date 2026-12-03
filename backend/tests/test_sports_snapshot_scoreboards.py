from datetime import datetime, timedelta, timezone
from app.models import SportSnapshot
from app import espn_scores, us_features
from app.sports_read_model import snapshot_scoreboard


def snapshot(db, *, league="NBA", stamp=None, day=None):
    now = datetime.now(timezone.utc)
    day = day or now.date().isoformat()
    db.add(SportSnapshot(sport="nba", dataset="games", ref=day,
        provider="api_sports", updated_at=stamp or now, source_count=1,
        data=[{"id": 42, "league": league, "date": day + "T18:00:00Z",
               "home": "Verified Home", "away": "Verified Away", "status": "FT",
               "home_score": 111, "away_score": 105}]))
    db.commit()
    return day


def test_primary_scoreboard_avoids_espn_and_namespaces_ids(db, monkeypatch):
    day = snapshot(db)
    def forbidden(*a, **kw):
        raise AssertionError("ESPN must not replace fresh API-Sports snapshots")
    monkeypatch.setattr(espn_scores, "_get", forbidden)
    result = espn_scores.us_scoreboard("nba", day)
    assert result["provider"] == "API-Sports"
    assert result["games"][0]["id"] == "apisports-nba-42"
    assert result["games"][0]["completed"]
    assert result["games"][0]["home_score"] == 111
    monkeypatch.setattr(us_features, "_get", forbidden)
    assert us_features.upcoming_games("nba")["recent"][0]["away_score"] == 105


def test_wrong_competition_is_never_used(db):
    day = snapshot(db, league="Unrelated league")
    assert snapshot_scoreboard("nba", day) is None


def test_stale_snapshot_keeps_real_timestamp(db):
    stamp = datetime.now(timezone.utc) - timedelta(days=2)
    day = snapshot(db, stamp=stamp)
    result = snapshot_scoreboard("nba", day)
    assert result["stale"]
    assert datetime.fromisoformat(result["updated_at"]) == stamp
    assert snapshot_scoreboard("nba", "2001-01-01") is None


def test_basketball_nba_snapshot_is_a_verified_separate_provider_family(db, monkeypatch):
    now = datetime.now(timezone.utc)
    day = now.date().isoformat()
    db.add(SportSnapshot(sport="basketball", dataset="games", ref=day,
        provider="api_sports", source_count=1, updated_at=now,
        data=[{"id": 519844, "league": "NBA", "league_id": 12,
               "date": day + "T00:00:00+00:00", "home": "Detroit Pistons",
               "away": "Memphis Grizzlies", "home_score": 97, "away_score": 89,
               "status": "Game Finished"}]))
    db.commit()
    monkeypatch.setattr(espn_scores, "_get", lambda *a, **kw: (_ for _ in ()).throw(
        AssertionError("Do not replace verified API-Basketball with ESPN")))
    result = espn_scores.us_scoreboard("nba", day)
    assert result["available"] and result["provider"] == "API-Sports"
    assert result["games"][0]["id"] == "apisports-basketball-519844"
    assert result["games"][0]["home_score"] == 97
