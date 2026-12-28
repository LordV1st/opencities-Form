// What stands and grows around the Marienhospital in Oelde: the square with the old bell turret, bollards, the barrier of the parking lot, the ticket machine, and the garden with the main entrance's drive on the east side.
// Everything is on the grid of oelde-marienhospital-kit.mjs and stands on the map's own ground. Spots come from the state's aerial photo of March 2026 and from photos whose cameras were worked out.
import { grid, pavers, pen, relief, rgb, smooth } from "./oelde-rathaus-kit.mjs";
import { cloud, fromSvg, hash } from "./oelde-park-kit.mjs";
import { chances, H, hypot, L as BASE, ledge, max, min, PI, PICTURES as SHARED, sin, tone } from "./oelde-marienhospital-kit.mjs";
import { around, boulder, discLamp, evergreen, hoop, twigs } from "./oelde-rathaus-things.mjs";

const { atan2, cos, floor } = Math;

// ---- Surfaces ----

/** Small pieces that lie close together, such as gravel, bark or leaves: `n` across, `long` times as long as wide, with `gap` between them. */
const pieces = ({ colors, dark, n, long = 1, gap = 0.16, k = 5 }) => {
  const rows = n * long, tones = colors.map(rgb), low = rgb(dark), wide = grid(64, (u, v) => cloud(u, v, 3, k, 3)), wrap = (i, m) => ((i % m) + m) % m;
  return relief(256, 256, (u, v) => {
    const [x, y] = [u * n, v * rows], [i, j] = [floor(x), floor(y)]; let d1 = 9, d2 = 9, own = 0;
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) { const [p, q] = [wrap(a, n), wrap(b, rows)], d = hypot(x - a - 0.15 - 0.7 * hash(p, q, k), y - b - 0.15 - 0.7 * hash(p, q, k + 1)); if (d < d1) { d2 = d1; d1 = d; own = hash(p, q, k + 2); } else if (d < d2) d2 = d; }
    const t = min(1, max(0, (d2 - d1) / gap)), c = tones[floor(own * tones.length)], shade = 0.86 + (hash(floor(own * 997), 3, k) - 0.5) * 0.3 + (wide(u, v) - 0.5) * 0.3 + (1 - d1) * 0.14;
    return [...c.map((e, q) => low[q] + (e * shade - low[q]) * t), 0.15 + 0.75 * t * (1 - d1 * 0.5)];
  });
};
/** The signs. The words are those that stand on the real ones. None of them names a doctor. */
const signs = () => {
  const text = (x, y, size, words, color, more = "") => `<text x="${x}" y="${y}" font-family="DejaVu Sans, sans-serif" font-size="${size}" fill="${color}" ${more}>${words}</text>`, mark = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="#8cc63e" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"><path d="M8 72V16q0-8 14-2l16 14l16-14q14-6 14 2v56"/><path d="M92 10v62M92 42h34M126 10v62"/></g>`;
  return fromSvg(800, 512, `<rect width="800" height="512" fill="#f3f4f1"/>
  <g><rect width="512" height="300" fill="#f4f5f2"/>${mark(38, 40, 1.35)}${["Marien-", "Hospital", "Oelde"].map((w, i) => text(258, 82 + i * 46, 44, w, "#24407c", 'font-weight="700"')).join("")}<path d="M40 226h300M40 246h240" stroke="#8b97ad" stroke-width="9"/></g>
  <g transform="translate(512)"><rect width="128" height="512" fill="#eef0ec"/><rect y="256" width="128" height="256" fill="#8cc63e"/>${mark(22, 30, 0.62)}${[120, 146, 172, 198].map((y) => `<path d="M20 ${y}h${70 + (y % 23)}" stroke="#5d6b85" stroke-width="8"/>`).join("")}</g>
  <g transform="translate(640)"><rect width="160" height="420" fill="#eceeed"/><rect width="60" height="420" fill="#2465b0"/><rect x="8" y="30" width="44" height="34" fill="#f3d24a"/><path d="M12 90h36M12 104h30M12 118h34" stroke="#fff" stroke-width="6"/><circle cx="30" cy="180" r="18" fill="#e8eef4"/><rect x="8" y="236" width="44" height="60" fill="#dfe8f2"/><rect x="80" y="40" width="58" height="42" fill="#27323a"/><rect x="84" y="110" width="50" height="60" fill="#c3c9cb"/>${[0, 1, 2].flatMap((a) => [0, 1, 2].map((b) => `<rect x="${89 + a * 15}" y="${116 + b * 17}" width="10" height="11" fill="#5d666a"/>`)).join("")}<rect x="92" y="216" width="40" height="8" fill="#22282b"/><rect x="86" y="300" width="50" height="34" fill="#22282b"/></g>
  <g transform="translate(0 320)"><rect width="224" height="80" fill="#c9cbca"/><path d="M14 40h90" stroke="#5e6467" stroke-width="9"/><path d="M130 40h80" stroke="#d1772f" stroke-width="9"/></g>`);
};
const on = (x, y, w, h) => [x / 800, y / 512, (x + w) / 800, (y + h) / 512];
/** Where each sign is on their picture. */
const SIGN = { house: on(0, 0, 512, 300), stele: on(512, 0, 128, 512), tickets: on(640, 0, 160, 420), plate: on(0, 320, 224, 80) };
/** Slates laid in rows that overlap. */
const slates = () => { const fine = grid(128, (u, v) => cloud(u, v, 40, 3, 2)); return relief(256, 256, (u, v) => { const r = Math.floor(v * 10), x = u * 8 + (r % 2) * 0.5, f = x % 1, g = (v * 10) % 1, own = sin((Math.floor(x) % 8) * 37.7 + r * 91.3) * 0.5 + 0.5, edge = min(smooth(0, 0.08, f), smooth(1, 0.9, g)); return [...rgb("#8d8376").map((c) => c * (0.72 + own * 0.4) * (0.55 + 0.45 * edge) + (fine(u, v) - 0.5) * 30), 0.2 + g * 0.6 * edge]; }); };
export const OUTSIDE = [
  SHARED[2], signs(), slates(),
  pieces({ colors: ["#f1ede2", "#e6dfd0", "#f7f4ec", "#d9d2c4", "#ece2cf"], dark: "#8f8778", n: 22, k: 5 }),
  pieces({ colors: ["#6b4a36", "#7d5a43", "#563a2b", "#8a6a52", "#4a3226"], dark: "#2a1d16", n: 9, long: 3, gap: 0.22, k: 15 }),
  pieces({ colors: ["#5a772f", "#678537", "#4c682a", "#728f3b", "#587231"], dark: "#2c3d1b", n: 20, gap: 0.42, k: 25 }),
  pavers({ colors: ["#b9b1a7", "#c0b8ad", "#b1aaa1", "#c5bcb0", "#b6aea4", "#bcb3a8"], joint: "#938c83", across: 8, rows: 10, k: 7 }),
  twigs({ tones: ["#5f8233", "#6f9340", "#4f6f2b", "#82a34a"], dark: "#33491e", count: 230, long: 26 }),
  twigs({ tones: ["#3f5f2c", "#4d7034", "#345024", "#5d8040"], dark: "#22361a", count: 260, long: 22, k: 9 }),
  twigs({ tones: ["#a6a834", "#bdb93f", "#8c962f", "#cbc552"], dark: "#5c6321", count: 300, long: 22, thin: 0.3, k: 14 }),
];
const textured = (picture, size, flat, under = 7) => ({ kind: 12, color: "#ffffff", picture, size, flat, under }), foliage = (picture, flat) => ({ kind: 11, color: "#ffffff", picture, flat, under: 7 }), paint = (color) => ({ kind: 4, color });
const L = {
  white: { ...BASE.white, picture: 0 }, signs: { kind: 11, color: "#ffffff", picture: 1, flat: "#e6e8e4", under: 4 }, slates: textured(2, [1, 0.9], "#776e63", 3),
  gravel: textured(3, [1.1, 1.1], "#e3ddd0"), bark: textured(4, [1.2, 1.2], "#5f4434"), hedge: textured(5, [0.7, 0.7], "#566f2f"), paving: textured(6, [2.4, 1.6], "#b3aba1", 1), rock: { kind: 1, color: "#8f8b85" },
  fresh: foliage(7, "#5f8133"), green: foliage(8, "#41602d"), gold: foliage(9, "#a3a637"),
  /** How a shrub's own green shades the picture of leaves on its core. */
  shades: { fresh: "#ffffff", green: "#b4c0a4", gold: "#fff4b0" },
  curb: { kind: 1, color: "#a9a59d" }, wood: { kind: 7, color: "#3a332d" }, slats: { kind: 7, color: "#6d5444" }, post: paint("#4b5057"), zinc: paint("#9ba0a2"), steel: { kind: 5, color: "#b4b8ba" }, ball: { kind: 5, color: "#7c5a44" }, bell: { kind: 5, color: "#7d7350" },
  machine: paint("#7b8084"), arm: paint("#e9ecec"), stripe: paint("#c4302c"), lamp: { kind: 9, color: "#eef0ee" }, glass: { kind: 4, color: "#c4cdcd" }, brown: paint("#6e4138"), plastic: paint("#e4e6e4"), green2: paint("#8cc63e"),
};

