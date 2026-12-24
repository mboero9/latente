// Portadas 3D de Latente. Todo lo que se ve está modelado acá: canchas, camisetas lisas o con
// el dibujo de sus colores, pelotas, columnas y trofeos genéricos. Sin fotos, escudos ni logos oficiales.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { ICONOS } from "/frontend/scripts/notas/iconos.mjs";

const V3 = THREE.Vector3;
// Dos formatos: la portada del sitio (apaisada, con el texto a la izquierda) y la de Instagram (4:5, con el texto arriba).
const VERTICAL = new URLSearchParams(location.search).get("formato") === "vertical", W = VERTICAL ? 1080 : 1280, H = VERTICAL ? 1350 : 720, E = 2;
document.documentElement.classList.toggle("vertical", VERTICAL);
for (const [id, w, h] of [["fondo", W + 28, H + 28], ["piso", W * E, H * E], ["frente", W * E, H * E]]) Object.assign(document.getElementById(id), { width: w, height: h });
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const entorno = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

let semilla = 7;
const azar = () => { semilla = (semilla * 16807) % 2147483647; return (semilla - 1) / 2147483646; };
const lienzo = (w, h, pintar) => { const c = document.createElement("canvas"); c.width = w; c.height = h; pintar(c.getContext("2d"), w, h); return c; };
function textura(c, { rep, color = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
}
function ruido(n, fuerza, base = 128) {
  return lienzo(n, n, (g) => {
    const d = g.createImageData(n, n);
    for (let i = 0; i < d.data.length; i += 4) { const v = base + (azar() - .5) * fuerza; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0);
  });
}
const mat = (color, extra = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .42, clearcoat: .5, clearcoatRoughness: .3, ...extra });
const malla = (geo, m, pos, padre) => { const o = new THREE.Mesh(geo, m); if (pos) o.position.set(...pos); o.castShadow = o.receiveShadow = true; padre?.add(o); return o; };
const luminancia = (hex) => { const c = new THREE.Color(hex); return .2126 * c.r + .7152 * c.g + .0722 * c.b; };

// ───────────────────────── camisetas
function curva(puntos, t) {
  for (let i = 1; i < puntos.length; i++) if (t <= puntos[i][0]) {
    const [a, va] = puntos[i - 1], [b, vb] = puntos[i], k = (t - a) / (b - a), s = k * k * (3 - 2 * k);
    return va + (vb - va) * s;
  }
  return puntos.at(-1)[1];
}
const MOLDES = {
  futbol: { w: [[0, .405], [.2, .39], [.45, .385], [.62, .4], [.74, .41], [.84, .395], [.9, .34], [.955, .235], [1, .15]], manga: { fin: [.665, .515], r0: .128, r1: .142 } },
  nfl: { w: [[0, .4], [.2, .395], [.45, .4], [.62, .43], [.74, .475], [.83, .49], [.9, .43], [.955, .28], [1, .16]], manga: { fin: [.72, .57], r0: .15, r1: .168 } },
  basquet: { w: [[0, .405], [.2, .39], [.45, .38], [.6, .375], [.7, .35], [.78, .285], [.87, .262], [.95, .235], [1, .17]], manga: null },
};
const HONDO = [[0, .185], [.3, .175], [.6, .215], [.75, .215], [.86, .17], [.93, .135], [1, .115]];

function telaCamiseta({ patron = "liso", colores = ["#ffffff"], numero }) {
  const [c1, c2 = "#ffffff", c3] = colores;
  return textura(lienzo(1024, 1024, (g, n) => {
    g.fillStyle = c1; g.fillRect(0, 0, n, n);
    g.fillStyle = c2;
    if (patron === "rayas") for (let i = -4; i < 5; i++) if (Math.abs(i) % 2) g.fillRect(n / 2 + (i - .5) * n / 9, 0, n / 9, n);
    if (patron === "rayas-finas") for (let i = -10; i < 11; i += 2) g.fillRect(n / 2 + i * n / 20 - n / 160, 0, n / 80, n);
    if (patron === "aros") for (let i = 0; i < 10; i += 2) g.fillRect(0, i * n / 10, n, n / 10);
    if (patron === "banda") g.fillRect(0, n * .36, n, n * .19);
    if (patron === "mitades") g.fillRect(n / 2, 0, n / 2, n);
    if (patron === "franja-central") g.fillRect(n * .41, 0, n * .18, n);
    if (patron === "diagonal") { g.save(); g.translate(n / 2, n / 2); g.rotate(Math.PI / 4.4); g.fillRect(-n, -n * .085, 2 * n, n * .17); g.restore(); }
    if (numero != null) {
      const base = patron === "banda" || patron === "diagonal" || patron === "franja-central" ? c2 : c1;
      g.font = "400 " + (String(numero).length > 1 ? 400 : 440) + "px Anton"; g.textAlign = "center"; g.textBaseline = "middle";
      const tinta = c3 || (luminancia(base) > .4 ? "#0b1a2b" : "#ffffff");
      g.lineWidth = 26; g.lineJoin = "round"; g.strokeStyle = luminancia(tinta) > .4 ? "#0b1a2bcc" : "#ffffffe6";
      if (patron !== "liso") g.strokeText(numero, n / 2, n * .50);
      g.fillStyle = tinta; g.fillText(numero, n / 2, n * .50);
    }
  }));
}
let tramaTela;
function camiseta(op) {
  const molde = MOLDES[op.tipo] || MOLDES.futbol, grupo = new THREE.Group();
  tramaTela ||= textura(lienzo(128, 128, (g) => { g.fillStyle = "#888"; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 4) for (let x = (y / 4 % 2) * 2; x < 128; x += 4) { g.fillStyle = "#555"; g.fillRect(x, y, 2, 2); } }), { rep: [26, 26], color: false });
  const tela = telaCamiseta(op), paño = { roughness: .78, clearcoat: 0, sheen: .12, sheenRoughness: .6, sheenColor: new THREE.Color("#ffffff"), bumpMap: tramaTela, bumpScale: 1.1, side: THREE.DoubleSide };
  const mTela = new THREE.MeshPhysicalMaterial({ map: tela, ...paño });
  const vivo = op.vivo || op.colores?.[1] || op.colores?.[0] || "#fff";
  const mVivo = new THREE.MeshPhysicalMaterial({ color: vivo, ...paño });
  const pliegue = (x, y, ang) => .013 * Math.sin(15 * x + 12 * y + 2.2 * Math.sin(ang)) * Math.max(0, 1 - Math.abs(y - .36) * 1.7)
    + .017 * Math.sin(24 * (y + Math.abs(x) * 1.3)) * Math.exp(-Math.pow((Math.abs(x) - .31) / .15, 2)) * Math.exp(-Math.pow((y - .60) / .17, 2))
    + .022 * Math.sin(8 * ang + 4 * y) * Math.max(0, .34 - y) * 2.2
    + .010 * Math.sin(21 * y - 9 * Math.abs(x)) * Math.exp(-Math.pow((y - .16) / .13, 2));
  const NA = 160, NT = 120, pos = [], uv = [], idx = [], cuello = [];
  for (let j = 0; j <= NT; j++) for (let i = 0; i <= NA; i++) {
    const t = j / NT, a = i / NA * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 2 / 2.35;
    const w = curva(molde.w, t), d = curva(HONDO, t);
    let x = w * Math.sign(c) * Math.pow(Math.abs(c), e), z = d * Math.sign(s) * Math.pow(Math.abs(s), e), y = t;
    const f = pliegue(x, y, a), l = Math.hypot(c / w, s / d); x += f * c / w / l; z += f * s / d / l;
    y -= Math.pow(t, 9) * (.035 + .075 * Math.max(0, s));
    pos.push(x, y, z); uv.push(x / .9 + .5, y);
    if (j === NT && i < NA) cuello.push(new V3(x, y, z));
  }
  for (let j = 0; j < NT; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const armar = (p, u, k, m) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(u, 2)); g.setIndex(k); g.computeVertexNormals(); return malla(g, m, null, grupo); };
  armar(pos, uv, idx, mTela);
  malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cuello.filter((_, i) => i % 5 === 0), true), 120, .017, 10, true), mVivo, null, grupo);
  if (molde.manga) for (const lado of [-1, 1]) {
    const { fin, r0, r1 } = molde.manga, A = new V3(lado * (op.tipo === "nfl" ? .33 : .285), .785, 0), B = new V3(lado * fin[0], fin[1], .03), eje = B.clone().sub(A), dir = eje.clone().normalize();
    const n1 = new V3(-dir.y, dir.x, 0).normalize(), n2 = new V3(0, 0, 1), p = [], u = [], k = [], boca = [];
    const nT = 40, nA = 64;
    for (let j = 0; j <= nT; j++) for (let i = 0; i <= nA; i++) {
      const t = j / nT, a = i / nA * Math.PI * 2, r = r0 + (r1 - r0) * t + .010 * Math.sin(3 * a + 9 * t) * t + .011 * Math.sin(17 * t + 2 * a) * t;
      const q = A.clone().addScaledVector(eje, t).addScaledVector(n1, r * Math.cos(a)).addScaledVector(n2, r * .8 * Math.sin(a));
      p.push(q.x, q.y, q.z); u.push(q.x / .9 + .5, q.y);
      if (j === nT && i < nA) boca.push(q);
    }
    for (let j = 0; j < nT; j++) for (let i = 0; i < nA; i++) { const a = j * (nA + 1) + i, b = a + nA + 1; lado > 0 ? k.push(a, a + 1, b, b, a + 1, b + 1) : k.push(a, b, a + 1, b, b + 1, a + 1); }
    armar(p, u, k, op.mangas ? new THREE.MeshPhysicalMaterial({ color: op.mangas, ...paño }) : mTela);
    malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(boca.filter((_, i) => i % 4 === 0), true), 80, .013, 8, true), mVivo, null, grupo);
  }
  return grupo;
}

