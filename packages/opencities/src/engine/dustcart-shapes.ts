import { Coachwork, surface, type Form } from "./coachwork.ts";
import type { Model } from "./car-shapes.ts";

type Point = [x: number, y: number, z: number];
type Detail = 0 | 1 | 2;
/** The deep orange of municipal vehicles, and the light body behind the cab. No vehicle copies a real model or carries a name. */
const ORANGE = "#e2691c", LIGHT = "#eef0ee", GLASS = "#20272c", BLACK = "#0e1012", TRIM = "#1c1e20", DARK = "#33373a", FRAME = "#2a2c2e", STEEL = "#8e9498", CHROME = "#c9cdcf", WORN = "#6f7375", RED = "#c22a22", WHITE = "#f4f5f3";
/** Half the width, the front of the cab, and where its body and its tail meet, at the bottom and at the top. */
const W = 1.25, FRONT = 4.75, BACK = 2.78, FLOOR = 1.14, ROOF = 3.36, JOINT = [-2.92, -2.4] as const, joint = (y: number) => JOINT[0] + ((JOINT[1] - JOINT[0]) * (y - FLOOR)) / (ROOF - FLOOR);
const AXLES = [3.22, -0.72, -2.07] as const, WHEEL = 0.51;
/** Where the combs hang while nothing is lifted: how far to the side, how high, and how far behind the middle. */
export const COMB = { side: 0.4, up: 0.98, back: -4.62 };

/** The outline of something seen from the side, as [along, up], closed with a flat face on one side. */
const face = (k: Coachwork, line: [z: number, y: number][], x: number, e: 1 | -1) => { const c = line.reduce(([a, b], [z, y]) => [a + z / line.length, b + y / line.length], [0, 0]), ring = [...line, line[0]]; return k.sheet([ring.map(([z, y]): Point => [x, y, z]), ring.map((): Point => [x, c[1], c[0]])], [e, 0, 0]); };
/** The skin between two such faces, along some of its edges. */
const skin = (k: Coachwork, line: [z: number, y: number][], x: number) => { const [cz, cy] = line.reduce(([a, b], [z, y]) => [a + z / line.length, b + y / line.length], [0, 0]); line.forEach(([z, y], i) => { if (!i) return; const [a, b] = line[i - 1]; k.flat([-x, b, a], [x, b, a], [x, y, z], [-x, y, z], [0, (y + b) / 2 - cy, (z + a) / 2 - cz]); }); return k; };
/** Red and white stripes at a slant, as on every vehicle that works in the street. They fill an upright strip of the back or the side. */
function warns(k: Coachwork, [a, b]: [Point, Point], tall: number, out: Point, lean: number) {
  const n = Math.max(2, Math.round(tall / 0.14)), at = (t: number, up: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + up, a[2] + (b[2] - a[2]) * t], hold = (y: number) => Math.min(tall, Math.max(0, y));
  for (let i = -1; i < n; i++) { const y = (i * tall) / n, h = tall / n; k.paint(i & 1 ? WHITE : RED, "white").flat(at(0, hold(y)), at(1, hold(y + lean)), at(1, hold(y + h + lean)), at(0, hold(y + h)), out); }
}
/** An amber beacon on its foot. It flashes with the indicators. */
const beacon = (k: Coachwork, x: number, y: number, z: number) => k.paint(TRIM, "plain").bar([x, y, z], [x, y + 0.05, z], 0.075, 10).paint("#e8811a", "amber").egg(x, y + 0.12, z, 0.068, 0.09, 0.068, 1.6, 10, 6);
/** A wheeled bin as a sign, in the color of what the cart collects. */
function emblem(k: Coachwork, e: 1 | -1, x: number, y: number, z: number, h: number) {
  const at = (dz: number, dy: number): Point => [e * x, y + dy * h, z - dz * h], put = (a: [number, number], b: [number, number], c: [number, number], d: [number, number]) => k.flat(at(...a), at(...b), at(...c), at(...d), [e, 0, 0]);
  k.paint("#ffffff", "paint"); put([-0.25, 0.1], [0.23, 0.1], [0.31, 0.8], [-0.33, 0.8]); put([-0.36, 0.84], [0.36, 0.84], [0.33, 0.92], [-0.3, 0.98]); put([0.36, 0.8], [0.46, 0.8], [0.46, 0.86], [0.36, 0.86]);
  k.paint(LIGHT, "coat"); for (const q of [-0.13, 0, 0.13]) { const o = 0.006, bar = (a: number, b: number): Point => { const p = at(a, b); return [p[0] + e * o, p[1], p[2]]; }; k.flat(bar(q * 0.9 - 0.016, 0.2), bar(q * 0.9 + 0.016, 0.2), bar(q + 0.016, 0.7), bar(q - 0.016, 0.7), [e, 0, 0]); }
  k.paint("#ffffff", "paint").sheet([0, 1].map((r) => Array.from({ length: 13 }, (_, i): Point => { const t = (i / 12) * 2 * Math.PI, p = at(0.2 + 0.09 * r * Math.cos(t), 0.09 + 0.09 * r * Math.sin(t)); return [p[0] + e * 0.004, p[1], p[2]]; })), [e, 0, 0]);
}