// ---- Parts ----

/** Lays a surface over the map's own ground, a little above it. */
function pave(P, look, ring, lift) {
  const [o, e] = [H.park([0, 0]), H.park([1, 0])];
  P.m.lay([look.kind, look.color, look.picture, look.flat, look.under], ring.map(H.park), lift, { size: look.size, turn: (atan2(e[1] - o[1], e[0] - o[0]) * 180) / PI, smooth: true });
}
/** A low curb along a line of points. */
const curb = (P, list, { high = 0.1 } = {}) => list.slice(1).forEach((b, i) => { const a = list[i], n = max(1, Math.round(hypot(b[0] - a[0], b[1] - a[1]) / 2.5)), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (let k = 0; k < n; k++) { const [p, q] = [at(k / n), at((k + 1) / n)], f = P.wall(H, p, q), z = [H.ground(p), H.ground(q)]; f.solid(L.curb, [[0, z[0] - 0.1], [f.long, z[1] - 0.1], [f.long, z[1] + high], [0, z[0] + high]], -0.06, 0.06); } });
/** Leaves that stand out all over a shape. `pick` gives a point on it and the way it faces there. */
function leaves(P, look, n, size, c, pick) {
  for (let i = 0; i < n; i++) {
    const { at, n: d } = pick(i), s = size * (0.75 + c() * 0.5), roll = c() * 2 * PI, l = hypot(d[0], d[1]), side = l > 0.05 ? [-d[1] / l, d[0] / l, 0] : [1, 0, 0], up = [d[1] * side[2] - d[2] * side[1], d[2] * side[0] - d[0] * side[2], d[0] * side[1] - d[1] * side[0]], lean = (c() - 0.5) * 0.8;
    const e = side.map((v, j) => v * cos(roll) + up[j] * sin(roll)), g = side.map((v, j) => up[j] * cos(roll) - v * sin(roll) + d[j] * lean), soft = [d[0], d[1], d[2] + 0.45];
    P.quad(look, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => H(at.map((o, j) => o + (e[j] * u + g[j] * v) * s * 0.5))), { uv: [[0.002, 0.998], [0.998, 0.998], [0.998, 0.002], [0.002, 0.002]], normals: [soft, soft, soft, soft], tint: tone("#ffffff", 0.72 + c() * 0.28) });
  }
}
/** A clipped hedge. Its top is even, and leaves stand out all over it. */
function hedge(P, [x0, x1, y0, y1], tall, { look = L.fresh, k = 1 } = {}) {
  const corners = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z = min(...corners.map((p) => H.ground(p))), top = corners.reduce((s, p) => s + H.ground(p), 0) / 4 + tall;
  P.block(H, L.hedge, x0, x1, y0, y1, z - 0.1, top);
  if (P.plain) return;
  const c = chances(k * 71 + 3), [w, d] = [x1 - x0, y1 - y0], faces = [[w * d, () => [x0 + c() * w, y0 + c() * d, top], [0, 0, 1]], [w * tall, () => [x0 + c() * w, y0, z + c() * (top - z)], [0, -1, 0]], [w * tall, () => [x0 + c() * w, y1, z + c() * (top - z)], [0, 1, 0]], [d * tall, () => [x0, y0 + c() * d, z + c() * (top - z)], [-1, 0, 0]], [d * tall, () => [x1, y0 + c() * d, z + c() * (top - z)], [1, 0, 0]]];
  for (const [area, spot, n] of faces) leaves(P, look, Math.round(area * 13), 0.34, c, () => ({ at: spot(), n }));
}
/** A round shrub `tall` meters high with the radius `r`. A `tight` one is clipped to a ball. `z` is the ground below it. */
function bush(P, [x, y], r, tall, look, { k = 1, tight = false, z = H.ground([x, y]) - 0.05 } = {}) {
  const c = chances(k * 97 + 7), low = tight ? -0.3 : -0.42, bump = (a, t) => (tight ? 1 : 1 + 0.1 * sin(a * 2 + k) + 0.08 * sin(a * 3 + k * 2.3 + t * 4)), out = (a, h, s) => { const t = (low + (0.5 - low) * h) * PI, w = r * s * bump(a, t) * cos(t), foot = sin(low * PI); return { at: [x + w * cos(a), y + w * sin(a), z + (tall * s * (sin(t) - foot)) / (1 - foot)], n: [cos(a) * cos(t), sin(a) * cos(t), sin(t)] }; };
  const [n, m] = P.light ? [5, 2] : P.phone ? [7, 3] : [12, 6];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => ({ ...out((a / n) * 2 * PI, b / m, 0.88), uv: [((a / n) * 2 * PI * r) / 0.7 + 20, 20 - (b / m) * 1.6 * tall / 0.7] })); P.quad(L.hedge, q.map((e) => H(e.at)), { normals: q.map((e) => e.n), uv: q.map((e) => e.uv), tint: L.shades[look] }); }
  if (P.light || (P.phone && tight)) return;
  leaves(P, L[look], Math.round((P.phone ? 9 : tight ? 90 : 95) * max(0.5, r * tall * (tight ? 2.2 : 1))), (P.phone ? 0.95 : tight ? 0.2 : 0.44) * max(0.6, min(1.15, r)), c, (i) => out(i * 2.39996 + c() * 0.3, c() ** 0.9, tight ? 0.95 : 0.93));
}
/** A white block of concrete with a dark groove under its cap, as the ends of the planters have. */
function trough(P, [x0, x1, y0, y1], tall) {
  const z = H.ground([(x0 + x1) / 2, (y0 + y1) / 2]), top = z + tall;
  if (P.plain) return P.block(H, L.white, x0, x1, y0, y1, z - 0.2, top);
  P.block(H, L.white, x0, x1, y0, y1, z - 0.2, top - 0.42, { cap: L.white }); P.block(H, BASE.night, x0 + 0.06, x1 - 0.06, y0 + 0.06, y1 - 0.06, top - 0.42, top - 0.36, { cap: null });
  ledge(P, H, L.white, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], [[-0.06, top - 0.36], [0, top - 0.36], [0, top - 0.05], [-0.05, top], [-0.3, top]], { closed: true }); P.plate(H, L.white, [[x0 + 0.2, y0 + 0.2], [x1 - 0.2, y0 + 0.2], [x1 - 0.2, y1 - 0.2], [x0 + 0.2, y1 - 0.2]], top - 0.001);
}
/** A bench with a back of brown slats between two frames of dark steel. It faces along `turn`, which is 0 for south. */
function bench(P, spot, turn = 0) {
  if (P.light) return;
  const z = H.ground(spot), G = around(H, spot, turn), e = 0.925;
  for (const s of [-1, 1]) { P.block(G, L.post, s * e - 0.03, s * e + 0.03, -0.27, -0.21, z - 0.05, z + 0.62); P.block(G, L.post, s * e - 0.03, s * e + 0.03, 0.2, 0.26, z - 0.05, z + 0.86); P.block(G, L.post, s * e - 0.03, s * e + 0.03, -0.27, 0.26, z + 0.6, z + 0.64, { under: L.post }); P.block(G, L.post, s * e - 0.03, s * e + 0.03, -0.21, 0.2, z + 0.36, z + 0.4, { under: L.post }); }
  for (let i = 0; i < 4; i++) P.block(G, L.slats, -e, e, -0.23 + i * 0.11, -0.135 + i * 0.11, z + 0.41, z + 0.45, { under: L.slats, tint: tone(L.slats.color, 0.92 + (i % 2) * 0.12) });
  for (let i = 0; i < 3; i++) P.block(G, L.slats, -e, e, 0.19 + i * 0.012, 0.23 + i * 0.012, z + 0.53 + i * 0.12, z + 0.63 + i * 0.12, { under: L.slats });
}
/** A round bollard of dark steel. */
const bollard = (P, spot, tall = 0.92) => { if (P.light) return; const z = H.ground(spot); P.turned(H, L.post, spot, P.phone ? [[0.05, z - 0.1], [0.05, z + tall], [0, z + tall]] : [[0.05, z - 0.1], [0.05, z + tall - 0.12], [0.044, z + tall - 0.12], [0.044, z + tall - 0.1], [0.05, z + tall - 0.1], [0.05, z + tall], [0, z + tall]], { sides: P.phone ? 6 : 10 }); };
/** A lamp with a white mushroom for a head. */
function mushroom(P, spot, tall = 2.75) {
  if (P.light) return;
  const z = H.ground(spot), sides = P.phone ? 10 : 24;
  P.rod(H, L.plastic, [[...spot, z - 0.1], [...spot, z + tall - 0.2]], 0.04, { sides: P.phone ? 5 : 10 });
  P.turned(H, L.lamp, spot, [[0.05, z + tall - 0.22], [0.14, z + tall - 0.2], [0.23, z + tall - 0.1], [0.25, z + tall - 0.02]], { sides }); P.turned(H, L.plastic, spot, [[0.25, z + tall - 0.02], [0.24, z + tall + 0.03], [0.17, z + tall + 0.1], [0.07, z + tall + 0.13], [0, z + tall + 0.135]], { sides });
}

