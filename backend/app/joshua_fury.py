"""Cardiff 11/12/26. Only publish structured facts from the event pages."""
import asyncio
import re
import json
from html import unescape
from datetime import datetime, timezone
from html.parser import HTMLParser
from time import monotonic

import httpx

CBS = ("https://www.cbssports.com/boxing/news/tyson-fury-vs-anthony-joshua-"
       "live-updates-results-undercard-scorecard/live/")
REPORT = "https://www.mmafighting.com/boxing/525571/tyson-fury-vs-anthony-joshua-live-round-by-round-updates"
GUARDIAN = "https://www.theguardian.com/sport/live/2026/dec/11/tyson-fury-v-anthony-joshua-heavyweight-boxing-updates-live"
BROADCAST = "https://www.netflix.com/tudum/features/tyson-fury-anthony-joshua-full-fight-card-results-winners"
START = datetime(2026, 12, 11, 23, tzinfo=timezone.utc)
END = datetime(2026, 12, 12, 9, tzinfo=timezone.utc)


class _Blocks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows = []
        self.tag = None
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag in ("h1", "h2", "h3", "h4", "p", "li"):
            self.tag, self.parts = tag, []
        if tag == "br":
            self.parts.append(" ")

    def handle_data(self, data):
        if self.tag:
            self.parts.append(data)

    def handle_endtag(self, tag):
        if tag == self.tag:
            self.rows.append((tag, " ".join("".join(self.parts).split())))
            self.tag = None


def _event_rows(html):
    doc = _Blocks()
    doc.feed(html)
    if any(tag == "h1" and "fury" in line.lower() and "joshua" in line.lower()
           for tag, line in doc.rows):
        return doc.rows
    return []


def report(html):
    """Pre-written empty round headings do not mean the bell has rung."""
    current, rounds, valid = None, {}, False
    for tag, line in _event_rows(html):
        if tag.startswith("h"):
            match = re.fullmatch(r"Round\s+([1-9]|1[0-2])\s*[:.]?", line, re.I)
            current = int(match[1]) if match else None
            valid |= current is not None
        elif (current and tag == "p" and len(line) > 12
              and re.search(r"\b(?:Joshua|Fury|AJ|Tyson|Anthony)\b", line, re.I)):
            entry = rounds.setdefault(current, {"number": current})
            # Keep this journalist's card separate from the official result.
            score = re.search(r"MMA Fighting scores (?:the round|it)\s*:?\s*10\s*[-–—]\s*([6789])"
                              r"[, ]+\b(Joshua|Fury|AJ)\b", line, re.I)
            if score:
                low = int(score[1])
                entry["score"] = [low, 10] if score[2].lower() == "fury" else [10, low]
    # A non-empty later section on its own can be footer or unrelated text.
    if not valid:
        return None
    return _sequence(rounds)


def _sequence(rounds):
    confirmed = []
    for i in range(1, 13):
        if i not in rounds:
            break
        confirmed.append(rounds[i])
    return confirmed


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


def cbs_report(doc):
    """Keep the CBS card in Joshua/Fury order. Ignore the other bouts in the same live blog."""
    scores = scorecard(doc)
    for article in articles(doc):
        if article.get("@type") != "LiveBlogPosting":
            continue
        for post in article.get("liveBlogUpdate") or []:
            if not isinstance(post, dict):
                continue
            title = plain(str(post.get("headline", "")))
            if not re.search(r"\b(?:Fury vs\.? (?:Anthony )?Joshua|Joshua vs\.? (?:Tyson )?Fury)\b", title, re.I):
                continue
            match = re.search(r"\bRound (1[0-2]|[1-9])\s*[:–-]\s*10\s*[-–]\s*([6-9])"
                              r"\s+(?:Anthony |Tyson )?(Joshua|Fury)\b", title, re.I)
            if match:
                if scores is None:
                    scores = {}
                n, pts = int(match[1]), int(match[2])
                scores.setdefault(n, (10, pts) if match[3].lower() == "joshua" else (pts, 10))
    if scores is None:
        return None
    return _sequence({n: {"number": n, "score": list(pair)} for n, pair in scores.items()})


def guardian_report(html):
    # The rest of the card shares this live blog. Require both specific names
    # in the score, as well as the round number in a heading.
    current, rounds = None, {}
    for tag, line in _event_rows(html):
        if tag.startswith("h") or (tag == "p" and line.lower().startswith("round ")):
            heading = re.fullmatch(r"Round\s+([1-9]|1[0-2])\s*[:.]?", line, re.I)
            if heading:
                current = int(heading[1])
            elif tag.startswith("h"):
                current = None
        elif current and tag == "p":
            match = re.search(r"Guardian.s unofficial score:\s*(Fury|Joshua)\s+"
                              r"(10|[6-9])\s*[-–—]\s*(10|[6-9])\s+(Fury|Joshua)\b", line, re.I)
            if match and match[1].lower() != match[4].lower():
                pair = [int(match[2]), int(match[3])]
                rounds[current] = {"number": current, "score": pair if match[1].lower() == "joshua" else pair[::-1]}
    return _sequence(rounds)


