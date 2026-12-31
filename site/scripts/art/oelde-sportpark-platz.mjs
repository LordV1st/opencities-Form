// Everything around the buildings of the Letter Sportpark (oelde-sportpark-lette.mjs): the pitch of artificial turf with its goals, shelters and floodlights, the two tennis courts, and the hut for barbecues with its terrace.
// Lines, paving, hedges and goals are read from the state's aerial photo of March 2026. Heights come from its 3D mesh of June 2024, from shadows, and from the club's own photos.
// Run with: node site/scripts/art/oelde-sportpark-platz.mjs, or name some parts: node site/scripts/art/oelde-sportpark-platz.mjs platz tennis huette terrasse
import { BRICK, DULL, METAL, PAINT, STONE } from "./oelde-park-kit.mjs";
import { arc, disc, LOOK, putYard, rect, turned, wire } from "./oelde-schulhof-kit.mjs";
import { BRICK as BRICKS, CLUB, PITCH, SPORTPARK, trim } from "./oelde-sportpark-lette.mjs";

const { ceil, hypot, max, round, sin } = Math;
const MAST = [METAL, "#a9aeb0"], DARK = [METAL, "#3b4246"], ALU = [METAL, "#c3c8ca"], LINE = [PAINT, "#f1f2ee"], CLAYLINE = [PAINT, "#efe9e2"], MINT = [PAINT, "#a9cdbd"], CLUBGREEN = [PAINT, "#1f7a4d"], TABLE = [DULL, "#c9a56c"], PALE = [STONE, "#cfcac2"], VERGE = [PAINT, "#efefea"], FENCE = "#3e4549", NET = "#eef1f0";
/** How high painted lines lie, in meters. Closer to the floor under them, they broke up from far away. */
const LINES = 0.085;
const span = (a, b) => Array.from({ length: b - a }, (_, i) => a + i);
/** The spot after `k` of `n` steps from one spot to another. */
const between = (a, b, k, n) => a.map((v, j) => v + ((b[j] - v) * k) / n);
/** The goals of the pitch, and smaller ones for children. */
const GOAL = { wide: 7.32, tall: 2.44, deep: 2, top: 0.9, net: NET, frame: MAST, r: 0.06, sides: 8 }, YOUTH = { ...GOAL, wide: 5, tall: 2, deep: 1.4, top: 0.7, r: 0.05 }, SMALL = { ...GOAL, wide: 1.9, tall: 1.2, deep: 0.9, top: 0.4, look: CLUBGREEN, r: 0.035 };

/** A clipped hedge in one piece, with slightly uneven sides. The hedges of the yards are blocks, and in a long one the joints would show. */
function hedge(Y, a, b, wide, tall) {
  const e = wide / 2, shape = [[-1, -0.2], [-1, 0.5], [-0.97, 0.94], [-0.7, 1], [0, 1.02], [0.7, 1], [0.97, 0.94], [1, 0.5], [1, -0.2]], rough = (k, j) => sin(k * 2.7 + j * 1.9) * 0.6 + sin(k * 5.3 - j * 3.7) * 0.4;
  const l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = max(1, ceil(l / 1.1));
  const ring = (k) => { const c = between(a, b, k, n), h = Y.high(c); return shape.map(([v, z], j) => { const w = v * e + rough(k, j) * 0.06; return [...Y.flat([c[0] - t[1] * w, c[1] + t[0] * w]), h + z * tall + (z > 0.4 ? rough(k + 3, j * 2) * 0.04 : 0)]; }); }, rings = span(0, n + 1).map(ring), mid = (k) => [...Y.flat(between(a, b, k + 0.5, n)), rings[k][0][2] + tall * 0.6];
  const far = shape.reduce((s, p, j) => [...s, j ? s[j - 1] + hypot((p[0] - shape[j - 1][0]) * e, (p[1] - shape[j - 1][1]) * tall) : 0], []);
  for (const k of span(0, n)) for (const j of span(0, shape.length - 1)) Y.m.quad(LOOK.hedge, [rings[k][j], rings[k + 1][j], rings[k + 1][j + 1], rings[k][j + 1]], { out: mid(k), uv: [[k, j], [k + 1, j], [k + 1, j + 1], [k, j + 1]].map(([u, v]) => [(u * l) / n / 1.2, far[v] / 1.2]) });
  for (const [r, k] of [[rings[0], 0], [rings[n], n - 1]]) for (const j of span(1, shape.length - 1)) Y.m.tri(LOOK.hedge, [r[0], r[j], r[j + 1]], { out: mid(k), uv: [r[0], r[j], r[j + 1]].map((p) => [hypot(p[0] - r[0][0], p[1] - r[0][1]) / 1.2, (p[2] - r[0][2]) / 1.2 + 1]) });
}

