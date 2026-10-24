import {test} from 'node:test';
import assert from 'node:assert/strict';
import {translateText} from '../src/i18n.ts';
import {priorityBWFEvents,rankBWFHonours} from '../src/badminton-model.ts';

test('English translates heading case, dynamic counts and provider segments',()=>{
  assert.equal(translateText('EN VIVO AHORA','en'),'LIVE NOW');
  assert.equal(translateText('Partidos en vivo','en'),'Live matches');
  assert.equal(translateText('ARGENTINA · PRIMERA DIVISIÓN','en'),'ARGENTINA · FIRST DIVISION');
  assert.equal(translateText('52 minutos','en'),'52 minutes');
  assert.equal(translateText('Internacional · 3 partidos','en'),'International · 3 matches');
});
test('Proper names, whitespace and canonical Spanish are preserved',()=>{
  for(const name of ['Boca Juniors','Real Madrid','SHI Yu Qi','Marc Marquez','Ducati Lenovo Team'])
    assert.equal(translateText(name,'en'),name);
  assert.equal(translateText('  Cargando datos…  ','en'),'  Loading data…  ');
  assert.equal(translateText('Partidos en vivo','es'),'Partidos en vivo');
});
test('China calendar priority preserves official dates and source order',()=>{
  const events=[{id:1,country_code:'FR',start:'2026-10-20',end:'2026-10-25'},
    {id:2,country_code:'CN',start:'2026-12-09',end:'2026-12-13'},
    {id:3,country_code:'CN',start:'2026-07-21',end:'2026-07-26'}];
  assert.deepEqual(priorityBWFEvents(events,'2026-10-24').map(x=>x.id),[2,1]);
  assert.deepEqual(priorityBWFEvents(events,'2026-10-24','china').map(x=>x.id),[3,2]);
  assert.deepEqual(events.map(x=>x.id),[1,2,3]);
});
test('Cup filters count only the selected national-team titles',()=>{
  const rows=[{name:'China',thomas:12,uber:16,sudirman:14},{name:'Indonesia',thomas:14,uber:3,sudirman:1}];
  assert.equal(rankBWFHonours(rows)[0].titles,42);
  assert.equal(rankBWFHonours(rows,'thomas')[0].name,'Indonesia');
  assert.equal(rankBWFHonours(rows,'sudirman')[0].titles,14);
});
