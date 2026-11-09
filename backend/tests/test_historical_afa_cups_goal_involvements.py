"""Regression guardrails for sourced professional AFA history and CONMEBOL/G+A."""
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
def src(path): return (ROOT/path).read_text(encoding="utf-8")

def test_argentina_league_excludes_amateur_and_includes_ten_scorers():
    data=src("frontend/src/historical-leagues.tsx")
    argentina=data.split(" argentina:{",1)[1].split("\n england:{",1)[0]
    assert "Campeonatos de liga desde 1931" in argentina
    assert "sin amateurismo ni copas nacionales" in argentina
    assert '{name:"River Plate",count:37}' in argentina
    assert '{name:"Boca Juniors",count:29}' in argentina
    assert '{name:"Racing Club",count:9}' in argentina
    for player in ("Ángel Labruna","Arsenio Erico","Herminio Masantonio",
                   "Manuel Pelegrina","Martín Palermo","José Sanfilippo",
                   "Bernabé Ferreyra","Ricardo Infante","Oscar Más",
                   "Carlos Bianchi"):
        assert f'name:"{player}"' in argentina
    assert "https://cihf.com.ar/" in argentina
    assert "no se calculan G+A retroactivos" in argentina

def test_cups_are_separate_and_not_mixed_with_in_progress_2026():
    cups=src("frontend/src/historical-conmebol.tsx")
    assert 'type CupKey="libertadores"|"sudamericana"|"recopa"' in cups
    assert 'lastWinner:"Flamengo · 2025"' in cups
    assert 'lastWinner:"Lanús · 2025"' in cups
    assert 'lastWinner:"Lanús · 2026"' in cups
    for row in ('name:"Independiente",country:"Argentina",count:7',
                'name:"Boca Juniors",country:"Argentina",count:6',
                'name:"Flamengo",country:"Brasil",count:4',
                'name:"Lanús",country:"Argentina",count:2',
                'name:"Boca Juniors",country:"Argentina",count:4'):
        assert row in cups
    assert "Hernán Barcos" in cups and "Alberto Spencer" in cups
    assert "gol.conmebol.com" in cups
    assert "href={info.titlesSource}" in cups
    assert "href={info.goalsSource}" in cups

def test_ga_is_separated_by_methodology_and_has_source_links():
    ga=src("frontend/src/historical-goal-involvements.tsx")
    assert 'type Tab="career"|"premier"' in ga
    assert "goals:936,assists:427" in ga
    assert "goals:985,assists:261" in ga
    assert "goals:260,assists:64" in ga
    assert "goals:208,assists:103" in ga
    assert "goles y asistencias solamente en Premier League desde 1992/93" in ga
    assert "no se publica una tabla G+A de AFA" in ga
    assert "(p.goals+p.assists)" in ga
    assert "noopener noreferrer" in ga

def test_history_page_has_new_components_and_mobile_horizontal_table():
    world=src("frontend/src/world-scorers.tsx")
    assert '<HistoricalConmebolCups/>' in world
    assert '<HistoricalGoalInvolvements/>' in world
    assert "copas-conmebol" in world and "historicos-goles-asistencias" in world
    ga=src("frontend/src/historical-goal-involvements.tsx")
    assert 'class="panel table-scroll"' in ga
    cups=src("frontend/src/historical-conmebol.tsx")
    assert 'class="historic-national-cols"' in cups
