// The garden and the driveway around the house of oelde-carporthaus-haus.mjs, on the same grid: paving, beds, hedges, fences, a swing and trees as they look in winter.
// Where everything lies was read in the state's aerial photo of March 2026 and in photos that were turned into maps of the ground. The photos were only looked at and measured: every picture is drawn by the code below.
// extras/haus-mit-carport.json levels the ground here first. The map's own heights cut off the edge toward the field.
import { cloud, EMPTY, fromSvg, hash, painted, tuft } from "./oelde-park-kit.mjs";
import { H as HOUSE } from "./oelde-carporthaus-kit.mjs";
import { chances, grid, pen, relief, rgb, smooth, tone } from "./oelde-rathaus-kit.mjs";
import { around, evergreen, gully, hedge, leaves, pave, pieces, twigs } from "./oelde-rathaus-things.mjs";

const { PI, abs, ceil, cos, floor, hypot, max, min, round, sin, sqrt } = Math;

// ---- Surfaces ----

/** Dark slabs of 42 by 21 cm, each row moved by half a slab. Pale round spots of lichen sit on those that stay wet: `lichen` is the share of all places for one that hold it. */
const slabs = (tones, { lichen = 0, joint, k }) => {
  const fine = grid(256, (u, v) => cloud(u, v, 70, k, 2)), wide = grid(128, (u, v) => cloud(u, v, 4, k + 9, 3)), n = 64, spot = (u, v) => { const [x, y] = [u * n, v * n], [i, j] = [floor(x), floor(y)], own = hash(i, j, k + 5), wide = 0.14 + 0.3 * hash(i, j, k + 6) ** 2; return own < lichen ? smooth(wide, wide * 0.6, hypot(x - i - 0.5 + (hash(i, j, 1) - 0.5) * 0.3, y - j - 0.5 + (hash(i, j, 2) - 0.5) * 0.3) + (fine(u * 3 % 1, v * 3 % 1) - 0.5) * 0.3) * 0.85 : 0; };
  return relief(512, 512, (u, v, i, j) => {
    const y = v * 8, r = floor(y), x = u * 4 + (r % 2) * 0.5, c = floor(x) % 4, [fx, fy] = [x - floor(x), y - r], face = smooth(0.012, 0.05, min(min(fx, 1 - fx) * 2, min(fy, 1 - fy))), grain = fine(u, v) - 0.5, pale = spot(u, v), speck = hash(i, j, k) > 0.985 ? 24 : 0;
    const stone = rgb(tones[floor(hash(c, r, k) * tones.length)]).map((v, q) => v * (0.92 + hash(c, r, k + 3) * 0.16) + grain * 26 + speck + (wide(u, v) - 0.5) * [16, 18, 8][q]);
    return [...stone.map((v, q) => (v + ([152, 153, 142][q] - v) * pale) * (joint + (1 - joint) * face)), 0.1 + face * 0.6 + grain * 0.16 + pale * 0.1];
  });
};
/** A lawn in winter: short blades, with yellow and mossy patches. */
const grass = () => { const fine = grid(512, (u, v) => cloud(u, v, 110, 3, 2)), tufts = grid(256, (u, v) => cloud(u, v, 26, 5, 2)), wide = grid(128, (u, v) => cloud(u, v, 5, 7, 3)); return relief(512, 512, (u, v) => { const f = fine(u, v), t = tufts(u, v), dry = smooth(0.56, 0.74, wide(u, v)) * 0.5, up = f * 0.65 + t * 0.35; return [...[72, 88, 38].map((c, q) => (c + ([100, 94, 52][q] - c) * dry) * (0.5 + up)), up]; }); };
/** The side of a clipped hedge: twigs that run upward and leaves between them, over the dark inside. It repeats without a seam. */
const thicket = ({ barks, leaf, dark, many, k }) => () => {
  const c = chances(k), px = 512, list = [], put = (x, y, reach, draw) => { for (const p of [x, x - px, x + px]) for (const q of [y, y - px, y + px]) if (p > -reach && q > -reach && p < px + reach && q < px + reach) list.push(draw(p, q)); };
  for (let i = 0; i < 620; i++) { const l = 30 + c() * 90, lean = (c() - 0.5) * 60, bend = (c() - 0.5) * 24, color = tone(barks[floor(c() * barks.length)], 0.6 + 0.6 * (i / 620)), wide = (1.4 + c() * 2.4).toFixed(1); put(c() * px, c() * px, 130, (x, y) => `<path d="M${x.toFixed(1)} ${y.toFixed(1)}q${(lean / 2 + bend).toFixed(1)} ${(-l / 2).toFixed(1)} ${lean.toFixed(1)} ${(-l).toFixed(1)}" fill="none" stroke="${color}" stroke-width="${wide}"/>`); }
  for (let i = 0; i < many; i++) { const l = 5 + c() * 6, turn = (c() * 180).toFixed(0), color = tone(leaf[floor(c() * leaf.length)], 0.5 + 0.6 * (i / many)); put(c() * px, c() * px, 12, (x, y) => `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${l.toFixed(1)}" ry="${(l * 0.55).toFixed(1)}" transform="rotate(${turn} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${color}"/>`); }
  return fromSvg(px, px, `<rect width="${px}" height="${px}" fill="${dark}"/>${list.join("")}`)();
};
/** Steel mats, half a meter wide and 40 cm high: upright wires every 5 cm, and double wires across every 20 cm. */
const mat = () => painted(256, 256, (u, v) => [255, 255, 255, abs(((u * 10) % 1) - 0.5) < 0.05 || abs(abs(((v * 2) % 1) - 0.5) - 0.06) < 0.016 ? 255 : EMPTY]);
/** Thin twigs of a clipped hedge that has lost most of its leaves. */
const sprigs = ({ barks, leaf, many, k }) => Object.assign(async () => {
  const c = chances(k), px = 256, list = [];
  for (let i = 0; i < 46; i++) { const a = c() * 2 * PI, [x, y] = [px / 2 + (c() - 0.5) * 90, px / 2 + (c() - 0.5) * 90], l = 40 + c() * 70, b = a + (c() - 0.5) * 0.9, [mx, my] = [x + cos(a) * l * 0.55, y + sin(a) * l * 0.55]; list.push(`<path d="M${x.toFixed(1)} ${y.toFixed(1)}L${mx.toFixed(1)} ${my.toFixed(1)}L${(mx + cos(b) * l * 0.5).toFixed(1)} ${(my + sin(b) * l * 0.5).toFixed(1)}" fill="none" stroke="${barks[i % barks.length]}" stroke-width="${(1.6 + c() * 2.2).toFixed(1)}"/>`); }
  for (let i = 0; i < many; i++) { const a = c() * 2 * PI, r = sqrt(c()) * 104, l = 9 + c() * 8; list.push(`<ellipse cx="${(px / 2 + r * cos(a)).toFixed(1)}" cy="${(px / 2 + r * sin(a)).toFixed(1)}" rx="${l.toFixed(1)}" ry="${(l * 0.5).toFixed(1)}" transform="rotate(${(c() * 180).toFixed(0)} ${(px / 2 + r * cos(a)).toFixed(1)} ${(px / 2 + r * sin(a)).toFixed(1)})" fill="${tone(leaf[floor(c() * leaf.length)], 0.75 + c() * 0.45)}"/>`); }
  return fromSvg(px, px, `<rect width="${px}" height="${px}" fill="${barks[0]}" fill-opacity="${EMPTY / 255}"/>${list.join("")}`)();
}, { cutout: true });

