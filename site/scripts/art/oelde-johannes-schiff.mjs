// The church behind the tower of St. Johannes in Oelde: the nave with its buttresses and tall windows, the two side fronts, the southern wing, the choir, the chapel of brick, the sacristy, and the passage of concrete between them.
// Plans and roofs follow the outline on OpenStreetMap and the state's 3D mesh. The heights of windows and ledges were measured on photos.
import { pen, tone } from "./oelde-rathaus-kit.mjs";
import { buttress, course, foil, gablet, J, ledge, light, mold, pierced, pointed, recess, side, spandrel, spotOn, turnedAt } from "./oelde-gotik-kit.mjs";
import { L } from "./oelde-johannes-steine.mjs";

const { PI, cos, hypot, max, min, sin } = Math;
const LOW = 88.2, EAVES = 102, RIDGE = { y: 2.8, z: 112.65 }, WEST = -14.9, EAST = 30, MIDDLE = 2.75, WING = 20.4;
/** The walls of the nave aren't quite parallel. This is where they stand at `x`. */
const northAt = (x) => 13.75 + (x - WEST) * 0.0073, southAt = (x) => -8.08 + (x - WEST) * 0.0147;
/** The height of the nave's roof over a spot. Its eaves are level, and lie 0.3 m outside the walls. The southern wing goes on below them, less steeply. */
const roofAt = (x, y) => {
  const eave = (y > RIDGE.y ? northAt(x) : southAt(x)) + (y > RIDGE.y ? 0.3 : -0.3), z = RIDGE.z - ((y - RIDGE.y) / (eave - RIDGE.y)) * (RIDGE.z - EAVES);
  return y < eave && x > WING - 0.5 ? EAVES - (eave - y) * 0.62 : z;
};
const RIDGE_TILE = { kind: 3, color: "#4b4d51" }, GUTTER = { kind: 5, color: "#3b3e41" }, CONCRETE = { kind: 4, color: "#d9d2c4" }, TIMBER = { kind: 7, color: "#5b3a2b" };

export function nave(m, bare, phone) {
  const P = pen(m, { light: bare, phone });
  walls(P); front(P); roof(P); gable(P); wing(P); choir(P); chapel(P); sacristy(P); passage(P);
}

// ---- Parts that come back ----

/** A tall window in a deep opening: a splayed frame of ochre blocks, two or more lights with tracery, and stained glass. With `door` it reaches down to the ground, and `door` is the height of the slab over it. */
function tall(P, f, { c, w, z0, zs, zt, lights = 2, deep = 0.46, inside = 0.36, band = 0.24, door, look = L.glass }) {
  const a = pointed(c, w, z0, zs, zt), low = door ?? z0;
  if (P.light) return f.sheet({ kind: 8, color: "#434c56" }, a.ring(-0.25, 3, low), 0.03);
  const n = P.phone ? 3 : 7, d = -deep, half = w - inside, up = low + (door ? 0 : 0.42), foot = zs - 0.1, one = (2 * half) / lights;
  mold(P, f, L.ochre, a, P.phone ? [[-inside, d - 0.1], [-inside, d], [0, 0.006], [band, 0.006]] : [[-inside, d - 0.12], [-inside, d], [-inside * 0.72, d + 0.03], [-inside * 0.55, d * 0.55], [-inside * 0.3, d * 0.5], [-0.05, -0.05], [0, 0.006], [band, 0.006]], { n });
  if (!door) P.quad(L.cap, [f.at(c - w, 0.03, low), f.at(c + w, 0.03, low), f.at(c + half, d, up), f.at(c - half, d, up)], { uv: [[0, 0], [2 * w, 0], [2 * w - inside, 0.6], [inside, 0.6]].map((q) => spotOn(L.cap, ...q)) });
  const inner = a.ring(-inside, n, up - 0.1), at = (i) => c - half + one * (i + 0.5), top = zs + one * 0.42, front = d + 0.03, back = d - 0.08, r = min(half * 0.5, (a.peak(-inside) - top) * 0.44), eye = top + r * 0.95;
  f.sheet(look, inner, d - 0.1);
  // Every light has a head of its own, and over them sits a ring with four foils. What is left between the ribs is glass.
  for (let i = 0; i < lights; i++) { const head = pointed(at(i), one / 2, foot, zs - 0.05, top); f.solid(L.pale, spandrel(head, light(at(i), one / 2 - 0.05, foot, zs - 0.08, top - 0.09, one * 0.12, P.phone ? 6 : 12), P.phone ? 3 : 6), back, front); }
  f.solid(L.pale, foil(c, eye, 1, 0, r, 0, P.phone ? 8 : 20), back, front, { holes: [foil(c, eye, 4, r * 0.4, r * 0.42, 45, P.phone ? 8 : 24)] });
  if (!P.phone) mold(P, f, L.pale, a, [[-inside - 0.07, back], [-inside - 0.07, front], [-inside, front]], { n, low: foot });
  for (let i = 1; i < lights; i++) f.box(L.pale, at(i) - one / 2 - 0.05, at(i) - one / 2 + 0.05, up, zs, d - 0.08, d + 0.05, { skip: "tb" });
}
/** A door of brown boards under a slab of stone, at the foot of a tall window. */
function doorway(P, f, c, half, z, d) {
  if (P.light) return f.pane({ kind: 7, color: "#4b2b22" }, c - half, c + half, LOW, z, 0.03);
  f.box(L.cap, c - half - 0.02, c + half + 0.02, z - 0.02, z + 0.2, d - 0.1, d + 0.14, { skip: "" }); f.pane(L.door, c - half, c + half, LOW, z, d - 0.04);
  if (P.phone) return;
  const frame = { kind: 7, color: "#33231f" }; f.box(frame, c - 0.03, c + 0.03, LOW, z, d - 0.04, d + 0.005, { skip: "tb" });
  for (const s of [-1, 1]) for (const [q, h] of [[89, 0.75], [89.85, 0.75], [90.7, z - 90.8]]) { const [a, b] = [c + s * 0.09, c + s * (half - 0.07)].sort((p, r) => p - r); f.ring(frame, a, b, q, q + h, 0.06, d - 0.04, d, { skip: "" }); }
  f.box(L.iron, c + 0.05, c + 0.09, 89.8, 90.05, d, d + 0.05);
}
/** A gutter along a line, and pipes that lead down from it. */
const gutter = (P, line) => { if (!P.light) P.rod(J, GUTTER, line, 0.085, { sides: P.phone ? 4 : 7 }); };
const pipe = (P, list, r = 0.055) => { if (!P.light) P.rod(J, GUTTER, list, r, { sides: P.phone ? 3 : 7 }); };
/** A skylight: a frame of metal with a pane, flat on the roof whose height `up` gives. */
function hatch(P, x, y, up, wide = 0.55) {
  if (P.light) return;
  const o = wide / 2, ring = (r) => [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]], over = (h) => (a, b) => up(a, b) + h;
  ring(o).forEach((p, i, all) => { const q = all[(i + 1) % 4]; P.quad(L.zinc, [[...p, up(...p) - 0.1], [...q, up(...q) - 0.1], [...q, up(...q) + 0.12], [...p, up(...p) + 0.12]].map(J)); });
  P.plate(J, { kind: 5, color: "#b9bec2" }, ring(o), over(0.12)); P.plate(J, { kind: 8, color: "#39434e" }, ring(o - 0.07), over(0.13));
}
/** A flat side whose upper edge may slope: a list of [u, z], cut into strips so that soft shade has corners to lie on. */
function sloped(P, f, look, u0, u1, z0, top, { step = 1.6, d = 0 } = {}) {
  const n = P.plain ? 1 : max(1, Math.round((u1 - u0) / step));
  for (let i = 0; i < n; i++) { const a = u0 + ((u1 - u0) * i) / n, b = u0 + ((u1 - u0) * (i + 1)) / n; f.sheet(look, [[a, z0], [b, z0], [b, top(b)], [a, top(a)]], d); }
}

