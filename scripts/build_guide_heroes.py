#!/usr/bin/env python3
"""Generate original 3D-style hero illustrations for the EN/PT sports guides.

The artwork reuses Latente's brand palette (glossy blue, navy outline, white
highlights and the three "spark" strokes of the logo). It deliberately contains
no league, club or competition marks: the guides are independent and must not
look official.

Usage: python scripts/build_guide_heroes.py  (writes frontend/public/images/guides/*.svg)
"""
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "frontend/public/images/guides"

NAVY = "#0f2236"
BLUE = "#1aa7ee"
BLUE_DARK = "#0b6fa8"
BLUE_LIGHT = "#6fd0ff"
PANEL_TOP = "#e3f4ff"
PANEL_BOTTOM = "#f8fcff"
THEME = {"night": False}

W, H = 640, 300
CX, CY = 320, 160


def defs(extra: str = "") -> str:
    return f"""<defs>
  <linearGradient id="panel" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="{PANEL_TOP}"/><stop offset="1" stop-color="{PANEL_BOTTOM}"/>
  </linearGradient>
  <radialGradient id="gloss" cx="0.36" cy="0.3" r="0.75">
    <stop offset="0" stop-color="{BLUE_LIGHT}"/><stop offset="0.55" stop-color="{BLUE}"/>
    <stop offset="1" stop-color="{BLUE_DARK}"/>
  </radialGradient>
  <radialGradient id="white" cx="0.35" cy="0.3" r="0.8">
    <stop offset="0" stop-color="#ffffff"/><stop offset="0.7" stop-color="#eef6fb"/>
    <stop offset="1" stop-color="#c9dfee"/>
  </radialGradient>
  <radialGradient id="navyGloss" cx="0.4" cy="0.25" r="0.9">
    <stop offset="0" stop-color="#2d4a66"/><stop offset="1" stop-color="{NAVY}"/>
  </radialGradient>
  <radialGradient id="shadow" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="{NAVY}" stop-opacity="0.32"/>
    <stop offset="1" stop-color="{NAVY}" stop-opacity="0"/>
  </radialGradient>
  <filter id="lift" x="-20%" y="-20%" width="140%" height="150%">
    <feDropShadow dx="0" dy="7" stdDeviation="5" flood-color="{NAVY}" flood-opacity="0.28"/>
  </filter>
  <radialGradient id="night" cx="0.75" cy="0.15" r="1.1">
    <stop offset="0" stop-color="#1b6fa8"/><stop offset="0.45" stop-color="#0f2a44"/>
    <stop offset="1" stop-color="#0b1b2c"/>
  </radialGradient>
  <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#bfe8ff" stop-opacity="0.55"/><stop offset="1" stop-color="#bfe8ff" stop-opacity="0"/>
  </linearGradient>
  <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#3cc0ff" stop-opacity="0.65"/><stop offset="1" stop-color="#3cc0ff" stop-opacity="0"/>
  </radialGradient>
  {extra}
</defs>"""


def panel(field: str) -> str:
    if THEME["night"]:
        beams = "".join(
            f'<polygon points="{x},0 {x+46},0 {x+150 if x < CX else x-60},{H} {x+40 if x < CX else x-150},{H}" '
            f'fill="url(#beam)" opacity="0.55"/>' for x in (70, 520))
        dots = "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#8fd3ff" opacity="{o}"/>' for x, y, r, o in (
            (60, 40, 2, .7), (120, 90, 1.5, .5), (560, 52, 2.2, .7), (600, 120, 1.4, .5), (470, 30, 1.6, .6),
            (180, 34, 1.2, .5), (430, 96, 1.2, .4), (90, 200, 1.6, .4), (580, 210, 1.8, .5)))
        return (
            f'<rect x="2" y="2" width="{W-4}" height="{H-4}" rx="22" fill="url(#night)" stroke="#1f5f8f" stroke-width="2"/>'
            f'{beams}{dots}'
            f'<g fill="none" stroke="#2a6fa3" stroke-width="3" opacity="0.75">{field}</g>'
            f'<ellipse cx="{CX}" cy="252" rx="150" ry="22" fill="url(#glow)"/>'
            f'<ellipse cx="{CX}" cy="252" rx="118" ry="14" fill="url(#shadow)"/>'
        )
    return (
        f'<rect x="2" y="2" width="{W-4}" height="{H-4}" rx="22" fill="url(#panel)" '
        f'stroke="#d7e9f6" stroke-width="2"/>'
        f'<g fill="none" stroke="#b9def4" stroke-width="3" opacity="0.8">{field}</g>'
        f'<ellipse cx="{CX}" cy="252" rx="118" ry="16" fill="url(#shadow)"/>'
    )


