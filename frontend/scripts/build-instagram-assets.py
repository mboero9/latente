"""Genera tarjetas promocionales originales de Latente (JPEG 1080x1350).

No utiliza fotografías, logos de terceros, resultados, clips ni estadísticas
no verificados. La marca usa frontend/public/latente-mark.png.
"""
from __future__ import annotations

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "public" / "instagram"
ICON = ROOT / "public" / "latente-mark.png"
W, H = 1080, 1350

PALETTES = [
    ("01-bienvenidos-latente.jpg", "TODOS LOS DEPORTES", "EN UN SOLO LUGAR",
     "FÚTBOL  /  F1  /  NBA  /  TENIS", "Resultados, calendarios y estadísticas.",
     (12, 90, 154)),
    ("02-futbol-argentino-mundo.jpg", "FÚTBOL ARGENTINO", "Y DEL MUNDO",
     "LIGAS  /  COPAS  /  SELECCIONES", "Partidos, tablas y resultados.",
     (20, 118, 170)),
    ("03-f1-nba-tenis-rugby.jpg", "MÁS QUE FÚTBOL", "TODO EL DEPORTE",
     "F1  /  NBA  /  TENIS  /  RUGBY", "Un calendario. Muchas pasiones.",
     (57, 96, 185)),
    ("04-messi-estadisticas.jpg", "MESSI", "SU HISTORIA SIGUE",
     "PARTIDOS  /  GOLES  /  ESTADÍSTICAS", "Seguí su carrera con datos verificados.",
     (27, 105, 160)),
    ("05-neymar-futbol.jpg", "NEYMAR", "FÚTBOL Y TALENTO",
     "TRAYECTORIA  /  PARTIDOS  /  ACTUALIDAD", "Lo mejor del fútbol, en Latente.",
     (39, 111, 146)),
    ("06-argentina.jpg", "ARGENTINA", "PASIÓN QUE NOS UNE",
     "SELECCIÓN  /  PARTIDOS  /  HISTORIA", "Viví el fútbol de nuestra selección.",
     (23, 92, 180)),
]


def font(size, bold=True):
    paths = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold
        else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation2/LiberationSans-Bold.ttf" if bold
        else "/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf",
    ]
    for path in paths:
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def fitted(draw, text, top, max_size, max_width, color):
    for size in range(max_size, 21, -2):
        f = font(size)
        if draw.textbbox((0, 0), text, font=f)[2] <= max_width:
            draw.text((78, top), text, font=f, fill=color, stroke_width=0)
            return


def make_image(filename, headline, subtitle, eyebrow, description, accent):
    # Clean editorial graphic; no licensed event footage.
    base = Image.new("RGB", (W, H))
    pix = base.load()
    for y in range(H):
        t = y / (H - 1)
        for x in range(W):
            side = abs(x - W * 0.52) / W
            light = max(0.0, 0.28 - side * 0.32) * (1 - t * 0.7)
            pix[x, y] = (
                int(5 + 6 * t + accent[0] * light),
                int(17 + 14 * t + accent[1] * light),
                int(33 + 25 * t + accent[2] * light),
            )
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    g = ImageDraw.Draw(glow)
    g.ellipse((530, 210, 1320, 1000), fill=(*accent, 55))
    g.ellipse((-480, 720, 580, 1600), fill=(0, 167, 255, 24))
    glow = glow.filter(ImageFilter.GaussianBlur(95))
    base = Image.alpha_composite(base.convert("RGBA"), glow)
    d = ImageDraw.Draw(base)
    # Decorative diagonal border and arena rings, all drawn in-house.
    for radius in (310, 400, 510):
        d.arc((550-radius, 600-radius, 550+radius, 600+radius),
              232, 325, fill=(*accent, 65), width=5)
    d.line([(0, 1010), (W, 740)], fill=(*accent, 120), width=5)
    d.line([(0, 1030), (W, 760)], fill=(70, 211, 255, 65), width=2)
    d.rectangle((0, 0, W, 15), fill=(*accent, 255))
    # Brand: official mark and exact Latente name.
    if ICON.exists():
        brand = Image.open(ICON).convert("RGBA")
        brand.thumbnail((132, 132))
        base.alpha_composite(brand, (78, 80))
    d.text((236, 106), "latente.", fill=(249, 254, 255, 255), font=font(90))
    d.text((82, 385), eyebrow, fill=(73, 206, 255, 255), font=font(32))
    fitted(d, headline, 485, 85, W - 150, (255, 255, 255, 255))
    fitted(d, subtitle, 620, 85, W - 150, (70, 202, 255, 255))
    # Description and call to action
    d.rounded_rectangle((75, 850, 1000, 1032), radius=24,
                        fill=(2, 19, 37, 240), outline=(*accent, 220), width=3)
    fitted(d, description, 890, 40, W - 150, (250, 253, 255, 255))
    d.text((78, 1130), "SEGUINOS EN @LATENTE.CFD",
           font=font(43), fill=(255, 255, 255, 255))
    d.text((78, 1228), "LATENTE.CFD",
           font=font(34), fill=(85, 212, 255, 255))
    ASSETS.mkdir(parents=True, exist_ok=True)
    base.convert("RGB").save(ASSETS / filename, format="JPEG", quality=89,
                             optimize=True, progressive=True, subsampling=0)


def main():
    for args in PALETTES:
        make_image(*args)
    print("Generated", len(PALETTES), "Latente Instagram image cards")


if __name__ == "__main__":
    main()
