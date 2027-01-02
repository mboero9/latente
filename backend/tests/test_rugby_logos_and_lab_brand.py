"""Guard the URBA Top 14 crest mapping and LAB editorial display."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def test_urba_crest_names_and_source_are_available_in_frontend():
    source = (ROOT / "frontend/src/team-mark.tsx").read_text(encoding="utf-8")
    for short in ("hindu", "lostilos", "laplata", "sic", "belgrano", "casi",
                  "cuba", "newman", "alumni", "losmatreros", "bacrc",
                  "regatasbellavista", "champagnat", "rosario"):
        assert f':"{short}"' in source
    assert "https://api.urba.org.ar/img/clubs/" in source
    assert 'sport==="rugby" ? rugbyVerifiedLogo(name)' in source


def test_world_basketball_label_and_orange_ball():
    source = (ROOT / "frontend/src/sport-catalog.ts").read_text(encoding="utf-8")
    nav = (ROOT / "frontend/src/sport-nav-logo.tsx").read_text(encoding="utf-8")
    assert 'name: "Básquet"' in source
    assert 'src="/lab-mark.svg"' not in source
    assert 'src="/lab-mark.svg"' not in nav



def test_rugby_crest_mapping_covers_verified_sra_and_tucuman_club():
    source=(ROOT/"frontend/src/team-mark.tsx").read_text(encoding="utf-8")
    for item in ("tarucas", "dogos xv", "yacare xv", "cobras brasil rugby",
                 "selknam", "pampas", "penarol rugby", "capibaras xv"):
        assert f'"{item}":' in source
    assert "dle22gvyr6oyt.cloudfront.net" in source
    assert "Logo_Tucuman_Rugby_Club.svg" in source
    assert 'sport==="rugby" ? rugbyVerifiedLogo(name)' in source
    assert 'onError={()=>setFailed({key,index:index+1})}' in source
    assert 'url=urls[index]' in source
    assert '{fallback||initials}' in source


def test_regional_universitario_cordoba_not_san_juan_crest():
    source=(ROOT/"frontend/src/team-mark.tsx").read_text(encoding="utf-8")
    assert '"universitario de cordoba"' in source
    assert "Universitario_cba_logo.svg" in source
    assert '"universitario de san juan"' not in source
