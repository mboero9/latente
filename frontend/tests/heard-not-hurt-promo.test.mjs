import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source=readFileSync(new URL("../src/heard-not-hurt-promo.tsx",import.meta.url),"utf8");
const main=readFileSync(new URL("../src/main.tsx",import.meta.url),"utf8");
const css=readFileSync(new URL("../src/style.css",import.meta.url),"utf8");

test("Heard Not Hurt keeps official branding and the approved social message",()=>{
  assert.match(source,/src="\/heardnothurt-logo\.png"/);
  assert.match(source,/Sin fines de lucro/);
  assert.match(source,/Espacio de apoyo y concientización contra el bullying/);
  assert.match(source,/el cuidado y la denuncia segura, incluso de forma anónima/);
  assert.match(source,/Iniciativa social de impacto positivo/);
  assert.match(source,/Conocer más/);
  assert.match(source,/hnh-promo__visual/);
  assert.match(source,/hnhHeart/);
});

test("Whole nonprofit card links to the official homepage without tracking",()=>{
  assert.match(source,/href="https:\/\/heardnothurt\.org\/#inicio"/);
  assert.match(source,/target="_blank"/);
  assert.match(source,/rel="noopener noreferrer"/);
  assert.doesNotMatch(source,/onClick|trackClick|window\.open/);
  assert.match(source,/aria-label="Conocer Heard Not Hurt/);
});

test("Desktop and mobile nonprofit cards follow En foco; ads are below sports news",()=>{
  assert.equal((main.match(/<HeardNotHurtPromo \/>/g)||[]).length,2);
  const mobile=main.slice(main.indexOf('class="mobile-home-focus"'));
  assert.ok(mobile.indexOf('<Focus match={spotlight}')<mobile.indexOf('<HeardNotHurtPromo />'));
  const right=main.slice(main.indexOf('class={"right-column"'));
  assert.ok(right.indexOf('<Focus match={spotlight}')<right.indexOf('<HeardNotHurtPromo />'));
  assert.ok(right.indexOf('<HeardNotHurtPromo />')<right.indexOf('<LatenteNews compact vertical'));
  assert.ok(right.indexOf('<LatenteNews compact vertical')<right.indexOf('<AdsterraDisplayBanner viewport="desktop" />'));
  assert.match(css,/\.home-right-column > \.hnh-promo\{display:none;\}/);
  assert.match(css,/\.mobile-home-focus > \.hnh-promo\{/);
});

test("Nonprofit artwork remains minimal, accessible and responsive",()=>{
  assert.match(css,/\.hnh-promo\s*\{/);
  assert.match(css,/linear-gradient\(148deg,#362957/);
  assert.match(css,/@media\(max-width:800px\)/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(source,/aria-hidden="true"/);
});
