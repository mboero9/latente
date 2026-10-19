"""Regression checks for mobile fixture navigation and restored scroll."""
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]

def source(path):
    return (ROOT/path).read_text(encoding="utf-8")

def test_fixture_rows_have_touch_target_with_visible_mobile_chevron():
    ui=source("frontend/src/main.tsx")
    css=source("frontend/src/style.css")
    assert 'data-scroll-anchor={`fixture-${m.id}`}' in ui
    assert 'class="match-more"' in ui
    assert 'Abrir detalles de ${m.home.name} contra ${m.away.name}' in ui
    assert 'Ver detalles del partido' in ui
    assert '.match-row .match-more {' in css
    assert 'display: flex;' in css[css.index("/* Small screens: an explicit"): ]
    assert 'grid-column: 4;' in css[css.index("/* Small screens: an explicit"): ]
    assert 'min-height: 44px;' in css
    assert 'max-width: 360px' in css

def test_hash_navigation_restores_bookmarks_and_original_list_route():
    ui=source("frontend/src/main.tsx")
    router=source("frontend/src/scroll-preservation.ts")
    assert 'trackHashNavigation(setRoute)' in ui
    assert 'restoreRouteScroll(route)' in ui
    assert 'window.scrollTo({ top: 0 })' not in ui
    assert 'routeOrigin(`/match/${id}`)' in ui
    assert 'document.addEventListener("click", captureClick, true)' in router
    assert 'window.addEventListener("hashchange", changed)' in router
    assert 'event.metaKey' in router and 'event.ctrlKey' in router
    assert 'window.scrollY' in router
    assert 'data-scroll-anchor' in router
    assert 'new MutationObserver(' in router
    assert 'touchstart' in router
    assert 'setTimeout(() =>' in router