/** A floodlight on one steel mast, 15.3 m tall. The lamp looks toward the pitch. */
function floodlight(Y, x, y, light) {
  Y.pole(MAST, x, y, 15.1, light ? 0.09 : [0.12, 0.07], { sides: light ? 3 : 8, caps: false });
  const q = turned(x, y, x > 0 ? 180 : 0);
  Y.box(MAST, q, [-0.1, -0.42, 15.05], [0.75, 0.42, 15.3]);
  if (!light) { Y.box([PAINT, "#dfe6e8"], q, [0.02, -0.36, 15.02], [0.7, 0.36, 15.06]); Y.box(DARK, turned(x, y, 0), [-0.16, -0.12, 1.1], [0.16, 0.12, 1.7]); }
}

function platz(Y, light) {
  const masts = [[40.6, 54.1], [40.5, 17.8], [40.95, -19.1], [40.4, -54.6], [-39.4, 54], [-39.4, 17.8], [-39.4, -18.3], [-39.4, -54.6]];
  for (const [x, y] of masts) floodlight(Y, x, y, light);
  if (light) return;
  // The turf and its lines.
  Y.area(LOOK.turf, rect(-33.3, -53.5, 34.9, 54), 0.03);
  const S = (list) => Y.stripe(LINE, list, 0.12, LINES), { left: L, right: R, middle: M } = PITCH;
  S([[L, -50], [R, -50], [R, 50], [L, 50], [L, -50]]); S([[L, 0], [R, 0]]); Y.ringed(LINE, M, 0, 9.15, 0.12, LINES, 56); Y.area(LINE, disc(M, 0, 0.14, 10), LINES);
  for (const k of [-1, 1]) {
    for (const [w, d] of [[20.16, 33.5], [9.16, 44.5]]) S([[M - w, 50 * k], [M - w, d * k], [M + w, d * k], [M + w, 50 * k]]); Y.area(LINE, disc(M, 39 * k, 0.14, 10), LINES);
    S(arc(M, 39 * k, 9.15, -90 * k - 53, -90 * k + 53, 18)); for (const [x, mid] of [[L, -45 * k], [R, 180 + 45 * k]]) S(arc(x, 50 * k, 1, mid - 45, mid + 45, 6));
    Y.goal(M, PITCH.goal * k, k > 0 ? 0 : 180, GOAL); for (const x of [L, R]) { Y.rod(LOOK.yellow, [[x, 50 * k, 0], [x, 50 * k, 1.5]], 0.018, { sides: 5 }); Y.box(CLUBGREEN, turned(x, 50 * k, 30), [0.02, -0.006, 1.15], [0.42, 0.006, 1.48]); }
  }
  // Paving on all sides, with a curb toward the turf.
  Y.area(LOOK.slabs, [[34.9, -56], [37.1, -56], [37.1, 13.8], [37.1, 48], [44, 48], [44, 55], [34.9, 58], [-33.5, 58], [-34, 54], [34.9, 54]], 0.035); Y.area(LOOK.slabs, rect(-34.1, -55, -33.3, 54), 0.035); Y.area(LOOK.slabs, rect(-33.3, -55, 34.9, -53.5), 0.035);
  Y.row(LOOK.curb, [[34.9, -53.5], [34.9, 54], [-33.3, 54]], 0.08, 0.06, { long: 8 }); Y.row(LOOK.concrete, [[-34, -53.6], [34.6, -53.6]], 0.2, 0.32, { long: 6 });
  for (const r of [rect(37.1, 21.7, 39.6, 31.7), rect(-37.7, 21.5, -34.1, 32), rect(-37.7, -31.7, -34.1, -21.3), rect(-37.8, -2.4, -34.1, 2.4), rect(24.5, -60.5, 34.9, -55)]) Y.area(LOOK.slabs, r, 0.03);
  // A handrail in the east and north, with gaps where people walk through.
  const rail = (a, b) => { const n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 2.05)), P = (k) => between(a, b, k, n); for (const k of span(0, n + 1)) Y.pole(DARK, ...P(k), 1.05, 0.028, { sides: 5, caps: false }); for (let k = 0; k < n; k += 4) { const to = Math.min(n, k + 4); Y.rod(DARK, [k, (k + to) / 2, to].map((s) => [...P(s), 1.07]), 0.032, { sides: 6 }); } };
  for (const [a, b] of [[-53, 31], [33.6, 53]]) rail([35.35, a], [35.35, b]); for (const [a, b] of [[34, 10], [8, -33]]) rail([a, 54.35], [b, 54.35]);
  // In the west the rail carries boards. The club's sponsors stand on them, so they stay plain here.
  const tones = ["#eceeea", "#3a4f7a", "#e4ebe0", "#efece6", "#2f7d53", "#e9ecee", "#d9dfe6", "#8f3a36", "#eceeea", "#46525a"];
  [[-50, -26.2], [-20.9, -3], [3, 21.2], [27, 50]].forEach(([a, b], r) => { const n = round((b - a) / 2.9); for (const i of span(0, n)) { const [p, q] = [i, i + 1].map((k) => a + ((b - a) * k) / n), t = turned(-34.15, (p + q) / 2, 90); Y.box([PAINT, tones[(i * 3 + r * 2) % 10]], t, [(p - q) / 2 + 0.03, -0.02, 0.12], [(q - p) / 2 - 0.03, 0.02, 0.98]); Y.pole(DARK, -34.2, p, 1.02, 0.028, { sides: 5 }); } Y.pole(DARK, -34.2, b, 1.02, 0.028, { sides: 5 }); Y.rod(DARK, [[-34.2, a, 1.03], [-34.2, b, 1.03]], 0.03, { sides: 6 }); });
  // Two shelters for the players: a frame of aluminum with clear panes, a green band and a wooden bench.
  for (const y of [23.6, -23.1]) {
    const q = turned(-34.55, y, 90), e = 1.55;
    for (const u of [-e, 0, e]) Y.rod(ALU, [[u, -0.5, 2.05], [u, 0.35, 2.12], [u, 0.6, 1.75], [u, 0.6, -0.1]].map(q), 0.035, { sides: 5 }); for (const u of [-e, e]) { Y.rod(ALU, [[u, -0.3, -0.1], [u, -0.3, 2.06]].map(q), 0.03, { sides: 5 }); Y.rod(ALU, [[u, -0.3, 0.45], [u, 0.6, 0.45]].map(q), 0.02, { sides: 4 }); }
    Y.rod(ALU, [[-e, 0.6, 0.45], [e, 0.6, 0.45]].map(q), 0.02, { sides: 4 }); Y.rod(ALU, [[-e, 0.6, 1.75], [e, 0.6, 1.75]].map(q), 0.025, { sides: 5 }); Y.box([PAINT, "#d5dde0"], q, [-e, -0.5, 2.09], [e, 0.4, 2.12]); Y.box(CLUBGREEN, q, [-e - 0.03, -0.54, 1.95], [e + 0.03, -0.5, 2.15]); Y.box(LOOK.wood, q, [-e + 0.1, 0.05, 0.42], [e - 0.1, 0.42, 0.47]); for (const u of [-1.2, 0, 1.2]) Y.box(ALU, q, [u - 0.03, 0.1, -0.05], [u + 0.03, 0.38, 0.42]);
  }
  // Goals that are not in use: smaller ones in the west, large ones in the east, and more in the southern corner.
  for (const y of [28.3, -29]) Y.goal(-35.5, y, 90, YOUTH); Y.goal(37.2, 26.6, -90, { ...GOAL, top: 1 }); Y.goal(37.6, 27.1, -90, { ...YOUTH, deep: 1.3 });
  for (const [x, y] of [[-34.7, 1], [-35, -1.1]]) Y.goal(x, y, 90, SMALL); Y.goal(29.2, -55.4, 180, YOUTH); Y.goal(30.5, -57.2, 180, GOAL); Y.goal(30.6, -60, 180, YOUTH);
  // The tall hedge toward the path.
  hedge(Y, [-40.3, -65], [-40.3, 54], 2.1, 2.3);
}

