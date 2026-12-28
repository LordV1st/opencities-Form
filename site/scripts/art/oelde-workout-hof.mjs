// What lies around the gym "Workout Fitness, Wellness & Spa" in Oelde: the terrace before the entrance with its concrete wall and railing, the stairs down to the parking lot, the bays, the lamps, a sign of wood and light, and a conifer.
// Everything is on the grid of oelde-workout-kit.mjs. Spots come from the state's aerial photo of March 2026 and from photos of December 2026 whose cameras were worked out.
import { boards, chances, grid, pavers, pen, relief, rgb, smooth, tone } from "./oelde-rathaus-kit.mjs";
import { cloud } from "./oelde-park-kit.mjs";
import { long, painting } from "./oelde-marienhospital-kit.mjs";
import { edging, hoop, pave, pieces, twigs } from "./oelde-rathaus-things.mjs";
import { rect } from "./oelde-tools.mjs";
import { clear, steps } from "./oelde-stadtwerke-kit.mjs";
import { BAND, EAST, L as BASE, lot, MAST, MASTS, NORTH, S, SPLIT, STEPS, treads, WEST, ZERO } from "./oelde-workout-kit.mjs";

const { cos, floor, max, min, sin } = Math;

// ---- Surfaces ----

/** Concrete that was cast between boards 0.8 m wide, and that the rain has stained since. */
const cast = () => { const fine = grid(256, (u, v) => cloud(u, v, 90, 19, 2)), wide = grid(128, (u, v) => cloud(u, v, 5, 24, 4)), run = grid(256, (u, v) => cloud(u, v * 0.14, 26, 30, 3)); return relief(512, 512, (u, v) => {
  const g = fine((u * 2) % 1, (v * 2) % 1) - 0.5, half = (u * 4) % 1, joint = min(half, 1 - half) < 0.009 ? 1 : 0, board = ((floor(u * 4) * 0.37) % 0.3) - 0.13, hole = smooth(0.66, 0.76, fine((v * 2 + 0.3) % 1, (u * 2 + 0.6) % 1));
  return [...rgb("#bdb4a0").map((c, i) => (c + g * 30 - hole * 20) * (1 + board * 0.16 + (wide(u, v) - 0.5) * 0.24 - max(0, run(u, v) - 0.5) * [0.5, 0.52, 0.55][i] - joint * 0.26)), 0.62 + g * 0.5 - hole * 0.2 - joint * 0.45];
}); };
/** Pale stones between the dark ones, which mark where one bay ends. */
const dashes = () => clear(128, 16, "#cfc9ba", '<rect x="4" width="82" height="16" fill="#cfc9ba"/>');
/** The logo on the wooden sign: a disc whose upper and lower part are dark, with the band before a pale field. */
const emblem = () => clear(256, 256, "#cfc8ba", `<g transform="translate(118 128) scale(1.9)"><clipPath id="c"><circle r="57"/></clipPath><circle r="57" fill="#d8d2c5"/><g clip-path="url(#c)"><path d="M-60 -14C-40 -30 -30 -8 -8 -22C10 -34 30 -28 60 -24V-60H-60Z" fill="#433a34"/><path d="M-60 26C-30 34 20 22 60 24V60H-60Z" fill="#433a34"/></g><path d="${BAND}" fill="#4a423c" stroke="#e4dfd4" stroke-width="3"/></g>`);
/** One feathery branch of a cypress, from its foot at the lower edge to its tip. */
const frond = () => { const c = chances(5), lines = [], line = (x, y, a, long, wide, bright) => { const [x1, y1] = [x + long * sin(a), y - long * cos(a)]; lines.push(`<path d="M${x.toFixed(1)} ${y.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="${tone(["#62713a", "#747f3f", "#56653a", "#848a48"][floor(c() * 4)], bright)}" stroke-width="${wide.toFixed(1)}"/>`); return [x1, y1]; };
  for (let i = 0; i < 26; i++) { const t = i / 26, y = 500 - 420 * t, side = i % 2 ? 1 : -1, a = side * (0.42 + 0.3 * c()), long = (150 * (1 - t) ** 0.8 + 22) * (0.55 + 0.6 * c()) * min(1, 0.4 + t * 3); for (let k = 0; k < 11; k++) { const at = ((k + 0.5) / 11) * long; line(128 + at * sin(a), y - at * cos(a), a + (k % 2 ? 0.45 : -0.45) + (c() - 0.5) * 0.5, (20 + 16 * c()) * (1.1 - k / 16), 4.6, 0.55 + 0.75 * (k / 11) + 0.2 * t); } line(128, y, a, long, 4, 0.7); }
  line(128, 510, 0, 485, 6, 0.8); return clear(256, 512, "#4b5f2e", `<g stroke-linecap="round" fill="none">${lines.join("")}</g>`); };

