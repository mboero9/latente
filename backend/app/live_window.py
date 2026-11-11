"""Eligibility bounds for football snapshots displayed as live."""
from datetime import timedelta
from sqlalchemy import and_, case
from .models import Fixture, utcnow
from .provider import aware


# Allow for delays and added time. An identical provider snapshot can be
# imported again and receive a new updated_at long after its phase expired.
PHASE_MAX_AGE = {
    "1H": timedelta(minutes=90),
    "HT": timedelta(minutes=110),
    "2H": timedelta(minutes=165),
    "LIVE": timedelta(hours=3),
    "ET": timedelta(hours=4),
    "BT": timedelta(hours=4),
    "P": timedelta(hours=4),
    "INT": timedelta(hours=8),
}
FRESHNESS = timedelta(minutes=10)
KICKOFF_TOLERANCE = timedelta(minutes=5)


def is_current_live_fixture(fixture, now):
    phase_age = PHASE_MAX_AGE.get(fixture.status)
    kickoff = aware(fixture.kickoff)
    return (
        phase_age is not None
        and now - phase_age <= kickoff <= now + KICKOFF_TOLERANCE
        and aware(fixture.updated_at) >= now - FRESHNESS
    )


def current_live_window(now=None):
    now = now or utcnow()
    phase_cutoff = case(
        {status: now - max_age for status, max_age in PHASE_MAX_AGE.items()},
        value=Fixture.status,
    )
    return and_(
        Fixture.kickoff >= now - max(PHASE_MAX_AGE.values()),
        Fixture.kickoff >= phase_cutoff,
        Fixture.kickoff <= now + KICKOFF_TOLERANCE,
        Fixture.updated_at >= now - FRESHNESS,
    )
