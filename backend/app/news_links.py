"""Links to publisher articles that Latente may show as external headlines.

Only the headline, the publisher and the link are shown. Publisher photos are
not fetched, resized or served: Latente has no licence to republish them.
"""
from __future__ import annotations

from urllib.parse import urlsplit

ARTICLE_HOSTS = frozenset({
    "www.bbc.co.uk", "www.bbc.com", "www.espn.com",
    "www.espn.co.uk", "www.espn.in",
    "thehockeynews.com", "www.thehockeynews.com",
    "www.formula1.com", "www.motogp.com", "www.nfl.com", "www.nhl.com",
    "www.mlb.com", "www.wnba.com", "www.nba.com", "www.world.rugby",
    "www.fiba.basketball", "www.pgatour.com", "www.icc-cricket.com",
    "www.ufc.com", "www.afl.com.au", "www.cahockey.org.ar",
    "www.ihf.info", "www.fivb.com", "bwfbadminton.com",
    "www.pokernews.com", "www.mmafighting.com", "www.boxingscene.com",
    "en.volleyballworld.com", "www.ole.com.ar", "ge.globo.com", "www.theguardian.com",
    "www.skysports.com", "www.nytimes.com", "www.autosport.com",
    "www.reuters.com", "www.cbssports.com",
    "es.motorsport.com", "www.motorsport.com", "es.pokernews.com",
})


def _public_https(value: str, hosts: frozenset[str]) -> bool:
    try:
        p = urlsplit(value)
        if p.scheme != "https" or not p.hostname or p.port not in (None, 443):
            return False
        if p.username or p.password or not p.hostname.isascii() or len(value) > 1800:
            return False
        return p.hostname.lower().rstrip(".") in hosts
    except ValueError:
        return False


def _article_url(value: str) -> bool:
    if not _public_https(value, ARTICLE_HOSTS):
        return False
    path = urlsplit(value).path.strip("/")
    # Only a specific article, not a media homepage or feed.
    return len(path) > 24 and "/" in path and not path.endswith((
        "/latest-news", "/news/latest", "/media-center/news", "/news"
    ))