export const OUTSIDE = [
  painting(), cast(), pavers({ colors: ["#908b83", "#989289", "#88847e", "#9c958b", "#8e877e"], joint: "#57534d", across: 5, rows: 10, k: 17, gap: 0.05 }), pavers({ colors: ["#a29c92", "#aba499", "#989389"], joint: "#6b665d", across: 5, rows: 10, k: 27, gap: 0.05 }),
  steps({ base: "#6f685d", green: 0.3 }), boards({ colors: ["#5a4d41", "#3f352d", "#332a24"], n: 1, k: 3, groove: 0.002 }), dashes(), emblem(), pieces({ colors: ["#a6a8a6", "#c0c1bc", "#888c8f", "#d3d2cc", "#72777b"], dark: "#4a4d4f", n: 12, gap: 0.18, k: 15 }), pieces({ colors: ["#6a6f72", "#7f8385", "#565b5f", "#92948f"], dark: "#1b1d1f", n: 6, gap: 0.3, k: 45 }),
  frond(), twigs({ tones: ["#7f8c45", "#8d964b", "#6c7b3c", "#99a058", "#5f7038"], dark: "#3d4a25", count: 210, long: 34, thin: 0.34, k: 9 }),
];
const textured = (picture, size, flat, under = 7) => ({ kind: 12, color: "#ffffff", picture, size, flat, under }), shown = (picture, flat, under = 4) => ({ kind: 11, color: "#ffffff", picture, flat, under }), strip = (color, under = 4) => long(color, under, 0);
const L = {
  wall: textured(1, [3.2, 5.2], "#9f9786", 1), block: { ...textured(1, [2, 5.2], "#a19f98", 1), color: "#dcdde2" }, lot: textured(2, [1, 1], "#8a857d", 1), path: textured(3, [1, 1], "#9e988e", 1), steps: textured(4, [1.6, 1.6], "#645d54", 1), wood: textured(5, [0.8, 1.6], "#463c33"),
  dash: { ...shown(6, "#a19d92", 7), size: [0.62, 0.1] }, emblem: shown(7, "#8d867b"), gravel: textured(8, [0.42, 0.42], "#a0a2a1"), cage: textured(9, [0.8, 0.8], "#64686b", 1), frond: shown(10, "#56693a", 7), laurel: shown(11, "#74823f", 7),
  curb: strip("#4d4e4f", 1), slab: strip("#9c9a94", 1), coping: strip("#3a3f43"), mast: { kind: 5, color: "#a2a7a9" }, light: { kind: 9, color: "#fff1d8" }, blue: { kind: 4, color: "#2467a8" }, night: { kind: 7, color: "#1b1d1f" },
  dark: strip("#33393e"), black: BASE.black, steel: BASE.steel, glow: BASE.glow, gray: BASE.gray,
};

// ---- The terrace and its wall ----

