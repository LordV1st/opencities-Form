// What stands and grows around the house of the Stadtwerke Ostmünsterland in Oelde: the paved yard with its posts for charging, red dogwood, lamps and flags, the sliding gate, the shelter beside the path, the terrace, and the public parking lot with the company's sign at the road.
// Everything is on the grid of oelde-stadtwerke-kit.mjs and stands on the map's own ground. Spots come from the state's aerial photo of March 2026 and from photos of December 2026 whose cameras were worked out.
import { chances, grid, pavers, pen, relief, rgb, smooth, tone } from "./oelde-rathaus-kit.mjs";
import { cloud, fromSvg } from "./oelde-park-kit.mjs";
import { inside } from "./oelde-park-data.mjs";
import { gravel, long, painting } from "./oelde-marienhospital-kit.mjs";
import { around, edging, gully, pave, pieces } from "./oelde-rathaus-things.mjs";
import { disc } from "./oelde-schulhof-kit.mjs";
import { L as BASE, banner, board, clear, letters, S } from "./oelde-stadtwerke-kit.mjs";

const { abs, cos, floor, hypot, max, min, PI, round, sin } = Math;

// ---- Surfaces ----

/** Stones with a wavy edge for a parking lot, with moss and grass in their joints. */
const lawnStones = () => { const fine = grid(256, (u, v) => cloud(u, v, 60, 5, 2)), wide = grid(128, (u, v) => cloud(u, v, 5, 9, 3)); return relief(512, 512, (u, v) => {
  const x = u * 12, y = v * 10 + abs((x % 1) - 0.5) * 0.55, row = floor(y), fy = y - row, own = (Math.sin((floor(x) % 12) * 17.3 + (row % 10) * 41.9) * 0.5 + 0.5) * 0.14, g = fine(u, v) - 0.5, face = smooth(0.13, 0.22, min(fy, 1 - fy) + g * 0.09), side = smooth(0.02, 0.05, min(x % 1, 1 - (x % 1))) * 0.3 + 0.7, moss = 0.75 + wide(u, v) * 0.5;
  return [...rgb("#7f8f45").map((c, i) => { const low = c * moss + g * 50, top = [186, 180, 168][i] * (0.9 + own) * side + g * 26; return low + (top - low) * face; }), 0.25 + face * 0.6 + g * 0.2];
}); };
/** Upright twigs of red dogwood in winter, which grow from the lower edge of the picture. They are olive at the foot and red at the tips. With `spread` they come from one spot. */
const brushwood = ({ count, spread, k, tones = ["#985746", "#80463a", "#965f4a", "#6e3c31", "#8a6148", "#8c4c41"] }) => {
  const c = chances(k), old = ["#6b6148", "#5a513d", "#776a50"], num = (list) => list.map((v) => v.toFixed(1)).join(" ");
  const twigs = Array.from({ length: count }, () => {
    const x = spread ? 128 + (c() - 0.5) * 34 : c() * 256, tall = 256 * (0.62 + 0.36 * c()) * (spread ? 0.86 + 0.14 * c() : 1), lean = (c() - 0.5) * (spread ? 2 * spread : 46), bend = (c() - 0.5) * 12, wide = 1.8 + c() * 1.7;
    const small = [0.45, 0.62, 0.78].map((t) => { const way = (c() < 0.5 ? -1 : 1) * (8 + c() * 14); return `M${num([x + lean * t, 256 - tall * t])}q${num([way * 0.6, -tall * 0.09, way, -tall * 0.2])}`; }).join("");
    return { color: tones[floor(c() * tones.length)], low: old[floor(c() * old.length)], paths: [[`M${num([x, 257])}Q${num([x + lean * 0.42 + bend, 256 - tall * 0.5, x + lean, 256 - tall])}`, wide], [small, wide * 0.62]] };
  });
  const drawn = (key) => twigs.flatMap((t) => t.paths.map(([d, w]) => `<path d="${d}" stroke="${t[key]}" stroke-width="${w.toFixed(1)}"/>`)).join("");
  return clear(256, 256, "#74402f", `<defs><linearGradient id="g" x1="0" y1="1" x2="0" y2="0"><stop offset=".3" stop-color="#fff"/><stop offset=".6" stop-color="#000"/></linearGradient><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="256" height="256"><rect width="256" height="256" fill="url(#g)"/></mask></defs><g fill="none" stroke-linecap="round">${drawn("color")}<g mask="url(#m)">${drawn("low")}</g></g>`);
};
/** The tips of the twigs from above, so close together that hardly anything shows between them. */
const tips = () => { const fine = grid(256, (u, v) => cloud(u, v, 90, 5, 2)), wide = grid(128, (u, v) => cloud(u, v, 7, 9, 3)); return relief(256, 256, (u, v) => { const t = smooth(0.25, 0.8, fine(u, v)); return [...rgb("#8d5344").map((c) => c * (0.38 + t * 0.62) * (0.82 + wide(u, v) * 0.36)), 0.2 + t * 0.7]; }); };
/** Clear plastic around a lamp: only its shine shows. */
const tube = () => clear(64, 128, "#dfe6e8", '<path d="M5 0V128M59 0V128" stroke="#cdd6d9" stroke-width="7"/><path d="M20 0V128" stroke="#eef3f4" stroke-width="3"/><path d="M46 0V128" stroke="#dfe7ea" stroke-width="2"/>');
/** Dark stones in a cage of wire. */
const cage = () => pieces({ colors: ["#54585c", "#62666a", "#474b4f", "#6e7276", "#3d4145"], dark: "#15171a", n: 7, gap: 0.3, k: 45 });
/** White marks on a dark plate: the company's letters, for the pillar beside the steps. */
const plate = () => fromSvg(64, 256, `<rect width="64" height="256" fill="#33393f"/><g transform="translate(47 18) rotate(90) scale(.52)">${letters("#f1f3f2")}</g><rect x="14" y="142" width="36" height="22" fill="#eef0ef"/><rect x="14" y="176" width="36" height="14" fill="#eef0ef"/>`);

