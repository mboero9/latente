#!/usr/bin/env python3
"""Fail-closed release/rollback decisions consumed by the existing operator.

This program never holds Railway/GitHub credentials or mutates production.
"""
import argparse
import json
from pathlib import Path

REQUIRED = {"backend", "frontend", "instagram", "docker", "railway",
            "cloudflare-config", "frontend-dependencies", "backend-dependencies",
            "security-code"}


def deployment_allowed(evidence):
    sha = evidence.get("head_sha")
    if not isinstance(sha, str) or len(sha) != 40:
        return False
    checks = evidence.get("checks", [])
    # Do not combine different heads or ignore an unexpected failed check.
    if not checks or any(c.get("head_sha") != sha or c.get("status") != "completed"
                         or c.get("conclusion") != "success" for c in checks):
        return False
    if not REQUIRED <= {c.get("name") for c in checks}:
        return False
    return not any(p.startswith("backend/migrations/") for p in evidence.get("changed_paths", []))


def rollback_allowed(evidence):
    current, previous = evidence.get("current", {}), evidence.get("previous", {})
    if evidence.get("database_changed") is not False or evidence.get("production_failures", 0) < 2:
        return False
    # An upstream sport being unavailable is not an application outage.
    if evidence.get("failure_kind") not in {"healthcheck", "application_5xx"}:
        return False
    return bool(current.get("id") and previous.get("id") and
                current["id"] != previous["id"] and previous.get("status") == "SUCCESS" and
                previous.get("canRollback") is True and
                current.get("serviceId") == previous.get("serviceId") and
                current.get("environmentId") == previous.get("environmentId") and
                current.get("commitHash") == evidence.get("expected_failed_sha"))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["deploy", "rollback"])
    parser.add_argument("evidence", type=Path)
    args = parser.parse_args()
    data = json.loads(args.evidence.read_text())
    allowed = deployment_allowed(data) if args.mode == "deploy" else rollback_allowed(data)
    print(json.dumps({"mode": args.mode, "allowed": allowed}))
    raise SystemExit(0 if allowed else 1)