// ───────────────────────── pelotas y objetos
const esferica = (n, color) => textura(lienzo(n * 2, n, (g, w, h) => {
  const d = g.createImageData(w, h), v = new V3();
  for (let y = 0; y < h; y++) { const th = (y + .5) / h * Math.PI, st = Math.sin(th), ct = Math.cos(th);
    for (let x = 0; x < w; x++) { const ph = (x + .5) / w * 2 * Math.PI; v.set(-Math.cos(ph) * st, ct, Math.sin(ph) * st); const c = color(v), i = (y * w + x) * 4; d.data[i] = c[0]; d.data[i + 1] = c[1]; d.data[i + 2] = c[2]; d.data[i + 3] = 255; } }
  g.putImageData(d, 0, 0);
}));
const bola = (r, map, extra = {}) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 96, 64), new THREE.MeshPhysicalMaterial({ map, roughness: .4, clearcoat: .55, clearcoatRoughness: .3, ...extra })); m.castShadow = true; return m; };
function pelotaFutbol(r) {
  const p = (1 + Math.sqrt(5)) / 2, pent = [[0, 1, p], [0, 1, -p], [0, -1, p], [0, -1, -p], [1, p, 0], [1, -p, 0], [-1, p, 0], [-1, -p, 0], [p, 0, 1], [p, 0, -1], [-p, 0, 1], [-p, 0, -1]].map((v) => new V3(...v).normalize());
  const ip = new THREE.IcosahedronGeometry(1, 0).toNonIndexed().attributes.position, hex = [];
  for (let i = 0; i < ip.count; i += 3) hex.push(new V3(ip.getX(i) + ip.getX(i + 1) + ip.getX(i + 2), ip.getY(i) + ip.getY(i + 1) + ip.getY(i + 2), ip.getZ(i) + ip.getZ(i + 1) + ip.getZ(i + 2)).normalize());
  const b = bola(r, esferica(640, (v) => {
    let a = -9, s = -9, esP = false;
    for (const n of pent) { const k = v.dot(n) / 2.32744; if (k > a) { s = a; a = k; esP = true; } else if (k > s) s = k; }
    for (const n of hex) { const k = v.dot(n) / 2.26728; if (k > a) { s = a; a = k; esP = false; } else if (k > s) s = k; }
    return a - s < .0024 ? [150, 172, 192] : esP ? [4, 26, 48] : [250, 252, 254];
  }));
  b.rotation.set(.5, .7, .2); return b;
}
function pelotaBasquet(r) {
  const b = bola(r, esferica(640, (v) => {
    const g = Math.min(Math.abs(v.x), Math.abs(v.y), Math.abs(Math.hypot(v.x * 1, v.z) - .62 - 0) < 1 ? Math.abs(Math.abs(v.z) - (.52 + .42 * v.y * v.y)) : 1);
    const n = 1 + (azar() - .5) * .10; return g < .013 ? [28, 20, 18] : [214 * n, 104 * n, 38 * n];
  }), { roughness: .62, clearcoat: .12, bumpMap: textura(ruido(256, 200), { rep: [10, 5], color: false }), bumpScale: 1.2 });
  b.rotation.set(.35, .75, .25); return b;
}
function pelotaTenis(r) {
  const b = bola(r, esferica(420, (v) => {
    const th = Math.atan2(v.z, v.x), s = Math.abs(v.y - .58 * Math.sin(2 * th) * (1)); const n = 1 + (azar() - .5) * .22;
    return s < .05 ? [244, 248, 240] : [208 * n, 226 * n, 54 * n];
  }), { roughness: .95, clearcoat: 0, sheen: 1, sheenColor: new THREE.Color("#f3ff9a"), bumpMap: textura(ruido(256, 255), { rep: [8, 4], color: false }), bumpScale: 2 });
  b.rotation.set(.3, .4, .5); return b;
}
function pelotaBeisbol(r) {
  const b = bola(r, esferica(640, (v) => {
    const th = Math.atan2(v.z, v.x), d = v.y - .56 * Math.sin(2 * th), s = Math.abs(d);
    if (s < .008) return [190, 170, 160];
    if (s < .075 && Math.abs(((th * 34 + (d > 0 ? 1 : -1) * d * 22) % 1 + 1) % 1 - .5) < .17) return [196, 32, 42];
    return [249, 247, 240];
  }), { roughness: .6, clearcoat: .15 });
  b.rotation.set(.4, .3, .3); return b;
}
function pelotaOvalada(r, tipo) {
  const g = new THREE.SphereGeometry(r, 128, 96), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / r; const k = tipo === "nfl" ? 1 - .10 * Math.pow(Math.abs(y), 3) : 1; p.setXYZ(i, p.getX(i) * .62 * k, p.getY(i) * (tipo === "nfl" ? 1.06 : .98), p.getZ(i) * .62 * k); }
  g.computeVertexNormals();
  const map = textura(lienzo(1024, 1024, (c) => {
    if (tipo === "nfl") {
      c.fillStyle = "#8a431f"; c.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 26000; i++) { c.fillStyle = azar() > .5 ? "#7a3818" : "#9a5029"; c.fillRect(azar() * 1024, azar() * 1024, 3, 3); }
      c.fillStyle = "#f6f3ee"; c.fillRect(0, 232, 1024, 34); c.fillRect(0, 758, 1024, 34);
      c.strokeStyle = "#5c270f"; c.lineWidth = 5; for (const x of [0, 256, 512, 768]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 1024); c.stroke(); }
    } else {
      c.fillStyle = "#f7fafc"; c.fillRect(0, 0, 1024, 1024);
      c.fillStyle = "#0a5fa8"; for (const x of [0, 512]) { c.beginPath(); c.moveTo(x + 40, 180); c.quadraticCurveTo(x + 260, 512, x + 40, 844); c.lineTo(x + 130, 844); c.quadraticCurveTo(x + 400, 512, x + 130, 180); c.fill(); }
      c.fillStyle = "#001a32"; c.fillRect(0, 0, 1024, 84); c.fillRect(0, 940, 1024, 84);
      c.strokeStyle = "#c3d2de"; c.lineWidth = 4; for (const x of [0, 256, 512, 768]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 1024); c.stroke(); }
    }
  }));
  const grupo = new THREE.Group();
  malla(g, new THREE.MeshPhysicalMaterial({ map, roughness: .58, clearcoat: .25, bumpMap: textura(ruido(256, 220), { rep: [8, 8], color: false }), bumpScale: 1 }), null, grupo);
  if (tipo === "nfl") for (let i = -3; i <= 3; i++) { const a = malla(new THREE.CapsuleGeometry(r * .028, r * .17, 6, 12), mat("#f6f3ee", { roughness: .7 }), [0, i * r * .115, r * .63 * Math.cos(i * .11)], grupo); a.rotation.z = Math.PI / 2; }
  if (tipo === "nfl") malla(new THREE.CapsuleGeometry(r * .02, r * .78, 6, 12), mat("#f6f3ee", { roughness: .7 }), [0, 0, r * .632], grupo);
  return grupo;
}
function trofeo() {
  const g = new THREE.Group(), oro = new THREE.MeshPhysicalMaterial({ color: "#e9b949", metalness: 1, roughness: .2, clearcoat: .4 });
  const perfil = [[0, 0], [.30, 0], [.31, .03], [.27, .07], [.10, .12], [.055, .2], [.05, .34], [.085, .40], [.055, .45], [.12, .52], [.27, .66], [.345, .86], [.365, 1.08], [.385, 1.10], [.38, 1.125], [.345, 1.12], [.325, .9], [.25, .7], [0, .58]].map((p) => new THREE.Vector2(...p));
  malla(new THREE.LatheGeometry(perfil, 96), oro, [0, .2, 0], g);
  for (const l of [-1, 1]) { const c = new THREE.CatmullRomCurve3([[.355, 1.02], [.52, 1.03], [.585, .86], [.47, .68], [.24, .63]].map(([x, y]) => new V3(l * x, y + .2, 0))); malla(new THREE.TubeGeometry(c, 60, .027, 14), oro, null, g); }
  malla(new THREE.CylinderGeometry(.34, .38, .2, 64), mat("#001a32", { roughness: .3 }), [0, .1, 0], g);
  return g;
}
function autoF1({ colores = ["#0a63b0", "#ff7ab8", "#ffffff"], numero } = {}) {
  const g = new THREE.Group(), [c1, c2, c3 = "#ffffff"] = colores, A = mat(c1, { clearcoat: 1, roughness: .28 }), B = mat(c2, { clearcoat: 1, roughness: .28 }), N = mat("#14181d", { roughness: .55, clearcoat: .3 }), C = mat(c3, { clearcoat: 1, roughness: .3 });
  // Cuerpo por secciones: [z, ancho, alto, altura del centro]
  const cuerpo = (sec, m, exp = 2.6) => {
    const nA = 48, p = [], k = [], u = [];
    sec.forEach(([z, w, h, y], j) => { for (let i = 0; i <= nA; i++) { const a = i / nA * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 2 / exp; p.push(w * Math.sign(c) * Math.pow(Math.abs(c), e), y + h * Math.sign(s) * Math.pow(Math.abs(s), e), z); u.push(i / nA, j / sec.length); } });
    for (let j = 0; j < sec.length - 1; j++) for (let i = 0; i < nA; i++) { const a = j * (nA + 1) + i, b = a + nA + 1; k.push(a, b, a + 1, b, b + 1, a + 1); }
    const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); q.setAttribute("uv", new THREE.Float32BufferAttribute(u, 2)); q.setIndex(k); q.computeVertexNormals();
    m = m.clone(); m.side = THREE.DoubleSide; return malla(q, m, null, g);
  };
  const suave = (sec, n = 6) => { const o = [], cr = [0, 1, 2, 3].map((d) => new THREE.CatmullRomCurve3(sec.map((s, i) => new V3(i, s[d], 0)))); const N0 = (sec.length - 1) * n; for (let i = 0; i <= N0; i++) o.push(cr.map((c) => c.getPoint(i / N0).y)); return o; };
  cuerpo(suave([[2.75, .05, .04, .28], [2.5, .12, .07, .3], [1.9, .17, .12, .36], [1.2, .25, .18, .43], [.55, .34, .23, .47], [0, .37, .25, .48], [-.7, .3, .27, .5], [-1.5, .19, .2, .47], [-2.2, .1, .11, .42]]), A);
  for (const l of [-1, 1]) { const po = cuerpo(suave([[.62, .02, .02, .42], [.5, .2, .19, .42], [.1, .26, .21, .4], [-.6, .24, .18, .36], [-1.3, .13, .11, .3], [-1.8, .03, .03, .26]]), A, 3.4); po.position.x = l * .5; }
  cuerpo(suave([[-.02, .1, .02, .72], [-.16, .13, .15, .84], [-.7, .1, .13, .78], [-1.5, .04, .08, .66], [-2.1, .012, .03, .56]]), B);
  malla(new RoundedBoxGeometry(1.42, .035, 3.3, 3, .015), N, [0, .11, -.35], g);
  // alerones
  malla(new RoundedBoxGeometry(1.86, .03, .4, 3, .012), B, [0, .16, 2.72], g).rotation.x = .08;
  malla(new RoundedBoxGeometry(1.8, .025, .22, 3, .01), A, [0, .245, 2.5], g).rotation.x = .3;
  for (const l of [-1, 1]) malla(new RoundedBoxGeometry(.028, .24, .56, 3, .012), A, [l * .93, .22, 2.6], g);
  malla(new RoundedBoxGeometry(1.06, .035, .34, 3, .012), A, [0, .98, -2.42], g).rotation.x = .2;
  malla(new RoundedBoxGeometry(1.06, .03, .2, 3, .012), B, [0, 1.09, -2.58], g).rotation.x = .55;
  for (const l of [-1, 1]) malla(new RoundedBoxGeometry(.03, .56, .56, 3, .012), A, [l * .53, .84, -2.46], g);
  malla(new THREE.BoxGeometry(.05, .5, .1), N, [0, .7, -2.35], g);
  // halo, habitáculo y casco
  malla(new THREE.SphereGeometry(.235, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), N, [0, .61, .26], g).scale.set(1, .3, 1.7);
  malla(new THREE.SphereGeometry(.15, 40, 32), C, [0, .8, .16], g).scale.set(.92, 1, 1.12);
  malla(new THREE.SphereGeometry(.146, 32, 20, Math.PI * .1, Math.PI * .8, Math.PI * .36, Math.PI * .2), mat("#0c1218", { roughness: .1, clearcoat: 1 }), [0, .8, .185], g).scale.set(1, 1, 1.1);
  malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-.27, .7, -.2], [-.28, .9, .1], [-.2, .955, .42], [0, .95, .62], [.2, .955, .42], [.28, .9, .1], [.27, .7, -.2]].map((p) => new V3(...p))), 80, .026, 12), N, null, g);
  malla(new THREE.CylinderGeometry(.018, .026, .4, 12), N, [0, .78, .66], g).rotation.x = .35;
  // ruedas
  const goma = new THREE.MeshStandardMaterial({ color: "#17191c", roughness: .82 }), aro = mat("#3b4148", { metalness: .8, roughness: .35 }), banda = new THREE.MeshStandardMaterial({ color: "#f3d21b", roughness: .7 });
  for (const [x, z, r, a] of [[.8, 1.72, .345, .3], [-.8, 1.72, .345, .3], [.79, -1.78, .355, .39], [-.79, -1.78, .355, .39]]) {
    const q = new THREE.Group(); q.position.set(x, r, z); g.add(q); const s = Math.sign(x);
    const perfil = [[.2, -a / 2], [r - .03, -a / 2], [r, -a / 2 + .045], [r, a / 2 - .045], [r - .03, a / 2], [.2, a / 2]].map((v) => new THREE.Vector2(...v));
    malla(new THREE.LatheGeometry(perfil, 72), goma, null, q).rotation.z = Math.PI / 2;
    const dis = malla(new THREE.CylinderGeometry(.205, .205, a * .9, 48), aro, null, q); dis.rotation.z = Math.PI / 2;
    const an = malla(new THREE.TorusGeometry(r - .075, .010, 8, 72), banda, [s * (a / 2 + .001), 0, 0], q); an.rotation.y = Math.PI / 2;
    malla(new THREE.CylinderGeometry(.045, .045, .03, 24), B, [s * (a / 2), 0, 0], q).rotation.z = Math.PI / 2;
    for (const dy of [.06, -.06]) { const br = malla(new THREE.CylinderGeometry(.014, .014, .62, 8), N, [x * .52, r + dy, z - Math.sign(z) * .08], g); br.rotation.z = Math.PI / 2 + s * .1; }
  }
  if (numero != null) { const t = textura(lienzo(256, 256, (c) => { c.font = "400 190px Anton"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = luminancia(c1) > .4 ? "#0b1a2b" : "#fff"; c.fillText(numero, 128, 138); })); const pl = new THREE.Mesh(new THREE.PlaneGeometry(.27, .27), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .4 })); pl.position.set(0, .578, 1.45); pl.rotation.set(-1.36, 0, 0); g.add(pl); }
  return g;
}
function palo(largo = 1.4, color = "#0a5fa8") {
  const g = new THREE.Group(); const c = new THREE.CatmullRomCurve3([[0, largo, 0], [0, .25, 0], [.03, .08, 0], [.13, .015, 0], [.22, .05, 0]].map((p) => new V3(...p)));
  malla(new THREE.TubeGeometry(c, 90, .024, 12), mat(color), null, g); return g;
}
function paloHielo(color) {
  const g = new THREE.Group(), cinta = mat("#14181c", { roughness: .8, clearcoat: 0 });
  malla(new RoundedBoxGeometry(.06, 2.2, .085, 3, .015), mat(color), [0, 1.12, 0], g); malla(new RoundedBoxGeometry(.066, .34, .092, 3, .015), cinta, [0, 2.08, 0], g);
  const hoja = malla(new RoundedBoxGeometry(.62, .15, .05, 4, .02), cinta, [.27, .07, 0], g); hoja.rotation.z = -.42; return g;
}
function raqueta(color = "#0a5fa8") {
  const g = new THREE.Group(), m = mat(color, { clearcoat: 1 });
  const an = malla(new THREE.TorusGeometry(.34, .022, 14, 90), m, [0, 1.12, 0], g); an.scale.set(.82, 1.06, 1);
  malla(new THREE.CylinderGeometry(.026, .03, .52, 16), mat("#10202e", { roughness: .8, clearcoat: 0 }), [0, .26, 0], g);
  for (const l of [-1, 1]) malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, .5, 0], [l * .06, .62, 0], [l * .15, .82, 0]].map((p) => new V3(...p))), 24, .018, 10), m, null, g);
  const cu = new THREE.LineBasicMaterial({ color: "#f4f8fb" }), p = [];
  for (let i = -8; i <= 8; i++) { const x = i / 8.6 * .275, h = .355 * Math.sqrt(Math.max(0, 1 - (x / .279) ** 2)); p.push(x, 1.12 - h, 0, x, 1.12 + h, 0); const y = i / 8.6 * .355, w = .275 * Math.sqrt(Math.max(0, 1 - (y / .36) ** 2)); p.push(-w, 1.12 + y, 0, w, 1.12 + y, 0); }
  const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.add(new THREE.LineSegments(q, cu)); return g;
}
function pala(color = "#0a8bd0") {
  const g = new THREE.Group(), f = new THREE.Shape(), goma = mat("#10202e", { roughness: .8, clearcoat: 0 });
  f.moveTo(-.05, .56); f.bezierCurveTo(-.10, .70, -.35, .80, -.35, 1.10); f.bezierCurveTo(-.35, 1.36, -.19, 1.49, 0, 1.49); f.bezierCurveTo(.19, 1.49, .35, 1.36, .35, 1.10); f.bezierCurveTo(.35, .80, .10, .70, .05, .56); f.closePath();
  for (const [y, xs] of [[1.36, [-.07, .07]], [1.26, [-.18, -.06, .06, .18]], [1.15, [-.22, -.11, 0, .11, .22]], [1.04, [-.22, -.11, 0, .11, .22]], [.93, [-.15, -.05, .05, .15]]]) for (const x of xs) { const h = new THREE.Path(); h.absarc(x, y, .021, 0, Math.PI * 2, true); f.holes.push(h); }
  const cara = new THREE.ExtrudeGeometry(f, { depth: .05, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 4, curveSegments: 40 }); cara.translate(0, 0, -.025);
  malla(cara, mat(color, { roughness: .28, clearcoat: 1 }), null, g);
  const canto = new THREE.CatmullRomCurve3(f.getPoints(60).map((p) => new V3(p.x * 1.035, 1.03 + (p.y - 1.03) * 1.03, 0))); malla(new THREE.TubeGeometry(canto, 220, .022, 10, false), mat("#f4f8fb", { clearcoat: 1 }), null, g);
  malla(new THREE.CylinderGeometry(.034, .037, .50, 24), goma, [0, .34, 0], g); malla(new THREE.CylinderGeometry(.044, .044, .035, 24), goma, [0, .09, 0], g);
  for (let y = .14; y < .56; y += .055) malla(new THREE.TorusGeometry(.037, .004, 6, 24), mat("#2b4256"), [0, y, 0], g).rotation.x = Math.PI / 2 + .25;
  return g;
}

