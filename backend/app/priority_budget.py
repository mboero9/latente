"""Deterministic league tiers and context-aware API-Football request cadence.

Every tier is a *priority for supplementary requests*, not a separate live
endpoint. The global /fixtures?live=all feed remains a single shared request.
This module performs no network or database I/O, so the policy is testable.
"""
from __future__ import annotations

# Verified API-SPORTS league identifiers; editorial importance, not popularity
# inferred from user traffic. Additional LEAGUE_IDS remain high priority.
PRIMARY_LEAGUES = frozenset({
    128, 253, 5,              # Argentina Primera, MLS, UEFA Nations League
    39, 140, 135, 78, 61, 71, # Premier, La Liga, Serie A, Bundesliga, Ligue 1, Brazil
    2, 3, 13, 11, 848, 16,    # Major UEFA/CONMEBOL/CONCACAF cups
})


def league_tier(league_id: int, country: str = "",
                configured_ids=(), featured_cups=()) -> int:
    """0=primary, 1=explicitly featured, 2=other ARG or focused leagues, 3=long tail."""
    if league_id in PRIMARY_LEAGUES:
        return 0
    if league_id in configured_ids or league_id in featured_cups:
        return 1
    if country == "Argentina" or country in ("India", "Iran", "Algeria"):
        return 2
    return 3


def historic_season_count(tier: int, featured_cup: bool = False) -> int:
    # Cup historical rounds are intentionally kept for the bracket UI.
    # Archive already stored in PostgreSQL is NEVER deleted here.
    return 1 if featured_cup or tier == 0 else 0


def refresh_seconds(kind: str, tier: int, *, has_games: bool,
                    archived: bool = False) -> int:
    """Interval between successful syncs; live score cadence is handled separately.

    A match in the current day's fixtures increases ranking refresh frequency,
    but not the number of global score requests.
    """
    day = 86400
    if archived:
        return 30 * day
    tier = min(max(0, tier), 3)
    if kind == "teams":
        return (7 if tier <= 1 else 14) * day
    if kind == "fixtures":
        return (
            (14400, 43200)[not has_games] if tier == 0 else
            (43200, day)[not has_games] if tier == 1 else
            (day if has_games else 3 * day)
        )
    if kind == "standings":
        if tier == 0:
            return 3600 if has_games else 14400
        if tier == 1:
            return 7200 if has_games else 21600
        return 43200 if has_games else day * 2
    if kind in ("scorers", "assists"):
        if tier == 0:
            return 7200 if has_games else 21600
        if tier == 1:
            return 14400 if has_games else 43200
        return day if has_games else 3 * day
    raise ValueError("Unsupported job kind: " + kind)


def extra_quota_headroom(tier: int, daily_budget: int) -> int:
    """Keep spare budget ahead of slow-tier jobs; global live reserve is separate."""
    if tier == 0:
        return 0
    if tier == 1:
        return max(50, int(daily_budget * .12))
    return max(150, int(daily_budget * .30))


def cooldown_seconds(tier: int) -> int:
    return (1800, 3600, 10800, 21600)[min(max(0, tier), 3)]
