import type { HedgeKind } from "./hedge-kinds.ts";

/** Meters that the picture of a hedge's leaves covers before it repeats. */
export const MAT = 1.2;
/** How many different shoots lie side by side, and one above the other. */
export const SHOOTS = 2;

type Pen = CanvasRenderingContext2D;
type Chance = () => number;
const { PI, abs, ceil, cos, floor, max, min, round, sin } = Math;
/** Numbers that look like chance, and are the same every time. */
export function chanceOf(seed: number): Chance { let s = (seed * 2654435761) >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const canvasOf = (size: number) => { const c = document.createElement("canvas"); c.width = c.height = size; return c; };
/** How many leaves are placed before the page gets a turn again. A phone needs a few milliseconds for them. */
const AT_ONCE = 600;
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** A color, lighter or darker. */
const shade = (hex: string, by: number) => `rgb(${rgb(hex).map((v) => round(min(255, v * by))).join(",")})`;

/** The outline of a leaf that starts at 0, 0 and points up, `l` long and `w` wide. */
function outline(g: Pen, kind: HedgeKind["leaf"]["outline"], l: number, w: number) {
  g.beginPath();
  g.moveTo(0, 0);
  if (kind === "lobed") for (const [x, y] of [[-0.26, -0.02], [-0.5, -0.3], [-0.3, -0.46], [-0.36, -0.72], [-0.14, -0.72], [0, -1], [0.14, -0.72], [0.36, -0.72], [0.3, -0.46], [0.5, -0.3], [0.26, -0.02], [0, 0]]) g.lineTo(x * w, y * l);
  else if (kind === "lance") { g.quadraticCurveTo(-w * 0.62, -l * 0.42, 0, -l); g.quadraticCurveTo(w * 0.62, -l * 0.42, 0, 0); }
  else { g.bezierCurveTo(-w * 0.62, -l * 0.18, -w * 0.62, -l * 0.7, 0, -l); g.bezierCurveTo(w * 0.62, -l * 0.7, w * 0.62, -l * 0.18, 0, 0); }
  g.closePath();
}
/** One leaf, or a small spray of needles or scales. `light` says how much light it gets, and `px` is how many pixels a meter has. */
function leaf(g: Pen, { leaf: { outline: form, long, wide } }: HedgeKind, color: string, light: number, px: number, chance: Chance) {
  const l = long * px, w = l * wide;
  if (form === "needle") {
    // A twig with needles on both sides, lighter toward its tip
    const many = 9, tall = l * 2.6; g.lineWidth = max(0.8, w * 1.05); g.lineCap = "round";
    for (let i = 0; i < many; i++) for (const s of [-1, 1]) { const y = -(tall * i) / many, a = (0.95 - 0.35 * (i / many)) * s; g.strokeStyle = shade(color, light * (0.78 + 0.5 * (i / many) + 0.2 * chance())); g.beginPath(); g.moveTo(0, y); g.lineTo(sin(a) * l, y - cos(a) * l); g.stroke(); }
    return;
  }
  if (form === "round") {
    // A tip with a few leaves, because single ones are too small to place
    for (let i = 0; i < 7; i++) { g.save(); g.translate(0, -l * 0.42 * i); g.rotate(i === 6 ? 0 : (i % 2 ? 1 : -1) * (0.7 + 0.5 * chance())); outline(g, form, l, w); g.fillStyle = shade(color, light * (0.72 + 0.07 * i + 0.2 * chance())); g.fill(); g.restore(); }
    return;
  }
  if (form === "scale") {
    // A flat fan of scales, like a small fern
    g.lineCap = "round";
    const twig = (x: number, y: number, a: number, long: number, thick: number, deep: number) => {
      const X = x + sin(a) * long, Y = y - cos(a) * long; g.strokeStyle = shade(color, light * (0.75 + 0.32 * (-Y / l) + 0.16 * chance())); g.lineWidth = max(0.8, thick); g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke();
      if (deep) for (let i = 1; i <= 4; i++) for (const s of [-1, 1]) twig(x + (X - x) * i * 0.23, y + (Y - y) * i * 0.23, a + s * (0.62 - 0.05 * i), long * (0.5 - 0.075 * i), thick * 0.82, deep - 1);
    };
    return twig(0, 0, 0, l, l * 0.055, 2);
  }
  outline(g, form, l, w);
  const shine = g.createLinearGradient(-w * 0.5, 0, w * 0.5, -l * 0.3); shine.addColorStop(0, shade(color, light * 1.16)); shine.addColorStop(0.5, shade(color, light)); shine.addColorStop(1, shade(color, light * 0.8)); g.fillStyle = shine; g.fill();
  if (l < 14) return;
  // The vein in the middle, and the ones to both sides
  const pale = form === "lobed"; g.strokeStyle = shade(color, light * (pale ? 1.5 : 0.72)); g.lineWidth = max(0.6, l * 0.022); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -l * 0.94);
  if (pale) for (const s of [-1, 1]) { g.moveTo(0, -l * 0.04); g.lineTo(s * w * 0.4, -l * 0.3); g.moveTo(0, -l * 0.16); g.lineTo(s * w * 0.28, -l * 0.66); }
  else if (form === "oval") for (let i = 1; i < 6; i++) for (const s of [-1, 1]) { const y = -l * i * 0.145; g.moveTo(0, y); g.lineTo(s * w * 0.44 * sin((PI * (i + 1.2)) / 7.6), y - l * 0.13); }
  g.stroke();
}
/** Small pictures of single leaves in each color of a kind. Placing a finished picture is much faster than drawing a leaf thousands of times. */
function stamps(kind: HedgeKind, light: number, px: number, chance: Chance) {
  const long = kind.leaf.long * (kind.leaf.outline === "needle" || kind.leaf.outline === "round" ? 3.4 : 1), size = ceil(long * px * 1.3) + 4;
  return kind.colors.flatMap((color) => [0.88, 1.1].map((k) => { const c = canvasOf(size), g = c.getContext("2d")!; g.translate(size / 2, size - 3); leaf(g, kind, color, light * k, px, chance); return c; }));
}
/** How much of a square a leaf of this kind covers, in square meters. */
const covers = ({ leaf: { outline: form, long, wide } }: HedgeKind) => (form === "needle" ? long * long * 2.4 : form === "round" ? long * long * 2.2 : form === "scale" ? long * long * 0.24 : long * long * wide * 0.7);