def sparks(cx: float = CX, top: float = 38) -> str:
    """The three raised strokes from Latente's 3D mark."""
    parts = []
    for dx, angle in ((-46, -28), (0, 0), (46, 28)):
        parts.append(
            f'<g transform="translate({cx+dx} {top}) rotate({angle})">'
            f'<rect x="-8" y="-20" width="16" height="40" rx="8" fill="url(#gloss)" '
            f'stroke="{NAVY}" stroke-width="4"/>'
            f'<rect x="-3.5" y="-15" width="5" height="14" rx="2.5" fill="#ffffff" opacity="0.6"/></g>'
        )
    return "".join(parts)


def highlight(x: float, y: float, rx: float, ry: float, rot: float = -30) -> str:
    return (f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="#ffffff" opacity="0.55" '
            f'transform="rotate({rot} {x} {y})"/>')


def svg(title: str, body: str, extra_defs: str = "") -> str:
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" '
        f'role="img" aria-labelledby="t"><title id="t">{title}</title>{defs(extra_defs)}{body}</svg>\n'
    )


def basketball() -> str:
    r = 92
    field = (f'<path d="M40 268 H600"/><path d="M200 268 A120 120 0 0 1 440 268"/>'
             f'<rect x="262" y="210" width="116" height="58"/>')
    ball = (
        f'<g filter="url(#lift)"><circle cx="{CX}" cy="{CY}" r="{r}" fill="url(#gloss)" '
        f'stroke="{NAVY}" stroke-width="7"/>'
        f'<g fill="none" stroke="{NAVY}" stroke-width="6" stroke-linecap="round">'
        f'<path d="M{CX} {CY-r} V{CY+r}"/><path d="M{CX-r} {CY} H{CX+r}"/>'
        f'<path d="M{CX-62} {CY-68} C{CX-22} {CY-30} {CX-22} {CY+30} {CX-62} {CY+68}"/>'
        f'<path d="M{CX+62} {CY-68} C{CX+22} {CY-30} {CX+22} {CY+30} {CX+62} {CY+68}"/></g>'
        f'{highlight(CX-38, CY-46, 30, 14)}</g>'
    )
    return svg("Basketball illustration in Latente's 3D style", panel(field) + sparks() + ball)


def american_football() -> str:
    field = "".join(f'<path d="M{x} 70 V275"/>' for x in range(80, 600, 80))
    body = (
        f'<g filter="url(#lift)" transform="rotate(-18 {CX} {CY})">'
        f'<path d="M{CX-150} {CY} C{CX-90} {CY-96} {CX+90} {CY-96} {CX+150} {CY} '
        f'C{CX+90} {CY+96} {CX-90} {CY+96} {CX-150} {CY} Z" fill="url(#gloss)" '
        f'stroke="{NAVY}" stroke-width="7" stroke-linejoin="round"/>'
        f'<path d="M{CX-112} {CY-34} C{CX-104} {CY-10} {CX-104} {CY+10} {CX-112} {CY+34}" '
        f'fill="none" stroke="#ffffff" stroke-width="8" stroke-linecap="round"/>'
        f'<path d="M{CX+112} {CY-34} C{CX+104} {CY-10} {CX+104} {CY+10} {CX+112} {CY+34}" '
        f'fill="none" stroke="#ffffff" stroke-width="8" stroke-linecap="round"/>'
        f'<rect x="{CX-62}" y="{CY-6}" width="124" height="12" rx="6" fill="#ffffff" '
        f'stroke="{NAVY}" stroke-width="3"/>'
        + "".join(f'<rect x="{CX+x-4}" y="{CY-20}" width="8" height="40" rx="4" fill="#ffffff" '
                  f'stroke="{NAVY}" stroke-width="3"/>' for x in (-44, -22, 0, 22, 44))
        + f'{highlight(CX-60, CY-44, 44, 12, -8)}</g>'
    )
    return svg("American football illustration in Latente's 3D style",
               panel(field) + sparks(top=34) + body)


