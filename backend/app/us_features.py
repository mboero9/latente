"""Source-backed, cached NBA/NFL photos and upcoming games from ESPN.

Never construct player photographs from athlete names. ESPN roster payloads
provide player IDs, named headshots and the team affiliation. All URLs are
checked against ESPN image hosts, with no external request on image clicks.
"""
from datetime import datetime,timedelta,timezone
from urllib.parse import urlparse
import httpx

from .public_sports import _cached, _get
from .espn_scores import ESPN_SITE,normalize_games

TEAM_IDS={"nba":(25,18,2,13),"nfl":(26,21,12,17)}
# Verified ESPN team identifiers; this roster feed may omit a "team" object.
TEAM_NAMES={
    "nba":{25:"Oklahoma City Thunder",18:"New York Knicks",
           2:"Boston Celtics",13:"Los Angeles Lakers"},
    "nfl":{26:"Seattle Seahawks",21:"Philadelphia Eagles",
           12:"Kansas City Chiefs",17:"New England Patriots"},
}
LEAGUE_PATH={"nba":"basketball/nba","nfl":"football/nfl",
             "mlb":"baseball/mlb","nhl":"hockey/nhl","wnba":"basketball/wnba"}
PHOTO_HOSTS={"a.espncdn.com","a1.espncdn.com","a2.espncdn.com","cdn.espn.com"}

def verified_espn_image(url):
    if not isinstance(url,str):
        return None
    parsed=urlparse(url)
    return url if parsed.scheme=="https" and parsed.hostname in PHOTO_HOSTS else None

def parse_roster(data,team_name=""):
    """NBA rosters are flat; NFL rosters group athletes by position."""
    raw=data.get("athletes") or []
    items=[]
    for athlete in raw:
        if not isinstance(athlete,dict):
            continue
        if isinstance(athlete.get("items"),list):
            items.extend(x for x in athlete["items"] if isinstance(x,dict))
        else:
            items.append(athlete)
    result=[]
    for row in items:
        name=row.get("displayName") or row.get("fullName")
        photo=verified_espn_image((row.get("headshot") or {}).get("href"))
        if not name or not photo:
            continue
        result.append({"id":str(row.get("id") or ""),"name":name,
                       "team":team_name,"photo":photo,
                       "position":(row.get("position") or {}).get("abbreviation") or "",
                       "jersey":row.get("jersey") or ""})
    return result

def player_gallery(sport):
    if sport not in LEAGUE_PATH:
        raise ValueError("Unsupported media sport")
    def produce():
        athletes=[]
        failures=0
        seen=set()
        # NBA/NFL retain their explicit four-team selection. Additional US
        # leagues discover real ESPN team IDs rather than guessing IDs.
        selected=TEAM_IDS.get(sport)
        names=TEAM_NAMES.get(sport,{})
        if selected is None:
            try:
                catalog=_get(f"{ESPN_SITE}/{LEAGUE_PATH[sport]}/teams")
                groups=(catalog.get("sports") or [])
                teams=(groups[0].get("leagues") or [{}])[0].get("teams") or [] if groups else []
                selected=tuple(int(entry["team"]["id"]) for entry in teams
                               if isinstance(entry,dict) and isinstance(entry.get("team"),dict)
                               and str(entry["team"].get("id","")).isdigit())[:4]
                names={int(entry["team"]["id"]):entry["team"].get("displayName") or ""
                       for entry in teams if isinstance(entry,dict) and
                       isinstance(entry.get("team"),dict) and
                       str(entry["team"].get("id","")).isdigit()}
            except (httpx.HTTPError,ValueError,KeyError,TypeError,IndexError):
                selected=()
                failures+=1
        for id in selected:
            try:
                data=_get(f"{ESPN_SITE}/{LEAGUE_PATH[sport]}/teams/{id}/roster")
                team=((data.get("team") or {}).get("displayName") or
                      (data.get("team") or {}).get("name") or
                      names.get(id,""))
                # Keep a balanced gallery from the four explicitly verified
                # team rosters rather than the first 32 alphabetical athletes
                # from only one or two teams.
                for person in parse_roster(data,team)[:7]:
                    if person["id"] in seen:
                        continue
                    seen.add(person["id"])
                    athletes.append(person)
            except (httpx.HTTPError,ValueError,KeyError,TypeError):
                failures+=1
        # Show a curated selection of actual photographed athletes, not stock.
        return {"available":bool(athletes),"sport":sport,
                "athletes":athletes[:32],
                "source":"ESPN team rosters · imágenes publicadas por el proveedor",
                "partial":failures>0,
                "message":None if athletes else "ESPN no entregó retratos utilizables."}
    return _cached(("us_gallery_v1",sport),21600,produce)

def upcoming_games(sport):
    if sport not in LEAGUE_PATH:
        raise ValueError("Unsupported upcoming sport")
    def produce():
        today=datetime.now(timezone.utc).date()
        # Request date-scoped future games. Providers sometimes only return
        # two weeks; a second query expands coverage without unlimited calls.
        games={}
        failed=0
        for start,end in ((today,today+timedelta(days=13)),
                          (today+timedelta(days=14),today+timedelta(days=27))):
            try:
                raw=_get(f"{ESPN_SITE}/{LEAGUE_PATH[sport]}/scoreboard",{
                    "dates":start.strftime("%Y%m%d")+"-"+end.strftime("%Y%m%d"),
                    "limit":250,
                })
            except (httpx.HTTPError,ValueError,KeyError,TypeError):
                failed+=1
                continue
            for row in normalize_games(raw,sport.upper()):
                if row.get("completed") or row.get("state")=="post":
                    continue
                try:
                    at=datetime.fromisoformat(row["date"].replace("Z","+00:00"))
                except (AttributeError,TypeError,ValueError):
                    continue
                if at.tzinfo is None:
                    at=at.replace(tzinfo=timezone.utc)
                if at<datetime.now(timezone.utc):
                    continue
                if row["id"]:
                    games[row["id"]]=row
        results=sorted(games.values(),key=lambda x:x["date"])
        return {"available":bool(results),"sport":sport,"games":results[:30],
                "provider":"ESPN","partial":failed>0,
                "updated_at":datetime.now(timezone.utc).isoformat(),
                "message":None if results else "No hay próximas fechas confirmadas en los próximos 28 días."}
    return _cached(("us_upcoming_v1",sport),600,produce)