/** One tennis court, 23.77 m long along x. */
function court(Y, x, y) {
  const S = (list) => Y.stripe(CLAYLINE, list.map(([u, v]) => [x + u, y + v]), 0.06, LINES), [a, b] = [11.885, 5.485], H = Y.high([x, y]), h = (v) => 0.914 + 0.156 * (v / 6.4) ** 2;
  S([[-a, -b], [a, -b], [a, b], [-a, b], [-a, -b]]); for (const v of [-4.115, 4.115]) S([[-a, v], [a, v]]); for (const u of [-6.4, 6.4]) S([[u, -4.115], [u, 4.115]]); S([[-6.4, 0], [6.4, 0]]); for (const k of [-1, 1]) S([[a * k, 0], [(a - 0.2) * k, 0]]);
  for (const v of [-6.4, 6.4]) Y.pole(DARK, x, y + v, 1.1, 0.045, { sides: 7 });
  for (const i of span(-4, 4)) {
    const [p, q] = [i * 1.6, (i + 1) * 1.6]; Y.m.sheet(wire("#30363a"), Y.flat([x, y + p]), Y.flat([x, y + q]), H + 0.05, [H + h(p), H + h(q)], [[0, 0], [3.2, 0], [3.2, 2], [0, 2]]);
    for (const k of [-1, 1]) Y.m.quad(LINE, [[p, -0.06], [q, -0.06], [q, 0], [p, 0]].map(([v, z]) => [...Y.flat([x + k * 0.012, y + v]), H + h(v) + z]), { out: [...Y.flat([x - k * 9, y]), H] });
  }
}

