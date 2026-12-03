import unittest
from scripts.release_gate import REQUIRED, deployment_allowed, rollback_allowed


class ReleaseTests(unittest.TestCase):
    def test_checks_must_cover_the_same_head_and_all_required_jobs(self):
        sha = "a" * 40
        evidence = {"head_sha": sha, "checks": [{"name": n, "head_sha": sha,
                    "status": "completed", "conclusion": "success"} for n in REQUIRED]}
        self.assertTrue(deployment_allowed(evidence))
        evidence["checks"][0]["head_sha"] = "b" * 40
        self.assertFalse(deployment_allowed(evidence))
        evidence["checks"][0]["head_sha"] = sha
        evidence["changed_paths"] = ["backend/migrations/versions/change.py"]
        self.assertFalse(deployment_allowed(evidence))

    def test_upstream_coverage_and_database_changes_never_trigger_rollback(self):
        base = {"serviceId": "api", "environmentId": "production"}
        evidence = {"database_changed": False, "production_failures": 2,
                    "failure_kind": "healthcheck", "expected_failed_sha": "a" * 40,
                    "current": {**base, "id": "new", "commitHash": "a" * 40},
                    "previous": {**base, "id": "old", "status": "SUCCESS", "canRollback": True}}
        self.assertTrue(rollback_allowed(evidence))
        evidence["failure_kind"] = "provider_unavailable"
        self.assertFalse(rollback_allowed(evidence))
        evidence["failure_kind"] = "healthcheck"
        evidence["database_changed"] = True
        self.assertFalse(rollback_allowed(evidence))
