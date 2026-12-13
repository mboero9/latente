#!/usr/bin/env python3
"""Read-only integrity and freshness audit of Latente historical sports data.

Does not add goal counts: only an independently verified match can become a
ledger entry. Emits a machine-readable report for daily GitHub Actions triage.
"""
import argparse
import datetime as dt
import json
import re
import subprocess
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LEDGER = ROOT / "frontend/src/historical-verified-events.json"
BOXING_SNAPSHOT = ROOT / "frontend/src/boxing-champions.json"
KNOWN_ACTIVE_BASELINES = {
    "Cristiano Ronaldo": (981, "2026-10-12"),
    "Lionel Messi": (936, "2026-10-17"),
}
ARCHIVE_FILES = [
    "frontend/src/world-scorers.tsx",
    "frontend/src/historical-honours.tsx",
    "frontend/src/historical-assists.tsx",
    "frontend/src/historical-leagues.tsx",
    "frontend/src/historical-international.tsx",
    "frontend/src/f1-champions.tsx",
    "frontend/src/motogp-page.tsx",
    "frontend/src/historical-conmebol.tsx",
    "frontend/src/conmebol-title-editions.json",
    "frontend/src/league-honours.ts",
    "frontend/src/historical-sports.tsx",
    "frontend/src/history-world-cups.ts",
    "frontend/src/boxing-champions.json",
    "frontend/src/boxing-history-data.json",
    "frontend/src/historical-goal-involvements.tsx",
    "backend/app/f1_archive.py",
    "backend/app/us_champions.py",
    "backend/app/extended_champions.py",
    "backend/app/data/nba_records.json",
    "backend/app/data/motogp_champions.json",
    "backend/app/data/badminton_history.json",
    "backend/app/tennis_rankings.py",
    "backend/app/nations_championship.py",
    "backend/app/combat_sports.py",
    "backend/app/sport_league_records.py",
]
SPL_INDEX = "https://www1.spl.com.sa/en/players/cristiano-ronaldo/videos"


def official_spl_goal_index():
    """Advisory only; never assume an arbitrary page is a career-goal ledger."""
    try:
        request = urllib.request.Request(
            SPL_INDEX,
            headers={"User-Agent": "Mozilla/5.0 (Latente historical audit; contact via latente.ar)"},
        )
        with urllib.request.urlopen(request, timeout=10) as stream:
            html = stream.read(1_500_000).decode("utf-8", "ignore")
        # Limited to explicit headline patterns from the official league.
        values = [
            int(number)
            for number in re.findall(r"Ronaldo gets GOAL\s+(\d{3,4})", html, re.I)
        ]
        return max(values) if values else None
    except (OSError, TimeoutError, ValueError):
        return None


def audit(today: dt.date):
    data = json.loads(LEDGER.read_text(encoding="utf-8"))
    issues = []
    seen = set()
    current = {name: goals for name, (goals, _) in KNOWN_ACTIVE_BASELINES.items()}
    as_of = {name: date for name, (_, date) in KNOWN_ACTIVE_BASELINES.items()}

    for record in data["events"]:
        event_id = record["event_id"]
        name = record["player"]
        date = record["date"]
        goals = record["goals"]
        if event_id in seen:
            issues.append(f"Duplicate historical event: {event_id}")
            continue
        seen.add(event_id)
        if name not in KNOWN_ACTIVE_BASELINES:
            issues.append(f"Unrecognized active-player record: {name}")
            continue
        if not isinstance(goals, int) or goals < 1 or goals > 5:
            issues.append(f"Invalid goal count in event: {event_id}")
            continue
        if date <= KNOWN_ACTIVE_BASELINES[name][1] or date > today.isoformat():
            issues.append(f"Event date outside verified baseline: {event_id}")
            continue
        if not record.get("official_source", "").startswith("https://"):
            issues.append(f"Official source missing: {event_id}")
            continue
        current[name] += goals
        as_of[name] = max(as_of[name], date)
        if record.get("verified_total") != current[name]:
            issues.append(f"Source total/ledger mismatch: {event_id}")

    for name, last in as_of.items():
        age = (today - dt.date.fromisoformat(last)).days
        if age >= 7:
            issues.append(f"Active goals snapshot needs review: {name}, {current[name]} as of {last} ({age} days old)")

    # Source review dates, rather than Git commit dates, govern current belts.
    # This uses the existing daily review issue; it never invents a successor.
    boxing_status = {"status": "missing"}
    try:
        boxing = json.loads(BOXING_SNAPSHOT.read_text(encoding="utf-8"))
        checked = dt.date.fromisoformat(boxing["checkedAt"])
        age = (today - checked).days
        due = age > 7 or age < 0
        boxing_status = {"checked_at": checked.isoformat(), "age_days": age,
                         "status": "review_due" if due else "within_review_window"}
        if due:
            issues.append(f"Boxing world champions need official-source review: {checked} ({age} days old)")
    except (OSError, ValueError, KeyError, TypeError):
        issues.append("Boxing world champions snapshot missing or invalid")

    archive_status = []
    for path in ARCHIVE_FILES:
        if not (ROOT / path).is_file():
            issues.append(f"Archive missing: {path}")
            archive_status.append({"path": path, "status": "missing"})
            continue
        completed = subprocess.run(
            ["git", "log", "-1", "--format=%cs", "--", path],
            cwd=ROOT, text=True, capture_output=True, check=False,
        )
        if completed.returncode == 0 and completed.stdout.strip():
            last = dt.date.fromisoformat(completed.stdout.strip())
            archive_status.append({"path":path,"last_code_change":last.isoformat(),"status":"review_due" if (today-last).days>90 else "source_review_not_proven"})
            if (today - last).days > 90:
                issues.append(f"Historical data section older than 90 days: {path} ({last})")

    spl_count = official_spl_goal_index()
    if spl_count is not None and spl_count > current["Cristiano Ronaldo"]:
        issues.append(
            f"Official Saudi Pro League headline suggests Ronaldo GOAL {spl_count}, "
            f"Latente snapshot has {current['Cristiano Ronaldo']}. "
            f"Verify this is an official NEW career goal before updating: {SPL_INDEX}"
        )

    return {
        "checked_at": today.isoformat(),
        "players": {name: {"total": total, "as_of": as_of[name]} for name, total in current.items()},
        "source": SPL_INDEX,
        "archive_inventory": archive_status,
        "boxing_champions": boxing_status,
        "archive_note": "Git dates are code changes, not source freshness. Single-final football cup updates are read from persisted API-Sports fixtures; other static archives still need dedicated verified adapters.",
        "latest_official_spl_headline": spl_count,
        "requires_review": bool(issues),
        "issues": issues,
        "policy": "No automatic goal increments from scraped headlines or season totals; review before publish.",
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", default="")
    parser.add_argument("--today", default="")
    options = parser.parse_args()
    today = dt.date.fromisoformat(options.today) if options.today else dt.datetime.now(dt.timezone.utc).date()
    report = audit(today)
    result = json.dumps(report, indent=2, ensure_ascii=False)
    if options.output:
        Path(options.output).write_text(result + "\n", encoding="utf-8")
    print(result)


if __name__ == "__main__":
    main()