export const OUTSIDE = [
  painting(),
  pavers({ colors: ["#d6c4a6", "#cfbb9b", "#dccbb0", "#c9b597", "#d3c0a4", "#d9c5a3"], joint: "#8f8268", across: 8, rows: 16, k: 17, gap: 0.05 }),
  pavers({ colors: ["#a9a7a2", "#b1afa9", "#a19f9b", "#b6b3ad", "#aba89f"], joint: "#77756a", across: 8, rows: 16, k: 27, gap: 0.05 }),
  lawnStones(),
  pavers({ colors: ["#dcdad4", "#e2e0da", "#d6d4ce"], joint: "#a5a29b", across: 2, rows: 4, k: 37, gap: 0.012 }),
  tips(), brushwood({ count: 96, k: 5 }), brushwood({ count: 70, spread: 118, k: 9, tones: ["#8a5a44", "#9c5a42", "#7a4c3a", "#a86a4c", "#6d4a3a"] }),
  pieces({ colors: ["#54402f", "#65503b", "#46352a", "#716050", "#3b2d24"], dark: "#1f1712", n: 9, long: 3, gap: 0.22, k: 15 }),
  board(), banner(), tube(), cage(), plate(), gravel(),
];
const textured = (picture, size, flat, under = 7) => ({ kind: 12, color: "#ffffff", picture, size, flat, under }), shown = (picture, flat, under = 4) => ({ kind: 11, color: "#ffffff", picture, flat, under }), paint = (color) => ({ kind: 4, color }), strip = (color, under = 4) => long(color, under, 0);
const L = {
  beige: textured(1, [2, 2.667], "#c9b99b", 1), gray: textured(2, [2, 2.667], "#a5a29c", 1), lawn: textured(3, [2, 2], "#a3a189", 1), slabs: textured(4, [2, 2], "#d6d3cd", 1), curb: { ...strip("#c2bdb2", 1), flat: "#bdb8ad" }, line: strip("#d8d6d0", 7),
  tips: textured(5, [1.1, 1.1], "#7a4534"), core: strip("#573b2e"), twigs: shown(6, "#74402f", 7), bush: shown(7, "#7d5544", 7), bark: textured(8, [1.2, 1.2], "#4f3e31"), chips: { ...textured(14, [1.4, 1.4], "#55575b"), color: "#6d7075" },
  board: shown(9, "#75777a"), banner: shown(10, "#ececf0", 7), tube: shown(11, "#dfe6e8", 8), cage: textured(12, [1, 1], "#46494d", 1), plate: shown(13, "#3d4247"),
  roof: strip("#8d989f", 5), gray2: paint("#75777a"), dark: BASE.frame, panel: strip("#3f454c"), lampPost: paint("#6d7277"), black: paint("#17191c"), white: paint("#e9ebea"), steel: BASE.steel, zinc: BASE.zinc, glow: { kind: 9, color: "#f4efe0" }, night: { kind: 7, color: "#1b1d1f" }, iron: { kind: 4, color: "#55585a" }, concrete: strip("#c6c2b9", 1),
};

/** A direction in the grid `F` as one that `normals` takes. */
const toward = (F, v) => { const a = F([0, 0, 0]), b = F(v); return b.map((x, i) => x - a[i]); };

// ---- Dogwood ----

