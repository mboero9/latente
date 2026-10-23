"""Reglas de competición sin alterar datos oficiales de proveedores.

Separación: marcador de juego, definición del empate y puntos de liga.
El modelo 3/2/1/0 es optativo y SIMULADO, nunca se aplica a tablas reales.
"""
from collections import Counter
from collections.abc import Mapping
from dataclasses import dataclass, asdict

SPORTS = {
 "football":("Fútbol",True,"goles","prórroga de hasta 2×15 y/o penales según copa"),
 "nba":("NBA",False,"puntos","suplementarios de 5 minutos"),
 "wnba":("WNBA",False,"puntos","suplementarios de 5 minutos"),
 "basketball":("Básquet",False,"puntos","suplementarios de 5 minutos"),
 "nhl":("Hockey hielo",False,"goles","suplementario y/o shootout en liga; gol de oro en playoffs"),
 "hockey":("Hockey hielo",False,"goles","suplementario y/o shootout en liga; gol de oro en playoffs"),
 "field_hockey":("Hockey césped",True,"goles","shootouts según copa"),
 "mlb":("MLB",False,"carreras","entradas adicionales"),
 "baseball":("Béisbol",False,"carreras","entradas adicionales"),
 "nfl":("NFL",True,"puntos","suplementario según fase"),
 "tennis":("Tenis",False,"sets","tie-break según edición"),
 "volleyball":("Vóley",False,"sets","sets y tie-break"),
 "rugby":("Rugby",True,"puntos","prórroga/desempate según torneo"),
 "handball":("Handball",True,"goles","prórroga y lanzamientos según torneo"),
 "cricket":("Críquet",True,"carreras","super over u otra regla"),
 "golf":("Golf",True,"golpes","playoff según torneo"),
 "f1":("Fórmula 1",False,"puntos","criterios de desempate del campeonato"),
}
ALIASES={"soccer":"football","fútbol":"football","futbol":"football","ice_hockey":"nhl"}
SIMULATED={"football","nhl","hockey","field_hockey","handball"}
FORMAT={"league","groups","knockout"}

@dataclass(frozen=True)
class CompetitionRule:
 sport:str
 format:str
 model:str
 season:int|None
 league_id:int|None
 sport_name:str
 unit:str
 draws_possible:bool
 tiebreak_method:str
 points_policy:str
 points_example:dict|None
 standings_policy:str
 tiebreakers:tuple[str,...]
 note:str

def rule_for(sport, format="league", model="official", season=None, league_id=None):
 sport=ALIASES.get(str(sport).lower(),str(sport).lower())
 if sport not in SPORTS: raise ValueError("Deporte desconocido")
 if format not in FORMAT: raise ValueError("Formato desconocido")
 if model not in {"official","unified_3210"}: raise ValueError("Modelo desconocido")
 if model=="unified_3210" and (sport not in SIMULATED or format=="knockout"):
  raise ValueError("3/2/1/0 solo se simula en liga/grupos compatibles")
 label,draws,unit,tiebreak=SPORTS[sport]
 football_league=sport=="football" and format!="knockout"
 policy=("simulation_3210" if model=="unified_3210" else
   "football_310_reference" if football_league else "provider_regulation")
 points=({"win_regular":3,"loss_regular":0,"win_late":2,"loss_late":1}
   if model=="unified_3210" else
   {"win":3,"draw":1,"loss":0} if football_league else None)
 return CompetitionRule(
  sport,format,model,season,league_id,label,unit,
  draws if format!="knockout" else False,tiebreak,policy,points,
  "simulation_only" if model=="unified_3210" else "provider_official_or_labeled_partial",
  ("points","head_to_head_if_balanced","goal_difference","goals_for","regular_wins")
  if sport=="football" and format=="league" else
  ("points","goal_difference","goals_for") if sport=="football" else
  ("competition_regulation",),
  "Solo la tabla del proveedor/reglamento de la edición es oficial. "
  "La simulación nunca modifica puntos, promedios, descensos ni cupos." )

def describe(rule):
 data=asdict(rule);data["tiebreakers"]=list(rule.tiebreakers);return data

def get(obj,name,default=None):
 return obj.get(name,default) if isinstance(obj,Mapping) else getattr(obj,name,default)

def pair(v):
 if not isinstance(v,Mapping): return None
 a,b=v.get("home"),v.get("away")
 return {"home":a,"away":b} if type(a) is int and type(b) is int and min(a,b)>=0 else None

def winner(h,a,home_id,away_id):
 if type(h) is not int or type(a) is not int or h==a:return None
 if type(home_id) is not int or type(away_id) is not int or home_id==away_id:return None
 return home_id if h>a else away_id

def football_points(h,a):
 if type(h) is not int or type(a) is not int or min(h,a)<0:raise ValueError("Goles inválidos")
 return (1,1) if h==a else (3,0) if h>a else (0,3)

