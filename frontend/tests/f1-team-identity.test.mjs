import {test} from "node:test";
import assert from "node:assert/strict";
import {canonicalF1TeamKey,F1_TEAM_LOGO_FILES} from "../src/f1-team-identity.ts";

test("API-Sports qualifying team names resolve to current constructor logos",()=>{
  const teams={"Scuderia Ferrari":"ferrari.png","Mercedes-AMG Petronas":"mercedes.png",
    "McLaren Racing":"mclaren.png","Red Bull Racing":"red-bull.svg","Racing Bulls":"racing-bulls.svg"};
  for(const [name,file] of Object.entries(teams))assert.equal(F1_TEAM_LOGO_FILES[canonicalF1TeamKey(name)],file,name);
});

test("ESPN manufacturer names and sponsor variants share all eleven identities",()=>{
  const variants=[
    ["Ferrari","Scuderia Ferrari HP"],["Mercedes","Mercedes-AMG Petronas F1 Team"],
    ["McLaren","McLaren F1 Team"],["Red Bull","Oracle Red Bull Racing"],
    ["Racing Bulls","Visa Cash App Racing Bulls F1 Team"],["Alpine","BWT Alpine F1 Team"],
    ["Haas","MoneyGram Haas F1 Team"],["Williams","Atlassian Williams Racing"],
    ["Aston Martin","Aston Martin Aramco F1 Team"],["Audi","Audi Revolut F1 Team"],
    ["Cadillac","Cadillac Formula 1 Team"]];
  for(const [short,long] of variants){
    assert.equal(canonicalF1TeamKey(short),canonicalF1TeamKey(long),long);
    assert.ok(F1_TEAM_LOGO_FILES[canonicalF1TeamKey(short)],short);
  }
});

test("Unknown and mixed historical constructors do not acquire a current logo",()=>{
  for(const name of ["McLaren / Mercedes","Ferrari + Maserati","Lotus; Renault","Unknown Team"])
    assert.equal(F1_TEAM_LOGO_FILES[canonicalF1TeamKey(name)],undefined,name);
  assert.equal(canonicalF1TeamKey("  MERCEDES–AMG  PETRONAS  "),"mercedes");
});

test("ESPN RB F1 Team, Red Bull is Racing Bulls, never Red Bull Racing",()=>{
  const provider="RB F1 Team, Red Bull";
  assert.equal(canonicalF1TeamKey(provider),"racing bulls");
  assert.equal(F1_TEAM_LOGO_FILES[canonicalF1TeamKey(provider)],"racing-bulls.svg");
  assert.equal(canonicalF1TeamKey("Oracle Red Bull Racing"),"red bull");
  assert.notEqual(canonicalF1TeamKey(provider),canonicalF1TeamKey("Red Bull Racing"));
});