/**
 * The old bell turret, which stands on a white plinth beside the parking lot: slates below, a bell between six posts, and a pointed roof of slates with a ball and a spike.
 */
function turret(P, spot) {
  const z = H.ground(spot) - 0.3, G = around(H, spot), at = (r, h, i) => [r * cos((i * PI) / 3), r * sin((i * PI) / 3), z + h], S = (h) => h - 89.9;
  const skin = (look, list, size = 1, own = "#ffffff") => { for (let j = 0; j + 1 < list.length; j++) for (let i = 0; i < 6; i++) { const [[r0, h0], [r1, h1]] = [list[j], list[j + 1]]; P.quad(look, [at(r0, h0, i), at(r0, h0, i + 1), at(r1, h1, i + 1), at(r1, h1, i)].map((p) => G(p)), { uv: [[-r0 / 2, h0], [r0 / 2, h0], [r1 / 2, h1], [-r1 / 2, h1]].map(([u, v]) => [u / size + 20.5, 20 - v / size]), tint: look.picture === 2 ? tone(own, [0.8, 0.9, 0.84, 0.88, 1, 0.92][i]) : undefined }); } };
  const eaves = S(94.95), roof = [[0.95, eaves], [0.94, eaves + 0.05], [0.7, eaves + 0.3], [0.52, eaves + 0.95], [0.4, eaves + 1.55], [0.2, eaves + 2.68]];
  skin(L.white, [[1.06, 0], [1.03, S(90.4)], [0.76, S(91.36)], [0.6, S(91.42)]]); skin(L.slates, [[0.68, S(91.42)], [0.675, S(93.04)]], 0.8, "#a9b0ba"); skin(L.slates, roof, 0.8);
  const T = (look, list, sides = P.phone ? 8 : 18) => P.turned(G, look, [0, 0], list.map(([r, h]) => [r, z + S(h)]), { sides });
  T(L.wood, [[0.1, 97.6], [0.09, 97.8], [0.05, 97.86]]); T(L.ball, [[0, 97.84], [0.1, 97.88], [0.155, 98], [0.1, 98.12], [0, 98.16]]);
  P.rod(G, L.wood, [[0, 0, z + S(98.1)], [0, 0, z + S(100.1)]], P.light ? 0.03 : [0.026, 0.008], { sides: 5 });
  if (P.light) return skin(L.wood, [[0.42, S(93.04)], [0.42, eaves]]);
  for (const [h, w] of [[98.46, 0.13], [98.76, 0.17]]) P.rod(G, L.wood, [[-w, 0, z + S(h)], [w, 0, z + S(h)]], 0.014, { sides: 4 }); P.rod(G, L.wood, [[0, -0.12, z + S(98.46)], [0, 0.12, z + S(98.46)]], 0.014, { sides: 4 });
  skin(L.wood, [[0.7, S(93.0)], [0.71, S(93.08)], [0.5, S(93.08)]]); skin(L.wood, [[0.6, eaves - 0.06], [0.95, eaves]]);
  for (let i = 0; i < 6; i++) {
    const [a, b] = [at(0.64, 0, i), at(0.64, 0, i + 1)], f = P.wall(G, a.slice(0, 2), b.slice(0, 2)), [low, high] = [z + S(93.05), z + eaves];
    const [px, py] = at(0.62, 0, i); P.block(G, L.wood, px - 0.045, px + 0.045, py - 0.045, py + 0.045, low, high, { cap: null });
    f.box(L.wood, 0, f.long, low + 0.28, low + 0.36, -0.05, 0, { skip: "lr" }); if (!P.phone) f.bar(L.wood, [0.06, low + 0.02], [f.long - 0.06, low + 0.28], 0.03, -0.04, -0.01);
    // Boards cut to an arch under the eaves.
    const n = P.phone ? 4 : 10, arch = Array.from({ length: n + 1 }, (_, k) => { const t = (k / n) * PI; return [f.long / 2 + (f.long / 2 - 0.07) * cos(t), high - 0.4 + 0.24 * sin(t)]; });
    f.solid(L.wood, [[0, high - 0.44], [0.05, high - 0.44], ...arch.reverse(), [f.long - 0.05, high - 0.44], [f.long, high - 0.44], [f.long, high], [0, high]], -0.05, -0.01);
  }
  P.rod(G, L.wood, [[-0.55, 0, z + S(94.42)], [0.55, 0, z + S(94.42)]], 0.035, { sides: 4 }); T(L.bell, [[0, 94.38], [0.06, 94.37], [0.11, 94.31], [0.13, 94.15], [0.16, 94.02], [0.215, 93.93], [0.2, 93.92], [0.12, 94.05], [0, 94.2]]); P.rod(G, L.wood, [[0, 0, z + S(94.2)], [0, 0, z + S(93.88)]], [0.012, 0.03], { sides: 6 });
}

