"""Regression guardrails for sourced professional AFA history and CONMEBOL/G+A."""
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
def src(path): return (ROOT/path).read_text(encoding="utf-8")

def test_argentina_league_excludes_amateur_and_includes_ten_scorers():
    data=src("frontend/src/historical-leagues.tsx")
    argentina=data.split(" argentina:{",1)[1].split("\n england:{",1)[0]
    assert "Campeonatos de liga desde 1931" in argentina
    assert "sin amateurismo ni copas nacionales" in argentina
    assert '{name:"River Plate",count:38}' in argentina
    assert '{name:"Boca Juniors",count:30}' in argentina
    assert '{name:"Racing Club",count:9}' in argentina
    catalog=src("frontend/src/league-honours.ts")
    for row in ('edition:"Clausura 2026",winner:"River Plate"', 'edition:"Liga anual 2026",winner:"Boca Juniors"', 'edition:"2026",winner:"Flamengo"'):
        assert row in data and row in catalog
    assert "info.recent[0].winner" in data
    for player in ("Ángel Labruna","Arsenio Erico","Herminio Masantonio",
                   "Manuel Pelegrina","Martín Palermo","José Sanfilippo",
                   "Bernabé Ferreyra","Ricardo Infante","Oscar Más",
                   "Carlos Bianchi"):
        assert f'name:"{player}"' in argentina
    assert "https://cihf.com.ar/" in argentina
    assert "no se calculan G+A retroactivos" in argentina

def test_cups_are_separate_and_closed_editions_are_counted_once():
    import json
    cups=src("frontend/src/historical-conmebol.tsx")
    archive=json.loads(src("frontend/src/conmebol-title-editions.json"))
    assert 'type CupKey="libertadores"|"sudamericana"|"recopa"' in cups
    assert 'lastWinner:"Palmeiras · 2026"' in cups
    assert 'lastWinner:"Boca Juniors · 2026"' in cups
    assert 'lastWinner:"Lanús · 2026"' in cups
    for league, first in (("13",1960),("11",2002)):
        rows=archive[league]["clubs"]
        years=[year for row in rows for year in row["years"]]
        assert sorted(years)==list(range(first,2027))
    lib={r["name"]:r["years"] for r in archive["13"]["clubs"]}
    sud={r["name"]:r["years"] for r in archive["11"]["clubs"]}
    assert lib["Palmeiras"]==[1999,2020,2021,2026]
    assert len(lib["Independiente"])==7 and len(lib["Boca Juniors"])==6
    assert len(lib["Flamengo"])==4 and len(sud["Lanús"])==2
    assert sud["Boca Juniors"]==[2004,2005,2026]
    assert 'name:"Boca Juniors",country:"Argentina",count:4' in cups
    assert "Hernán Barcos" in cups and "Alberto Spencer" in cups
    assert "gol.conmebol.com" in cups
    assert "href={info.titlesSource}" in cups
    assert "href={info.goalsSource}" in cups
    recent=src("frontend/src/league-honours.ts")
    assert 'edition:"2026",winner:"Palmeiras"' in recent
    assert 'edition:"2026",winner:"Boca Juniors"' in recent


def test_ga_is_separated_by_methodology_and_has_source_links():
    ga=src("frontend/src/historical-goal-involvements.tsx")
    assert 'type Tab="career"|"premier"' in ga
    shared=src("frontend/src/football-legends-data.ts")
    assert "CURRENT_STATS.messi" in ga and "CURRENT_STATS.cristiano" in ga
    assert "messi:{goals:937,assists:428" in shared
    assert "cristiano:{goals:991,assists:262" in shared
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
