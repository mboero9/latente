import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const src=readFileSync(new URL("../src/main.tsx",import.meta.url),"utf8");
const start=src.indexOf("function FixturesView(");
const component=src.slice(start,src.indexOf("function Form(",start));
test("All matches is the default on home and within league pages",()=>{
  assert.match(component,/const \[live, setLive\] = useState\(false\)/);
  assert.match(component,/useEffect\(\(\) => setLive\(false\), \[league\?\.id\]\)/);
  assert.doesNotMatch(component,/setLive\(!league\)/);
});
test("Live is a selectable option and All matches stays selectable",()=>{
  assert.match(component,/onClick=\{\(\) => setLive\(true\)\}/);
  assert.match(component,/onClick=\{\(\) => setLive\(false\)\}/);
  assert.match(component,/aria-pressed=\{live\}/);
  assert.match(component,/aria-pressed=\{!live\}/);
  assert.match(component,/live \? "&live=true" : ""/);
});
