import test from "node:test";
import assert from "node:assert/strict";
import { liveTeamLogos } from "../src/live-team-logos.ts";
import { temasNota, agruparTemas } from "../scripts/notas/temas.mjs";
import { paginasListado, paginaNota, paginasTemas } from "../scripts/notas/paginas.mjs";
import { readFileSync } from "node:fs";

test("live club marks are exact and isolated by sport", () => {
  for (const name of ["Benetton","Zebre","Exeter Chiefs","Saracens","Castres Olympique","Bordeaux Begles","Montpellier","Aviron Bayonnais","USA Perpignan","Lyon","Vannes","Stade Rochelais","Edinburgh","Glasgow Warriors"]) {
    assert.ok(liveTeamLogos("rugby",name).length,name);
  }
  assert.deepEqual(liveTeamLogos("rugby","Benetton"),liveTeamLogos("rugby","Benetton Treviso"));
  assert.match(liveTeamLogos("rugby","Zebre")[0],/Zebre-Parma/);
  assert.match(liveTeamLogos("nfl","New York Giants")[0],/nfl\/500\/nyg/);
  assert.match(liveTeamLogos("mlb","San Francisco Giants")[0],/mlb\/500\/sf/);
  assert.match(liveTeamLogos("nhl","New York Rangers")[0],/nhl\/500\/nyr/);
  assert.match(liveTeamLogos("hockey","Argentina W")[0],/ar.png/);
  assert.deepEqual(liveTeamLogos("hockey","New York Rangers"),[]);
  assert.deepEqual(liveTeamLogos("rugby","Benetton B"),[]);
});

const nota = JSON.parse(readFileSync(new URL("../content/notas/es/manchester-city-rulli-donnarumma-maresca-everton.json",import.meta.url),"utf8"));
const notas = [nota,...[1,2,3].map(i=>({...nota,slug:"prueba-de-temas-"+i,temas:undefined}))];
test("ad after story three only, never before", () => {
  for (const count of [2,3,4]) {
    const html=paginasListado("es",notas.slice(0,count))[0].html;
    const parts=html.split('class="aviso-cuadrado"');
    assert.equal(parts.length,count<3?1:2);
    assert.equal((parts[0].match(/<article /g)||[]).length,Math.min(count,3));
  }
});
test("Google and Adsterra placements stay separate", () => {
  const html=paginasListado("es",[...notas,...notas],undefined,{cliente:"ca-pub-1234567890123456",espacios:{arriba:"1234567890",medio:"9876543210"}})[0].html;
  assert.equal(html.match(/<ins class="adsbygoogle"/g).length,2);
  assert.match(html.split('class="aviso-cuadrado"')[1],/<article [\s\S]*data-ad-slot="9876543210"/);
});
test("topic links cover old articles, accents, and languages", () => {
  const page=paginaNota(nota,notas);
  const urls=new Set([...paginasTemas(notas)].map(p=>p.ruta));
  for(const t of temasNota(nota)) {
    assert.ok(page.includes('rel="tag" href="'+t.url+'"'));
    if(!t.deporte) assert.ok(urls.has(t.url));
  }
  const grupos=[...agruparTemas([...notas,{...nota,idioma:"en"}])];
  assert.equal(grupos.find(g=>g.url==="/noticias/tema/geronimo-rulli/").notas.length,4);
  assert.equal(grupos.find(g=>g.url==="/en/news/topic/geronimo-rulli/").notas.length,1);
});
