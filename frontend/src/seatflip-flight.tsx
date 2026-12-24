import type { ComponentChildren } from "preact";
import { useEffect, useRef } from "preact/hooks";

/** Avión de papel del logo de SeatFlip que cruza el banner y deja una estela de guiones.
 * La ruta va en fracciones del ancho y del alto; es cerrada y gira fuera de cuadro. */
export type FlightRoute = readonly (readonly [number, number])[];
type Point = { x: number; y: number };
type Options = { route: FlightRoute; size: number; speed: number; trail: number; dash: number; loop?: number };

// Facetas del avión en el isologotipo de SeatFlip (64 × 64), con la punta hacia arriba a la derecha.
const FACETS: readonly (readonly [string, string])[] = [
  ["M10.5 30.3 53.5 12.5 28.8 38.1 23.3 34.9Z", "#fffdf5"],
  ["M53.5 12.5 42.5 52.2 28.8 38.1Z", "#f0e0c8"],
  ["M23.3 34.9 53.5 12.5 28.8 38.1 22.1 45.5Z", "#cfb792"],
  ["M22.1 45.5 28.8 38.1 34.3 44Z", "#fff8ed"],
];
const NOSE = Math.PI / 4;

function sampleRoute(route: FlightRoute, w: number, h: number) {
  const points: Point[] = [], lengths: number[] = [0], n = route.length;
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [route[(i + n - 1) % n], route[i], route[(i + 1) % n], route[(i + 2) % n]];
    for (let k = 0; k < 40; k++) {
      const t = k / 40;
      const at = (j: 0 | 1) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
      points.push({ x: at(0) * w, y: at(1) * h });
    }
  }
  points.push(points[0]);
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  const total = lengths[lengths.length - 1];
  return { total, at(distance: number): Point {
    const s = ((distance % total) + total) % total;
    let low = 0, high = lengths.length - 1;
    while (high - low > 1) { const mid = (low + high) >> 1; if (lengths[mid] <= s) low = mid; else high = mid; }
    const f = (s - lengths[low]) / (lengths[high] - lengths[low] || 1);
    return { x: points[low].x + (points[high].x - points[low].x) * f, y: points[low].y + (points[high].y - points[low].y) * f };
  } };
}

