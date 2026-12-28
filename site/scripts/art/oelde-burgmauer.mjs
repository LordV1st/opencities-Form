// Draws the southern wall of the castle of Stromberg near Oelde, and puts it on the map as a detailed model. Run it from the main folder:
//   node site/scripts/art/oelde-burgmauer.mjs
// The wall follows photos and a 3D mesh that were only looked at and measured: every picture on it is drawn by code.
import { putOnMap } from "./oelde-park-kit.mjs";
import { cloud, hash } from "./oelde-park-kit.mjs";
import { stones } from "./oelde-gotik-kit.mjs";
import { chances, frameOn, pen, relief, rgb, spotOn } from "./oelde-rathaus-kit.mjs";
import { unit } from "./tools.mjs";

const { hypot, max, min, round } = Math;
/** The wall's grid: x runs along it to the northeast, and the path lies on the side of the negative y. */
const B = frameOn(445052, 5739010, 33.5);
const LOW = 146.4;
/**
 * The three parts from west to east. `line` is the upper edge of the face as [along, away from the path], `tops` gives its height at some places along the wall, and `lean` is how far the foot stands out in front of it.
 */
const PARTS = [
  { line: [[-46, 2.25], [-36, 2.2]], tops: [[-46, 150.95], [-36, 150.7]], lean: 0.12, back: 5.6 },
  { line: [[-36.35, 2.4], [-36.2, 0.8], [-36, 0.25], [-35.45, -0.03], [-20, -0.05], [-6, 0], [3.1, -0.1], [3.55, 0.08], [3.65, 1]], tops: [[-36, 152.1], [-28, 152.45], [-20, 152.85], [-12, 153.1], [-4, 153.35], [3.6, 153.5]], lean: 0.45, back: 4.2 },
  { line: [[3.6, 0.6], [13, 0.5], [24, 0.35], [35.8, 0.2], [36.25, 0.5], [36.35, 3.1], [46, 2.9]], tops: [[3.6, 152.75], [12, 152.6], [20, 152.5], [30, 152.3], [36, 152], [46, 151.75]], lean: 0.35, back: 4.2 },
];
const meadow = relief(256, 256, (u, v) => { const a = cloud(u, v, 60, 3, 2), b = cloud(u, v, 9, 7, 3), c = b > 0.52 ? rgb("#5d6a3c") : rgb("#6e6a48"); return [...c.map((q) => q * (0.72 + a * 0.55)), 0.3 + a * 0.5]; });
const PICTURES = [
  stones(1024, 640, { W: 4, H: 2.5, high: [0.045, 0.14], long: [0.12, 0.55], tones: ["#b3afa4", "#a5a196", "#bfbbae", "#98948b", "#aaa594", "#8c8880", "#b4a88e", "#a58e6f"], joint: "#77726a", gap: 0.013, rough: 1.5, spread: 0.26, common: 1.7, wave: 0.034, k: 83 }),
  relief(256, 256, (u, v) => { const a = cloud(u, v, 70, 13, 2), b = cloud(u, v, 26, 17, 3); return [...rgb("#7d7568").map((q) => q * (0.62 + a * 0.5 + b * 0.25)), 0.25 + a * 0.6]; }), meadow,
];
const L = { stone: { kind: 12, color: "#ffffff", picture: 0, size: [4, 2.5], flat: "#aaa69a", under: 1 }, cope: { kind: 12, color: "#ffffff", picture: 1, size: [1, 1], flat: "#767066", under: 1 }, earth: { kind: 12, color: "#ffffff", picture: 2, size: [2.4, 2.4], flat: "#656842", under: 0 } };

const between = (list, x) => { if (x <= list[0][0]) return list[0][1]; for (let i = 1; i < list.length; i++) if (x <= list[i][0]) { const [[a, p], [b, q]] = [list[i - 1], list[i]]; return p + ((q - p) * (x - a)) / (b - a); } return list.at(-1)[1]; };

/** One part of the wall: where a spot of its face lies, and how long it is. */
function part({ line, tops, lean }) {
  const legs = line.slice(1).map((q, i) => { const p = line[i], long = hypot(q[0] - p[0], q[1] - p[1]); return { p, way: [(q[0] - p[0]) / long, (q[1] - p[1]) / long], long }; });
  let far = 0; for (const leg of legs) { leg.from = far; far += leg.long; }
  /** The spot `s` meters along the upper edge, and the way out of the wall there. At a corner that is the middle of both sides. */
  const at = (s) => {
    const i = max(0, legs.findLastIndex((l) => s >= l.from - 1e-6)), { p, way, from } = legs[i], out = ([x, y]) => [y, -x], near = (j) => (legs[j] ? out(legs[j].way) : out(way)), blend = 0.3, a = s - from, b = legs[i].long - a;
    const other = a < blend ? near(i - 1) : b < blend ? near(i + 1) : out(way), much = 0.5 * (1 - min(a, b, blend) / blend), own = out(way);
    return { spot: [p[0] + way[0] * a, p[1] + way[1] * a], out: unit([own[0] * (1 - much) + other[0] * much, own[1] * (1 - much) + other[1] * much]) };
  };
  const top = (s) => between(tops, at(s).spot[0]);
  /** From [along the wall, into it, height] to the wall's grid. The face leans back, and a little more near the ground. */
  const F = ([s, y, z]) => { const { spot, out } = at(max(0, min(far, s))), high = top(s), t = max(0, (high - z) / 4.5), d = lean * t * (0.7 + 0.3 * t) - y; return B([spot[0] + out[0] * d, spot[1] + out[1] * d, z]); };
  return { F, at, top, far, corners: legs.slice(1).map((l) => l.from) };
}

