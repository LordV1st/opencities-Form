// The asphalt of Oelde's pump track, with the lines along its lanes, the grass between them and the pavers on its steep sides. Called by oelde-park.mjs.
// Outlines and lines come from the state's aerial photo of March 2026 (Geobasis NRW). Their heights come from a photo of 27 December 2026, whose viewpoint was worked out from the same lines, and from the state's surface model of March 2026, which is too soft for the waves alone. All of it is in oelde-pump.json.
// The people and the graffiti in the photo are left out on purpose, and the photo itself is not in the repository.
import { COARSE, edgeOf, heights, inside, PUMP } from "./oelde-park-data.mjs";
import { chances, cloud, ground, PAINT, painted, STONE } from "./oelde-park-kit.mjs";
import { noise } from "./sculpt.mjs";

const { PI, abs, ceil, cos, floor, hypot, max, min, round, sin } = Math;
// Colors in typical daylight.
const TAR = [102, 102, 102], PAINTS = { w: "#d9cba4", b: "#3b8ac6", r: "#93483d" };
/** The paving between the asphalt, the shelter and the two paths. No grass grows there. */
export const APRON = [[126.2, 34.8], [127.1, 34.95], [128.2, 35.5], [131, 37.45], [133.5, 39.3], [135.5, 40.8], [138.1, 42.7], [137.3, 44.3], [134.95, 44.25], [128.2, 41.1], [126.6, 44.3], [125.6, 42.6], [123.6, 44.2], [121.2, 41.9]];
/** Where the map's own ground is seen beside it. */
export const NO_GRASS = [[126.25, 34.8], [121, 41.8], [123, 46], [141.5, 47], [140.6, 44], [138.95, 42.75], [138.1, 42.6], [135.5, 40.7], [133.5, 39.2], [131, 37.35], [128.2, 35.4], [127.1, 34.85]];

const hex = (c) => `#${c.map((v) => max(0, min(255, round(v / 3) * 3)).toString(16).padStart(2, "0")).join("")}`;
/** Asphalt: fine stones in tar. Nearly white, so that the color of each spot shows. */
export const ASPHALT = painted(512, 512, (u, v) => { const stones = cloud(u, v, 128, 41, 2) - 0.5, soft = cloud(u, v, 6, 47, 4) - 0.5, c = 226 + stones * 74 + soft * 26; return [c, c, c]; });
/** Short grass, also nearly white. */
export const TURF = painted(512, 512, (u, v) => { const blades = cloud(u, v, 110, 51, 2) - 0.5, tufts = cloud(u, v, 22, 57, 4) - 0.5, dry = max(0, cloud(u, v, 11, 63, 4) - 0.56), c = 206 + blades * 150 + tufts * 84; return [c + dry * 130, c + dry * 70, c - dry * 50]; });
/** Pavers with six-sided holes that grass grows through. */
export const COMB = painted(512, 512, (u, v) => {
  let near = 9, next = 9;
  const y = v * 10, r = floor(y);
  for (let j = r - 1; j <= r + 1; j++) for (let i = -1; i <= 1; i++) { const x = u * 8 - (j & 1) / 2, d = hypot(x - (floor(x) + i + 0.5), (y - j - 0.5) * 0.866); if (d < near) [near, next] = [d, near]; else if (d < next) next = d; }
  const n = cloud(u, v, 60, 91, 3) - 0.5, wall = max(0, min(1, (0.27 - (next - near)) / 0.05));
  return [[78, 92, 52], [205, 203, 194]].reduce((a, b) => a.map((w, k) => w * (1 - wall) + b[k] * wall)).map((w) => w + n * 60);
});
/** Loose gray gravel with a little grass between. */
export const GRAVEL = painted(256, 256, (u, v) => { const n = cloud(u, v, 26, 71, 2), fine = cloud(u, v, 60, 77, 2) - 0.5, grass = cloud(u, v, 7, 83, 3) > 0.47, c = 78 + n * 110 + fine * 70; return grass ? [100 + fine * 60, 112 + fine * 70, 70 + fine * 40] : [c, c * 0.99, c * 0.95]; });

