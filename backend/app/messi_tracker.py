"""Messi MLS goals from confirmed provider snapshots, never fabricated totals.

Official league scorer rows and individually verified match event subtotals
are kept separate; they can overlap and are not a verified career aggregate.
No external provider requests are made by visitors or this module.
"""
import re
import unicodedata
from sqlalchemy import select, and_
from .models import Fixture, FixtureDetails, Scorer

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
    return {
        "season":season,
        "competition":"Major League Soccer",
        "official_goals":record.goals if record else None,
        "official_updated_at":record.updated_at if record else None,
        "verified_event_goals":subtotal if fixtures else None,
        "fixtures_checked":len(fixtures),
        "complete":False,
        "data_source":"API-Football /players/topscorers y /fixtures.events almacenados",
    }
