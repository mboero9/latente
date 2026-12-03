from datetime import datetime, timezone
from unittest.mock import patch

import httpx

from app import motogp as mg


OLD = "2026-10-24T12:00:00+00:00"
EVENT = {"id": "valencia", "date_start": "2026-11-27", "date_end": "2026-11-29",
         "status": "FINISHED", "name": "Valencia"}
DRIVER = {"rank": 1, "name": "Verified Rider", "points": 200}


def metadata(path, **params):
    return [{"year": 2026, "id": "season"}] if path == "seasons" else [{"legacy_id": 3, "id": "category"}]


def unavailable():
    request = httpx.Request("GET", mg.BASE + "standings")
    return httpx.HTTPStatusError("untrusted provider message", request=request,
                                 response=httpx.Response(424, request=request))


def test_calendar_and_latest_race_refresh_when_standings_fail():
    previous = {"season": 2026, "updated_at": OLD, "drivers": [DRIVER], "calendar": []}

    def source(path, **params):
        if path == "standings": raise unavailable()
        if path == "events": return [EVENT]
        if path == "sessions":
            return [{"id": "race", "type": "RAC", "status": "FINISHED", "date": "2026-11-29T13:00:00+00:00"}]
        return {"classification": [{"position": 1, "points": 25, "rider": {"full_name": "Race Winner"}}]}

    with patch.object(mg, "_metadata", side_effect=metadata), patch.object(mg, "_request", side_effect=source):
        data = mg._produce(2026, previous)
    assert data["drivers"] == [DRIVER]
    assert data["standings_updated_at"] == data["updated_at"] == OLD
    assert data["calendar_updated_at"] == data["last_race_updated_at"] == data["checked_at"]
    assert data["last_race"]["name"] == "Valencia"
    assert data["last_race"]["results"][0]["name"] == "Race Winner"
    assert data["upcoming"] == []
    assert data["stale"] and data["partial"]
    assert data["resource_errors"] == {"standings": "http_424"}
    assert "untrusted" not in str(data)


def test_standings_refresh_independently_and_failed_latest_race_is_not_mislabelled():
    previous = {"season": 2026, "updated_at": OLD, "calendar": mg.season_events([EVENT], 2026),
                "last_race": {"id": "older-gp", "name": "Old race"}}

    def source(path, **params):
        if path == "standings":
            return {"classification": [{"position": 1, "rider": {"full_name": "Verified Rider"}}]}
        raise httpx.ConnectError("offline")

    with patch.object(mg, "_metadata", side_effect=metadata), patch.object(mg, "_request", side_effect=source):
        data = mg._produce(2026, previous)
    assert data["calendar_updated_at"] == data["updated_at"] == OLD
    assert data["standings_updated_at"] == data["checked_at"]
    assert data["drivers"][0]["name"] == "Verified Rider"
    assert data["last_race"] is None
    assert data["resource_errors"] == {"calendar": "transport_error", "last_race": "transport_error"}


def test_cached_and_failed_refresh_never_offer_elapsed_races_as_upcoming():
    snapshot = {"season": 2026, "available": True, "updated_at": OLD,
                "calendar": [{"id": "expired", "date": "2026-10-25", "status": "SCHEDULED"}],
                "drivers": [DRIVER], "upcoming": [{"id": "expired"}]}
    for expires in [float("inf"), 0]:
        with patch.dict(mg._CACHE, {2026: (expires, snapshot)}, clear=True), \
             patch.object(mg, "_produce", side_effect=httpx.ConnectError("offline")):
            data = mg.motogp(2026)
        assert data["upcoming"] == []
        assert data["updated_at"] == OLD


def test_finished_and_cancelled_events_never_become_upcoming():
    events = [{"date": "2026-12-04", "status": status} for status in ["FINISHED", "CANCELLED", "CANCELED", "SCHEDULED"]]
    assert mg._upcoming(events, datetime(2026, 12, 3, tzinfo=timezone.utc)) == [events[-1]]
