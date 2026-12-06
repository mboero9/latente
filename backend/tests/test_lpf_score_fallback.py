from datetime import datetime, timezone
from app.lpf_score_fallback import parse_scores, article_urls

NOW = datetime(2026, 12, 6, 23, tzinfo=timezone.utc)
URL = "https://www.ligaprofesional.ar/notas/primera/2026/12/01/semifinales-con-agenda/"
FIXTURE = {"id": 123, "league_id": 128, "home": "River Plate", "away": "Independiente",
           "kickoff": datetime(2026, 12, 6, 22, tzinfo=timezone.utc)}


def article(line, day="Domingo 6 de diciembre"):
    return f'<p class="wp-block-paragraph"><strong>{day}</strong><br>{line}</p>'


def test_verified_live_and_explicit_final():
    for label, state in [("En juego", "LIVE"), ("Finalizado", "FT")]:
        pair = parse_scores(article(label + " River 2 – Independiente 0 (ESPN Premium /TNT Sports)"), URL, [FIXTURE], NOW)
        assert len(pair) == 1
        assert pair[0][1]["status"] == state
        assert pair[0][1]["home_goals"] == 2


def test_no_guessed_scores_wrong_team_old_date_or_duplicate():
    for line, day in [("19.00 River – Independiente", "Domingo 6 de diciembre"),
                      ("En juego River 2 – Independiente Rivadavia 0", "Domingo 6 de diciembre"),
                      ("En juego River 2 – Independiente 0", "Sábado 5 de diciembre"),
                      ("Final River 1 – Independiente 1", "Domingo 6 de diciembre")]:
        assert not parse_scores(article(line, day), URL, [FIXTURE], NOW)
    assert not parse_scores(article("En juego River 2 – Independiente 0"), URL, [FIXTURE, dict(FIXTURE, id=456)], NOW)


def test_no_repeated_live_freshness():
    fixture = dict(FIXTURE, backup_provider="LPF", home_goals=2, away_goals=0, status="LIVE")
    assert not parse_scores(article("En juego River 2 – Independiente 0"), URL, [fixture], NOW)


def test_only_recent_official_primera_articles():
    assert article_urls(f'<a href="{URL}">match</a><a href="https://elsewhere.example/notas/primera/2026/12/01/foo/">x</a>', NOW) == [URL]

def test_recent_primary_snapshot_does_not_trigger_lpf_http():
    from app.lpf_score_fallback import refresh_lpf
    fixture = dict(FIXTURE, updated_at=NOW, status="2H")
    assert refresh_lpf(None, [fixture], NOW) == (set(), 0)
