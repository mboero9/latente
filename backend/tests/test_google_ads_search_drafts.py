"""Keep ready-to-review Google Ads Search creatives valid but never activate them from CI."""
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]

def test_google_ads_creatives_are_paused_and_genuine():
    p=ROOT/"marketing/google_ads_search_rsa_drafts.json"
    data=json.loads(p.read_text(encoding="utf-8"))
    assert data["campaign_id"] == "24369630170"
    assert data["campaign_status"] == "PAUSED"
    assert data["readiness"] == "5_EXISTING_SEARCH_ADS_DISAPPROVED_NO_NEW_SUBMISSIONS_ALLOWED"
    assert "NOT_ELIGIBLE" in data["campaign_live_status_20261023"]
    assert data["daily_budget_ars"] == 1000
    assert data["geo"] == "AR"
    assert data["language"] == "es"
    assert len(data["rsa_drafts"]) == 4
    assert data["landing_page"] == "https://latente.cfd/"
    for group in data["rsa_drafts"]:
        assert group["status"] == "PAUSED"
        assert group["final_url"] == data["landing_page"]
        assert 3 <= len(group["headlines"]) <= 15
        assert 2 <= len(group["descriptions"]) <= 4
        assert all(0 < len(headline) <= 30 for headline in group["headlines"])
        assert all(0 < len(description) <= 90 for description in group["descriptions"])
        assert len(group["path1"]) <= 15 and len(group["path2"]) <= 15
        banned = ("apuestas", "casino", "ganancia garantizada", "ver partido gratis")
        assert not any(term in " ".join(group["headlines"]+group["descriptions"]).lower() for term in banned)

def test_appeal_document_does_not_claim_approval():
    p=ROOT/"marketing/google_ads_policy_appeal_20261019.md"
    text=p.read_text(encoding="utf-8")
    assert "**No enviada.**" in text
    assert "**No hay" in text
    assert "Sitio web vulnerado" in text
    assert "Elusión de sistemas" in text


def test_multisport_campaign_draft_stays_offline_and_within_limits():
    p=ROOT/"marketing/google_ads_multideporte_campaign_draft_20261110.json"
    data=json.loads(p.read_text(encoding="utf-8"))
    assert data["campaign_id"] is None
    assert data["state"] == "OFFLINE_DRAFT_NOT_CREATED_IN_GOOGLE_ADS"
    assert "CIRCUMVENTING_SYSTEMS" in data["policy_gate"]
    assert data["geo"] == "AR" and data["language"] == "es"
    assert 8 <= len(data["ad_groups"]) <= 15
    banned = ("apuestas", "casino", "gratis", "en vivo", "oficial", "garantiza")
    for group in data["ad_groups"]:
        assert group["status"] == "NOT_SUBMITTED"
        assert 3 <= len(group["headlines"]) <= 15
        assert 2 <= len(group["descriptions"]) <= 4
        assert len(set(group["headlines"])) == len(group["headlines"])
        assert all(0 < len(h) <= data["headline_max"] for h in group["headlines"])
        assert all(0 < len(d) <= data["description_max"] for d in group["descriptions"])
        assert len(group["path1"]) <= 15 and len(group["path2"]) <= 15
        assert group["keywords"] and all(k["match_type"] in ("PHRASE", "EXACT") for k in group["keywords"])
        text = " ".join(group["headlines"]+group["descriptions"]).lower()
        assert not any(term in text for term in banned)
        path = group["landing"].removeprefix("https://latente.cfd")
        relative = "index.html" if path == "/" else path.lstrip("/") + ("index.html" if path.endswith("/") else "")
        base = ROOT/"frontend" if path == "/" else ROOT/"frontend/public"
        assert (base/relative).is_file(), group["landing"]