/** A low cab with a tall windshield, so that the crew gets in and out with one step and sees who walks in front of it. */
function cab(k: Coachwork, detail: Detail) {
  const f = FRONT, b = BACK, w = W - 0.01, t = 2.99, low = 0.36, full = detail > 1, form: Form = {
    top: [[b, t - 0.03], [b + 0.35, t], [f - 0.6, t - 0.01], [f - 0.2, t - 0.1], [f, t - 0.24]], belt: [[b, 1.42], [f - 1.3, 1.3], [f, 1.2]], half: [[b, w - 0.01], [b + 0.4, w], [f - 0.35, w], [f, w * 0.965]], low: [[b, low + 0.3], [f - 2.1, low + 0.1], [f - 0.4, low], [f, low]],
    nose: [[low, f - 0.05], [low + 0.3, f], [1.2, f - 0.02], [2.5, f - 0.15], [t, f - 0.36]], tail: [[low, b], [t, b]], round: { nose: [0.3, 2.7], tail: [0.05, 3] }, lean: 0.03, crown: 0.13, soft: 0.1, tuck: 0.03, axles: [AXLES[0]], wheel: WHEEL, tire: 0.3, room: 0.1,
  }, s = surface(form);
  k.paint(ORANGE, "coat").body(s, [0.9, 0.45, 0.2][detail], full ? [8, 6, 6] : detail ? [4, 2, 4] : [2, 1, 2]).belly(s);
  const across = w * 0.925, y0 = 1.22, y1 = 2.62, pane = (grow: number, out: number) => k.end(s, 1, [[y0 - grow, -across - grow, across + grow], [y1 + grow, -across * 0.955 - grow, across * 0.955 + grow]], out, 12);
  // The doors are in front of the wheels. Each has a window, and the one to the curb is glass almost down to its step.
  const door = [f - 1.24, f - 0.36] as const, side = (grow: number, out: number) => {
    k.pane(s, [door[0] - grow, door[1] + grow], [door[0] - grow, door[1] - 0.1 + grow], () => 1.32 - grow, () => 2.52 + grow, out, 5, 3);
    k.pane(s, [f - 0.86 - grow, door[1] + grow], [f - 0.86 - grow, door[1] + grow], () => 0.64 - grow, () => 1.2 + grow, out, 3, 3, -1);
    k.pane(s, [b + 0.14 - grow, door[0] - 0.14 + grow], [b + 0.14 - grow, door[0] - 0.14 + grow], () => 1.56 - grow, () => 2.52 + grow, out, 2, 3);
  };
  if (detail) { k.paint(BLACK, "lens"); pane(0.055, 0.004); side(0.035, 0.003); }
  k.paint(GLASS, "glass"); pane(0, 0.009); side(0, 0.0065);
  if (!detail) { k.paint("#e8ebec", "head").end(s, 1, [[0.62, w * 0.6, w * 0.92], [0.8, w * 0.6, w * 0.92]], 0.02, 2, true); return; }
  // The dark apron below the glass, the grille, the bumper with its lamps, and a plate without a number.
  k.paint(BLACK, "plain").end(s, 1, [[0.93, -w * 0.66, w * 0.66], [1.1, -w * 0.72, w * 0.72]], 0.004, 8).paint(TRIM, "plain").end(s, 1, [[low + 0.03, -w * 0.96, w * 0.96], [low + 0.2, -w * 0.965, w * 0.965]], 0.006, 12);
  k.paint("#39404a", "lens").end(s, 1, [[0.6, w * 0.56, w * 0.95], [0.86, w * 0.6, w * 0.955]], 0.004, 6, true);
  k.paint("#f2f4f5", "head").end(s, 1, [[0.8, w * 0.62, w * 0.93], [0.83, w * 0.62, w * 0.93]], 0.009, 5, true);
  for (const [x0, x1] of [[0.63, 0.73], [0.77, 0.87]]) k.end(s, 1, [[0.64, w * x0, w * x1], [0.76, w * x0, w * x1]], 0.0085, 2, true);
  k.paint("#d8791d", "amber").end(s, 1, [[0.63, w * 0.9, w * 0.94], [0.77, w * 0.9, w * 0.94]], 0.009, 2, true).paint("#eceeec", "plate").end(s, 1, [[low + 0.06, -0.26, 0.26], [low + 0.17, -0.26, 0.26]], 0.018, 2);
  for (const e of [1, -1]) {
    // A tall mirror with a wide one below, on two arms.
    const x = e * (w + 0.25), z = f - 0.02;
    k.paint(TRIM, "plain").box(x - 0.1, x + 0.1, 1.76, 2.28, z - 0.05, z + 0.06).box(x - 0.1, x + 0.1, 1.46, 1.71, z - 0.05, z + 0.06);
    k.bar([e * (w - 0.05), 2.5, f - 0.6], [x, 2.36, z], full ? 0.02 : 0.03, full ? 6 : 3).bar([x, 2.36, z], [x, 1.42, z], 0.018, full ? 6 : 3);
    if (full) k.bar([e * (w - 0.02), 1.27, f - 0.36], [x, 1.44, z], 0.018, 6).paint("#8b969d", "lens").flat([x - 0.085, 1.79, z - 0.053], [x + 0.085, 1.79, z - 0.053], [x + 0.085, 2.25, z - 0.053], [x - 0.085, 2.25, z - 0.053], [0, 0, -1]).flat([x - 0.085, 1.49, z - 0.053], [x + 0.085, 1.49, z - 0.053], [x + 0.085, 1.68, z - 0.053], [x - 0.085, 1.68, z - 0.053], [0, 0, -1]);
  }
  // The bar over the cab with its two beacons.
  k.paint(TRIM, "plain").box(-0.95, 0.95, t + 0.02, t + 0.08, b + 0.5, b + 0.62); for (const e of [1, -1]) beacon(k, e * 0.86, t + 0.08, b + 0.56);
  if (!full) return;
  k.paint(ORANGE, "coat").box(-0.5, 0.5, t - 0.02, t + 0.055, b + 0.75, b + 1.15).paint(BLACK, "hollow").box(-0.42, 0.42, t + 0.005, t + 0.045, b + 1.13, b + 1.156);
  k.paint(CHROME, "metal"); for (const y of [0.97, 1.015, 1.06]) k.end(s, 1, [[y - 0.008, -w * 0.64, w * 0.64], [y + 0.008, -w * 0.64, w * 0.64]], 0.012, 8);
  k.paint(LIGHT, "coat").end(s, 1, [[0.885, -w * 0.97, w * 0.97], [0.905, -w * 0.97, w * 0.97]], 0.006, 14);
  // Seams, handles and the steps.
  k.paint(BLACK, "seam").lines(s, [[door[0] - 0.07, 2.6], [door[0] - 0.07, 1.16], [f - 1.1, 1.06], [f - 0.93, 0.82], [f - 0.9, 0.56], [door[1] + 0.05, 0.56], [door[1] + 0.05, 1.32]]).lines(s, [[door[0] + 0.4, 2.52], [door[0] + 0.4, 0.62]], 0.022, -1);
  k.paint(TRIM, "plain").sides(s, [[1.2, door[0] - 0.03, door[0] + 0.17], [1.25, door[0] - 0.03, door[0] + 0.17]], 0.014, 2, 1).sides(s, [[0.4, f - 0.88, door[1] + 0.02], [0.53, f - 0.88, door[1] + 0.02]], 0.008, 4);
  k.paint(CHROME, "metal").sides(s, [[0.5, f - 0.86, door[1]], [0.52, f - 0.86, door[1]]], 0.016, 4);
  for (const e of [1, -1]) k.paint("#e6c22b", "coat").bar([e * (w + 0.035), 1.5, door[0] - 0.105], [e * (w + 0.035), 2.4, door[0] - 0.105], 0.016, 6);
  for (const x of [0.86, 0.1]) k.paint(BLACK, "plain").bar([x, y0 + 0.03, s.front(Math.abs(x), y0 + 0.03) + 0.025], [x - 0.62, y0 + 0.22, s.front(Math.abs(x - 0.62), y0 + 0.22) + 0.025], 0.011, 4).bar([x, y0 - 0.06, s.front(Math.abs(x), y0 - 0.06) + 0.02], [x, y0 + 0.03, s.front(Math.abs(x), y0 + 0.03) + 0.025], 0.014, 4);
  // A mirror over the windshield shows what is right in front of the bumper, and a camera beside it.
  k.paint(TRIM, "plain").bar([-0.72, 2.72, f - 0.24], [-0.72, 2.6, f + 0.17], 0.014, 5).egg(-0.72, 2.52, f + 0.17, 0.13, 0.09, 0.05, 1.8, 10, 6).box(-0.05, 0.05, 2.7, 2.76, f - 0.24, f - 0.14);
  k.paint("#f2f4f5", "head"); for (const e of [1, -1]) { const y = s.over(0.84, f - 0.34); k.box(e * 0.84 - 0.06, e * 0.84 + 0.06, y - 0.02, y + 0.03, f - 0.38, f - 0.28); }
}

