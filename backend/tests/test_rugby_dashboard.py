"""Snapshot-only rugby scoreboard across active competitions."""
from datetime import datetime, timedelta, timezone
from app.rugby_dashboard import rugby_dashboard

NOW=datetime(2026,10,24,20,0,tzinfo=timezone.utc)
CAT=[
  {"slug":"urba","name":"URBA Top 14","league_id":101},
  {"slug":"premiership","name":"Premiership Rugby","league_id":202},
  {"slug":"top-14","name":"Top 14","league_id":303},
]


def fixture(id_,when,home="Team A",away="Team B",completed=False,status="Scheduled"):
    return {"id":id_,"date":when.isoformat(),"home":home,"away":away,
            "completed":completed,"status":status,
            "home_score":31 if completed else None,
            "away_score":21 if completed else None}


def entry(dataset,ref,rows,hours_ago=0):
    return (dataset,ref,rows,NOW-timedelta(hours=hours_ago))


def test_one_snapshot_feed_shows_multiple_leagues_and_next_four_weeks():
    fixtures=[
      entry("games","101:2026",[fixture("urba-past", NOW-timedelta(days=2),completed=True,status="FT")]),
      entry("espn_games","premiership:2026",[fixture("premiership-next",NOW+timedelta(days=8))]),
      entry("thesportsdb_games","top-14:2026",[fixture("top14-next",NOW+timedelta(days=29))]),
      entry("rugbyapi_tables","premiership:2026",[{"team":"North","rank":1,"points":28,"played":7}]),
    ]
    summary=rugby_dashboard(now=NOW,load=fixtures,catalog=CAT)
    assert summary["coverage"]["with_upcoming"]==2
    assert summary["upcoming"][0]["league"]=="Premiership Rugby"
    assert summary["upcoming"][1]["league"]=="Top 14"
    assert summary["recent"][0]["home_score"]==31
    assert summary["tables"][0]["rows"][0]["points"]==28
    assert summary["tables"][0]["rows"][0]["rank"]==1


def test_stale_and_old_live_status_are_never_claimed_live():
    match=fixture("live1", NOW-timedelta(hours=1),status="in progress")
    old=rugby_dashboard(now=NOW,load=[entry("espn_games","premiership:2026",[match],hours_ago=5)],catalog=CAT)
    assert old["live"]==[]
    assert old["upcoming"]==[]
    recent=rugby_dashboard(now=NOW,load=[entry("espn_games","premiership:2026",[match],hours_ago=.03)],catalog=CAT)
    assert len(recent["live"])==1
    assert recent["live"][0]["home_score"] is None
    assert recent["live"][0]["status"]=="in progress"


def test_completed_priority_and_partial_tables_are_not_guessed():
    scheduled=fixture("idA",NOW+timedelta(hours=2))
    done=fixture("idB",NOW+timedelta(hours=2),completed=True,status="Final")
    loaded=[
      entry("rugbyapi_games","premiership:2026",[scheduled]),
      entry("espn_games","premiership:2026",[done]),
      entry("espn_standings","premiership:2026",[{"team":"A","rank":1,"won":4}]),
    ]
    result=rugby_dashboard(now=NOW,load=loaded,catalog=CAT)
    assert result["upcoming"]==[]
    assert result["recent"][0]["completed"]
    assert result["tables"]==[]


def test_not_fabricating_fixtures_tables_without_sources():
    blank=rugby_dashboard(now=NOW,load=[],catalog=CAT)
    assert blank["available"] is False
    assert not blank["live"] and not blank["upcoming"] and not blank["tables"]
