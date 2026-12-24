import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const widget=readFileSync(new URL("../src/latente-news.tsx",import.meta.url),"utf8");
const horaria=readFileSync(new URL("../public/social/hora/page.js",import.meta.url),"utf8");
const main=readFileSync(new URL("../src/main.tsx",import.meta.url),"utf8");
test("Noticias en Home, actividades y Poker",()=>{
 assert.match(main,/\{!league && <Suspense fallback=\{null\}><LatenteNotas \/><\/Suspense>\}/);
 assert.doesNotMatch(main,/<LatenteNews compact vertical \/>/);
 assert.match(main,/<ActivityNewsLayout sport=\{rawId\}>/);
 assert.match(main,/<LatenteNews key=\{sport\} sport=\{sport\} compact vertical/);
 assert.match(main,/view === "poker"/);
 assert.match(widget,/\/social\/hora\/data\.json/);
 assert.match(widget,/item\.verified===true|a\.verified===true/);
 assert.match(widget,/sources\[scope\]/);
 assert.doesNotMatch(widget,/API_FOOTBALL_KEY|api-sports\.io/);
 assert.match(widget,/isRecentArticle\(a\)/);
 assert.match(widget,/NEWS_MAX_AGE_MS=36\*60\*60\*1000/);
});
test("los titulares de otros medios van sin su foto: solo título, medio y enlace",()=>{
 for(const codigo of [widget,horaria])assert.doesNotMatch(codigo,/api\/news\/(?:thumb|photo)|thumb_image|source_image/);
 const tarjeta=widget.match(/function NewsCard[\s\S]*?\n}/)[0];
 assert.doesNotMatch(tarjeta,/<img/);
 assert.match(tarjeta,/href=\{article\.source_url\}/);
 assert.match(tarjeta,/article\.source\}/);
 assert.match(horaria,/type!=="noticias"&&c\.image/);
});
