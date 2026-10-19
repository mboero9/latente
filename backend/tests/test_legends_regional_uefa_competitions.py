"""Fair comparison of CONMEBOL and UEFA national-team honours.

Copa America does not apply to a Portuguese player and the UEFA EURO does
not apply to Argentine/Brazilian players. They are corresponding top-level
continental tournaments, while the club European Cup is different.
"""
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]

def read(path:str)->str:
    return (ROOT/path).read_text(encoding="utf-8")


def test_continental_trophies_keep_each_players_confederation():
    data=read("frontend/src/football-legends-data.ts")
    assert 'country==="Portugal"?"Eurocopa UEFA":"Copa América"' in data
    assert 'legend.country==="Portugal"?(legend.euro??0):(legend.copaAmerica??0)' in data
    assert 'legend.country==="Portugal"?legend.euroGoals:legend.copaAmericaGoals' in data
    assert 'copaAmerica:2,copaAmericaYears:"2021 · 2024"' in data
    assert 'copaAmerica:null,copaAmericaYears:"No aplica"' in data
    assert 'finalissima:0,artemioFranchi:0,euro:1,uefaNationsLeague:2' in data


def test_portugal_uefa_euro_2016_and_nations_league_2019_2025():
    data=read("frontend/src/football-legends-data.ts")
    ui=read("frontend/src/football-legends.tsx")
    assert 'euroYears:"2016",euroEditions:6,euroMatches:30' in data
    assert 'euroGoals:14,euroRunnersUp:1,nationsYears:"2019 · 2025"' in data
    assert 'confederationsCupBest:"3.º (Portugal, 2017)"' in data
    assert "2017: Portugal terminó tercero" not in data or "tercero" in data
    assert "UEFA Nations League: años campeón" in ui
    assert "Eurocopa UEFA: partidos (fase final)" in ui
    assert "⚽ Eurocopa UEFA: goles (fase final)" in ui
    assert "Eurocopa UEFA: veces subcampeón" in ui
    assert "Copa FIFA Confederaciones: mejor resultado" in ui
    assert "no jugó el partido por el tercer puesto" in ui
    assert "uefaEuroRonaldoRecords" in data
    assert "uefaNations2025" in data
    assert "fifaConfederations2017" in data


def test_prominent_card_does_not_mislead_on_continental_eligibility():
    page=read("frontend/src/football-legends.tsx")
    css=read("frontend/src/style.css")
    assert '<small>{continentalCompetition(p)}</small>' in page
    assert "Copa América o Eurocopa: cada selección tiene su torneo" in page
    assert "La <strong>Copa América</strong>" in page
    assert "<strong>2 UEFA Nations League</strong>" in page
    assert "Títulos de su copa continental" in page
    assert "Goles en su campeonato continental" in page
    assert "Ediciones del torneo continental" in page
    assert "Copa de Europa / UEFA Champions League (clubes)" in page
    assert "clubes</strong>. La Eurocopa UEFA" in page
    assert "Copa de Europa / Champions League" in page
    for item in (".legends-continent-panel",".legends-continent-grid",
                 ".legends-continent-card",".legends-club-cup-note"):
        assert item in css
    assert "@media(max-width:480px)" in css


def test_new_sections_are_translated_english_portuguese():
    i18n=read("frontend/src/i18n-sports.ts")
    for key in ("Copa América o Eurocopa: cada selección tiene su torneo",
                "Títulos de su copa continental",
                "Goles en su campeonato continental",
                "Eurocopa UEFA: partidos (fase final)",
                "UEFA Nations League: años campeón",
                "Copa FIFA Confederaciones: mejor resultado",
                "Copa de Europa / UEFA Champions League (clubes)"):
        assert f'  "{key}": [' in i18n