/** The barrier between the two lanes of the parking lot. Both arms are down. */
function barrier(P) {
  const z = H.ground([-20.2, -0.5]) - 0.05, column = ([x0, x1, y0, y1], tall) => P.block(H, L.machine, x0, x1, y0, y1, z, z + tall);
  P.block(H, L.curb, -21.0, -19.55, -2.6, 2.6, z - 0.2, z + 0.12, { cap: L.curb });
  column([-20.45, -20.02, -0.72, -0.3], 1.28); column([-20.5, -20.05, 1.2, 1.62], 1.24);
  if (P.light) return;
  column([-20.42, -20.08, -2.3, -2.0], 1.35); P.wall(H, [-20.42, -2.3], [-20.08, -2.3]).pane(L.glass, 0.05, 0.29, z + 0.95, z + 1.2, 0.02);
  for (const y of [-1.2, 0.9]) bollard(P, [-19.8, y], 1.05); bollard(P, [-20.75, 0.4], 1.05);
  for (const [y, x0, x1] of [[-0.51, -20.1, -17.75], [1.41, -23.3, -20.4]]) {
    const f = P.wall(H, [x0, y - 0.05], [x1, y - 0.05]), n = 5, g = f.long / n;
    f.box(L.arm, 0, f.long, z + 0.86, z + 0.97, -0.05, 0); for (let i = 0; i < n; i++) f.box(L.stripe, i * g + g * 0.32, i * g + g * 0.68, z + 0.855, z + 0.975, -0.056, 0.016, { skip: "lr" });
  }
}

