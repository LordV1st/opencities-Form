// What stands around the padel hall of the Motions Racket Club in Oelde: the retaining wall with its fence, the gravel and paving behind it, the lower parking lot, stands for bicycles, containers, lamps, and two padel courts in the open.
// Everything is on the grid of oelde-padelhalle-kit.mjs. Spots come from the state's aerial photo of March 2026 and from photos of December 2026 whose cameras were worked out.
import { grid, pavers, pen, relief, rgb, smooth } from "./oelde-rathaus-kit.mjs";
import { clear, cloud, EMPTY, fromSvg, hash, painted } from "./oelde-park-kit.mjs";
import { long } from "./oelde-marienhospital-kit.mjs";
import { around, edging, gully, pave, pieces } from "./oelde-rathaus-things.mjs";
import { plain, S, STEP, wilson, ZERO } from "./oelde-padelhalle-kit.mjs";
import { rect } from "./oelde-tools.mjs";

const { abs, atan2, floor, hypot, max, min, PI } = Math;

// ---- Where things are ----

/** The front of the retaining wall from its northern to its southern end, and the short piece around the corner. Where the wall ends, a curb goes on to `CURB`. */
const [NORTH, SOUTH, CORNER, CURB] = [[4.3, 21], [-6.6, -12.5], [9.7, 19.4], [-9.28, -17]], WALL = hypot(SOUTH[0] - NORTH[0], SOUTH[1] - NORTH[1]), WAY = [(SOUTH[0] - NORTH[0]) / WALL, (SOUTH[1] - NORTH[1]) / WALL];
/** The spot `s` meters along the wall from its northern end, and `back` meters behind its front. */
const beside = (s, back = 0) => [NORTH[0] + WAY[0] * s - WAY[1] * back, NORTH[1] + WAY[1] * s + WAY[0] * back];
/** The upper edge of the wall, and how high its fence is. */
const TOP = -0.4, FENCE = 1.05;
/** Both courts, as the corner with the smallest x and y. Each is 10 by 20 meters, and `FLOOR` is how high they lie. */
const COURTS = [[38.8, 4.4], [52.1, 4.4]], WIDE = 10, FAR = 20, FLOOR = -0.14;
/** The way into each court through both of its sides, below the frame. */
export const DOORS = COURTS.flatMap(([x, y]) => [[x - 1, x + 0.7], [x + WIDE + 1, x + WIDE - 0.7]].map(([a, b]) => [[a, y + FAR / 2], [b, y + FAR / 2]]));
/** Where the lamps stand along the wall, and the masts beside the courts. They shine from `lamps` in extras/padelhalle-oelde.json, so move them there too. */
const LAMPS = [10.41, 19.49], MASTS = COURTS.flatMap(([x, y]) => [x - 0.5, x + WIDE + 0.5].flatMap((u) => [y + 4.5, y + 15.5].map((v) => [u, v])));
/** The degrees on the grid of a line across the wall. */
const ACROSS = (atan2(WAY[0], -WAY[1]) * 180) / PI;

// ---- Surfaces ----

