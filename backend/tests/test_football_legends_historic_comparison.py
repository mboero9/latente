"""Editorial legends comparison stays accurate, sourced and mobile accessible."""
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]

def read(path):
    return (ROOT/path).read_text(encoding="utf-8")

def test_four_comparable_legends_and_actual_sourced_photographs():
    data=read("frontend/src/football-legends-data.ts")
    ui=read("frontend/src/football-legends.tsx")
    for who in ("messi","maradona","cristiano","pele"):
        assert f'id:"{who}"' in data
    for photo in ("Lionel Messi WC2022.jpg","Elgrafico 3125 maradona.jpg",
                  "Cristiano Ronaldo, 2023.jpg","Pelé.jpg"):
        assert photo in data
    assert "commons.wikimedia.org/wiki/Special:FilePath/" in ui
    assert '<IdentityImage sources={[player.portraitUrl,PLAYERS_IMAGES[player.name],' in ui
    assert 'fallback={<span class="legends-portrait-fallback"' in ui
    loader=read("frontend/src/identity-image.tsx")
    assert 'onError={()=>setFailure({signature,index:index+1})}' in loader
    assert 'if(!src)return <>{fallback}</>;' in loader
    assert '<HistoricFlag country={player.country}' in ui
    assert "Foto y licencia: Wikimedia Commons" in ui

def test_modern_career_snapshot_and_nonexistent_historical_assists():
    data=read("frontend/src/football-legends-data.ts")
    assert 'export const LEGEND_SNAPSHOT="2026-10-17"' in data
    assert "goals:936" in data and "assists:427" in data
    assert "goals:981" in data and "assists:261" in data
    assert "goals:347" in data and "goals:767" in data
    assert data.count("assists:null,assistsSource:null")==2
    assert "legend.assists===null?null" in data
    assert "Math.round(total / legend.matches *100)/100" in data
    assert 'worlds:3,worldYears:"1958 · 1962 · 1970"' in data
    assert 'worlds:1,worldYears:"1986"' in data
    assert 'worlds:1,worldYears:"2022"' in data
    assert "ballon:null" in data and "goldenShoe:null" in data
    assert "ballon:8,goldenShoe:6,laureus:2" in data
    assert "ballon:5,goldenShoe:4,laureus:0" in data

def test_historic_home_preview_and_dedicated_complete_view():
    home=read("frontend/src/main.tsx")
    page=read("frontend/src/football-legends.tsx")
    css=read("frontend/src/style.css")
    league=read("frontend/src/other-sports.tsx")
    assert '<FootballLegendsCompare compact/>' in home
    assert '<FootballLegendsCompare />' in home
    assert 'view === "legends"' in home
    assert 'href="#/legends"' in home
    assert home.index("<FootballLegendsCompare compact/>") < home.index("<WorldScorersSection/>")
    assert 'href="#/legends"' in league
    for text in ("Contribuciones de gol / partido","Asistencias documentadas",
                 "Mundiales ganados","Ligas nacionales","UEFA Champions League",
                 "CONMEBOL Libertadores","Botas de Oro europeas",
                 "Laureus · deportista del año","Balón de Oro del Mundial",
                 "The Best FIFA","Fuentes y criterios"):
        assert text in page
    assert 'role="region"' in page
    assert 'aria-label="Comparación detallada' in page
    assert 'max-width:640px' in css
    assert '.legends-comparison-table-wrap' in css
    assert '.legends-full .legends-people' in css
    assert '«—» indica cifra no comparable' in page

def test_no_invented_sources_or_personal_data():
    data=read("frontend/src/football-legends-data.ts")
    assert "LEGEND_SOURCES" in data
    for host in ("www.fifa.com","www.uefa.com","www.laureus.com",
                 "www.fcbarcelona.com","www.cnnbrasil.com.br"):
        assert host in data
    assert 'Cristiano Ronaldo (Portugal), not Ronaldo Nazário (Brazil)' in data


def test_legends_goal_totals_share_world_scorers_verified_ledger():
    world=read("frontend/src/world-scorers.tsx")
    ui=read("frontend/src/football-legends.tsx")
    assert "export function useVerifiedWorldRows()" in world
    assert 'import { useVerifiedWorldRows } from "./world-scorers"' in ui
    assert "const worldRows=useVerifiedWorldRows();" in ui
    assert "goals:verified.goals" in ui
    assert "players={currentLegends}" in ui
    assert "players.map(p=><td key={p.id}" in ui
    assert "currentLegends.map(p=><article key={p.id}" in ui
    assert "LEGENDS.map(p=><article" not in ui
