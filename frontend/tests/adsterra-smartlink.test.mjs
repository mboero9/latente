import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ads=readFileSync(new URL("../src/ads.tsx",import.meta.url),"utf8");
const main=readFileSync(new URL("../src/main.tsx",import.meta.url),"utf8");
const css=readFileSync(new URL("../src/style.css",import.meta.url),"utf8");
const conf=readFileSync(new URL("../../deploy/railway/nginx.conf.template",import.meta.url),"utf8");
const html=readFileSync(new URL("../public/ads/adsterra-300x250.html",import.meta.url),"utf8");

test("Banner uses the original Adsterra 300x250 script in a real HTML document",()=>{
 assert.match(html,/029c531eb87ee44e4740cd8714177a0d/);
 assert.match(html,/https:\/\/czernik\.org\/22\/029c531eb87ee44e4740cd8714177a0d/);
 assert.match(html,/'format' : 'iframe'/);
 assert.match(html,/'height' : 250/);
 assert.match(html,/'width' : 300/);
 assert.match(ads,/src="https:\/\/nginx-production-c1c2\.up\.railway\.app\/ads\/adsterra-300x250\.html"/);
 assert.doesNotMatch(ads,/srcDoc=/);
});

test("Adsterra banner page can be embedded without weakening global CSP",()=>{
 assert.match(conf,/location = \/ads\/adsterra-300x250\.html \{/);
 assert.doesNotMatch(conf,/add_header X-Frame-Options SAMEORIGIN always/);
 assert.match(conf,/frame-ancestors https:\/\/latente\.ar https:\/\/nginx-production-c1c2\.up\.railway\.app/);
 assert.match(conf,/try_files \/ads\/adsterra-300x250\.html =404/);
 assert.match(ads,/sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"/);
 assert.match(ads,/https:\/\/nginx-production-c1c2\.up\.railway\.app\/ads\/adsterra-300x250\.html/);
 assert.doesNotMatch(ads,/allow-top-navigation/);
});

test("Do not reserve permanent empty advertising cards",()=>{
 assert.match(ads,/status==="unavailable"/);
 assert.match(ads,/event\.source!==frame\.current\?\.contentWindow/);
 assert.match(ads,/event\.origin!==/);
 assert.match(html,/<meta name="referrer" content="origin">/);
 assert.match(html,/postMessage\(\{source:'latente-adsterra-banner',status:'markup-present'\}, 'https:\/\/latente\.ar'\)/);
 assert.match(ads,/latente-adsterra-banner/);
 assert.match(ads,/setStatus\("unavailable"\)/);
 assert.match(html,/MutationObserver/);
 assert.match(html,/markup-present/);
});

test("Exactly one responsive Adsterra banner after three desktop stories or below promos on mobile",()=>{
 assert.match(main,/<AdsterraDisplayBanner viewport="mobile" \/>/);
 const news=readFileSync(new URL("../src/latente-notas.tsx",import.meta.url),"utf8");
 assert.ok(news.includes('const desktopAd = !sport && <AdsterraDisplayBanner viewport="desktop" />'));
 assert.ok(news.includes("cards.splice(3, 0, desktopAd)"));
 assert.match(news,/<AdsterraDisplayBanner viewport="desktop" \/>/);
 assert.equal(((main+news).match(/<AdsterraDisplayBanner /g)||[]).length,2);
 const right=main.slice(main.indexOf('class={"right-column"'));
 assert.ok(right.indexOf('<Focus match={spotlight}') < right.indexOf('<HeardNotHurtPromo />'));
 assert.ok(right.indexOf('<LatenteNotas />') < right.indexOf('<HeardNotHurtPromo />'));
 assert.ok(right.indexOf('<HeardNotHurtPromo />') < right.indexOf('<AdsterraDisplayBanner viewport="mobile" />'));
 assert.ok(right.indexOf('<LatenteNotas />') < right.indexOf('<AdsterraDisplayBanner viewport="mobile" />'));
 assert.match(ads,/window\.matchMedia\("\(max-width: 800px\)"\)/);
 assert.match(css,/\.home-right-column > \.latente-display-ad--mobile/);
 assert.doesNotMatch(main,/AdsterraSmartlinkCard/);
});

test("Adsterra banner has no visible Publicidad caption and no full-width rectangle",()=>{
 assert.doesNotMatch(ads,/<span class="latente-display-ad__label">Publicidad<\/span>/);
 assert.match(ads,/aria-label="Publicidad de Adsterra"/);
 assert.match(css,/\.latente-display-ad \{[^}]*width: min\(100%, 300px\);/s);
 assert.match(css,/\.latente-display-ad \{[^}]*border: 0;/s);
 assert.match(css,/\.latente-display-ad \{[^}]*box-shadow: none;/s);
 assert.match(css,/\.home-right-column > \.latente-display-ad--mobile \{[^}]*max-width: 300px;/s);
});
