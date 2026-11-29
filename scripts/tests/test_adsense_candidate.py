"""Exercise candidate HTML and real HTTP failures without the live site."""
import contextlib
import io
from pathlib import Path
import sys
import unittest
from urllib.error import HTTPError
from urllib.request import urlopen

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from check_adsense_candidate import candidate_site
from check_adsense_public import audit


class CandidateAuditTests(unittest.TestCase):
    def test_candidate_passes_the_same_document_and_crawler_checks(self):
        with candidate_site() as base, contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(audit(base), 0)

    def test_missing_document_returns_404_instead_of_app_shell(self):
        with candidate_site() as base:
            with self.assertRaises(HTTPError) as raised:
                urlopen(base + "/missing-document.html", timeout=5)
            self.assertEqual(raised.exception.code, 404)

    def test_bad_publisher_is_detected(self):
        import check_adsense_public as checker
        from unittest.mock import patch
        original = checker.request_once

        def wrong_publisher(base, path, agent):
            status, content_type, body, url = original(base, path, agent)
            if path == "/ads.txt":
                body = "google.com, pub-wrong, DIRECT"
            return status, content_type, body, url

        with candidate_site() as base, contextlib.redirect_stdout(io.StringIO()):
            with patch.object(checker, "request_once", side_effect=wrong_publisher):
                self.assertEqual(audit(base), 1)


if __name__ == "__main__":
    unittest.main()
