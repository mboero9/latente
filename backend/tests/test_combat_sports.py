"""UFC/WBC rankings are scoped, explicitly dated, and do not invent fights."""
from datetime import datetime, timezone
from fastapi.testclient import TestClient
from app import combat_sports as combat
from app import main

NOW = datetime(2026, 10, 24, 20, 0, tzinfo=timezone.utc)


def test_default_heavyweights_and_weight_switch():
    mma = combat.overview("mma", now=NOW,
        fetch=lambda: {"leagues": [{"slug": "ufc", "calendar": []}]})
    assert mma["weight"] == "heavyweight"
    assert mma["champion"] == "Ciryl Gane"
    assert mma["rankings_source"] == "UFC"
    assert mma["rankings_as_of"] == "2026-10-20"
    assert mma["rankings"][0] == {"rank": 1, "name": "Tom Aspinall"}
    assert mma["statistics"]["ranked_fighters"] == 5
    light = combat.overview("mma", weight="lightweight", now=NOW,
        fetch=lambda: {"leagues": [{"slug": "ufc", "calendar": []}]})
    assert light["champion"] == "Justin Gaethje"
    assert light["rankings"][0]["name"] == "Ilia Topuria"

    boxing = combat.overview("boxing", now=NOW)
    assert boxing["weight"] == "heavyweight"
    assert boxing["champion"] is None
    assert boxing["rankings_source"] == "WBC"
    assert boxing["rankings"][0]["name"] == "Tyson Fury"
    assert boxing["rankings_as_of"] == "2026-10-02"
    cruiser = combat.overview("boxing", weight="cruiserweight", now=NOW)
    assert cruiser["rankings"][0]["name"] == "Chris Billam-Smith"


def test_upcoming_mma_event_calendar_is_cached_and_excludes_past_and_contender_series():
    combat._cache.update(expires=0., events=[], checked_at=None)
    calls = []
    def feed():
        calls.append(1)
        return {"leagues": [{"slug": "ufc", "calendar": [
            {"label": "UFC Fight Night: Bonfim vs. Brady",
             "startDate": "2026-11-08T01:00Z"},
            {"label": "UFC 320: Past vs. Past", "startDate": "2026-10-11T00:00Z"},
            {"label": "Dana White's Contender Series", "startDate": "2026-11-02T00:00Z"},
            {"label": "UFC Fight Night: TBA", "startDate": "2026-12-01T00:00Z"},
        ]}]}
    first = combat.upcoming_mma(NOW, feed)
    assert len(first) == 1
    assert "Bonfim" in first[0]["title"]
    assert combat.upcoming_mma(NOW, feed) == first
    assert len(calls) == 1


def test_unauthorized_weight_rejected_in_api():
    with TestClient(main.app) as client:
        assert client.get("/api/combat/overview?discipline=boxing&weight=heavyweight").status_code == 200
        assert client.get("/api/combat/overview?discipline=boxing&weight=flyweight").status_code == 422
        assert client.get("/api/combat/overview?discipline=unknown").status_code == 422


def test_boxing_schedule_expires_by_date_and_is_from_explicit_calendar():
    before = combat.overview("boxing", now=NOW)
    assert any("Smith" in event["title"] for event in before["upcoming"])
    next_month = datetime(2026, 11, 10, tzinfo=timezone.utc)
    after = combat.overview("boxing", now=next_month)
    assert not after["upcoming"]
    assert "wbcboxing.com" in after["schedule_source"]


def test_ui_has_one_shared_raised_card_default_heavyweight_and_sports():
    from pathlib import Path
    root = Path(__file__).resolve().parents[2]
    nav=(root/"frontend/src/main.tsx").read_text(encoding="utf-8")
    other=(root/"frontend/src/other-sports.tsx").read_text(encoding="utf-8")
    panel=(root/"frontend/src/combat-sports.tsx").read_text(encoding="utf-8")
    css=(root/"frontend/src/combat-sports.css").read_text(encoding="utf-8")
    assert 'CombatSportsPanel compact' in nav
    assert '"nhl", "hockey", "rugby", "mma", "boxing"' in nav
    assert 'slug === "mma" || slug === "boxing"' in other
    assert 'useState("heavyweight")' in panel
    assert 'aria-label="Disciplina"' in panel
    assert 'href={data.rankings_url}' in panel
    assert 'box-shadow:' in css
