"""Sport-brand marks must be accurate, mobile-readable and optional."""
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
def read(path):
    return (ROOT/path).read_text(encoding="utf-8")

def test_all_branded_leagues_include_confirmed_assets():
    nav=read("frontend/src/sport-nav-logo.tsx")
    mapping={
        "nba":"National Basketball Association logo 2017-present.svg",
        "mls":"Major League Soccer logo.svg",
        "f1":"Formula One logo.svg",
        "badminton":"2012 BWF logo.svg",
        "nfl":"NFL wordmark logo 2008.svg",
        "nhl":"National Hockey League shield.svg",
        "mlb":"Major League Baseball logo.svg",
        "wnba":"WNBA logo.png",
        "cricket":"ICC logo (2026).svg",
        "handball":"Internationalen Handballföderation.png",
        "volleyball":"Fédération Internationale de Volleyball logo.svg",
    }
    for slug,file in mapping.items():
        assert f"{slug}: {{file:\"{file}\"" in nav
    # World basketball retains the orange ball, not a national LAB mark.
    assert 'if (slug==="basketball")' not in nav
    assert 'src="/lab-mark.svg"' not in nav
    assert '"Básquet"' in read("frontend/src/sport-catalog.ts")
    # Rugby keeps an original ball rather than an association logo.
    assert 'if(slug==="rugby")return <img' in nav
    assert 'src="/sports/rugby-ball-latente.svg"' in nav
    assert "commons.wikimedia.org/wiki/Special:FilePath/" in nav
    assert 'if(preferred&&!externalBackup)setExternalBackup(true)' in nav
    assert 'else if(slug==="mls"&&!mlsBackup)setMlsBackup(true)' in nav
    assert 'else setFailed(true)' in nav
    assert "sport-nav-pictogram" in nav
    assert 'loading="lazy"' in nav
    assert "referrerPolicy=\"no-referrer\"" in nav

def test_boxing_uses_wbc_logo_with_local_cache_and_text_fallback():
    nav=read("frontend/src/sport-nav-logo.tsx")
    assert 'boxing: {file:"",kind:"shield",label:"World Boxing Council (WBC)"}' in nav
    import base64, re
    match=re.search(r'const WBC_BADGE_PNG = "data:image/png;base64,([^"]+)"',nav)
    assert match, "WBC badge must ship within the built JS, not on a blocked CDN"
    png=base64.b64decode(match.group(1),validate=True)
    assert png.startswith(bytes.fromhex("89504e470d0a1a0a"))
    assert len(png)>1000
    assert 'if(slug==="boxing")return failed' in nav
    assert 'aria-label="World Boxing Council">WBC' in nav
    assert 'onError={()=>setFailed(true)}' in nav
    assert 'boxing:{local:' not in nav
    cache=read("frontend/scripts/cache-sports-logos.mjs")
    assert 'name:"wbc.png"' not in cache


def test_header_keeps_routes_order_and_accessible_labels():
    main=read("frontend/src/main.tsx")
    assert 'import { SportNavLogo } from "./sport-nav-logo";' in main
    assert "navSport && <SportNavLogo" in main
    assert 'fallback={navSport.emoji}' in main
    assert "sport.name])" in main
    assert '.flatMap(([path,label])=>path==="/sport/nba"' in main
    assert '"nba", "f1", "nfl", "mlb"' in main
    assert '"tennis", "padel", "motogp", "golf", "badminton"' in main
    assert 'href={path==="/news" ? NEWS_PATH[language] : link(path)}' in main
    assert 'aria-current={active ? "page" : undefined}' in main
    assert 'SPORT_NAV_ORDER.indexOf(a.slug)' in main
    assert '.map(sport =>' in main
    assert '"18+ Dónde apostar"' not in main

def test_mobile_nav_remains_scrollable_and_names_do_not_wrap():
    css=read("frontend/src/style.css")
    for marker in (
        ".header .sport-nav-logo", ".header .sport-nav-logo--tall",
        ".header .sport-nav-logo--wide",".header .sport-nav-logo--shield",
        ".header .sport-nav-pictogram", "white-space:nowrap;word-break:normal",
        "@media (max-width:560px)", "scroll-snap-type: x proximity",
    ):
        assert marker in css,marker
    assert 'class="nav-rail"' in read("frontend/src/nav-rail.tsx") or         'nav-rail' in read("frontend/src/nav-rail.tsx")
    # Previous correction of broken-up vertical driver names must stay active.
    assert ".f1-mobile-rows {display:grid" in css
    assert ".f1-desktop-standings {display:none;" in css