/** Dogwood over an outline of the ground: a dark core with tips on it, and cards of twigs that stand in it and along its `edges`. `every` is how many square meters share one card. */
function dogwood(P, ring, tall, { k = 1, every = 0.34, edges = ring.map((_, i) => i) } = {}) {
  const [xs, ys] = [0, 1].map((j) => ring.map((p) => p[j])), box = [min(...xs), max(...xs), min(...ys), max(...ys)], next = (i) => ring[(i + 1) % ring.length], turn = ring.reduce((s, [x, y], i) => s + x * next(i)[1] - next(i)[0] * y, 0) / 2, ground = ring.map((p) => S.ground(p)), high = ground.reduce((s, z) => s + z) / ring.length, c = chances(k * 173 + 11);
  // Each edge with its length, the way along it and the way out of the hedge.
  const side = (i) => { const a = ring[i], b = next(i), l = hypot(b[0] - a[0], b[1] - a[1]), way = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], s = Math.sign(turn); return { a, l, way, out: [way[1] * s, -way[0] * s] }; };
  P.prism(S, L.core, ring.map((p, i) => [i, (i || ring.length) - 1].filter((e) => edges.includes(e)).reduce((q, e) => q.map((v, j) => v - side(e).out[j] * 0.1), p)), min(...ground) - 0.05, high + tall * 0.7, { cap: L.tips });
  const wide = P.phone ? 1.6 : 1.05;
  // A card stands at `p` along `dx`, `dy`, and its upper edge leans by `out`. Light falls on it from above and from the side it faces. With light from straight above, its back would be lit from below, and glow after dark.
  const card = (p, [dx, dy], out = [0, 0]) => {
    const z = S.ground(p) - 0.02, far = hypot(...out), way = toward(S, far ? [out[0] / far, out[1] / far, 0.9] : [-dy, dx, 0.25]), up = tall * (0.94 + c() * 0.22), a = c() < 0.5 ? 0.002 : 0.998, at = (t, h) => S([p[0] + dx * t + (h ? out[0] : 0), p[1] + dy * t + (h ? out[1] : 0), z + h]);
    P.quad(L.twigs, [at(-0.5, 0), at(0.5, 0), at(0.5, up), at(-0.5, up)], { uv: [[a, 0.998], [1 - a, 0.998], [1 - a, 0.002], [a, 0.002]], normals: [way, way, way, way], tint: tone("#ffffff", 0.76 + c() * 0.24) });
  };
  for (let i = 0, n = round(abs(turn) / (P.phone ? every * 5 : every)), left = n * 8; i < n && left > 0; left--) { const p = [box[0] + c() * (box[1] - box[0]), box[2] + c() * (box[3] - box[2])], a = c() * PI; if (inside(ring, p)) { i++; card(p, [cos(a) * wide, sin(a) * wide]); } }
  for (const i of edges) {
    const { a, l, way, out } = side(i), n = max(1, round(l / (P.phone ? 1.3 : 0.5))), w = min(wide, l);
    for (let j = 0; j < n; j++) { const t = w / 2 + (l - w) * (n > 1 ? j / (n - 1) : 0.5), back = 0.02 + c() * 0.09; card(a.map((v, q) => v + way[q] * t - out[q] * back), way.map((v) => v * w), out.map((v) => v * 0.05)); }
  }
}
/** A row of dogwood `wide` meters deep to the left of a line, in pieces that follow the ground. */
const row = (P, [a, b], wide, tall, { k = 1, piece = 4, ...o } = {}) => { const l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / piece)), side = [(-(b[1] - a[1]) / l) * wide, ((b[0] - a[0]) / l) * wide], at = (t) => a.map((v, j) => v + (b[j] - v) * t); for (let i = 0; i < n; i++) { const [p, q] = [at(i / n), at((i + 1) / n)]; dogwood(P, [p, q, [q[0] + side[0], q[1] + side[1]], [p[0] + side[0], p[1] + side[1]]], tall, { k: k * 31 + i, edges: [0, ...(i === n - 1 ? [1] : []), 2, ...(i ? [] : [3])], ...o }); } };
/** A shrub that nobody clips, whose thin twigs spread from its foot. */
function loose(P, spot, r, tall, k = 1) {
  const z = S.ground(spot) - 0.03, c = chances(k * 59 + 3), n = P.phone ? 2 : 4;
  for (let i = 0; i < n; i++) { const a = ((i + c() * 0.5) / n) * PI, [dx, dy] = [cos(a) * r, sin(a) * r]; P.quad(L.bush, [[spot[0] - dx, spot[1] - dy, z], [spot[0] + dx, spot[1] + dy, z], [spot[0] + dx, spot[1] + dy, z + tall], [spot[0] - dx, spot[1] - dy, z + tall]].map((q) => S(q)), { uv: [[0.002, 0.998], [0.998, 0.998], [0.998, 0.002], [0.002, 0.002]], normals: Array(4).fill([-dy, dx, 0.25]), tint: tone("#ffffff", 0.8 + c() * 0.2) }); }
}

// ---- Things ----