export const GARDEN = [
  slabs(["#564f49", "#4e4742", "#5d554e", "#534c46"], { lichen: 0.3, joint: 0.35, k: 3 }), slabs(["#6f6861", "#67605a", "#787068", "#6c655e"], { joint: 0.5, k: 13 }),
  pieces({ colors: ["#cfc6b2", "#e0d8c6", "#b8ad97", "#d8cdb6", "#a79c88"], dark: "#6f675a", n: 24, k: 5 }),
  thicket({ barks: ["#6a4a34", "#5a3e2c"], leaf: ["#8a5230", "#9c6238", "#74432a", "#a56c40", "#6a3d28"], dark: "#2e1d14", many: 2600, k: 12 }),
  thicket({ barks: ["#6f5d45", "#5c4c38", "#84705a", "#4e4232"], leaf: ["#6a7236", "#7c8040", "#565f2c", "#8b8a4c"], dark: "#26221a", many: 1500, k: 25 }),
  sprigs({ barks: ["#6d5a42", "#5a4a36", "#7d6a50", "#4e4230"], leaf: ["#77803a", "#8d9142", "#636f30", "#a09a4c"], many: 62, k: 8 }),
  twigs({ tones: ["#8a5230", "#9c6238", "#74432a", "#ad7444"], dark: "#4a2c1c", count: 170, long: 34, thin: 0.6, k: 5 }),
  twigs({ tones: ["#4a5f2f", "#566c34", "#3d5128", "#6a7638"], dark: "#263318", count: 300, long: 24, thin: 0.3, k: 14 }),
  twigs({ tones: ["#4f6a31", "#5d7838", "#415827", "#4d6830", "#56702f", "#66803c", "#a9742c"], dark: "#26331a", count: 230, long: 26, thin: 0.75, k: 17 }),
  twigs({ tones: ["#7d4a2e", "#8f5a38", "#643828", "#a27c44", "#7c7c3a", "#6f4230"], dark: "#38231a", count: 260, long: 24, thin: 0.8, k: 21 }),
  Object.assign(mat(), { repeats: true, cutout: true }),
  tuft(256, 384, 90, 16, 7, ["#8f8a4e", "#545c2a", "#ab9a78"], 1.25), tuft(256, 384, 30, 0, 11, ["#9a3c28", "#5c261e", "#a84c34"], 1.1),
  twigs({ tones: ["#a24a72", "#b9628a", "#8a3c5e", "#c98aa0"], dark: "#4c2738", count: 240, long: 20, thin: 0.35, k: 31 }),
  grass(), twigs({ tones: ["#b5432a", "#cf7a2c", "#98301f", "#d79a3a"], dark: "#6a2c1a", count: 9, long: 62, thin: 0.55, k: 6 }),
];
const flat = (picture, size, usual, color = "#ffffff") => ({ kind: 12, color, picture, size, flat: usual, under: 7 }), cards = (picture, usual, color = "#ffffff") => ({ kind: 11, color, picture, flat: usual, under: 7 }), dull = (color) => ({ kind: 7, color }), paint = (color) => ({ kind: 4, color });
const L = {
  terrace: flat(0, [1.68, 1.68], "#4b4a48"), drive: flat(1, [1.68, 1.68], "#585654"), gravel: flat(2, [1.1, 1.1], "#c4bba7", "#fff2e0"), black: flat(2, [1.1, 1.1], "#3b3a39", "#4c4b4d"), lawn: flat(14, [2.6, 2.6], "#4d6629"), soil: flat(2, [1.4, 1.4], "#46382b", "#5c4838"),
  hedge: flat(4, [1, 1], "#55502f"), beech: flat(3, [1, 1], "#6d4429"), thuja: { kind: 7, color: "#3f4f26" },
  sprig: cards(5, "#5f5832", "#d2ccc0"), brown: cards(6, "#7d4c2e"), scale: cards(7, "#465c28", "#a2ab90"), thin: { ...cards(5, "#6d5f40", "#bfa98e"), size: [0.75, 0.75] }, silver: cards(5, "#74785c", "#e2e8dc"), green: cards(8, "#5a7a34"), rust: cards(9, "#87552f"), wires: { kind: 11, color: "#3d4347", picture: 10, size: [0.5, 0.4], flat: "#3d4347", under: 5 }, pampas: cards(11, "#938b52"), dogwood: cards(12, "#8a3a28"), heather: cards(13, "#9a4a6c"), fall: cards(15, "#b0552c"),
  post: paint("#363c40"), board: paint("#464f57"), wood: dull("#8a5f35"), log: dull("#7a6e55"), concrete: { kind: 1, color: "#77746b" }, pale: { kind: 1, color: "#8f8776" }, iron: dull("#4a3b33"), dark: dull("#1f1f1f"), pot: paint("#4b5157"), planter: paint("#6a7075"), red: paint("#b02a28"), moss: dull("#77803a"), lamp: { kind: 9, color: "#eef0ea" },
  mossy: dull("#5f5d41"), bark: dull("#5b5040"), trunk: dull("#6e6555"), twig: dull("#5d4a3c"), reddish: dull("#7a4a40"),
};
/** The grid of the house, with the garden as level as it is up to its fences. The map has a height every 2 meters, so its own edge begins a little before them. */
const LEVEL = 97.3, H = Object.assign((p) => HOUSE(p), HOUSE, { ground: (p) => max(HOUSE.ground(p), LEVEL) });
/** The height of the lawn at a spot in meters above the sea, and `h` above it. */
const on = (p, h = 0) => H.ground(p) + h, rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

