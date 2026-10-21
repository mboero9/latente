"""Exercise the real commit/expiration boundary behind the production 500s."""
from datetime import datetime, timedelta, timezone

import pytest

from app.db import session_scope
from app.extended_sports import upcoming_and_team_media
from app.models import SportSnapshot
from app.rugby_api import catalog


@pytest.mark.parametrize("sport", ["handball", "volleyball"])
def test_calendar_reads_saved_json_after_session_closes(sport):
    now = datetime(2026, 10, 21, 12, tzinfo=timezone.utc)
    with session_scope() as session:
        session.add(SportSnapshot(
            sport=sport, dataset="games", ref=now.date().isoformat(),
            data=[
                {"id": 1, "date": (now + timedelta(days=1)).isoformat(),
                 "home": "Home", "away": "Away", "status": "NS"},
                {"id": 2, "date": (now - timedelta(days=1)).isoformat(),
                 "home": "Home", "away": "Away", "status": "FT",
                 "home_score": 2, "away_score": 1},
                {"id": 3, "date": now.isoformat(),
                 "home": "Home", "away": "Away", "status": "LIVE"},
            ], source_count=3,
        ))
    result = upcoming_and_team_media(sport, now=now)
    assert [row["id"] for row in result["games"]] == ["1"]
    assert [row["id"] for row in result["recent"]] == ["2"]
    assert [row["id"] for row in result["live"]] == ["3"]
    assert result["available"]


def test_rugby_catalog_remains_readable_after_session_closes():
    # Main already materializes this snapshot; keep its earlier fix covered.
    rows = [{"id": 1, "name": "Test competition"}]
    with session_scope() as session:
        session.add(SportSnapshot(sport="rugby", dataset="leagues",
                                 ref="curated-2026", data=rows, source_count=1))
    assert catalog() == rows