/** The face of rough stones: no spot of it is quite flat, and some stones stand out. */
function face(P, look, w, k, foot = LOW) {
  const step = P.light ? 9 : P.phone ? 1.6 : 0.55, cuts = [0, ...w.corners, w.far].flatMap((v, i, l) => { const next = l[i + 1]; if (next === undefined) return [v]; const n = max(1, round((next - v) / step)); return Array.from({ length: n }, (_, j) => v + ((next - v) * j) / n); }), rows = P.light ? 1 : P.phone ? 4 : 11, rough = P.light ? 0 : P.phone ? 0.04 : 0.05;
  const spot = (i, j) => { const s = cuts[i], z = foot + ((w.top(s) - foot) * j) / rows, away = j === rows ? 0 : (hash(i, j, k) - 0.5) * 2 * rough; return { at: w.F([s, away, z]), uv: spotOn(look, s + k * 3, z) }; };
  for (let i = 0; i + 1 < cuts.length; i++) for (let j = 0; j < rows; j++) { const q = [spot(i, j), spot(i + 1, j), spot(i + 1, j + 1), spot(i, j + 1)]; P.quad(look, q.map((e) => e.at), { uv: q.map((e) => e.uv) }); }
  if (P.light || P.phone) return;
  const f = P.wall(w.F, [0, 0], [1, 0]), c = chances(k * 131 + 7);
  for (let i = 0; i < w.far * 6; i++) { const s = 0.4 + c() * (w.far - 1), wide = 0.16 + c() * 0.42, high = 0.05 + c() * 0.1, z = foot + 0.9 + c() ** 0.8 * (w.top(s) - foot - 1.2); f.box(look, s, s + wide, z, z + high, -0.05, 0.05 + c() * 0.07); }
}
/** The coping of rough concrete with pebbles, and behind it the ground, which reaches up to the wall. */
function above(P, w, back) {
  const n = max(1, round(w.far / (P.light ? 9 : P.phone ? 3 : 1.2))), S = (i) => (w.far * i) / n, H = 0.2, deep = 0.5;
  for (let i = 0; i < n; i++) {
    const [a, b] = [S(i), S(i + 1)], [p, q] = [w.top(a), w.top(b)], strip = (look, [y0, z0], [y1, z1]) => P.quad(look, [w.F([a, y0, p + z0]), w.F([b, y0, q + z0]), w.F([b, y1, q + z1]), w.F([a, y1, p + z1])], { uv: [[a, 0], [b, 0], [b, hypot(y1 - y0, z1 - z0)], [a, hypot(y1 - y0, z1 - z0)]].map((v) => spotOn(look, ...v)) });
    strip(L.cope, [-0.07, 0], [-0.07, H]); strip(L.cope, [-0.07, H], [deep, H + 0.03]); if (!P.light) strip(L.cope, [0.05, 0], [-0.07, 0]); strip(L.cope, [deep, H + 0.03], [deep, -0.6]);
  }
  if (P.light) return;
  // Behind the wall the map's own ground still slopes, because it has a height only every 2 m.
  const [x0, x1] = [w.at(0).spot[0], w.at(w.far).spot[0]], m = max(1, round((x1 - x0) / (P.phone ? 4 : 2))), X = (i) => x0 + ((x1 - x0) * i) / m, inner = (x) => { let y = 0; for (let s = 0; s <= w.far; s += 0.25) { const { spot } = w.at(s); if (Math.abs(spot[0] - x) < 0.6) y = max(y, spot[1]); } return y + 0.42; }, depths = [0, 0.35, 0.7, 1];
  const G = (x, t) => { const y0 = min(inner(max(x0 + 0.6, min(x1 - 0.6, x))), back - 1), y = y0 + (back - y0) * t, high = between(PARTS.find((p) => w === p.made).tops, x) - 0.32, end = B.ground([x, back]) + 0.03; return [x, y, max(B.ground([x, y]) + 0.03, high + (end - high) * t * t)]; };
  for (let i = 0; i < m; i++) for (let j = 0; j + 1 < depths.length; j++) { const four = [G(X(i), depths[j]), G(X(i + 1), depths[j]), G(X(i + 1), depths[j + 1]), G(X(i), depths[j + 1])]; P.quad(L.earth, four.map(B), { uv: four.map(([x, y]) => spotOn(L.earth, x, y)) }); }
}
/** Courses of larger stones that carry the wall, each a little wider than the one above it. */
function footing(P, x0, x1, y0, y1, z, steps) {
  if (P.light) return;
  steps.forEach(([d, h], i) => P.block(B, L.stone, x0 - d, x1 - i * 1.1, y0 - d, y1, LOW, z + h));
}

for (const p of PARTS) p.made = part(p);
await putOnMap("burgmauer-stromberg", {
  name: "Burgmauer Stromberg", source: "https://commons.wikimedia.org/wiki/Category:Burg_Stromberg_(Oelde)", spot: B.park([0, 0]), phone: true, open: false,
  draw: (m, light, phone) => {
    const P = pen(m, { light, phone }); PARTS.forEach((p, i) => { face(P, L.stone, p.made, i + 1); above(P, p.made, p.back); });
    footing(P, -36.35, -31.5, -0.5, 2.2, 147.5, [[0.5, 0.28], [0.34, 0.58], [0.17, 0.9]]); if (!P.light) P.block(B, L.stone, -46, -36.3, 1.68, 2.5, LOW, 148.45);
  },
  notes: "Drawn by code after photos by GeorgDerReisende (CC BY-SA 4.0) on Wikimedia Commons and a public 3D mesh of 2019 that were only looked at and measured. No picture of the real wall is used. Estimated: the wall behind the plants in the east, the low wall in the west, and what the back looks like. The small stations of a Way of the Cross that stand in front of it are works of art of our time and are left out.",
}, PICTURES);