// ---- Plants ----

/** A hedge between [x0, x1, y0, y1] that has kept some of its leaves. */
const clipped = (P, box, tall, k, { core = L.hedge, leaf = L.sprig, many = 11, size = 0.3 } = {}) => hedge(P, H, core, leaf, box, tall, { k, many, size });
/** Low plants that cover a bed, as mounds of leaves around `spots` of [x, y, radius, height]. In a pot they begin at `low`. */
function mounds(P, look, spots, k, { many = 26, size = 0.26 } = {}) { const c = chances(k); for (const [x, y, r, h, low = 0.04] of spots) leaves(P, H, look, ceil((P.phone ? many / 3 : many) * r * r * 3), P.phone ? size * 1.6 : size, c, () => { const a = c() * 2 * PI, d = sqrt(c()), t = cos((d * PI) / 2); return { at: [x + r * d * cos(a), y + r * d * sin(a), on([x, y], low + h * t)], n: [cos(a) * d * 0.8, sin(a) * d * 0.8, 1] }; }); }
/** Tall stems from one root: `n` upright pictures through the same spot. */
function stems(P, look, [x, y], wide, tall, k, n = P.phone ? 2 : 4) { for (let i = 0; i < n; i++) { const G = around(H, [x, y], (i * 180) / n + k * 23), z = on([x, y], -0.04); for (const s of [-1, 1]) P.wall(G, [-s * wide, 0], [s * wide, 0]).pane(look, 0, wide * 2, z, z + tall * (0.86 + ((i * 7 + k * 3) % 4) * 0.045), 0, { part: [0, 0, 1, 1] }); } }
/**
 * A bare branch from `at` along `way`, `long` meters, which forks into shorter ones `deep` more times. It gives back the ends of its last twigs.
 * `rise` bends it upward, `wild` is how far the forks spread, and `flat` keeps it near a level, as trees grow that are trained to a roof.
 */