// ───────────────────────── canchas
function suelo(esc, map, { m = 60, rug = .9, bump, reflejo = .25, cerca = 15, lejos = 30, tinte } = {}) {
  const geo = new THREE.PlaneGeometry(m, m); geo.rotateX(-Math.PI / 2);
  const hacer = (fundido) => {
    const x = new THREE.MeshStandardMaterial({ map, roughness: rug, envMapIntensity: reflejo, transparent: fundido, color: tinte || "#fff" });
    if (bump) { x.bumpMap = bump; x.bumpScale = 1.4; }
    if (fundido) x.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vMundo;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvMundo=(modelMatrix*vec4(position,1.)).xyz;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vMundo;").replace("#include <dithering_fragment>", `#include <dithering_fragment>\ngl_FragColor.a*=1.-smoothstep(${(cerca * .35).toFixed(2)},${cerca.toFixed(2)},distance(vMundo,cameraPosition));`);
    };
    const o = new THREE.Mesh(geo, x); o.receiveShadow = true; return o;
  };
  const a = hacer(true); a.layers.set(0); const b = hacer(false); b.layers.set(1); esc.add(a, b);
}
const fondo = (o) => { o.traverse((x) => x.layers.set(1)); return o; };
const pasto = (lineas, { a = "#3f8a37", b = "#4c9a41", franja = 5, m = 60 } = {}) => textura(lienzo(4096, 4096, (g, n) => {
  const u = n / m;
  for (let i = 0; i < m / franja; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(0, i * franja * u, n, franja * u + 1); }
  for (let i = 0; i < 420000; i++) { const x = azar() * n, y = azar() * n; g.fillStyle = azar() > .5 ? "rgba(24,74,22,.20)" : "rgba(176,220,120,.16)"; g.fillRect(x, y, 1.6, 3 + azar() * 6); }
  g.translate(n / 2, n / 2); g.scale(u, u); g.strokeStyle = g.fillStyle = "rgba(255,255,255,.94)"; g.lineWidth = .11; lineas?.(g);
}));
function tribunas(esc, { acento = ["#7fb4dc", "#ffffff"], radio = 25, alto = 1 } = {}) {
  const g = new THREE.Group(), filas = 20, gente = [], colores = [...acento, ...acento, "#dfe9f1", "#9db4c6", "#5f7d96", "#ffffff", "#c9d8e4"];
  for (let f = 0; f < filas; f++) {
    const r = radio + f * .85, y = .9 + f * .52 * alto + (f > 9 ? 1.4 : 0);
    const esc1 = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .52, 120, 1, true, Math.PI * .62, Math.PI * .76), new THREE.MeshStandardMaterial({ color: f % 2 ? "#c7d6e2" : "#d6e2ec", side: THREE.DoubleSide, roughness: .9 })); esc1.position.y = y - .3; g.add(esc1);
    for (let a = Math.PI * .63; a < Math.PI * 1.37; a += .52 / r) if (azar() > .13) gente.push([Math.sin(a) * (r + .3), y + .22 + azar() * .08, Math.cos(a) * (r + .3), azar()]);
  }
  const inst = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.17, .3, 3, 8), new THREE.MeshStandardMaterial({ roughness: .8 }), gente.length), M = new THREE.Matrix4(), C = new THREE.Color();
  gente.forEach(([x, y, z, q], i) => { M.makeTranslation(x, y, z); inst.setMatrixAt(i, M); inst.setColorAt(i, C.set(colores[Math.floor(q * colores.length)])); });
  g.add(inst);
  const baranda = new THREE.Mesh(new THREE.CylinderGeometry(radio - .7, radio - .7, 1.1, 120, 1, true, Math.PI * .6, Math.PI * .8), new THREE.MeshStandardMaterial({ color: "#0a3558", side: THREE.DoubleSide, roughness: .5 })); baranda.position.y = .55; g.add(baranda);
  const techo = new THREE.Mesh(new THREE.RingGeometry(radio + 8, radio + 20, 100, 1), new THREE.MeshStandardMaterial({ color: "#f4f9fd", side: THREE.DoubleSide, roughness: .6 })); techo.rotation.x = Math.PI / 2; techo.position.y = 15.4 * alto + 1; g.add(techo);
  for (const a of [Math.PI * .80, Math.PI * .97, Math.PI * 1.2]) {
    const t = new THREE.Group(); t.position.set(Math.sin(a) * (radio + 10), 0, Math.cos(a) * (radio + 10)); t.lookAt(0, 0, 0);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(.16, .28, 19, 12), new THREE.MeshStandardMaterial({ color: "#aabccb" })); p.position.y = 9.5; t.add(p);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.3, .3), new THREE.MeshBasicMaterial({ color: "#ffffff" })); panel.position.y = 19.4; t.add(panel); g.add(t);
  }
  esc.add(fondo(g));
}
function redRect(p, x0, x1, y0, y1, z0, z1, paso) { for (let x = x0; x <= x1 + 1e-6; x += paso) p.push(x, y0, z0, x, y1, z1); for (let y = 0; y <= 1 + 1e-6; y += paso / Math.hypot(y1 - y0, z1 - z0)) p.push(x0, y0 + (y1 - y0) * y, z0 + (z1 - z0) * y, x1, y0 + (y1 - y0) * y, z0 + (z1 - z0) * y); }
function lineas3d(p, color, op) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity: op })); }
function arco(ancho, alto, hondo, color = "#ffffff", r = .06, paso = .16) {
  const g = new THREE.Group(), m = mat(color, { roughness: .3 });
  for (const x of [-ancho / 2, ancho / 2]) { malla(new THREE.CylinderGeometry(r, r, alto, 20), m, [x, alto / 2, 0], g); malla(new THREE.CylinderGeometry(r * .5, r * .5, Math.hypot(alto, hondo), 10), m, [x, alto / 2, -hondo / 2], g).rotation.x = Math.atan2(hondo, alto); }
  malla(new THREE.CylinderGeometry(r, r, ancho + 2 * r, 20), m, [0, alto, 0], g).rotation.z = Math.PI / 2;
  const p = []; redRect(p, -ancho / 2, ancho / 2, alto, 0, 0, -hondo, paso);
  for (const x of [-ancho / 2, ancho / 2]) for (let y = 0; y <= alto; y += paso) p.push(x, y, 0, x, y, -hondo * (1 - y / alto));
  g.add(lineas3d(p, "#ffffff", .7)); return g;
}
const CANCHAS = {
  futbol(e, o) { suelo(e, pasto((g) => { g.strokeRect(-9, -7.6, 18, 5.2); g.strokeRect(-20.15, -7.6, 40.3, 16.5); g.beginPath(); g.moveTo(-30, -7.6); g.lineTo(30, -7.6); g.stroke(); g.beginPath(); g.arc(0, 3.4, 9.15, .2 * Math.PI, .8 * Math.PI); g.stroke(); })); tribunas(e, o); const a = arco(7.32, 2.44, 2); a.position.set(1.1, 0, -7.6); a.rotation.y = -.12; e.add(fondo(a)); },
  rugby(e, o) { suelo(e, pasto((g) => { for (const y of [-7, 4]) { g.beginPath(); g.moveTo(-30, y); g.lineTo(30, y); g.stroke(); } g.setLineDash([1.2, 1]); g.beginPath(); g.moveTo(-30, -1.5); g.lineTo(30, -1.5); g.stroke(); }, { a: "#4a9341", b: "#56a24b" })); tribunas(e, o); const h = new THREE.Group(), m = mat("#fff"); for (const x of [-2.8, 2.8]) { malla(new THREE.CylinderGeometry(.09, .1, 13, 16), m, [x, 6.5, 0], h); malla(new THREE.CylinderGeometry(.3, .3, 2, 24), mat("#0a5fa8"), [x, 1, 0], h); } malla(new THREE.CylinderGeometry(.08, .08, 5.6, 16), m, [0, 3, 0], h).rotation.z = Math.PI / 2; h.position.set(1, 0, -7); e.add(fondo(h)); },
  nfl(e, o) {
    suelo(e, pasto((g) => { for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(-30, i * 4.57); g.lineTo(30, i * 4.57); g.stroke(); } for (let i = -30; i <= 30; i++) for (const x of [-2.8, 2.8, -20, 20]) g.fillRect(x - .3, i * .914, .6, .09); g.font = "3px Anton"; g.textAlign = "center"; for (const [y, t] of [[-4.6, "1 0"], [4.55, "2 0"]]) { g.fillText(t, 9.4, y + 1.1); g.fillText(t, -9.4, y + 1.1); } }, { franja: 4.57, a: "#478f3e", b: "#53a048" })); tribunas(e, o);
    const u = new THREE.Group(), m = mat("#f2c71d", { roughness: .35 }); malla(new THREE.CylinderGeometry(.12, .14, 3, 16), m, [0, 1.5, -1.2], u); malla(new THREE.CylinderGeometry(.1, .1, 1.3, 16), m, [0, 3, -.6], u).rotation.x = Math.PI / 2; malla(new THREE.CylinderGeometry(.09, .09, 5.64, 16), m, [0, 3.05, 0], u).rotation.z = Math.PI / 2; for (const x of [-2.82, 2.82]) malla(new THREE.CylinderGeometry(.07, .07, 9, 16), m, [x, 7.5, 0], u); u.position.set(1.4, 0, -13); e.add(fondo(u));
  },
  basquet(e, o) {
    const [, pintura = "#0a5fa8"] = [0, o.pintura];
    suelo(e, textura(lienzo(4096, 4096, (g, n) => {
      const u = n / 40; g.fillStyle = "#d8a566"; g.fillRect(0, 0, n, n); const t = ["#dcab6d", "#d29d5c", "#e0b279", "#cf9853", "#d9a666"];
      for (let x = 0; x < 40; x += .16) for (let y = -azar() * 2; y < 40;) { const l = 1.3 + azar() * 1.6; g.fillStyle = t[Math.floor(azar() * 5)]; g.fillRect(x * u, y * u, .157 * u, l * u - 1.5); y += l; }
      for (let i = 0; i < 9000; i++) { g.fillStyle = "rgba(120,72,24,.10)"; g.fillRect(azar() * n, azar() * n, 1.4, 20 + azar() * 80); }
      g.translate(n / 2, n / 2); g.scale(u, u); g.fillStyle = pintura; g.globalAlpha = .9; g.fillRect(-2.45, -7.6, 4.9, 5.8); g.globalAlpha = 1; g.strokeStyle = "#fff"; g.lineWidth = .07; g.strokeRect(-2.45, -7.6, 4.9, 5.8); g.beginPath(); g.arc(0, -1.8, 1.8, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(-12, -7.6); g.lineTo(12, -7.6); g.stroke(); g.beginPath(); g.arc(0, -6, 7.24, .06 * Math.PI, .94 * Math.PI); g.stroke();
    })), { m: 40, rug: .2, reflejo: .55 }); tribunas(e, { ...o, radio: 15, alto: .8 });
    const h = new THREE.Group(), m = mat("#23476a"); malla(new THREE.BoxGeometry(.34, 3.1, .34), m, [0, 1.55, -1.9], h); malla(new THREE.BoxGeometry(.24, .24, 1.9), m, [0, 3.1, -1], h); malla(new RoundedBoxGeometry(1.83, 1.07, .05, 3, .02), new THREE.MeshPhysicalMaterial({ color: "#f3faff", roughness: .1, transparent: true, opacity: .82 }), [0, 3.43, 0], h);
    for (const [w, a, y] of [[.61, .46, 3.3], [1.83, 1.07, 3.43]]) for (const [dx, dy, lx, ly] of [[0, a / 2, w, .04], [0, -a / 2, w, .04], [w / 2, 0, .04, a], [-w / 2, 0, .04, a]]) malla(new THREE.BoxGeometry(lx, ly, .02), mat("#d2482a"), [dx, y + dy, .035], h);
    malla(new THREE.TorusGeometry(.23, .014, 10, 48), mat("#e4572e"), [0, 3.05, .4], h).rotation.x = Math.PI / 2;
    const p = []; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, b = (i + 1.6) / 14 * 6.283, c = (i - 1.6) / 14 * 6.283; for (const q of [b, c]) p.push(Math.cos(a) * .23, 3.05, .4 + Math.sin(a) * .23, Math.cos(q) * .13, 2.62, .4 + Math.sin(q) * .13); } h.add(lineas3d(p, "#ffffff", .95));
    h.scale.setScalar(.92); h.position.set(1.55, 0, -7.2); h.rotation.y = -.14; e.add(fondo(h));
  },
  tenis(e, o) {
    const s = { dura: ["#2f7cc0", "#5fa36a"], polvo: ["#c8693a", "#bb5f33"], cesped: ["#5aa74e", "#4f9a45"] }[o.superficie || "dura"];
    suelo(e, textura(lienzo(4096, 4096, (g, n) => { const u = n / 40; g.fillStyle = s[1]; g.fillRect(0, 0, n, n); g.translate(n / 2, n / 2); g.scale(u, u); g.fillStyle = s[0]; g.fillRect(-5.485, -16, 10.97, 23.77); g.strokeStyle = "#fff"; g.lineWidth = .07; g.strokeRect(-5.485, -16, 10.97, 23.77); g.strokeRect(-4.115, -16, 8.23, 23.77); g.strokeRect(-4.115, -10.5, 8.23, 12.8); g.beginPath(); g.moveTo(0, -10.5); g.lineTo(0, 2.3); g.stroke(); g.setTransform(1, 0, 0, 1, 0, 0); for (let i = 0; i < 260000; i++) { g.fillStyle = azar() > .5 ? "rgba(0,0,0,.055)" : "rgba(255,255,255,.06)"; g.fillRect(azar() * n, azar() * n, 2.4, 2.4); } })), { m: 40, rug: .85 }); tribunas(e, { ...o, radio: 17, alto: .8 });
    const r = new THREE.Group(); for (const x of [-6.4, 6.4]) malla(new THREE.CylinderGeometry(.06, .06, 1.07, 16), mat("#0a3558"), [x, .53, 0], r); malla(new THREE.BoxGeometry(12.8, .07, .03), mat("#fff"), [0, 1, 0], r); const p = []; redRect(p, -6.4, 6.4, 0, 1, 0, 0, .09); r.add(lineas3d(p, "#0a2a44", .55)); r.position.z = -4.1; e.add(fondo(r));
  },
  padel(e, o) {
    // Media cancha con la red adelante y las paredes de vidrio al fondo: 10 × 20 m, saque a 6,95 m de la red.
    suelo(e, textura(lienzo(4096, 4096, (g, n) => { const u = n / 40; g.fillStyle = "#dfe9f1"; g.fillRect(0, 0, n, n); g.translate(n / 2, n / 2); g.scale(u, u); g.fillStyle = "#1a66b8"; g.fillRect(-5, -9.5, 10, 20); for (let i = 0; i < 60000; i++) { g.fillStyle = azar() > .5 ? "rgba(0,28,80,.13)" : "rgba(210,232,255,.10)"; g.fillRect(-5 + azar() * 10, -9.5 + azar() * 20, .018, .05); } g.strokeStyle = "#fff"; g.lineWidth = .07; for (const y of [-6.45, 7.45]) { g.beginPath(); g.moveTo(-5, y); g.lineTo(5, y); g.stroke(); } g.beginPath(); g.moveTo(0, -6.45); g.lineTo(0, 7.45); g.stroke(); })), { m: 40, rug: .92 });
    tribunas(e, { ...o, radio: 15, alto: .85 });
    const c = new THREE.Group(), acero = mat("#12344f", { roughness: .4 }), vidrio = new THREE.MeshPhysicalMaterial({ color: "#d8efff", roughness: .04, transparent: true, opacity: .20, side: THREE.DoubleSide }), malla3 = [];
    for (let i = 0; i <= 5; i++) malla(new THREE.BoxGeometry(.07, i % 5 ? 3 : 4, .07), acero, [-5 + i * 2, i % 5 ? 1.5 : 2, -9.5], c);
    for (const y of [3, 4]) malla(new THREE.BoxGeometry(10, .06, .06), acero, [0, y, -9.5], c); malla(new THREE.PlaneGeometry(10, 3), vidrio, [0, 1.5, -9.5], c); redRect(malla3, -5, 5, 3, 4, -9.5, -9.5, .12);
    for (const x of [-5, 5]) { for (const [z, h] of [[-7.5, 3], [-5.5, 3], [-3.5, 3]]) malla(new THREE.BoxGeometry(.07, h, .07), acero, [x, h / 2, z], c); malla(new THREE.BoxGeometry(.06, .06, 6), acero, [x, 3, -6.5], c); malla(new THREE.PlaneGeometry(4, 3), vidrio, [x, 1.5, -7.5], c).rotation.y = Math.PI / 2; for (let z = -5.5; z <= -3.5; z += .12) malla3.push(x, 0, z, x, 3, z); for (let y = 0; y <= 3; y += .12) malla3.push(x, y, -5.5, x, y, -3.5); }
    c.add(lineas3d(malla3, "#1d4a6e", .5));
    malla(new THREE.BoxGeometry(10, .07, .03), mat("#fff"), [0, .9, -2.6], c); const p = []; redRect(p, -5, 5, 0, .9, -2.6, -2.6, .09); c.add(lineas3d(p, "#0a2a44", .55)); for (const x of [-5, 5]) malla(new THREE.CylinderGeometry(.05, .05, .95, 16), acero, [x, .47, -2.6], c);
    e.add(fondo(c));
  },
  hielo(e, o) {
    suelo(e, textura(lienzo(4096, 4096, (g, n) => { const u = n / 40; g.fillStyle = "#eef6fc"; g.fillRect(0, 0, n, n); g.translate(n / 2, n / 2); g.scale(u, u); g.fillStyle = "#c8323c"; g.fillRect(-20, -6.05, 40, .08); g.fillStyle = "#1d6fc0"; g.fillRect(-20, 4, 40, .32); g.strokeStyle = "#c8323c"; g.lineWidth = .06; for (const x of [-5.5, 7]) { g.beginPath(); g.arc(x, -.6, 3.2, 0, 7); g.stroke(); g.beginPath(); g.arc(x, -.6, .3, 0, 7); g.fillStyle = "#c8323c"; g.fill(); } g.fillStyle = "#bfe0f7"; g.beginPath(); g.arc(1.2, -6, 1.8, 0, Math.PI); g.fill(); g.lineWidth = .012; g.strokeStyle = "rgba(120,160,190,.30)"; for (let i = 0; i < 900; i++) { const x = azar() * 40 - 20, y = azar() * 40 - 20, a = azar() * 6; g.beginPath(); g.arc(x, y, .6 + azar() * 3, a, a + .5); g.stroke(); } })), { m: 40, rug: .12, reflejo: .7 }); tribunas(e, { ...o, radio: 17, alto: .85 });
    const v = new THREE.Mesh(new THREE.CylinderGeometry(12.6, 12.6, 1.1, 100, 1, true, Math.PI * .6, Math.PI * .8), new THREE.MeshStandardMaterial({ color: "#fbfdff", side: THREE.DoubleSide })); v.position.y = .55; e.add(fondo(v)); const z = new THREE.Mesh(new THREE.CylinderGeometry(12.55, 12.55, .2, 100, 1, true, Math.PI * .6, Math.PI * .8), new THREE.MeshStandardMaterial({ color: "#f3c623", side: THREE.DoubleSide })); z.position.y = .1; e.add(fondo(z));
    const a = arco(1.83, 1.22, 1, "#d2323c", .05, .1); a.scale.setScalar(1.35); a.position.set(1.2, 0, -6); e.add(fondo(a));
  },
  cesped(e, o) { suelo(e, textura(lienzo(4096, 4096, (g, n) => { const u = n / 50; g.fillStyle = "#1f77bd"; g.fillRect(0, 0, n, n); for (let i = 0; i < 260000; i++) { g.fillStyle = azar() > .5 ? "rgba(0,30,70,.10)" : "rgba(255,255,255,.07)"; g.fillRect(azar() * n, azar() * n, 2, 4); } g.translate(n / 2, n / 2); g.scale(u, u); g.strokeStyle = "#fff"; g.lineWidth = .09; g.beginPath(); g.moveTo(-25, -7); g.lineTo(25, -7); g.stroke(); g.beginPath(); g.arc(1, -7, 14.63, 0, Math.PI); g.stroke(); })), { m: 50, rug: .8 }); tribunas(e, o); const a = arco(3.66, 2.14, 1.2, "#fff", .05, .14); a.position.set(1, 0, -7); e.add(fondo(a)); },
  beisbol(e, o) { suelo(e, textura(lienzo(4096, 4096, (g, n) => { const u = n / 60; for (let i = 0; i < 15; i++) for (let j = 0; j < 15; j++) { g.fillStyle = (i + j) % 2 ? "#4f9a45" : "#5aa74e"; g.fillRect(i * 4 * u, j * 4 * u, 4 * u + 1, 4 * u + 1); } g.save(); g.translate(n / 2, n / 2); g.scale(u, u); g.fillStyle = "#c1845a"; g.beginPath(); g.arc(1, 1.6, 4.2, 0, 7); g.fill(); g.beginPath(); g.arc(1, -17, 2.8, 0, 7); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = .12; g.beginPath(); g.moveTo(1, 1.6); g.lineTo(-24, -23.4); g.moveTo(1, 1.6); g.lineTo(26, -23.4); g.stroke(); g.restore(); for (let i = 0; i < 300000; i++) { g.fillStyle = azar() > .5 ? "rgba(24,64,22,.13)" : "rgba(255,240,190,.10)"; g.fillRect(azar() * n, azar() * n, 2, 4); } }))); tribunas(e, o); },
  ring(e, o) { suelo(e, textura(lienzo(1024, 1024, (g, n) => { g.fillStyle = "#e8f0f6"; g.fillRect(0, 0, n, n); g.drawImage(ruido(512, 26, 232), 0, 0, n, n); g.globalAlpha = .75; g.fillStyle = "#dbe9f4"; g.fillRect(0, 0, n, n); })), { m: 12, rug: .85 }); tribunas(e, { ...o, radio: 14, alto: .8 }); const r = new THREE.Group(); for (const x of [-5.4, 5.4]) malla(new THREE.CylinderGeometry(.12, .12, 1.7, 20), mat(x < 0 ? "#c8323c" : "#0a5fa8"), [x, .85, -4.6], r); for (const [y, c] of [[.45, "#c8323c"], [.8, "#ffffff"], [1.15, "#ffffff"], [1.5, "#0a5fa8"]]) malla(new THREE.CylinderGeometry(.032, .032, 10.8, 12), mat(c), [0, y, -4.6], r).rotation.z = Math.PI / 2; e.add(fondo(r)); },
  pista(e, o) {
    suelo(e, textura(lienzo(4096, 4096, (g, n) => { const u = n / 60; g.fillStyle = "#5aa74e"; g.fillRect(0, 0, n, n); for (let i = 0; i < 140000; i++) { g.fillStyle = azar() > .5 ? "rgba(24,74,22,.2)" : "rgba(176,220,120,.16)"; g.fillRect(azar() * n, azar() * n, 2, 5); } g.translate(n / 2, n / 2); g.scale(u, u); const arco1 = (r, w, c, dash) => { g.beginPath(); g.setLineDash(dash || []); g.lineWidth = w; g.strokeStyle = c; g.arc(-34, 4, r, -1.35, 1.2); g.stroke(); }; arco1(36, 13, "#4d545c"); arco1(42.9, 1, "#f5f7f9"); arco1(42.9, 1, "#d2323c", [1.6, 1.6]); arco1(29.1, 1, "#f5f7f9"); arco1(29.1, 1, "#d2323c", [1.6, 1.6]); arco1(42.2, .16, "#fff"); arco1(29.8, .16, "#fff"); g.setLineDash([]); g.lineWidth = .7; g.strokeStyle = "rgba(20,22,26,.28)"; for (const r of [35.2, 36.9]) { g.beginPath(); g.arc(-34, 4, r, -1.35, 1.2); g.stroke(); } g.setTransform(1, 0, 0, 1, 0, 0); for (let i = 0; i < 260000; i++) { g.fillStyle = azar() > .5 ? "rgba(0,0,0,.10)" : "rgba(255,255,255,.07)"; g.fillRect(azar() * n, azar() * n, 1.8, 1.8); } })), { rug: .88 }); tribunas(e, { ...o, radio: 27 });
    const p = new THREE.Group(), q = textura(lienzo(1024, 128, (g) => { for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? "#001a32" : "#fff"; g.fillRect(i * 32, j * 32, 32, 32); } })); malla(new THREE.BoxGeometry(27, 1.6, .4), new THREE.MeshStandardMaterial({ map: q }), [0, 6, 0], p); for (const x of [-13.3, 13.3]) malla(new THREE.BoxGeometry(.4, 6, .4), mat("#0a3558"), [x, 3, 0], p); p.position.set(1, -.9, -21); p.rotation.y = .12; e.add(fondo(p));
  },
  estudio(e) { suelo(e, textura(lienzo(64, 64, (g) => { g.fillStyle = "#e6f3fd"; g.fillRect(0, 0, 64, 64); })), { rug: .5, reflejo: .4 }); },
};
const PELOTA = { futbol: pelotaFutbol, basquet: pelotaBasquet, tenis: pelotaTenis, padel: pelotaTenis, beisbol: pelotaBeisbol, rugby: (r) => pelotaOvalada(r * 1.25, "rugby"), nfl: (r) => pelotaOvalada(r * 1.25, "nfl") };

