"""Bounded, server-cached ESPN scoreboards for Latente.
Only whitelisted leagues and provider hosts are called. ESPN's public feeds
are undocumented; missing coverage is reported, never fabricated.
"""
from datetime import date, datetime, timedelta, timezone
import httpx
import logging

log = logging.getLogger(__name__)

from .public_sports import _cached, _get, _nba_rows

ESPN_SITE = "https://site.api.espn.com/apis/site/v2/sports"
ESPN_TABLES = "https://site.api.espn.com/apis/v2/sports"
US_SPORTS = {
    "nba": "basketball/nba", "wnba": "basketball/wnba",
    "mlb": "baseball/mlb", "nhl": "hockey/nhl", "nfl": "football/nfl",
    "tennis": "tennis/atp",
}
# IDs confirmed on ESPN's rugby calendar, not conjectural API-Sports IDs.
RUGBY_LEAGUES = {
    "urba": ("URBA Top 14 · Argentina", "289279"),
    "championship": ("Rugby Championship · Los Pumas", "244293"),
    "six-nations": ("Seis Naciones", "180659"),
    "super-rugby": ("Super Rugby Pacific", "242041"),
    "premiership": ("Premiership Rugby", "267979"),
    "top-14": ("Top 14 · Francia", "270559"),
    "urc": ("United Rugby Championship", "270557"),
    "champions": ("Champions Cup", "271937"),
    "test-matches": ("Partidos internacionales", "289234"),
    "world-cup": ("Mundial de Rugby", "164205"),
    # Competition IDs appear in ESPN game/result URLs; these IDs are not
    # provider IDs for API-Sports. Keep sources rigorously separated.
    "mlr": ("Major League Rugby", "289262"),
    "challenge-cup": ("European Rugby Challenge Cup", "272073"),
}

def _number(value):
    if value is None or isinstance(value, bool):
        return None
    try:
        return int(value) if str(value).strip() != "" else None
    except (ValueError, TypeError):
        return None


def _nba_score_details(competitor):
    periods = []
    for index, row in enumerate(competitor.get("linescores") or [], 1):
        period = _number(row.get("period")) or index
        points = _number(row.get("displayValue"))
        if points is None and isinstance(row.get("value"), (int, float)):
            value = row["value"]
            points = int(value) if 0 <= value <= 300 and int(value) == value else None
        if points is not None and 1 <= period <= 20:
            periods.append({"period": period, "points": points})
    scoring = next((row.get("leaders") or [] for row in competitor.get("leaders") or []
                    if row.get("name") == "points"), [])
    leader = scoring[0] if scoring else {}
    name = (leader.get("athlete") or {}).get("displayName")
    points = _number(leader.get("displayValue"))
    return {"periods": periods, "scorer": {"name": name, "points": points}
            if name and points is not None else None}


def normalize_games(data, league):
    matches = []
    events = data.get("events") or []
    if league == "TENNIS":
        # Tennis events are tournaments. The match IDs, dates and athletes
        # live under singles groupings, not the tournament's first contest.
        flattened = []
        for event in events:
            if not isinstance(event, dict): continue
            groups = event.get("groupings") or []
            if not groups:
                flattened.append(event)
                continue
            for group in groups:
                if (group.get("grouping") or {}).get("slug") != "mens-singles": continue
                for contest in group.get("competitions") or []:
                    flattened.append({"id": contest.get("id"), "date": contest.get("date"),
                                      "name": event.get("name"), "competitions": [contest]})
        events = flattened
    for event in events:
        if not isinstance(event, dict):
            continue
        contest = (event.get("competitions") or [{}])[0]
        competitors = contest.get("competitors") or []
        def side(which):
            return next((t for t in competitors if t.get("homeAway") == which), {})
        home, away = side("home"), side("away")
        # ATP uses athlete competitors; homeAway is not always populated.
        if league == "TENNIS" and (not home or not away) and len(competitors) >= 2:
            home, away = competitors[0], competitors[1]
        if not home or not away:
            continue
        raw_status = contest.get("status") or event.get("status") or {}
        status = raw_status.get("type") or {}
        def player_name(row):
            info = row.get("team") or row.get("athlete") or {}
            return info.get("displayName") or info.get("fullName") or "Participante"
        def player_logo(row):
            info = row.get("team") or row.get("athlete") or {}
            headshot = info.get("headshot") or {}
            if isinstance(headshot, dict) and headshot.get("href"):
                return headshot["href"]
            return info.get("logo") or next((x.get("href") for x in info.get("logos", []) if isinstance(x, dict) and x.get("href")), None)
        start = event.get("date") or contest.get("date")
        game = {
            "id": str(event.get("id") or ""), "league": league,
            "date": start, "home": player_name(home),
            "away": player_name(away),
            "home_logo": player_logo(home),
            "away_logo": player_logo(away),
            "home_score": _number(home.get("score")), "away_score": _number(away.get("score")),
            "status": status.get("description") or status.get("name") or "No informado",
            "status_detail": status.get("detail") or raw_status.get("detail"),
            "period": raw_status.get("period"), "clock": raw_status.get("displayClock"),
            "completed": bool(status.get("completed")), "state": status.get("state") or "",
        }
        if league == "NBA":
            game["nba"] = {"home": _nba_score_details(home), "away": _nba_score_details(away)}
        if league == "TENNIS":
            # Set winners are explicit provider facts; don't turn missing
            # tennis totals into zeroes or use games won as sets won.
            def sets_won(side):
                lines = side.get("linescores") or []
                return sum(r.get("winner") is True for r in lines) if lines and status.get("completed") else None
            game["home_score"], game["away_score"] = sets_won(home), sets_won(away)
            game["score_unit"] = "sets"
            game["tournament"] = event.get("name")
        matches.append(game)
    return sorted(matches, key=lambda item: (item["date"] or "", item["id"]))


