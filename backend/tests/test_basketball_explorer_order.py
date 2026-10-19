"""Basketball fixtures must appear before the FIBA competitions catalog."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def test_basketball_catalog_below_today_matches():
    src = (ROOT / "frontend/src/other-sports.tsx").read_text(encoding="utf-8")
    # Share a single existing explorer component; preserve filtering props.
    assert src.count("<SportCountryExplorer") == 1
    assert "onCountry={setCountry}" in src
    assert "onLeague={setCompetition}" in src
    # Other sports preserve the original top-of-page country selector.
    assert 'multiCountry && slug !== "basketball" && countryExplorer' in src
    # For basketball, the entire list or empty state renders above the catalog.
    position_games = src.index('{visible.length ? <div class="sports-games">')
    position_empty = src.index('No hay encuentros para esta fecha')
    position_catalog = src.index('slug === "basketball" && countryExplorer')
    position_teams = src.index('Equipos encontrados ({clubs.size})')
    assert position_games < position_empty < position_catalog < position_teams
    assert 'tab === "today" ? "Partidos de hoy"' in src
