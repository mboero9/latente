import test from "node:test";
import assert from "node:assert/strict";
import { showUfcDaily, ufcDailyIsLive, UFC_QATAR_FEATURE as feature } from "../src/ufc-daily-model.ts";
const now=Date.parse("2026-11-21T16:00:00Z");
const status=(state="pre",completed=false)=>({id:feature.fightId,state,completed,updated_at:new Date(now).toISOString()});

test("the UFC replaces NBA on the requested Argentina day only",()=>{
  assert.equal(showUfcDaily(Date.parse("2026-11-21T02:59:59Z")),false);
  assert.equal(showUfcDaily(Date.parse("2026-11-21T03:00:00Z")),true);
  assert.equal(showUfcDaily(now,status()),true);
  assert.equal(showUfcDaily(Date.parse("2026-11-22T03:00:00Z")),false);
  assert.equal(showUfcDaily(NaN),false);
});

test("confirmed completion or cancellation restores the NBA or agenda fallback",()=>{
  assert.equal(showUfcDaily(now,status("post",true)),false);
  assert.equal(showUfcDaily(now,status("cancelled",true)),false);
  assert.equal(showUfcDaily(now,{...status("post",true),id:"another-fight"}),true);
});

test("only fresh provider-confirmed live status can display EN VIVO",()=>{
  assert.equal(ufcDailyIsLive(now,status("in")),true);
  assert.equal(ufcDailyIsLive(now,status()),false);
  assert.equal(ufcDailyIsLive(now+91_000,status("in")),false);
  assert.equal(ufcDailyIsLive(now),false);
  assert.equal(ufcDailyIsLive(now,status("post",true)),false);
});

test("official program times use Argentine time, not the approximate bout time",()=>{
  const time=value=>new Intl.DateTimeFormat("en-GB",{timeZone:"America/Argentina/Buenos_Aires",hour:"2-digit",minute:"2-digit"}).format(new Date(value));
  assert.equal(time(feature.prelimsAt),"12:00");
  assert.equal(time(feature.mainCardAt),"15:00");
});
