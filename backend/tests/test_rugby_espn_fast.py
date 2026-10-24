"""Bounded ESPN short-window import preserves earlier season results."""
from datetime import datetime,timezone,timedelta
from types import SimpleNamespace
from app import rugby_api


def test_espn_nearby_refresh_merges_existing_fixtures_and_keeps_finished(monkeypatch):
    now=datetime(2026,10,24,18,0,tzinfo=timezone.utc)
    snapshots={}
    existing={"id":"done","date":"2026-10-22T18:00:00Z",
              "home":"Team A","away":"Team B","completed":True,"status":"FT"}
    snapshots[("espn_games","premiership:2026")]=SimpleNamespace(
        data=[existing,{"id":"soon","date":"2026-10-26T18:00:00Z","home":"Team C",
                       "away":"Team D","completed":False,"status":"Scheduled"}],updated_at=now-timedelta(days=2))
    def get(kind,ref):
        return snapshots.get((kind,ref))
    def save(kind,ref,rows,count,note=""):
        snapshots[(kind,ref)]=SimpleNamespace(data=rows,updated_at=now)
    monkeypatch.setattr(rugby_api,"_snapshot",get)
    monkeypatch.setattr(rugby_api,"_write",save)
    monkeypatch.setattr(rugby_api,"_fresh",
                        lambda snap,ttl: bool(snap and snap.updated_at+ttl>now))
    seen=[]
    def fetch(slug,first,last):
        seen.append((slug,first,last))
        return [
          {"id":"soon","date":"2026-10-26T18:00:00Z","home":"Team C",
           "away":"Team D","completed":False,"status":"Scheduled"},
          {**existing,"completed":False,"status":"Scheduled"},
        ]
    result=rugby_api.sync_espn_active_once(max_leagues=1,fetch=fetch,now=now)
    assert result["attempted"] and len(seen)==1
    slug=seen[0][0]
    assert slug=="premiership"
    combined=snapshots[("espn_games",f"{slug}:2026")].data
    assert {g["id"] for g in combined}=={"done","soon"}
    assert next(g for g in combined if g["id"]=="done")["completed"] is True
    assert (snapshots[("espn_fast_probe",f"{slug}:2026")].updated_at)==now
    result2=rugby_api.sync_espn_active_once(max_leagues=1,fetch=fetch,now=now)
    # The scheduler is free to move on to the next due league.
    assert [s for s,_,_ in seen].count(slug)==1
