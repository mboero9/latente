import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const read = name => readFileSync(new URL(`../src/${name}`, import.meta.url), "utf8");
const main = read("main.tsx"), sponsors = read("sponsor-banners.tsx"), promo = read("seatflip-promo.tsx"), strip = read("seatflip-strip.tsx"), flight = read("seatflip-flight.tsx"), css = read("seatflip-promo.css");

test("el cuadrado va justo debajo de las noticias del inicio", () => {
  assert.match(main, /<LatenteNotas \/><\/Suspense>\}\s*\{!league && <Suspense fallback=\{null\}><SeatflipPromo \/><\/Suspense>\}\s*\{!league && <HeardNotHurtPromo \/>\}/);
});
test("en celulares SeatFlip reemplaza las placas de APPES y el cuadrado no se repite", () => {
  assert.match(sponsors, /if \(!hasan && phone\)/);
  assert.match(css, /@media\(max-width:650px\)\{\.seatflip-square\{display:none\}\}/);
  assert.match(sponsors, /\(max-width: 650px\)/);
});
test("los enlaces son publicitarios y abren SeatFlip en los tres idiomas", () => {
  for (const url of ['"https://seatflip.us/es"', '"https://seatflip.us/"', '"https://seatflip.us/pt"']) assert.ok(strip.includes(url));
  assert.equal((promo.match(/rel="noopener noreferrer sponsored"/g) || []).length, 2);
  assert.ok(existsSync(new URL("../public/images/seatflip/seatflip-mark.webp", import.meta.url)));
});
test("la animación se puede pausar y respeta el movimiento reducido", () => {
  assert.match(promo, /Pausar animación/);
  assert.match(flight, /prefers-reduced-motion/);
  assert.match(flight, /IntersectionObserver/);
});