def hockey() -> str:
    field = (f'<path d="M40 150 H600"/><circle cx="{CX}" cy="150" r="84"/>'
             f'<path d="M150 70 V275"/><path d="M490 70 V275"/>')
    stick = (
        f'<g filter="url(#lift)"><path d="M168 64 L292 214 Q304 228 324 228 L452 228 Q470 228 470 244 '
        f'Q470 258 452 258 L316 258 Q282 258 262 234 L136 82 Z" fill="url(#gloss)" '
        f'stroke="{NAVY}" stroke-width="7" stroke-linejoin="round"/>'
        f'<path d="M176 84 L278 206" stroke="#ffffff" stroke-width="6" stroke-linecap="round" opacity="0.55"/></g>'
    )
    puck = (
        f'<g filter="url(#lift)"><path d="M346 178 V206 A78 26 0 0 0 502 206 V178" fill="url(#navyGloss)" '
        f'stroke="{NAVY}" stroke-width="7" stroke-linejoin="round"/>'
        f'<ellipse cx="424" cy="178" rx="78" ry="26" fill="url(#gloss)" stroke="{NAVY}" stroke-width="7"/>'
        f'{highlight(398, 172, 30, 8, -4)}</g>'
    )
    return svg("Ice hockey stick and puck illustration in Latente's 3D style",
               panel(field) + sparks(cx=420, top=60) + stick + puck)


def baseball() -> str:
    r = 92
    field = (f'<path d="M{CX} 272 L{CX-150} 152 L{CX} 40 L{CX+150} 152 Z"/>'
             f'<path d="M60 272 H580"/>')
    stitches = "".join(
        f'<path d="M{x-7} {y-5} L{x+7} {y+5}" />' for x, y in (
            (CX-64, CY-60), (CX-52, CY-34), (CX-48, CY-6), (CX-50, CY+22), (CX-60, CY+50),
            (CX+64, CY-60), (CX+52, CY-34), (CX+48, CY-6), (CX+50, CY+22), (CX+60, CY+50)))
    ball = (
        f'<g filter="url(#lift)"><circle cx="{CX}" cy="{CY}" r="{r}" fill="url(#white)" '
        f'stroke="{NAVY}" stroke-width="7"/>'
        f'<g fill="none" stroke="{BLUE}" stroke-width="6" stroke-linecap="round">'
        f'<path d="M{CX-70} {CY-62} C{CX-38} {CY-24} {CX-38} {CY+24} {CX-70} {CY+62}"/>'
        f'<path d="M{CX+70} {CY-62} C{CX+38} {CY-24} {CX+38} {CY+24} {CX+70} {CY+62}"/></g>'
        f'<g stroke="{NAVY}" stroke-width="3.5" stroke-linecap="round">{stitches}</g>'
        f'{highlight(CX-34, CY-48, 28, 12)}</g>'
    )
    return svg("Baseball illustration in Latente's 3D style", panel(field) + sparks() + ball)


def soccer() -> str:
    r = 92
    field = (f'<path d="M{CX} 50 V275"/><circle cx="{CX}" cy="186" r="70"/>'
             f'<rect x="40" y="120" width="70" height="130"/><rect x="530" y="120" width="70" height="130"/>')

    def pentagon(cx: float, cy: float, size: float, rot: float = 0) -> str:
        import math
        pts = []
        for i in range(5):
            a = math.radians(rot - 90 + i * 72)
            pts.append(f"{cx + size*math.cos(a):.1f},{cy + size*math.sin(a):.1f}")
        return " ".join(pts)

    import math
    center = pentagon(CX, CY, 30)
    outer = []
    for i in range(5):
        a = math.radians(-90 + i * 72)
        px, py = CX + 78*math.cos(a), CY + 78*math.sin(a)
        outer.append(f'<polygon points="{pentagon(px, py, 28, 180 + i*72)}"/>')
    lines = []
    for i in range(5):
        a = math.radians(-90 + i * 72)
        lines.append(f'<path d="M{CX + 30*math.cos(a):.1f} {CY + 30*math.sin(a):.1f} '
                     f'L{CX + 54*math.cos(a):.1f} {CY + 54*math.sin(a):.1f}"/>')
        b = math.radians(-54 + i * 72)
        lines.append(f'<path d="M{CX + 56*math.cos(b):.1f} {CY + 56*math.sin(b):.1f} '
                     f'L{CX + 88*math.cos(b):.1f} {CY + 88*math.sin(b):.1f}"/>')
    clip = f'<clipPath id="ballClip"><circle cx="{CX}" cy="{CY}" r="{r-3}"/></clipPath>'
    ball = (
        f'<g filter="url(#lift)"><circle cx="{CX}" cy="{CY}" r="{r}" fill="url(#white)"/>'
        f'<g clip-path="url(#ballClip)"><g fill="none" stroke="#9fb8cc" stroke-width="3">{"".join(lines)}</g>'
        f'<g fill="url(#navyGloss)" stroke="{NAVY}" stroke-width="3" stroke-linejoin="round">'
        f'<polygon points="{center}" fill="url(#gloss)"/>{"".join(outer)}</g></g>'
        f'<circle cx="{CX}" cy="{CY}" r="{r}" fill="none" stroke="{NAVY}" stroke-width="7"/>'
        f'{highlight(CX-36, CY-50, 30, 12)}</g>'
    )
    return svg("Football (soccer) ball illustration in Latente's 3D style",
               panel(field) + sparks() + ball, clip)