def normalize_official_nba(data, requested):
    """NBA's official current-day scoreboard, with source-specific IDs."""
    rows = []
    for game in (data.get("scoreboard") or {}).get("games") or []:
        try:
            start = datetime.fromisoformat(game["gameTimeUTC"].replace("Z", "+00:00"))
            if abs((start.astimezone(timezone.utc).date() - requested).days) > 1:
                continue
            state = {1: "pre", 2: "in", 3: "post"}.get(game.get("gameStatus"))
            if state is None or not game.get("gameId"):
                continue
            h, a = game["homeTeam"], game["awayTeam"]
            if not all(t.get("teamCity") and t.get("teamName") and str(t.get("teamId", "")).isdigit() for t in (h, a)):
                continue
            import re
            clock = re.fullmatch(r"PT(\d+)M(\d+(?:\.\d+)?)S", game.get("gameClock") or "")
            display_clock = f"{int(clock[1])}:{int(float(clock[2])):02d}" if clock else None
            def name(t):
                return f'{t["teamCity"]} {t["teamName"]}'
            def logo(t):
                return f'https://cdn.nba.com/logos/nba/{t["teamId"]}/global/L/logo.svg'
            def team_details(team):
                current = _number(game.get("period")) or 0
                periods = {}
                for entry in team.get("periods") or []:
                    if not isinstance(entry, dict):
                        continue
                    period = _number(entry.get("period"))
                    points = _number(entry.get("score"))
                    if state != "pre" and period is not None and 1 <= period <= current and points is not None and 0 <= points <= 300:
                        periods[period] = points
                return {"periods": [{"period": p, "points": v} for p, v in sorted(periods.items())],
                        "scorer": None}
            rows.append({"id": "nba-official-" + str(game["gameId"]), "league": "NBA",
                         "date": start.isoformat(), "home": name(h), "away": name(a),
                         "home_logo": logo(h), "away_logo": logo(a),
                         "home_score": _number(h.get("score")) if state != "pre" else None,
                         "away_score": _number(a.get("score")) if state != "pre" else None,
                         "status": (game.get("gameStatusText") or "").strip(),
                         "period": game.get("period"), "clock": display_clock,
                         "state": state, "completed": state == "post",
                         "provider": "NBA", "source": "nba_official",
                         "nba": {"home": team_details(h), "away": team_details(a)}})
        except (KeyError, TypeError, ValueError, AttributeError):
            continue
    return rows


