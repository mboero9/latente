"""Regression for Latente 2026 cup-zone and ascenso navigation."""
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]
def read(path):
    return (ROOT/path).read_text(encoding="utf-8")

def test_annual_first_a_shows_continental_zones_not_clausura_group_cups():
    main=read("frontend/src/main.tsx")
    annual=read("frontend/src/argentina-annual.tsx")
    zones=read("frontend/src/argentina-table-zones.tsx")
    assert '<ArgentinaAnnual/>' in main
    assert 'class="argentina-cup-zone-link"' in main
    assert 'league.id===128 && season===2026' in main
    assert "annualCupZone(row.rank,result.data.length)" in annual
    assert 'rank<=3' in zones
    assert 'rank<=9' in zones
    assert "NO plaza confirmada" in zones
    assert 'table-zone-chip--libertadores' in read("frontend/src/style.css")
    assert 'table-zone-chip--sudamericana' in read("frontend/src/style.css")

def test_argentinian_ascenso_final_and_reducido_are_not_direct_promotions():
    zones=read("frontend/src/argentina-table-zones.tsx")
    assert 'label:"Final por 1.er ascenso"' in zones
    assert 'label:"Zona de ascenso directo"' in zones
    assert 'label:"Zona de Reducido"' in zones
    assert 'groupRows.length===18' in zones
    assert 'groupRows.length===22' in zones
    assert 'row.rank<=9' in zones
    assert 'row.rank>=17' in zones
    assert 'row.rank>=21' in zones

def test_mls_provider_crest_f1_logo_replaces_home_racing_car_and_history_below():
    logo=read("frontend/src/sport-nav-logo.tsx")
    main=read("frontend/src/main.tsx")
    history=read("frontend/src/f1-champions.tsx")
    view=read("frontend/src/reference-sports.tsx")
    assert "https://media.api-sports.io/football/leagues/253.png" in logo
    assert "Major League Soccer logo.svg" in logo
    assert 'slug="f1" fallback="F1"' in main
    assert 'f1-home-icon" aria-hidden="true">🏎️' not in main
    assert '<F1Champions compact/>' in main
    assert 'compact?8:15' in history
    assert 'F1Champions' in view
    assert '"/api/f1/champions"' in history
    assert 'f1_champions' in read("backend/app/f1_history.py")
