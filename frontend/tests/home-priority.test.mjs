import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {editorialLeagueRank,isDevelopmentLeague,isFeaturedLeague} from '../src/league-editorial.ts';

test('Champions, Libertadores, Europa League and Argentine Primera lead before reserves',()=>{
 const rows=[
  {id:906,name:'Reserve League',country:'Argentina',status:'LIVE'},
  {id:39,name:'Premier League',country:'England',status:'LIVE'},
  {id:128,name:'Liga Profesional Argentina',country:'Argentina',status:'NS'},
  {id:3,name:'UEFA Europa League',country:'World',status:'NS'},
  {id:13,name:'CONMEBOL Libertadores',country:'World',status:'NS'},
  {id:2,name:'UEFA Champions League',country:'World',status:'NS'},
 ];
 assert.deepEqual([...rows].sort((a,b)=>editorialLeagueRank(a.id,a.country,a.name)-
  editorialLeagueRank(b.id,b.country,b.name)).map(l=>l.id),[128,13,2,3,39,906]);
});

test('Reserve, youth and development competitions cannot enter major live highlights',()=>{
 for(const name of ['Reserve League','Torneo de Reserva','Torneo Proyección',
  'UEFA Youth League','Liga MX U21','World Cup - U17 - Women',
  'Professional Development League','Liga Revelação U23','Selección Sub-20']){
  assert.ok(isDevelopmentLeague(name),name);
  assert.equal(isFeaturedLeague(128,name),false,name);
  assert.ok(editorialLeagueRank(906,'Argentina',name)>
    editorialLeagueRank(308,'Saudi-Arabia','Division 1'),name);
 }
 assert.equal(isFeaturedLeague(906,'Reserve League'),false);
 assert.equal(isFeaturedLeague(99999,'Regional League'),false);
 for(const id of [2,13,3,128,11,39,140,135,71,253])assert.ok(isFeaturedLeague(id));
});

test('UEFA Nations League is a verified featured competition for the live home spotlight',()=>{
 assert.equal(isFeaturedLeague(5,'UEFA Nations League'),true);
 assert.ok(editorialLeagueRank(5,'World','UEFA Nations League')<
  editorialLeagueRank(906,'Argentina','Reserve League'));
 const main=readFileSync(new URL('../src/main.tsx',import.meta.url),'utf8');
 assert.match(main,/5: 1580/);
 assert.match(main,/128, 130, 129, 131, 132, 133, 134/);
});

test('Argentine nationality alone cannot outrank a senior continental competition',()=>{
 assert.ok(editorialLeagueRank(99999,'Argentina','Local League')>
  editorialLeagueRank(3,'World','UEFA Europa League'));
 for(const name of ['UEFA Champions League','UEFA Europa League','Primera División',
  'CONMEBOL Libertadores','Premier League'])assert.equal(isDevelopmentLeague(name),false);
});