/** How the measured surface leans, and how much it bulges up (above 0) or hollows out. */
const slope = (x, y) => hypot(heights(x + 0.3, y) - heights(x - 0.3, y), heights(x, y + 0.3) - heights(x, y - 0.3)) / 0.6;
const bulge = (x, y) => heights(x, y) - (heights(x + 0.7, y) + heights(x - 0.7, y) + heights(x, y + 0.7) + heights(x, y - 0.7)) / 4;
/** Asphalt is darker in the banks and in the hollows, where dirt collects, and paler where wheels rub over the waves. */
const tar = (x, y) => {
  const worn = max(0, noise(x * 0.9 + 4, y * 0.9, 2.2) - 0.28) * (0.35 + max(0, min(1, bulge(x, y) * 9))), k = 1 + noise(x * 0.23, y * 0.23, 7.1) * 0.09 + noise(x * 0.8, y * 0.8, 1.7) * 0.05 + min(0.12, max(-0.1, bulge(x, y) * 1.1)) - min(0.17, max(0, slope(x, y) - 0.25) * 0.4) + worn * 0.5;
  return hex(TAR.map((v) => v * k));
};
const G = PUMP.grass, greens = G.colors.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
/** The color of the grass on the aerial photo. The map draws its own ground warmer than a model, and the picture of the grass is not quite white, so it is raised to match the ground around it. */
const WARM = [1.4, 1.38, 1.1];
const lawn = (x, y) => {
  const c = max(0, min(G.across - 1.001, (x - G.x) / G.step)), r = max(0, min(G.at.length - 1.001, (y - G.y) / G.step)), i = floor(c), j = floor(r), u = c - i, v = r - j, at = (a, b) => greens[G.at[j + b].charCodeAt(i + a) - 97], k = 1 + noise(x * 0.5, y * 0.5, 3.3) * 0.07;
  return hex([0, 1, 2].map((n) => ((at(0, 0)[n] * (1 - u) + at(1, 0)[n] * u) * (1 - v) + (at(0, 1)[n] * (1 - u) + at(1, 1)[n] * u) * v) * k * WARM[n]));
};

