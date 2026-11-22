"""Guard against wrong-host submissions, fake key pages and lost crawl access."""
import importlib.util
from pathlib import Path
import unittest
from unittest.mock import patch
from urllib.error import HTTPError
from urllib.robotparser import RobotFileParser

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("indexnow", ROOT / "scripts/submit-indexnow.py")
indexnow = importlib.util.module_from_spec(spec)
spec.loader.exec_module(indexnow)


class DiscoveryTests(unittest.TestCase):
    def test_canonical_urls_exclude_aliases_hashes_and_duplicates(self):
        urls = indexnow.sitemap_urls()
        self.assertGreater(len(urls), 30)
        self.assertEqual(len(urls), len(set(urls)))
        self.assertTrue(all(u.startswith("https://latente.ar/") and "#" not in u for u in urls))
        self.assertIn("https://latente.ar/datos-deportivos.html", urls)

    def test_editorial_change_does_not_notify_unrelated_pages(self):
        known = indexnow.sitemap_urls()
        urls = indexnow.changed_urls(["frontend/public/analisis/promedios-descenso.html",
                                     "frontend/public/ads/adsterra-300x250.html"], known)
        self.assertEqual(urls, ["https://latente.ar/analisis/promedios-descenso.html"])

    def test_app_changes_notify_real_urls_instead_of_hash_routes(self):
        urls = indexnow.changed_urls(["frontend/src/main.tsx"], indexnow.sitemap_urls())
        self.assertEqual(urls, ["https://latente.ar/", "https://latente.ar/partidos-hoy/"])
        self.assertEqual(indexnow.changed_urls(["docs/notes.md"], indexnow.sitemap_urls()), [])

    def test_search_bots_can_read_content_but_not_operational_endpoints(self):
        robots = RobotFileParser()
        robots.parse((ROOT / "frontend/public/robots.txt").read_text().splitlines())
        for bot in ["Googlebot", "bingbot", "OAI-SearchBot", "Claude-SearchBot", "PerplexityBot"]:
            with self.subTest(bot=bot):
                self.assertTrue(robots.can_fetch(bot, "https://latente.ar/datos-deportivos.html"))
                self.assertTrue(robots.can_fetch(bot, "https://latente.ar/api/fixtures"))
                self.assertFalse(robots.can_fetch(bot, "https://latente.ar/api/status"))
                self.assertFalse(robots.can_fetch(bot, "https://latente.ar/api/docs"))

    def test_public_key_and_nginx_location_agree(self):
        key = indexnow.CONFIG["key"]
        self.assertEqual((ROOT / f"frontend/public/{key}.txt").read_text().strip(), key)
        nginx = (ROOT / "deploy/railway/nginx.conf.template").read_text()
        for path in [f"/{key}.txt", "/robots.txt", "/llms.txt", "/sitemap.xml"]:
            self.assertIn("location = " + path, nginx)

    def test_spa_shell_is_not_accepted_as_ownership_proof(self):
        class FakeResponse:
            status = 200
            def geturl(self):
                return indexnow.BASE + "/" + indexnow.CONFIG["key"] + ".txt"
            def read(self):
                return b"<!doctype html><html>Latente app</html>"
            def __enter__(self):
                return self
            def __exit__(self, *args):
                pass
        with patch.object(indexnow, "urlopen", return_value=FakeResponse()):
            with self.assertRaises(RuntimeError):
                indexnow.wait_for_discovery(0)

    def test_rejection_is_not_reported_as_submission_success(self):
        with patch.object(indexnow, "urlopen", side_effect=HTTPError("https://api.indexnow.org/indexnow", 403, "Forbidden", {}, None)):
            with self.assertRaisesRegex(RuntimeError, "HTTP 403"):
                indexnow.submit([indexnow.BASE + "/"])


if __name__ == "__main__":
    unittest.main()