def us_scoreboard(sport, day=None):
    """A dependable *bounded* match window, not one fragile date-range call.

    ESPN may reject wide ranges or omit scores on an inactive matchday.
    Query individual dates, merge with the independent upcoming/recent
    dataset, and preserve source/time status. Failed calls never invent games.
    The response is cached 10 minutes so refreshes do not call ESPN anew.
    """
    if sport not in US_SPORTS:
        raise ValueError("Unrecognized sports league")
    date_key = day or datetime.now(timezone.utc).date().isoformat()
    requested = date.fromisoformat(date_key)
    if abs((requested - datetime.now(timezone.utc).date()).days) > 366:
        raise ValueError("Scoreboard outside supported date range")

    from .sports_read_model import snapshot_scoreboard
    primary = snapshot_scoreboard(sport, date_key)
    fresh_primary = bool(primary and not primary.get("stale"))
    # An incomplete NBA snapshot must not suppress live games missing from it.
    supplement_nba = fresh_primary and sport == "nba" and day is None and primary.get("partial")
    if fresh_primary and not supplement_nba:
        return primary

    def produce():
        if sport == "nba" and day is None:
            # The NBA's public origin and CDN provide the same official feed.
            for official_url in (
                "https://nba-prod-us-east-1-mediaops-stats.s3.amazonaws.com/NBA/liveData/scoreboard/todaysScoreboard_00.json",
                "https://cdn.nba.com/static/json/liveData/scoreboard/todaysScoreboard_00.json",
            ):
                try:
                    official = normalize_official_nba(_get(official_url), requested)
                    if official:
                        return {"available": True, "games": official, "sport": sport,
                                "updated_at": datetime.now(timezone.utc).isoformat(),
                                "provider": "NBA", "partial": True}
                    log.warning("Official NBA scoreboard returned no eligible games: %s", official_url)
                except (httpx.HTTPError, ValueError, KeyError, TypeError) as exc:
                    log.warning("Official NBA scoreboard unavailable: %s (%s)", official_url, exc)
        url=f"{ESPN_SITE}/{US_SPORTS[sport]}/scoreboard"
        # Day-scoped requests avoid the 400/empty-range responses observed
        # on some leagues. A week of recent games plus near-future dates.
        # Keep page requests short. The separate 28-day /upcoming feed
        # supplies additional future/recent dates in parallel on the frontend.
        # 11 sequential ESPN calls could exceed a proxy timeout on mobile.
        offsets=(-1,0,1)
        by_id={}
        failures=0
        # NFL scoreboards are naturally organized in weeks rather than
        # isolated dates. Default scoreboard exposes the current week,
        # often with several Sunday games unavailable to date-only probes.
        if sport=="nfl":
            try:
                raw=_get(url,{"limit":250})
                for game in normalize_games(raw,sport.upper()):
                    if not game.get("id") or not game.get("date"):continue
                    d=date.fromisoformat(game["date"][:10])
                    if requested-timedelta(days=14)<=d<=requested+timedelta(days=28):
                        by_id[game["id"]]=game
            except (httpx.HTTPError,ValueError,KeyError,TypeError):
                failures+=1
        for delta in offsets:
            target=requested+timedelta(days=delta)
            try:
                raw=_get(url,{"dates":target.strftime("%Y%m%d"),"limit":250})
                for game in normalize_games(raw,sport.upper()):
                    if not game.get("id") or not game.get("date"):
                        continue
                    previous=by_id.get(game["id"])
                    if previous is None or (
                        game.get("completed") and not previous.get("completed")):
                        by_id[game["id"]]=game
            except (httpx.HTTPError,ValueError,KeyError,TypeError):
                failures+=1
        # Do NOT make the potentially lengthy /upcoming crawl inside this
        # request. The browser merges the two independent cached API feeds,
        # so a slow historical query cannot suppress today's NFL scores.
        ordered=sorted(by_id.values(),key=lambda row:row.get("date") or "")
        return {"available":bool(ordered),"games":ordered,"sport":sport,
                "from":(requested-timedelta(days=14)).isoformat(),
                "to":(requested+timedelta(days=28)).isoformat(),
                "updated_at":datetime.now(timezone.utc).isoformat(),
                "provider":"ESPN","partial":failures>0,
                "message":None if ordered else
                  "ESPN no entregó encuentros verificables en los días consultados."}
    result = _cached(("scoreboard_fast_v6",sport,date_key,day is None),30 if sport == "nba" else 600,produce)
    if supplement_nba:
        if result.get("stale"):
            return primary
        # Keep API-Sports authoritative for games it covers. Add only distinct
        # ESPN fixtures; IDs belong to different provider namespaces.
        games = list(primary.get("games") or [])
        def fixture_key(game):
            teams = tuple(sorted(" ".join(str(game.get(side) or "").casefold().split())
                                 for side in ("home", "away")))
            try:
                kickoff = datetime.fromisoformat(str(game.get("date")).replace("Z", "+00:00"))
                match_day = kickoff.astimezone(timezone.utc).date().isoformat()
            except (ValueError, TypeError):
                match_day = str(game.get("date") or "")[:10]
            return teams, match_day
        keys = {fixture_key(game) for game in games}
        for game in result.get("games") or []:
            key = fixture_key(game)
            if key not in keys:
                games.append({**game, "source": game.get("source", "espn"), "provider": game.get("provider", "ESPN"),
                              "updated_at": result.get("updated_at")})
                keys.add(key)
        if len(games) > len(primary.get("games") or []):
            return {**primary, "games": sorted(games, key=lambda g: g.get("date") or ""),
                    "provider": "API-Sports + " + result.get("provider", "ESPN"),
                    "message": "API-Sports con contingencia verificada para encuentros faltantes."}
        return primary
    return primary if primary and not result.get("available") else result