def broadcast(html):
    rows = _event_rows(html)
    if not rows:
        return {}
    info = {"stage": "card"}
    for tag, line in rows:
        if tag not in ("p", "li", "h2", "h3", "h4"):
            continue
        if re.search(r"\b(?:CURRENTLY (?:LIVE|ONGOING)|LIVE NOW|NOW LIVE|IN PROGRESS)\b", line, re.I):
            if "Wilder" in line and "Bakole" in line:
                info["stage"] = "co_main"
            elif "Fury" in line and "Joshua" in line:
                info["stage"] = "main"
        win = re.match(r"^(?:Tyson )?(Fury) (?:defeated|def\.|beats|beat) (?:Anthony )?Joshua\b"
                       r"|^(?:Anthony )?(Joshua) (?:defeated|def\.|beats|beat) (?:Tyson )?Fury\b", line, re.I)
        if win:
            result = {"stage": "final", "winner": (win[1] or win[2]).title()}
            for pattern, method in [(r"\btko\b|technical knockout", "KOT"),
                                    (r"\bko\b|\bknockout\b", "KO"),
                                    (r"unanimous decision", "decisión unánime"),
                                    (r"split decision", "decisión dividida"),
                                    (r"majority decision", "decisión mayoritaria"),
                                    (r"\bdecision\b", "decisión")]:
                if re.search(pattern, line, re.I):
                    result["method"] = method
                    break
            return result
        if re.search(r"^(?:Tyson )?Fury (?:and|vs\.?) (?:Anthony )?Joshua (?:fought to|ended in) a (?:\w+ )?draw\b", line, re.I):
            return {"stage": "final", "winner": "Empate"}
    return info


async def _download(client, url):
    try:
        async with asyncio.timeout(6), client.stream("GET", url) as response:
            response.raise_for_status()
            data = bytearray()
            async for chunk in response.aiter_bytes():
                if len(data) + len(chunk) > 4_000_000:
                    return ""
                data.extend(chunk)
            return data.decode("utf-8", errors="replace")
    except (httpx.HTTPError, TimeoutError):
        return ""


_lock = asyncio.Lock()
_expires = 0.0
_last = {}


def best_card(cbs, mma, guardian, previous):
    # Never combine two reporters' points. Prefer a complete card in a tie.
    candidates = [("CBS Sports", cbs), ("MMA Fighting", mma), ("The Guardian", guardian or None)]
    source, rounds = max(candidates, key=lambda item: (
        item[1] is not None, len(item[1] or []), sum("score" in r for r in item[1] or [])))
    prior = previous.get("rounds", [])
    missing = rounds is None or len(rounds) < len(prior)
    if not missing and len(prior) == len(rounds):
        missing = sum("score" in r for r in prior) > sum("score" in r for r in rounds)
    if missing:
        return previous.get("source", "MMA Fighting"), prior, True
    return source, rounds, False


async def scoreboard():
    global _last, _expires
    now = datetime.now(timezone.utc)
    if not START <= now < END:
        return {"stage": "closed", "rounds": []}
    async with _lock:
        if _expires > monotonic():
            return _last
        async with httpx.AsyncClient(timeout=4, headers={
                "User-Agent": "Latente/1.0 (+https://latente.ar/)", "Accept-Encoding": "gzip",
                "Accept-Language": "en-US"}) as client:
            blog, card, alternate, cbs = await asyncio.gather(
                _download(client, REPORT), _download(client, BROADCAST), _download(client, GUARDIAN),
                _download(client, CBS))
        info = broadcast(card)
        source, confirmed, missing = best_card(cbs_report(cbs), report(blog), guardian_report(alternate), _last)
        stale = missing and (bool(confirmed) or info.get("stage") not in ("co_main", "main"))
        if _last.get("stage") == "final" and info.get("stage") != "final":
            info = {k: _last[k] for k in ("stage", "winner", "method") if k in _last}
        if confirmed and info.get("stage") != "final":
            info = {"stage": "rounds"}
        _last = {
            "stage": "unknown", **info, "rounds": confirmed,
            "stale": stale, "source": source,
            "checked_at": _last.get("checked_at") if stale else now.isoformat(),
        }
        _expires = monotonic() + (300 if info.get("stage") == "final" and confirmed else 22)
        return _last