function branch(P, look, at, way, long, thick, deep, c, { rise = 0.1, wild = 0.7, forks = 3, flat = 0 } = {}) {
  const l = hypot(...way), d = way.map((v) => v / l), bend = d.map((v, j) => v + (c() - 0.5) * 0.35 + (j === 2 ? rise : 0)), mid = at.map((v, j) => v + d[j] * long * 0.5), k = hypot(...bend), end = mid.map((v, j) => v + (bend[j] / k) * long * 0.5);
  P.rod(H, look, [at, mid, end], [thick, thick * 0.82, thick * 0.62], { sides: thick > 0.03 ? 6 : P.phone ? 3 : thick > 0.012 ? 4 : 3, ends: false });
  if (!deep) return [end];
  return Array.from({ length: forks }, (_, i) => { const from = i ? mid.map((v, j) => v + (end[j] - v) * (i / forks)) : end, next = bend.map((v, j) => v / k + (c() - 0.5) * 2 * wild * (j === 2 && flat ? 1 - flat : 1)); return branch(P, look, from, next, long * (0.55 + c() * 0.25), thick * 0.6, deep - 1, c, { rise, wild, forks, flat }); }).flat();
}
/** A young sweet gum with a round crown on a straight stem, held by posts. A few of its red leaves are left. */
function gum(P, [x, y], k, posts) {
  if (P.light) return;
  const c = chances(k * 131 + 5), z = on([x, y]), top = [x, y, z + 1.9]; P.rod(H, L.trunk, [[x, y, z - 0.1], [x + 0.02, y, z + 1], top], [0.055, 0.05, 0.045], { ends: false });
  const n = P.phone ? 7 : 10, ends = Array.from({ length: n }, (_, i) => { const a = i * 2.39996 + k, up = 0.25 + 1.5 * (i / n); return branch(P, L.twig, [x, y, z + 1.75 + 0.25 * (i / n)], [cos(a), sin(a), up], 0.75, 0.024, P.phone ? 1 : 3, c, { wild: 0.75, rise: 0.12 }); }).flat();
  leaves(P, H, L.fall, P.phone ? 20 : 110, P.phone ? 0.3 : 0.2, c, () => { const e = ends[floor(c() * ends.length)]; return { at: e, n: [e[0] - x, e[1] - y, 0.4] }; });
  for (const [u, v] of posts) P.rod(H, L.log, [[x + u, y + v, z - 0.1], [x + u, y + v, z + 1.55]], 0.035, { sides: P.phone ? 5 : 8 });
  if (posts.length > 1) posts.forEach(([u, v], i) => { const [s, t] = posts[(i + 1) % posts.length]; P.rod(H, L.log, [[x + u, y + v, z + 1.45], [x + s, y + t, z + 1.45]], 0.025, { sides: 5 }); });
}
/** A plane tree that is trained to a flat roof and cut back every year, so its branches end in thick knuckles with short new shoots. */
function roofTree(P, [x, y], k) {
  if (P.light) return;
  const c = chances(k * 211 + 9), z = on([x, y]), top = z + 2.12, lean = (c() - 0.5) * 0.08; P.rod(H, L.mossy, [[x, y, z - 0.1], [x + lean, y, z + 0.6], [x - lean, y, z + 1.4], [x, y, top]], [0.12, 0.098, 0.09, 0.105], { sides: P.phone ? 7 : 12, ends: false });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 2 * PI + k, reach = 0.75 + 0.95 * abs(cos(a)); let at = [x, y, top - 0.06], thick = 0.058; const steps = P.phone ? 2 : 4;
    for (let s = 0; s < steps; s++) {
      const turn = a + (c() - 0.5) * 0.9, next = [at[0] + (cos(turn) * reach) / steps, at[1] + (sin(turn) * reach * 0.75) / steps, at[2] + (s ? (c() - 0.45) * 0.14 : 0.1)];
      P.rod(H, s ? L.bark : L.mossy, [at, next], [thick, thick * 0.78], { sides: P.phone ? 4 : 6, ends: s === steps - 1 }); at = next; thick *= 0.78;
      for (let q = 0; q < (P.phone ? 1 : 3); q++) branch(P, L.bark, at, [cos(turn) + (c() - 0.5) * 1.8, sin(turn) + (c() - 0.5) * 1.8, 0.25 + c() * 1.1], 0.17 + c() * 0.22, thick * 0.62, P.phone ? 0 : 1, c, { forks: 2, wild: 0.8 });
    }
  }
}