// ---- The nave ----

const NEW = { quoin: L.quoin, wall: L.white, stone: L.cap }, OLD = { quoin: L.corner, wall: L.gray, stone: L.slab };
/** The western part was built with the tower, of even blocks. Its buttresses end in small gables, and those of the older part under a slope. */
function pier(P, f, u, wide, d, old) {
  const [a, b] = [u - wide / 2, u + wide / 2];
  if (old) return buttress(P, f, OLD, a, b, LOW, [{ z: 89.7, d: d + 0.1 }, { z: 95.5, d }, { z: 99.4, d: d - 0.3 }], { cap: 0.3, last: 1.7 });
  buttress(P, f, NEW, a, b, LOW, [{ z: 89.5, d: d + 0.1 }, { z: 92.2, d }, { z: 95.6, d: d - 0.18 }, { z: 99.4, d: d - 0.42 }], { cap: 0.35, last: 0.2 });
  gablet(P, f, L.quoin, a, b, 99.45, 0.85, -0.1, d - 0.42, { cap: L.cap, o: 0.09 });
}
function walls(P) {
  const north = P.wall(J, [EAST, northAt(EAST)], [WEST, northAt(WEST)]), south = P.wall(J, [WEST, southAt(WEST)], [WING, southAt(WING)]), top = EAVES - 0.05;
  const sides = [
    { f: north, at: (x) => EAST - x, split: 3, ends: [0, EAST - WEST], windows: [{ x: 24.5, z0: 91.9, zt: 99.5 }, { x: 16.3, z0: 92.1, zt: 99.4 }, { x: 7.8, w: 1.4, zt: 100, door: true }, { x: -0.6, z0: 92.6, zt: 99.9 }, { x: -9.5, z0: 92.6, zt: 99.9 }], piers: [[29, 1.35], [20.5, 1.55], [12.2, 1.3], [3, 1.4], [-5, 1.35], [-14.08, 1.6]], pipes: [27.9, 13.4, -12.9], deep: 1.62 },
    { f: south, at: (x) => x - WEST, split: 3, ends: [0, WING - WEST], windows: [{ x: -9.2, z0: 92.6, zt: 99.9 }, { x: -0.7, z0: 92.6, zt: 99.9 }, { x: 7.9, w: 1.4, zt: 100, door: true }, { x: 16.2, z0: 92.1, zt: 99.4 }], piers: [[-13.8, 1.4], [-4.7, 1.5], [3.6, 1.5], [12.3, 1.35], [19.9, 1.0]], pipes: [4.7, 19.2], deep: 1.45 },
  ];
  for (const { f, at, split, ends, windows, piers, pipes, deep } of sides) {
    const arches = windows.map((w) => ({ ...w, c: at(w.x), w: w.w ?? 1.08 })).map((w) => ({ ...w, zs: w.zt - w.w * 1.45 })), middle = at(split), [a, b] = middle < at(-10) ? [[ends[0], middle, L.gray], [middle, ends[1], L.low]] : [[ends[0], middle, L.low], [middle, ends[1], L.gray]];
    for (const [u0, u1, look] of [a, b]) {
      const mine = arches.filter((w) => w.c > u0 && w.c < u1);
      if (P.light) f.field(look, u0, u1, LOW, top); else pierced(P, f, look, u0, u1, LOW, top - 0.19, mine.map((w) => pointed(w.c, w.w, w.door ? LOW : w.z0, w.zs, w.zt)));
      // Ledges run between the windows: a plinth all along, and a second one on the western part. A small cornice carries the gutter.
      const gaps = mine.filter((w) => w.door).reduce((list, w) => list.flatMap(([p, q]) => [[p, w.c - w.w - 0.24], [w.c + w.w + 0.24, q]]), [[u0, u1]]);
      if (!P.light) for (const [p, q] of gaps) { ledge(P, f, L.cap, p, q, 89.72, 0.12, { high: 0.16, face: 0.1, ends: false }); if (look === L.low) ledge(P, f, L.cap, p, q, 92.3, 0.12, { high: 0.16, ends: false }); }
    }
    for (const w of arches) { if (w.door) { tall(P, f, { ...w, z0: LOW, door: 92.05, inside: 0.5, deep: 0.75 }); doorway(P, f, w.c, w.w - 0.5, 91.85, -0.75); } else tall(P, f, w); }
    if (!P.light) f.sweep(L.ochre, [[ends[0], top], [ends[1], top]], [[-0.2, 0], [-0.16, 0.08], [-0.05, 0.12], [0, 0.2], [0.14, 0.22]], { ends: false });
    for (const [x, wide] of piers) pier(P, f, at(x), wide, deep, x > split + 1);
    for (const x of pipes) { const y = f === north ? northAt(x) : southAt(x), s = f === north ? 1 : -1; pipe(P, [[x, y + s * 0.3, 101.85], [x, y + s * 0.26, 101.6], [x, y + s * 0.09, 101.2], [x, y + s * 0.09, 88.7]]); }
  }
}
/** The nave's western wall on both sides of the tower: a tall window over a door, three small windows that climb with the roof, and a stepped edge of stone. */
function front(P) {
  const f = P.wall(J, [WEST, MIDDLE + 10.95], [WEST, MIDDLE - 10.85]), axis = 10.95, z = (e) => 103.5 + max(0, 10.4 - e) * 0.94;
  for (const s of [-1, 1]) {
    const far = s < 0 ? 10.95 : 10.85, U = (e) => axis + s * e, order = (p, q) => (s < 0 ? [U(q), U(p)] : [U(p), U(q)]), [a, b] = order(4.45, far), c = U(7.58), big = pointed(c, 1.3, LOW, 98.75, 100.95), ring = (list) => (s < 0 ? list : [...list].reverse());
    const small = [[6.75, 104.25], [7.95, 103.05], [9.15, 101.95]].map(([e, q]) => pointed(U(e), 0.36, q, q + 0.95, q + 1.5)), upper = ring([[U(far), 101.6], [U(4.45), 101.6], [U(4.45), z(4.45)], [U(10.4), 103.5], [U(far), 103.5]]);
    if (P.light) { f.field(L.white, a, b, LOW, 101.6); f.sheet(L.white, upper); }
    else { pierced(P, f, L.white, a, b, LOW, 101.6, [big]); f.sheet(L.white, upper, 0, { holes: P.phone ? [] : small.map((q) => q.ring(0, 5)) }); }
    tall(P, f, { c, w: 1.3, z0: LOW, zs: 98.75, zt: 100.95, door: 92.05, inside: 0.45, deep: 0.7, band: 0.12 }); doorway(P, f, c, 0.85, 91.85, -0.7);
    for (const q of small) {
      if (P.plain) f.sheet({ kind: 8, color: "#39434e" }, q.ring(0, 3), 0.02);
      else { mold(P, f, L.ochre, q, [[-0.13, -0.34], [-0.13, -0.2], [0, 0.006], [0.1, 0.006]], { n: 5 }); f.sheet(L.leaded, q.ring(-0.13, 5), -0.32); f.box(L.cap, q.c - 0.4, q.c + 0.4, q.z0 - 0.12, q.z0 + 0.02, -0.34, 0.07); }
    }
    // The parapet: its back over the roof, and the stones on top.
    const back = P.wall(J, [WEST + 0.55, MIDDLE - 10.85], [WEST + 0.55, MIDDLE + 10.95]), B = (e) => 10.85 - s * e, sheet = [[B(far), 101.7], [B(4.45), z(4.45) - 1.2], [B(4.45), z(4.45)], [B(10.4), 103.5], [B(far), 103.5]]; back.sheet(L.low, s < 0 ? sheet.reverse() : sheet);
    const edge = [[U(4.4), z(4.4)], [U(10.4), 103.5], [U(far + 0.05), 103.5]]; f.sweep(L.cap, s < 0 ? edge.reverse() : edge, P.light ? [[0, 0.05], [0.1, 0.05], [0.1, -0.6], [0, -0.6]] : [[-0.1, 0], [-0.06, 0.12], [0.03, 0.13], [0.16, -0.12], [0.16, -0.42], [0.03, -0.68], [-0.06, -0.67], [-0.1, -0.55]]);
    // The end of the parapet over the side of the nave.
    const y = MIDDLE - s * far, end = s < 0 ? P.wall(J, [WEST + 0.55, y], [WEST, y]) : P.wall(J, [WEST, y], [WEST + 0.55, y]); end.field(L.quoin, 0, 0.55, 101.5, 103.5);
    // The ledges, and the buttress at the corner.
    if (!P.light) { const [p, q] = order(4.45, 6.2), [r, t] = order(8.98, far); for (const [h, o] of [[89.6, 0.12], [92.3, 0.12]]) { ledge(P, f, L.cap, p, q, h, o, { high: 0.16, ends: false }); ledge(P, f, L.cap, r, t, h, o, { high: 0.16, ends: false }); } }
    pier(P, f, U(far - 0.62), 1.15, 1.35, false);
  }
}
function roof(P) {
  const o = 0.42, n = (x) => northAt(x) + o, s = (x) => southAt(x) - o, x0 = WEST + 0.5, x1 = EAST + 0.12;
  P.plate(J, L.tiles, [[x0, RIDGE.y], [x1, RIDGE.y], [x1, n(x1)], [x0, n(x0)]], roofAt, { along: [0, 1], step: 4 });
  P.plate(J, L.tiles, [[x0, s(x0)], [WING - 0.4, s(WING)], [WING - 0.4, RIDGE.y], [x0, RIDGE.y]], roofAt, { along: [0, -1], step: 4 });
  const bend = (x) => [x, southAt(x) - 0.3], edge = -18.75, lower = [[WING - 0.4, edge], [x1 + 0.5, edge], bend(x1 + 0.5), bend(WING - 0.4)];
  P.plate(J, L.tiles, [bend(WING - 0.4), bend(x1), [x1, RIDGE.y], [WING - 0.4, RIDGE.y]], roofAt, { along: [0, -1], step: 4 }); P.plate(J, L.tiles, lower, roofAt, { along: [0, -1], step: 4 });
  if (P.light) return;
  // The boards at the open sides of the wing's roof.
  for (const [x, a, b] of [[x1 + 0.5, edge, bend(x1 + 0.5)[1]], [WING - 0.4, bend(WING - 0.4)[1], edge]]) P.quad(RIDGE_TILE, [[a, -0.14], [b, -0.14], [b, 0.02], [a, 0.02]].map(([y, h]) => J([x, y, roofAt(x, y) + h])));
  P.rod(J, RIDGE_TILE, [[x0, RIDGE.y, RIDGE.z + 0.02], [x1, RIDGE.y, RIDGE.z + 0.02]], 0.13, { sides: P.phone ? 5 : 8 });
  // The undersides of the edges, and the gutters.
  for (const plan of [[[x0, northAt(x0)], [x1, northAt(x1)], [x1, n(x1)], [x0, n(x0)]], [[x0, s(x0)], [WING, s(WING)], [WING, southAt(WING)], [x0, southAt(x0)]], lower]) P.plate(J, TIMBER, plan, (x, y) => roofAt(x, y) - 0.04, { down: true });
  gutter(P, [x0, x1].map((x) => [x, n(x) + 0.03, roofAt(x, n(x)) - 0.02])); gutter(P, [x0, WING - 0.42].map((x) => [x, s(x) - 0.03, roofAt(x, s(x)) - 0.02])); gutter(P, [WING - 0.4, x1 + 0.5].map((x) => [x, edge - 0.03, roofAt(x, edge) - 0.02]));
  for (const [x, y] of [[-2, 11.2], [10.1, 11.2], [24.3, 11.2], [-13.4, -6.4], [-1.9, -5.6], [10.2, -5.6], [24.3, -5.6]]) hatch(P, x, y, roofAt);
}
/** The white gable over the choir, and the wall of rubble below it. */
function gable(P) {
  const f = P.wall(J, [EAST, southAt(EAST)], [EAST, northAt(EAST)]), y = (u) => southAt(EAST) + u, line = (u) => roofAt(EAST, y(u)) - 0.05, mid = RIDGE.y - southAt(EAST), hole = [[3.3, 103.5], [4.1, 103.5], [4.1, 104.2], [3.9, 104.36], [3.5, 104.36], [3.3, 104.2]];
  f.sheet(L.lime, [[0, EAVES - 0.1], [f.long, EAVES - 0.1], [f.long, line(f.long)], [mid, line(mid)], [0, line(0)]], 0.03, { holes: P.plain ? [] : [hole] });
  f.field(L.gray, 0, f.long, LOW, EAVES - 0.1); side(P, L.corner, [(z) => f.at(f.long - 0.5, 0.004, z), (z) => f.at(f.long, 0.004, z)], 0.5, 1, LOW, EAVES - 0.1);
  if (P.light) return;
  recess(P, f, L.black, hole, 0.3, { d: 0.03 }); f.sweep(L.ochre, [[0, EAVES - 0.1], [f.long, EAVES - 0.1]], [[-0.1, 0], [-0.08, 0.1], [0.02, 0.1], [0.08, 0.03]]);
  // Tiles cover the edge of the roof.
  for (const s of [-1, 1]) { const u = s < 0 ? -0.3 : f.long + 0.3, p = [[mid, line(mid) + 0.06], [u, line(u) + 0.06]]; f.sweep(RIDGE_TILE, s < 0 ? p.reverse() : p, [[-0.2, 0.13], [0.02, 0.14], [0.05, -0.1]]); }
}

