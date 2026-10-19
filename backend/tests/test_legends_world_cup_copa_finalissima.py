"""International titles are competition-specific: FIFA 2026 + CONMEBOL + UEFA.

No double-counting the 1993 Artemio Franchi Cup as the 2022 Finalissima,
and no reclassifying the 2026 cancelled match as a trophy.
"""
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]

def source(path):
    return (ROOT / path).read_text(encoding="utf-8")


def test_2026_world_cup_goals_from_fifa_and_opta_are_included():
    data=source("frontend/src/football-legends-data.ts")
    ui=source("frontend/src/football-legends.tsx")
    for phrase in (
        'worlds:1,worldYears:"2022",worldGoals:21',
        'worlds:0,worldYears:"—",worldGoals:11',
        'worlds:1,worldYears:"1986",worldGoals:8',
        'worlds:3,worldYears:"1958 · 1962 · 1970",worldGoals:12',
        'worldAppearances:6,worldMatches:34,worldAssists:12',
        'worldAppearances:6,worldMatches:27,worldAssists:2',
        'worldAppearances:4,worldMatches:14,worldAssists:9',
        'worldAppearances:4,worldMatches:21,worldAssists:null',
    ):
        assert phrase in data
    for label in (
        "Partidos en Mundiales","⚽ Goles en Mundiales",
        "Asistencias en Mundiales","Contribuciones de gol en Mundiales",
    ):
        assert label in ui
    assert "fifaWorld2026Summary" in data
    assert "optaWorldStats" in data


def test_messi_copa_america_finalissima_and_precursor_are_not_lost():
    data=source("frontend/src/football-legends-data.ts")
    ui=source("frontend/src/football-legends.tsx")
    assert 'copaAmerica:2,copaAmericaYears:"2021 · 2024"' in data
    assert 'copaAmericaEditions:7,copaAmericaMatches:39,copaAmericaGoals:14' in data
    assert 'finalissima:1,artemioFranchi:0' in data
    assert 'copaAmerica:0,copaAmericaYears:"—"' in data
    assert 'copaAmericaEditions:3,copaAmericaMatches:12,copaAmericaGoals:4' in data
    assert 'copaAmericaEditions:1,copaAmericaMatches:6,copaAmericaGoals:8' in data
    assert 'finalissima:0,artemioFranchi:1' in data
    assert "2026 Finalissima fue cancelada" in ui
    assert 'UEFA–CONMEBOL' in ui or 'CONMEBOL–UEFA' in ui
    assert "Copa Artemio Franchi (1993)" in ui
    assert "UEFA Nations League 🏆" in ui
    assert "Eurocopa UEFA 🏆" in ui
    assert "Mundial FIFA Sub-20 🏆" in ui
    assert "Oro olímpico 🥇" in ui
    assert 'seniorNationalTitles:4' in data
    assert 'seniorNationalTitles:2' in data
    assert 'seniorNationalTitles:3' in data
    assert "conmebolMessi" in data and "conmebolPele" in data
    assert "uefaFinalissima" in data and "uefaFinalissimaHistory" in data


def test_senior_and_youth_stats_separated_in_legends_ui():
    ui=source("frontend/src/football-legends.tsx")
    data=source("frontend/src/football-legends-data.ts")
    assert "Selección: cifras y categorías juveniles" in ui
    assert "Títulos oficiales con selección mayor" in ui
    assert "No incluye Sub-20 ni Juegos Olímpicos" in ui
    assert 'copaAmerica:null,copaAmericaYears:"No aplica"' in data
    assert 'worldU20:1,olympicGold:1' in data
    assert 'seniorCaps:208,seniorGoals:126,seniorAssists:68' in data
    assert 'seniorCaps:234,seniorGoals:146,seniorAssists:null' in data
    assert "«—» indica categoría no aplicable" in ui
    assert "legend.assists===null?null" in data  # Historic careers still unavailable


def test_new_rows_have_english_and_portuguese_translations():
    dictionary=source("frontend/src/i18n-sports.ts")
    for label in (
        "Mundiales ganados · Copa Mundial FIFA 🏆",
        "CONMEBOL Copa América 🏆",
        "Finalissima CONMEBOL–UEFA (2022)",
        "Copa Artemio Franchi (1993)",
        "⚽ Goles en Mundiales",
        "⚽ Goles en Copa América",
        "UEFA Nations League 🏆",
    ):
        assert f'  "{label}": [' in dictionary