/** What lies between the wheels: the frame, the tank, the batteries, bars against getting under it, and covers over the wheels. */
function chassis(k: Coachwork, detail: Detail) {
  k.paint(FRAME, "plain").box(-0.42, 0.42, 0.66, 0.96, -3.3, 2.9).box(-W + 0.1, W - 0.1, 0.98, FLOOR, joint(FLOOR) + 0.05, 2.36);
  if (!detail) return;
  const full = detail > 1;
  // The tank on the left is a brushed box with straps, and batteries and a chest for tools are on the right.
  k.paint("#a9afb2", "metal").box(0.64, 1.18, 0.46, 0.96, 0.12, 1.16).paint(TRIM, "plain").box(-1.18, -0.64, 0.46, 0.96, 0.72, 1.28).paint("#a9afb2", "metal").box(-1.2, -0.62, 0.5, 0.98, 0, 0.66);
  if (full) {
    k.paint(TRIM, "plain"); for (const z of [0.3, 0.92]) k.box(0.63, 1.19, 0.45, 0.97, z, z + 0.05); k.bar([1.02, 0.96, 0.62], [1.02, 1.02, 0.62], 0.06, 10).box(-1.21, -1.2, 0.72, 0.76, 0.24, 0.42);
    k.paint(WORN, "metal").bar([-0.55, 0.55, 1.5], [-0.55, 0.55, 2.3], 0.14, 12).bar([-0.55, 0.5, 1.5], [-0.95, 0.42, 1.42], 0.05, 8);
    k.paint(BLACK, "plain"); for (const x of [0.5, 0.56]) k.bar([x, 0.82, 2.3], [x, 0.9, -3], 0.014, 4);
  }
  for (const e of [1, -1]) for (const y of [0.5, 0.78]) { const x = e * (W - 0.045); k.paint(CHROME, "metal"); if (full) k.box(x - 0.014, x + 0.014, y, y + 0.11, 1.36, 2.5); else k.flat([x, y, 1.36], [x, y, 2.5], [x, y + 0.11, 2.5], [x, y + 0.11, 1.36], [e, 0, 0]); }
  // One cover runs over both back axles, with a flap behind.
  const over = Array.from({ length: full ? 13 : 7 }, (_, i, l = full ? 12 : 6): [number, number] => { const q = i / l, [a, b] = [AXLES[1] + 0.63, AXLES[2] - 0.63], z = a + (b - a) * q, near = Math.min(Math.abs(z - AXLES[1]), Math.abs(z - AXLES[2])), arch = WHEEL + Math.sqrt(Math.max(0, 0.63 ** 2 - near ** 2)) * 0.98; return [z, z < AXLES[1] && z > AXLES[2] ? Math.max(arch, WHEEL + 0.42) : arch]; });
  k.paint(TRIM, "plain"); for (const e of [1, -1]) k.sheet(over.map(([z, y]) => [0, 1].map((x): Point => [e * (W - 0.01 - x * 0.62), y, z])), (p) => [0, 1, (p[2] - (AXLES[1] + AXLES[2]) / 2) * 0.6]).sheet(over.map(([z, y]) => [0, 1].map((v): Point => [e * (W - 0.008), y - v * 0.07, z])), [e, 0, 0]).flat([e * 0.62, 0.2, AXLES[2] - 0.66], [e * 1.23, 0.2, AXLES[2] - 0.66], [e * 1.23, 0.62, AXLES[2] - 0.64], [e * 0.62, 0.62, AXLES[2] - 0.64], [0, 0, -1]);
  k.paint("#d8791d", "amber"); for (const e of [1, -1]) for (const z of [2.2, 0.72, -1.4]) k.box(e * (W - 0.01) - 0.012, e * (W - 0.01) + 0.012, 1.02, 1.07, z - 0.05, z + 0.05);
}

