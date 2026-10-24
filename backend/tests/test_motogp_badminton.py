from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import patch
import json

import httpx
import pytest

from app import badminton as bwf
from app import motogp as mg

DATA = Path(__file__).parents[1] / "app/data"


def test_motogp_archive_contains_only_completed_premier_class_seasons():
    rows = mg.champion_archive()["rows"]
    assert len(rows) == 77
    assert sorted(row["year"] for row in rows) == list(range(1949, 2026))
    assert all(row["category"] == ("MotoGP" if row["year"] >= 2002 else "500cc") for row in rows)
    assert sum(row["name"] == "Marc Marquez" for row in rows) == 7
    assert sum(row["name"] == "Valentino Rossi" for row in rows) == 7


def test_motogp_calendar_excludes_tests_cancelled_and_invalid_dates():
    sample = {"id": "a", "date_start": "2026-10-23", "date_end": "2026-10-25", "name": "Australia"}
    rows = mg.season_events([sample, {**sample, "id": "test", "test": True},
        {**sample, "id": "cancelled", "status": "CANCELLED"},
        {**sample, "id": "invalid", "date_end": "2026-02-31"}], 2026)
    assert [row["id"] for row in rows] == ["a"]


def test_motogp_failure_retains_dated_verified_snapshot_without_new_champion():
    mg._CACHE.clear()
    with patch.object(mg, "_produce", side_effect=httpx.ConnectError("source unavailable")):
        result = mg.motogp(2026)
    assert result["available"] and result["stale"]
    assert result["updated_at"] == json.loads((DATA / "motogp_snapshot.json").read_text())["updated_at"]
    assert all(row["year"] < 2026 for row in result["history"]["rows"])
    mg._CACHE.clear()


def test_bwf_calendar_preserves_finals_and_rejects_external_or_cancelled_events():
    event = {"id": 5602, "name": "Finals", "start_date": "2026-12-09", "end_date": "2026-12-13",
             "country": "China", "url": "https://bwfworldtourfinals.bwfbadminton.com/tournament/5602/"}
    rows = bwf.calendar_rows({"results": [{"tournaments": [event, {**event, "id": 2, "url": "https://example.com/"},
        {**event, "id": 3, "status": {"code": "cancelled"}}]}]}, 2026)
    assert len(rows) == 1 and rows[0]["country_code"] == "CN"


def test_bwf_name_markup_is_removed_and_untrusted_photos_are_rejected():
    result = bwf.ranking_rows({"results": {"data": [{"rank": 8, "points": "91234.0000", "tournaments": 17,
        "player1_model": {"id": 1, "name_display_bold": "<span>SHI</span> Yu Qi", "avatar": {"url_cloudinary": "https://example.com/photo.jpg"}},
        "p1_country_model": {"name": "China"}}]}}, "MS")
    assert result[0]["name"] == "SHI Yu Qi"
    assert result[0]["rank"] == 8 and result[0]["points"] == 91234
    assert result[0]["players"][0]["photo"] is None
    assert bwf._number(None) is None and bwf._number("NaN") is None


def test_bwf_honours_scope_matches_completed_cups_without_individual_titles():
    rows = bwf.history()["rows"]
    assert sum(row["thomas"] for row in rows) == 34
    assert sum(row["uber"] for row in rows) == 31
    assert sum(row["sudirman"] for row in rows) == 19
    china = next(row for row in rows if row["country_code"] == "CN")
    assert (china["thomas"], china["uber"], china["sudirman"]) == (12, 16, 14)


def test_bwf_fixtures_require_real_future_pairings_and_preserve_unknown_time():
    entry = {"id": "ev_verified", "start": "2026-10-25", "status": "scheduled",
             "side1": {"players": [{"name": "Player A"}]}, "side2": {"players": [{"name": "Player B"}]}}
    rows = bwf.fixture_rows({"data": [entry, {**entry, "id": "old", "start": "2025-01-01"},
        {**entry, "id": "unknown", "side2": {}}, {**entry, "id": "done", "status": "finished"}]},
        datetime(2026, 10, 24, tzinfo=timezone.utc))
    assert [row["id"] for row in rows] == ["ev_verified"]
    assert rows[0]["time_confirmed"] is False


def test_no_key_never_contacts_authenticated_fixture_provider(monkeypatch):
    monkeypatch.delenv("BADMINTON_API_KEY", raising=False)
    with patch.object(httpx.Client, "get", side_effect=AssertionError("unexpected request")):
        assert bwf.scheduled_matches() == ([], "not_connected")


def test_bad_motogp_year_is_rejected_before_network():
    with patch.object(mg, "_produce", side_effect=AssertionError("unexpected request")):
        with pytest.raises(ValueError): mg.motogp(1948)
        with pytest.raises(ValueError): mg.motogp(2100)


def test_fixture_failures_share_the_hourly_budget_and_drop_started_matches(monkeypatch):
    monkeypatch.setenv("BADMINTON_API_KEY", "unit-test-only")
    monkeypatch.setattr(bwf, "_FIXTURES", {"attempted": 0, "rows": [
        {"id": "old", "start": "2000-01-01T12:00:00Z", "time_confirmed": True},
        {"id": "future", "start": "2099-01-01", "time_confirmed": False}], "status": "connected"})
    with patch.object(bwf.time, "monotonic", return_value=10000), patch.object(httpx.Client, "get", side_effect=httpx.ConnectError("offline")) as get:
        for _ in range(3):
            rows, status = bwf.scheduled_matches()
            assert [row["id"] for row in rows] == ["future"]
            assert status == "temporarily_unavailable"
        assert get.call_count == 1


def test_bwf_failed_public_resources_back_off_without_logging_payloads(monkeypatch, caplog):
    monkeypatch.setattr(bwf, "_CACHE", {})
    monkeypatch.setattr(bwf, "_FAILED_UNTIL", {})
    request = httpx.Request("GET", bwf.BASE + "vue-rankingdata")
    response = httpx.Response(503, request=request)
    error = httpx.HTTPStatusError("temporary source failure", request=request, response=response)
    with patch.object(bwf, "_request", side_effect=error) as get:
        with pytest.raises(httpx.HTTPStatusError): bwf._resource("vue-rankingdata", rankId=2)
        with pytest.raises(ValueError): bwf._resource("vue-rankingdata", rankId=2)
        assert get.call_count == 1
    assert "status=503" in caplog.text
