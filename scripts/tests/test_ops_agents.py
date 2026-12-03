import io
import json
import unittest
from scripts.ops_agents import analyze, clean_evidence, ROLES


class AgentTests(unittest.TestCase):
    def test_all_roles_prepare_without_inference_or_network(self):
        for role in ROLES:
            result = analyze(role, {"checks": [{"name": "worker", "status": "online"}]}, "local-model")
            self.assertFalse(result["inference_executed"])

    def test_raw_log_and_credential_fields_are_rejected(self):
        for field in ("token", "raw_log", "authorization", "email"):
            with self.assertRaises(ValueError):
                clean_evidence({"checks": [{field: "test-only"}]})

    def test_actual_transport_only_uses_loopback_and_returns_untrusted_proposal(self):
        class Transport:
            def open(self, req, timeout):
                assert req.full_url == "http://127.0.0.1:11434/api/chat"
                assert json.loads(req.data)["model"] == "local-model"
                return io.BytesIO(json.dumps({"message": {"content": '{"summary":"test"}'}}).encode())
        result = analyze("qa", {"checks": []}, "local-model", execute=True, opener=Transport())
        self.assertTrue(result["inference_executed"])
        self.assertEqual(result["untrusted_proposal"]["summary"], "test")
