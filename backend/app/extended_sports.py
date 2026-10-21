"""Read-only next fixtures and verified club crests from PostgreSQL snapshots.

Handball/volleyball: API-Sports ingester already saves dates. Request handler
does NOT use API keys or call providers. Cricket: CricketData's currentMatches
is primarily recent/live; do not pretend it covers future fixtures.
"""
from datetime import datetime,timedelta,timezone
from urllib.parse import urlparse
from sqlalchemy import select
from .db import session_scope
from .models import SportSnapshot

SPORTS={"handball","volleyball","cricket"}
ALLOWED={"media.api-sports.io","upload.wikimedia.org","a.espncdn.com",
         "a1.espncdn.com","a2.espncdn.com","cdn.espn.com"}
def photo(url):
    if not isinstance(url,str):return None
    p=urlparse(url)
    return url if p.scheme=="https" and p.hostname in ALLOWED else None

def upcoming_and_team_media(sport,now=None):
    if sport not in SPORTS:raise ValueError("Unsupported")
    now=now or datetime.now(timezone.utc)
    max_date=now+timedelta(days=28)
    first_date=now-timedelta(days=14)
    games={}
    recent={}
    live={}
    teams={}
    if sport in ("handball","volleyball"):
        with session_scope() as db:
            # Read JSON values, not ORM instances that expire when the
            # transaction commits and the session closes below.
            snapshots=list(db.scalars(select(SportSnapshot.data).where(
                SportSnapshot.sport==sport,
                SportSnapshot.dataset=="games",
                SportSnapshot.ref>=first_date.date().isoformat(),
                SportSnapshot.ref<=max_date.date().isoformat(),
            ).order_by(SportSnapshot.ref).limit(45)))
        for snapshot in snapshots:
            for row in snapshot or []:
                if not isinstance(row,dict):continue
                for side in ("home","away"):
                    name=row.get(side)
                    logo=photo(row.get(side+"_logo"))
                    if name and logo:
                        teams[name]={"name":name,"logo":logo}
                try:
                    dt=datetime.fromisoformat(str(row.get("date") or "").replace("Z","+00:00"))
                except (ValueError,TypeError):continue
                if dt.tzinfo is None:dt=dt.replace(tzinfo=timezone.utc)
                if not first_date<=dt<=max_date:continue
                key=str(row.get("id") or f"{row.get('home')}-{row.get('away')}-{dt.isoformat()}")
                status=str(row.get("status") or "")
                full_time=bool(
                    row.get("home_score") is not None and
                    row.get("away_score") is not None and
                    any(token in status.lower() for token in
                        ("ft","finished","ended","final","completed")))
                event={"id":key,"date":dt.isoformat(),
                    "home":row.get("home"),"away":row.get("away"),
                    "home_logo":photo(row.get("home_logo")),
                    "away_logo":photo(row.get("away_logo")),
                    "home_score":row.get("home_score"),
                    "away_score":row.get("away_score"),
                    "league":row.get("league") or "Competición",
                    "status":status or "Programado"}
                is_live=any(token in status.lower()
                    for token in ("live","in progress","playing","1h","2h","halftime"))
                if is_live:
                    live[key]=event
                elif dt>=now and not full_time:
                    games[key]=event
                elif dt<now and full_time:
                    recent[key]=event
    if sport=="cricket":
        # CricketData /currentMatches is an existing, cached live/recent
        # source. It is not a verified future fixtures service.
        from .public_sports import cricket
        try:
            feed=cricket("ipl")
            for item in feed.get("matches") or []:
                pair=item.get("teams") or []
                if len(pair)<2:continue
                stamp=str(item.get("date") or "")
                try:
                    dt=datetime.fromisoformat(stamp.replace("Z","+00:00"))
                except (ValueError,TypeError):continue
                if dt.tzinfo is None:dt=dt.replace(tzinfo=timezone.utc)
                key=str(item.get("id") or item.get("name") or stamp)
                status=str(item.get("status") or "Estado no informado")
                row={"id":key,"date":dt.isoformat(),"home":pair[0],"away":pair[1],
                    "home_logo":None,"away_logo":None,"home_score":None,"away_score":None,
                    "league":item.get("match_type") or "Cricket","status":status}
                done=any(w in status.casefold() for w in ("won","result","finished","completed"))
                if done:
                    recent[key]=row
                elif dt.date()==now.date():
                    live[key]=row
        except (ValueError,TypeError,KeyError):
            pass
    return {"sport":sport,"games":sorted(games.values(),key=lambda g:g["date"])[:35],
            "teams":list(teams.values())[:40],
            "recent":sorted(recent.values(),key=lambda g:g["date"],reverse=True)[:20],
            "live":sorted(live.values(),key=lambda g:g["date"])[:20],
            "available":bool(games or recent or live),
            "source":"API-Sports · snapshots importados en PostgreSQL"
                     if sport!="cricket" else "CricketData · sin calendario futuro verificado",
            "message":("Cricket: no hay calendario futuro verificado en el proveedor conectado."
                       if sport=="cricket" else
                       "No hay próximos partidos importados para los siguientes 28 días."
                       if not games else None)}