/** The outer and the inner face of the wall beside the parking lot, its upper edge, and the railing on it: how high it is, and its three wires. */
const [OUT, IN, TOP] = [-5.42, -5.2, 4.03], RAIL = 5.07, WIRES = [4.95, 4.65, 4.33];
function walls(P) {
  const f = P.wall(S, [OUT, 34.95], [OUT, -8.2]), u = (y) => 34.95 - y, low = (y) => lot([OUT, y]) - 0.3, inner = P.wall(S, [IN, -8.2], [IN, 34.8]);
  // Panels of the formwork left a joint every 2.7 m. The upper edge steps down where the terrace ends.
  const parts = [...Array.from({ length: 12 }, (_, i) => [34.95 - i * 2.885, 34.95 - (i + 1) * 2.885, TOP - 0.06, L.wall]), [0.33, -1.42, 3.72, L.block], [-1.42, -6.41, 3.5, L.wall], [-6.41, -8.2, 3.54, L.block]];
  for (const [a, b, z, look] of P.light ? [[34.95, 0.33, TOP, L.wall], [0.33, -8.2, 3.5, L.wall]] : parts) {
    f.sheet(look, [[u(a), low(a)], [u(b), low(b)], [u(b), z], [u(a), z]]); inner.pane(look, b + 8.2, a + 8.2, 2.9, z); P.plate(S, look, rect(OUT, IN, b, a), z); if (P.plain) continue;
    f.pane(L.night, u(b) - 0.006, u(b) + 0.006, low(b) + 0.2, z, 0.006); if (look === L.wall && z > 3.5) for (const h of [0.8, 2.1]) for (const e of [0.55, 2.3]) if (z - h > low(b) + 0.4) f.boss(L.night, [u(a) + e, z - h], [[0.014, 0.004], [0, 0.004]], { sides: 7 });
  }
  const end = P.wall(S, [OUT, 0.33], [IN, 0.33]); end.pane(L.wall, 0, end.long, 3.6, TOP); if (!P.light) f.box(L.coping, 0, u(0.2), TOP - 0.06, TOP, -0.26, 0.03);
  // The wall turns the corner toward the stairs, and there a second one slopes down beside them.
  const back = P.wall(S, [STEPS.x0 - 0.37, 34.95], [OUT, 34.95]); back.pane(L.wall, 0, back.long, 0.5, TOP - 0.06); back.box(L.coping, 0, back.long, TOP - 0.06, TOP, -0.26, 0.03, { skip: "l" });
  const [x0, x1, foot, high] = [STEPS.x0 - 0.37, STEPS.x0, 43, 34.82], slope = [[0, 0.4], [foot - high, 0.4], [foot - high, 5.01], [foot - 35.15, 5.01], [0, 1.68]], west = P.wall(S, [x0, foot], [x0, high]), east = P.wall(S, [x1, high], [x1, foot]);
  west.sheet(L.wall, slope); east.sheet(L.wall, slope.map(([v, z]) => [foot - high - v, z]).toReversed()); const front = P.wall(S, [x1, foot], [x0, foot]), rear = P.wall(S, [x0, high], [x1, high]); front.pane(L.wall, 0, front.long, 0.4, 1.68); rear.pane(L.wall, 0, rear.long, 3.9, 5.01);
  const rise = 5.01 - 1.68, run = foot - 35.15, tilt = Math.hypot(rise, run), lift = 0.06 * (tilt / run); west.solid(L.coping, [[-0.03, 1.68 - 0.03 * (rise / run)], [run, 5.01], [foot - high + 0.03, 5.01], [foot - high + 0.03, 5.01 + lift], [run - 0.02, 5.01 + lift], [-0.03, 1.68 + lift - 0.03 * (rise / run)]], -0.4, 0.03);
}
/** The stairs, one step for each tread. */
function stairs(P) {
  const { x0, x1, y0, y1, high, low } = STEPS, all = treads();
  // From far away they are one slope from edge to edge.
  if (P.light) return P.plate(S, L.steps, rect(x0, x1, y0, y1), (x, y) => high + ((y - y0) / (y1 - y0)) * (low + all[0].rise - high));
  for (const [i, { y, z, to, rise }] of all.entries()) { const top = z + rise, f = P.wall(S, [x1, y], [x0, y]); f.pane(L.steps, 0, f.long, z - 0.02, top); if (!P.phone) { f.box(L.steps, 0, f.long, top - 0.04, top, 0, 0.02, { skip: "lr" }); f.pane(L.night, 0, f.long, top - 0.048, top - 0.04, 0.004); } if (i < all.length - 1) P.plate(S, L.steps, rect(x0, x1, y, to), z); }
}
/** Dark posts on the wall with three thin wires, which white clamps hold. */
function railing(P) {
  const x = -5.25, back = 34.83, posts = [...Array.from({ length: 15 }, (_, i) => [x, 0.53 + i * 2.31]), [x, back]], r = P.phone ? 0.009 : 0.005;
  for (const [a, b] of posts) { P.block(S, L.dark, a - 0.02, a + 0.02, b - 0.02, b + 0.02, TOP - 0.02, RAIL); if (P.phone) continue; P.block(S, L.dark, a - 0.05, a + 0.05, b - 0.05, b + 0.05, TOP - 0.01, TOP + 0.012); for (const z of WIRES) P.block(S, L.steel, a - 0.028, a + 0.028, b - 0.012, b + 0.012, z - 0.02, z + 0.02, { under: L.steel }); }
  for (const z of WIRES) P.rod(S, L.steel, [[x, 0.53, z], [x, back, z], [STEPS.x0 - 0.37, back, z]], r, { sides: P.phone ? 3 : 5, ends: false });
}