function tennis(Y, light) {
  const [x0, x1, y0, y1] = [52.15, 90.25, -53.75, -15.8];
  for (const [x, y] of [[53.45, y1 + 0.1], [89, y0 - 0.1]]) Y.box([PAINT, "#b8432f"], turned(x, y, 0), [-1.2, -0.02, 0.35], [1.2, 0.02, 2.1]);
  if (light) return;
  Y.area(LOOK.slabs, rect(x0 - 1.3, y0 - 1.3, x1 + 1.3, y1 + 1.3), 0.02, { holes: [rect(x0, y0, x1, y1)] }); Y.area(LOOK.clay, rect(x0, y0, x1, y1), 0.03); Y.row(LOOK.curb, rect(x0, y0, x1, y1), 0.08, 0.07, { closed: true, long: 6 }); Y.area(LOOK.slabs, rect(x0, -35.05, x1, -34.55), 0.065);
  court(Y, 71.35, -25.35); court(Y, 71.35, -44.32);
  // The fence, 3 m tall, and a low one on both sides between the courts.
  const o = { high: 3, color: FENCE, every: 2.6 }, low = { high: 1.2, color: FENCE, every: 2 };
  Y.fence([[x0, y1], [x0, y0], [x1, y0], [x1, y1], [66.2, y1]], o); Y.fence([[64.8, y1], [54.8, y1]], o); Y.rod(DARK, [[64.8, y1, 2.1], [66.2, y1, 2.1]], 0.03); Y.fence([[x0, -34.8], [62.6, -34.8]], low); Y.fence([[79.9, -34.8], [x1, -34.8]], low);
  // Benches, the wall to play against, and numbers and boards for the score.
  for (const [x, y, t] of [[66.3, -16.7, 0], [71.8, -16.7, 0], [77.4, -16.7, 0], [69.3, -52.9, 180], [74, -52.9, 180]]) Y.bench(x, y, t, { long: 1.9, slats: MINT, legs: [METAL, "#7f8f89"] });
  const w = turned(54.6, -52.4, 90), H = Y.high([54.6, -52.4]), A = (u, v, z) => [...Y.flat(w([u, v])), H + z], board = (d, look) => Y.m.quad(look, [A(-1, d, 0.35), A(1, d, 0.35), A(1, 0.9 + d, 2.95), A(-1, 0.9 + d, 2.95)], { out: d < 0.01 ? A(0, 3, 1) : A(0, -3, 1) }), lean = (z) => (0.9 * (z - 0.35)) / 2.6;
  board(0, [PAINT, "#a8333a"]); board(0.04, [PAINT, "#8f2c32"]); for (const u of [-1, 1]) Y.rod(ALU, [w([u, 1.3, 0]), w([u, 0.95, 3]), w([u, -0.05, 0.3]), w([u, -0.1, 0]), w([u, 1.3, 0])], 0.03, { sides: 5 }); Y.m.quad(LINE, [[-0.95, 1.16], [0.95, 1.16], [0.95, 1.22], [-0.95, 1.22]].map(([u, z]) => A(u, lean(z) - 0.04, z)), { out: A(0, 3, 1) });
  for (const y of [-25.1, -44.4]) { const q = turned(x0 + 0.08, y, 90); Y.box([PAINT, "#24292c"], q, [-0.28, -0.03, 1.95], [0.28, 0.03, 2.45]); for (const k of span(0, 4)) for (const [s, color] of ["#e8e4d8", "#c9683f"].entries()) Y.box([PAINT, color], q, [-0.2 + s * 0.22, -0.03, 1.2 + k * 0.17], [-0.02 + s * 0.22, 0.03, 1.32 + k * 0.17]); }
}

