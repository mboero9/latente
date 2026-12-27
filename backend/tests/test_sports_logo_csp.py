"""Provider team logos are only useful when Railway/Cloudflare CSP permits them."""
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]
ESPN_HOSTS=("https://a.espncdn.com","https://a1.espncdn.com",
            "https://a2.espncdn.com","https://cdn.espn.com")
API_HOST="https://media.api-sports.io"
SRA_HOST="https://dle22gvyr6oyt.cloudfront.net"

def test_real_team_logo_cdns_allowed_in_all_frontend_hosting_configs():
    for path in ("deploy/nginx/nginx.conf", "deploy/railway/nginx.conf.template",
                 "frontend/public/_headers"):
        source=(ROOT/path).read_text(encoding="utf-8")
        policy=next(s for s in source.splitlines() if "img-src 'self'" in s)
        for host in (*ESPN_HOSTS,API_HOST,SRA_HOST):
            assert host in policy, (path,host)
        assert "object-src 'none'" in source

def test_wbc_official_logo_source_allowed_in_frontend_policies():
    for path in ("deploy/nginx/nginx.conf", "deploy/railway/nginx.conf.template",
                 "frontend/public/_headers"):
        source=(ROOT/path).read_text(encoding="utf-8")
        policy=next(s for s in source.splitlines() if "img-src 'self'" in s)
        assert "https://wbcboxing.com" in policy


def test_real_badges_or_explicit_placeholder_in_nonfootball_views():
    code=(ROOT/"frontend/src/team-mark.tsx").read_text(encoding="utf-8")
    assert 'allowed.has(parsed.hostname)' in code
    assert 'team-mark-placeholder' in code
    assert 'onError={()=>setFailed({key,index:index+1})}' in code
    assert 'url=urls[index]' in code
    assert '{fallback||initials}' in code
