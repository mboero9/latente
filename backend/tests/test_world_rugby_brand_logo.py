"""Rugby uses an explicit visual brand and its remote host is permitted."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
IMAGE_HOST = "https://images.squarespace-cdn.com"

def test_rugby_header_logo_is_resolved_and_not_emoji_fallback():
    component = (ROOT/"frontend/src/sport-nav-logo.tsx").read_text(encoding="utf-8")
    nav = (ROOT/"frontend/src/main.tsx").read_text(encoding="utf-8")
    assert 'rugby: {file:"World Rugby mark",kind:"shield",label:"World Rugby"}' in component
    assert 'slug==="rugby"' in component
    assert IMAGE_HOST in component
    assert '"nhl", "rugby"' in nav
    css = (ROOT/"frontend/src/style.css").read_text(encoding="utf-8")
    assert '.sport-nav-logo[title="World Rugby"]' in css

def test_world_rugby_image_host_is_only_added_to_image_csp():
    for name in ("deploy/nginx/nginx.conf", "deploy/railway/nginx.conf.template",
                 "frontend/public/_headers"):
        content = (ROOT/name).read_text(encoding="utf-8")
        for policy in [line for line in content.splitlines() if "img-src 'self'" in line]:
            assert IMAGE_HOST in policy
        assert "object-src 'none'" in content
