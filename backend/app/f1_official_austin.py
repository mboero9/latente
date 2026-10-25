"""Manually verified factual Austin 2026 qualifying fallback.

Data: https://www.formula1.com/en/results/2026/races/1297/united-states/qualifying
A one-weekend snapshot, NOT live timing and NOT a claim of the race starting grid.
No scraping or extra provider calls. API-Sports starting grid takes precedence
whenever the licensed service returns verified race-grid positions.
"""
from datetime import datetime, timezone

SOURCE = "https://www.formula1.com/en/results/2026/races/1297/united-states/qualifying"
QUALY_END = datetime.fromisoformat("2026-10-24T22:00:00+00:00")
RACE_START = datetime.fromisoformat("2026-10-25T20:00:00+00:00")

# Rank, number, pilot, team, official best qualifying time.
OFFICIAL_QUALIFYING = (
    (1, 12, "Kimi Antonelli", "Mercedes", "1:34.035"),
    (2, 3, "Max Verstappen", "Red Bull Racing", "1:34.214"),
    (3, 6, "Isack Hadjar", "Red Bull Racing", "1:34.250"),
    (4, 16, "Charles Leclerc", "Ferrari", "1:34.267"),
    (5, 44, "Lewis Hamilton", "Ferrari", "1:34.311"),
    (6, 63, "George Russell", "Mercedes", "1:34.476"),
    (7, 81, "Oscar Piastri", "McLaren", "1:34.803"),
    (8, 1, "Lando Norris", "McLaren", "1:35.049"),
    (9, 41, "Arvid Lindblad", "Racing Bulls", "1:36.049"),
    (10, 30, "Liam Lawson", "Racing Bulls", "1:35.058"),
    (11, 10, "Pierre Gasly", "Alpine", "1:35.080"),
    (12, 27, "Nico Hulkenberg", "Audi", "1:35.158"),
    (13, 5, "Gabriel Bortoleto", "Audi", "1:35.691"),
    (14, 43, "Franco Colapinto", "Alpine", "1:35.722"),
    (15, 14, "Fernando Alonso", "Aston Martin", "1:35.818"),
    (16, 87, "Oliver Bearman", "Haas F1 Team", "1:36.031"),
    (17, 31, "Esteban Ocon", "Haas F1 Team", "1:36.531"),
    (18, 18, "Lance Stroll", "Aston Martin", "1:36.677"),
    (19, 55, "Carlos Sainz", "Williams", "1:36.770"),
    (20, 23, "Alexander Albon", "Williams", "1:36.967"),
    (21, 11, "Sergio Perez", "Cadillac", "1:37.433"),
    (22, 77, "Valtteri Bottas", "Cadillac", "1:37.523"),
)


def austin_qualifying_snapshot(now=None):
    now = now or datetime.now(timezone.utc)
    if now.tzinfo is None or not QUALY_END <= now < RACE_START:
        return None
    return {
        "available": True, "authorized": True, "kind": "qualifying",
        "grid": False, "provider": "Fórmula 1 · clasificación publicada 24/10/2026",
        "official_url": SOURCE, "rows": [
            {"rank": rank, "number": str(number), "driver": driver,
             "team": team, "time": best, "photo": None,
             "q1": None, "q2": None, "q3": None}
            for rank, number, driver, team, best in OFFICIAL_QUALIFYING
        ],
    }
