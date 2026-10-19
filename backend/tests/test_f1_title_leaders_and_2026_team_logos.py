"""F1 team logos and all-time championship leaderboard stay source-backed."""
from collections import Counter
from pathlib import Path

from app.f1_archive import archive_champions

ROOT=Path(__file__).resolve().parents[2]


def src(path):
    return (ROOT/path).read_text(encoding="utf-8")


def test_season_final_titles_1950_to_2025_have_correct_leaders():
    years=archive_champions(2025)["drivers"]
    assert len(years)==76
    tally=Counter(row["name"] for row in years)
    assert tally["Lewis Hamilton"]==7
    assert tally["Michael Schumacher"]==7
    assert tally["Juan Manuel Fangio"]==5
    for name in ("Max Verstappen","Alain Prost","Sebastian Vettel"):
        assert tally[name]==4
    assert tally["Ayrton Senna"]==3
    assert tally["Fernando Alonso"]==2
    assert tally["Lando Norris"]==1
    assert 2026 not in {x["year"] for x in years}


def test_real_constructor_logos_match_full_team_aliases():
    media=src("frontend/src/f1-media.tsx")
    assert '"cadillac":"Cadillac Formula 1 Team logo.png"' in media
    assert '"aston martin":"Aston Martin F1 Team logo 2024.jpg"' in media
    assert r'/\bcadillac\b/.test(normalized)' in media
    assert r'/\baston martin\b/.test(normalized)' in media
    assert "https://commons.wikimedia.org/wiki/Special:FilePath/" in media
    assert "onError={()=>setBad(true)}" in media
    view=src("frontend/src/reference-sports.tsx")
    assert "File:Cadillac_Formula_1_Team_logo.png" in view
    assert "File:Aston_Martin_F1_Team_logo_2024.jpg" in view
    assert "CC BY 4.0" in view


def test_titles_rank_table_below_driver_gallery_with_flags():
    page=src("frontend/src/reference-sports.tsx")
    champions=src("frontend/src/f1-champions.tsx")
    styles=src("frontend/src/style.css")
    assert page.index("{isF1 && <F1DriverGallery/>}") < page.index("{isF1 && <F1Champions/>}")
    assert "countF1DriverTitles" in champions
    assert "seenYears.has(row.year)" in champions
    assert "b.titles-a.titles" in champions
    assert "F1TitleRanking drivers={data.drivers}" in champions
    assert "F1CountryFlag name={country}" in champions
    assert "f1-title-count" in champions and "item.titles" in champions
    assert "f1-title-years" in champions and "item.years.join" in champions
    assert "showAll?leaders:multiple" in champions
    assert "!compact&&data?.available" in champions
    assert ".f1-title-table" in styles
    assert ".f1-title-driver .f1-flag" in styles
    assert ".f1-title-years-heading,.f1-title-years{display:none;}" in styles