/** Where the lamps of the yard stand. `extras/stadtwerke-oelde.json` has the same spots, so that they shine on the map at night. */
const LAMPS = [[14.1, -44.9], [16.6, -22.7], [16.6, -9.9], [4.3, -22.2], [4.5, -10], [-1.9, -38], [19.5, -36.7]];
/** A lamp of the yard: a gray column, and a clear tube with the light in it under a cap. */
function lamp(P, spot) {
  const z = S.ground(spot), sides = P.phone ? 7 : 16, T = (look, list, o) => P.turned(S, look, spot, list.map(([r, h]) => [r, z + h]), { sides, ...o });
  T(L.lampPost, [[0.105, -0.1], [0.105, 3.42], [0.098, 3.42], [0.098, 3.46], [0.105, 3.46], [0.105, 4.16], [0, 4.16]]); T(L.glow, [[0.028, 4.16], [0.028, 4.78]], { sides: P.phone ? 5 : 10 }); T(L.dark, [[0, 4.77], [0.108, 4.77], [0.108, 5.0], [0, 5.0]]);
  // The clear tube is drawn as four upright cards.
  for (let i = 0; i < (P.phone ? 1 : 2); i++) { const a = (i * PI) / 2 + 0.4, [dx, dy] = [cos(a) * 0.095, sin(a) * 0.095]; P.quad(L.tube, [[-1, 4.16], [1, 4.16], [1, 4.78], [-1, 4.78]].map(([s, h]) => S([spot[0] + dx * s, spot[1] + dy * s, z + h])), { uv: [[0.002, 0.998], [0.998, 0.998], [0.998, 0.002], [0.002, 0.002]] }); }
}
/** A flagpole with its banner, which hangs toward `turn` degrees on the grid. Its right side is seen from the house. */
function flag(P, spot, turn, k) {
  const z = S.ground(spot), G = around(S, spot, turn), sides = P.phone ? 6 : 12, n = P.light ? 1 : P.phone ? 3 : 8, m = P.light ? 1 : P.phone ? 3 : 9, [low, high] = [z + 4.25, z + 7.62], wide = 1.19;
  P.rod(S, L.steel, [[...spot, z - 0.1], [...spot, z + 4], [...spot, z + 7.95]], P.light ? 0.05 : [0.058, 0.05, 0.036], { sides: P.light ? 3 : sides });
  if (!P.light) { P.turned(S, L.night, spot, [[0, z + 7.94], [0.075, z + 7.95], [0.075, z + 8.02], [0.03, z + 8.06], [0, z + 8.06]], { sides }); P.rod(G, L.steel, [[0, 0, high + 0.02], [wide + 0.06, 0, high + 0.05]], 0.014, { sides: 5 }); for (const h of [6.5, 5.4, 4.35]) P.rod(G, L.night, [[0.02, 0, z + h], [0.13, 0, z + h]], 0.008, { sides: 4 }); }
  // The cloth moves a little, more toward its free edge.
  const at = (i, j) => { const [s, t] = [i / n, j / m]; return [0.1 + wide * s * (1 - 0.03 * sin(t * 5 + k)), (P.light ? 0 : 1) * 0.11 * s * sin(s * 4.2 + t * 5.5 + k * 1.7), high - (high - low) * t - 0.05 * s * t]; }, u = (v) => 0.002 + 0.996 * v;
  // Which way the cloth faces at a corner, so that light runs softly over its folds.
  const face = (i, j) => { const [a, b, c, d] = [at(i - 0.1, j), at(i + 0.1, j), at(i, j - 0.1), at(i, j + 0.1)]; return toward(G, [(b[1] - a[1]) / (b[0] - a[0]), -1, (d[1] - c[1]) / (d[2] - c[2])]); };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = [[i, j + 1], [i + 1, j + 1], [i + 1, j], [i, j]]; P.quad(L.banner, q.map((c) => G(at(...c))), { normals: q.map((c) => face(...c)), uv: q.map(([a, b]) => [u(a / n), u(b / m)]) }); }
}
/** A steel post for charging a car, with a black cable that hangs from it in coils. `turn` says on which side the cable hangs. */
function charger(P, spot, turn, end, r = 0.068) {
  const tall = 1.02, z = S.ground(spot), G = around(S, spot, turn), sides = P.phone ? 8 : 18; P.turned(S, L.steel, spot, [[r, z - 0.1], [r, z + tall - 0.012], [r - 0.012, z + tall], [0, z + tall]], { sides });
  if (!P.phone) P.turned(S, L.night, spot, [[r + 0.001, z + tall - 0.035], [r + 0.001, z + tall - 0.028]], { sides });
  const x = r + 0.05, foot = 0.16; P.rod(G, L.black, [[r - 0.01, 0, z + tall - 0.2], [x + 0.02, 0, z + tall - 0.19], [x + 0.05, 0, z + tall - 0.26]], 0.02, { sides: P.phone ? 4 : 8 });
  if (P.phone) return P.rod(G, L.black, [[x + 0.05, 0, z + tall - 0.24], [x, 0, z + tall - 0.4], [x, 0, z + foot + 0.08], [x + 0.08, 0, z + 0.06], [...end, z + 0.04]], 0.026, { sides: 4 });
  const turns = 10, per = 6, line = [[x + 0.05, 0, z + tall - 0.24], [x + 0.03, 0.0, z + tall - 0.36]];
  for (let i = 0; i <= turns * per; i++) { const t = i / (turns * per), a = (i / per) * 2 * PI; line.push([x + 0.028 * cos(a), 0.028 * sin(a), z + tall - 0.38 - t * (tall - 0.38 - foot)]); }
  P.rod(G, L.black, line, 0.0085, { sides: 4 }); P.rod(G, L.black, [[x + 0.02, 0, z + foot], [x + 0.06, 0.01, z + 0.07], [x + 0.18, end[1] * 0.5, z + 0.05], [...end, z + 0.045]], 0.022, { sides: 7 });
}
/** A low lamp beside the way in: a dark column with a bright ring under its cap. */
const pathLamp = (P, spot) => { const z = S.ground(spot), o = { sides: P.phone ? 7 : 14 }; P.turned(S, L.dark, spot, [[0.09, z - 0.1], [0.09, z + 0.74]], o); P.turned(S, L.glow, spot, [[0.04, z + 0.74], [0.075, z + 0.9]], o); P.turned(S, L.steel, spot, [[0.085, z + 0.74], [0.04, z + 0.745]], o); P.turned(S, L.dark, spot, [[0.075, z + 0.9], [0.092, z + 0.9], [0.092, z + 0.98], [0, z + 0.985]], o); if (!P.phone) for (let i = 0; i < 4; i++) { const a = (i * PI) / 2; P.rod(S, L.dark, [[spot[0] + 0.082 * cos(a), spot[1] + 0.082 * sin(a), z + 0.72], [spot[0] + 0.082 * cos(a), spot[1] + 0.082 * sin(a), z + 0.92]], 0.007, { sides: 4 }); } };
/** A white cabinet for cables. */
const cabinet = (P, [x, y], w, d, tall) => { const z = S.ground([x, y]); P.block(S, L.white, x - w / 2, x + w / 2, y - d / 2, y + d / 2, z - 0.1, z + tall); if (!P.phone) { P.block(S, L.white, x - w / 2 - 0.025, x + w / 2 + 0.025, y - d / 2 - 0.025, y + d / 2 + 0.025, z + tall - 0.07, z + tall + 0.02, { under: L.white }); P.block(S, L.iron, x - w / 2 - 0.01, x + w / 2 + 0.01, y - d / 2 - 0.01, y + d / 2 + 0.01, z - 0.1, z + 0.1); } };

