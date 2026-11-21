from copy import deepcopy
from datetime import datetime, timezone
import httpx
import pytest
from app import featured_ufc as ufc

NOW = datetime(2026, 11, 21, 16, tzinfo=timezone.utc)
BODY = {"events": [{"id": ufc.EVENT_ID, "competitions": [{"id": ufc.FIGHT_ID,
    "competitors": [{"id": "3031559"}, {"id": "5145681"}],
    "status": {"type": {"state": "pre", "completed": False, "name": "STATUS_SCHEDULED"}}}]}]}


@pytest.fixture(autouse=True)
def clear():
    ufc._cache.update(data=None, expires=0)


def test_scheduled_fight_is_never_called_live_from_the_clock():
    assert ufc.featured_ufc(NOW, lambda: BODY)["state"] == "pre"


def test_only_the_selected_fight_and_both_correct_athletes_can_change_the_card():
    for target, replacement in [("event", "999"), ("fight", "999"), ("athlete", "999")]:
        body = deepcopy(BODY)
        event = body["events"][0]
        fight = event["competitions"][0]
        if target == "event": event["id"] = replacement
        if target == "fight": fight["id"] = replacement
        if target == "athlete": fight["competitors"][0]["id"] = replacement
        fight["status"]["type"] = {"state": "post", "completed": True}
        assert ufc.normalize_status(body, NOW)["state"] == "unconfirmed"


def test_confirmed_live_and_final_states_and_finished_state_survive_an_outage():
    body = deepcopy(BODY)
    state = body["events"][0]["competitions"][0]["status"]["type"]
    state.update(state="in", completed=False)
    assert ufc.normalize_status(body, NOW)["state"] == "in"
    state.update(state="post", completed=True)
    assert ufc.featured_ufc(NOW, lambda: body)["completed"]
    ufc._cache["expires"] = 0
    def offline(): raise httpx.ReadTimeout("offline")
    assert ufc.featured_ufc(NOW, offline)["completed"]


def test_unavailable_status_does_not_invent_live_or_finished_results():
    def offline(): raise httpx.ReadTimeout("offline")
    data = ufc.featured_ufc(NOW, offline)
    assert data["state"] == "unconfirmed" and not data["completed"]


def test_feature_expires_at_argentine_midnight_without_contacting_a_provider():
    def unexpected(): raise AssertionError("must not request outside the feature date")
    for now in [datetime(2026,11,21,2,59,tzinfo=timezone.utc), datetime(2026,11,22,3,tzinfo=timezone.utc)]:
        assert ufc.featured_ufc(now, unexpected)["state"] == "expired"


def test_scheduled_status_is_shared_by_all_visitors():
    calls = []
    def fetch(): calls.append(1); return BODY
    assert ufc.featured_ufc(NOW, fetch) == ufc.featured_ufc(NOW, fetch)
    assert len(calls) == 1