// ───────────────────────── composición
function proyectar(p, cam) { const v = p.clone().project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }
function escapar(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]); }

window.dibujar = async function dibujar(s) {
  semilla = 7;
  await Promise.all(["400 100px Anton", "600 28px Inter", "800 25px Inter"].map((f) => document.fonts.load(f, "ÁÑÇÃ0")));
  const e = new THREE.Scene(); e.environment = entorno; e.environmentIntensity = .42; e.fog = new THREE.Fog("#e4f2fd", 16, 62);
  const luzCielo = new THREE.HemisphereLight("#eaf5ff", "#8fae8c", .85); luzCielo.layers.enableAll(); e.add(luzCielo);
  const sol = new THREE.DirectionalLight("#fff4e0", 2.75); sol.position.set(-6.5, 10, 7.5); sol.castShadow = true; sol.shadow.mapSize.set(4096, 4096); sol.shadow.radius = 5; sol.shadow.bias = -.0004; sol.shadow.normalBias = .02;
  Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 }); sol.layers.enableAll(); e.add(sol);
  const cancha = CANCHAS[s.escena] ? s.escena : "estudio";
  CANCHAS[cancha](e, { acento: s.hinchada, superficie: s.superficie, pintura: s.pintura });

  const cam = new THREE.PerspectiveCamera(29, W / H, .1, 200);
  const mira = s.auto ? [0, .55, 0] : [0, 1.02, 0];
  cam.position.set(s.auto ? -3.4 : 0, s.auto ? 1.75 : 1.62, s.auto ? 6.9 : 7.3); cam.lookAt(...mira);
  if (VERTICAL) { cam.fov = s.auto ? 52 : 47; cam.setViewOffset(W, H, s.auto ? -W * .02 : 0, -H * .20, W, H); }
  else cam.setViewOffset(W, H, -W * (s.auto ? .225 : .25), 0, W, H);
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();

  const rotulos = [], heroe = new THREE.Group(); e.add(heroe);
  if (s.auto) { const a = autoF1(s.auto); a.scale.setScalar(.80); a.rotation.y = -.10; a.position.set(-.28, 0, -.35); heroe.add(a); }
  if (s.columnas) {
    const n = s.columnas.length, max = Math.max(...s.columnas.map((c) => c.valor)), hay = s.columnas.some((c) => c.camiseta), tope = hay ? (VERTICAL ? .98 : 1.12) : VERTICAL ? 1.42 : 1.72, paso = Math.min(1.3, 3.02 / n), ancho = Math.min(.92, paso * .74);
    s.columnas.forEach((c, i) => {
      const h = Math.max(.07, c.valor / max * tope), x = (i - (n - 1) / 2) * paso, g = new RoundedBoxGeometry(ancho, h, ancho * .8, 6, Math.min(.05, h * .3));
      const caja = malla(g, mat(c.color || "#0a8bd0", { roughness: .32, clearcoat: .9 }), [x, h / 2, 0], heroe); caja.rotation.y = .0;
      if (c.camiseta) { const k = camiseta(c.camiseta), q = Math.min(1, paso / 1.18) * .98; k.scale.setScalar(q); k.position.set(x, h + .06, 0); k.rotation.y = (i - (n - 1) / 2) * -.14 - .1; heroe.add(k); }
      if (c.rotulo) rotulos.push([new V3(x, c.camiseta ? h * .5 : h + .05, c.camiseta ? ancho * .42 : 0), c.rotulo, c.camiseta ? "sobre" : "", c.camiseta ? c.color : null]);
      if (c.nombre) rotulos.push([new V3(x, .0, ancho * .42), c.nombre, "pie"]);
    });
  } else if (s.camisetas) {
    const n = s.camisetas.length, esc = n === 1 ? 1.78 : n === 2 ? 1.14 : .8, paso = n === 2 ? 1.46 : 1.02;
    s.camisetas.forEach((c, i) => { const k = camiseta(c); k.scale.setScalar(esc); k.position.set((i - (n - 1) / 2) * paso, n === 1 ? .2 : .46, n === 3 && i === 1 ? .25 : 0); k.rotation.y = n === 1 ? -.32 : (i - (n - 1) / 2) * -.42; heroe.add(k); });
  }
  if (s.trofeo) { const t = trofeo(); t.scale.setScalar(s.camisetas || s.columnas ? .8 : 1.5); t.position.set(s.camisetas || s.columnas ? 0 : 0, 0, s.camisetas || s.columnas ? .9 : 0); heroe.add(t); }
  if (s.raqueta) { const r = (cancha === "padel" ? pala : raqueta)(s.raqueta === true ? "#0a5fa8" : s.raqueta); r.scale.setScalar(1.5); r.rotation.set(-.12, -.35, -.22); r.position.set(-.45, .05, 0); heroe.add(r); }
  if (s.palo) { const color = s.palo === true ? "#0a5fa8" : s.palo, r = cancha === "hielo" ? paloHielo(color) : palo(1.9, color); r.scale.setScalar(1.05); r.rotation.set(0, cancha === "hielo" ? .25 : .5, cancha === "hielo" ? .42 : .16); r.position.set(cancha === "hielo" ? .15 : .2, .05, .2); heroe.add(r); }
  if (cancha === "hielo" && s.pelota !== false) { const d = malla(new THREE.CylinderGeometry(.2, .2, .12, 64), new THREE.MeshStandardMaterial({ color: "#0b0e11", roughness: .5, envMapIntensity: .15 }), s.palo ? [.62, .08, 1.1] : [-1.2, .08, 1.2], heroe); d.scale.setScalar(1.3); }
  else if (cancha === "cesped" && s.pelota !== false) { const b = bola(.14, esferica(128, () => [252, 253, 254])); b.position.set(-1.1, .14, 1.3); heroe.add(b); }
  else if (PELOTA[cancha] && s.pelota !== false && (!s.columnas || s.pelota)) {
    const solo = s.pelota === "grande" || (!s.camisetas && !s.columnas && !s.trofeo && !s.raqueta), r = solo ? .72 : s.raqueta ? .3 : .25, b = PELOTA[cancha](r), ov = cancha === "nfl" || cancha === "rugby";
    const lado = s.columnas ? 1.4 : s.camisetas?.length === 1 ? 1.0 : s.raqueta ? .75 : s.camisetas?.length === 2 ? 0 : 1.6;
    b.position.set(solo ? .1 : lado, solo ? (ov ? 1.0 : r) : (ov ? r * .85 : r), solo ? 0 : s.camisetas?.length === 2 ? 1.0 : 1.05); if (ov) b.rotation.set(.12, .35, solo ? -.5 : 1.15); b.traverse((x) => { x.castShadow = true; }); heroe.add(b);
  }

  heroe.traverse((x) => x.layers.set(2));
  // Pasada 1: estadio y horizonte, que después se desenfocan. Pasada 2: el piso con las sombras. Pasada 3: los objetos, por encima del velo del texto.
  const fon = document.getElementById("fondo").getContext("2d"), fre = document.getElementById("frente").getContext("2d");
  renderer.setSize(W + 28, H + 28, false); renderer.setClearColor(0, 0); cam.layers.set(1); renderer.render(e, cam); fon.clearRect(0, 0, W + 28, H + 28); fon.drawImage(renderer.domElement, 0, 0);
  const pis = document.getElementById("piso").getContext("2d");
  renderer.setSize(W * E, H * E, false); cam.layers.set(0); cam.layers.enable(2); renderer.render(e, cam); pis.clearRect(0, 0, W * E, H * E); pis.drawImage(renderer.domElement, 0, 0);
  cam.layers.set(2); renderer.render(e, cam); fre.clearRect(0, 0, W * E, H * E); fre.drawImage(renderer.domElement, 0, 0);

  // Textos
  const color = s.color || "#0089cc";
  document.getElementById("kicker").innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICONOS[s.icono] || ICONOS.copa}</svg><span style="color:${color}">${escapar(s.kicker)}</span>`;
  const T = document.getElementById("titular"), lineas = s.titular;
  T.innerHTML = lineas.map((l, i) => `<span${i === lineas.length - 1 && lineas.length > 1 ? ' class="cel"' : ""}>${escapar(l)}</span>`).join("");
  let cuerpo = VERTICAL ? (lineas.length > 2 ? 132 : 176) : lineas.length > 2 ? 104 : 142; T.style.fontSize = cuerpo + "px"; const ancho = VERTICAL ? 948 : 556;
  while (cuerpo > 54 && Math.max(...[...T.children].map((x) => x.getBoundingClientRect().width)) > ancho) T.style.fontSize = (cuerpo -= 2) + "px";
  document.getElementById("kicker").style.marginBottom = /[ÁÉÍÓÚÑÃÕÂÊÔÇÀÜ]/i.test(lineas[0].normalize("NFC")) ? "26px" : "10px";
  document.getElementById("dato").textContent = s.dato || "";
  document.getElementById("rotulos").innerHTML = "";
  for (const [p, t, clase, fondoColor] of rotulos) { const [x, y] = proyectar(p, cam), d = document.createElement("div"); d.className = "rot " + clase; d.style.left = x + "px"; d.style.top = (clase === "pie" ? y + 12 : clase === "sobre" ? y + 27 : y - 4) + "px"; d.innerHTML = `<b${clase === "sobre" ? ` style="text-shadow:none;color:${luminancia(fondoColor || "#0a8bd0") > .4 ? "#001a32" : "#fff"}"` : ""}>${escapar(t)}</b>`; document.getElementById("rotulos").append(d); }
  document.getElementById("marcador")?.remove();
  if (s.marcador) { const m = document.createElement("div"); m.id = "marcador"; const [a, b] = s.marcador; m.innerHTML = `<div class="eq"><i style="background:${a.color}"></i>${escapar(a.nombre)}</div><div class="g">${escapar(a.puntos)}</div><div class="g">${escapar(b.puntos)}</div><div class="eq">${escapar(b.nombre)}<i style="background:${b.color}"></i></div>`; document.getElementById("portada").append(m); }
  e.traverse((x) => { x.geometry?.dispose(); });
  return { cuerpo };
};
window.LISTO = true;
