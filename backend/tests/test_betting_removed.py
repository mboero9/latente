"""Retired gambling data must remain unavailable to all public clients."""
from pathlib import Path

from fastapi.testclient import TestClient
import pytest

from app import main

ROOT = Path(__file__).resolve().parents[2]


@pytest.mark.parametrize("user_agent", ["Mozilla/5.0", "AdsBot-Google", "AdsBot-Google-Mobile"])
def test_retired_odds_never_reads_or_exposes_cached_prices(monkeypatch, user_agent):
    def forbidden_db_access():
        raise AssertionError("Retired odds routes must not read stored prices")
    with TestClient(main.app) as client:
        monkeypatch.setattr(main, "session_scope", forbidden_db_access)
        for path in ("/api/odds/live", "/api/fixtures/1/odds", "/api/fixtures/999999/odds"):
            response = client.get(path, headers={"User-Agent": user_agent})
            assert response.status_code == 410
            assert response.json() == {"detail": "Recurso retirado"}
            assert "location" not in response.headers


def test_public_pages_and_navigation_have_no_operator_links():
    main_ui = (ROOT / "frontend/src/main.tsx").read_text()
    watch = (ROOT / "frontend/src/watch-guide.tsx").read_text()
    assert 'view === "bet"' in main_ui and 'title="Sección retirada"' in main_ui
    for retired in ("BettingView", "MatchOdds", "LiveOddsMini", "LiveBookmakers", "/api/odds/live"):
        assert retired not in main_ui
    assert "BettingGuide" not in watch
    assert "WatchGuide" in main_ui and "LiveRecentForm" in main_ui
    for path in (ROOT / "frontend/public").rglob("*"):
        if path.suffix not in {".html", ".json", ".xml", ".txt"}:
            continue
        text = path.read_text().lower()
        for removed in ("#/bet", "betsson", "bet365", "bplay.bet.ar", "betano.bet.ar", "/images/bookmakers/"):
            assert removed not in text, (path, removed)
