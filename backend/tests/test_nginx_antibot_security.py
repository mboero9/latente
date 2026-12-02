"""Low-cost Railway edge protection without blocking Google crawlers."""
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]


def test_nginx_read_only_and_scanner_shield():
    conf=(ROOT/"deploy/railway/nginx.conf.template").read_text(encoding="utf-8")
    assert "if ($latente_forbidden_method) { return 405; }" in conf
    assert '"POST:/api/subscriptions" 0;' in conf
    assert '~^(GET|HEAD|OPTIONS): 0;' in conf
    assert 'default 1;' in conf
    assert "client_header_timeout 15s;" in conf
    assert "client_body_timeout 15s;" in conf
    assert "reset_timedout_connection on;" in conf
    assert "latente_page_ratelimit:10m rate=12r/s" in conf
    assert "limit_req zone=latente_page_ratelimit burst=60 nodelay;" in conf
    assert "limit_req zone=latente_api_ratelimit burst=160 nodelay;" in conf
    for name in ("wp-json", "wordpress", "phpmyadmin", "git", "env", "sql", "pem", "key"):
        assert name in conf
    assert "add_header X-Permitted-Cross-Domain-Policies" in conf


def test_google_ads_and_legitimate_visitors_are_not_cloaked():
    conf=(ROOT/"deploy/railway/nginx.conf.template").read_text(encoding="utf-8")
    index=(ROOT/"frontend/index.html").read_text(encoding="utf-8")
    assert "limit_except GET OPTIONS" in conf
    assert "try_files $uri $uri/ /index.html;" in conf
    assert "location = /ads.txt" in conf
    assert "google-adsense-account" in index
    assert "AdsBot-Google" not in conf  # Never treat bots by spoofable User-Agent
    assert "User-Agent" in conf


def test_unknown_html_does_not_return_the_homepage():
    """Phishing/scanner paths must not be disguised as valid HTML documents."""
    for name in ("deploy/nginx/nginx.conf", "deploy/railway/nginx.conf.template"):
        conf=(ROOT/name).read_text(encoding="utf-8")
        html_block = conf.split("location ~* \\.html$ {", 1)[1].split("}", 1)[0]
        assert "try_files $uri =404;" in html_block
        assert "/index.html" not in html_block
        assert "location = /index.html" in conf
    # The actual index and editorial HTML remain accessible by try_files.


def test_bursty_sports_reads_keep_anti_abuse_limits_and_retry_429():
    """Protect the public API without dropping legitimate concurrent scorecards."""
    for name in ("deploy/nginx/nginx.conf", "deploy/railway/nginx.conf.template"):
        conf = (ROOT / name).read_text(encoding="utf-8")
        assert "zone=latente_api_ratelimit:10m rate=12r/s;" in conf
        assert "limit_req zone=latente_api_ratelimit burst=160 nodelay;" in conf
        assert "limit_conn latente_api_connections 32;" in conf
        assert "limit_req_status 429;" in conf
        assert "location = /api/docs { return 404; }" in conf
    client = (ROOT / "frontend/src/api.ts").read_text(encoding="utf-8")
    assert "[429, 502, 503, 504].includes(response.status)" in client
    assert 'response.headers.get("Retry-After")' in client
    assert "attempt === 3" in client  # bounded, no endless retries
