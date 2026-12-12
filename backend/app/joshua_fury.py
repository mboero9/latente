"""Cardiff, 11 Dec 2026. Only round facts and reported results, never a clock model."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from html import unescape
import json
import re
import threading
import time

import httpx

START = datetime(2026, 12, 11, 20, tzinfo=timezone.utc)
END = datetime(2026, 12, 12, 6, tzinfo=timezone.utc)
CBS = ("https://www.cbssports.com/boxing/news/tyson-fury-vs-anthony-joshua-"
       "live-updates-results-undercard-scorecard/live/")
MMA = "https://www.mmafighting.com/boxing/525571/tyson-fury-vs-anthony-joshua-live-round-by-round-updates"
NETFLIX = "https://www.netflix.com/tudum/features/tyson-fury-anthony-joshua-full-fight-card-results-winners"
_lock = threading.Lock()
_cache = {"until": 0., "data": None}


def plain(raw):
    return " ".join(unescape(re.sub(r"<[^>]*>", " ", raw)).split())


def articles(doc):
    for raw in re.findall(r'<script\b[^>]*application/ld\+json[^>]*>(.*?)</script>', doc, re.I | re.S):
        try:
            obj = json.loads(raw)
        except (ValueError, RecursionError):
            continue
        if isinstance(obj, dict) and all(name in str(obj.get("headline")) for name in ("Fury", "Joshua")):
            yield obj


def scorecard(doc):
    # Match the exact header and both rows. Do not infer points from totals.
    scores = {}
    for table in re.findall(r"<table\b[^>]*>(.*?)</table>", doc, re.S | re.I):
        rows = [[plain(cell) for cell in re.findall(r"<t[dh]\b[^>]*>(.*?)</t[dh]>", row, re.S | re.I)]
                for row in re.findall(r"<tr\b[^>]*>(.*?)</tr>", table, re.S | re.I)]
        if not rows or rows[0][:13] != ["Round", *map(str, range(1, 13))]:
            continue
        by_name = {row[0].split()[-1]: row[1:13] for row in rows[1:] if len(row) >= 13 and row[0]}
        if not {"Joshua", "Fury"} <= by_name.keys():
            continue
        for n, pair in enumerate(zip(by_name["Joshua"], by_name["Fury"]), 1):
            if all(re.fullmatch(r"[1-9]|10", s) for s in pair):
                scores[n] = tuple(map(int, pair))
        return scores


def outcome(text):
    win = re.search(r"\b(Joshua|Fury)\s+(?:def\.?|defeats?|defeated|beat|beats)\s+"
                    r"(?:(?:Anthony|Tyson)\s+)?(Fury|Joshua)\b", text, re.I)
    if win and win[1].lower() != win[2].lower():
        tail = text[win.end():win.end()+100].split("Martin Bakole")[0].split("Deontay Wilder")[0]
        method = re.search(r"\b(TKO|KO|knockout|decision|stoppage|disqualification)\b", tail, re.I)
        return {"winner": win[1].title(), "method": method[1].lower() if method else None}
    if re.search(r"\b(?:Fury|Joshua)\b.{0,24}\b(?:Fury|Joshua)\b.{0,20}\b(?:fight to a|ends? in a|ruled a) (?:split |majority )?draw\b", text, re.I):
        return {"winner": "draw", "method": None}


def parse_cbs(doc):
    scores = scorecard(doc)
    final = None
    reported = set(scores or {})
    for article in articles(doc):
        if article.get("@type") != "LiveBlogPosting":
            continue
        scores = scores or {}
        for post in article.get("liveBlogUpdate") or []:
            if not isinstance(post, dict):
                continue
            title = plain(str(post.get("headline", "")))
            # Undercard reports live in this same feed. Both surnames must be in the matchup.
            if not re.search(r"\b(?:Fury vs\.? (?:Anthony )?Joshua|Joshua vs\.? (?:Tyson )?Fury)\b", title, re.I):
                if re.match(r"^(?:Official )?Result\b", title, re.I):
                    final = final or outcome(title)
                continue
            match = re.search(r"\bRound (1[0-2]|[1-9])\b", title, re.I)
            if match:
                n = int(match[1])
                reported.add(n)
                pair = re.match(r"\s*[:–-]\s*10\s*[-–]\s*([6-9])\s+(?:Anthony |Tyson )?(Joshua|Fury)\b",
                                title[match.end():], re.I)
                if pair:
                    pts = int(pair[1])
                    scores.setdefault(n, (10, pts) if pair[2].lower() == "joshua" else (pts, 10))
            final = final or outcome(title)
        card = str(article.get("articleBody") or "").split("fight card, results")[-1]
        final = final or outcome(card.split("scorecardRound")[0][-900:])
    return scores, reported, final


def parse_mma(doc):
    # The preview already contains twelve empty headings. Those aren't rounds.
    for article in articles(doc):
        body = article.get("articleBody")
        if not isinstance(body, str) or "/525571/" not in str(article.get("url")):
            continue
        parts = re.split(r"(?im)^\s*Round\s+(1[0-2]|[1-9])\s*[:–-]", body)
        seen = {int(n) for n, text in zip(parts[1::2], parts[2::2])
                if len(text.strip()) > 25 and re.search(r"\b(?:Fury|Joshua|AJ)\b", text)}
        return seen, outcome(body[body.find("Round 1:"):]) if seen else None
    return set(), None


def parse_netflix(doc):
    # The main card and the main fight are different. Match only this pairing.
    text = plain(re.sub(r"<(script|style)\b[^>]*>.*?</\1>", "", doc, flags=re.S | re.I))
    live = re.search(r"CURRENTLY LIVE ON NETFLIX\s*:\s*(?:Tyson Fury.{0,60}vs\.? Anthony Joshua|"
                     r"Anthony Joshua.{0,60}vs\.? Tyson Fury)", text, re.I)
    return bool(live), outcome(text)


def read_source(url):
    try:
        with httpx.stream("GET", url, timeout=httpx.Timeout(8, connect=4), trust_env=False, follow_redirects=False,
                          headers={"Accept-Language": "en-US", "Accept-Encoding": "gzip",
                                   "User-Agent": "Latente/1.0 (+https://latente.ar/)"}) as response:
            response.raise_for_status()
            data = bytearray()
            for chunk in response.iter_bytes():
                if len(data) + len(chunk) > 2_500_000:
                    return ""
                data.extend(chunk)
            return data.decode("utf-8", errors="replace")
    except httpx.HTTPError:
        return ""


def coverage(now=None, fetch=read_source):
    now = now or datetime.now(timezone.utc)
    if not START <= now < END:
        return {"state": "expired", "rounds": []}
    with _lock:
        before = _cache["data"]
        if before and time.monotonic() < _cache["until"]:
            return before
        with ThreadPoolExecutor(max_workers=3) as pool:
            cbs, mma, netflix = pool.map(fetch, (CBS, MMA, NETFLIX))
        scores, reports, cbs_end = parse_cbs(cbs)
        extra, mma_end = parse_mma(mma)
        on_air, official = parse_netflix(netflix)
        previous = before or {}
        final = official or previous.get("result") or cbs_end or mma_end
        records = {item["number"]: item for item in previous.get("rounds", [])}
        for n in reports | extra:
            if n in (scores or {}) or n not in records:
                joshua, fury = (scores or {}).get(n, (None, None))
                records[n] = {"number": n, "joshua": joshua, "fury": fury,
                              "source": "cbs" if n in reports else "mma"}
        if final:
            state = "final"
        elif scores is None and not extra and not on_air:
            state = "unavailable"
        elif records:
            state = "reported"
        else:
            state = "on_air" if on_air else "waiting"
        origin = ("netflix" if official else previous.get("result_source")
                  or ("cbs" if cbs_end else "mma" if mma_end else None))
        data = {"state": state, "rounds": [records[k] for k in sorted(records)],
                "result": final, "result_source": origin,
                "checked_at": now.isoformat(), "scorecard_available": scores is not None}
        _cache.update(data=data, until=time.monotonic() + (180 if final else 30))
        return data
