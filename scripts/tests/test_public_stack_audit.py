import unittest
from datetime import datetime, timezone
from scripts.audit_public_stack import collect


class PublicAuditTests(unittest.TestCase):
    def test_recent_error_timestamp_never_turns_missing_games_into_success(self):
        stamp = datetime.now(timezone.utc).isoformat()
        def fetch(path):
            if path == "/api/status":
                return {"data": {"worker_online": True, "live_last_success": stamp}}
            self.assertTrue(path.endswith("/datasets"))
            return {"data": [{"kind": "sync_diagnostic", "ref": "games:2026-12-03",
                              "count": 1, "updated_at": stamp}]}
        result = collect(fetch)
        datasets = [c for c in result["checks"] if c["name"].endswith(".games")]
        self.assertTrue(datasets)
        self.assertTrue(all(c["status"] == "provider_unavailable" for c in datasets))
        self.assertTrue(all(c["count"] == 0 for c in datasets))
