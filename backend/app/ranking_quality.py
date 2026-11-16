"""Conservative integrity checks for imported season scoring rankings.

A successful provider HTTP request is not proof that a season ranking is
complete. Never publish obviously partial datasets as a full top-scorers table.
This does not attempt to guess correct goal totals.
"""

def _field(row, name):
    return row.get(name) if isinstance(row, dict) else getattr(row, name, None)


def scorer_ranking_issue(rows, completed_fixtures=0):
    """Return a Spanish explanation for implausible official rankings, else None."""
    if not rows:
        return None
    goals = [_field(row, "goals") for row in rows]
    if any(not isinstance(n, int) or n <= 0 for n in goals):
        return "el ranking incluye goleadores con cero goles o datos inválidos"
    identities = [(_field(row, "player_id"), _field(row, "team_id")) for row in rows]
    if any(player_id is None or team_id is None for player_id, team_id in identities):
        return "faltan identificadores de jugadores o clubes"
    if len(identities) != len(set(identities)):
        return "el ranking contiene jugadores duplicados"
    # A mid/late-season list of 3-4 names or a 1-2 goal leader indicates
    # missing provider coverage, not an official top-scorers leaderboard.
    if completed_fixtures >= 30 and len(rows) < 8:
        return "el ranking contiene muy pocos jugadores para los partidos disputados"
    if completed_fixtures >= 30 and max(goals) < 4:
        return "el líder tiene una cifra incompatible con el avance del torneo"
    return None