// ---- The southern wing ----

/** A wing of 1959 or so: rubble on two sides, and toward the south a wall of small windows between ribs of concrete, like the passage beside the sacristy. */
function wing(P) {
  const y0 = southAt(WING), y1 = -18.3, x1 = EAST + 0.55, west = P.wall(J, [WING, y0], [WING, y1]), south = P.wall(J, [WING, y1], [x1, y1]), east = P.wall(J, [x1, y1], [x1, y0]), top = roofAt(25, y1) - 0.06;
  sloped(P, west, L.gray, 0, west.long, LOW, (u) => min(roofAt(WING, y0 - u) - 0.04, EAVES)); sloped(P, east, L.gray, 0, east.long, LOW, (u) => min(roofAt(x1, y1 + u) - 0.04, EAVES));
  P.wall(J, [x1, y0], [EAST, y0]).field(L.gray, 0, x1 - EAST, LOW, EAVES);
  if (P.light) return south.field(L.gray, 0, south.long, LOW, top);
  const u0 = 0.55, z0 = 90.5, n = 17, w = (south.long - 2 * u0) / n, rows = 4, h = (top - 0.25 - z0) / rows;
  south.field(L.gray, 0, south.long, LOW, z0); for (const [a, b] of [[0, u0], [south.long - u0, south.long]]) south.field(L.gray, a, b, z0, top); south.field(L.gray, u0, south.long - u0, top - 0.25, top);
  honeycomb(P, south, u0, z0, w, h, n, rows, { deep: 0.3, glazed: () => true });
  south.box(CONCRETE, u0 - 0.08, south.long - u0 + 0.08, z0 - 0.12, z0, 0, 0.1);
}
/** A wall of concrete boxes in rows. `glazed` says which of them have a pane at their back, and `skip` leaves some out. */
function honeycomb(P, f, u0, z0, w, h, n, rows, { deep = 0.24, rib = 0.045, glazed, skip = () => false }) {
  const pane = { kind: 8, color: "#3f4a54" }, shade = { ...CONCRETE, color: tone(CONCRETE.color, 0.9) };
  if (P.phone) { f.pane(CONCRETE, u0, u0 + n * w, z0, z0 + rows * h, 0); for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) if (!skip(i, j)) f.pane(glazed(i, j) ? pane : { ...CONCRETE, color: tone(CONCRETE.color, 0.72) }, u0 + i * w + rib, u0 + (i + 1) * w - rib, z0 + j * h + rib, z0 + (j + 1) * h - rib, 0.01); return; }
  for (let i = 0; i <= n; i++) f.pane(CONCRETE, u0 + i * w - (i ? rib : 0), u0 + i * w + (i < n ? rib : 0), z0, z0 + rows * h, 0);
  for (let j = 0; j <= rows; j++) for (let i = 0; i < n; i++) f.pane(CONCRETE, u0 + i * w + rib, u0 + (i + 1) * w - rib, z0 + j * h - (j ? rib : 0), z0 + j * h + (j < rows ? rib : 0), 0);
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { if (skip(i, j)) continue; const q = [u0 + i * w + rib, u0 + (i + 1) * w - rib, z0 + j * h + rib, z0 + (j + 1) * h - rib]; f.reveal(shade, ...q, 0, deep); f.pane(glazed(i, j) ? pane : shade, ...q, -deep); if (glazed(i, j) === 2) f.ring({ kind: 7, color: "#a98a60" }, ...q, 0.05, -deep, -deep + 0.05, { skip: "" }); }
}