/** Upright bars between two rails along a line, such as a gate. */
function bars(P, a, b, z, tall, { every = 0.12, top = L.dark } = {}) {
  const f = P.wall(S, a, b), n = round(f.long / (P.phone ? every * 2 : every)); f.box(L.dark, 0, f.long, z, z + 0.08, -0.04, 0.02); f.box(top, 0, f.long, z + tall - 0.07, z + tall, -0.04, 0.02);
  for (let i = 1; i < n; i++) f.box(L.dark, (i * f.long) / n - 0.012, (i * f.long) / n + 0.012, z + 0.08, z + tall - 0.07, -0.022, 0.002, { skip: P.phone ? "lrtb" : "tb" }); for (const u of [0, f.long - 0.06]) f.box(L.dark, u, u + 0.06, z, z + tall, -0.04, 0.02); return f;
}
/** The gate of the yard. Its leaf slides along the fence and stands open, as it does while the house is open. */
function gate(P) {
  const z = S.ground([25.3, -40]); bars(P, [25.02, -43.2], [25.02, -36.1], z + 0.08, 1.75, { every: 0.125, top: L.white });
  for (const [x, y] of [[25.15, -43.35], [24.88, -43.35], [25.2, -50.1]]) { const g = S.ground([x, y]); P.block(S, L.dark, x - 0.07, x + 0.07, y - 0.07, y + 0.07, g - 0.1, g + 2.0); }
  P.wall(S, [25.02, -43.2], [25.02, -36.1]).box(L.white, 0.35, 0.85, z + 1.45, z + 1.72, 0.03, 0.045); P.plate(S, L.zinc, [[24.96, -50], [25.06, -50], [25.06, -36], [24.96, -36]], (x, y) => S.ground([x, y]) + 0.062);
  const g = S.ground([25.7, -43.8]); P.block(S, L.dark, 25.62, 25.78, -43.9, -43.72, g - 0.1, g + 1.12); P.wall(S, [25.62, -43.9], [25.78, -43.9]).box(L.steel, 0.03, 0.13, g + 0.78, g + 1.02, 0, 0.012);
}
/** The shelter beside the path: a roof of sheet metal on steel posts, dark panels, a gate of bars, and a pillar of stones in a cage. */
function shelter(P) {
  const [x0, x1, y0, y1] = [17.8, 21.5, -0.05, 4.96], up = (x) => 2.73 - ((x - x0) / (x1 - x0)) * 0.33, z = S.ground([19.6, 2]);
  const ring = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; P.plate(S, L.roof, ring, up, { seam: 0.33, along: [1, 0] }); P.plate(S, L.panel, ring, (x) => up(x) - 0.1, { down: true });
  for (const [a, b] of [[ring[0], ring[1]], [ring[1], ring[2]], [ring[2], ring[3]], [ring[3], ring[0]]]) { const f = P.wall(S, a, b), h = (u) => up(a[0] + ((b[0] - a[0]) * u) / f.long); f.sheet(L.panel, [[0, h(0) - 0.12], [f.long, h(f.long) - 0.12], [f.long, h(f.long) + 0.03], [0, h(0) + 0.03]], 0.02); }
  const side = P.wall(S, [x1 - 0.15, 0], [x1 - 0.15, 4.3]); side.box(L.panel, 0, 4.3, z + 0.08, z + 2.0, -0.05, 0, { skip: P.light ? "lrb" : "" });
  P.block(S, P.light ? L.panel : L.cage, 21.05, 21.6, 5.0, 5.85, z - 0.2, z + 2.3); if (P.light) return;
  for (const u of [1.43, 2.86]) side.box(L.dark, u - 0.03, u + 0.03, z, z + 2.03, 0, 0.012); side.box(L.dark, 0, 4.3, z + 1.02, z + 1.05, 0, 0.012);
  P.rod(S, L.zinc, [[x1 + 0.06, y0, 2.33], [x1 + 0.06, y1, 2.33]], 0.06, { sides: P.phone ? 5 : 8 }); P.rod(S, L.zinc, [[x1 - 0.02, y1 - 0.2, 2.3], [x1 - 0.02, y1 - 0.2, z]], 0.035, { sides: P.phone ? 4 : 8 });
  for (const x of [x0 + 0.12, x1 - 0.12]) for (const y of [0.04, 2.45, 4.8]) P.block(S, L.zinc, x - 0.04, x + 0.04, y - 0.04, y + 0.04, z - 0.1, up(x) - 0.1, { cap: null });
  const f = bars(P, [x0 + 0.16, 0], [19.75, 0], z + 0.08, 1.95), l = f.long; for (const [a, b] of [[[0, z + 0.15], [l, z + 1.0]], [[0, z + 1.0], [l, z + 0.15]], [[0, z + 1.95], [l, z + 1.1]]]) f.bar(L.dark, a, b, 0.02, -0.06, -0.045); f.box(L.steel, 0, l, z + 1.03, z + 1.09, -0.04, 0.02); f.box(L.steel, l - 0.14, l - 0.06, z + 1.05, z + 1.22, 0.02, 0.06);
  bars(P, [19.8, 0], [x1 - 0.16, 0], z + 0.08, 1.95); bars(P, [x0 + 0.04, 4.8], [x0 + 0.04, 0.05], z + 0.08, 1.95);
  // The low walls around it.
  for (const [a, b] of [[[17.7, 6.9], [22.75, 6.9]], [[17.7, 0], [17.7, 6.9]]]) edging(P, S, L.concrete, [a, b], { high: a[1] ? 0.42 : 0.12, wide: 0.12 });
}
/** The company's sign at the road. It stands on two feet, and its front faces the road. */
function stele(P) {
  const [x, y, w, d] = [64, -51.3, 1.25, 0.24], z = S.ground([x, y]) + 0.05, [low, high] = [z + 0.08, z + 2.52]; P.block(S, L.gray2, x - d / 2, x + d / 2, y - w / 2, y + w / 2, low, high, { under: L.gray2 });
  const f = P.wall(S, [x + d / 2, y - w / 2], [x + d / 2, y + w / 2]); f.pane(L.board, 0.004, w - 0.004, low + 0.004, high - 0.004, P.light ? 0.05 : P.phone ? 0.012 : 0.007, { part: [0, 0, 1, 1] }); if (P.light) return;
  for (const s of [-1, 1]) P.block(S, L.zinc, x - 0.09, x + 0.09, y + s * 0.45 - 0.07, y + s * 0.45 + 0.07, z - 0.12, low); if (P.phone) return;
  const e = P.wall(S, [x - d / 2, y - w / 2], [x + d / 2, y - w / 2]); for (const h of [0.35, 1.2, 2.1]) for (const u of [0.09, 0.15]) e.boss(L.night, [u, low + h], [[0.007, 0.004], [0, 0.004]], { sides: 6 });
}