/** The light body that the waste is pressed into, with bent sides, a frame around each end, and the slanted joint to the tail. */
function body(k: Coachwork, detail: Detail) {
  const full = detail > 1, z1 = 2.42, half: [number, number][] = [[1.0, FLOOR], [1.17, 1.24], [1.215, 1.4], [1.238, 1.9], [1.242, 2.5], [1.225, 3.05], [1.19, 3.22]], roof: [number, number][] = [[1.19, 3.22], [1.1, 3.31], [0.6, 3.345], [0, 3.355]];
  const run = (line: [number, number][], e: number, a: (y: number) => number, b: (y: number) => number, n: number, grow = 0): Point[][] => Array.from({ length: n + 1 }, (_, i) => line.map(([x, y]): Point => [e * (x + grow), y + (y > 3.2 ? grow : 0), a(y) + ((b(y) - a(y)) * i) / n]));
  const wide = detail ? half : half.filter((_, i) => i !== 1 && i !== 3 && i !== 5), high = detail ? roof : [roof[0], roof[3]];
  k.paint(LIGHT, "coat");
  for (const e of [1, -1]) k.sheet(run(wide, e, joint, () => z1, full ? 6 : 2), [e, 0.05, 0]).sheet(run(high, e, joint, () => z1, 1), [0, 1, 0]);
  k.flat([-1.18, FLOOR, z1], [1.18, FLOOR, z1], [1.18, 3.3, z1], [-1.18, 3.3, z1], [0, 0, 1]);
  // In the color of the bins: three slanted bars that follow the joint, and the sign of a bin.
  const bar = (e: 1 | -1, from: number, to: number) => k.paint("#ffffff", "paint").sheet(run(half.slice(1), e, (y) => joint(y) + from, (y) => joint(y) + to, 1, 0.004), [e, 0, 0]);
  for (const e of [1, -1] as const) { bar(e, 0.34, 1.0); if (detail) { bar(e, 1.12, 1.42); bar(e, 1.52, 1.64); } emblem(k, e, 1.252, 1.62, 1.28, 1.32); }
  if (!detail) return;
  k.paint(ORANGE, "coat");
  for (const e of [1, -1]) {
    // The frames stand out a little. The one at the back leans with the joint.
    k.sheet(run(half, e, (y) => joint(y) - 0.02, (y) => joint(y) + 0.17, 1, 0.03), [e, 0, 0]).sheet(run(roof, e, (y) => joint(y) - 0.02, (y) => joint(y) + 0.17, 1, 0.03), [0, 1, 0]).sheet(run(half, e, () => z1 - 0.12, () => z1 + 0.02, 1, 0.03), [e, 0, 0]).sheet(run(roof, e, () => z1 - 0.12, () => z1 + 0.02, 1, 0.03), [0, 1, 0]);
    for (const [z, way] of [[() => z1 + 0.02, 1], [() => z1 - 0.12, -1], [(y: number) => joint(y) + 0.17, 1]] as const) k.sheet([0, 0.035].map((g) => half.map(([x, y]): Point => [e * (x + g - 0.005), y, z(y)])), [0, 0, way]);
  }
  if (!full) return;
  // Pressed lines along the sides, reflecting tape as the law asks for, and ribs over the roof.
  for (const e of [1, -1] as const) {
    for (const y of [1.46, 3.06]) { const at = (q: number): Point[] => [joint(y) + 0.18, z1 - 0.13].map((z): Point => [e * (1.226 + (q === 1 ? 0.016 : 0)), y + (q - 1) * 0.022, z]); k.paint(LIGHT, "coat").sheet([at(0), at(1), at(2)], [e, 0, 0]); }
    k.paint(WHITE, "white"); for (let i = 0; i < 9; i++) { const z = -2.5 + i * 0.54; k.flat([e * 1.196, 1.29, z], [e * 1.196, 1.29, z + 0.44], [e * 1.209, 1.34, z + 0.44], [e * 1.209, 1.34, z], [e, 0, 0]); }
  }
  k.paint(LIGHT, "coat"); for (const z of [-1.6, -0.6, 0.4, 1.4]) k.box(-1.08, 1.08, 3.325, 3.385, z - 0.035, z + 0.035);
  k.paint(DARK, "plain").box(-0.5, 0.5, 3.34, 3.42, -0.35, 0.18).paint(CHROME, "metal").bar([-0.3, 3.44, -0.08], [0.3, 3.44, -0.08], 0.012, 5);
  // The hinges that lift the tail, with the hoses to it.
  for (const e of [1, -1]) { k.paint(DARK, "plain").box(e * 0.72 - 0.07, e * 0.72 + 0.07, 3.33, 3.56, -2.62, -2.3).paint(CHROME, "metal").bar([e * 0.62, 3.47, -2.46], [e * 0.82, 3.47, -2.46], 0.045, 10).paint(BLACK, "plain").bar([e * 0.5, 3.38, -1.75], [e * 0.52, 3.56, -2.45], 0.018, 5).bar([e * 0.52, 3.56, -2.45], [e * 0.52, 3.4, -3], 0.018, 5); }
  // Behind the cab: the air intake, a ladder, and a broom and a shovel for what falls beside.
  k.paint(TRIM, "plain").box(0.78, 1.12, 0.98, 2.95, 2.5, 2.7).paint(BLACK, "hollow"); for (let i = 0; i < 6; i++) k.box(1.121, 1.13, 2.5 + i * 0.065, 2.53 + i * 0.065, 2.52, 2.68);
  k.paint(CHROME, "metal"); for (const x of [0.2, 0.52]) k.bar([x, 1.1, 2.54], [x, 3.4, 2.54], 0.016, 6); for (let i = 0; i < 7; i++) k.bar([0.2, 1.3 + i * 0.32, 2.54], [0.52, 1.3 + i * 0.32, 2.54], 0.013, 5);
  k.paint("#b98a52", "plain").bar([-0.98, 1.2, 2.58], [-0.98, 2.62, 2.58], 0.016, 6).bar([-0.72, 1.35, 2.58], [-0.72, 2.6, 2.58], 0.017, 6).paint("#b5342a", "plain").box(-1.18, -0.8, 2.6, 2.72, 2.53, 2.63).paint(WORN, "metal").box(-0.86, -0.58, 2.52, 2.86, 2.56, 2.6).paint(DARK, "plain").box(-1.12, -0.56, 1.7, 1.76, 2.48, 2.62);
}

