from fastapi.testclient import TestClient
import pytest
from app.competition_rules import (SPORTS,rule_for,describe,match_resolution,
    football_points,simulate_3210,sport_resolution,rank_preview)
from app.main import app

def g(status="FT",g=(1,1),pen=None,full=None):
 score={}
 if pen is not None:score["penalty"]={"home":pen[0],"away":pen[1]}
 if full is not None:score["fulltime"]={"home":full[0],"away":full[1]}
 return dict(status=status,home_id=1,away_id=2,home_goals=g[0],away_goals=g[1],score=score)

def test_all_sports_have_rule_profile_without_invented_official_points():
 for sport in SPORTS:
  p=rule_for(sport)
  assert p.standings_policy=="provider_official_or_labeled_partial"
  if sport!="football":assert p.points_example is None
 assert describe(rule_for("fútbol"))["sport"]=="football"
 with pytest.raises(ValueError):rule_for("tennis",model="unified_3210")
 with pytest.raises(ValueError):rule_for("football",format="knockout",model="unified_3210")
 with TestClient(app) as c:
  assert c.get("/api/competition-rules/football?format=league").status_code==200
  assert c.get("/api/competition-rules/tennis?model=unified_3210").status_code==422

def test_decision_does_not_convert_penalty_shots_to_goals_or_league_points():
 drawn=match_resolution(g())
 assert drawn["points_awarded"]=={"home":1,"away":1} and drawn["winner_id"] is None
 pen=match_resolution(g("PEN",(2,2),(4,5),(1,1)),rule_for("football","knockout"))
 assert pen["winner_id"]==2 and pen["decision_method"]=="shootout"
 assert pen["final_game_score"]=={"home":2,"away":2}
 assert pen["shootout_score"]=={"home":4,"away":5}
 assert pen["standings_effect"]=="none" and pen["points_awarded"] is None
 assert match_resolution(g("PEN",(2,1)),rule_for("football","knockout"))["winner_id"] is None
 assert match_resolution(g("P",(2,2),(1,0)))["winner_id"] is None

def test_opt_in_model_is_hypothetical_and_always_distributes_three():
 r=rule_for("football",model="unified_3210")
 for scenario in ("home_regulation","away_regulation","home_late","away_late"):
  assert sum(simulate_3210(scenario))==3
 late=match_resolution(g("PEN",(2,2),(3,4)),r)
 assert late["points_awarded"]=={"home":1,"away":2}
 assert late["points_are_official"] is False
 assert match_resolution(g("FT",(1,1)),r)["points_awarded"] is None
 assert football_points(3,2)==(3,0)
 with pytest.raises(ValueError):football_points(-1,0)

def test_scores_for_other_sports_require_confirmed_result():
 assert sport_resolution({"completed":True,"home_score":109,"away_score":101},"nba")["winner"]=="home"
 assert sport_resolution({"completed":True,"home_score":0,"away_score":0},"nba")["winner"]=="unconfirmed"
 assert sport_resolution({"completed":True,"home_score":3,"away_score":3},"rugby")["winner"]=="draw"
 assert sport_resolution({"completed":False,"home_score":3,"away_score":1},"mlb")["winner"] is None

def test_head_to_head_only_if_all_meetings_are_comparable():
 rows=[{"team_id":1,"points":8,"difference":4,"goals_for":8},
       {"team_id":2,"points":8,"difference":2,"goals_for":4}]
 m=[{"home_id":2,"away_id":1,"home_goals":2,"away_goals":1,"status":"FT"}]
 assert [x["team_id"] for x in rank_preview(rows,meetings=m)]==[2,1]
 assert [x["team_id"] for x in rank_preview(rows,format="groups",meetings=m)]==[1,2]
 assert [x["team_id"] for x in rank_preview(rows)]==[1,2]