/** The ticket machine of the parking lot under its roof of glass, and the railing beside it. */
function tickets(P) {
  const z = H.ground([1.8, -0.5]) - 0.02, south = P.wall(H, [0, 0], [10, 0]);
  P.block(H, L.machine, 1.35, 1.95, -0.62, -0.1, z, z + 1.72); if (P.light) return;
  P.wall(H, [1.35, -0.62], [1.95, -0.62]).pane(L.signs, 0.02, 0.58, z + 0.62, z + 1.66, 0.02, { part: SIGN.tickets });
  const bar = (a, b, r = 0.022) => P.rod(H, L.steel, [a, b], r, { sides: P.phone ? 4 : 6 }), [low, high] = [z + 2.12, z + 2.38];
  for (const x of [0.98, 2.62]) { bar([x, -0.95, z], [x, -0.95, high]); bar([x, -0.04, z], [x, -0.04, low]); bar([x, -0.04, low], [x, -0.95, high]); }
  bar([0.98, -0.95, high], [2.62, -0.95, high]); bar([0.98, -0.04, low], [2.62, -0.04, low]); bar([2.62, -0.95, z + 0.2], [2.62, -0.04, z + 0.2]);
  P.quad(L.glass, [[0.98, -0.95, high + 0.03], [2.62, -0.95, high + 0.03], [2.62, -0.04, low + 0.03], [0.98, -0.04, low + 0.03]].map((p) => H(p)));
  if (!P.phone) P.turned(H, L.post, [2.5, -0.8], [[0, high - 0.26], [0.05, high - 0.24], [0.06, high - 0.14], [0.03, high - 0.05], [0, high - 0.04]], { sides: 10 });
  south.box(L.zinc, 5.78, 6.5, z + 1.34, z + 1.6, 0, 0.02); south.pane(L.signs, 5.8, 6.48, z + 1.36, z + 1.58, 0.036, { part: SIGN.plate });
  const [a, b, y] = [-1.25, 0.85, -0.9], foot = H.ground([0, y]); for (const x of [a, (a + b) / 2, b]) bar([x, y, foot], [x, y, foot + 1.12], 0.025); for (let i = 0; i < 7; i++) bar([a, y, foot + 0.18 + i * 0.155], [b, y, foot + 0.18 + i * 0.155], i === 6 ? 0.024 : 0.011); bar([a, y, foot + 1.11], [a, y + 1.6, foot + 1.11], 0.024);
}