def season_windows(year, days=28):
    """Bounded ESPN scoreboard slices across the entire calendar season.

    ESPN rejects overly broad rugby date ranges. Small 28-day windows let
    RugbyHub display verified March games in October, not just this week.
    These calls run in scheduled ingestion, NEVER in request handlers.
    """
    cursor = date(year, 1, 1)
    end = date(year, 12, 31)
    while cursor <= end:
        last = min(cursor + timedelta(days=days - 1), end)
        yield cursor, last
        cursor = last + timedelta(days=1)


def rugby_feed(league="urba", season=None):
    if league not in RUGBY_LEAGUES:
        raise ValueError("Competición de rugby inválida")
    year = int(season or datetime.now(timezone.utc).year)
    if year < 2018 or year > datetime.now(timezone.utc).year + 1:
        raise ValueError("Temporada de rugby inválida")
    name, league_id = RUGBY_LEAGUES[league]

    def produce():
        games = {}
        used_route = None
        windows = list(season_windows(year))
        # Try the regular rugby feed first for the FULL calendar year.
        # If none has coverage, use just three distributed probes with the
        # legacy rugby-league path; avoid doubling requests indiscriminately.
        for rugby_path, scans in (
            ("rugby", windows),
            ("rugby-league", [windows[2], windows[len(windows)//2], windows[-3]]),
        ):
            any_success = False
            for first, last in scans:
                try:
                    raw = _get(f"{ESPN_SITE}/{rugby_path}/{league_id}/scoreboard", {
                        "dates": first.strftime("%Y%m%d") + "-" + last.strftime("%Y%m%d"),
                        "limit": 250,
                    })
                    any_success = True
                    for game in normalize_games(raw, name):
                        if (game.get("date") or "").startswith(str(year)) and game.get("id"):
                            prev = games.get(game["id"])
                            if prev is None or (game["completed"] and not prev["completed"]):
                                games[game["id"]] = game
                except (httpx.HTTPError, ValueError, KeyError, TypeError):
                    # Unsupported league/period: missing is not a fake score.
                    continue
            if games:
                used_route = rugby_path
                break
            if any_success:
                used_route = rugby_path

        # Some ESPN leagues ignore 'dates'; try one default scoreboard as a
        # final, bounded discovery query if the date ranges contained no games.
        if not games:
            for path in dict.fromkeys((used_route or "rugby", "rugby-league")):
                try:
                    raw = _get(f"{ESPN_SITE}/{path}/{league_id}/scoreboard", {"limit": 250})
                    for game in normalize_games(raw, name):
                        if (game.get("date") or "").startswith(str(year)) and game.get("id"):
                            games[game["id"]] = game
                    if games:
                        used_route = path
                        break
                except (httpx.HTTPError, ValueError, KeyError, TypeError):
                    continue

        # Only standings actually provided by ESPN; rugby points and bonus
        # can NOT be computed faithfully from ordinary rugby results.
        official = []
        for rugby_path in dict.fromkeys((used_route or "rugby", "rugby", "rugby-league")):
            try:
                table = _get(f"{ESPN_TABLES}/{rugby_path}/{league_id}/standings",
                             {"season": year})
                official = _nba_rows(table)
                if official:
                    break
            except (httpx.HTTPError, ValueError, KeyError, TypeError):
                continue
        ordered = sorted(games.values(), key=lambda row: (row.get("date") or "", row["id"]))
        from collections import defaultdict
        by_team = defaultdict(lambda: {"pj": 0, "g": 0, "e": 0, "p": 0,
                                        "for": 0, "against": 0})
        for game in ordered:
            if not game["completed"] or game["home_score"] is None or game["away_score"] is None:
                continue
            for team, own, conceded in (
                (game["home"], game["home_score"], game["away_score"]),
                (game["away"], game["away_score"], game["home_score"]),
            ):
                stats = by_team[team]
                stats["pj"] += 1
                stats["for"] += own
                stats["against"] += conceded
                stats["g" if own > conceded else "e" if own == conceded else "p"] += 1
        stats = [{"team": team, **data} for team, data in by_team.items()]
        stats.sort(key=lambda v: (-v["g"], -(v["for"]-v["against"]), v["team"]))
        return {
            "available": bool(ordered or official), "league": league,
            "league_name": name, "season": year, "games": ordered,
            "official": official, "statistics": stats, "provider": "ESPN",
            "updated_at": datetime.now(timezone.utc).isoformat(),
            "message": (None if ordered or official else
                        "ESPN no ofrece datos estructurados verificables de esta liga y temporada."),
        }
    return _cached(("rugby_season_full", league, year), 21600, produce)
