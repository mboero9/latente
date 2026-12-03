#!/usr/bin/env python3
"""Export finding locations/categories only; never source or matched secrets."""
import json
from pathlib import Path


def summarize(directory):
    results = {}
    for tool in ("opengrep", "gitleaks", "trivy", "trivy-config"):
        path = directory / (tool + ".json")
        if not path.exists():
            results[tool] = {"status": "missing", "findings": []}
            continue
        data = json.loads(path.read_text())
        rows = []
        if tool == "gitleaks":
            rows = [{"rule": r.get("RuleID"), "path": r.get("File"),
                     "line": r.get("StartLine")} for r in data or []]
        elif tool == "opengrep":
            rows = [{"rule": r.get("check_id"), "path": r.get("path"),
                     "line": r.get("start", {}).get("line")} for r in data.get("results", [])]
        else:
            for target in data.get("Results", []):
                rows += [{"rule": r.get("VulnerabilityID", r.get("ID")),
                          "path": target.get("Target"), "severity": r.get("Severity")}
                         for r in (target.get("Vulnerabilities") or []) +
                                  (target.get("Misconfigurations") or [])]
        results[tool] = {"status": "completed", "count": len(rows), "findings": rows}
    return results


if __name__ == "__main__":
    target = Path(".reports")
    target.mkdir(exist_ok=True)
    (target / "security-summary.json").write_text(json.dumps(summarize(target), indent=2))