def match_resolution(match,rule=None,league_kind="League"):
 """No sumar goles de la tanda al resultado del campo; no inventar ganadores."""
 rule=rule or rule_for("football")
 if rule.sport!="football":raise ValueError("Se requiere perfil de fútbol")
 status=str(get(match,"status","")).upper()
 home_id,away_id=get(match,"home_id"),get(match,"away_id")
 if home_id is None:home_id=get(get(match,"home",{}),"id")
 if away_id is None:away_id=get(get(match,"away",{}),"id")
 raw=get(match,"score") or {}
 raw=raw if isinstance(raw,Mapping) else {}
 goals=pair({"home":get(match,"home_goals"),"away":get(match,"away_goals")})
 regular=pair(raw.get("fulltime")) or (goals if status=="FT" else None)
 extra=pair(raw.get("extratime"))
 shootout=pair(raw.get("penalty")) if status in {"P","PEN"} else None
 complete=status in {"FT","AET","PEN"}
 champ=None;method="pending"
 if complete and status=="PEN":
  champ=winner(shootout["home"],shootout["away"],home_id,away_id) if shootout else None
  method="shootout" if champ else "unconfirmed"
 elif complete and goals:
  champ=winner(goals["home"],goals["away"],home_id,away_id)
  method=("extra_time" if status=="AET" else "regulation") if champ else (
   "draw" if status=="FT" and goals["home"]==goals["away"] else "unconfirmed")
 elif complete:method="unconfirmed"
 is_knockout=rule.format=="knockout" or (league_kind.lower()!="league" and rule.format!="groups")
 points=None
 if complete and not is_knockout and goals and home_id!=away_id:
  if rule.model=="official" and rule.points_policy=="football_310_reference" and status=="FT":
   h,a=football_points(goals["home"],goals["away"]);points={"home":h,"away":a}
  elif rule.model=="unified_3210" and champ:
   win=3 if method=="regulation" else 2
   points={"home":win if champ==home_id else 3-win,
           "away":win if champ==away_id else 3-win}
 return {"status":status,"completed":complete,"regulation_score":regular,
  "final_game_score":goals,"extra_time_score":extra,"shootout_score":shootout,
  "winner_id":champ,"decision_method":method,
  "advancement_confirmed":bool(is_knockout and champ),
  "points_awarded":points,"model":rule.model,"points_are_official":False,
  "standings_effect":"none" if is_knockout else
    "simulation_only" if rule.model=="unified_3210" else
    "reference_only" if points is not None else "unconfirmed",
  "note":"Resultado y definición separados. Solo posiciones del proveedor son oficiales."}

def simulate_3210(outcome):
 return {"home_regulation":(3,0),"away_regulation":(0,3),
         "home_late":(2,1),"away_late":(1,2)}.get(outcome)

def sport_resolution(game,sport):
 sport=ALIASES.get(sport,sport)
 if sport not in SPORTS:raise ValueError("Deporte desconocido")
 finished=game.get("completed") is True or str(game.get("state","")).lower()=="post"
 h,a=game.get("home_score"),game.get("away_score")
 valid=type(h) is int and type(a) is int and min(h,a)>=0
 result=None
 if finished and valid:
  result="home" if h>a else "away" if a>h else ("draw" if SPORTS[sport][1] else "unconfirmed")
 return {"completed":finished,"winner":result,"unit":SPORTS[sport][2],
         "points_awarded":None,"points_source":"provider_only","model":"official"}

def rank_preview(rows,format="league",meetings=None):
 """Preview sin tocar rank oficial; H2H solo entre pares con agenda equilibrada."""
 if format not in {"league","groups"}:raise ValueError("Formato inválido")
 if not all(type(x.get("points")) is int and type(x.get("team_id")) is int for x in rows):
  raise ValueError("Filas inválidas")
 meetings=meetings or []
 ranked=sorted(rows,key=lambda x:(-x["points"],-x.get("difference",0),-x.get("goals_for",0),x["team_id"]))
 if format=="groups":return ranked
 groups={}
 for x in ranked:groups.setdefault(x["points"],[]).append(x)
 result=[]
 for pts in sorted(groups,reverse=True):
  tied=groups[pts]
  if len(tied)==1:result.extend(tied);continue
  ids={x["team_id"] for x in tied}
  played=[m for m in meetings if m.get("home_id") in ids and m.get("away_id") in ids
          and m.get("status")=="FT" and
          type(m.get("home_goals")) is int and type(m.get("away_goals")) is int]
  coverage=Counter(tuple(sorted((m["home_id"],m["away_id"]))) for m in played)
  pairs={tuple(sorted((a,b))) for a in ids for b in ids if a!=b}
  ok=bool(pairs) and pairs==set(coverage) and len(set(coverage.values()))==1
  mini={team:{"pts":0,"diff":0} for team in ids}
  if ok:
   for m in played:
    h,a=m["home_goals"],m["away_goals"]
    if min(h,a)<0:ok=False;break
    hp,ap=football_points(h,a)
    mini[m["home_id"]]["pts"]+=hp;mini[m["away_id"]]["pts"]+=ap
    mini[m["home_id"]]["diff"]+=h-a;mini[m["away_id"]]["diff"]+=a-h
  tied.sort(key=lambda x:(-(mini[x["team_id"]]["pts"] if ok else 0),
                          -(mini[x["team_id"]]["diff"] if ok else 0),
                          -x.get("difference",0),-x.get("goals_for",0),x["team_id"]))
  result.extend(tied)
 return result