/** The hut for barbecues: brick, with plants on an arched roof and white boards along the two arches. */
function huette(Y, light) {
  const [X0, X1, Y0, Y1] = [42, 48, -31.5, -27.3], [a, b, c, d] = [41.1, 49.1, -32.2, -26.5], h = Y.high([45, -29.4]), up = (x) => h + 2.42 + 0.56 * (1 - ((x - 45.1) / 4) ** 2), A = (x, y, z) => [...Y.flat([x, y]), z], n = light ? 4 : 14, W = (k) => a + ((b - a) * k) / n;
  for (const k of span(0, n)) {
    const [p, q] = [W(k), W(k + 1)], uv = (x, y) => [(x - a) / 2.2, (y - c) / 2.2], strip = (look, y0, z0, y1, z1, o) => Y.m.quad(look, [A(p, y0, up(p) + z0), A(q, y0, up(q) + z0), A(q, y1, up(q) + z1), A(p, y1, up(p) + z1)], o);
    strip(LOOK.sedum, c, 0, d, 0, { uv: [uv(p, c), uv(q, c), uv(q, d), uv(p, d)] });
    if (light) continue;
    strip(VERGE, c, -0.2, d, -0.2, { out: A(45, -29, h + 90) });
    for (const [y, s] of [[c, -1], [d, 1]]) { const [o, i] = [y + s * 0.03, y - s * 0.12]; strip(VERGE, o, -0.24, o, 0.06, { out: A(45, -29.4, h + 1) }); strip(VERGE, o, 0.06, i, 0.06); strip(VERGE, i, -0.02, i, 0.06, { out: A(45, y + s, h + 2.5) }); }
  }
  if (!light) for (const x of [a, b]) Y.m.box(ALU, [[x - 0.05, c], [x + 0.05, c], [x + 0.05, d], [x - 0.05, d]].map(Y.flat), up(x) - 0.2, up(x) + 0.03, { base: true });
  // The walls reach up to the arch.
  const m = light ? 2 : 8, side = (y, from, to) => span(0, m + 1).map((k) => [from + ((to - from) * k) / m, y]), walls = [...side(Y0, X0, X1), ...side(Y1, X1, X0)];
  Y.m.box([BRICK, BRICKS], walls.map(Y.flat), h - 0.4, walls.map(([x]) => up(x) - 0.2));
  if (light) return;
  // White shutters over the counters toward the pitch and the terrace, and the door.
  const part = (x, y, turn, list) => { const q = turned(x, y, turn); for (const [look, u0, u1, z0, z1, out] of list) Y.box(look, q, [u0, -out, z0], [u1, 0.05, z1]); }, SHUTTER = [PAINT, "#e3e6e5"], GLASS = [METAL, "#5d6a73"];
  const shutter = (u0, u1) => [[VERGE, u0 - 0.08, u1 + 0.08, 0.98, 2.16, 0.03], ...span(0, 8).map((k) => [SHUTTER, u0, u1, 1.04 + k * 0.135, 1.16 + k * 0.135, 0.05]), [ALU, u0 - 0.15, u1 + 0.15, 0.92, 0.98, 0.25]];
  part(45, Y1, 180, [...shutter(-2.3, -0.1), ...shutter(0.3, 2.5)]); part(X0, -29.4, -90, shutter(-1.3, 1.3)); part(X1, -29.6, 90, [[VERGE, -0.55, 0.55, 0, 2.1, 0.04], [GLASS, -0.44, 0.44, 0.12, 0.95, 0.06], [GLASS, -0.44, 0.44, 1.07, 1.98, 0.06]]);
  Y.bench(41.65, -29.4, -90, { long: 2.6, back: false, slats: TABLE });
}