/** The sign of the house: a wide white box with a green foot, turned toward the street. */
function houseSign(P) {
  const G = around(H, [28.5, 7.55], 17), z = H.ground([28.5, 7.55]), [w, d, low, high] = [1.13, 0.22, z + 0.02, z + 1.58];
  P.block(G, L.zinc, -w, w, -d, d, low, high); const f = P.wall(G, [-w, -d], [w, -d]), back = P.wall(G, [w, d], [-w, d]);
  for (const s of P.light ? [] : [f, back]) { s.box(L.plastic, 0.02, 2 * w - 0.02, low + 0.12, high - 0.03, 0, 0.02, { skip: "" }); s.pane(L.signs, 0.06, 2 * w - 0.06, low + 0.16, high - 0.08, 0.036, { part: SIGN.house }); s.box(L.green2, 0, 2 * w, low, low + 0.1, 0, 0.025); }
}
/** The slim sign at the way into the square, white above and green below. */
function stele(P) {
  const G = around(H, [-12.42, -0.2], 0), z = H.ground([-12.42, -0.2]); P.block(G, L.zinc, -0.21, 0.21, -0.1, 0.1, z - 0.1, z + 1.78); if (P.light) return;
  for (const f of [P.wall(G, [-0.21, -0.1], [0.21, -0.1]), P.wall(G, [0.21, 0.1], [-0.21, 0.1])]) f.pane(L.signs, 0.01, 0.41, z + 0.02, z + 1.76, 0.018, { part: SIGN.stele });
}

/** The open steps from the gallery down to the square, between two white parapets. */
function courtSteps(P) {
  const top = 91.62, low = H.ground([-3.7, 28.4]), drop = low - top + 0.05, path = (x) => [[x, 34.9], [x, 33.1], [x, 29.3, drop], [x, 28.3, drop]], profile = [[0, 91.0], [0, 92.42], [-0.06, 92.5], [-0.2, 92.5], [-0.2, 91.0]];
  ledge(P, H, L.white, path(-4.5), profile, { ends: true }); if (P.light) return;
  ledge(P, H, L.white, path(-2.85), profile, { ends: true }); P.block(H, L.white, -4.5, -2.35, 34.7, 34.9, 91.0, 92.5); P.block(H, L.white, -4.3, -2.35, 33.1, 34.7, 89.8, top, { cap: BASE.tar });
  for (let i = 0; i < 9; i++) { const y = 33.1 - (i + 1) * 0.42, h = top - ((i + 1) * (top - low)) / 9; P.block(H, L.curb, -4.3, -3.05, y, y + 0.42, h - 0.4, h); }
}

// ---- Everything together ----