/** Asphalt grit, dark and rolled flat, with a few light stones in it. */
const grit = () => { const fine = grid(512, (u, v) => cloud(u, v, 150, 3, 2)), wide = grid(128, (u, v) => cloud(u, v, 4, 9, 4)); return relief(256, 256, (u, v, i, j) => { const g = fine(u, v), one = hash(i, j, 4), light = one > 0.985 ? 0.75 : one > 0.95 ? 0.22 : 0; return [...rgb("#4a4c4f").map((c, k) => { const own = c * (0.72 + g * 0.5) * (0.88 + wide(u, v) * 0.26); return own + ([176, 172, 164][k] - own) * light; }), 0.3 + g * 0.6]; }); };
/** Blocks of light concrete, each a meter wide, with brown and green traces of water below their upper edge and above the ground. */
const blocks = () => {
  const fine = grid(256, (u, v) => cloud(u, v, 90, 7, 2)), wide = grid(128, (u, v) => cloud(u, v, 6, 13, 4)), run = grid(256, (u, v) => cloud(u, v * 0.06, 60, 21, 3));
  return relief(1024, 256, (u, v) => {
    const x = u * 4, i = floor(x), f = x - i, joint = smooth(0.006, 0.014, min(f, 1 - f)), g = fine((u * 4) % 1, v) - 0.5, wet = smooth(0.42, 0.75, run(u, v) + (0.35 - v) * 0.4) * 0.5 + smooth(0.62, 1, v + (wide(u, v) - 0.5) * 0.5) * 0.45, own = 0.94 + hash(i, 5) * 0.1;
    return [...rgb("#cdbf97").map((c, k) => (c * own * (1 - wet * [0.36, 0.34, 0.46][k]) + g * 24 + (wide(v, u) - 0.5) * 16) * (0.35 + 0.65 * joint)), 0.2 + joint * 0.6 + g * 0.2];
  });
};
/** A meadow in winter. */
const grass = () => { const fine = grid(256, (u, v) => cloud(u, v, 100, 15, 2)), wide = grid(128, (u, v) => cloud(u, v, 6, 31, 4)); return relief(256, 256, (u, v) => { const g = fine(u, v) - 0.5, dry = smooth(0.35, 0.8, wide(u, v)) * 0.45; return [...rgb("#66754a").map((c, k) => (c + ([139, 131, 92][k] - c) * dry) * (1 + g * 0.8)), 0.5 + g]; }); };
/** Blue artificial grass with a little sand in it. */
const turf = () => { const fine = grid(256, (u, v) => cloud(u, v, 110, 5, 2)), wide = grid(128, (u, v) => cloud(u, v, 5, 11, 4)); return relief(256, 256, (u, v) => { const g = fine(u, v) - 0.5, sand = smooth(0.4, 0.8, wide(u, v)) * 0.16; return [...rgb("#2d62a6").map((c, k) => c + g * 34 + ([188, 176, 150][k] - c) * sand), 0.5 + g * 0.5]; }); };
/** Welded wires, white, so that each fence gives them its own color: narrow ones like the mats of a fence, and squares like the ones around a court. */
const wires = (across, up, thin) => { const on = (t, n) => abs(((t * n) % 1) - 0.5) / n > 0.5 / n - thin; return Object.assign(painted(256, 256, (u, v) => [255, 255, 255, on(u, across) || on(v, up) ? 255 : EMPTY]), { cutout: true }); };
/** A tall sheet of glass: only its edges and a few reflections show. */
const glass = () => clear(192, 288, "#aebcc4", `<g transform="scale(.75)"><path d="M0 0H256V384H0Z" fill="none" stroke="#9fb1ba" stroke-width="7"/>${[[96, 170], [112, 180]].map(([a, b]) => `<path d="M${a} 330L${b} 60" stroke="#c3d0d6" stroke-width="2"/>`).join("")}<path d="M10 14h12M234 14h12M10 370h12M234 370h12M10 192h12M234 192h12" stroke="#17191b" stroke-width="12"/></g>`);
/** The name of a maker of rackets on dark cloth. */
const cloth = () => fromSvg(512, 256, `<rect width="512" height="256" fill="#1b1c1f"/>${wilson(96, 158, 320)}`);
/** The net of a court. */
const net = () => clear(256, 128, "#24262a", `<path d="${Array.from({ length: 32 }, (_, i) => `M${i * 8 + 4} 0V128`).join("")}${Array.from({ length: 16 }, (_, i) => `M0 ${i * 8 + 4}H256`).join("")}" stroke="#1c1e21" stroke-width="1.7"/>`);

/** Large slabs of light concrete. */
const slabs = () => pavers({ colors: ["#c4c0b7", "#cbc7bf", "#bcb8af"], joint: "#918c83", across: 3, rows: 3, k: 57, gap: 0.014 });
const chips = pieces({ colors: ["#686c72", "#7a7f85", "#575b61", "#8d9197", "#494d52", "#70747a"], dark: "#26282b", n: 22, gap: 0.3, k: 25 });
/** The pictures of the open yard, and those of what stops people: the wall, the fence and the courts. */
export const GROUND = [plain(), chips, grit(), pavers({ colors: ["#8d857c", "#958c82", "#857d75", "#9a9187", "#7f7871", "#8a8178"], joint: "#5c564f", across: 8, rows: 16, k: 47, gap: 0.05 }), slabs(), grass()];
export const SOLID = [plain(), blocks(), wires(8, 2, 0.0105), wires(10, 10, 0.0064), glass(), cloth(), net(), turf(), slabs()];