// ---- The choir ----

const CHOIR = [[EAST, 9.05], [34.4, 9.1], [38.17, 9.1], [41.24, 6.04], [41.42, 1.25], [38.17, -1.95], [EAST, -2.05]].reverse(), TIP = [36, 3.1, 110.6];
function choir(P) {
  const top = 101.95, [s0, s1, e0, e1, n1] = CHOIR, N = [34.4, 9.1];
  for (const [a, b, c] of [[s0, s1, 6.05], [s1, e0], [e0, e1], [e1, n1], [n1, N, 2.12], [N, CHOIR.at(-1), null]]) {
    // The three sides of the end have wider windows than the two straight sides.
    const f = P.wall(J, a, b), at = c === undefined ? f.long / 2 : c, w = { c: at, w: c ? 0.76 : 0.86, z0: a === s0 ? 92.4 : 92.12, zs: 99.4, zt: 100.65, inside: c ? 0.15 : 0.21 };
    if (at === null) { f.field(L.gray, 0, f.long, LOW, top); continue; }
    if (P.light) f.field(L.gray, 0, f.long, LOW, top); else pierced(P, f, L.gray, 0, f.long, LOW, top, [pointed(w.c, w.w, w.z0, w.zs, w.zt)]);
    tall(P, f, { ...w, band: c ? 0.12 : 0.24, deep: 0.36 }); if (a === s0) buttress(P, f, OLD, 4.35, 4.97, 92, [{ z: 99.3, d: 1.07 }], { last: 1.1 });
  }
  const walk = CHOIR.slice(0, 6), eave = CHOIR.map((_, i) => outward(CHOIR, i, 0.42)), z = 101.9, faces = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 6]];
  if (!P.light) { course(P, J, L.cap, walk, [[0, 89.3], [0.1, 89.34], [0.1, 89.46], [0, 89.6]], { open: true }); course(P, J, L.ochre, CHOIR, [[0, 101.6], [0.08, 101.68], [0.12, 101.85], [0.2, 101.95]], { open: true }); }
  // The roof: two long sides that end at the white gable, and three that meet at the tip. Each side has tiles of its own direction.
  const back = [EAST + 0.03, TIP[1], TIP[2]], P3 = (i) => [...eave[i], z];
  for (const [i, j] of faces) {
    const [a, b] = [P3(i), P3(j)], long = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], uv = (p) => { const [x, y] = [p[0] - a[0], p[1] - a[1]]; return [(x * t[0] + y * t[1]) / L.tiles.size[0] + 40, 40 - hypot(-x * t[1] + y * t[0], p[2] - z) / 2.1]; };
    const corners = i === 0 ? [a, b, TIP, back] : i === 4 ? [a, b, back, TIP] : [a, b, TIP]; for (let k = 1; k + 1 < corners.length; k++) { const three = [corners[0], corners[k], corners[k + 1]]; P.tri(L.tiles, three.map(J), { uv: three.map(uv) }); }
  }
  if (P.light) return;
  P.rod(J, RIDGE_TILE, [back, TIP], 0.12, { sides: 6 }); for (const i of [1, 2, 3, 4]) P.rod(J, RIDGE_TILE, [TIP, P3(i)], 0.1, { sides: P.phone ? 4 : 6 });
  P.plate(J, TIMBER, eave, z - 0.03, { down: true });
  gutter(P, eave.map((p) => [...p, z - 0.03])); pipe(P, [[38.35, -2.3, 101.85], [38.33, -2.12, 101.3], [38.33, -2.12, 88.7]]); pipe(P, [[34.62, 9.5, 101.85], [34.62, 9.22, 101.3], [34.62, 9.22, 88.7]]);
  hatch(P, 33.2, 7.2, (x, y) => TIP[2] - (y - TIP[1]) * ((TIP[2] - z) / (eave[6][1] - TIP[1])), 0.45); hatch(P, 33.2, -1.3, (x, y) => TIP[2] - (TIP[1] - y) * ((TIP[2] - z) / (TIP[1] - eave[0][1])), 0.45);
  // The cross on the tip.
  P.turned(J, L.copper, [TIP[0], TIP[1]], [[0.13, TIP[2] - 0.1], [0.05, TIP[2] + 0.3], [0.11, TIP[2] + 0.38], [0.03, TIP[2] + 0.5]], { sides: 8 });
  const f = P.wall(J, [TIP[0], TIP[1] - 0.5], [TIP[0], TIP[1] + 0.5]), h = TIP[2] + 0.45; P.rod(J, L.copper, [[TIP[0], TIP[1], h], [TIP[0], TIP[1], h + 1.15]], 0.025, { sides: 5 }); P.rod(J, L.copper, [[TIP[0], TIP[1] - 0.33, h + 0.72], [TIP[0], TIP[1] + 0.33, h + 0.72]], 0.025, { sides: 5 });
  if (!P.phone) { for (const [u, q] of [[0.17, h + 0.72], [0.83, h + 0.72], [0.5, h + 1.15]]) f.boss(L.copper, [u, q], [[0.07, 0], [0.04, 0.03], [0, 0.03]], { sides: 6 }); f.boss(L.copper, [0.5, h + 0.72], [[0.15, 0], [0.15, 0.02], [0.11, 0.02], [0.11, 0]], { sides: 12 }); }
}
/** A corner of a plan moved outward, so that every side lies `far` meters farther out. */
function outward(plan, i, far) {
  const n = plan.length, way = (k) => { const [a, b] = [plan[k], plan[k + 1]], l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; }, a = way(max(0, i - 1)), b = way(min(n - 2, i)), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [plan[i][0] + ((a[0] + b[0]) / k) * far, plan[i][1] + ((a[1] + b[1]) / k) * far];
}

