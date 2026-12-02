"""Ad placements remain opt-in and do not spoof a publisher identity."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def test_current_responsive_advertising_positions_remain_opt_in():
    app = (ROOT / "frontend/src/main.tsx").read_text()
    ads = (ROOT / "frontend/src/ads.tsx").read_text()
    styles = (ROOT / "frontend/src/style.css").read_text()

    assert 'placement="rail-left"' in app
    assert 'placement="rail-right"' in app
    assert 'placement="side"' in app
    assert 'placement="bottom"' in app
    assert 'view !== "bet"' in app
    assert 'Anuncios' in ads
    assert 'latente-ad--side' in styles
    assert 'VITE_ADSENSE_ENABLED === "true"' in ads
    assert 'VITE_ADS_PRIVACY_READY === "true"' in ads


def test_verified_publisher_and_disabled_ad_placements():
    example = (ROOT / ".env.example").read_text()
    home = (ROOT / "frontend/index.html").read_text()
    ads = (ROOT / "frontend/src/ads.tsx").read_text()
    seller = (ROOT / "frontend/public/ads.txt").read_text()
    publisher = "9760821039036895"

    assert "VITE_ADSENSE_ENABLED=false" in example
    assert "VITE_ADS_PRIVACY_READY=false" in example
    assert f'content="ca-pub-{publisher}"' in home
    assert home.count(f"client=ca-pub-{publisher}") == 1
    assert home.index(f"client=ca-pub-{publisher}") < home.index("</head>")
    assert seller == f"google.com, pub-{publisher}, DIRECT, f08c47fec0942fa0\n"
    assert 'if (verifiedLoader) return Promise.resolve();' in ads

    # Cloudflare workers.dev is a preview host that is not monetized: it keeps
    # its static allowlist CSP. The production nginx layers must use the strict
    # nonce CSP that AdSense supports (support.google.com/adsense/answer/16283098).
    csp = (ROOT / "frontend/public/_headers").read_text()
    assert "https://pagead2.googlesyndication.com; style-src" in csp


def test_production_csp_is_adsense_compatible_strict_nonce_policy():
    for name in ("deploy/railway/nginx.conf.template", "deploy/nginx/nginx.conf"):
        config = (ROOT / name).read_text()
        policy = next(line for line in config.splitlines() if "script-src" in line)
        script_src = policy.split("script-src", 1)[1].split(";", 1)[0]
        # Google's recommended strict CSP for AdSense.
        for token in ("'nonce-$request_id'", "'strict-dynamic'", "'unsafe-inline'",
                      "'unsafe-eval'", "https:", "http:"):
            assert token in script_src, (name, token)
        assert "object-src 'none'" in policy
        # Ads render in iframes and load images/beacons from rotating Google hosts.
        for directive in ("img-src", "frame-src", "connect-src", "style-src"):
            value = policy.split(directive, 1)[1].split(";", 1)[0]
            assert "https:" in value, (name, directive)
        assert "style-src 'self' 'unsafe-inline'" in policy
        # The nonce is injected into every script tag of each HTML response.
        assert "sub_filter_once off;" in config
        assert "sub_filter '<script' '<script nonce=\"$request_id\"';" in config
        # A per-response nonce must never be reused through 304 revalidation.
        assert config.count("etag off;") >= 2
        assert config.count("if_modified_since off;") >= 2
        # envsubst on Railway must leave $request_id untouched.
        if name.endswith(".template"):
            start = (ROOT / "deploy/railway/start-nginx.sh").read_text()
            assert "envsubst '${PORT} ${API_HOST} ${API_PORT} ${NGINX_RESOLVER}'" in start