/** The tail: a deep tub with the plate that presses the waste forward, open to the back, and all that the crew uses there. */
function tail(k: Coachwork, detail: Detail) {
  const full = detail > 1, side: [number, number][] = [[-2.4, 3.34], [-3.86, 3.4], [-4.12, 3.2], [-4.2, 1.36], [-4.04, 0.86], [-3.6, 0.64], [-3.16, 0.8], [-2.94, FLOOR]], w = 1.24;
  k.paint(ORANGE, "coat"); for (const e of [1, -1] as const) face(k, side, e * w, e);
  skin(k, side.slice(0, 3), w); k.paint(DARK, "plain"); skin(k, side.slice(3), w);
  // The tub is open between its two posts. Its floor is worn bright, and the plate hangs in it.
  const post = 0.93, sill = 1.3, top = 2.62, inner: [number, number][] = [[-4.2, sill], [-3.95, 0.98], [-3.55, 0.8], [-3.2, 1.0], [-3.02, 1.5]];
  k.paint(ORANGE, "coat"); for (const e of [1, -1]) k.flat([e * post, 0.9, -4.215], [e * w, 0.9, -4.215], [e * w, 3.2, -4.135], [e * post, 3.2, -4.135], [0, 0, -1]);
  k.flat([-post, top, -4.17], [post, top, -4.17], [post, 3.2, -4.135], [-post, 3.2, -4.135], [0, 0, -1]).flat([-post, 0.9, -4.215], [post, 0.9, -4.215], [post, sill, -4.215], [-post, sill, -4.215], [0, 0, -1]);
  if (!detail) { k.paint(BLACK, "hollow").flat([-post, sill, -4.225], [post, sill, -4.225], [post, top, -4.18], [-post, top, -4.18], [0, 0, -1]); for (const e of [1, -1]) k.paint("#8f1712", "tail").flat([e * 0.96, 3.02, -4.16], [e * 1.2, 3.02, -4.16], [e * 1.2, 3.12, -4.16], [e * 0.96, 3.12, -4.16], [0, 0, -1]).flat([e * 0.96, 0.92, -4.23], [e * 1.2, 0.92, -4.23], [e * 1.2, 1.06, -4.23], [e * 0.96, 1.06, -4.23], [0, 0, -1]); return; }
  k.paint(WORN, "metal").sheet(inner.map(([z, y]) => [-post, post].map((x): Point => [x, y, z])), (p) => [0, 1.9 - p[1], -3.6 - p[2]]).paint(DARK, "hollow");
  for (const e of [1, -1]) face(k, [[-4.2, sill], [-3.95, 0.98], [-3.55, 0.8], [-3.2, 1.0], [-3.02, 1.5], [-3.1, 2.7], [-4.17, 2.7]], e * post, (-e) as 1 | -1);
  k.flat([-post, 1.5, -3.02], [post, 1.5, -3.02], [post, 2.7, -3.1], [-post, 2.7, -3.1], [0, 0, -1]).flat([-post, 2.7, -3.1], [post, 2.7, -3.1], [post, 2.7, -4.17], [-post, 2.7, -4.17], [0, -1, 0]);
  k.paint(STEEL, "metal").flat([-post + 0.03, 1.12, -3.42], [post - 0.03, 1.12, -3.42], [post - 0.03, 2.3, -3.2], [-post + 0.03, 2.3, -3.2], [0, 0, -1]).box(-post + 0.03, post - 0.03, 1.08, 1.16, -3.56, -3.38);
  k.paint(CHROME, "metal").bar([-post, sill, -4.215], [post, sill, -4.215], 0.035, 8);
  // The dark crown with lamps, a plate without a number and two beacons.
  k.paint(DARK, "plain").box(-w + 0.01, w - 0.01, 3.17, 3.45, -4.17, -3.72).box(-0.4, 0.4, 3.42, 3.52, -4.14, -3.9).paint("#eceeec", "plate").flat([-0.26, 3.22, -4.176], [0.26, 3.22, -4.176], [0.26, 3.33, -4.176], [-0.26, 3.33, -4.176], [0, 0, -1]);
  for (const e of [1, -1]) {
    beacon(k, e * 1.08, 3.45, -3.92);
    k.paint("#b3191a", "tail").flat([e * 0.92, 3.23, -4.177], [e * 1.08, 3.23, -4.177], [e * 1.08, 3.33, -4.177], [e * 0.92, 3.33, -4.177], [0, 0, -1]).paint("#d8791d", "amber").flat([e * 1.1, 3.23, -4.177], [e * 1.2, 3.23, -4.177], [e * 1.2, 3.33, -4.177], [e * 1.1, 3.33, -4.177], [0, 0, -1]);
    // The lamps at the bottom sit in a dark case at the corner.
    k.paint(TRIM, "plain").box(e * 0.95, e * 1.25, 0.88, 1.3, -4.27, -4.2).paint("#b3191a", "tail").flat([e * 0.98, 1.16, -4.276], [e * 1.22, 1.16, -4.276], [e * 1.22, 1.27, -4.276], [e * 0.98, 1.27, -4.276], [0, 0, -1]).paint("#d8791d", "amber").flat([e * 0.98, 1.04, -4.276], [e * 1.22, 1.04, -4.276], [e * 1.22, 1.13, -4.276], [e * 0.98, 1.13, -4.276], [0, 0, -1]).paint("#e9ebea", "white").flat([e * 0.98, 0.92, -4.276], [e * 1.22, 0.92, -4.276], [e * 1.22, 1.01, -4.276], [e * 0.98, 1.01, -4.276], [0, 0, -1]);
    warns(k, [[e * 1.0, 1.36, -4.222], [e * 1.235, 1.36, -4.222]], 1.16, [0, 0, -1], 0.12);
  }
  // The guides that the combs climb.
  for (const e of [1, -1]) k.paint(STEEL, "metal").box(e * 0.86 - 0.03, e * 0.86 + 0.03, 0.78, 2.0, -4.34, -4.22); k.box(-0.86, 0.86, 0.78, 0.84, -4.33, -4.26);
  // The red steps for the crew.
  for (const e of [1, -1]) k.paint(RED, "coat").box(e * 0.7, e * 1.24, 0.42, 0.455, -4.74, -4.36).paint(STEEL, "metal").box(e * 0.93, e * 1.01, 0.44, 0.92, -4.4, -4.32);
  if (!full) return;
  for (const e of [1, -1] as const) {
    k.paint("#8d1d18", "plain"); for (let i = 0; i < 6; i++) k.box(e * 0.72, e * 1.22, 0.4555, 0.463, -4.71 + i * 0.06, -4.69 + i * 0.06);
    // On each side: the cylinder that lifts the tail, a brace, and the panel with its buttons.
    k.paint(DARK, "plain").bar([e * (w + 0.06), 3.02, -2.72], [e * (w + 0.06), 2.2, -3.14], 0.058, 12).paint(CHROME, "metal").bar([e * (w + 0.06), 2.2, -3.14], [e * (w + 0.06), 1.5, -3.5], 0.032, 10).paint(DARK, "plain"); for (const [z, y] of [[-2.7, 3.06], [-3.52, 1.46]]) k.bar([e * (w - 0.01), y, z], [e * (w + 0.12), y, z], 0.06, 10);
    k.paint("#c85a16", "coat").box(e * w, e * (w + 0.035), 1.62, 1.7, -3.95, -3.6).box(e * w, e * (w + 0.035), 2.72, 2.8, -4.1, -2.95).box(e * w, e * (w + 0.03), 1.06, 1.12, -4.05, -3.02).box(e * w, e * (w + 0.03), 1.12, 2.72, -3.72, -3.65);
    k.paint(DARK, "plain").box(e * w, e * (w + 0.075), 1.28, 2.5, -4.16, -3.95);
    const x = e * (w + 0.078), button = (y: number, r: number, color: string, z = -4.055) => k.paint(color, "coat").egg(x, y, z, 0.02, r, r, 1, 8, 4);
    button(2.36, 0.05, "#d1251c"); button(2.24, 0.028, "#e8c51f"); for (const [i, c] of ["#2d9e46", "#2f62c4", "#2f62c4", "#e9ebea", "#e9ebea"].entries()) button(2.15 - i * 0.075, 0.024, c);
    k.paint("#0c1512", "lens").flat([x, 1.5, -4.13], [x, 1.5, -3.98], [x, 1.66, -3.98], [x, 1.66, -4.13], [e, 0, 0]);
    // Handrails, a work lamp and a camera.
    k.paint("#e6c22b", "coat").bar([e * 0.975, 1.5, -4.33], [e * 0.975, 2.35, -4.3], 0.017, 7).bar([e * 0.975, 1.5, -4.33], [e * 0.975, 1.5, -4.22], 0.017, 6).bar([e * 0.975, 2.35, -4.3], [e * 0.975, 2.35, -4.19], 0.017, 6);
    k.bar([e * (w + 0.1), 1.6, -3.88], [e * (w + 0.1), 2.45, -3.86], 0.017, 7).bar([e * (w + 0.1), 1.6, -3.88], [e * w, 1.6, -3.88], 0.017, 6).bar([e * (w + 0.1), 2.45, -3.86], [e * w, 2.45, -3.86], 0.017, 6);
    k.paint(TRIM, "plain").box(e * 0.72 - 0.08, e * 0.72 + 0.08, 3.4, 3.48, -4.3, -4.12).paint("#f2f4f5", "head").flat([e * 0.72 - 0.065, 3.41, -4.302], [e * 0.72 + 0.065, 3.41, -4.302], [e * 0.72 + 0.065, 3.47, -4.302], [e * 0.72 - 0.065, 3.47, -4.302], [0, -0.4, -1]);
    k.paint(BLACK, "plain").bar([e * 0.84, 2.0, -4.27], [e * 0.72, 2.5, -4.26], 0.014, 5).bar([e * 0.72, 2.5, -4.26], [e * 0.6, 2.66, -4.2], 0.014, 5);
    warns(k, [[e * (w + 0.003), 0.98, -4.06], [e * (w + 0.003), 0.98, -3.9]], 0.6, [e, 0, 0], 0.1);
  }
  // The small camera, the rubber rollers that the bins lean on, and the wide flap below.
  k.paint(TRIM, "plain").box(-0.06, 0.06, 3.5, 3.58, -4.2, -4.08).bar([-0.8, 2.56, -4.27], [-0.08, 2.56, -4.27], 0.045, 10).bar([0.08, 2.56, -4.27], [0.8, 2.56, -4.27], 0.045, 10).paint(BLACK, "plain").flat([-0.66, 0.26, -4.2], [0.66, 0.26, -4.2], [0.66, 0.8, -4.18], [-0.66, 0.8, -4.18], [0, 0, -1]);
  k.paint(ORANGE, "coat"); for (const y of [2.78, 2.98]) k.box(-post + 0.05, post - 0.05, y, y + 0.05, -4.185, -4.15);
}