function terrasse(Y, light) {
  // A large square parasol on one post.
  const c = [45.95, -21.95], q = turned(...c, 24), e = 2.45, h = Y.high(c), A = (u, v, z) => [...Y.flat(q([u, v])), h + z], corners = [[-e, -e], [e, -e], [e, e], [-e, e]], CLOTH = [PAINT, "#dfe2e3"];
  corners.forEach((p, i) => { const r = corners[(i + 1) % 4], m = p.map((v, j) => (v + r[j]) / 2); for (const [s, t] of [[p, m], [m, r]]) { const z = (o) => (o === m ? 2.5 : 2.36); Y.m.tri(CLOTH, [A(0, 0, 3.35), A(...s, z(s)), A(...t, z(t))]); Y.m.tri(CLOTH, [A(0, 0, 3.32), A(...s, z(s) - 0.03), A(...t, z(t) - 0.03)], { out: A(0, 0, 90) }); } });
  if (light) return;
  trim(Y, { board: VERGE, crest: CLUBGREEN });
  Y.pole(MAST, ...c, 3.4, 0.05, { sides: 8 }); for (const p of corners) Y.rod(ALU, [[0, 0, 3.1], [p[0] * 0.98, p[1] * 0.98, 2.34]].map(q), 0.018, { sides: 4 }); Y.box(LOOK.concrete, q, [-0.45, -0.45, 0], [0.45, 0.45, 0.16]);
  // Paving from the stand to the hut and around the clubhouse, with pale slabs set into it, and the lawn between.
  const LAWN = [[44.2, -12.4], [49.9, -12.4], [50.6, -15.4], [50.6, -22.9], [48.05, -22.9], [48.05, -19.1], [44.2, -19.1]];
  Y.area(LOOK.slabs, [[37.3, -32.5], [50.85, -32.5], [50.85, -14.5], [52.3, -14.5], [52.3, -13.1], [57, -13.1], [57, -14.5], [91.5, -14.5], [91.5, -9.3], [87.1, -9.3], [87.1, 6.8], [51.3, 6.8], [44.4, 12.35], [39.3, 12.35], [37.3, 13.8]], 0.03, { holes: [LAWN, [[45.2, -10], [48.8, -10], [48.8, 8.7], [45.2, 11.4]], rect(52, -8.7, 85.5, 3.5), rect(72.4, -11.7, 85.8, -9.3)] });
  for (const r of [rect(52.2, -12.2, 57.5, -10.1), rect(58.6, -14.2, 62.7, -10.9), rect(65.4, -14.1, 71.6, -10), rect(73, -14.4, 89.5, -12.7), rect(87.2, -11.9, 90.3, -9.6), rect(45.8, -22.75, 48, -19.1)]) Y.area(PALE, r, 0.08);
  Y.shrubs(rect(52.3, -14.5, 57, -13.1), { tall: 0.5, k: 5 }); Y.shrubs(rect(88, -15.6, 90.4, -14.6), { tall: 0.6, k: 9, bed: false });
  // Tables with benches: of wood in front of the clubhouse, and heavier ones under the parasol and behind the hedge.
  for (const x of [57.4, 59.5, 61.6, 63.7]) Y.picnic(x, -12.9, 90, { long: 2.2, look: TABLE, legs: [METAL, "#4d5f55"] }); Y.picnic(46.9, -20.9, 90, { long: 1.9, look: LOOK.dark, legs: LOOK.concrete }); Y.picnic(38.75, -15, 90, { long: 2.2, look: LOOK.gray, legs: LOOK.concrete }); for (const [x, y, t] of [[41, -21.7, 40], [49, -24.4, 10]]) { Y.rod(VERGE, [[x, y, 1.08], [x, y, 1.11]], 0.38, { sides: 14 }); Y.pole(LOOK.zinc, x, y, 1.08, 0.035); Y.rod(LOOK.zinc, [[x, y, 0], [x, y, 0.03]], 0.28, { sides: 10 }); }
  // Hedges around the seat, planters along the path with a fence behind them, a stone to sit on and bins.
  hedge(Y, [40.7, -11.4], [40.7, -18], 1, 1.35); hedge(Y, [37.2, -18.1], [40.2, -18.1], 0.9, 1.2);
  for (const [a, b] of [[-19.5, -25.3], [-26.1, -36.1]]) { for (const x of [37.35, 37.95]) Y.row(LOOK.concrete, [[x, a], [x, b]], 0.12, 0.35); for (const y of [a, b]) Y.row(LOOK.concrete, [[37.35, y], [37.95, y]], 0.12, 0.35); hedge(Y, [37.65, a - 0.15], [37.65, b + 0.15], 0.45, 0.75); }
  Y.fence([[38.3, -27.2], [38.3, -32.4]], { high: 2, color: FENCE, every: 2.6 }); Y.block(LOOK.pale, 50.4, -13, 0.6, 1.5, 0.45); Y.bin(49.6, -32, [PAINT, "#33383a"]); Y.bin(48.5, -26.9, [PAINT, "#33383a"]);
}