/** The square west of the south wing. */
function square(P) {
  const z = H.ground([-15, 30]);
  if (!P.light) {
    // Its paving covers the shade that the aerial photo has there.
    pave(P, L.paving, [[-17.1, -1.6], [-7.25, -1.6], [-7.25, 8.2], [-7.3, 11.6], [-7.3, 27.2], [-2.4, 27.2], [-2.4, 30.2], [-23.9, 30.2], [-23.9, 24.1], [-17.1, 24.1]], 0.045); pave(P, L.paving, [[-7.25, -0.9], [-0.1, -0.9], [-0.1, 11.6], [-7.25, 11.6]], 0.04); pave(P, L.gravel, [[-7.2, 11.7], [-2.45, 11.7], [-2.45, 27.1], [-7.2, 27.1]], 0.05); curb(P, [[-7.25, 27.15], [-7.25, 11.65], [-2.45, 11.65]], { high: 0.09 }); curb(P, [[-2.45, 27.15], [-7.25, 27.15]], { high: 0.09 });
    pave(P, L.bark, [[-17, -3.4], [-11.95, -3.4], [-11.95, 0.6], [-17, 0.6]], 0.05); curb(P, [[-11.9, 0.65], [-11.9, -3.45], [-17.05, -3.45]], { high: 0.08 }); pave(P, L.bark, [[-7.3, -2.9], [-0.5, -2.9], [-0.5, -0.95], [-7.3, -0.95]], 0.05);
  }
  // The planter in front of the tower's base, with its hedge.
  trough(P, [-8.15, -6.95, 30.2, 30.75], 1.05); trough(P, [-23.85, -22.9, 30.2, 30.75], 1.05); for (const x of [[-7.25, -6.95], [-23.85, -23.55]]) P.block(H, L.white, ...x, 30.75, 36.25, z - 0.3, z + 0.72);
  if (!P.plain) pave(P, L.bark, [[-23.5, 30.9], [-7.3, 30.9], [-7.3, 36.25], [-23.5, 36.25]], 0.05);
  hedge(P, [-14.35, -8.2, 30.55, 31.9], 0.72, { k: 2 }); hedge(P, [-20.2, -14.95, 30.55, 31.9], 0.72, { k: 3 }); hedge(P, [-20.8, -14.6, 33.2, 34.6], 0.5, { look: L.green, k: 4 }); if (!P.light) hedge(P, [-14.2, -9, 33.2, 34.6], 0.5, { look: L.green, k: 5 });
  turret(P, [-21.45, 31.7]);
  hedge(P, [-16.8, -12.75, -1.35, 0.35], 1.2, { k: 6 }); hedge(P, [-16.85, -12.4, -3.05, -1.55], 0.66, { look: L.green, k: 7 }); hedge(P, [-6.9, -0.75, -2.45, -1.3], 0.52, { look: L.green, k: 8 });
  stele(P); barrier(P); tickets(P); courtSteps(P); if (P.light) return;
  for (let i = 0; i < 15; i++) bollard(P, [-17.32, 0.34 + i * 1.71]); for (const p of [[-11.3, -1.75], [-9.43, -1.86], [-7.4, -1.45], [-21.5, 21.8], [-23.3, 27.9], [-19.4, 27.6]]) bollard(P, p);
  bench(P, [-12.5, 29.9]); bench(P, [-17.9, 29.9]); bench(P, [-6.5, 14.2], 20);
  discLamp(P, H, [-14.65, 30.32], { tall: 4 }); discLamp(P, H, [-6.2, 26.03], { tall: 4 }); discLamp(P, H, [-5.3, 13.1], { tall: 4 });
  // The bin at the lamp, the slanted sign, and the white racks.
  P.block(H, L.post, -14.86, -14.46, 29.78, 30.12, z - 0.05, z + 0.78); P.block(H, BASE.night, -14.8, -14.52, 29.84, 30.06, z + 0.78, z + 0.785, { sides: false });
  const g = H.ground([-6.97, 26.4]); P.wall(H, [-7.2, 26.5], [-6.75, 26.5]).solid(L.post, [[0, g - 0.1], [0.45, g - 0.1], [0.45, g + 0.86], [0, g + 0.74]], -0.12, 0.02); P.wall(H, [-6.75, 26.64], [-7.2, 26.64]).solid(L.post, [[0, g - 0.1], [0.45, g - 0.1], [0.45, g + 0.74], [0, g + 0.86]], -0.02, 0.01);
}
/** Shrubs as [x, y, radius, height, leaves]. */
const SHRUBS = [
  [15.6, 8, 1.35, 1.75, "green"], [15.7, 5.6, 1.35, 1.6, "green"], [15.7, 3.2, 1.4, 1.6, "fresh"], [15.5, 1.5, 1.1, 1.2, "green"], [15.2, 12.2, 0.9, 1.5, "fresh"], [15.1, 15.2, 1.0, 2.3, "fresh"], [15, 17.4, 0.8, 1.4, "green"],
  [20.95, 1.5, 0.78, 1.35, "fresh"], [22.15, 1.95, 0.78, 1.35, "fresh"], [22.55, 4.2, 1.2, 1.9, "green"], [20.6, 4.9, 0.95, 1.45, "green"], [21.35, 6.6, 0.85, 1.4, "fresh"], [23.05, 7.9, 0.82, 1.45, "fresh"], [21.1, 12.1, 1.15, 2.0, "green"], [22.9, 12.9, 0.7, 1.25, "green"], [22.8, 3, 0.9, 0.35, "fresh"],
  [20.6, 17.9, 0.9, 1.3, "green"], [22.3, 18.6, 0.75, 1.1, "gold"], [20.9, 20.6, 1.0, 1.5, "fresh"], [22.4, 21.6, 0.8, 1.1, "green"], [20.7, 23.1, 0.8, 1.2, "gold"],
  [27.2, 21.4, 0.8, 1.0, "green"], [27.9, 24.6, 0.9, 1.2, "green"], [26.6, 27.1, 0.7, 0.8, "gold"], [32.3, 26.4, 0.7, 0.8, "green"],
  [-30.6, 91.8, 1.0, 1.9, "fresh"], [-31.8, 90.4, 0.85, 1.0, "green"], [-31.6, 88.6, 0.85, 0.9, "green"], [-31.4, 86.9, 0.8, 1.0, "green"], [-32.2, 82.6, 0.75, 0.75, "green"], [-32, 80.6, 0.75, 0.7, "green"],
], BALLS = [[18.35, 4.4, 0.36], [16.75, 11.8, 0.5], [16.6, 14, 0.45], [16.75, 15.9, 0.5], [18.2, 13.6, 0.42], [27.95, 4.3, 0.36], [28.1, 5.15, 0.32], [30.55, 6.8, 0.42], [31, 7.75, 0.38], [31.15, 7.0, 0.33]];

