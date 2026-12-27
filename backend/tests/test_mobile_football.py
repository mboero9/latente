from datetime import datetime, timedelta, timezone
from app.espn_football_fallback import normalized_team
from app.mobile_football import verified_scores

KICK = datetime(2026, 12, 27, 14, tzinfo=timezone.utc)
GAME = dict(id=1557528, league_id=39, home="Coventry", away="Chelsea", kickoff=KICK)
ROW = """<span class="live">87'</span>Coventry - Chelsea <a href="/match/8lNUAUy9/" class="live">1-3</a><br>"""
END = """<span>15:00</span>Coventry - Chelsea <a href="/match/8lNUAUy9/" class="fin">1-3</a><br>"""


def read(row, fixtures=(GAME,), minutes=104, league="ENGLAND: Premier League"):
    html = f'<h2>Football » Today » All Games</h2><div id="score-data"><h4>{league} <a>Table</a></h4>{row}</div>'
    return list(verified_scores(html, "Today", fixtures, KICK + timedelta(minutes=minutes), normalized_team))


def test_chelsea_progress_and_final():
    assert normalized_team("Coventry City") == normalized_team("Coventry")
    assert read(ROW) == [(GAME, dict(id="8lNUAUy9", status="2H", elapsed=87, home_goals=1, away_goals=3))]
    assert read(ROW.replace("87'", "90+'"))[0][1]["elapsed"] == 90
    assert read(ROW.replace("87'", "HT"), minutes=49)[0][1]["status"] == "HT"
    assert read(END, minutes=120)[0][1]["status"] == "FT"
    assert not read(END, minutes=55)
    assert not read(END.replace("15:00", "16:00"), minutes=120)
    assert not read(END.replace('class="fin"', 'class="sched"'))


def test_do_not_invent_or_cross_match():
    assert not read(ROW, league="EGYPT: Premier League")
    assert not read(ROW, fixtures=(GAME, GAME))
    assert not read(ROW + ROW)
    assert not read(ROW, minutes=25)
    assert not read(ROW, minutes=185)
    assert not read(ROW.replace("Coventry - Chelsea", "Chelsea - Coventry"))
    assert not read(ROW.replace("1-3", " - "))
    assert not read(ROW.replace("87'", "Postponed"))
    assert not read(ROW.replace("87'", "15:00"))
    assert not read(ROW, fixtures=({**GAME, "kickoff":KICK - timedelta(days=1)},))


def test_short_names_are_scoped_to_england():
    row = ROW.replace("Coventry - Chelsea", "Manchester Utd - Nottingham")
    f = {**GAME, "home":"Manchester United", "away":"Nottingham Forest"}
    assert read(row, fixtures=(f,))
    assert not read(row, fixtures=({**f, "league_id":140},), league="SPAIN: LaLiga")
