import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {UI_COMPLETIONS_EN, UI_COMPLETIONS_PT} from "../src/i18n-editorial-completions.ts";

const source = file=>readFileSync(new URL("../src/"+file,import.meta.url),"utf8");

test("new sports and home copy have both English and Portuguese translations",()=>{
  const keys=[
    "Bádminton","Ranking mundial BWF","Próximos torneos BWF",
    "Últimos resultados verificados","Campeones y archivo histórico",
    "La máxima categoría del motociclismo de velocidad. Calendario, clasificación y archivo oficial.",
    "Posiciones oficiales de MotoGP","Próximas fechas",
    "Resultados en vivo · Multideporte","🔴 En vivo ahora",
    "No hay otros partidos en vivo confirmados por las fuentes en este momento.",
    "Clubes con más títulos internacionales","🏆 Campeones históricos de F1",
  ];
  for(const key of keys){
    assert.ok(UI_COMPLETIONS_EN[key]&&UI_COMPLETIONS_PT[key], "Missing EN/PT for: "+key);
    assert.notEqual(UI_COMPLETIONS_EN[key],key, "English remains Spanish: "+key);
  }
  assert.equal(UI_COMPLETIONS_EN["Bádminton"],"Badminton");
  assert.equal(UI_COMPLETIONS_PT["Bádminton"],"Badminton");
});

test("teams, players and leagues are not dictionary entries",()=>{
  for(const name of ["Boca Juniors","Real Madrid","Premier League","Inter Miami","Lionel Messi"])
    assert.equal(UI_COMPLETIONS_EN[name],undefined,name);
});

test("the translation switch uses EN and PT dictionaries and skips proper-name elements",()=>{
  const i18n=source("i18n.ts");
  assert.match(i18n,/\.\.\.UI_COMPLETIONS_EN/);
  assert.match(i18n,/\.\.\.UI_COMPLETIONS_PT/);
  assert.match(i18n,/closest\('\[data-no-translate\], \[translate="no"\]'\)/);
  assert.match(i18n,/localizePage\(language, element\)/);
  const sports=source("other-sports.tsx");
  const main=source("main.tsx");
  assert.match(source("sport-catalog.ts"),/slug: "badminton"/);
  assert.match(main,/"tennis", "padel", "motogp", "golf", "badminton"/);
  assert.match(sports,/if \(slug === "badminton"\) return <BadmintonPage \/>/);
});