function startFlight(canvas: HTMLCanvasElement, front: HTMLCanvasElement, options: Options, paused: () => boolean) {
  const ctx = canvas.getContext("2d"), air = front.getContext("2d");
  if (!ctx || !air) return { stop() {}, loop() {}, refresh() {} };
  const facets = FACETS.map(([path, color]) => [new Path2D(path), color] as const);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let w = 0, h = 0, path = sampleRoute(options.route, 1, 1);
  let s = 0, flown = 0, loopAngle = -1, asked = false, roll = 1, frame = 0, last = 0, visible = false;
  let history: (Point & { d: number })[] = [];
  let plane = { x: 0, y: 0, angle: 0 };

  const step = (seconds: number) => {
    const travel = options.speed * w * seconds;
    const here = path.at(s), ahead = path.at(s + 2);
    const course = Math.atan2(ahead.y - here.y, ahead.x - here.x);
    const side = path.at(s + w * .2).x >= path.at(s - w * .2).x ? 1 : -1;
    const inside = here.x > w * .6 && here.x < w * .78;
    if (options.loop && loopAngle < 0 && inside && asked) { loopAngle = 0; asked = false; }
    if (options.loop && loopAngle >= 0) {
      // Rizo: un círculo tangente a la ruta, hacia arriba.
      const r = options.loop * h;
      loopAngle += travel / r;
      if (loopAngle >= Math.PI * 2) { loopAngle = -1; plane = { x: here.x, y: here.y, angle: course }; }
      else {
        const along = Math.sin(loopAngle) * r, up = (1 - Math.cos(loopAngle)) * r * side;
        plane = { x: here.x + Math.cos(course) * along + Math.sin(course) * up, y: here.y + Math.sin(course) * along - Math.cos(course) * up, angle: course - loopAngle * side };
      }
    } else {
      const crossed = (from: number, to: number) => (from - w * .59) * (to - w * .59) <= 0;
      s += travel;
      const next = path.at(s);
      if (options.loop && side > 0 && crossed(here.x, next.x)) asked = true;
      plane = { x: next.x, y: next.y, angle: course };
    }
    roll += (side - roll) * Math.min(1, seconds * 5);
    flown += travel;
    history.push({ x: plane.x, y: plane.y, d: flown });
    const oldest = flown - options.trail * w - options.dash * w * 2;
    let drop = 0;
    while (drop < history.length - 2 && history[drop + 1].d < oldest) drop++;
    if (drop > 30) history = history.slice(drop);
  };

  const draw = () => {
    ctx.clearRect(0, 0, w, h); air.clearRect(0, 0, w, h);
    const dash = options.dash * w, period = dash * 1.95, trail = options.trail * w, start = flown - options.size * w * .42;
    ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(1.5, options.size * w * .06);
    let i = 0;
    for (let d = Math.ceil((flown - trail) / period) * period; d < start; d += period) {
      const end = Math.min(d + dash, start);
      while (i < history.length - 1 && history[i].d < d) i++;
      if (i >= history.length - 1) break;
      ctx.globalAlpha = Math.max(0, Math.min(1, 1.15 * (1 - (flown - d) / trail)));
      ctx.beginPath(); ctx.moveTo(history[i].x, history[i].y);
      for (let j = i + 1; j < history.length && history[j].d <= end; j++) ctx.lineTo(history[j].x, history[j].y);
      ctx.stroke();
    }
    const scale = options.size * w / 46;
    air.save();
    air.translate(plane.x, plane.y); air.rotate(plane.angle); air.scale(1, roll); air.rotate(NOSE); air.scale(scale, scale); air.translate(-32, -32);
    air.shadowColor = "#03131f99"; air.shadowBlur = 7; air.shadowOffsetY = 4;
    facets.forEach(([shape, color], index) => { if (index === 2) air.shadowColor = "transparent"; air.fillStyle = color; air.fill(shape); });
    air.restore();
  };

  const prime = () => {
    // Arranca ya en vuelo, con la estela dibujada.
    s = flown = 0; loopAngle = -1; asked = false; history = []; roll = 1;
    const goal = w * .7; let guard = 0;
    while (guard++ < 2000 && !(plane.x > goal && flown > w * .3)) { step(1 / 60); asked = false; }
  };
  const tick = (now: number) => {
    frame = 0;
    if (!visible || document.hidden || paused() || reduced.matches) { last = 0; return; }
    step(last ? Math.min(.05, (now - last) / 1000) : 1 / 60); last = now;
    draw(); frame = requestAnimationFrame(tick);
  };
  const refresh = () => { if (!frame && w) frame = requestAnimationFrame(tick); };
  const resize = new ResizeObserver(() => {
    const box = canvas.getBoundingClientRect(), ratio = Math.min(2, window.devicePixelRatio || 1);
    if (!box.width || !box.height || (canvas.clientWidth === w && canvas.clientHeight === h)) return;
    w = canvas.clientWidth; h = canvas.clientHeight;
    for (const layer of [ctx, air]) {
      layer.canvas.width = Math.round(w * ratio); layer.canvas.height = Math.round(h * ratio); layer.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    path = sampleRoute(options.route, w, h); prime(); draw(); refresh();
  });
  const sight = new IntersectionObserver(entries => { visible = entries[entries.length - 1].isIntersecting; refresh(); });
  resize.observe(canvas); sight.observe(canvas);
  document.addEventListener("visibilitychange", refresh); reduced.addEventListener("change", refresh);
  return { refresh, loop() { asked = true; }, stop() {
    cancelAnimationFrame(frame); resize.disconnect(); sight.disconnect();
    document.removeEventListener("visibilitychange", refresh); reduced.removeEventListener("change", refresh);
  } };
}

/** La estela va detrás del contenido y el avión, delante. `trick` pide un rizo cada vez que cambia. */
export function SeatflipFlight({ options, paused = false, trick = 0, children }: { options: Options; paused?: boolean; trick?: number; children?: ComponentChildren }) {
  const canvas = useRef<HTMLCanvasElement>(null), front = useRef<HTMLCanvasElement>(null);
  const flight = useRef<ReturnType<typeof startFlight> | null>(null);
  const stopped = useRef(paused);
  stopped.current = paused;
  useEffect(() => {
    if (!canvas.current || !front.current) return;
    flight.current = startFlight(canvas.current, front.current, options, () => stopped.current);
    return () => { flight.current?.stop(); flight.current = null; };
  }, [options]);
  useEffect(() => { flight.current?.refresh(); }, [paused]);
  useEffect(() => { if (trick) flight.current?.loop(); }, [trick]);
  return <><canvas ref={canvas} class="seatflip-flight" aria-hidden="true" />{children}<canvas ref={front} class="seatflip-flight" aria-hidden="true" /></>;
}