// ---- Things ----

/** A fence of steel mats between posts from `a` to `b`, with a board of concrete at its foot. */
function mats(P, a, b, tall, { foot = 0.18, every = 2.5 } = {}) {
  if (P.light) return; const z = on(a), n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / every)), at = (t) => [0, 1].map((j) => a[j] + (b[j] - a[j]) * t);
  for (const [p, q] of [[a, b], [b, a]]) { const f = P.wall(H, p, q); f.pane(L.wires, 0, f.long, z + foot, z + tall, 0.012); }
  const f = P.wall(H, a, b); if (foot) f.box(L.concrete, 0, f.long, z - 0.6, z + foot, -0.03, 0.03, { skip: "b" });
  for (let i = 0; i <= n; i++) { const [x, y] = at(i / n); P.block(H, L.post, x - 0.03, x + 0.03, y - 0.03, y + 0.03, z - 0.1, z + tall + 0.05); }
}
/** Dark boards between posts that hide what lies behind them. */
function screen(P, a, b, tall, look, { board = 0.145, every = 1.8 } = {}) {
  const z = on(a), f = P.wall(H, a, b), n = max(1, round(f.long / every)); if (P.light) return;
  if (P.phone) f.box(look, 0, f.long, z, z + tall, -0.02, 0.02, { skip: "b" });
  else for (let h = 0.03, i = 0; h + board <= tall + 0.01; h += board, i++) f.box(look, 0, f.long, z + h, z + h + board - 0.012, -0.018, 0.018, { skip: "b", tint: tone(look.color, 0.92 + 0.16 * hash(i, 3)) });
  for (let i = 0; i <= n; i++) f.box(L.post, (f.long * i) / n - 0.04, (f.long * i) / n + 0.04, z - 0.1, z + tall + 0.04, -0.045, 0.045, { skip: "b" });
}
/** A swing's frame of round and square timber without its seats. */
function swing(P, [x0, x1], [y0, y1]) {
  if (P.light) return; const z = on([x0, y0]), y = (y0 + y1) / 2, top = z + 2.2, o = { sides: P.phone ? 4 : 4 };
  for (const x of [x0, x1]) { for (const e of [y0, y1]) P.rod(H, L.wood, [[x, e, z - 0.05], [x, y + (e - y) * 0.09, top + 0.02]], 0.062, o); P.rod(H, L.wood, [[x, y0 + 0.26, z + 0.8], [x, y1 - 0.26, z + 0.8]], 0.05, o); P.rod(H, L.wood, [[x, y - 0.2, top - 0.35], [x, y + 0.2, top - 0.35]], 0.05, o); P.rod(H, L.wood, [[x, y, top - 0.5], [x + (x === x0 ? 0.42 : -0.42), y, top]], 0.045, o); }
  P.rod(H, L.wood, [[x0 - 0.16, y, top + 0.05], [x1 + 0.16, y, top + 0.05]], 0.07, o); if (!P.phone) for (const t of [0.24, 0.42, 0.6, 0.78]) P.rod(H, L.post, [[x0 + (x1 - x0) * t, y, top], [x0 + (x1 - x0) * t, y, top - 0.12]], 0.01, { sides: 4 });
}
/** A square planter that widens upward, with heather. */
function planter(P, spot, k, { r = 0.2, tall = 0.42, look = L.planter } = {}) { if (P.light) return; const z = on(spot), G = around(H, spot, 20 * k), at = (s, h) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => G([a * s, b * s, h])), [low, high] = [at(r * 0.72, z), at(r, z + tall)]; low.forEach((p, i) => P.quad(look, [p, low[(i + 1) % 4], high[(i + 1) % 4], high[i]])); P.quad(L.soil, at(r * 0.92, z + tall - 0.03)); mounds(P, L.heather, [[...spot, r * 1.05, 0.14, tall - 0.02]], k * 7 + 2, { many: 260, size: 0.2 }); }
/** A house for birds on a post. */
function birdhouse(P, [x, y], tall, wall, roof) { if (P.light) return; const z = on([x, y]); P.block(H, L.log, x - 0.025, x + 0.025, y - 0.025, y + 0.025, z - 0.1, z + tall); P.block(H, wall, x - 0.07, x + 0.07, y - 0.06, y + 0.06, z + tall, z + tall + 0.24, { under: wall }); for (const s of [-1, 1]) P.quad(roof, [[x - s * 0.1, y - s * 0.1, z + tall + 0.21], [x + s * 0.1, y - s * 0.1, z + tall + 0.21], [x + s * 0.1, y, z + tall + 0.31], [x - s * 0.1, y, z + tall + 0.31]].map(H)); if (!P.phone) P.rod(H, L.dark, [[x, y + 0.059, z + tall + 0.14], [x, y + 0.063, z + tall + 0.14]], 0.018, { sides: 8 }); }
/** A round cover of cast iron with concrete in its middle. */
function lid(P, spot) { if (P.light) return; const z = on(spot, 0.055), T = (look, list) => P.turned(H, look, spot, list, { sides: P.phone ? 12 : 32 }); T(L.iron, [[0.4, z - 0.02], [0.4, z], [0.27, z]]); T(L.pale, [[0.27, z - 0.004], [0.27, z + 0.003], [0, z + 0.003]]); if (!P.phone) for (let i = 0; i < 20; i++) { const a = (i / 20) * 2 * PI, G = around(H, [spot[0] + 0.33 * cos(a), spot[1] + 0.33 * sin(a)], (a * 180) / PI); P.block(G, L.dark, -0.03, 0.03, -0.018, 0.018, z - 0.01, z + 0.003, { sides: false }); } }

