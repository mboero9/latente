#!/usr/bin/env python3
"""Read-only public AdSense readiness smoke test (no vendor API calls).

Checks real DNS and HTTP from the runner's network, plus public crawler-friendly
resources. A forged User-Agent is a compatibility check, not proof that actual
Google crawlers can pass Cloudflare's WAF; inspect Search Console and edge logs.
"""
import argparse
import socket
import sys
from urllib.error import HTTPError, URLError
from urllib.parse import urlparse
from urllib.request import Request, urlopen

PUBLISHER = "pub-9760821039036895"
CHECKS = (
    ("/", 200, "text/html", ("google-adsense-account", "ca-" + PUBLISHER)),
    ("/robots.txt", 200, "text/plain", ("User-agent:", "Sitemap: https://latente.ar/sitemap.xml")),
    ("/sitemap.xml", 200, "xml", ("<urlset", "/analisis/promedios-descenso.html")),
    ("/ads.txt", 200, "text/plain", ("google.com, " + PUBLISHER + ", DIRECT",)),
    ("/sobre-latente.html", 200, "text/html", ("<h1>", "Latente")),
    ("/metodologia.html", 200, "text/html", ("<h1>", "metodolog")),
    ("/privacidad.html", 200, "text/html", ("<h1>", "Privacidad")),
    ("/guias/futbol-argentino.html", 200, "text/html", ("<h1>", "Liga Profesional")),
    ("/analisis/promedios-descenso.html", 200, "text/html", ("<h1>", "Promedios del descenso")),
    ("/__adsense-audit-nonexistent-page-2026.html", 404, None, ()),
)
BOTS = ("Mediapartners-Google", "AdsBot-Google", "Googlebot")
CHECK_BOT_PATHS = ("/", "/analisis/promedios-descenso.html")


def request_once(base, path, agent):
    req = Request(base + path, headers={
        "User-Agent": agent,
        "Accept": "text/html,text/plain,application/xml,*/*",
    })
    try:
        with urlopen(req, timeout=15) as resp:
            return resp.status, resp.headers.get("Content-Type", ""), resp.read(500_000).decode("utf-8", errors="replace"), resp.url
    except HTTPError as exc:
        return exc.code, exc.headers.get("Content-Type", ""), exc.read(40_000).decode("utf-8", errors="replace"), exc.url


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--base-url", default="https://latente.ar", help="HTTPS production origin")
    args = p.parse_args()
    base = args.base_url.rstrip("/")
    parsed = urlparse(base)
    if parsed.scheme != "https" or not parsed.hostname or parsed.path or parsed.query or parsed.fragment:
        p.error("Use only an HTTPS origin such as https://latente.ar")
    return audit(base)


def audit(base):
    """Check one origin; candidate CI calls this with its loopback server."""
    parsed = urlparse(base)
    problems = []

    try:
        port = parsed.port or (443 if parsed.scheme == "https" else 80)
        addresses = sorted({row[4][0] for row in socket.getaddrinfo(parsed.hostname, port, type=socket.SOCK_STREAM)})
        print(f"DNS OK {parsed.hostname}: {len(addresses)} address(es)")
    except OSError as err:
        problems.append(f"DNS failed for {parsed.hostname}: {err}")
        print(problems[-1])

    # A DNS failure is actionable on its own. Continue HTTP probes to provide
    # exact failure classification rather than silently treating it as 403.
    for path, expected_status, expected_type, snippets in CHECKS:
        agent = "Latente-AdSense-Readiness/1.0 (read-only audit)"
        try:
            status, content_type, body, final_url = request_once(base, path, agent)
            errors = []
            if status != expected_status:
                errors.append(f"HTTP {status}, expected {expected_status}")
            if expected_type and expected_type not in content_type.lower():
                errors.append(f"Content-Type {content_type!r}, expected {expected_type}")
            if expected_status == 200:
                for snippet in snippets:
                    if snippet.casefold() not in body.casefold():
                        errors.append(f"missing {snippet!r}")
                if path == "/robots.txt" and any(line.strip().lower() == "disallow: /" for line in body.splitlines()):
                    errors.append("robots.txt blocks the entire site")
            if final_url.rstrip("/") != (base + path).rstrip("/"):
                errors.append(f"unexpected redirect to {final_url}")
            print(f"{'FAIL' if errors else 'OK'} {path}: HTTP {status}; {content_type}")
            problems.extend(f"{path}: {detail}" for detail in errors)
        except (URLError, TimeoutError, OSError) as exc:
            problems.append(f"{path}: network failure: {exc}")
            print("FAIL", problems[-1])

    # User-Agent checks are smoke tests, NOT verified access for real Google IPs.
    for agent in BOTS:
        for path in CHECK_BOT_PATHS:
            try:
                status, content_type, body, _ = request_once(base, path, agent)
                good = status == 200 and "text/html" in content_type.lower() and "<html" in body.lower()
                print(f"{'OK' if good else 'FAIL'} UA={agent} {path}: HTTP {status}")
                if not good:
                    problems.append(f"UA={agent} {path}: HTTP {status} (expected HTML 200)")
            except (URLError, TimeoutError, OSError) as exc:
                problems.append(f"UA={agent} {path}: network failure: {exc}")
                print("FAIL", problems[-1])

    print("\nNote: UA checks cannot prove real Googlebot/Mediapartners access; review Cloudflare events and Search Console URL Inspection.")
    if problems:
        print(f"\nFAIL: {len(problems)} issue(s)")
        for issue in problems:
            print(" -", issue)
        return 1
    print("\nPASS: public DNS, HTML, sitemap, robots, ads.txt, negative 404 and UA smoke checks")
    return 0


if __name__ == "__main__":
    sys.exit(main())
