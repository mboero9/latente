"""Tarjetas editoriales para noticias deportivas verificadas al 30/10/2026.

Material gráfico original, sin logos/fotos/videos de Reuters ni competiciones.
La afirmación en cada tarjeta debe tener fuente y fecha en el post asociado.
"""
from __future__ import annotations
import importlib.util
from pathlib import Path

ROOT = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location(
    "latente_instagram_brand", ROOT / "build-instagram-assets.py"
)
brand = importlib.util.module_from_spec(spec)
spec.loader.exec_module(brand)

brand.ASSETS = ROOT.parent / "public" / "instagram" / "actualidad"

CARDS = [
    (
        "01-boca-river-2026-11-01.jpg",
        "BOCA vs RIVER",
        "DOM 1 NOV · 15:00",
        "SUPERCLÁSICO | CLAUSURA 2026",
        "La Bombonera · Fecha 15",
        (24, 111, 184),
    ),
    (
        "02-f1-mexico-2026-11-01.jpg",
        "GP DE MÉXICO",
        "DOM 1 NOV · 17:00",
        "FÓRMULA 1 | HORARIO ARGENTINA",
        "Clasificación: sáb. 31/10 a las 18:00",
        (34, 121, 189),
    ),
    (
        "03-nba-jokic-200-triples.jpg",
        "JOKIC",
        "200 TRIPLES-DOBLES",
        "NBA | 29 OCT 2026",
        "Denver 104–91 New Orleans · Reuters",
        (56, 110, 173),
    ),
    (
        "04-f1-perez-ultimo-contrato.jpg",
        "CHECO PÉREZ",
        "ÚLTIMO CONTRATO F1",
        "FÓRMULA 1 | 29 OCT 2026",
        "Lo anticipó antes del GP de México · Reuters",
        (32, 128, 167),
    ),
    (
        "05-nba-curry-44.jpg",
        "STEPHEN CURRY",
        "44 PUNTOS",
        "NBA | 29 OCT 2026",
        "Warriors 119–114 Timberwolves · Reuters",
        (31, 99, 177),
    ),
]
for card in CARDS:
    brand.make_image(*card)
print(f"Creación terminada: {len(CARDS)} imágenes editoriales verificadas.")
