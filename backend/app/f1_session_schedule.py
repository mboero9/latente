"""Verified Austin 2026 F1 timetable (independent of commercial timing).

Source: https://www.formula1.com/en/latest/article/formula-1-msc-cruises-united-states-grand-prix-2026.2u6li2pzNhPzL3TSYaagrm
All session times are UTC; Austin on 24 Oct 2026 observes UTC-5.
Schedule provides context, NEVER proof a timing feed is live.
"""
from datetime import datetime, timezone

AUSTIN_2026_SOURCE = (
    "https://www.formula1.com/en/latest/article/"
    "formula-1-msc-cruises-united-states-grand-prix-2026.2u6li2pzNhPzL3TSYaagrm"
)
SESSIONS = (
    # UTC times verified against the organizer's local time timetable.
    ("2026-10-23T17:30:00+00:00", 60, "practice", 1),
    ("2026-10-23T21:00:00+00:00", 60, "practice", 2),
    ("2026-10-24T17:30:00+00:00", 60, "practice", 3),
    ("2026-10-24T21:00:00+00:00", 60, "qualifying", None),
    ("2026-10-25T20:00:00+00:00", 120, "race", None),
)


def _session(row):
    start, duration, kind, number = row
    starts = datetime.fromisoformat(start)
    return {
        "kind": kind, "number": number, "start_at": starts.isoformat(),
        "end_at": datetime.fromtimestamp(
            starts.timestamp() + duration * 60, tz=timezone.utc
        ).isoformat(),
    }


def austin_weekend(now=None):
    """Display during the verified event only; do not infer future calendars."""
    now = now or datetime.now(timezone.utc)
    if now.tzinfo is None:
        raise ValueError("now must be timezone-aware")
    timestamp = now.timestamp()
    sessions = [_session(row) for row in SESSIONS]
    if timestamp < datetime.fromisoformat(sessions[0]["start_at"]).timestamp() - 3600:
        return None
    if timestamp > datetime.fromisoformat(sessions[-1]["end_at"]).timestamp() + 3600:
        return None
    current = None
    upcoming = None
    last = None
    for session in sessions:
        start = datetime.fromisoformat(session["start_at"]).timestamp()
        end = datetime.fromisoformat(session["end_at"]).timestamp()
        if start <= timestamp < end:
            current = dict(session, status="scheduled_window")
        elif timestamp < start and upcoming is None:
            upcoming = dict(session, status="upcoming")
        elif timestamp >= end:
            last = dict(session, status="finished_window")
    chosen = current or upcoming or last
    if chosen is None:
        return None
    # The next planned session follows the current/upcoming one,
    # so practice -> qualifying -> race is always visible.
    index = next((i for i, item in enumerate(sessions)
                  if item["start_at"] == chosen["start_at"]), None)
    following = sessions[index + 1] if index is not None and index + 1 < len(sessions) else None
    return {
        "event": "Gran Premio de Estados Unidos · Austin",
        "session": chosen,
        "next_session": dict(following, status="upcoming") if following else None,
        "time_zone": "America/Argentina/Buenos_Aires",
        "official_schedule_source": AUSTIN_2026_SOURCE,
        "schedule_is_live_confirmation": False,
    }
