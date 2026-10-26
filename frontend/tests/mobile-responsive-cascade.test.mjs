import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

const read=path=>readFile(new URL(path,import.meta.url),"utf8");
const [entry,rootCss,whatsappCss,index]=await Promise.all([
  read("../src/main.tsx"),read("../src/style.css"),
  read("../src/whatsapp-channel.css"),read("../index.html")
]);

test("global cascade order is declared before imported components",()=>{
  assert.match(entry,/^import "\.\/style\.css";/);
  assert.match(rootCss,/^@layer base,layout,components,responsive;/);
  assert.match(whatsappCss,/^\/\*[\s\S]*?\*\/\s*@layer base,layout,components,responsive;/);
  assert.ok(rootCss.indexOf("@layer base,layout,components,responsive;")<rootCss.indexOf("@layer layout {"));
});

test("mobile viewport, single header row, scrollable nav and footer are preserved",()=>{
  assert.match(index,/name="viewport" content="width=device-width, initial-scale=1\.0"/);
  assert.match(rootCss,/@media \(max-width: 800px\)\s*\{[\s\S]*?grid-template-areas: "brand actions" "nav nav"/);
  assert.match(rootCss,/@media \(max-width: 420px\)\s*\{[\s\S]*?\.header \.header-actions \.whatsapp-channel/);
  assert.match(rootCss,/\.header \.nav-rail-row, \.header \.top-nav \{ min-width: 0; max-width: 100%; \}/);
  assert.match(rootCss,/overflow-x: auto/);
  assert.match(rootCss,/\.content-columns \{\s*display: block/);
  assert.match(rootCss,/\.sidebar \{\s*display: none/);
  assert.match(entry,/class="footer-cause"/);
  assert.match(entry,/\["\/world-scorers", "✦ HISTÓRICO"\]/);
});
