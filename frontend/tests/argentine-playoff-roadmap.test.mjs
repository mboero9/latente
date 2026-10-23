import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../src/"+p,import.meta.url),"utf8");
test("official AFA bracket remains complete even before fixtures exist",()=>{
 const roadmap=read("argentine-playoff-roadmap.tsx");
 const bracket=read("cup-bracket.tsx");
 const nav=read("main.tsx");
 assert.match(roadmap,/const OPENING:Pair\[\]/);
 assert.match(roadmap,/O1/);
 assert.match(roadmap,/O8/);
 assert.match(roadmap,/C1/);
 assert.match(roadmap,/S1/);
 assert.match(roadmap,/Campeón por definir/);
 assert.match(roadmap,/g.includes\(edition\)/);
 assert.match(roadmap,/realMatch/);
 assert.match(bracket,/ArgentinePlayoffRoadmap/);
 assert.match(nav,/Cuadro de playoffs/);
});