// ---- Ground ----

/** Everything that lies on the ground: paving, bays, curbs and the bark under the shrubs. */
function ground(P) {
  const flat = (look, ring, lift = 0.04) => pave(P, S, look, ring, lift);
  // Yard, way to the house and way in from the road.
  flat(L.beige, [[0.45, -36.05], [0.45, -43.3], [13.3, -44.1], [17, -44.4], [21, -48.8], [25.5, -49.4], [27.2, -50.05], [27.3, -47.6], [63.55, -50], [63.55, -52.75], [65.4, -52.9], [65.9, -46.6], [26, -43.9], [24.6, -43.3], [23.5, -42.7], [19, -38], [16.2, -34.9], [15.65, -34.9], [15.65, -2.5], [15.7, -2.5], [15.7, 16.7], [14.8, 16.7], [14.8, 29.7], [12, 29.7], [12, 28.5], [13.6, 28.5], [13.6, -2.5], [13, -2.5], [13, -1.3], [8, -1.3], [8, 0], [5.6, 0], [5.6, -36.05]]);
  flat(L.beige, [[1, 29.7], [-1.1, 29.7], [-1.6, 28.5], [-1.6, 18], [0, 18], [0, 28.5], [1, 28.5]]); flat(L.beige, [[19.8, 6.8], [19.8, 5.2], [21.7, 5.2], [21.7, -2], [22.7, -2], [22.7, 6.8]]); flat(L.gray, [[13, 0], [13.6, 0], [13.6, 28.5], [12, 28.5], [12, 28.06], [13, 28.06]]); flat(L.chips, [[13, -2.4], [13.6, -2.4], [13.6, 0], [13, 0]], 0.045); flat(L.slabs, [[1, 28.06], [12, 28.06], [12, 33.4], [1, 33.4]]); flat(L.gray, [[17.7, 0], [21.7, 0], [21.7, 5.2], [19.8, 5.2], [19.8, 6.8], [17.7, 6.8]]);
  // Bays, with a lighter line between two cars.
  const bays = [[[0.45, -43.3], [13.3, -44.1], [13.1, -49.0], [0.45, -48.25]], ...[[-8.2, -4.5], [-20.9, -10.7], [-36.05, -23.4]].map(([a, b]) => [[0.55, a], [5.6, a], [5.6, b], [0.55, b]]), ...[[-8.1, -5.4], [-20.9, -10.6], [-34.9, -23.4]].map(([a, b]) => [[15.65, a], [20.75, a], [20.75, b], [15.65, b]])]; for (const b of bays) flat(L.gray, b);
  for (const b of [[[29.1, -47.7], [41.2, -48.6], [41.2, -50.95], [29, -50.1]], [[42.9, -48.7], [55, -49.5], [54.9, -51.9], [42.8, -51.1]], [[56.6, -49.6], [62.8, -50], [62.7, -52.4], [56.5, -52]]]) flat(L.lawn, b);
  if (P.phone) return;
  const line = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]), [nx, ny] = [(-(b[1] - a[1]) / l) * 0.05, ((b[0] - a[0]) / l) * 0.05]; flat(L.line, [[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]], 0.052); };
  for (const x of [3.1, 5.6, 8.2, 10.8]) line([x, -43.5 - x * 0.062], [x - 0.02, -48.4 - x * 0.055]); for (const y of [-13.25, -15.8, -18.35, -25.9, -28.45, -31, -33.5]) { line([0.6, y], [5.55, y]); if (y > -33) line([15.7, y], [20.7, y]); }
  // Bark under the shrubs.
  for (const b of [[[-2.8, -48.8], [0.4, -48.8], [0.4, -4.4], [-2.8, -4.4]], [[0.4, -4.4], [5.55, -4.4], [5.55, 0], [-2.8, 0], [-2.8, -4.4]], [[0.55, -10.7], [5.6, -10.7], [5.6, -8.2], [0.55, -8.2]], [[0.55, -23.4], [5.6, -23.4], [5.6, -20.9], [0.55, -20.9]], [[15.65, -10.6], [20.75, -10.6], [20.75, -8.1], [15.65, -8.1]], [[15.65, -23.4], [20.75, -23.4], [20.75, -20.9], [15.65, -20.9]], [[20.75, -36], [25, -36], [25, -2.1], [20.75, -2.1]], [[15.7, -5.4], [20.75, -5.4], [20.75, -2.1], [15.7, -2.1]], [[16.2, -34.9], [19, -38], [23.5, -42.7], [24.9, -43.2], [25, -36], [20.75, -36], [20.75, -34.9]], [[13.3, -44.1], [17, -44.4], [21, -48.8], [25.5, -49.4], [27.2, -50.05], [27.2, -50.5], [13.1, -49.75]], [[0.4, -48.3], [13.1, -49.05], [13.1, -49.7], [0.4, -48.95]], [[27.3, -47.6], [29.05, -47.72], [28.95, -50.1], [27.25, -50]], [[41.25, -48.6], [42.85, -48.7], [42.75, -51.1], [41.2, -50.95]], [[55.05, -49.5], [56.55, -49.6], [56.45, -52], [54.95, -51.9]], [[62.85, -50], [63.5, -50.03], [63.45, -52.45], [62.75, -52.4]], [[15.75, -2.1], [17.6, -2.1], [17.6, 7], [15.75, 7]]]) flat(L.bark, b, 0.045);
  const curb = (list, o) => edging(P, S, L.curb, list, { high: 0.075, wide: 0.08, ...o });
  curb([[0.42, -48.3], [0.42, -4.45], [5.58, -4.45], [5.58, 0]]); curb([[20.78, -34.9], [20.78, -5.4]]); curb([[26, -43.9], [24.6, -43.3], [23.5, -42.7], [19, -38], [16.2, -34.9], [20.78, -34.9]]); curb([[13.15, -49.1], [13.3, -44.1], [17, -44.4], [21, -48.8], [25.5, -49.4], [27.2, -50.05]]); curb([[26, -43.88], [65.9, -46.55]]); curb([[27.2, -50.05], [54.3, -51.92], [54.3, -52.5], [57, -52.5], [57, -52.1], [63.5, -52.5]], { high: 0.11 });
  for (const [x, a, b] of [[0.55, -10.7, -8.2], [0.55, -23.4, -20.9], [15.65, -10.6, -8.1], [15.65, -23.4, -20.9]]) curb([[x, a], [x + 5.1, a], [x + 5.1, b], [x, b], [x, a]]); curb([[15.72, -2.1], [15.72, 7], [17.6, 7]]);
  // The edges of the beds in the garden, and rings around two young trees.
  curb([[22.75, 7], [23.9, 7.1], [24.6, 8.5], [23.3, 15], [22.6, 20], [23, 23], [24.2, 28], [24.9, 31.5], [24.5, 35], [23.7, 40], [22.5, 43.5], [20.8, 44.7], [19, 44.3], [16, 42.2], [13, 41.2], [10.5, 42], [8, 44], [4, 45.5], [0.5, 45.2], [-2, 43.5], [-2.9, 41], [-2.2, 38.5], [-0.5, 36], [0.9, 33.4]], { high: 0.06 });
  for (const [x, y] of [[20, 19.6], [21.7, 34.2]]) { curb([...disc(x, y, 0.55, 12), [x + 0.55, y]], { high: 0.06, wide: 0.1 }); flat(L.bark, disc(x, y, 0.5, 12), 0.045); }
  for (const p of [[5.8, -22.1], [5.8, -33.4], [7.2, -43.4], [34.1, -47.8], [49.35, -48.85]]) gully(P, S, p, L.iron, L.night);
}

