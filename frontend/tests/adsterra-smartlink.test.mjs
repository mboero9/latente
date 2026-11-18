import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ads=readFileSync(new URL("../src/ads.tsx",import.meta.url),"utf8");
const main=readFileSync(new URL("../src/main.tsx",import.meta.url),"utf8");
const css=readFileSync(new URL("../src/style.css",import.meta.url),"utf8");

test("Adsterra real 300x250 iframe uses the exact code supplied by the site owner",()=>{
 assert.match(ads,/029c531eb87ee44e4740cd8714177a0d/);
 assert.match(ads,/https:\/\/czernik\.org\/22\/029c531eb87ee44e4740cd8714177a0d/);
 assert.match(ads,/"format":"iframe","height":250,"width":300/);
 assert.match(ads,/width="300" height="250"/);
 assert.match(ads,/srcDoc={adsterraBannerDocument\(\)}/);
});

test("Banner is isolated, respects Railway CSP nonce and cannot navigate the main page",()=>{
 assert.match(ads,/sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"/);
 assert.match(ads,/script\[nonce\]/);
 assert.match(ads,/nonceAttr/);
 assert.doesNotMatch(ads,/allow-same-origin/);
 assert.doesNotMatch(ads,/allow-top-navigation/);
});

test("Exactly one responsive banner is displayed immediately after En foco",()=>{
 assert.match(main,/<AdsterraDisplayBanner viewport="mobile" \/>/);
 assert.match(main,/<AdsterraDisplayBanner viewport="desktop" \/>/);
 assert.equal((main.match(/<AdsterraDisplayBanner /g)||[]).length,2);
 const rightColumn=main.slice(main.indexOf('class={"right-column"'));
 assert.ok(rightColumn.indexOf('<Focus match={spotlight}')<rightColumn.indexOf('<AdsterraDisplayBanner viewport="desktop" />'));
 assert.ok(rightColumn.indexOf('<AdsterraDisplayBanner viewport="desktop" />')<rightColumn.indexOf('<LatenteNews compact vertical'));
 assert.doesNotMatch(main,/AdsterraSmartlinkCard/);
 assert.doesNotMatch(ads,/ADSTERRA_HOME_SMARTLINK/);
});

test("Mobile banner sits beneath mobile En foco and never loads in other viewport",()=>{
 assert.match(ads,/window\.matchMedia\("\(max-width: 800px\)"\)/);
 assert.match(ads,/viewport==="mobile" \? query\.matches : !query\.matches/);
 assert.match(css,/\.mobile-home-focus \.latente-display-ad--mobile/);
 assert.match(css,/\.home-right-column > \.latente-display-ad--desktop \{ display: none; \}/);
 assert.doesNotMatch(css,/\.latente-smartlink/);
});
