from app.live_team_logos import matched_logo

URL = "https://r2.thesportsdb.com/images/media/team/badge/example.png"

def test_team_name_and_sport_must_match_and_cdn_must_be_trusted():
    row = {"strTeam": "Scarlets", "strSport": "Rugby", "strBadge": URL}
    assert matched_logo("rugby", "Scarlets", {"teams": [row]}) == URL
    assert matched_logo("hockey", "Scarlets", {"teams": [row]}) is None
    assert matched_logo("rugby", "Scarlet", {"teams": [row]}) is None
    assert matched_logo("rugby", "Scarlets", {"teams": [row, row]}) is None
    assert matched_logo("rugby", "Scarlets", {"teams": [{**row, "strBadge": "https://example.com/badge.png"}]}) is None

def test_individuals_use_only_verified_portrait():
    row = {"strPlayer": "Example Player", "strSport": "Tennis", "strCutout": URL}
    assert matched_logo("tennis", "Example Player", {"player": [row]}) == URL
    assert matched_logo("boxing", "Example Player", {"player": [row]}) is None