// ---- Everything together ----

/** The dogwood and the loose shrubs. */
function plants(P) {
  row(P, [[0.3, -47.4], [0.3, -4.5]], 2.95, 0.47, { k: 1, every: 0.4 }); row(P, [[0.7, -10.55], [5.5, -10.55]], 2.2, 0.78, { k: 2 }); row(P, [[0.7, -23.25], [5.5, -23.25]], 2.2, 0.78, { k: 3 }); row(P, [[0.4, -3.9], [5.45, -3.9]], 3.2, 0.82, { k: 4 });
  row(P, [[15.8, -10.45], [20.7, -10.45]], 2.2, 0.78, { k: 5 }); row(P, [[15.8, -23.25], [20.7, -23.25]], 2.2, 0.78, { k: 6 }); row(P, [[24.6, -35], [24.6, -2.4]], 3.65, 0.8, { k: 7, every: 0.32 }); row(P, [[15.9, -4.9], [20.7, -4.9]], 0.9, 0.8, { k: 8 }); row(P, [[17.45, -1.9], [17.45, 6.8]], 1.55, 0.85, { k: 9 }); row(P, [[24.7, -2.4], [24.7, 7]], 1.75, 0.85, { k: 10 });
  dogwood(P, [[16.6, -35.05], [19.2, -37.9], [21.5, -40.3], [24.6, -40.3], [24.6, -35.05]], 0.82, { k: 11 }); dogwood(P, [[21.5, -40.3], [23.6, -42.45], [24.6, -42.9], [24.6, -40.3]], 0.82, { k: 12 });
  dogwood(P, [[13.35, -49.4], [13.5, -44.35], [16.9, -44.65], [20.8, -48.95], [21, -49.75]], 0.85, { k: 13 }); dogwood(P, [[21, -49.75], [20.8, -48.95], [25.2, -49.65], [25.2, -50]], 0.7, { k: 14 });
  row(P, [[26.2, -43.75], [65.6, -46.4]], 0.95, 0.72, { k: 15, piece: 5.6 }); row(P, [[43.2, -51.95], [54.1, -52.7]], 0.75, 0.6, { k: 16 }); row(P, [[57.3, -52.95], [62.9, -53.3]], 0.75, 0.6, { k: 17 }); row(P, [[29, -50.9], [41, -51.75]], 0.7, 0.55, { k: 18 });
  for (const [a, b, c] of [[27.45, -49.9, 21], [41.4, -50.8, 22], [55.2, -51.75, 23]]) row(P, [[a, b], [a + 1.3, b - 0.08]], 2.0, 0.66, { k: c }); row(P, [[62.9, -52.3], [63.42, -52.33]], 2.2, 0.85, { k: 24 });
  const beds = [[[25, 8.6], [25, 14], [23.6, 15], [24.7, 8.6]], [[25, 14], [25, 20], [22.9, 20], [23.6, 15]], [[25, 20], [25.05, 28], [24.4, 28], [23.2, 23], [22.9, 20]], [[25.05, 36], [25.1, 45.8], [21.3, 45], [22.8, 43.5], [24, 40], [24.8, 35.5]], [[21.3, 45], [25.1, 45.8], [12, 46.3], [11, 42.2], [13, 41.5], [16, 42.5], [19, 44.7]], [[10.8, 42.2], [12, 46.3], [0, 46.7], [0.4, 45.5], [4, 45.8], [8.1, 44.3]], [[0, 46.7], [-2.7, 46.8], [-2.8, 41], [-2.3, 43.7], [0.4, 45.5]]]; beds.forEach((b, i) => dogwood(P, b, 0.75, { k: 40 + i, every: 0.5 }));
  // Between the posts along the fence, and small ones along the northeastern wall.
  const c = chances(77); for (const [x, r, h] of [[2.5, 0.55, 0.85], [3.35, 0.6, 0.95], [4.9, 0.4, 0.7], [5.75, 0.45, 0.75], [7.6, 0.65, 0.95], [8.45, 0.4, 0.65], [10.2, 0.5, 0.8]]) loose(P, [x, -48.75 - x * 0.055], r, h, round(x * 10));
  for (let y = 1; y < 29; y += 1.15) loose(P, [-2.25 + (c() - 0.5) * 0.5, y], 0.4 + c() * 0.2, 0.42 + c() * 0.2, round(y * 7));
}

