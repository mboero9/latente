"""Official 2026 F1 GP race windows as an availability fallback.

Dates are confirmed by Formula 1's official 2026 race-start publication and
individual event timetables. The schedule alone never establishes live timing.
Commercial timing remains strictly provider-confirmed.
"""
from datetime import datetime, timedelta, timezone

OFFICIAL_2026_CALENDAR = (
    ("Gran Premio de México", "2026-11-01T20:00:00+00:00", "mexico"),
    ("Gran Premio de São Paulo", "2026-11-08T17:00:00+00:00", "brazil"),
    ("Gran Premio de Las Vegas", "2026-11-22T04:00:00+00:00", "las-vegas"),
    ("Gran Premio de Qatar", "2026-11-29T16:00:00+00:00", "qatar"),
    ("Gran Premio de Abu Dhabi", "2026-12-06T13:00:00+00:00", "abu-dhabi"),
)


def official_race_window(now=None):
    """Supply event context when the metered provider has no calendar.

    Keep the schedule for the 48h preceding the race and for the 2h after
    start. These are *scheduled windows*, never verified green LIVE states.
    """
    now = now or datetime.now(timezone.utc)
    if now.tzinfo is None:
        raise ValueError("now must be timezone-aware")
    for name, start_iso, slug in OFFICIAL_2026_CALENDAR:
        start = datetime.fromisoformat(start_iso)
        if start - timedelta(hours=48) <= now < start + timedelta(hours=2):
            return {
                "event": name,
                "session": {
                    "kind": "race", "number": None,
                    "start_at": start.isoformat(),
                    "end_at": (start + timedelta(hours=2)).isoformat(),
                    "status": "upcoming" if now < start else "scheduled_window",
                },
                "next_session": None,
                "official_schedule_source": f"https://www.formula1.com/en/racing/2026/{slug}",
                "schedule_is_live_confirmation": False,
            }
    return None
