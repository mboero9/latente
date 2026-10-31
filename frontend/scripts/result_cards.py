"""Render exact final-score cards from a verified Latente API snapshot. No publishing."""
import argparse
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

from PIL import Image, ImageDraw, ImageFont

ZONE = ZoneInfo('America/Argentina/Buenos_Aires')
ALIASES = {'Estudiantes de Rio Cuarto': 'Estudiantes de Río Cuarto',
           'Gimnasia L.P.': 'Gimnasia La Plata', 'Huracan': 'Huracán',
           'Sarmiento Junin': 'Sarmiento de Junín'}


def timestamp(value):
    dt = datetime.fromisoformat(value.replace('Z', '+00:00'))
    if dt.tzinfo is None:
        raise ValueError('Timezone required')
    return dt


def select(snapshot, day, now=None):
    now = now or datetime.now(timezone.utc)
    if snapshot.get('meta', {}).get('mode') != 'api':
        raise ValueError('Real API snapshot required')
    rows, seen = [], set()
    for row in snapshot.get('data', []):
        if row.get('status') not in ('FT', 'AET', 'PEN') or row.get('stale'):
            continue
        if row.get('league', {}).get('country') != 'Argentina':
            continue
        if type(row.get('id')) is not int or row['id'] in seen:
            continue
        if any(type(row.get(k)) is not int or row[k] < 0 for k in ('home_goals', 'away_goals')):
            continue
        if any(not row.get(k, {}).get('name') for k in ('home', 'away', 'league')):
            continue
        try:
            kickoff, updated = timestamp(row['kickoff']), timestamp(row['updated_at'])
        except (KeyError, ValueError, TypeError, AttributeError):
            continue
        if kickoff.astimezone(ZONE).date().isoformat() != day:
            continue
        if not 0 <= (now - kickoff).total_seconds() <= 30 * 3600:
            continue
        if not 0 <= (now - updated).total_seconds() <= 2 * 3600:
            continue
        if row['status'] == 'PEN':
            pen = row.get('score', {}).get('penalty') or {}
            if any(type(pen.get(k)) is not int or pen[k] < 0 for k in ('home', 'away')) or pen['home'] == pen['away']:
                continue
        rows.append(row)
        seen.add(row['id'])
    return sorted(rows, key=lambda r: (r['kickoff'], r['id']))


def font(size, bold=False):
    return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans' + ('-Bold' if bold else '') + '.ttf', size)


def fit(draw, text, max_width, size=34, minimum=23):
    for n in range(size, minimum - 1, -1):
        f = font(n, True)
        if draw.textlength(text, font=f) <= max_width:
            return f
    raise ValueError('Team name cannot fit legibly: ' + text)


def render(rows, day, logo, output, verified_at):
    if not 1 <= len(rows) <= 4:
        raise ValueError('One to four matches per card; paginate larger sets')
    im = Image.new('RGB', (1080, 1350))
    d = ImageDraw.Draw(im)
    for y in range(1350):
        d.line((0, y, 1080, y), fill=(7, 17 + y // 105, 31 + y // 70))
    for x in range(-900, 1500, 180):
        d.line((x, 1350, x + 1350, 0), fill='#102f43', width=2)
    d.rectangle((0, 0, 1080, 10), fill='#64dfff')
    d.text((64, 66), 'FÚTBOL ARGENTINO', font=font(27, True), fill='#84e4ff')
    d.text((60, 124), 'ASÍ TERMINARON', font=font(61, True), fill='white')
    date = datetime.fromisoformat(day).strftime('%d.%m.%Y')
    d.text((64, 211), date + '  /  RESULTADOS FINALES', font=font(24), fill='#b4cadb')
    mark = Image.open(logo).convert('RGBA')
    mark.thumbnail((150, 90), Image.Resampling.LANCZOS)
    im.paste(mark, (870 + (150 - mark.width)//2, 35), mark)
    start, gap = 295, 20
    height = (840 - gap * (len(rows) - 1)) // len(rows)
    for i, row in enumerate(rows):
        y = start + i * (height + gap)
        d.rounded_rectangle((58, y, 1022, y + height), radius=21, fill='#112c42', outline='#2e586f', width=2)
        d.rounded_rectangle((80, y + 18, 174, y + 47), radius=8, fill='#9ee7d0')
        d.text((96, y + 21), 'FINAL', font=font(17, True), fill='#082d2c')
        label = row['league']['name'].replace('Liga Profesional Argentina', 'LIGA PROFESIONAL')
        label += ' · ' + row.get('round', '').replace('Clausura - ', 'Clausura · F')
        d.text((193, y + 21), label, font=font(20), fill='#afc8d8')
        home = ALIASES.get(row['home']['name'], row['home']['name'])
        away = ALIASES.get(row['away']['name'], row['away']['name'])
        for name, center in [(home, 285), (away, 795)]:
            f = fit(d, name, 380)
            d.text((center, y + height // 2 + 7), name, font=f, fill='white', anchor='mm')
        d.text((540, y + height // 2 + 4), str(row['home_goals']) + '–' + str(row['away_goals']), font=font(66, True), fill='#fff2b8', anchor='mm')
        if row['status'] == 'PEN':
            pen = row['score']['penalty']
            note = f"Penales: {pen['home']}–{pen['away']}"
        else:
            note = 'Tras prórroga' if row['status'] == 'AET' else 'Tiempo reglamentario'
        d.text((540, y + height - 31), note, font=font(18), fill='#9bb9cb', anchor='mm')
    d.line((64, 1183, 1016, 1183), fill='#376078', width=2)
    d.text((64, 1210), 'LATENTE.CFD', font=font(33, True), fill='#81e3ff')
    d.text((64, 1266), 'Fuente: Latente / API-Football', font=font(21), fill='#c2d3e0')
    clock = timestamp(verified_at).astimezone(ZONE).strftime('%H:%M')
    d.text((1016, 1277), 'Corte ' + clock + ' ARG', anchor='rm', font=font(20), fill='#c2d3e0')
    im.save(output, 'JPEG', quality=93, optimize=True)


def main():
    p = argparse.ArgumentParser()
    for key in ('snapshot', 'date', 'logo', 'output'):
        p.add_argument('--' + key, required=True)
    args = p.parse_args()
    snapshot = json.loads(Path(args.snapshot).read_text())
    rows = select(snapshot, args.date)
    if not rows:
        raise ValueError('No confirmed final scores')
    render(rows, args.date, args.logo, args.output, snapshot['meta']['fetched_at'])
    print(json.dumps({'fixture_ids': [r['id'] for r in rows], 'sha256': hashlib.sha256(Path(args.output).read_bytes()).hexdigest()}))


if __name__ == '__main__':
    main()
