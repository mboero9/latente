import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const source=readFileSync(new URL("../src/main.tsx",import.meta.url),"utf8");
const component=source.slice(source.indexOf("function FixturesView("),source.indexOf("function Form(",source.indexOf("function FixturesView(")));
test("live results are the default on home and within league pages",()=>{
  assert.match(component,/const \[live, setLive\] = useState\(true\)/);
  assert.match(component,/useEffect\(\(\) => setLive\(true\), \[league\?\.id\]\)/);
  assert.doesNotMatch(component,/setLive\(!league\)/);
});
test("the All matches filter remains selectable and returns to live",()=>{
  assert.match(component,/onClick=\{\(\) => setLive\(true\)\}/);
  assert.match(component,/onClick=\{\(\) => setLive\(false\)\}/);
  assert.match(component,/aria-pressed=\{live\}/);
  assert.match(component,/aria-pressed=\{!live\}/);
  assert.match(component,/live \? "&live=true" : ""/);
});
