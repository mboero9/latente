import { test } from "node:test";
import assert from "node:assert/strict";
import { activeF1HomeSession } from "../src/f1-home-session.ts";

const now=Date.parse("2026-11-21T01:00:00Z");
const feed=(session="3rd Practice")=>({
  active:true, session, state:"LIVE", updated_at:new Date(now).toISOString(),
  refresh_seconds:300, drivers:[{rank:1,driver:"George Russell"}],
  weekend:{session:{kind:"race",start_at:"2026-11-22T04:00:00Z",end_at:"2026-11-22T06:00:00Z",status:"upcoming"}},
});

test("practice, qualifying and race are promoted independently of an upcoming race calendar",()=>{
  for (const [session,kind] of [["1st Practice","practice"],["3rd Practice","practice"],["1st Qualifying","qualifying"],["Race","race"],["Sprint","race"]]) {
    assert.equal(activeF1HomeSession(feed(session),now),kind);
  }
});

test("each session is removed when the provider ends it, including early finishes",()=>{
  for (const session of ["1st Practice","1st Qualifying","Race"]) {
    assert.equal(activeF1HomeSession({...feed(session),active:false},now),null);
    for (const state of ["FINISHED","COMPLETED","ENDED","CANCELLED","POST"]) {
      assert.equal(activeF1HomeSession({...feed(session),state},now),null);
    }
  }
  assert.equal(activeF1HomeSession({...feed("Race"),race_finished:true},now),null);
});

test("cached timing expires without another API response, then a fresh next session returns",()=>{
  assert.equal(activeF1HomeSession(feed(),now+331_000),null);
  assert.equal(activeF1HomeSession({...feed(),active:false},now),null);
  assert.equal(activeF1HomeSession({...feed("Qualifying"),updated_at:new Date(now+3600_000).toISOString()},now+3600_000),"qualifying");
});

test("matching schedule ends the takeover even if the provider still says LIVE",()=>{
  const data=feed("Race");
  data.weekend.session={kind:"race",start_at:"2026-11-21T00:00:00Z",end_at:"2026-11-21T01:00:00Z",status:"scheduled_window"};
  assert.equal(activeF1HomeSession(data,now-1),"race");
  assert.equal(activeF1HomeSession(data,now),null);
});

test("idle, empty, invalid and stale feeds never promote a grid or old results",()=>{
  for (const data of [null,undefined,{}, {...feed(),drivers:[]},{...feed(),updated_at:"invalid"},{...feed(),session:"unknown"}]) {
    assert.equal(activeF1HomeSession(data,now),null);
  }
  assert.equal(activeF1HomeSession({...feed(),weekend:null},now),"practice");
});