const textured = (picture, size, flat, under = 7) => ({ kind: 12, color: "#ffffff", picture, size, flat, under }), strip = (color, under = 4) => long(color, under, 0), paint = (color) => ({ kind: 4, color });
const L = {
  chips: textured(1, [0.8, 0.8], "#696d72"), grit: textured(2, [2, 2], "#4c4e51"), pavers: textured(3, [2, 2.667], "#89817a", 1), lot: { ...textured(3, [2, 2.667], "#85807c", 1), color: "#d5dbe2" }, slabs: textured(4, [1.5, 1.5], "#c2beb5", 1), grass: textured(5, [3, 3], "#6e7a4e"), turf: textured(7, [2, 2], "#33659f"), floor: textured(8, [1.5, 1.5], "#c2beb5", 1),
  line: strip("#e4e8ea", 7), curb: strip("#b8b2a5", 1), rust: strip("#6d4a37", 5), dark: strip("#33373c"), black: strip("#1d1f22"), mast: strip("#2c2f33"), iron: paint("#55585a"), night: { kind: 7, color: "#26282b" }, concrete: paint("#a5a196"), moss: { kind: 7, color: "#6f7a45" }, glow: { kind: 9, color: "#f7f4e6" },
  block: { kind: 12, color: "#ffffff", picture: 1, size: [4, 1.25], flat: "#bdb08a", under: 1 }, worn: strip("#a39a7d", 1), mats: { kind: 11, color: "#3b4046", picture: 2, size: [0.4, 0.4], flat: "#4a4f55", under: 5 }, cage: { kind: 11, color: "#26282b", picture: 3, size: [0.5, 0.5], flat: "#3a3d41", under: 5 }, glass: { kind: 11, color: "#ffffff", picture: 4, flat: "#a9b8c0", under: 8 }, cloth: { kind: 11, color: "#ffffff", picture: 5, flat: "#232427", under: 7 }, net: { kind: 11, color: "#ffffff", picture: 6, flat: "#2b2d30", under: 7 },
  bin: paint("#2b2e32"), lid: paint("#24272a"), rubber: { kind: 7, color: "#17181a" }, band: strip("#eef0ee", 7),
};

// ---- The open yard ----