/** All of it, drawn into one model. `light` is the simple version for far away. */
export function yard(m, light, phone = false) {
  const P = pen(m, { light, phone });
  if (!light) { ground(P); plants(P); }
  [[15, -47.2], [16.9, -45.5], [18.9, -47.6]].forEach((p, i) => flag(P, p, 180 + i * 3, i)); stele(P); shelter(P); if (light) return;
  gate(P); for (const p of LAMPS) lamp(P, p);
  for (const x of [1.6, 4.1, 6.6, 9.1, 11.6]) charger(P, [x, -48.75 - x * 0.064], 0, [0.4, 0.12]); for (const y of [-33.5, -30.9, -28.3, -25.8]) charger(P, [0.2, y], 60, [0.34, -0.12], 0.053);
  cabinet(P, [-0.65, -47.6], 0.75, 0.4, 1.25); cabinet(P, [0, -22], 0.45, 0.95, 1.3); for (const p of [[26.45, -43.75], [38.05, -44.1], [49.45, -45], [61.05, -45.85], [14.7, 18.4], [15.9, 11.2]]) pathLamp(P, p);
  // The dark pillar beside the steps, with the bell.
  const z = S.ground([13.2, -1.95]); P.block(S, L.dark, 13.08, 13.32, -2.04, -1.86, z - 0.1, z + 1.55); P.wall(S, [13.08, -2.04], [13.32, -2.04]).pane(L.plate, 0.02, 0.22, z + 0.72, z + 1.52, phone ? 0.013 : 0.007, { part: [0, 0, 1, 1] });
  for (const [a, b] of [[8, 9], [10, 11.4]]) { P.plate(S, L.night, [[13.08, a], [13.55, a], [13.55, b], [13.08, b]], (x, y) => S.ground([x, y]) + 0.055); if (!phone) for (let y = a + 0.06; y < b; y += 0.09) P.plate(S, L.zinc, [[13.08, y], [13.55, y], [13.55, y + 0.025], [13.08, y + 0.025]], (x, v) => S.ground([x, v]) + 0.066); }
}
