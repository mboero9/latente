import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {existsSync} from "node:fs";
import * as store from "../src/watch-play-store.ts";
const {playStoreForOperator}=store;

const source=filename=>readFileSync(new URL("../src/"+filename,import.meta.url),"utf8");

test("only verified official operators get direct Play Store links",()=>{
  const actual=[
    ["TyC Sports Play","https://play.tycsports.com/","com.tycsportsplay.app"],
    ["ESPN / Disney+ Premium","https://www.disneyplus.com/es-ar","com.disney.disneyplus"],
    ["NBA League Pass","https://www.nba.com/watch/league-pass-stream/","com.nbaimd.gametime.nba2011"],
    ["F1 TV","https://f1tv.formula1.com/","com.formulaone.production"],
    ["NFL Game Pass · DAZN","https://www.dazn.com/","com.dazn"],
    ["DSPORTS / DGO","https://www.directvgo.com/","com.directv.dtvlatam"]
  ];
  for(const [name,url,id] of actual) {
    assert.equal(new URL(playStoreForOperator(name,url)?.url).searchParams.get("id"),id);
  }
  assert.equal(playStoreForOperator("Magis TV","https://example.com/"),null);
  assert.equal(playStoreForOperator("Bix Plus","https://example.com/"),null);
  assert.equal(playStoreForOperator("Servicio desconocido","https://example.com/"),null);
});

test("no store search links or logos for unofficial streaming apps (AdSense copyright policy)",()=>{
  assert.equal(store.playStoreSearch,undefined);
  assert.equal(store.LUNA_SOCCER_PLAY,undefined);
  assert.equal(existsSync(new URL("../src/watch-unverified.tsx",import.meta.url)),false);
  for(const logo of ["magis-tv","xuper-tv","bix-plus"]){
    assert.equal(existsSync(new URL(`../public/watch-brands/${logo}.svg`,import.meta.url)),false,logo);
  }
});

test("both country and match watch screens use 3D official operator cards",()=>{
  const guide=source("watch-guide.tsx");
  const match=source("watch-options.tsx");
  const platform=source("watch-platform-card.tsx");
  const css=source("watch-guide.css");
  assert.match(guide,/WatchPlatformCard source=\{c\}/);
  assert.match(match,/WatchPlatformCard source=\{source\}/);
  assert.match(platform,/watch-3d-app-icon/);
  assert.match(platform,/Google Play/);
  assert.match(css,/perspective\(220px\)/);
  assert.match(css,/prefers-reduced-motion/);
});
