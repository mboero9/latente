"""Race start windows on the mobile homepage are official schedule, not proof of LIVE."""
from datetime import datetime, timezone
from zoneinfo import ZoneInfo
from app.f1_official_race_schedule import official_race_window

ARG = ZoneInfo("America/Argentina/Buenos_Aires")


def at(y, m, d, h, minute=0):
    return datetime(y, m, d, h, minute, tzinfo=ARG)


def test_mexico_window_starts_at_five_pm_argentina_and_is_not_live_claim():
    assert official_race_window(at(2026, 11, 1, 16, 59))["session"]["status"] == "upcoming"
    shown = official_race_window(at(2026, 11, 1, 17, 0))
    assert shown["event"] == "Gran Premio de México"
    assert shown["session"]["kind"] == "race"
    assert shown["session"]["status"] == "scheduled_window"
    assert shown["schedule_is_live_confirmation"] is False
    assert official_race_window(at(2026, 11, 1, 18, 59)) is not None
    assert official_race_window(at(2026, 11, 1, 19, 0)) is None


def test_calendar_for_next_races_is_not_pinned_to_mexico():
    brazil = official_race_window(at(2026, 11, 8, 14))
    assert "São Paulo" in brazil["event"]
    assert datetime.fromisoformat(brazil["session"]["start_at"]).astimezone(ARG).hour == 14
    assert official_race_window(at(2026, 11, 22, 1))["event"] == "Gran Premio de Las Vegas"
    assert official_race_window(at(2026, 11, 29, 13))["event"] == "Gran Premio de Qatar"
    assert official_race_window(at(2026, 12, 6, 10))["event"] == "Gran Premio de Abu Dhabi"


def test_outside_race_window_is_not_mobile_live_slot():
    assert official_race_window(at(2026, 10, 1, 17)) is None
    assert official_race_window(at(2027, 1, 1, 17)) is None