/** How high a surface lies: a few centimeters over the ground, but behind the wall nowhere lower than `least`, so that it reaches the wall's upper edge. Past the wall's southern end that eases off. */
const height = (p, least = -9, lift = 0.04) => max(S.ground(p) + lift, least - 0.12 * max(0, (p[0] - SOUTH[0]) * WAY[0] + (p[1] - SOUTH[1]) * WAY[1]));
const lay = (P, look, ring, { least, lift, turn = 0 } = {}) => pave(P, S, look, ring, 0, { turn, up: (p) => height(p, least, lift) + ZERO });
/** A lamp at the wall: a dark post with a flat head that points into the parking lot. */
function lamp(P, s) {
  const spot = beside(s, 0.55), G = around(S, spot, 92), z = TOP - 0.08, tall = 2.5; if (P.light) return P.block(G, L.mast, -0.06, 0.06, -0.06, 0.06, z, z + tall);
  P.turned(S, L.mast, spot, [[0.055, z - 0.2], [0.05, z + tall - 0.16], [0.062, z + tall - 0.16], [0.062, z + tall + 0.03], [0, z + tall + 0.03]], { sides: P.phone ? 7 : 14 });
  // The head is thick at the post and thin at its tip.
  const f = P.wall(G, [0.03, 0.09], [0.58, 0.09]); f.solid(L.mast, [[0, z + tall - 0.12], [0.2, z + tall - 0.13], [0.55, z + tall - 0.075], [0.55, z + tall - 0.045], [0, z + tall]], -0.18, 0); const back = P.wall(G, [0.58, -0.09], [0.03, -0.09]); back.sheet(L.mast, [[0, z + tall - 0.075], [0.35, z + tall - 0.13], [0.55, z + tall - 0.12], [0.55, z + tall], [0, z + tall - 0.045]]);
  P.quad(L.glow, [[0.25, -0.07], [0.54, -0.07], [0.54, 0.07], [0.25, 0.07]].map(([x, y]) => G([x, y, z + tall - (x < 0.3 ? 0.129 : 0.082)])).reverse());
}
/** A light mast between the courts, six meters high, with a flat lamp to each side. */
function mast(P, x, y) {
  const z = FLOOR, high = 5.95; P.block(S, L.mast, x - 0.05, x + 0.05, y - 0.05, y + 0.05, z - 0.1, high); P.block(S, L.mast, x - 0.04, x + 0.04, y - 0.62, y + 0.62, high - 0.02, high + 0.05, { under: L.mast }); if (P.light) return;
  for (const s of [-1, 1]) { const [a, b] = [s * 0.22, s * 0.62].map((v) => y + v).sort((p, q) => p - q); P.block(S, L.mast, x - 0.17, x + 0.17, a, b, high - 0.05, high + 0.02, { cap: L.mast }); P.quad(L.glow, [[x - 0.15, a + 0.02], [x + 0.15, a + 0.02], [x + 0.15, b - 0.02], [x - 0.15, b - 0.02]].map(([u, v]) => S([u, v, high - 0.056])).reverse()); }
  P.block(S, L.iron, x - 0.13, x + 0.13, y - 0.13, y + 0.13, z - 0.05, z + 0.02);
}
/** The ring of concrete around a drain in front of the wall, with moss at its foot. */
function drain(P, spot) {
  const z = S.ground(spot), sides = P.phone ? 10 : 24; P.turned(S, L.moss, spot, [[0.66, z], [0.56, z + 0.07]], { sides }); P.turned(S, L.concrete, spot, [[0.54, z - 0.05], [0.54, z + 0.17], [0.38, z + 0.17]], { sides, soft: false }); P.turned(S, L.iron, spot, [[0.38, z + 0.165], [0, z + 0.165]], { sides, soft: false });
  if (!P.phone) P.turned(S, L.night, spot, [[0.36, z + 0.17], [0.33, z + 0.17]], { sides, soft: false });
}
/** Everything on the ground and all that is thin: people can walk here. */
export function yard(m, light, phone) {
  const P = pen(m, { light, phone }), out = 0.5, end = 22.5, rim = beside(29.95, 0.05);
  if (!light) {
    // The lower lot in front of the wall, the gravel behind it, and the paving before the gates.
    lay(P, L.grit, [beside(0, -0.02), beside(WALL, -0.02), CURB, [-9.9, -22], [-12.5, -28.6], [-15.6, -27.8], [-17.2, -22], [-16.9, -18.5], [-15.9, -15.8], [-14.8, -10], [-11.8, 0], [-8.5, 10], [-4.5, 20], [-1.6, 26], [2.6, 22.6]]);
    // Gravel lies where cars park along the wall, and the way in from the street is paved, up to a line across the lot.
    const gravel = beside(8, 0.1), line = [[7.3, 10.8], [12.3, 6.1], [14.2, out]];
    lay(P, L.chips, [gravel, rim, [-out, -7.5], [-out, out], ...line.toReversed()], { least: TOP - 0.08 });
    lay(P, L.lot, [beside(0.3, 0.1), gravel, ...line, [end, out], [end, 10.2], [20.5, 16.5], [16.4, 19.4], [9.8, 19.3]], { least: TOP - 0.08, turn: 45 });
    lay(P, L.grass, [[end, 10.2], [37.5, 9.3], [37.5, 19.9], [16.4, 19.9], [20.5, 16.5]]);
    lay(P, L.pavers, [rim, beside(WALL, 0.05), CURB, [-9.88, -22], [-12.5, -28.6], [-14.9, -39.6], [-7.9, -40.5], [-6.4, -35.4], [0.4, -37.3], [2.1, -30.3], [0.9, -30], [0.9, -7.5]], { least: TOP - 0.06, turn: 90 });
    // Where the wall ends, a curb holds the paving above the lower lot.
    const from = beside(WALL, 0.05), at = (k) => from.map((v, i) => v + (CURB[i] - v) * k), edge = (k, down) => { const p = at(k); return S([...p, height(p, TOP - 0.06) + 0.004 - down]); };
    for (let i = 0; i < 6; i++) P.quad(L.curb, [edge((i + 1) / 6, 0.6), edge(i / 6, 0.6), edge(i / 6, 0), edge((i + 1) / 6, 0)]);
    // The slabs around the corner of the hall lie level, higher than the gravel, and carry the porch.
    const ledge = [[end, -0.9], [end, out], [12.35, out], [12.35, 1.8], [10, 1.8], [10, out], [-out, out], [-out, -7.5], [0.9, -7.5]]; pave(P, S, L.slabs, [...ledge, [0.9, -0.9]], 0, { up: () => STEP + ZERO });
    ledge.slice(1).forEach((b, i) => { const f = P.wall(S, ledge[i], b); f.pane(L.worn, 0, f.long, -0.6, STEP); });
    lay(P, L.slabs, [[end, -0.9], [65.6, -0.9], [65.6, 6], [63.3, 6.6], [63.3, 3.5], [37.5, 3.5], [37.5, 9.3], [end, 10.2]]);
    edging(P, S, L.rust, [[4.4, out + 0.03], [1, 0.8], [-2, 1.2]], { high: 0.07, wide: 0.02 }); edging(P, S, L.curb, [[-out - 0.05, -7.45], beside(29.9, 0.5)], { high: 0.05, wide: 0.08 });
    for (const y of [-11, -18.5]) gully(P, S, [-3.4, y], L.iron, L.night); drain(P, [-2, 6.75]);
  }
  for (const s of LAMPS) lamp(P, s);
  for (const [x, y] of MASTS) mast(P, x, y);
  for (const s of [24, 24.9, 25.75, 26.65, 27.6, 28.6, 29.45]) stand(P, s);
}
/** A stand for bicycles: a flat dark bar bent twice, across the line of the wall. */
function stand(P, s) {
  if (P.light) return; const spot = beside(s, 1.55), G = around(S, spot, ACROSS), z = height(spot, TOP - 0.08), e = 0.42;
  for (const a of [-e, e]) P.block(G, L.dark, a - 0.03, a + 0.03, -0.02, 0.02, z - 0.1, z + 0.8, { cap: null }); P.block(G, L.dark, -e - 0.03, e + 0.03, -0.02, 0.02, z + 0.76, z + 0.8, { under: L.dark });
}

