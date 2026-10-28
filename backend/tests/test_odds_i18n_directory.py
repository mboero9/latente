"""Bilingual sports labels survive the removal of the operator directory."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def read(path: str) -> str:
    return (ROOT / path).read_text(encoding="utf-8")


def test_bilingual_major_sports_labels():
    extra = read("frontend/src/i18n-extended.ts")
    base = read("frontend/src/i18n.ts")
    for spanish, english in [
        ("País", "Country"),
        ("Goles y tarjetas", "Goals and cards"),
        ("Rugby", "Rugby"),
        ("Campeonato de pilotos", "Drivers"),
        ("Posiciones oficiales", "Official standings"),
        ("Clubes participantes", "Participating clubs"),
        ("No hay datos disponibles para esta edición.", "No data available"),
        ("Destacados en vivo", "Live highlights"),
    ]:
        if spanish != "Rugby":
            assert spanish in extra, spanish
            assert english in extra, english
    assert 'import { EXTENDED_EN } from "./i18n-extended.ts"' in base
    assert "...EXTENDED_EN," in base
    assert "translateText(value:" in base
    assert '"title","aria-description","data-tooltip","alt"' in base
    assert "attributeOriginals" in base
