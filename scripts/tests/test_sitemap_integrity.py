"""Validate every advertised canonical document before a deployment."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
from urllib.robotparser import RobotFileParser
import unittest
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "frontend/public"
BASE = "https://latente.ar"


class Metadata(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonicals = []
        self.robots = []
        self.title = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "link" and "canonical" in (attrs.get("rel") or "").lower().split():
            self.canonicals.append(attrs.get("href"))
        if tag == "meta" and (attrs.get("name") or "").lower() in ("robots", "googlebot"):
            self.robots.append((attrs.get("content") or "").lower())
        if tag == "title":
            self.title = True


class SitemapIntegrity(unittest.TestCase):
    def test_sitemap_documents_are_canonical_and_indexable(self):
        urls = [n.text.strip() for n in ElementTree.parse(PUBLIC / "sitemap.xml").findall("{*}url/{*}loc")]
        self.assertEqual(len(urls), len(set(urls)))
        robots = RobotFileParser()
        robots.parse((PUBLIC / "robots.txt").read_text(encoding="utf-8").splitlines())
        for url in urls:
            with self.subTest(url=url):
                parts = urlsplit(url)
                self.assertEqual((parts.scheme, parts.netloc, parts.query, parts.fragment), ("https", "latente.ar", "", ""))
                self.assertTrue(robots.can_fetch("Googlebot", url))
                relative = parts.path.lstrip("/")
                if not relative:
                    path = ROOT / "frontend/index.html"
                elif relative.endswith("/"):
                    path = PUBLIC / relative / "index.html"
                else:
                    path = PUBLIC / relative
                self.assertTrue(path.is_file(), str(path))
                parser = Metadata()
                parser.feed(path.read_text(encoding="utf-8"))
                self.assertEqual(parser.canonicals, [url])
                self.assertTrue(parser.title)
                self.assertFalse(any("noindex" in value or "none" in value.split(",") for value in parser.robots))
        self.assertIn(BASE + "/social/hora/", urls)
        self.assertNotIn(BASE + "/ads/adsterra-300x250.html", urls)
        self.assertNotIn(BASE + "/creditos-imagenes.html", urls)


if __name__ == "__main__":
    unittest.main()