// ---- The chapel, the sacristy and the passage ----

/** The chapel of St. Columba: brick on a white base, under one slope that leans on the choir. */
function chapel(P) {
  const [x0, x1, y0, y1] = [29.7, 34.4, 9.1, 15.64], up = (y) => 101.7 - (y - y0) * 1.02, east = P.wall(J, [x1, y0], [x1, y1]), north = P.wall(J, [x1, y1], [x0, y1]), west = P.wall(J, [x0, y1], [x0, northAt(EAST)]), low = 89.62, top = up(y1) - 0.02, brick = L.brick;
  const ew = pointed(2.5, 0.9, 90.42, 92.1, 93.42), nw = pointed(2.86, 0.9, 90.42, 92.1, 93.42);
  if (P.light) { sloped(P, east, brick, 0, east.long, LOW, (u) => up(y0 + u)); north.field(brick, 0, north.long, LOW, top); }
  else {
    pierced(P, east, brick, 0, east.long, low, 94.7, [ew]); pierced(P, north, brick, 0, north.long, low, top, [nw]);
    // Over the ledge the wall ends under the slope of the roof. It has two small windows and a wooden shutter.
    const small = [[1.62, 96.2, 0.4, 1.02], [1.45, 99, 0.3, 0.62], [3.77, 95.02, 0.54, 1.7]]; east.sheet(brick, [[0, 94.7], [east.long, 94.7], [east.long, up(y1)], [0, up(y0)]], 0, { holes: small.map(([u, z, w, h]) => [[u, z], [u + w, z], [u + w, z + h], [u, z + h]]) });
    small.forEach(([u, z, w, h], i) => { east.reveal(brick, u, u + w, z, z + h, 0, 0.16); east.pane(i === 2 ? TIMBER : { kind: 8, color: "#2f3942" }, u, u + w, z, z + h, -0.14); });
    for (const [f, w] of [[east, ew], [north, nw]]) tall(P, f, { c: w.c, w: w.w, z0: w.z0, zs: w.zs, zt: w.zt, lights: 3, inside: 0.16, band: 0.17, deep: 0.26 });
    ledge(P, east, brick, 0, east.long, 94.78, 0.06, { high: 0.05, face: 0.05, ends: false });
  }
  west.field(brick, 0, west.long, low, top); for (const f of [east, north, west]) { f.field(L.base, -0.05, f.long + 0.05, LOW, low, { d: 0.05 }); if (!P.light) f.box(L.base, -0.05, f.long + 0.05, low - 0.01, low, 0, 0.05, { skip: "lrfb" }); }
  const o = 0.3, roofed = [[EAST + 0.03, y0], [x1 + 0.15, y0], [x1 + 0.15, y1 + o], [x0 - 0.1, y1 + o], [x0 - 0.1, northAt(EAST) + 0.1], [EAST + 0.03, northAt(EAST) + 0.1]]; P.plate(J, L.tiles, roofed, (x, y) => up(y) + 0.06, { along: [0, 1], step: 3 });
  if (P.light) return;
  P.plate(J, TIMBER, roofed, (x, y) => up(y) + 0.02, { down: true }); east.sweep(RIDGE_TILE, [[0, up(y0)], [east.long + o, up(y1 + o)]], [[-0.1, 0], [-0.1, 0.16], [0.08, 0.17], [0.1, 0.05]]);
  gutter(P, [x0 - 0.1, x1 + 0.15].map((x) => [x, y1 + o + 0.05, up(y1 + o) + 0.02])); pipe(P, [[x0 - 0.02, y1 + 0.3, 94.6], [x0 - 0.05, y1 + 0.1, 94.2], [x0 - 0.05, y1 + 0.1, 88.7]]);
}

