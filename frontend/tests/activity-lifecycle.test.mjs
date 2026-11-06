import { test } from "node:test";
import assert from "node:assert/strict";
import { activityPhase, freshActivitySnapshot } from "../src/activity-lifecycle.ts";
import { isNationsLiveMatch } from "../src/nations-featured-match.ts";

const session={
  kind:"race",
  start_at:"2026-11-01T20:00:00+00:00",
  end_at:"2026-11-01T22:00:00+00:00",
  status:"scheduled_window",
};
const at=value=>Date.parse(value);

test("a scheduled activity activates at start and automatically ends at end",()=>{
  assert.equal(activityPhase(session,at("2026-11-01T19:59:59Z")),"upcoming");
  assert.equal(activityPhase(session,at("2026-11-01T20:00:00Z")),"active");
  assert.equal(activityPhase(session,at("2026-11-01T21:30:00Z")),"active");
  assert.equal(activityPhase(session,at("2026-11-01T22:00:00Z")),"finished");
  // A stale provider LIVE flag must never revive a completed session.
  assert.equal(activityPhase(session,at("2026-11-02T03:00:00Z")),"finished");
});

test("official finish immediately removes the event before the planned end",()=>{
  assert.equal(activityPhase(session,at("2026-11-01T20:40:00Z"),true),"finished");
  assert.equal(activityPhase({...session,status:"finished_window"},at("2026-11-01T20:40:00Z")),"finished");
});

test("bad, stale and missing schedule data cannot promote unrelated sports",()=>{
  assert.equal(activityPhase(undefined,Date.now()),"unknown");
  assert.equal(activityPhase({start_at:"not-a-date",end_at:session.end_at},Date.now()),"unknown");
  assert.equal(activityPhase({start_at:session.end_at,end_at:session.start_at},Date.now()),"unknown");
  assert.equal(activityPhase(session,NaN),"unknown");
  // Shared policy works with other event kinds (MotoGP, etc.).
  assert.equal(activityPhase({...session,kind:"motogp"},at("2026-11-01T21:00:00Z")),"active");
});

test("old live snapshots are not presented as current timing",()=>{
  const now=at("2026-11-01T21:00:00Z");
  assert.equal(freshActivitySnapshot("2026-11-01T20:55:00Z",now),true);
  assert.equal(freshActivitySnapshot("2026-11-01T20:40:00Z",now),false);
  assert.equal(freshActivitySnapshot(null,now),false);
  assert.equal(freshActivitySnapshot("2026-11-01T21:05:00Z",now),false);
});

test("Nations Championship Home shows only active matches and hides finals", () => {
  const fixture = status => ({ status, kickoff: "2026-11-06T20:10:00Z" });
  assert.equal(isNationsLiveMatch(fixture("scheduled"), at("2026-11-06T20:11:00Z")), false);
  assert.equal(isNationsLiveMatch(fixture("live"), at("2026-11-06T20:11:00Z")), true);
  assert.equal(isNationsLiveMatch(fixture("half-time"), at("2026-11-06T20:50:00Z")), true);
  assert.equal(isNationsLiveMatch(fixture("final"), at("2026-11-06T22:00:00Z")), false);
  assert.equal(isNationsLiveMatch(fixture("live"), at("2026-11-07T00:10:00Z")), false);
});
