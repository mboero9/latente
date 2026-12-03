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
    """Upcoming and recent ESPN games with independently validated dates.

    Cache both periods together. Two consecutive 14-day future windows are
    attempted, and a small number of single-date retries is used when the
    undocumented provider returns an empty range. No fabricated fixtures.
    """
    if sport not in LEAGUE_PATH:
        raise ValueError("Unsupported upcoming sport")
    from .sports_read_model import snapshot_scoreboard
    primary = snapshot_scoreboard(sport, before=14, after=28)
    if primary and not primary.get("stale"):
        now = datetime.now(timezone.utc)
        rows = primary["games"]
        primary = {**primary,
            "games": [g for g in rows if not g["completed"] and g["state"] == "pre"
                      and datetime.fromisoformat(g["date"].replace("Z", "+00:00")) >= now],
            "recent": sorted([g for g in rows if g["completed"]],
                             key=lambda g: g["date"], reverse=True)[:16]}
        if primary["games"] or primary["recent"]:
            return primary
    def produce():
        now=datetime.now(timezone.utc)
        today=now.date()
        all_games={}
        failures=0
        queries=[
            (today-timedelta(days=14),today),
            (today,today+timedelta(days=13)),
            (today+timedelta(days=14),today+timedelta(days=27)),
        ]
        endpoint=f"{ESPN_SITE}/{LEAGUE_PATH[sport]}/scoreboard"
        def take(raw):
            for row in normalize_games(raw,sport.upper()):
                if not row.get("id") or not row.get("date"):
                    continue
                try:
                    at=datetime.fromisoformat(str(row["date"]).replace("Z","+00:00"))
                except (TypeError,AttributeError,ValueError):
                    continue
                if at.tzinfo is None:
                    at=at.replace(tzinfo=timezone.utc)
                if now-timedelta(days=14)<=at<=now+timedelta(days=28):
                    all_games[row["id"]]=(at,row)
        for first,last in queries:
            try:
                raw=_get(endpoint,{
                    "dates":first.strftime("%Y%m%d")+"-"+last.strftime("%Y%m%d"),
                    "limit":250,
                })
                take(raw)
            except (httpx.HTTPError,ValueError,KeyError,TypeError):
                failures+=1
        # ESPN sometimes returns no fixtures for range-shaped requests.
        # Retry bounded SINGLE-DAY scoreboards on those days before reporting
        # genuinely missing provider coverage; one cold-cache fetch per visitor
        # cohort, never a provider request per displayed card.
        future_count=sum(
            at>=now and not (row.get("completed") or row.get("state")=="post")
            for at,row in all_games.values())
        if future_count==0:
            for offset in (0,1,3,7,14,21):
                try:
                    raw=_get(endpoint,{"dates":(today+timedelta(days=offset)).strftime("%Y%m%d"),
                                       "limit":250})
                    take(raw)
                except (httpx.HTTPError,ValueError,KeyError,TypeError):
                    failures+=1
        future=sorted((row for at,row in all_games.values()
                       if at>=now and not row.get("completed") and
                       row.get("state") not in ("post","in")),
                      key=lambda x:x["date"])[:30]
        recent=sorted((row for at,row in all_games.values()
                       if at<now and (row.get("completed") or row.get("state")=="post")),
                      key=lambda x:x["date"],reverse=True)[:16]
        return {"available":bool(future or recent),"sport":sport,
                "games":future,"recent":recent,
                "provider":"ESPN","partial":failures>0,
                "updated_at":datetime.now(timezone.utc).isoformat(),
                "message":("ESPN no informa próximos encuentros para las fechas consultadas."
                           if not future else None),
                "recent_message":("ESPN no informa resultados recientes."
                                  if not recent else None)}
    return _cached(("us_upcoming_v3",sport),600,produce)