/** A dustcart that takes bins at its back, with three axles. Its measures are those of usual ones: about 9.5 m long, 2.5 m wide and 3.5 m high. */
const cart: Model = {
  long: 9.5, wide: W, tall: 3.5, axles: [AXLES[0], -(AXLES[1] + AXLES[2]) / 2], wheel: WHEEL, room: { half: W - 0.09, low: 1.24, high: 2.62, back: BACK + 0.06, front: FRONT - 0.3, seats: [FRONT - 1.15, 1, 1] },
  shape(detail) {
    const k = new Coachwork(detail);
    cab(k, detail); chassis(k, detail); body(k, detail); tail(k, detail);
    k.axle(AXLES[0], W - 0.02, WHEEL, 0.31, { steers: true, spokes: 0, rim: 0.58 });
    k.axle(AXLES[1], W - 0.03, WHEEL, detail ? 0.27 : 0.55, { spokes: 0, twin: true, rim: 0.58 }).axle(AXLES[2], W - 0.03, WHEEL, 0.31, { spokes: 0, rim: 0.58 });
    if (detail > 1) k.axle(AXLES[1], W - 0.33, WHEEL, 0.26, { spokes: 0, twin: true, rim: 0.58 });
    return k;
  },
};
const small = { half: 0.1, low: 0, high: 0.1, back: 0, front: 0.1, seats: [0, 1, 0] as [number, number, number] };
/** One comb of the lift. It grips a bin below its front rim, and turns around the height of `GRIP`. */
export const GRIP = 1;
const comb: Model & { aloft: true; thing: true } = {
  long: 0.6, wide: 0.33, tall: 1.1, axles: [0.1, 0.1], wheel: 0, room: small, aloft: true, thing: true,
  shape(detail) {
    const k = new Coachwork(detail), y = GRIP;
    k.paint(STEEL, "metal").box(-0.32, 0.32, y - 0.1, y - 0.03, 0.02, 0.1);
    if (!detail) return k;
    // Teeth, a plate, two arms down to a rubber roller that keeps the bin away from the cart, and the bar that locks it.
    for (let i = 0; i < 9; i++) { const x = -0.272 + i * 0.068; k.sheet([[[x - 0.022, y - 0.04, 0.025], [x + 0.022, y - 0.04, 0.025]], [[x - 0.01, y + 0.025, 0.035], [x + 0.01, y + 0.025, 0.035]], [[x - 0.022, y - 0.04, 0.07], [x + 0.022, y - 0.04, 0.07]]], (p) => [0, 0.3, p[2] - 0.045]); }
    k.paint(ORANGE, "coat").box(-0.3, 0.3, y - 0.34, y - 0.1, 0.075, 0.1).paint(DARK, "plain"); for (const e of [1, -1]) k.box(e * 0.25 - 0.025, e * 0.25 + 0.025, y - 0.66, y - 0.06, 0.1, 0.17);
    k.paint(BLACK, "plain").bar([-0.3, y - 0.62, 0.05], [0.3, y - 0.62, 0.05], 0.055, detail > 1 ? 12 : 6).paint(CHROME, "metal").bar([-0.18, y - 0.5, 0.16], [-0.18, y - 0.08, 0.2], 0.022, 7).bar([0.18, y - 0.5, 0.16], [0.18, y - 0.08, 0.2], 0.022, 7);
    k.paint(DARK, "plain").bar([-0.3, y + 0.09, 0.07], [0.3, y + 0.09, 0.07], 0.016, 6); for (const e of [1, -1]) k.bar([e * 0.3, y + 0.09, 0.07], [e * 0.3, y - 0.05, 0.09], 0.014, 5);
    return k;
  },
};
/** A bin with two wheels for 240 liters, as in EN 840-1: about 1.07 m high, 0.58 m wide and 0.73 m deep. Its rim for the comb is toward +z, and its lid hangs at the back. */
const bin: Model & { thing: true } = {
  long: 0.73, wide: 0.29, tall: 1.07, axles: [0.2, 0.2], wheel: 0.1, room: small, thing: true,
  shape(detail) {
    const k = new Coachwork(detail), n = [1, 2, 4][detail], full = detail > 1;
    /** A round-cornered ring at one height: half its width, and from the back to the front. */
    const ring = (x: number, z0: number, z1: number, y: number, r = 0.05): Point[] => { const c = (z0 + z1) / 2, d = (z1 - z0) / 2, out: Point[] = []; for (let q = 0; q < 4; q++) for (let i = 0; i <= n; i++) { const t = (q + i / n) * (Math.PI / 2), sx = q === 1 || q === 2 ? -1 : 1, sz = q > 1 ? -1 : 1; out.push([sx * (x - r) + r * Math.cos(t), y, c + sz * (d - r) + r * Math.sin(t)]); } return [...out, out[0]]; };
    k.paint("#e3e3e3", "paint").sheet([ring(0.205, -0.23, 0.23, 0.05), ring(0.225, -0.255, 0.265, 0.5), ring(0.25, -0.29, 0.3, 0.96)], (p) => [p[0], -0.02, p[2]]);
    k.sheet([ring(0.29, -0.32, 0.345, 0.955), ring(0.29, -0.32, 0.345, 1.0)], (p) => [p[0], 0, p[2]]).sheet([ring(0.25, -0.29, 0.3, 0.955), ring(0.29, -0.32, 0.345, 0.955)], [0, -1, 0]).paint("#1b1c1d", "hollow").sheet([ring(0.29, -0.32, 0.345, 1.0), ring(0.1, -0.1, 0.1, 0.9)], [0, 1, 0]);
    // The lid is a flat dome with a lip in front.
    k.hinge(-0.32, 1.02, () => { k.paint("#ffffff", "paint").sheet([ring(0.298, -0.335, 0.355, 0.985), ring(0.296, -0.333, 0.353, 1.02), ring(0.23, -0.26, 0.28, 1.055), ring(0.08, -0.09, 0.09, 1.07)], (p) => [p[0], (p[1] - 0.99) * 8, p[2]]).sheet([ring(0.08, -0.09, 0.09, 1.07), ring(0.001, 0, 0.001, 1.07, 0.0005)], [0, 1, 0]); if (full) { k.paint("#1b1c1d", "hollow").sheet([ring(0.29, -0.325, 0.345, 0.99), ring(0.001, 0, 0.001, 1.04, 0.0005)], [0, -1, 0]); for (const e of [1, -1]) k.paint("#d9d9d9", "paint").box(e * 0.16 - 0.05, e * 0.16 + 0.05, 0.99, 1.015, 0.35, 0.39); } });
    if (!detail) return k;
    k.paint("#c9c9c9", "paint").bar([-0.2, 1.0, -0.385], [0.2, 1.0, -0.385], 0.016, full ? 7 : 4); for (const e of [1, -1]) k.box(e * 0.2 - 0.02, e * 0.2 + 0.02, 0.95, 1.01, -0.39, -0.31);
    // Wheels, their axle, and the double edge that the comb takes.
    for (const e of [1, -1]) { const spot = (x: number, r: number): Point[] => Array.from({ length: full ? 17 : 9 }, (_, i, l = full ? 16 : 8): Point => { const t = (i / l) * 2 * Math.PI; return [e * x, 0.1 + r * Math.sin(t), -0.27 + r * Math.cos(t)]; }); k.paint("#1a1b1c", "rubber").sheet([spot(0.225, 0.1), spot(0.272, 0.1)], (p) => [0, p[1] - 0.1, p[2] + 0.27]).sheet([spot(0.272, 0.1), spot(0.272, 0.001)], [e, 0, 0]); if (full) k.paint("#8b9094", "rim").sheet([spot(0.276, 0.055), spot(0.278, 0.001)], [e, 0, 0]); }
    k.paint(STEEL, "metal").bar([-0.23, 0.1, -0.27], [0.23, 0.1, -0.27], 0.011, 5);
    if (full) { k.paint("#cfcfcf", "paint").sheet([[-0.26, 0.26].map((x): Point => [x, 0.955, 0.345]), [-0.26, 0.26].map((x): Point => [x, 0.905, 0.345])], [0, 0, 1]); for (const x of [-0.12, 0, 0.12]) k.box(x - 0.008, x + 0.008, 0.2, 0.86, 0.245, 0.29); k.paint("#f1f2f0", "white").flat([-0.07, 0.62, 0.293], [0.07, 0.62, 0.293], [0.07, 0.72, 0.297], [-0.07, 0.72, 0.297], [0, 0, 1]); }
    return k;
  },
};

