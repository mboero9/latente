// Logo de Latente News: el logo original de la portada, sin cambios, y al lado "news" más chica y en cursiva, con la misma letra inflada
// y el mismo borde oscuro, en blanco sombreado.
import * as THREE from "three";
import { TTFLoader } from "three/addons/loaders/TTFLoader.js";
import { Font } from "three/addons/loaders/FontLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const fuente = new Font(new TTFLoader().parse(await (await fetch("./node_modules/@fontsource/inter/files/inter-latin-900-italic.woff")).arrayBuffer()));
const original = new Image(); original.src = "/logo-original.png"; await original.decode();
// Medidas del original, en sus propios píxeles: recorte útil, línea de base y tramo que ocupa "nte".
const LOGO = { x: 150, y: 130, w: 1772, h: 450, base: 536, nte: [1308, 1826] };
const ALTO_X = 0.76, BORDE = "#04182b";
const BLANCO = ["#ffffff", "#dfeaf3", "#8fa9bf"];

function pieza(geo, [arriba, abajo, costado], prof) {
  const p = geo.attributes.position, n = geo.attributes.normal, col = new Float32Array(p.count * 3), a = new THREE.Color(arriba), b = new THREE.Color(abajo), c = new THREE.Color(costado), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    t.copy(b).lerp(a, THREE.MathUtils.clamp(p.getY(i) / ALTO_X, 0, 1) ** .8);
    const canto = 1 - Math.abs(n.getZ(i)); if (n.getY(i) < 0) t.lerp(c, Math.min(1, canto * -n.getY(i) * 1.3));
    t.toArray(col, i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .42, specularIntensity: .45, metalness: 0, clearcoat: .35, clearcoatRoughness: .2 }));
}

// Devuelve "news" vista de frente en un lienzo transparente; `em` es el cuerpo de la letra en píxeles.
function news(em, { junto = -.075, borde = .036, caida = .04 } = {}) {
  const grupo = new THREE.Group(), prof = .12;
  const frente = { bevelEnabled: true, bevelThickness: .075, bevelSize: .044, bevelOffset: -.044, bevelSegments: 14, curveSegments: 28, depth: prof };
  const fondo = { ...frente, bevelSize: borde, bevelOffset: 0, bevelThickness: .01, depth: .02 }, oscuro = new THREE.MeshBasicMaterial({ color: BORDE });
  const poner = (formas, x) => {
    const m = pieza(new THREE.ExtrudeGeometry(formas, frente), BLANCO, prof); m.position.set(x, 0, .1); grupo.add(m);
    // El borde oscuro rodea la letra y cae un poco hacia abajo: es la sombra que la despega de los fondos claros.
    for (let k = 0; k <= 6; k++) { const s = new THREE.Mesh(new THREE.ExtrudeGeometry(formas, fondo), oscuro); s.position.set(x, -caida * k / 6, -.1 - k * .001); grupo.add(s); }
  };
  let x = borde;
  for (const l of "news") { poner(fuente.generateShapes(l, 1), x); x += fuente.data.glyphs[l].ha / fuente.data.resolution + junto; }
  x += borde - junto;
  const [arriba, abajo] = [ALTO_X + borde + .02, -borde - caida - .02], ancho = Math.ceil(x * em), alto = Math.ceil((arriba - abajo) * em);
  const esc = new THREE.Scene(); esc.add(grupo);
  const ren = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); ren.setPixelRatio(2); ren.setSize(ancho, alto); ren.setClearColor(0, 0);
  ren.toneMapping = THREE.NoToneMapping; esc.environment = new THREE.PMREMGenerator(ren).fromScene(new RoomEnvironment(), .04).texture; esc.environmentIntensity = .18;
  esc.add(new THREE.HemisphereLight("#ffffff", "#7f9fba", 2.1)); const luz = new THREE.DirectionalLight("#ffffff", 1.5); luz.position.set(-2, 6, 5); esc.add(luz);
  const cam = new THREE.OrthographicCamera(0, x, arriba, abajo, -5, 5); ren.render(esc, cam);
  return { lienzo: ren.domElement, ancho, alto, base: arriba * em };
}

window.dibujar = (tema, { em = 158, aire = 30 } = {}) => {
  const n = news(em), c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true });
  c.width = LOGO.w + aire + n.ancho; c.height = LOGO.h; g.drawImage(original, -LOGO.x, -LOGO.y);
  const d = g.getImageData(0, 0, LOGO.w, LOGO.h), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    if (p[i + 3] < 14) p[i + 3] = 0; // el original trae restos casi invisibles alrededor
    const x = (i / 4) % LOGO.w + LOGO.x;
    // En el tema oscuro "nte" pasa a blanco, igual que en la portada; se invierte la luz para conservar el relieve.
    if (tema === "oscuro" && x >= LOGO.nte[0] && x < LOGO.nte[1]) { const l = .3 * p[i] + .59 * p[i + 1] + .11 * p[i + 2], v = Math.max(172, 284 - l * 1.1); p[i] = Math.min(255, v * .955); p[i + 1] = Math.min(255, v * .985); p[i + 2] = Math.min(255, v * 1.02); }
  }
  g.putImageData(d, 0, 0); g.drawImage(n.lienzo, LOGO.w + aire, LOGO.base - LOGO.y - n.base, n.ancho, n.alto);
  return { ancho: c.width, alto: c.height, png: c.toDataURL("image/png").split(",")[1] };
};

// «news» sola para la barra de arriba. El lienzo tiene el alto y la línea de base de latente-logo-420.webp (420 × 140), así alcanza con
// mostrar las dos imágenes a la misma altura para que queden alineadas. El borde es más grueso porque se ve muy chica.
window.dibujarBarra = ({ em = 42, escala = 6, borde = .07 } = {}) => {
  const n = news(em * escala, { junto: -.03, borde, caida: .05 }), c = document.createElement("canvas");
  c.width = n.ancho; c.height = 140 * escala; c.getContext("2d").drawImage(n.lienzo, 0, 110 * escala - n.base, n.ancho, n.alto);
  return { ancho: c.width, alto: c.height, png: c.toDataURL("image/png").split(",")[1] };
};
window.LISTO = true;