def trophy() -> str:
    """A generic two-handled cup (not modelled on any competition's trophy)."""
    field = (f'<path d="M40 268 H600"/><circle cx="{CX}" cy="268" r="70"/>')
    cup = (
        f'<g filter="url(#lift)">'
        f'<path d="M{CX-58} 96 Q{CX-96} 100 {CX-90} 132 Q{CX-84} 160 {CX-50} 164" fill="none" '
        f'stroke="{NAVY}" stroke-width="14" stroke-linecap="round"/>'
        f'<path d="M{CX-58} 96 Q{CX-96} 100 {CX-90} 132 Q{CX-84} 160 {CX-50} 164" fill="none" '
        f'stroke="{BLUE}" stroke-width="7" stroke-linecap="round"/>'
        f'<path d="M{CX+58} 96 Q{CX+96} 100 {CX+90} 132 Q{CX+84} 160 {CX+50} 164" fill="none" '
        f'stroke="{NAVY}" stroke-width="14" stroke-linecap="round"/>'
        f'<path d="M{CX+58} 96 Q{CX+96} 100 {CX+90} 132 Q{CX+84} 160 {CX+50} 164" fill="none" '
        f'stroke="{BLUE}" stroke-width="7" stroke-linecap="round"/>'
        f'<path d="M{CX-70} 84 H{CX+70} Q{CX+66} 168 {CX+16} 186 V206 H{CX-16} V186 Q{CX-66} 168 {CX-70} 84 Z" '
        f'fill="url(#gloss)" stroke="{NAVY}" stroke-width="7" stroke-linejoin="round"/>'
        f'<rect x="{CX-44}" y="206" width="88" height="18" rx="6" fill="url(#gloss)" stroke="{NAVY}" stroke-width="6"/>'
        f'<rect x="{CX-62}" y="224" width="124" height="26" rx="8" fill="url(#navyGloss)" stroke="{NAVY}" stroke-width="6"/>'
        f'<ellipse cx="{CX}" cy="86" rx="68" ry="9" fill="{BLUE_LIGHT}" stroke="{NAVY}" stroke-width="5"/>'
        f'{highlight(CX-34, 122, 12, 30, 8)}</g>'
    )
    return svg("Generic trophy cup illustration in Latente's 3D style", panel(field) + sparks(top=36) + cup)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    art = {
        "basketball-3d.svg": basketball(),
        "american-football-3d.svg": american_football(),
        "hockey-3d.svg": hockey(),
        "baseball-3d.svg": baseball(),
        "soccer-3d.svg": soccer(),
        "trophy-3d.svg": trophy(),
    }
    for name, content in art.items():
        (OUT / name).write_text(content, encoding="utf-8")
        print("wrote", OUT / name)
    # Night "stadium" variants for the page banners.
    THEME["night"] = True
    night = {
        "basketball-night.svg": basketball(),
        "american-football-night.svg": american_football(),
        "hockey-night.svg": hockey(),
        "baseball-night.svg": baseball(),
        "soccer-night.svg": soccer(),
        "trophy-night.svg": trophy(),
    }
    for name, content in night.items():
        (OUT / name).write_text(content, encoding="utf-8")
        print("wrote", OUT / name)
    THEME["night"] = False


if __name__ == "__main__":
    main()
