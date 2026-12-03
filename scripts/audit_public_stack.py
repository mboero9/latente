#!/usr/bin/env python3
"""Public availability/freshness evidence. Reads DB-backed endpoints only."""
import argparse
import json
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen

ORIGIN = "https://latente.ar"
SPORTS = ("nba", "basketball", "nfl", "nhl", "mlb", "f1", "rugby", "handball", "volleyball", "mma", "afl")


def read(path):
    request = Request(ORIGIN + path, headers={"User-Agent": "LatenteOpsVerifier/1.0",
                                           "Cache-Control": "no-cache"})
    with urlopen(request, timeout=20) as response:
        raw = response.read(1_000_001)
    if len(raw) > 1_000_000:
        raise ValueError("Oversized public response")
    return json.loads(raw)


def age(stamp, now):
    parsed = datetime.fromisoformat(stamp.replace("Z", "+00:00"))
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return max(0, round((now - parsed).total_seconds()))


def collect(fetch=read):
    now = datetime.now(timezone.utc)
    checks = []
    status = fetch("/api/status")["data"]
    checks.append({"name": "worker", "service": "ingest",
                   "status": "online" if status.get("worker_online") else "offline"})
    if status.get("live_last_success"):
        seconds = age(status["live_last_success"], now)
        checks.append({"name": "football.live", "source": "API-Sports",
                       "age_seconds": seconds, "status": "recent" if seconds <= 1200 else "stale"})
    def sport_checks(sport):
        try:
            rows = fetch("/api/sports/" + sport + "/datasets")["data"]
        except (OSError, ValueError, KeyError):
            return [{"name": sport + ".datasets", "status": "http_unavailable"}]
        results = []
        for kind in ("games", "standings"):
            available = [r for r in rows if r.get("kind") == kind and r.get("count", 0) > 0]
            latest = max(available, key=lambda r: r.get("updated_at", ""), default=None)
            diagnostic = next((r for r in rows if r.get("kind") == "sync_diagnostic"
                               and str(r.get("ref", "")).startswith(kind + ":")), None)
            entry = {"name": sport + "." + kind, "source": "API-Sports", "service": "ingest",
                     "status": "missing" if latest is None else "available", "count": len(available)}
            if latest:
                entry["age_seconds"] = age(latest["updated_at"], now)
                if entry["age_seconds"] > 86400:
                    entry["status"] = "stale"
            elif diagnostic:
                entry["status"] = "provider_unavailable"
            results.append(entry)
        return results
    with ThreadPoolExecutor(max_workers=3) as pool:
        for result in pool.map(sport_checks, SPORTS):
            checks.extend(result)
    return {"generated_at": now.isoformat(), "checks": checks}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path(".reports/ops-evidence.json"))
    args = parser.parse_args()
    report = collect()
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, indent=2))
    degraded = [c["name"] for c in report["checks"] if c["status"] not in {"online", "recent", "available"}]
    print("Public checks:", len(report["checks"]), "degraded datasets:", ", ".join(degraded) or "none")
    if degraded:
        print("::warning::Partial sports coverage; preserve previous verified data and inspect source diagnostics.")
    return 1 if any(c["name"] == "worker" and c["status"] == "offline" for c in report["checks"]) else 0


if __name__ == "__main__":
    raise SystemExit(main())
