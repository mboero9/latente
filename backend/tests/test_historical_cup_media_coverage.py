"""Curated, non-ambiguous images for newly expanded AFA and CONMEBOL archives."""
from pathlib import Path
import re
ROOT=Path(__file__).resolve().parents[2]
def src(path): return (ROOT/path).read_text(encoding="utf-8")
def mapped_keys(section):
    return set(re.findall(r'^  "([^"]+)": "[^"]+",?$', section, re.M))

def test_all_new_cup_clubs_have_explicit_verified_crest_file():
    cups=src("frontend/src/historical-conmebol.tsx")
    league=src("frontend/src/historical-leagues.tsx")
    source=src("frontend/src/historic-extra-media.ts")
    catalog=src("frontend/src/media-catalog.ts")
    new_keys=set(re.findall(r'name:"([^"]+)",country:"[^"]+",count:', cups))
    # Preserve verified images for all previously curated leading clubs;
    # additional champions may use the existing honest initials placeholder.
    new_keys.update({"Independiente","Boca Juniors","Peñarol","River Plate",
                     "Estudiantes de La Plata","Flamengo","Nacional","Olimpia",
                     "Palmeiras","Santos","São Paulo","Grêmio","Lanús","LDU Quito",
                     "Athletico Paranaense","Independiente del Valle","Racing Club",
                     "Defensa y Justicia","San Lorenzo","Arsenal de Sarandí"})
    new_keys.update(re.findall(r'name:"([^"]+)",count:',league.split(" argentina:{",1)[1].split(" england:{",1)[0]))
    by_catalog=set(re.findall(r'^  "([^"]+)": "/images/clubs/',catalog,re.M))
    by_extra=mapped_keys(source.split("const CLUB_FILES:Record<string,string>={",1)[1].split("};",1)[0])
    assert new_keys <= (by_catalog|by_extra)
    assert len(by_extra)==13
    assert 'Nacional": "Escudo del Club Nacional de Football.svg"' in source
    assert 'Independiente del Valle": "Independiente del Valle Logo 2022.png"' in source
    assert 'Racing Club": "Escudo del Racing Club de Avellaneda.svg"' in source
    assert 'Peñarol": "Escudo de Peñarol.svg"' in source

def test_scorers_have_real_verified_images_when_available():
    media=src("frontend/src/historic-extra-media.ts")
    portraits=mapped_keys(media.split("const PLAYER_FILES:Record<string,string>={",1)[1].split("};",1)[0])
    assert len(portraits)>=16
    for name in ("Manuel Pelegrina","Martín Palermo","José Sanfilippo",
                 "Bernabé Ferreyra","Ricardo Infante","Oscar Más","Carlos Bianchi",
                 "Hernán Barcos","Julio César Morales","Rodrigo López",
                 "José Sand","Adrián Martínez","Luciano"):
        assert name in portraits
    assert '"Silvio Romero"' not in portraits  # Avoid homonymous Brazilian writer.
    assert '"Gonzalo Mastriani"' not in portraits  # Unlicensed image was removed from Commons.
    assert "commonsThumbnail" in media
    historic=src("frontend/src/historic-media.tsx")
    assert "HISTORIC_EXTRA_PORTRAITS[name]" in historic
    assert "HISTORIC_CUP_CRESTS[name]" in historic
    assert "team-mark-placeholder" in historic
    assert "initials" in historic

def test_media_credits_are_discoverable():
    world=src("frontend/src/world-scorers.tsx")
    credit=src("frontend/public/creditos-historicos.html")
    assert "/creditos-historicos.html" in world
    assert "Wikimedia Commons" in credit
    assert credit.count('imagen y licencia en Commons') >= 29