/** The garden in front of the main entrance, with the drive around its island. */
function garden(P) {
  for (const [i, [x, y, r, h, look]] of SHRUBS.entries()) if (!P.light || r > 1.1) bush(P, [x, y], r, h, look, { k: i + 3 });
  hedge(P, [14.2, 19.2, -0.75, 0.55], 0.8, { look: L.green, k: 9 }); if (!P.light) hedge(P, [15.1, 16.5, 18.8, 24.7], 0.8, { k: 10 });
  evergreen(P, H, [39.9, 11.6], 1.15, 4.4, L.gold, { k: 3 });
  houseSign(P); terrace(P); if (P.light) return;
  for (const [i, [x, y, r]] of BALLS.entries()) bush(P, [x, y], r, r * 1.7, i > 4 ? "gold" : "fresh", { k: i + 60, tight: true });
  // Bark, white gravel and curbs.
  const bark = [
    [[14, 0.8], [17.4, 0.8], [17.5, 10], [14, 10]], [[16.4, 18.2], [17.5, 18.2], [17.5, 22.6], [16.4, 22.6]], [[20, 1.1], [23.75, 1], [23.7, 4.1], [23.85, 9.4], [21.4, 11.4], [19.25, 14.4], [19.2, 6]], [[19.2, 17], [21.3, 13.5], [23.95, 11.4], [24.5, 15], [23.9, 20.4], [22, 24.4], [19.4, 24.2]],
    [[31.95, 3.05], [32.8, 2.95], [32.8, 7.4], [29.45, 11], [29.55, 16], [29.75, 22], [29.85, 26.6], [28.6, 27.2], [26, 29.3], [24.95, 28.4], [24.65, 26.8], [25.4, 23.8], [26.6, 20.5], [27.1, 16], [26.95, 8], [27.5, 7.55]], [[30.2, 26.9], [33.05, 23.9], [33.3, 27], [32.8, 29.6], [31.6, 30.2]],
  ];
  for (const ring of bark) pave(P, L.bark, ring, 0.05);
  for (const ring of [[[14, 10.05], [17.5, 10.05], [17.5, 18.15], [14, 18.15]], [[19.25, 14.45], [21.4, 11.45], [23.85, 9.45], [23.95, 11.35], [21.3, 13.45], [19.2, 16.95]], [[26.1, 1.75], [31.9, 3.05], [27.45, 7.5], [26.9, 7.9], [26.5, 4.4]]]) pave(P, L.gravel, ring, 0.055);
  curb(P, [[23.8, 0.95], [23.75, 4.1], [23.9, 9.4], [24, 11.4], [24.55, 15], [23.95, 20.4], [22.05, 24.45]]); curb(P, [[26.05, 1.7], [31.9, 3], [32.87, 2.9], [32.87, 7.4], [29.5, 11]]); curb(P, [[24.6, 26.8], [25.35, 23.8], [26.55, 20.5], [27.05, 16], [26.88, 8], [26.45, 4.4], [26.05, 1.7]]);
  for (const [spot, r, h, k] of [[[31.35, 5.05], [0.42, 0.3], 0.5, 2], [[31.2, 4.35], [0.3, 0.22], 0.32, 5]]) boulder(P, H, spot, r, h, L.rock, { k, turn: 25 });
  mushroom(P, [19.72, 9.51]); mushroom(P, [19.8, 22.7], 2.7); mushroom(P, [38.9, 26.4]);
}
/** The terrace along the eastern block: a white planter, the ramp with its railing, a bench, and the shelter for bicycles. No photo shows it up close. */
function terrace(P) {
  const z = H.ground([26, 37]), wall = (ring, tall) => P.prism(H, L.white, ring, z - 0.4, z + tall), box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  wall(box(19.2, 31.2, 37.3, 37.55), 0.8); wall(box(19.2, 19.45, 37.55, 38.85), 0.8); wall(box(31.6, 40.1, 36.05, 36.25), 0.75); if (P.light) return;
  P.block(H, L.bark, 19.45, 31.2, 37.55, 38.88, z, z + 0.62, { sides: false }); for (let x = 21.5; x < 31; x += 2.4) trough(P, [x - 0.3, x + 0.3, 37.18, 37.6], 0.92);
  for (const [i, x] of [20.4, 21.4, 23.1, 24.2, 25.8, 27, 28.4, 29.6, 30.5].entries()) bush(P, [x, 38.25], 0.42, 0.5 + (i % 3) * 0.16, ["green", "fresh", "gold"][i % 3], { k: i + 90, z: z + 0.55 });
  P.block(H, L.curb, 31.6, 40.1, 36.25, 37.35, z - 0.3, z + 0.3); const rail = (h, r) => P.rod(H, L.brown, [[31.7, 36.15, z + h], [39.9, 36.15, z + h]], r, { sides: 5 }); rail(1.5, 0.028); rail(1.15, 0.016); for (let x = 31.7; x < 40; x += 1.02) P.rod(H, L.brown, [[x, 36.15, z + 0.74], [x, 36.15, z + 1.5]], 0.018, { sides: 4 });
  bench(P, [34.9, 35.5]); for (const x of [24.7, 28.4, 30.7]) mushroom(P, [x, 36.65], 2.6);
  // The shelter: a roof of sheet steel on four posts, with racks below it.
  const s = H.ground([38.7, 32.2]); for (const x of [37.75, 39.75]) for (const y of [30.7, 33.8]) P.rod(H, L.steel, [[x, y, s - 0.1], [x, y, s + (x > 38 ? 2.05 : 2.3)]], 0.035, { sides: 6 });
  P.quad(BASE.sheet, [[37.5, 30.5, s + 2.34], [40, 30.5, s + 2.04], [40, 34, s + 2.04], [37.5, 34, s + 2.34]].map((p) => H(p))); P.quad(BASE.shade, [[37.5, 34, s + 2.28], [40, 34, s + 1.98], [40, 30.5, s + 1.98], [37.5, 30.5, s + 2.28]].map((p) => H(p))); P.wall(H, [37.5, 34], [37.5, 30.5]).box(L.steel, 0, 3.5, s + 2.26, s + 2.36, 0, 0.03);
  for (let y = 31.1; y < 33.7; y += 0.6) hoop(P, H, [38.8, y], 0);
}
export function outside(m, light, phone) {
  const P = pen(m, { phone, light });
  square(P); garden(P);
}
