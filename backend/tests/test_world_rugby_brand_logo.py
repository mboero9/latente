"""Original rugby ball avoids external federation branding and images."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

def test_rugby_uses_original_nonbranded_ball():
    nav = (ROOT/"frontend/src/sport-nav-logo.tsx").read_text(encoding="utf-8")
    assert 'if(slug==="rugby")return <img' in nav
    assert 'src="/sports/rugby-ball-latente.svg"' in nav
    asset=(ROOT/"frontend/public/sports/rugby-ball-latente.svg").read_text(encoding="utf-8")
    assert "<svg" in asset and "RUGBY" in asset
    assert "GILBERT" not in asset and "World Rugby" not in asset
    assert "Pelota de rugby" in nav
    assert 'World Rugby mark' not in nav
    assert "images.squarespace-cdn.com" not in nav

def test_squarespace_host_is_not_required_in_csp():
    for name in ("deploy/nginx/nginx.conf", "deploy/railway/nginx.conf.template",
                 "frontend/public/_headers"):
        content = (ROOT/name).read_text(encoding="utf-8")
        assert "images.squarespace-cdn.com" not in content
        assert "object-src 'none'" in content