// ---- Things ----

/** A tall steel mast with a flat lamp that reaches over the bays. */
function lamp(P, [x, y]) {
  const z = S.ground([x, y]), top = z + MAST; P.rod(S, L.mast, [[x, y, z - 0.1], [x, y, z + 1.2], [x, y, top]], P.light ? 0.06 : [0.075, 0.07, 0.038], { sides: P.light ? 3 : P.phone ? 6 : 12 });
  P.block(S, L.gray, x - 0.05, x + 0.62, y - 0.13, y + 0.13, top - 0.02, top + 0.06, { under: L.gray }); if (P.light) return; P.plate(S, L.glow, rect(x + 0.15, x + 0.56, y - 0.1, y + 0.1), top - 0.025, { down: true }); if (!P.phone) P.wall(S, [x - 0.08, y - 0.06], [x - 0.08, y + 0.06]).pane(L.night, 0, 0.1, z + 0.6, z + 0.95, 0.01);
}
/** The sign beside the way in: dark boards with three strips of light, and the logo on them. */
function stele(P) {
  const [x, y, w] = [-4.35, -8.25, 0.5], z = S.ground([x, y]) - 0.1, top = 5.33; P.block(S, L.wood, x - w / 2, x + w / 2, y, y + 0.14, z, top); if (P.light) return;
  const f = P.wall(S, [x - w / 2, y], [x + w / 2, y]); for (const u of [0.07, 0.25, 0.43]) f.box(L.light, u - 0.009, u + 0.009, z + 0.12, top - 0.08, 0, 0.008, { skip: "lrtb" }); for (const d of P.phone ? [0.05] : [0.025, 0.035]) f.pane(L.emblem, -0.05, 0.63, 4.56, 5.24, d, { part: [0, 0, 1, 1] });
}
/** A small black spotlight on a spike in the gravel. */
const spotlight = (P, x, y) => { const z = S.ground([x, y]); P.block(S, L.black, x - 0.012, x + 0.012, y - 0.012, y + 0.012, z, z + 0.16); P.rod(S, L.black, [[x - 0.07, y, z + 0.14], [x + 0.06, y, z + 0.21]], 0.045, { sides: P.phone ? 5 : 10 }); P.rod(S, L.glow, [[x + 0.06, y, z + 0.21], [x + 0.062, y, z + 0.211]], 0.036, { sides: P.phone ? 5 : 10 }); };
/** A plant whose branches all reach up and outward from around its trunk. `wide` gives how far it reaches at a height from 0 to 1, and `long` how long a branch is. */
function reaching(P, look, [x, y], tall, wide, { n, long: usual, core, k }) {
  const c = chances(k), z = S.ground([x, y]) - 0.1, near = !P.light, count = P.phone ? floor(n * 0.38) : n;
  P.turned(S, { kind: 7, color: near ? core : look.flat }, [x, y], [0, 0.12, 0.3, 0.55, 0.8, 1].map((h) => [wide(h) * (near ? 0.7 : 0.95) + 0.01, z + 0.1 + h * tall * (near ? 0.88 : 1)]), { sides: near ? 10 : 6 }); if (!near) return;
  for (let i = 0; i < count; i++) {
    const h = ((i + c()) / count) ** 1.25, a = i * 2.39996 + c() * 0.5, up = 0.5 + 0.7 * h + (c() - 0.5) * 0.7, long = usual * (P.phone ? 1.4 : 1) * (0.6 + 0.8 * c() ** 1.5) * (1 - 0.35 * h), deep = c(), reach = wide(h) * (0.55 + 0.6 * deep) + 0.04, roll = (c() - 0.5) * 1.6;
    // The way out, the way the branch grows, and the side its twigs spread to
    const o = [cos(a), sin(a), 0], d = [o[0] * cos(up), o[1] * cos(up), sin(up)], t = [-o[1], o[0], 0], b = [-o[0] * sin(up), -o[1] * sin(up), cos(up)], e = t.map((v, j) => v * cos(roll) + b[j] * sin(roll)), foot = [x + o[0] * reach, y + o[1] * reach, z + 0.12 + h * tall * 0.93].map((v, j) => v - d[j] * long * 0.5), soft = [o[0], o[1], 0.55];
    P.quad(look, [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([u, v]) => S(foot.map((q, j) => q + e[j] * u * long * 0.25 + d[j] * v * long))), { uv: [[0.002, 0.998], [0.998, 0.998], [0.998, 0.002], [0.002, 0.002]], normals: [soft, soft, soft, soft], tint: tone("#ffffff", 0.5 + 0.38 * deep + 0.12 * c()) });
  }
}
/** The cypress in the gravel, and the small laurels beside the way to the terrace. */
function plants(P) {
  reaching(P, L.frond, [-4.45, -4.95], 4.7, (h) => 2.05 * (1 - h) ** 0.85 * min(1, 0.62 + h * 2.2), { n: 1100, long: 0.8, core: "#28331d", k: 11 });
  [[-1.3, -6.4, 0.55, 1.6], [-1.45, -4.4, 0.5, 1.4], [-0.85, -2.6, 0.42, 1.15]].forEach(([x, y, r, tall], k) => reaching(P, L.laurel, [x, y], tall, (h) => r * (1 - h ** 2.2) ** 0.8 * min(1, 0.6 + h * 1.6), { n: 170, long: 0.44, core: "#39451f", k: k + 21 }));
}
/** The wall of concrete and caged stones that holds the terrace on the other side of the house, with a blue pipe. */
function backWall(P) {
  const [x0, x1, y] = [EAST - 0.1, 20.4, SPLIT - 0.03], f = P.wall(S, [x1, y], [x0, y]), side = P.wall(S, [x1, y - 0.4], [x1, y]), rows = [[0.8, 2.2, L.block], [2.2, 3.27, L.cage], [3.27, 4.03, L.block]];
  for (const [a, b, look] of P.light ? [[0.8, 4.03, L.block]] : rows) { f.pane(look, 0, f.long, a, b); side.pane(look, 0, side.long, a, b); } P.plate(S, L.block, rect(x0, x1, y - 0.4, y), 4.03); if (P.light) return;
  for (const x of [18.84, 19.38]) f.pane(L.night, x1 - x - 0.006, x1 - x + 0.006, 3.27, 4.03, P.phone ? 0.012 : 0.005); P.rod(S, L.blue, [[18.27, y + 0.08, 1.1], [18.27, y + 0.08, 4.12], [18.27, y - 0.1, 4.16]], 0.045, { sides: P.phone ? 5 : 10 });
}
/** A low lamp and a dark box with a tilted lid, at the corner of the annex. */
function corner(P) {
  const [x, y] = [18.35, 53.17], z = S.ground([x, y]), sides = P.phone ? 7 : 14; P.turned(S, L.dark, [x, y], [[0.055, z - 0.1], [0.055, z + 0.78]], { sides }); P.turned(S, L.glow, [x, y], [[0.05, z + 0.78], [0.05, z + 0.9]], { sides }); P.turned(S, L.steel, [x, y], [[0.05, z + 0.9], [0.058, z + 0.9], [0.058, z + 0.95], [0, z + 0.95]], { sides });
  P.block(S, L.dark, 18.2, 18.65, 53.65, 54.35, z - 0.1, z + 0.2); P.quad(L.steel, [[18.72, 53.6, z + 0.18], [18.72, 54.4, z + 0.18], [18.12, 54.4, z + 0.36], [18.12, 53.6, z + 0.36]].map((p) => S(p)));
}

