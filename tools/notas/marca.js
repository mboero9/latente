// Logo "latente news." en 3D: letras infladas y brillantes como las del logo de Latente, "news" en cursiva y el punto celeste al final.
import * as THREE from "three";
import { TTFLoader } from "three/addons/loaders/TTFLoader.js";
import { Font } from "three/addons/loaders/FontLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const leer = async (f) => new Font(new TTFLoader().parse(await (await fetch(`./node_modules/@fontsource/inter/files/${f}.woff`)).arrayBuffer()));
const [recta, cursiva] = await Promise.all([leer("inter-latin-900-normal"), leer("inter-latin-900-italic")]);
const TAM = 1, ALTO_X = 0.76;
const TEMAS = {
  claro: { late: ["#1fb4ff", "#0074dc", "#023a72"], nte: ["#16395a", "#052036", "#010b16"], news: ["#1fb4ff", "#0074dc", "#023a72"], punto: ["#5fd6ff", "#1aa4f4", "#03508d"] },
  oscuro: { late: ["#3cc2ff", "#0a86e8", "#04467f"], nte: ["#e6f3fc", "#b4d0e4", "#3d6484"], news: ["#3cc2ff", "#0a86e8", "#04467f"], punto: ["#8be4ff", "#2fb4ff", "#075e9f"] },
};

function pieza(geo, [arriba, abajo, costado], prof) {
  const p = geo.attributes.position, n = geo.attributes.normal, col = new Float32Array(p.count * 3), a = new THREE.Color(arriba), b = new THREE.Color(abajo), c = new THREE.Color(costado), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const y = THREE.MathUtils.clamp(p.getY(i) / ALTO_X, 0, 1), frente = THREE.MathUtils.smoothstep(p.getZ(i), prof * .82, prof);
    t.copy(b).lerp(a, y ** 1.15); if (n.getZ(i) < .5) t.lerp(c, 1 - frente * .75);
    t.toArray(col, i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .36, specularIntensity: .4, metalness: 0, clearcoat: .4, clearcoatRoughness: .12 }));
}

window.dibujar = async (tema, ancho, alto, { junto = -.052, prof = .2, giro = [-.17, -.3] } = {}) => {
  const C = TEMAS[tema], grupo = new THREE.Group(), bisel = { bevelEnabled: true, bevelThickness: .05, bevelSize: .03, bevelOffset: -.012, bevelSegments: 10, curveSegments: 22, depth: prof };
  let x = 0;
  const poner = (texto, fuente, color) => { for (const letra of texto) {
    const formas = fuente.generateShapes(letra, TAM), geo = new THREE.ExtrudeGeometry(formas, bisel); geo.computeBoundingBox();
    const m = pieza(geo, color, prof + .05); m.position.x = x; grupo.add(m);
    const g = fuente.data.glyphs[letra], esc = TAM / fuente.data.resolution; x += g.ha * esc + junto;
  } };
  poner("late", recta, C.late); poner("nte", recta, C.nte); x += .2;
  poner("news", cursiva, C.news);
  const r = .125, punto = new THREE.CylinderGeometry(r, r, prof, 72, 1); punto.rotateX(Math.PI / 2);
  const forma = new THREE.Shape().absarc(0, 0, r, 0, Math.PI * 2), gp = new THREE.ExtrudeGeometry(forma, { ...bisel, curveSegments: 64 }); gp.translate(0, r, 0);
  const pm = pieza(gp, C.punto, prof + .05); pm.position.x = x + r + .055; grupo.add(pm);

  const caja = new THREE.Box3().setFromObject(grupo), centro = caja.getCenter(new THREE.Vector3());
  grupo.children.forEach((m) => m.position.sub(centro));
  const eje = new THREE.Group(); eje.add(grupo); eje.rotation.set(giro[0], giro[1], 0, "YXZ");
  const esc = new THREE.Scene(); esc.add(eje);
  const ren = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); ren.setPixelRatio(1); ren.setSize(ancho, alto); ren.setClearColor(0, 0);
  ren.toneMapping = THREE.NoToneMapping; ren.outputColorSpace = THREE.SRGBColorSpace;
  esc.environment = new THREE.PMREMGenerator(ren).fromScene(new RoomEnvironment(), .04).texture; esc.environmentIntensity = .16;
  const luz = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); esc.add(l); };
  esc.add(new THREE.HemisphereLight("#ffffff", "#6b9ac0", 1.85)); luz("#ffffff", 2.1, -5, 7, 5); luz("#7fcfff", .8, 6, -3, 1);
  const cam = new THREE.PerspectiveCamera(5, ancho / alto, .1, 200); cam.position.set(0, 0, 20);
  // Se acerca hasta que el logo llena el ancho y se recentra en pantalla.
  eje.updateMatrixWorld(true);
  const marco = () => { cam.updateMatrixWorld(); let a = [9, 9, -9, -9]; const v = new THREE.Vector3(); eje.traverse((m) => { const p = m.geometry?.attributes.position; if (p) for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).project(cam); a = [Math.min(a[0], v.x), Math.min(a[1], v.y), Math.max(a[2], v.x), Math.max(a[3], v.y)]; } }); return a; };
  for (let k = 0; k < 6; k++) { const [x0, y0, x1, y1] = marco(), alto2 = Math.tan(THREE.MathUtils.degToRad(2.5)) * cam.position.z; cam.position.x += (x0 + x1) / 2 * alto2 * cam.aspect; cam.position.y += (y0 + y1) / 2 * alto2; cam.position.z *= Math.max((x1 - x0) / 2 / .985, (y1 - y0) / 2 / .97); cam.updateProjectionMatrix(); }
  ren.render(esc, cam); document.body.replaceChildren(ren.domElement);
  const [x0, y0, x1, y1] = marco(); return { ocupa: [(x1 - x0) / 2, (y1 - y0) / 2] };
};
window.LISTO = true;
