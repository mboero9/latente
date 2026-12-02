import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const source=readFileSync(new URL("../src/heard-not-hurt-promo.tsx",import.meta.url),"utf8");
const main=readFileSync(new URL("../src/main.tsx",import.meta.url),"utf8");
const css=readFileSync(new URL("../src/style.css",import.meta.url),"utf8");

test("Exact approved banner replaces generic reconstructed vector and links to Heard Not Hurt",()=>{
 assert.match(source,/src="\/images\/heard-not-hurt-argentina\.avif"/);
 assert.match(source,/width="760"/);
 assert.match(source,/height="428"/);
 assert.match(source,/href="https:\/\/heardnothurt\.org\/#inicio"/);
 assert.match(source,/Sin fines de lucro/);
 assert.match(source,/Te escuchamos, te ayudamos y promovemos/);
 assert.doesNotMatch(source,/<svg\b/);
});
test("Official Argentine guidance numbers are distinct clickable phone links",()=>{
 for(const num of ["102","08002221197","137","911"]) {
   assert.match(source,new RegExp('href="tel:'+num+'"'));
 }
 assert.match(source,/Bullying y convivencia escolar/);
 assert.match(source,/Violencia familiar o sexual/);
 assert.match(source,/independientes de Heard Not Hurt/);
 assert.match(source,/102 brinda orientación, no atiende emergencias/);
});
test("Approved artwork is uncropped and responsive, with legible phone contacts",()=>{
 assert.match(css,/\.hnh-promo__art img \{/);
 assert.match(css,/aspect-ratio: 760 \/ 428/);
 assert.match(css,/object-fit: contain/);
 assert.match(css,/grid-template-columns: repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(css,/@media \(max-width: 380px\)/);
 assert.match(css,/\.home-right-column > \.hnh-promo/);
 assert.doesNotMatch(css,/\.home-right-column > \.hnh-promo\s*\{\s*display:\s*none/);
});
test("The shared rail keeps Noticias, the cause promo, and the advertising banner in order",()=>{
 assert.equal((main.match(/<HeardNotHurtPromo \/>/g)||[]).length,1);
 const mobile=main.slice(main.indexOf('class="mobile-home-focus"'),main.indexOf('class="home-match-heading"'));
 assert.ok(mobile.includes('<Focus match={spotlight}'));
 assert.ok(!mobile.includes('<HeardNotHurtPromo />'));
 const right=main.slice(main.indexOf('class={"right-column"'));
 assert.ok(right.indexOf('<Focus match={spotlight}')<right.indexOf('<HeardNotHurtPromo />'));
 assert.ok(right.indexOf('<LatenteNews compact vertical') < right.indexOf('<HeardNotHurtPromo />'));
 assert.ok(right.indexOf('<HeardNotHurtPromo />') < right.indexOf('<AdsterraDisplayBanner viewport="desktop" />'));
 assert.ok(right.indexOf('<LatenteNews compact vertical')<right.indexOf('<AdsterraDisplayBanner viewport="desktop" />'));
 assert.match(css,/@media \(max-width: 800px\) \{\s*\.home-content-columns \.home-right-column > \.hnh-promo \{\s*display: flex/);
});