/** Cuts a line into dashes, each as an outline that follows its bends in steps of `bend` meters. */
function* dashes(at, wide, long, gap, bend) {
  const far = [0];
  at.slice(1).forEach((p, i) => far.push(far[i] + hypot(p[0] - at[i][0], p[1] - at[i][1])));
  const all = far.at(-1), many = max(1, round(all / long)), spot = (s) => { let i = 1; while (i < at.length - 1 && far[i] < s) i++; const t = (s - far[i - 1]) / (far[i] - far[i - 1] || 1), [a, b] = [at[i - 1], at[i]]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  const side = (s) => { const [a, b] = [spot(max(0, s - 0.12)), spot(min(all, s + 0.12))], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  for (let k = 0; k < many; k++) {
    const [s0, s1] = [(k * all) / many + gap / 2, ((k + 1) * all) / many - gap / 2], n = max(1, ceil((s1 - s0) / bend)), left = [], right = [];
    for (let i = 0; i <= n; i++) { const s = s0 + ((s1 - s0) * i) / n, p = spot(s), q = side(s), w = (typeof wide === "function" ? wide(s / all) : wide) / 2; left.push([p[0] + q[0] * w, p[1] + q[1] * w]); right.push([p[0] - q[0] * w, p[1] - q[1] * w]); }
    yield [...left, ...right.reverse()];
  }
}

/** The height of the grass around the outside, which sinks from the edge of the asphalt into the map's own ground. `up` is the measured height. */
export const turfAt = (up, x, y) => { const t = min(1, edgeOf(PUMP.asphalt, [x, y]) / 1.4); return up(x, y) * (1 - t) + (ground(x, y) + 0.055) * t; };

/** Draws the track. `phone` draws it with a quarter of the triangles. Taking corners away afterwards would tear the lines, because they lie only a centimeter above the asphalt. */
export function track(m, { pic, P, level, phone }) {
  const g = PUMP.ground, up = phone ? COARSE.heights : heights, fine = phone ? COARSE.step : g.step, close = { up, fine, from: [g.x, g.y], smooth: 0.2 }, grown = { ...close, fine: g.step * 2 };
  // Grass in the islands, and around the outside, as `turfAt` says.
  const turf = { ...grown, size: 2.4, turn: 17, tint: lawn }, green = pic(P.turf, "#7a8e62");
  for (const r of PUMP.islands) m.lay(green, r, -0.012, turf);
  const outer = PUMP.asphalt, sink = (x, y) => turfAt(up, x, y);
  for (const piece of strip(outer, PUMP.around)) if (!inside(NO_GRASS, middle(piece))) m.lay(green, piece, -0.012, { ...turf, up: sink, smooth: 0.4 });
  // The asphalt itself, a little thicker than the grass beside it.
  m.lay(pic(P.asphalt, "#66686b"), outer, 0.02, { ...close, holes: PUMP.islands, size: 1.7, turn: 31, tint: tar });
  for (const r of [outer, ...PUMP.islands]) m.skirt(phone ? [STONE, "#4c4d4f"] : pic(P.asphalt, "#4c4d4f", "#55565a", STONE), r, (x, y) => up(x, y) + (phone ? 0.05 : 0.022), 0.12, phone ? {} : { every: 0.13, size: 1.7 });
  // Lines along the lanes. Close up they are rows of short dashes, and around the banks one wide band that tapers off. Close up they show the stones below, as worn paint does, and a picture also keeps every corner, so no line sinks into the asphalt.
  const bend = phone ? 0.45 : 0.24;
  for (const { color, wide, solid, at } of PUMP.lines) for (const ring of solid ? dashes(at, (t) => wide * min(1, 0.45 + 3 * min(t, 1 - t)), 1.2, 0, bend) : dashes(at, wide, color === "r" ? 1.2 : 0.47, color === "r" ? 0 : 0.03, bend)) m.lay(phone ? [PAINT, PAINTS[color]] : pic(P.asphalt, PAINTS[color], PAINTS[color], PAINT), ring, solid ? 0.036 : 0.032, phone ? close : { ...close, size: 0.9 });
  // Pavers with holes for grass, on the steep sides beside the jumps, and gravel that shows where the grass is worn.
  for (const r of PUMP.pavers) m.lay(pic(P.comb, "#a9ab9a", "#ffffff", STONE), r, 0.012, { ...grown, up: (x, y) => max(up(x, y), ground(x, y)), size: 1.1, turn: 40 });
  const c = chances(4711);
  for (const [x, y, r] of PUMP.gravel) m.lay(pic(P.gravel, "#85877b", "#ffffff", STONE), Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * 2 * PI, l = r * (0.6 + c() * 0.55); return [x + cos(a) * l, y + sin(a) * l]; }).filter((p) => !inside(outer, p) || PUMP.islands.some((i) => inside(i, p))), 0.006, { ...grown, size: 0.9 });
  m.lay(pic(P.light, "#c3bdb2", "#ffffff", STONE), APRON, 0.022, { ...level, size: 1.6, turn: 25 });
  // Dry rushes in the hollow of the eastern island.
  for (let i = 0; i < 46; i++) {
    const a = c() * 2 * PI, l = c() ** 0.6, along = cos(a) * l * 2.3, across = sin(a) * l * 0.9, x = 150.2 + along * 0.87 - across * 0.5, y = 14.4 + along * 0.5 + across * 0.87, turn = c() * PI, w = 0.35 + c() * 0.25, h = up(x, y) - 0.05, tall = 0.45 + c() * 0.4;
    for (const t of [turn, turn + PI / 2]) m.sheet(pic(P.grass, "#8b7a55", "#b9a27c"), [x - cos(t) * w, y - sin(t) * w], [x + cos(t) * w, y + sin(t) * w], h, h + tall, [[0, 1], [1, 1], [1, 0], [0, 0]]);
  }
}

const middle = (ring) => [0, 1].map((j) => ring.reduce((t, p) => t + p[j], 0) / ring.length);
/** The space between two outlines, in pieces. Each corner of the inner one goes with the nearest spot on the outer one, and the pieces are narrow, so that they can be left out one by one. */
function strip(inner, outer) {
  const near = (p) => { let best = Infinity, q; outer.forEach((a, i) => { const b = outer[(i + 1) % outer.length], t = max(0, min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1))), s = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d = hypot(p[0] - s[0], p[1] - s[1]); if (d < best) [best, q] = [d, s]; }); return q; };
  const fine = inner.flatMap((a, i) => { const b = inner[(i + 1) % inner.length], n = ceil(hypot(b[0] - a[0], b[1] - a[1]) / 0.8); return Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); }), out = fine.map(near);
  return fine.map((p, i) => { const j = (i + 1) % fine.length; return [p, fine[j], out[j], out[i]].filter((q, k, all) => hypot(q[0] - all[(k + 1) % all.length][0], q[1] - all[(k + 1) % all.length][1]) > 1e-4); }).filter((ring) => ring.length > 2 && abs(ring.reduce((t, p, i) => { const q = ring[(i + 1) % ring.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0)) > 1e-3);
}