// ---- On the ground ----

/** The outline of the parking lot below the wall, and of the paving on the terrace and before the hall. */
const LOT = [[-22.3, -8.5], [-17.6, -8.6], [-16.4, -10], [-14.5, -12], [-12.3, -14], [-11.6, -15], [-9.7, -13.6], [-5.35, -11], [-5.35, 34.9], [-2.45, 34.9], [-2.45, 43.02], [STEPS.x0, 43.02], [STEPS.x0, STEPS.y1], [WEST + 0.02, STEPS.y1], [WEST + 0.02, 55.7], [-2, 55.7], [-2, 59.25], [-22.5, 59.25]];
const TERRACE = [[-5.35, -11], [-4.6, -10.5], [-1.8, -9.7], [0, -10], [10, -7.9], [12.3, -7.8], [12.3, -1.9], [WEST + 0.05, -1.9], [WEST + 0.02, 36.27], [STEPS.x0, 36.27], [STEPS.x0, 34.8], [-5.25, 34.8], [-5.25, -8.2], [-5.35, -8.2]];
/** The bed of gravel along the wall, which swings out around the conifer, and a small one with shrubs. */
const BED = [[-5.2, 34.75], [-5.2, -8.2], [-4.9, -8.75], [-4.3, -8.95], [-3.7, -8.5], [-3.1, -6.3], [-2.3, -3.5], [-2.9, -1.8], [-4.15, 0], [-4.15, 34.75]], SMALL = [[-1.75, -6.9], [-0.9, -6.9], [-0.3, -5.5], [-0.3, -1.5], [-1.3, -1.5], [-1.75, -3.4]];
function ground(P) {
  const up = (p) => lot(p) + ZERO; pave(P, S, L.lot, LOT, 0.045, { up }); pave(P, S, L.path, TERRACE, 0.045); for (const b of [BED, SMALL]) pave(P, S, L.gravel, b, 0.06); pave(P, S, L.slab, rect(WEST - 0.05, EAST + 0.3, NORTH, NORTH + 0.42), 0.05);
  edging(P, S, L.curb, BED.slice(2), { high: 0.075, wide: 0.07 }); edging(P, S, L.curb, [...SMALL, SMALL[0]], { high: 0.075, wide: 0.07 }); edging(P, S, L.curb, [[-22.33, -8.5], [-22.53, 59.25]], { high: 0.06, wide: 0.08 });
  // Rows of pale stones between the bays: beside the wall, behind it along the annex, and on the other side of the lot.
  const line = (x0, x1, y) => pave(P, S, L.dash, rect(x0, x1, y - 0.05, y + 0.05), P.phone ? 0.065 : 0.055, { up });
  for (let k = 0; k < 16; k++) line(-10.4, -5.5, -0.3 + 2.63 * k); for (const y of [43.45, 45.9, 48.4, 51.1, 53.7, 56.25]) line(-7.2, -2.7, y); for (let k = 0; k < 25; k++) line(-22.3, -18.6, 57.2 - 2.6 * k); pave(P, S, L.dash, rect(2.95, 3.05, -7.6, -2.2), P.phone ? 0.065 : 0.055, { turn: 90 });
}

// ---- Everything together ----

/** All of it, drawn into one model. `light` is the simple version for far away. */
export function yard(m, light, phone = false) {
  const P = pen(m, { light, phone }); walls(P); stairs(P); backWall(P); stele(P); for (const p of MASTS) lamp(P, p);
  plants(P); if (light) return;
  ground(P); railing(P); corner(P); for (const y of [5, 13, 20, 27]) spotlight(P, -4.65, y); spotlight(P, -4.95, -7.7); for (const x of [-4.75, -4.15, -3.55, -2.95]) hoop(P, S, [x, 33.9], 90, { color: "#24272a" });
}
