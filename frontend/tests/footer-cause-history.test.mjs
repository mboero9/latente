import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

const main=await readFile(new URL("../src/main.tsx",import.meta.url),"utf8");
const css=await readFile(new URL("../src/style.css",import.meta.url),"utf8");

test("Heard Not Hurt is a small, accessible external footer promotion",()=>{
  assert.match(main,/class="footer-cause"/);
  assert.match(main,/href="http:\/\/heardnothurt\.org\/" target="_blank" rel="noopener noreferrer"/);
  assert.match(main,/src="\/heardnothurt-logo\.png" width="112" height="27"/);
  assert.match(main,/Contra el bullying y la discriminación/);
  assert.match(css,/footer \.footer-cause img/);
});

test("the Histórico menu points to the functioning archive even while league data loads",()=>{
  assert.match(main,/\["\/world-scorers", "✦ HISTÓRICO"\]/);
  assert.match(main,/\["\/world-scorers", "✦ HISTÓRICO"\],\s*\["\/news", "Noticias"\]/);
  assert.match(main,/href=\{path==="\/news" \? NEWS_PATH\[language\] : link\(path\)\}/);
  assert.match(main,/view === "world-scorers" \? \(\s*<Suspense[^\n]*<WorldScorersPage/);
  assert.match(main,/leaguesApi\.loading && \(isLeagueView \|\| view === "leagues"\)/);
  assert.match(css,/\.nav-rail \.top-nav-items > a\.nav-history-feature/);
  assert.match(css,/background: linear-gradient\(145deg, #fff3be/);
  assert.match(css,/@keyframes latente-history-gold-glow/);
  assert.match(css,/@media \(prefers-reduced-motion: reduce\) \{\s*\.header \.nav-rail \.top-nav-items > a\.nav-history-feature \{\s*animation: none/);
  assert.match(css,/\.nav-rail-slider input\[type="range"\]/);
});

