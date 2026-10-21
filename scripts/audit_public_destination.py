"""Small read-only production sample; no credentials, writes or bot exceptions.

User-Agent strings test response parity, not authenticated Google crawler identity.
This does not execute JavaScript or establish that a GTM container is safe.
"""
from datetime import datetime, timezone
from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import time
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


class Scripts(HTMLParser):
    def __init__(self):
        super().__init__()
        self.sources = []

    def handle_starttag(self, tag, attrs):
        if tag == "script":
            source = dict(attrs).get("src")
            if source:
                self.sources.append(source)


def fetch(url, agent):
    opener = build_opener(NoRedirect)
    request = Request(url, headers={"User-Agent": agent})
    try:
        response = opener.open(request, timeout=40)
    except HTTPError as error:
        response = error
    except (URLError, TimeoutError) as error:
        return {"url": url, "error_type": type(error).__name__}, b""
    with response:
        body = response.read(4_000_000)
        record = {
            "url": url, "status": response.status,
            "content_type": response.headers.get("Content-Type"),
            "location": response.headers.get("Location"),
            "cache_control": response.headers.get("Cache-Control"),
            "sha256": sha256(body).hexdigest(), "bytes": len(body),
        }
        if url.endswith("/api/status") and response.status == 200:
            data = json.loads(body).get("data", {})
            record["quota"] = {key: data.get(key) for key in (
                "requests_today", "daily_budget", "quota_exhausted", "last_success",
                "worker_online", "live_interval_seconds", "profile")}
        return record, body


def main():
    output = Path("destination-audit")
    output.mkdir(exist_ok=True)
    agents = {
        "browser": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
        "adsbot": "AdsBot-Google (+http://www.google.com/adsbot.html)",
        "adsbot-mobile": "Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 (compatible; AdsBot-Google-Mobile; +http://www.google.com/mobile/adsbot.html)",
    }
    records = []
    paths = ("/", "/publicidad.html", "/robots.txt", "/api/health", "/api/status", "/api/leagues")
    for label, agent in agents.items():
        for path in paths:
            record, body = fetch("https://latente.cfd" + path, agent)
            record["agent"] = label
            if path == "/" and body:
                parser = Scripts()
                parser.feed(body.decode("utf-8", errors="replace"))
                record["script_sources"] = parser.sources
            records.append(record)
    redirect, _ = fetch("http://latente.cfd/", agents["browser"])
    records.append(redirect)
    # Public container named in the repository. Download for manual review;
    # do not execute third-party code or recursively follow discovered URLs.
    gtm, body = fetch("https://www.googletagmanager.com/gtm.js?id=GTM-PGJRQPZL", agents["browser"])
    if gtm.get("status") == 200:
        (output / "gtm-public.js").write_bytes(body)
        source = body.decode("utf-8", errors="replace")
        gtm["hosts_in_source"] = sorted(set(re.findall(r"https?://([a-zA-Z0-9.-]+)", source)))
        gtm["custom_html_template_present"] = '"__html"' in source
        resource = re.search(r'"resource"\s*:\s*', source)
        if resource:
            try:
                config, _ = json.JSONDecoder().raw_decode(source[resource.end():])
                # Container configuration is publicly served in this script;
                # record it for review without executing its runtime.
                gtm["published_resource"] = config
            except ValueError:
                gtm["resource_parse_error"] = True
    records.append(gtm)
    # Preserve first-request failures above. A separate bounded warm sample
    # helps distinguish quota state from an API that is still starting.
    for delay in (2, 5, 10):
        time.sleep(delay)
        record, _ = fetch("https://latente.cfd/api/status", agents["browser"])
        record["sample"] = "warm-follow-up"
        records.append(record)
        if record.get("status") == 200:
            break
    summary = {"observed_at_utc": datetime.now(timezone.utc).isoformat(), "records": records}
    (output / "report.json").write_text(json.dumps(summary, indent=2) + "\n")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
