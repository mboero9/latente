"""US GP 2026 practice -> qualifying -> race (Buenos Aires time)."""
from datetime import datetime
from zoneinfo import ZoneInfo
from app.f1_session_schedule import austin_weekend

ARG=ZoneInfo("America/Argentina/Buenos_Aires")

def at(y,m,d,h,minute=0):
    return datetime(y,m,d,h,minute,tzinfo=ARG)

def test_verified_austin_schedule_and_transitions():
    practice=austin_weekend(at(2026,10,24,14,34))
    assert practice["session"]["kind"]=="practice"
    assert practice["session"]["number"]==3
    assert practice["session"]["status"]=="scheduled_window"
    assert practice["next_session"]["kind"]=="qualifying"
    assert datetime.fromisoformat(practice["session"]["start_at"]).astimezone(ARG).hour==14

    qualifying=austin_weekend(at(2026,10,24,18,10))
    assert qualifying["session"]["kind"]=="qualifying"
    assert qualifying["session"]["status"]=="scheduled_window"
    assert qualifying["next_session"]["kind"]=="race"

    race=austin_weekend(at(2026,10,25,17,30))
    assert race["session"]["kind"]=="race"
    assert race["session"]["status"]=="scheduled_window"
    assert race["next_session"] is None

def test_transitions_between_sessions_without_claiming_live_data():
    between=austin_weekend(at(2026,10,24,15,40))
    assert between["session"]["kind"]=="qualifying"
    assert between["session"]["status"]=="upcoming"
    assert between["next_session"]["kind"]=="race"
    assert between["schedule_is_live_confirmation"] is False
    assert austin_weekend(at(2026,10,25,1))["session"]["kind"]=="race"

def test_schedule_disappears_after_weekend_to_avoid_stale_live_indicator():
    assert austin_weekend(at(2026,10,24,2)) is not None
    assert austin_weekend(at(2026,10,26,9)) is None
    assert austin_weekend(at(2026,9,24,14)) is None
