#!/usr/bin/env python3
"""Notify IndexNow of changed canonical pages. A public key is proof of host control.

200 = notification accepted; 202 = received, key validation pending.
Neither response guarantees indexing. No credentials or paid service are used.
"""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "frontend/public"
CONFIG = json.loads((ROOT / "scripts/indexnow-config.json").read_text())
BASE = "https://" + CONFIG["host"]


def sitemap_urls():
    tree = ET.parse(PUBLIC / "sitemap.xml")
    urls = [node.text.strip() for node in tree.findall("{*}url/{*}loc")]
    for url in urls:
        parts = urlsplit(url)
        if parts.scheme != "https" or parts.netloc != CONFIG["host"] or parts.fragment or parts.query:
            raise ValueError(f"Non-canonical sitemap URL: {url}")
    return list(dict.fromkeys(urls))


def changed_urls(paths, known):
    # Infrastructure/discovery changes can affect every indexed page.
    if any(p in {"frontend/public/robots.txt", "frontend/public/sitemap.xml",
                 "frontend/public/llms.txt", f"frontend/public/{CONFIG['key']}.txt",
                 "scripts/indexnow-config.json", "deploy/railway/nginx.conf.template"} for p in paths):
        return known
    selected = set()
    for path in paths:
        if path.startswith("frontend/public/") and path.endswith(".html"):
            relative = path.removeprefix("frontend/public/")
            if relative.endswith("index.html"):
                relative = relative[:-len("index.html")]
            url = BASE + "/" + relative
            # Exclude ad frames, private paths and non-canonical duplicates.
            if url in known:
                selected.add(url)
        elif path == "frontend/index.html" or path.startswith("frontend/src/") or (
            path.startswith("frontend/public/") and path.endswith(".json")
        ):
            selected.update([BASE + "/", BASE + "/partidos-hoy/"])
    return [url for url in known if url in selected]


def wait_for_discovery(timeout):
    """Check the real public host, never the Railway alias or SPA fallback."""
    key = CONFIG["key"]
    checks = [f"{key}.txt", "robots.txt", "sitemap.xml", "llms.txt"]
    expected = {path: (PUBLIC / path).read_bytes().strip() for path in checks}
    deadline = time.monotonic() + timeout
    while True:
        try:
            for path in checks:
                request = Request(BASE + "/" + path, headers={"User-Agent": "Latente-IndexNow/1.0", "Cache-Control": "no-cache"})
                with urlopen(request, timeout=20) as response:
                    if response.status != 200 or response.geturl() != BASE + "/" + path:
                        raise ValueError(f"Unexpected public response for {path}")
                    if response.read().strip() != expected[path]:
                        raise ValueError(f"Waiting for deployed {path}")
            return
        except (HTTPError, URLError, TimeoutError, ValueError) as error:
            if time.monotonic() >= deadline:
                raise RuntimeError("Public discovery files did not become available: " + str(error)) from error
            print("Waiting for public deployment:", type(error).__name__, flush=True)
            time.sleep(min(15, max(0, deadline - time.monotonic())))


def submit(urls):
    payload = {"host": CONFIG["host"], "key": CONFIG["key"],
               "keyLocation": BASE + "/" + CONFIG["key"] + ".txt", "urlList": urls}
    request = Request(CONFIG["endpoint"], data=json.dumps(payload).encode(),
                      headers={"Content-Type": "application/json; charset=utf-8", "User-Agent": "Latente-IndexNow/1.0"}, method="POST")
    try:
        with urlopen(request, timeout=45) as response:
            status = response.status
    except HTTPError as error:
        raise RuntimeError(f"IndexNow rejected notification: HTTP {error.code}") from error
    if status not in (200, 202):
        raise RuntimeError(f"Unexpected IndexNow status: {status}")
    result = {"status": status, "submitted": len(urls), "host": CONFIG["host"],
              "meaning": "accepted" if status == 200 else "received; key validation pending"}
    print(json.dumps(result), flush=True)
    if summary := os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(summary, "a") as handle:
            handle.write(f"## IndexNow\n\n{len(urls)} canonical URLs; HTTP {status}. "
                         "This is a change notification, not an indexing guarantee.\n")
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--all", action="store_true", help="Initial submission of the whole sitemap")
    parser.add_argument("--before")
    parser.add_argument("--after", default="HEAD")
    parser.add_argument("--wait-seconds", type=int, default=600)
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    known = sitemap_urls()
    if not re.fullmatch(r"[a-f0-9]{32}", CONFIG["key"]):
        raise ValueError("Invalid public IndexNow key")
    if args.all:
        urls = known
    else:
        if not args.before or not re.fullmatch(r"[a-fA-F0-9]{40}", args.before):
            parser.error("Use --all or --before with the previous commit SHA")
        if not re.fullmatch(r"[a-fA-F0-9]{40}|HEAD", args.after):
            parser.error("Invalid after commit")
        if set(args.before) == {"0"}:
            urls = known
        else:
            paths = subprocess.check_output(["git", "diff", "--name-only", args.before, args.after], cwd=ROOT, text=True).splitlines()
            urls = changed_urls(paths, known)
    if args.dry_run:
        print(json.dumps({"host": CONFIG["host"], "urlList": urls}, indent=2))
    elif urls:
        wait_for_discovery(args.wait_seconds)
        submit(urls)
    else:
        print("No canonical page changes to notify.")


if __name__ == "__main__":
    main()
