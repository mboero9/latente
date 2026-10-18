"""Messi MLS goals from confirmed provider snapshots, never fabricated totals.

Official league scorer rows and individually verified match event subtotals
are kept separate; they can overlap and are not a verified career aggregate.
No external provider requests are made by visitors or this module.
"""
import re
import unicodedata
from sqlalchemy import select, and_
from datetime import datetime, timezone
from .models import Fixture, FixtureDetails, Scorer

# Independently checked historical baseline, dated not real time:
# 934 career and 23 MLS goals before the 17 Oct 2026 brace against Atlanta.
# Two verified goals => 936 career, 25 MLS. Never add an older fixture again.
MESSI_MLS_VERIFIED_MINIMUM_2026 = 25
MESSI_CAREER_VERIFIED_MINIMUM_2026 = 936
MESSI_VERIFIED_AS_OF = "2026-10-17"
MESSI_VERIFIED_SOURCE = "https://as.com/us/futbol/lionel-messi-firma-un-doblete-y-guia-la-victoria-del-inter-miami-ante-atlanta-united-f202610-n/"
POST_ATLANTA_CUTOFF = datetime(2026, 10, 18, 3, 0, tzinfo=timezone.utc)


def normalize(value):
    text="".join(c for c in unicodedata.normalize("NFKD",str(value or "")).casefold()
                 if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+"," ",text).strip()

def is_messi(name):
    return normalize(name) in ("lionel messi","l messi","messi","lionel andres messi")

def event_subtotal(events):
    goals=0
    for row in events or []:
        if not isinstance(row,dict) or normalize(row.get("type"))!="goal":
            continue
        if not is_messi(row.get("player")):
            continue
        detail=normalize(row.get("detail"))
        if any(v in detail for v in ("own goal","missed","disallow","cancel","annul","no goal")):
            continue
        goals+=1
    return goals

def verified_post_atlanta_goals(db,source,season):
    """Later FINISHED games only, from checked event records (may be partial)."""
    rows=db.execute(select(Fixture,FixtureDetails).join(
        FixtureDetails,and_(FixtureDetails.source==Fixture.source,
                            FixtureDetails.fixture_id==Fixture.id)
    ).where(Fixture.source==source,Fixture.league_id==253,
            Fixture.season==season,Fixture.kickoff>=POST_ATLANTA_CUTOFF,
            Fixture.status.in_(("FT","AET","PEN")),
            FixtureDetails.events_checked_at.is_not(None))).all()
    return sum(event_subtotal(details.events) for _,details in rows)

def messi_mls_goals(db,source,season):
    candidates=[row for row in db.scalars(select(Scorer).where(
        Scorer.source==source, Scorer.league_id==253,Scorer.season==season,
    )) if is_messi(row.name)]
    # Never sum duplicated rows for the same footballer on a single competition.
    record=max(candidates,key=lambda r:r.goals) if candidates else None
    fixtures=db.execute(select(Fixture,FixtureDetails).join(
        FixtureDetails,and_(
            FixtureDetails.source==Fixture.source,
            FixtureDetails.fixture_id==Fixture.id,
        )).where(
            Fixture.source==source,Fixture.league_id==253,
            Fixture.season==season,FixtureDetails.events_checked_at.is_not(None),
        )).all()
    subtotal=sum(event_subtotal(snapshot.events) for _,snapshot in fixtures)
    additional=verified_post_atlanta_goals(db,source,season) if season==2026 else 0
    reported=(MESSI_MLS_VERIFIED_MINIMUM_2026+additional) if season==2026 else None
    best_known=(max(record.goals if record else 0,reported) if reported is not None
                else (record.goals if record else None))
    return {
        "season":season,
        "competition":"Major League Soccer",
        "official_goals":record.goals if record else None,
        "official_updated_at":record.updated_at if record else None,
        "best_known_goals":best_known,
        "reported_goals":reported,
        "reported_as_of":MESSI_VERIFIED_AS_OF if season==2026 else None,
        "reported_source":MESSI_VERIFIED_SOURCE if season==2026 else None,
        "post_verified_goals":additional,
        "career_best_known":(MESSI_CAREER_VERIFIED_MINIMUM_2026+additional) if season==2026 else None,
        "verified_event_goals":subtotal if fixtures else None,
        "fixtures_checked":len(fixtures),
        "complete":False,
        "data_source":"API-Football /players/topscorers y /fixtures.events almacenados",
    }
