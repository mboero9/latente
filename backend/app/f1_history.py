"""Season-scoped visual profiles from OpenF1 and historical champions.

No calls from browsers to third-party APIs; cached requests are made by the
backend. OpenF1 media are optional and must not be displayed if unverified.
"""
import re
import unicodedata
from datetime import datetime, timezone
import httpx

from .public_sports import F1, _cached, _get

OPENF1_DRIVERS = "https://api.openf1.org/v1/drivers"


def norm(value):
    plain = "".join(c for c in unicodedata.normalize("NFKD", str(value or "").casefold())
                    if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", " ", plain).strip()


def permitted_photo(url):
    if not isinstance(url, str):
        return None
    from urllib.parse import urlparse
    parsed = urlparse(url)
    return url if parsed.scheme == "https" and parsed.hostname in (
        "media.formula1.com", "www.formula1.com"
    ) else None


def enrich_driver_rows(rows, openf1):
    """Match unique last names from this season, never a partial substring."""
    by_surname = {}
    for raw in openf1 or []:
        if not isinstance(raw, dict):
            continue
        surname = norm(raw.get("last_name"))
        if not surname:
            continue
        by_surname.setdefault(surname, []).append(raw)
    out = []
    for row in rows:
        value = dict(row)
        surname = norm(value.get("family_name") or value.get("name", "").split(" ")[-1])
        matches = by_surname.get(surname) or []
        # A repeated surname is ambiguous: do not attach a wrong picture.
        if len(matches) == 1:
            record = matches[0]
            picture = permitted_photo(record.get("headshot_url"))
            if picture:
                from .f1_driver_media_2026 import OFFICIAL_2026_PORTRAIT_OVERRIDES
                value["photo"] = OFFICIAL_2026_PORTRAIT_OVERRIDES.get(surname, picture)
            colour = record.get("team_colour")
            if isinstance(colour, str) and re.fullmatch(r"[a-fA-F0-9]{6}", colour):
                value["team_colour"] = "#" + colour
            # Preserve Jolpica team names and nationalities as source of truth.
        out.append(value)
    return out


def current_driver_media(year):
    """OpenF1 /drivers?session_key=latest is only relevant for current season."""
    if year != datetime.now(timezone.utc).year:
        return []
    def produce():
        with httpx.Client(timeout=9, follow_redirects=False, trust_env=False,
                          headers={"User-Agent":"Latente/1.0 (https://latente.ar)"}) as client:
            resp = client.get(OPENF1_DRIVERS, params={"session_key":"latest"})
            resp.raise_for_status()
            items = resp.json()
            if not isinstance(items, list):
                raise ValueError("Invalid OpenF1 driver list")
            return {"available":True,"rows":items[:40]}
    result=_cached(("openf1_driver_media",year),86400,produce)
    live=result.get("rows") or []
    # Official API sometimes times out on a Railway cold start. The verified
    # 2026 OpenF1 driver profile snapshot prevents an empty photo gallery.
    if year==2026:
        from .f1_driver_media_2026 import saved_2026_media
        saved=saved_2026_media()
        by_surname={norm(x.get("last_name")):x for x in saved}
        for row in live:
            key=norm(row.get("last_name"))
            if key in by_surname and permitted_photo(row.get("headshot_url")):
                from .f1_driver_media_2026 import OFFICIAL_2026_PORTRAIT_OVERRIDES
                if key not in OFFICIAL_2026_PORTRAIT_OVERRIDES:
                    by_surname[key]=row
        return list(by_surname.values())
    return live

def f1_driver_gallery(year=None):
    """Independent source-backed photos; no Jolpica dependency per page."""
    current = datetime.now(timezone.utc).year
    year = year or current
    if year == current:
        rows = current_driver_media(year)
    elif year == 2026 and year < current:
        # Never mix an archived season with OpenF1's latest session.
        from .f1_driver_media_2026 import saved_2026_media
        rows = saved_2026_media()
    else:
        return {"available":False,"season":year,"drivers":[],
                "message":"No hay fotografías verificadas para esta temporada."}
    return {"available":bool(rows),"season":year,
            "drivers":[{
                "name":x.get("full_name") or
                       (str(x.get("first_name") or "")+" "+str(x.get("last_name") or "")).strip(),
                "team":x.get("team_name") or "",
                "number":x.get("driver_number"),
                "photo":permitted_photo(x.get("headshot_url")),
                "colour":"#"+x["team_colour"] if isinstance(x.get("team_colour"),str)
                    and re.fullmatch(r"[a-fA-F0-9]{6}",x["team_colour"]) else None
            } for x in rows if permitted_photo(x.get("headshot_url"))],
            "source":"OpenF1 / F1 media · URLs verificadas"}



def _champion_rows(kind, end_year):
    # World titles are the *season-final* position 1, not live leaderboards.
    path = "driverstandings" if kind == "drivers" else "constructorstandings"
    raw = _get(F1 + "/" + path + "/1.json", {"limit":100})
    standings = (raw.get("MRData") or {}).get("StandingsTable") or {}
    records = []
    key = "DriverStandings" if kind == "drivers" else "ConstructorStandings"
    for item in standings.get("StandingsLists") or []:
        year = int(item.get("season") or 0)
        if year < (1950 if kind == "drivers" else 1958) or year > end_year:
            continue
        leaders = item.get(key) or []
        if not leaders:
            continue
        leader = leaders[0]
        info = leader.get("Driver" if kind == "drivers" else "Constructor") or {}
        name = (info.get("givenName","") + " " + info.get("familyName","")).strip() if kind == "drivers" else info.get("name","")
        if not name or str(leader.get("position","1")) != "1":
            continue
        records.append({"year":year,"name":name,"nationality":info.get("nationality"),
                        "wins":int(leader.get("wins") or 0),
                        "points":float(leader.get("points") or 0),
                        "team":", ".join(c.get("name","") for c in leader.get("Constructors",[]) if c.get("name")) if kind == "drivers" else None})
    return sorted(records,key=lambda item:item["year"],reverse=True)


def f1_champions():
    current = datetime.now(timezone.utc).year
    from .f1_archive import LAST_VERIFIED_SEASON
    # Never promote a provisional leader; current-year titles only when explicitly verified.
    end_year = min(current, LAST_VERIFIED_SEASON)
    def produce():
        from .f1_archive import archive_champions, CONSTRUCTOR_NATIONALITIES
        # The stable title archive prevents blank pages during Jolpica
        # timeouts and fills gaps in incomplete paginated API responses.
        verified=archive_champions(end_year)
        provider_counts={"drivers":0,"constructors":0}
        for kind in ("drivers","constructors"):
            try:
                official=_champion_rows(kind,end_year)
            except (httpx.HTTPError,ValueError,KeyError,TypeError,IndexError):
                official=[]
            # The external API supplies finer stats when present; never
            # overwrite a known champion with an unfinished live leader.
            index={row["year"]:row for row in official}
            provider_counts[kind]=len(index)
            verified[kind]=[index.get(row["year"],row) if norm(index.get(row["year"],{}).get("name")) == norm(row["name"]) else row
                            for row in verified[kind]]
            if kind=="constructors":
                for row in verified[kind]:
                    if not row.get("nationality"):
                        row["nationality"]=CONSTRUCTOR_NATIONALITIES.get(row["name"])
        return {"available":bool(verified["drivers"]),
                "through":verified["through"],
                "drivers":verified["drivers"],
                "constructors":verified["constructors"],
                "provider":("Jolpica/Ergast + archivo histórico contrastado"
                            if any(provider_counts.values())
                            else "Archivo histórico contrastado · F1 Index / F1DB"),
                "cached_archive":not any(provider_counts.values()),
                "source":"https://www.f1index.com/history"}
    return _cached(("f1_historical_champions_archive_v4",end_year),7*86400,produce)
