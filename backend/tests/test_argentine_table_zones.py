"""Semantic color classification should never fabricate relegations."""
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
def txt(p):return (ROOT/p).read_text(encoding="utf-8")
def test_argentine_rank_zones_and_source_confirmations():
    main=txt("frontend/src/main.tsx")
    logic=txt("frontend/src/argentina-table-zones.tsx")
    assert "argentinePositionZone(league,season,r" in main
    assert 'league.country==="Argentina"' in main
    assert 'season!==2026' in logic
    assert 'groupRows.length===15 && row.rank<=8' in logic
    assert 'groupRows.length===18' in logic
    assert 'row.rank>=17' in logic
    assert 'label:"Descendido (fuente)"' in logic
    assert 'provisional' in logic
    for p in ("frontend/src/argentina-promedios.tsx",
              "frontend/src/argentina-annual.tsx",
              "frontend/src/lower-league-promedios.tsx"):
        assert "lowPosition(" in txt(p)
    css=txt("frontend/src/style.css")
    for color in ("qualified","contending","risk","relegated"):
        assert f"table-zone-chip--{color}" in css
        assert f"table-zone-row--{color}" in css