// ---- What stops people ----

/** The wall of concrete blocks, seen from below, and the piece around its northern corner. */
function retaining(P) {
  const deep = -2.1, front = P.wall(S, NORTH, SOUTH), side = P.wall(S, CORNER, NORTH);
  for (const [f, shift] of [[front, 0.6], [side, 0]]) { if (P.light) f.box(L.block, 0, f.long, deep, TOP, -0.14, 0, { skip: "tb" }); else { f.field(L.block, 0, f.long, deep, TOP, { shift, step: 4 }); f.box(L.worn, 0, f.long, deep, TOP, -0.14, 0, { skip: "fb" }); f.pane(L.worn, 0, f.long, TOP - 0.02, TOP, P.phone ? 0.015 : 0.006); } }
  const inner = P.wall(S, SOUTH, NORTH); if (!P.light) inner.pane(L.worn, 0, inner.long, TOP - 0.6, TOP, 0.14);
}
/** From far away what is thin is this thick to each side, because that shape is also what stops people, and they would step over anything thinner than their stride. The wall below the fence has no top then, or they would climb over it from there. */
const STOP = 0.2;
/** Mats of wire between two spots. One sheet is enough, because the viewer shows it from both sides, and that goes for glass and nets too. */
function mesh(P, look, a, b, z0, z1) { const f = P.wall(S, a, b); if (P.light) f.box({ kind: 5, color: look.flat }, 0, f.long, z1 - 0.08, z1, -STOP, STOP); else f.sheet(look, [[0, z0], [f.long, z0], [f.long, z1], [0, z1]]); }
/** The fence on the wall: mats between flat posts, all in dark gray. */
function fence(P) {
  const spots = [0.35, 2.55, 5.05, 7.55, 10.08, 12.63, 15.14, 17.63, 20.22, 22.69, 25.15, 27.67, 30.21, 32.77, 35.09].map((s) => beside(s, 0.35)), turn = [[9.55, 19.05], [7.05, 19.8]], z = TOP - 0.06, all = [...turn, ...spots];
  all.forEach((p, i) => { const q = all[i + 1]; if (q) { mesh(P, L.mats, p, q, z + 0.03, z + FENCE); } if (P.light) return; const G = around(S, p, i < 2 ? 90 : ACROSS); P.block(G, L.dark, -0.03, 0.03, -0.02, 0.02, z - 0.2, z + FENCE + 0.05); });
}
/** A black container for 1,100 liters with its lid, its wheels and its handles. */
function container(P, s, wide) {
  const spot = beside(s + wide / 2, 1.5), G = around(S, spot, ACROSS + 90), z = height(spot, TOP - 0.06), [w, d] = [wide / 2, 0.5];
  if (P.light) return P.block(G, L.bin, -w, w, -d, d, z, z + 1.3);
  const ring = (k) => rect(-w * k, w * k, -d * k, d * k), low = ring(0.86), high = ring(0.97);
  low.forEach((p, i) => { const j = (i + 1) % 4; P.quad(L.bin, [G([...p, z + 0.2]), G([...low[j], z + 0.2]), G([...high[j], z + 1.12]), G([...high[i], z + 1.12])]); }); P.plate(G, L.bin, low, z + 0.2, { down: true });
  P.block(G, L.lid, -w, w, -d, d, z + 1.1, z + 1.17, { under: L.lid }); P.block(G, L.lid, -w * 0.94, w * 0.94, -d * 0.9, d * 0.55, z + 1.17, z + 1.26); P.block(G, L.lid, -w * 0.94, w * 0.94, d * 0.6, d * 0.95, z + 1.17, z + 1.22);
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const c = [a * w * 0.72, b * d * 0.7]; P.block(G, L.rubber, c[0] - 0.03, c[0] + 0.03, c[1] - 0.09, c[1] + 0.09, z, z + 0.18, { cap: null }); P.block(G, L.iron, c[0] - 0.05, c[0] + 0.05, c[1] - 0.05, c[1] + 0.05, z + 0.15, z + 0.21); }
  if (P.phone) return; for (const a of [-0.6, -0.2, 0.2, 0.6]) for (const [y0, y1] of [[-d - 0.005, -d * 0.86], [d * 0.86, d + 0.005]]) P.block(G, L.bin, a * w - 0.03, a * w + 0.03, y0, y1, z + 0.5, z + 1.1); for (const a of [-1, 1]) P.rod(G, L.iron, [[a * w, -0.2, z + 1.0], [a * (w + 0.06), -0.2, z + 1.0], [a * (w + 0.06), 0.2, z + 1.0], [a * w, 0.2, z + 1.0]], 0.014, { sides: 6 });
}
/** A padel court: blue grass with white lines, a net, and around it glass and mesh in black frames. It opens in the middle of both long sides. */
function court(P, [x0, y0]) {
  const [x1, y1, mid] = [x0 + WIDE, y0 + FAR, y0 + FAR / 2], z = FLOOR;
  P.plate(S, P.light ? { kind: 7, color: "#33659f" } : L.turf, rect(x0, x1, y0, y1), z + 0.03);
  if (!P.light) { const line = (a, b, c, d) => P.plate(S, L.line, rect(a, b, c, d), z + (P.phone ? 0.046 : 0.037)); for (const s of [-1, 1]) line(x0 + 0.05, x1 - 0.05, mid + s * 6.95 - 0.025, mid + s * 6.95 + 0.025); line(x0 + WIDE / 2 - 0.025, x0 + WIDE / 2 + 0.025, mid - 6.92, mid + 6.92); }
  // Posts every two meters. A side is a list of [from, to, upper edge of the glass, upper edge of the mesh].
  const post = (p, high) => P.block(S, L.black, p[0] - 0.04, p[0] + 0.04, p[1] - 0.04, p[1] + 0.04, z - 0.05, z + high), bar = (f, h) => f.box(L.black, 0, f.long, z + h - 0.05, z + h, -0.03, 0.03, { skip: "lr" });
  const run = (at, list) => list.forEach(([a, b, low, high]) => {
    const f = P.wall(S, at(a), at(b)); if (P.light) return f.box({ kind: low ? 8 : 5, color: low ? "#a9b8c0" : "#4a4d51" }, 0, f.long, z, z + high, -STOP, STOP, { skip: "lrb" });
    if (low) f.pane(L.glass, 0.04, f.long - 0.04, z + 0.05, z + low, 0, { part: [0, 0, 1, 1] }); if (high > low) mesh(P, L.cage, at(a), at(b), z + max(low, 0.05), z + high); bar(f, high); if (low && low < high) bar(f, low);
  });
  // From far away, neighbors of the same height are one piece.
  const ends = P.light ? [[0, 10, 3, 4]] : [0, 2, 4, 6, 8].map((t) => [t, t + 2, 3, 4]), sides = P.light ? [[0, 2, 3, 4], [2, 4, 2, 3], [4, 9, 0, 3], [11, 16, 0, 3], [16, 18, 2, 3], [18, 20, 3, 4]] : [[0, 2, 3, 4], [2, 4, 2, 3], [4, 6, 0, 3], [6, 9, 0, 3], [11, 14, 0, 3], [14, 16, 0, 3], [16, 18, 2, 3], [18, 20, 3, 4]];
  for (const y of [y0, y1]) { run((t) => [x0 + t, y], ends); if (!P.light) for (let i = 0; i < 6; i++) post([x0 + i * 2, y], 4); }
  for (const x of [x0, x1]) { run((t) => [x, y0 + t], sides); if (!P.light) { for (const t of [2, 4, 6, 9, 11, 14, 16, 18]) post([x, y0 + t], t === 2 || t === 18 ? 4 : 3); bar(P.wall(S, [x, y0 + 9], [x, y0 + 11]), 3); } }
  // The name on black cloth, high up at the corner that is seen from the street.
  if (!P.light) for (const f of [P.wall(S, [x0, y0 + 2], [x0, y0]), P.wall(S, [x0, y0], [x0, y0 + 2])]) f.pane(L.cloth, 0.05, 1.95, z + 2.98, z + 3.93, 0.035, { part: [0, 0, 1, 1] });
  const f = P.wall(S, [x0, mid], [x1, mid]); if (P.light) return f.box({ kind: 7, color: "#2b2d30" }, 0, WIDE, z, z + 0.9, -STOP, STOP);
  for (let i = 0; i < 5; i++) f.pane(L.net, i * 2, i * 2 + 2, z + 0.03, z + 0.88, 0, { part: [0, 0, 1, 1] }); f.box(L.band, 0, WIDE, z + 0.85, z + 0.9, -0.008, 0.008, { skip: "lr" });
  for (const x of [x0 + 0.05, x1 - 0.05]) P.block(S, L.black, x - 0.04, x + 0.04, mid - 0.04, mid + 0.04, z, z + 0.95);
}
/** The wall with its fence, the containers and the courts on their floor. */
export function solid(m, light, phone) {
  const P = pen(m, { light, phone }); retaining(P); fence(P); for (const [s, wide] of [[29.9, 1.15], [31.25, 1.18], [32.55, 1.2]]) container(P, s, wide);
  P.block(S, P.light ? { kind: 1, color: "#c2beb5" } : L.floor, 37.5, 63.3, 3.5, 25.5, -1.6, FLOOR); for (const at of COURTS) court(P, at);
}