/** The crew wears bright orange with two silver bands. Their legs and arms are pieces of their own, so that they can walk. */
const HIVIS = "#f0641a", SILVER = "#dfe4e6", SKIN = "#d9a883", BOOT = "#24201d", SHIRT = "#2c3a52";
/** Where the legs and arms of the crew turn, in meters above the ground, and how far to the side. */
export const JOINTS = { hip: [0.1, 0.9], shoulder: [0.235, 1.42] } as const;
const limb = (long: number, shape: (k: Coachwork, detail: Detail) => void): Model & { aloft: true; thing: true } => ({ long, wide: 0.1, tall: 0.9, axles: [0.1, 0.1], wheel: 0, room: small, aloft: true, thing: true, shape(detail) { const k = new Coachwork(detail); shape(k, detail); return k; } });
/** A round sleeve through rings of [height, radius to the side, radius ahead, how far ahead its middle is]. */
const sleeve = (k: Coachwork, rings: [y: number, a: number, b: number, z: number][], detail: Detail, x = 0) => { const n = [4, 7, 12][detail]; return k.sheet(rings.map(([y, a, b, z]) => Array.from({ length: n + 1 }, (_, i): Point => { const t = (i / n) * 2 * Math.PI; return [x + a * Math.cos(t), y, z + b * Math.sin(t)]; })), (p) => [p[0] - x, 0, p[2]]); };
const torso: Model & { thing: true } = {
  long: 0.5, wide: 0.26, tall: 1.8, axles: [0.1, 0.1], wheel: 0, room: small, thing: true,
  shape(detail) {
    const k = new Coachwork(detail);
    k.paint(HIVIS, "plain"); sleeve(k, [[0.84, 0.17, 0.12, 0], [0.95, 0.185, 0.128, 0], [1.1, 0.18, 0.125, 0.004], [1.3, 0.205, 0.135, 0.008], [1.42, 0.2, 0.12, 0], [1.49, 0.11, 0.085, 0], [1.51, 0.06, 0.06, 0]], detail);
    k.paint(SILVER, "metal"); for (const y of [1.0, 1.16]) sleeve(k, [[y, 0.19, 0.133, 0.004], [y + 0.055, 0.192, 0.134, 0.004]], detail);
    if (detail > 1) { for (const e of [1, -1]) k.sheet([[1.2, 0.139], [1.3, 0.146], [1.42, 0.126], [1.48, 0.07]].map(([y, z]) => [0.08, 0.13].map((x): Point => [e * x, y, z])), [0, 0.2, 1]).sheet([[1.2, -0.13], [1.3, -0.137], [1.42, -0.125], [1.48, -0.07]].map(([y, z]) => [0.08, 0.13].map((x): Point => [e * x, y, z])), [0, 0.2, -1]); k.paint("#30343a", "seam").flat([-0.005, 0.9, 0.136], [0.005, 0.9, 0.136], [0.005, 1.44, 0.134], [-0.005, 1.44, 0.134], [0, 0, 1]); }
    k.paint(SKIN, "plain").bar([0, 1.48, 0], [0, 1.58, 0.01], 0.052, 8).egg(0, 1.665, 0.015, 0.082, 0.115, 0.098, 1.08, [6, 8, 14][detail], [4, 6, 10][detail]);
    if (detail > 1) { k.egg(0, 1.655, 0.115, 0.014, 0.022, 0.018, 1, 6, 4); for (const e of [1, -1]) k.egg(e * 0.083, 1.66, 0.01, 0.012, 0.026, 0.017, 1, 6, 4).paint("#26211d", "plain").egg(e * 0.032, 1.685, 0.106, 0.009, 0.008, 0.008, 1, 6, 4).paint(SKIN, "plain"); }
    // A cap in the color that is given, and hair below it.
    k.paint("#4a3a2c", "plain").egg(0, 1.69, -0.012, 0.087, 0.09, 0.094, 1.1, 10, 6).paint("#ffffff", "paint").egg(0, 1.73, 0.004, 0.092, 0.072, 0.105, 1.1, 12, 6).paint(HIVIS, "plain"); if (detail) k.sheet([[-0.07, 1.735, 0.09], [0, 1.745, 0.1], [0.07, 1.735, 0.09]].map(([x, y, z]) => [[x, y, z], [x * 0.85, y - 0.018, z + 0.075 - x * x * 6]] as Point[]), [0, 1, 0]);
    return k;
  },
};
const leg = limb(0.5, (k, detail) => {
  k.paint(HIVIS, "plain"); sleeve(k, [[0.94, 0.09, 0.105, 0], [0.7, 0.082, 0.09, 0.006], [0.48, 0.068, 0.076, 0.008], [0.3, 0.067, 0.076, -0.004], [0.12, 0.066, 0.076, -0.008]], detail);
  k.paint(SILVER, "metal"); for (const y of [0.26, 0.4]) sleeve(k, [[y, 0.072, 0.081, 0], [y + 0.05, 0.072, 0.081, 0.002]], detail);
  k.paint(BOOT, "plain").egg(0, 0.055, 0.045, 0.055, 0.06, 0.145, 1.5, [5, 7, 10][detail], [4, 5, 6][detail]).box(-0.05, 0.05, 0, 0.022, -0.09, 0.18);
});
const arm = limb(0.5, (k, detail) => {
  k.paint(HIVIS, "plain"); sleeve(k, [[1.46, 0.045, 0.05, 0], [1.42, 0.062, 0.066, 0], [1.2, 0.052, 0.056, 0.002], [1.0, 0.044, 0.047, 0.02], [0.92, 0.042, 0.045, 0.034]], detail);
  k.paint(SILVER, "metal"); sleeve(k, [[1.1, 0.054, 0.058, 0.01], [1.15, 0.055, 0.059, 0.006]], detail);
  k.paint(SHIRT, "plain").egg(0, 0.865, 0.042, 0.038, 0.06, 0.05, 1.3, [5, 7, 10][detail], [4, 5, 6][detail]);
});
/** What a round needs. A bin in the air is the same bin without a shadow below it. */
export const ROUND = { cart, comb, bin, lifted: { ...bin, aloft: true as const }, torso, leg, arm };