const ROOM = { x: 39.71, n: -6.85, s: -12.5, eaves: 95.15, ridge: 101, y: -9.68, tip: 36.2 };
/** The sacristy: cream plaster on a base of stone, buttresses at the corners, a row of four round-headed windows, and a steep roof. */
function sacristy(P) {
  const { x, n, s, eaves, ridge, y, tip } = ROOM, base = 89.75, east = P.wall(J, [x, s], [x, n]), north = P.wall(J, [x, n], [EAST, n]), south = P.wall(J, [EAST + 0.55, s], [x, s]), dull = L.base;
  for (const f of [east, north, south]) { f.field(dull, -0.08, f.long + 0.08, LOW, base, { d: 0.08 }); if (!P.light) { ledge(P, f, L.cap, 0, f.long, base + 0.08, 0.08, { high: 0.08, face: 0.04, ends: false }); f.sweep(L.cap, [[0, eaves + 0.04], [f.long, eaves + 0.04]], [[-0.3, 0], [-0.22, 0.07], [-0.08, 0.1], [0, 0.18]], { ends: false }); } }
  // Four windows in one frame of stone, each with a round head that holds a smaller arch and a round eye.
  const c = -9.69 - s, wide = 1.41, z0 = 92.13, z1 = 93.8, row = [-0.94, -0.315, 0.31, 0.935], arch = (u, r, low, foot, n = P.phone ? 5 : 10) => [[u - r, low], [u + r, low], ...Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * PI; return [u + r * cos(a), foot + r * sin(a)]; })];
  if (P.light) { for (const f of [east, north, south]) f.field(L.plaster, 0, f.long, base, eaves); east.pane({ kind: 8, color: "#39434e" }, c - 1.2, c + 1.2, z0 + 0.25, z1 - 0.2, 0.02); }
  else {
    east.field(L.plaster, 0, east.long, base, eaves, { holes: [[c - wide, c + wide, z0, z1]] }); for (const f of [north, south]) f.field(L.plaster, 0, f.long, base, eaves);
    east.solid(L.slab, [[c - wide, z0], [c + wide, z0], [c + wide, z1], [c - wide, z1]], -0.16, 0.025, { holes: row.map((o) => arch(c + o, 0.262, z0 + 0.27, 93.4)) }); east.pane(L.leaded, c - 1.25, c + 1.25, z0 + 0.2, z1 - 0.1, -0.2);
    if (!P.phone) for (const o of row) { east.solid(L.pale, arch(c + o, 0.262, 93.06, 93.4), -0.18, -0.09, { holes: [arch(c + o, 0.21, 93.07, 93.09), foil(c + o, 93.48, 1, 0, 0.125, 0, 16)] }); east.box(L.iron, c + o - 0.26, c + o + 0.26, 92.72, 92.75, -0.19, -0.15, { skip: "lr" }); }
  }
  // The buttresses at the corners stand diagonally, so they begin half a width inside the corner.
  for (const [px, py, deg, deep] of [[x - 0.34, n - 0.34, 45, 1.32], [x - 0.34, s + 0.34, -45, 1.37], [35.4, s, -90, 0.85]]) {
    const G = turnedAt(J, px, py, deg), f = P.wall(G, [0, -0.47], [0, 0.47]);
    buttress(P, f, { quoin: { ...L.plaster, size: [1, 1] }, wall: L.plaster, stone: L.slab }, 0, 0.94, base, [{ z: 92.9, d: deep }, { z: 93.8, d: deep - 0.4 }], { cap: 0.4, last: 0.9 }); P.block(G, dull, -0.2, deep + 0.09, -0.55, 0.55, LOW, base + 0.02, { cap: L.slab });
  }
  // The roof, with the ridge running into the wall of the wing.
  const o = 0.3, z = eaves + 0.06, A = [EAST + 0.03, s - o, z], B = [x + o, s - o, z], C = [x + o, n + o, z], D = [EAST + 0.03, n + o, z], T = [tip, y, ridge], R = [EAST + 0.03, y, ridge];
  const sheet = (corners, along) => { const uv = ([a, b, h]) => [(along === "x" ? a : b) / L.tiles.size[0] + 40, 40 - ((h - z) * (along === "x" ? hypot(ridge - z, y - s + o) : hypot(ridge - z, x + o - tip))) / (ridge - z) / 2.1]; for (let k = 1; k + 1 < corners.length; k++) { const three = [corners[0], corners[k], corners[k + 1]]; P.tri(L.tiles, three.map(J), { uv: three.map(uv) }); } };
  sheet([A, B, T, R], "x"); sheet([B, C, T], "y"); sheet([C, D, R, T], "x");
  if (P.light) return;
  P.plate(J, TIMBER, [A, B, C, D], z - 0.02, { down: true }); for (const q of [[R, T], [T, B], [T, C]]) P.rod(J, RIDGE_TILE, q, 0.1, { sides: P.phone ? 4 : 6 }); gutter(P, [A, B, C, D].map(([a, b]) => [a, b, z - 0.02]));
  // A ramp of steel with its railings beside the wall, and a pipe for smoke.
  const G = turnedAt(J, x + 0.1, -9.9, 0); P.block(G, { kind: 5, color: "#8f9498" }, 0, 1.45, -1, 1, 88.95, 89.05); if (!P.phone) for (const v of [-1, 1]) { P.rod(G, L.zinc, [[0.05, v, 88.9], [0.05, v, 90], [1.45, v, 90], [1.45, v, 88.9]], 0.022, { sides: 6 }); P.rod(G, L.zinc, [[0.05, v, 89.5], [1.45, v, 89.5]], 0.014, { sides: 5 }); P.rod(G, L.zinc, [[0.05, v, 89.95], [1.45, v, 89.1]], 0.012, { sides: 5 }); }
  P.rod(J, { kind: 5, color: "#a5abb0" }, [[33.6, -2.75, 92.2], [33.6, -2.75, 103.2]], 0.13, { sides: P.phone ? 5 : 10 });
}
/** The flat passage between the sacristy and the choir: a front of concrete boxes, some with a pane, and a door of boards on three steps. */
function passage(P) {
  const x = 38, [y0, y1] = [ROOM.n, -1.95], f = P.wall(J, [x, y0], [x, y1]), n = 10, w = f.long / n, z0 = 89.35, h = 0.53, zt = z0 + 5 * h, panes = new Set(["1,3", "2,3", "7,3", "8,3", "4,4", "5,4"]);
  P.block(J, L.lead, EAST, x + 0.18, y0, y1, zt, 92.2, { cap: { kind: 7, color: "#6d6b66" }, under: L.lead }); f.field(L.plaster, 0, f.long, LOW, z0);
  if (P.light) { f.field(CONCRETE, 0, f.long, z0, zt); return f.pane({ kind: 7, color: "#4b2b22" }, 4 * w, 6 * w, z0, z0 + 4 * h, 0.02); }
  honeycomb(P, f, 0, z0, w, h, n, 5, { skip: (i, j) => i > 3 && i < 6 && j < 4, glazed: (i, j) => (panes.has(`${i},${j}`) ? 2 : 0) });
  f.pane({ ...L.door, color: "#e0a98c" }, 4 * w + 0.02, 6 * w - 0.02, z0, z0 + 4 * h - 0.02, P.phone ? 0.02 : -0.08); if (!P.phone) { f.reveal(TIMBER, 4 * w + 0.02, 6 * w - 0.02, z0, z0 + 4 * h - 0.02, 0.01, 0.1); f.box(L.zinc, 4 * w + 0.12, 4 * w + 0.16, 90.3, 90.5, -0.08, -0.02); }
  for (let i = 0; i < 3; i++) f.box(L.cap, 4 * w - 0.15, 6 * w + 0.15, 88.6 + (i ? 0.25 + (i - 1) * 0.17 : 0), 89.35 - (2 - i) * 0.17, 0, 0.45 + (2 - i) * 0.3, {});
  if (!P.phone) P.rod(J, L.zinc, [[x + 1.05, y0 + 4 * w - 0.2, 88.9], [x + 1.05, y0 + 4 * w - 0.2, 89.9], [x + 0.1, y0 + 4 * w - 0.2, 90.3]], 0.022, { sides: 6 });
}