/** The leaves on the face of a clipped hedge, from the dark inside to those in the light. The picture repeats without a seam. It is drawn in short steps. */
export function* matOf(kind: HedgeKind, size: number) {
  const c = canvasOf(size), g = c.getContext("2d")!, px = size / MAT, chance = chanceOf(kind.colors.length * 97 + round(kind.leaf.long * 1e4));
  g.fillStyle = kind.inside; g.fillRect(0, 0, size, size);
  /** Draws something at a spot, and again where it leaves the picture on the other side. */
  const both = (v: number, r: number) => (v < r ? [0, size] : v > size - r ? [0, -size] : [0]);
  const around = (x: number, y: number, r: number, draw: () => void) => { for (const dx of both(x, r)) for (const dy of both(y, r)) { g.save(); g.translate(x + dx, y + dy); draw(); g.restore(); } };
  const twigs = (many: number, light: number) => { g.lineCap = "round"; for (let i = 0; i < many; i++) { const a = (chance() - 0.5) * 2.2, l = px * (0.1 + 0.16 * chance()), bend = (chance() - 0.5) * 0.5; g.lineWidth = px * (0.0022 + 0.003 * chance()); around(chance() * size, chance() * size, l, () => { g.strokeStyle = shade(kind.wood, light * (0.7 + 0.6 * chance())); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(sin(a) * l * 0.5, -cos(a) * l * 0.5, sin(a + bend) * l, -cos(a + bend) * l); g.stroke(); }); } };
  const LAYERS = 3, all = (MAT * MAT) / covers(kind);
  for (let i = 0; i < LAYERS; i++) {
    const t = i / (LAYERS - 1), light = 0.42 + 0.66 * t, list = stamps(kind, light, px, chance), half = list[0].width / 2, high = list[0].height;
    twigs(round((60 + 420 * kind.bare) * (0.4 + 0.6 * t)), light);
    for (let n = round(all * (0.95 - 0.3 * t) * (1 - 0.72 * kind.bare)); n > 0; n--) {
      const s = list[floor(chance() * list.length)], a = kind.leaf.outline === "scale" ? (chance() - 0.5) * 1.1 : kind.leaf.outline === "lobed" ? PI + (chance() - 0.5) * 2.4 : (chance() - 0.5) * 2 * PI * 0.8, k = 0.72 + 0.4 * chance();
      if (n % AT_ONCE === 0) yield;
      around(chance() * size, chance() * size, high, () => { g.rotate(a); g.scale(k * (0.55 + 0.45 * chance()), k); g.drawImage(s, -half, 3 - high); });
    }
  }
  return c;
}