// ---- The garden ----

function paving(P) {
  // Everything lies 4 cm over the ground, on the level of the house's floor outside.
  const lay = (look, ring, lift = 0.04) => pave(P, H, look, ring, lift, { up: H.ground }), edge = (x0, x1, y0, y1, h = 0.07, look = L.concrete) => P.block(H, look, x0, x1, y0, y1, on([x0, y0], -0.15), on([x0, y0], h));
  lay(L.lawn, rect(-12, 11.1, -6.4, 12.95), 0.015);
  lay(L.terrace, [[-4.9, -1.42], [5, -1.42], [5, -3.65], [8.95, -3.65], [8.95, -1.42], [11.3, -1.42], [11.3, 0], [-0.14, 0], [-0.14, 8.95], [10.6, 8.95], [10.6, 9.3], [18, 9.3], [18, 12.9], [10.4, 12.9], [10.4, 10.13], [-1.36, 10.13], [-1.36, 3.62], [-4.9, 3.62]]);
  for (const ring of [[[-3.62, 3.62], [-3.38, 3.62], [-3.38, 5.98], [-3.62, 5.98]], [[-3.38, 5.77], [-1.36, 5.77], [-1.36, 5.98], [-3.38, 5.98]]]) lay(L.terrace, ring);
  // Gravel along the walls keeps the rain off the plaster.
  lay(L.black, rect(-0.14, 0, 0, 8.95)); lay(L.black, rect(0, 10.6, 8.8, 8.95)); lay(L.black, rect(10.6, 12.7, 8.8, 9.3));
  lay(L.drive, [[11.3, -1.42], [12.95, -1.42], [12.95, -6.6], [16.22, -6.6], [16.22, -1.9], [18, -1.9], [18, 3.46], [16.12, 3.46], [16.12, 9.85], [12.99, 9.85], [12.99, 3.46], [11.46, 3.46], [11.46, 0], [11.3, 0]], 0.042);
  lay(L.drive, rect(12, 17.4, -13.92, -6.7), 0.042); lay(L.dark, rect(12, 17.4, -6.7, -6.6), 0.03);
  // Beds, and the gravel in both corners of the lawn.
  lay(L.black, rect(-3.38, -1.36, 3.62, 5.77), 0.03); lay(L.soil, rect(11.86, 12.95, -6.6, -1.42), 0.05); lay(L.soil, [[16.3, -6.6], [17.8, -6.6], [17.8, -1.9], [16.3, -1.9]], 0.05); lay(L.soil, rect(17.4, 18.9, -13.9, -6.6), 0.03); lay(L.soil, rect(-12, -10.75, -1, 10.6), 0.03); lay(L.soil, rect(-9, 10.4, 12.06, 12.95), 0.03);
  lay(L.gravel, rect(-12, -9.6, 10.6, 12.95), 0.035); lay(L.gravel, [[-11.05, -5.95], ...Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * (PI / 2); return [-11.05 + 4 * cos(a), -5.95 + 3.6 * sin(a)]; })], 0.035);
  if (P.phone) return;
  edge(11.74, 11.84, -6.6, -1.42, 0.2); edge(12.9, 12.96, -6.6, -1.42, 0.06, L.pale); edge(16.22, 16.3, -6.6, -1.9, 0.06, L.pale); edge(12, 17.4, -14.06, -13.92, 0.06, L.pale); edge(17.4, 17.46, -13.92, -6.6, 0.06, L.pale); edge(11.92, 12, -13.92, -6.6, 0.08); edge(2, 10.4, 12, 12.06, 0.07); edge(10.4, 17.4, 12.9, 13, 0.12, L.log);
}
/** Everything that grows on the west side and behind the house. */
function lawn(P) {
  clipped(P, [-11.95, 11.2, -6.85, -5.95], 2, 1); clipped(P, [10.7, 11.55, -5.95, -1.45], 2, 2); clipped(P, [-11.95, -11.05, -5.95, -1.1], 2, 3);
  if (P.light) return;
  // West: mats toward the field, with dogwood and pampas grass in front of them.
  mats(P, [-12, 10.3], [-12, -1.1], 1.2); stems(P, L.pampas, [-11.3, -0.45], 0.8, 1.65, 1); stems(P, L.pampas, [-11.25, 9.7], 0.85, 1.75, 2); stems(P, L.dogwood, [-11.4, 3.1], 0.65, 1.55, 3); stems(P, L.dogwood, [-11.4, 4.75], 0.6, 1.6, 4); mounds(P, L.rust, [[-11.2, 8.1, 0.62, 0.62], [-11.3, 6.6, 0.3, 0.35]], 5, { many: 55 });
  // North: a thin hedge along the same kind of fence, and boards around the seat in the corner.
  mats(P, [9.8, 12.98], [-8.9, 12.98], 1.15); mats(P, [17.9, 13.1], [9.8, 13.1], 1.4); screen(P, [18.05, 13.1], [18.05, 10.1], 1.3, L.board, { board: 0.19 }); screen(P, [-12, 12.98], [-12, 10.35], 1.15, L.board); screen(P, [-8.95, 12.98], [-12, 12.98], 1.15, L.board);
  for (const y of [12.42, 12.72]) for (const s of [-1, 1]) { const f = P.wall(H, [s < 0 ? -8.7 : 9.7, y], [s < 0 ? 9.7 : -8.7, y]); f.pane(L.thin, 0, f.long, on([0, 12], 0), on([0, 12], 1.12), 0.02); }
  const c = chances(77); if (!P.phone) leaves(P, H, L.thin, 420, 0.36, c, () => { const s = c() < 0.75 ? -1 : 1; return { at: [-8.7 + c() * 18.4, 12.57 + s * 0.22, on([0, 12], 0.1 + c() * 1.08)], n: [0, s, 0.15] }; });
  swing(P, [-7.7, -5.3], [7.85, 9.35]);
  // The bed beside the terrace: brown leaves of last summer, two heathers and a small Japanese maple without leaves.
  const spots = Array.from({ length: 15 }, (_, i) => [-3.12 + (i % 4) * 0.52 + (hash(i, 1) - 0.5) * 0.2, 3.92 + floor(i / 4) * 0.48 + (hash(i, 2) - 0.5) * 0.16, 0.29 + hash(i, 3) * 0.08, 0.16 + hash(i, 4) * 0.1]).filter(([x, y]) => hypot(x + 3, y - 5.45) > 0.3 && hypot(x + 1.72, y - 4.15) > 0.22);
  mounds(P, L.rust, spots, 9, { many: 62, size: 0.24 }); mounds(P, L.heather, [[-2.2, 5.42, 0.22, 0.28], [-1.68, 4.12, 0.24, 0.3]], 10, { many: 190, size: 0.2 });
  const m = chances(41), root = [-2.45, 4.86, on([-2.45, 4.86], 0)]; for (const [i, way] of [[0.25, 0.15, 1], [-0.3, 0.2, 1], [0.1, -0.3, 1], [0.7, -0.35, 0.9], [-0.1, 0.55, 0.9]].entries()) branch(P, L.reddish, root, way, 0.92 - i * 0.05, 0.016, P.phone ? 1 : 3, m, { forks: 3, wild: 0.6, rise: 0.1 });
  P.block(H, L.planter, -3.02, -2.9, 4.3, 4.42, on([-3, 4.3]), on([-3, 4.3], 0.34)); P.block(H, L.lamp, -3.005, -2.915, 4.294, 4.3, on([-3, 4.3], 0.22), on([-3, 4.3], 0.31), { cap: null });
  // Three plane trees form a roof beside the terrace. A cane between them leads their branches.
  for (const [i, x] of [0.5, -3, -6].entries()) roofTree(P, [x, -2.8], i + 1); P.rod(H, L.log, [[-6, -2.8, on([-6, -2.8], 2.33)], [0.5, -2.8, on([0.5, -2.8], 2.33)]], 0.014, { sides: 4 });
  birdhouse(P, [-3.16, -2.72], 1.42, L.log, L.bark); birdhouse(P, [-6.18, -2.72], 1.5, L.red, L.moss); planter(P, [-7.9, -5.2], 1); planter(P, [-10.1, -3.3], 2); if (!P.phone) for (const [x, y] of [[-9.2, -4.5], [-8.7, -4.62], [-8.2, -4.55]]) P.block(H, L.concrete, x - 0.2, x + 0.2, y - 0.2, y + 0.2, on([x, y]), on([x, y], 0.055));
  P.turned(H, L.pot, [-4.55, -1.1], [[0.1, on([-4.5, -1.1], 0.04)], [0.17, on([-4.5, -1.1], 0.35)], [0.2, on([-4.5, -1.1], 0.62)], [0.18, on([-4.5, -1.1], 0.62)], [0, on([-4.5, -1.1], 0.58)]]); mounds(P, L.rust, [[-4.55, -1.1, 0.24, 0.32, 0.58]], 14, { many: 130, size: 0.2 });
}
/** The front of the plot: the driveway with a bed at each side, and what stands between it and the next house. */
function front(P) {
  clipped(P, [11.05, 11.85, -14.3, -6.95], 1.15, 4, { core: L.beech, leaf: L.brown, many: 16, size: 0.22 });
  // Thujas on a low wall, and a fence with gray strips beside the way to the store.
  for (let i = 0; i < 9; i++) { const [x, y] = [18.35, -2.35 - i * 0.78]; if (P.light) { if (!i) P.block(H, L.thuja, 17.95, 18.75, -9, -2, on([x, -5], -0.1), on([x, -5], 2.3)); } else evergreen(P, H, [x, y], 0.4, 2.1 + hash(i, 5) * 0.3, L.scale, { k: i + 20 }); }
  if (P.light) return;
  for (let i = 0; i < (P.phone ? 1 : 25); i++) { const [a, b] = P.phone ? [-9.1, 3.4] : [-9.1 + i * 0.5, -8.61 + i * 0.5]; P.block(H, L.concrete, 17.8, 17.92, a, b, on([17.3, -4], -0.2), on([17.3, -4], 0.44), { tint: tone(L.concrete.color, 0.9 + hash(i, 9) * 0.14) }); }
  screen(P, [17.98, 3.4], [17.98, -1.95], 1.85, { ...L.board, color: "#59636d" }, { board: 0.19, every: 2.5 }); if (!P.phone) { const f = P.wall(H, [17.95, 3.4], [17.95, -1.95]); f.pane({ ...L.wires, color: "#474f57" }, 0, f.long, on([17.3, 0], 0.44), on([17.3, 0], 1.85), 0.03); }
  gum(P, [16.95, -3.4], 1, [[-0.28, -0.22], [0.28, -0.22], [0, 0.3]]); gum(P, [16.95, -5.3], 2, [[0.16, 0]]);
  const spots = (x0, x1, y0, y1, n, k) => Array.from({ length: n }, (_, i) => [x0 + hash(i, k) * (x1 - x0), y0 + ((i + hash(i, k + 1)) / n) * (y1 - y0), 0.3, 0.07 + hash(i, k + 2) * 0.1]);
  mounds(P, L.green, spots(16.6, 17.55, -6.4, -2.2, 26, 1), 21); mounds(P, L.green, spots(12.1, 12.7, -6.4, -1.7, 24, 4), 22); mounds(P, L.rust, [...spots(16.6, 17.6, -5.6, -2.4, 9, 7), ...spots(12.1, 12.75, -5.8, -2, 5, 8)].map(([x, y, r]) => [x, y, r, 0.05]), 23, { many: 9, size: 0.2 });
  mounds(P, L.rust, [[12.15, -2.1, 0.3, 0.5], [12.2, -3.3, 0.34, 0.68], [12.15, -4.4, 0.32, 0.6], [17.1, -2.5, 0.42, 0.42]], 24, { many: 42 });
  mounds(P, L.silver, spots(17.85, 18.6, -13.7, -6.9, 17, 11).map(([x, y, r, h]) => [x, y, r + 0.16, 0.32 + h * 1.6]), 25, { many: 46, size: 0.3 });
  // The gate into the garden, covers of the drain, and the planter beside the front door.
  mats(P, [11.33, -1.38], [11.33, -0.12], 1.02, { foot: 0 }); for (const h of [0.06, 1]) P.rod(H, L.post, [[11.33, -1.38, on([11.3, -1], h)], [11.33, -0.12, on([11.3, -1], h)]], 0.022, { sides: 4 });
  gully(P, H, [12.75, -6.78], L.iron, L.dark); lid(P, [12.75, -12.9]); lid(P, [15.1, -13.1]);
  planter(P, [13.22, 3.2], 0, { r: 0.17, tall: 0.62, look: L.pot });
}
/** Draws all of it. From far away only what is tall shows. */
export function garden(m, light, phone) { const P = pen(m, { phone, light }); if (!light) paving(P); lawn(P); front(P); }
