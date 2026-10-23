"""Time bounds for fixtures whose provider status is still marked live.

An old INT/1H/2H flag is not evidence that a match is currently in play.
Filter before pagination; keep the original record and score in the archive.\nDo not advertise a result as live after the provider has stopped refreshing it.
The 36-hour kickoff window matches the worker's result-reconciliation window.
"""
from datetime import timedelta
from sqlalchemy import and_
from .models import Fixture, utcnow


def current_live_window(now=None):
    now = now or utcnow()
    return and_(
        Fixture.kickoff >= now - timedelta(hours=36),
        Fixture.kickoff <= now + timedelta(minutes=5),
        Fixture.updated_at >= now - timedelta(minutes=10),
    )