/** Shoots with their leaves, cut out, that stand a little out of a hedge. Each grows from the middle of the lower edge of its field. */
export function* shootsOf(kind: HedgeKind, size: number) {
  const c = canvasOf(size), g = c.getContext("2d")!, field = size / SHOOTS, px = field / kind.shoot, chance = chanceOf(kind.colors.length * 31 + round(kind.leaf.long * 3e4)), lights = [0.72, 0.95, 1.14].map((l) => stamps(kind, l, px, chance)), { outline: form, long } = kind.leaf;
  const step = form === "needle" || form === "round" ? long * 1.5 : form === "scale" ? long * 0.42 : long * (0.42 + 0.5 * kind.bare), fan = 5;
  for (let f = 0; f < SHOOTS * SHOOTS; f++) {
    g.save(); g.beginPath(); g.rect((f % SHOOTS) * field, floor(f / SHOOTS) * field, field, field); g.clip(); g.translate(((f % SHOOTS) + 0.5) * field, (floor(f / SHOOTS) + 1) * field);
    for (let i = 0; i < fan; i++) {
      // Each twig bends its own way, and carries leaves to both sides that get lighter toward the tip.
      const lean = ((i + 0.5) / fan - 0.5) * 1.7 + (chance() - 0.5) * 0.3, far = kind.shoot * (0.94 - 0.42 * abs(lean) + (chance() - 0.5) * 0.16), bend = (chance() - 0.5) * 0.5, n = ceil(far / step), at = (t: number) => [sin(lean + bend * t) * far * t * px, -cos(lean + bend * t) * far * t * px] as const;
      g.strokeStyle = shade(kind.wood, 0.9); g.lineWidth = px * 0.0032; g.beginPath(); g.moveTo(0, 0); for (let k = 1; k <= 6; k++) g.lineTo(...at(k / 6)); g.stroke();
      for (let k = 1; k <= n; k++) for (const s of k === n ? [0] : [-1, 1]) {
        if (chance() < kind.bare * 0.45) continue;
        const t = k / n, [x, y] = at(t), list = lights[min(2, floor(t * 2.2 + chance() * 0.9))], st = list[floor(chance() * list.length)], size = (0.8 + 0.3 * chance()) * (1 - 0.18 * t);
        g.save(); g.translate(x, y); g.rotate(lean + bend * t + s * (0.75 + 0.35 * chance())); g.scale(size * (0.7 + 0.3 * chance()), size); g.drawImage(st, -st.width / 2, 3 - st.height); g.restore();
      }
    }
    g.restore();
    yield;
  }
  return c;
}