const FROM = `Everything is placed by the state's aerial photo of March 2026 (Geobasis NRW), and the club's own photos on ${CLUB} show how it looks. No measured plan was found.`;
const PARTS = {
  // The map's ground is flat under the pitch in squares of 8 m, so smaller ones would only add weight.
  platz: ["sportpark-lette-platz", { spot: [0, 0], squares: 4, name: "Kunstrasenplatz im Letter Sportpark", draw: platz, notes: `${FROM} The floodlights are 15.3 m tall, measured by their shadows and in the club's photo. The boards beside the pitch are plain, without names. Nets, rails and the backs of the shelters are simplified.` }],
  tennis: ["sportpark-lette-tennis", { spot: [71, -34], name: "Tennisplätze im Letter Sportpark", draw: tennis, notes: `${FROM} The fence is 3 m tall, measured in the club's photo. The boards for the score and the gate are partly estimates.` }],
  huette: ["sportpark-lette-grillhuette", { spot: [45, -29.4], name: "Grillhütte im Letter Sportpark", draw: huette, open: false, notes: `${FROM} The height of the arched roof is measured in the state's 3D mesh of June 2024. The shutters and the door are placed by the photos.` }],
  terrasse: ["sportpark-lette-terrasse", { spot: [46, -20], name: "Terrasse im Letter Sportpark", draw: terrasse, notes: `${FROM} The parasol's height, the tables, the planters and the shrubs are partly estimates.` }],
};
const wanted = process.argv.slice(2);
for (const [name, [id, o]] of Object.entries(PARTS)) if (!wanted.length || wanted.includes(name)) await putYard(id, { site: SPORTPARK, ...o });
