"""Left sidebar prioritizes real major leagues, never alphabetical minor 1. Deild etc."""
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
def read(path):
    return (ROOT/path).read_text(encoding="utf-8")

def test_sidebar_is_curated_instead_of_alphabetical_international_slice():
    main=read("frontend/src/main.tsx")
    source=read("frontend/src/sidebar-featured-leagues.ts")
    assert 'sidebarLeagueSections(leagues,leagueSearch).map(' in main
    assert '["Argentina", "Internacional"].map(' not in main
    assert 'class="featured-league-name"' in main
    assert 'href={link(`/league/${l.id}`)}' in main
    assert '"Europa"' in source and '"Sudamérica"' in source
    assert '"Norteamérica"' in source and '"Copas internacionales"' in source

def test_all_prominent_leagues_and_conmebol_are_editorially_ordered():
    source=read("frontend/src/sidebar-featured-leagues.ts")
    for id in [39,140,135,78,61,94,88,253,262,71,239,265,268,242,281,13,11,2,3]:
        assert f"{{id:{id},label:" in source
    assert source.index('{id:39,label:"Premier League"}') < source.index('{id:140,label:"LaLiga"}')
    assert source.index('{id:253,label:"MLS') < source.index('{id:262,label:"Liga MX')
    assert 'const league=lookup.get(id);' in source
    assert 'league?[{league,label}]:[]' in source  # only real catalog items

def test_minor_leagues_still_accessible_in_search_and_directory():
    main=read("frontend/src/main.tsx")
    source=read("frontend/src/sidebar-featured-leagues.ts")
    assert 'const matches=leagues.filter(' in source
    assert 'Resultados de búsqueda' in source
    assert 'href={link("/leagues")}' in main
    assert 'Explorar todas las ligas' in main
    assert 'lowerLeagueCode(l)' in main
    assert '.sidebar .league-nav-group' in read("frontend/src/style.css")
