// What Gothic churches are made of: pointed arches, moldings, tracery, buttresses, crockets, pinnacles and carved figures, and the pictures of their stone.
// It adds to the tools `P` from `pen` in oelde-rathaus-kit.mjs. Points are [x, y, z] in a grid `F` of the building's own, and heights are meters above the sea.
// Every picture is drawn by the code below, and none is a photo.
import { chances, grid, rad, relief, smooth, spotOn } from "./oelde-rathaus-kit.mjs";
import { around } from "./oelde-rathaus-things.mjs";
import { cloud, mix, rgb } from "./oelde-park-kit.mjs";
import { mesh } from "./sculpt.mjs";
import { cross, plus, sub, unit } from "./tools.mjs";

const { PI, abs, acos, ceil, cos, floor, hypot, max, min, round, sin, sqrt } = Math;

// ---- Outlines ----

/** A pointed arch over an opening that is 2 `w` wide around `c`. Its sides stand from `z0` to `zs`, and its point is at `zt`. Around it, `k` meters farther out, every curve keeps its center. */
export function pointed(c, w, z0, zs, zt) {
  const h = zt - zs, r = (w * w + h * h) / (2 * w), off = r - w, angle = (k) => acos(off / (r + k));
  /** The right half of the head, from its foot to its point. */
  const half = (k, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (angle(k) * i) / n; return { p: [c - off + (r + k) * cos(a), zs + (r + k) * sin(a)], out: [cos(a), sin(a)] }; }), other = ({ p, out }) => ({ p: [2 * c - p[0], p[1]], out: [-out[0], out[1]] });
  const arch = {
    c, w, z0, zs, zt,
    /** Its point, `k` meters farther out. */
    peak: (k = 0) => zs + (r + k) * sin(angle(k)),
    /** How high the head is over the spot `u`. */
    top: (u, k = 0) => zs + sqrt(max(0, (r + k) ** 2 - (abs(u - c) + off) ** 2)),
    /** Its outline, counterclockwise from the lower left corner. */
    ring: (k = 0, n = 8, low = z0) => { const a = half(k, n); return [[c - w - k, low], [c + w + k, low], ...a.map((q) => q.p), ...a.slice(0, -1).reverse().map((q) => other(q).p)]; },
    /** Its edge from the left foot over the point to the right foot, each spot with the way out. `every` cuts the straight sides into pieces, because soft shade is kept only at corners. */
    edge: (k = 0, n = 8, { every = 1.35, low = z0 } = {}) => {
      const a = half(k, n), m = max(1, round((zs - low) / every)), side = Array.from({ length: low < zs - 1e-6 ? m : 0 }, (_, i) => ({ p: [c + w + k, low + ((zs - low) * i) / m], out: [1, 0] })), right = [...side, ...a];
      return [...right.map(other), ...right.reverse()];
    },
  };
  return arch;
}
/** The light of a window: a pointed opening whose head is bent into three foils. `cusp` is how far the two points between them stand in. */
export function light(c, w, z0, zs, zt, cusp, n) {
  const a = pointed(c, w, z0, zs, zt), e = a.edge(0, n / 2, { every: 99 }).slice(1, -1).reverse(), out = [[c - w, z0], [c + w, z0]];
  e.forEach(({ p, out: o }, i) => { const t = (i / (e.length - 1)) * 3, k = t < 0.4 || t > 2.6 ? 0 : cusp * max(0, 1 - abs(sin(t * PI)) * 1.25); out.push([p[0] - o[0] * k, p[1] - o[1] * k]); });
  return out;
}
/** The stone between the pointed head of `arch` and the opening of a light in it, as one outline. */
export const spandrel = (arch, open, n) => { const [first, ...rest] = arch.ring(0, n); return [...rest, first, open[0], ...open.slice(2).reverse(), open[1]]; };
/** A ring of `n` foils around [c, z]: circles with the radius `q`, whose middles are `e` meters away from it. `turn` is where the first one lies, in degrees. */
export const foil = (c, z, n, e, q, turn, steps) => Array.from({ length: steps }, (_, i) => {
  const a = (i / steps) * 2 * PI; let far = 0;
  for (let j = 0; j < n; j++) { const b = a - rad(turn) - (j * 2 * PI) / n, s = e * sin(b); if (abs(s) < q) far = max(far, e * cos(b) + sqrt(q * q - s * s)); }
  return [c + far * cos(a), z + far * sin(a)];
});

/** An outline through `points` whose sides are bent: `sag` says for each side how far its middle lies outside the straight line. */
export const bent = (points, sag, steps) => points.flatMap(([x, y], i) => { const [a, b] = points[(i + 1) % points.length], l = hypot(a - x, b - y), g = sag[i]; return Array.from({ length: steps }, (_, j) => { const t = j / steps, h = 4 * g * t * (1 - t); return [x + (a - x) * t + ((b - y) / l) * h, y + (b - y) * t - ((a - x) / l) * h]; }); });

// ---- On a wall ----

/** A molding along the edge of an arch. `profile` is a list of [k, d] from the inside to the outside: how far each edge lies outside the arch, and how far it stands out from the wall. `tint` may be a function of the edge, the piece and the number of pieces. */
export function mold(P, f, look, arch, profile, { n = P.phone ? 4 : 9, every = P.phone ? 9 : 1.35, low, tint } = {}) {
  const lists = profile.map(([k]) => arch.edge(k, n, { every, low })), zero = f.at(0, 0, 0), way = (u, d, z) => sub(f.at(u, d, z), zero);
  let far = 0;
  for (let i = 0; i + 1 < lists[0].length; i++) {
    const long = hypot(...sub(lists[0][i + 1].p, lists[0][i].p)); let across = 0;
    for (let j = 0; j + 1 < profile.length; j++) {
      const [a, b] = [profile[j], profile[j + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), at = (e, q, [, d]) => f.at(lists[q][e].p[0], d, lists[q][e].p[1]);
      // On both sides of the point the curve turns, so the light turns too.
      const N = (e) => { const { out, p } = lists[j][e], o = abs(p[0] - arch.c) < 1e-6 ? (e === i ? lists[j][i + 1].out : lists[j][i].out) : out; return way(-o[0] * (b[1] - a[1]), b[0] - a[0], -o[1] * (b[1] - a[1])); };
      P.quad(look, [at(i, j, a), at(i + 1, j, a), at(i + 1, j + 1, b), at(i, j + 1, b)], { tint: typeof tint === "function" ? tint(j, i, lists[0].length - 1) : tint, normals: [N(i), N(i + 1), N(i + 1), N(i)], uv: [[far, across], [far + long, across], [far + long, across + l], [far, across + l]].map((q) => spotOn(look, ...q)) });
      across += l;
    }
    far += long;
  }
}
/** A wall with pointed openings. It is cut into pieces around them, because soft shade is kept only at corners. `square` are more openings, as [u0, u1, z0, z1], and `d` is how far the wall stands out. */
export function pierced(P, f, look, u0, u1, z0, z1, arches, { step = 1.5, n = P.plain ? 4 : 8, square = [], d = 0 } = {}) {
  const holes = arches.map((a) => [a.c - a.w, a.c + a.w, a.z0, a.zt]), cuts = [u0, ...(P.phone ? holes.flatMap((h) => h.slice(0, 2)).sort((a, b) => a - b) : []), u1];
  // A phone gets one piece between two openings. It must end at them, where light falls on it: a corner behind a buttress would make all of it dark.
  for (let i = 0; i + 1 < cuts.length; i++) f.field(look, cuts[i], cuts[i + 1], z0, z1, { step, d, holes: [...holes, ...square] });
  for (const a of arches) { const e = a.edge(0, n, { low: a.zs }).map((q) => q.p); for (const [half, corner] of [[e.slice(0, n + 1), [a.c - a.w, a.zt]], [e.slice(n + 1), [a.c + a.w, a.zt]]]) f.sheet(look, [...half, corner], d); }
}
/** A hollow in a wall, `deep` meters into it from the depth `d`. `back` is the tint of its back. */
export function recess(P, f, look, ring, deep, { d = 0, tint, back = tint } = {}) { f.sheet(look, ring, d - deep, { tint: back }); f.solid(look, ring, d, d - deep, { front: false, tint }); }
/** The sloping sill of a window around `c`: from half its width, depth and height at the front to the same three at the back. */
export const sill = (P, f, look, c, [w, d, z], [w1, d1, z1]) => P.quad(look, [f.at(c - w, d, z), f.at(c + w, d, z), f.at(c + w1, d1, z1), f.at(c - w1, d1, z1)], { uv: [[0, 0], [2 * w, 0], [w + w1, 0.6], [w - w1, 0.6]].map((q) => spotOn(look, ...q)) });
/** A hood over an arch, from the height `low` up, with leaves of the size `leaf` on its edge. Each half of the edge has `spots` places for them, and `at` says which of these have one, counted from the foot. */
export function hood(P, f, look, arch, { low, n, spots, at, leaf }) {
  mold(P, f, look, arch, [[0, -0.02], [0, 0.1], [0.05, 0.14], [0.13, 0.12], [0.17, 0]], { n, low });
  const W = standing(f), edge = arch.edge(0.15, spots, { every: 9, low: low + 0.3 });
  for (const i of at) for (const s of [1, -1]) { const { p, out } = edge.at(s > 0 ? i : -1 - i); crocket(P, W, look, [0.08, ...p], [0.25, ...out], [0, s * out[1], abs(out[0])], leaf); }
}
/** A wall as a grid of its own: x stands out from it, and y runs along it. */
export const standing = (f) => ([d, u, z]) => f.at(u, d, z);
/** The spots between `a` and `b` where a long piece is cut, so that its shade doesn't come from its two ends alone. */
const inPieces = (P, a, b) => { const n = P.light ? 1 : max(1, round((b - a) / 2)); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); };
/** A straight ledge from `u0` to `u1` whose upper side slopes, so that rain runs off: `out` meters wide, with its upper edge at `z` on the wall. */
export const ledge = (P, f, look, u0, u1, z, out, { high, face = 0.12, ends = true }) => f.sweep(look, inPieces(P, u0, u1).map((u) => [u, z]), P.light ? [[-high, 0], [-high, out], [0, 0]] : [[-high - face - 0.06, 0], [-high - face, out * 0.45], [-high - face + 0.02, out * 0.8], [-high - face + 0.02, out], [-high, out], [0, 0]], { ends });
/** One side of a pier, from [u0, d0] to [u1, d1] as someone outside sees it: a wall whose picture has blocks at both edges. `from` and `to` say which part of its width is shown, in meters, so that a wide side can show the blocks at one edge only. */
export function side(P, f, look, [u0, d0], [u1, d1], from, to, z0, z1) {
  const n = P.plain ? 1 : max(1, round((z1 - z0) / 1.6));
  for (let i = 0; i < n; i++) { const [p, q] = [i, i + 1].map((k) => z0 + ((z1 - z0) * k) / n); P.quad(look, [f.at(u0, d0, p), f.at(u1, d1, p), f.at(u1, d1, q), f.at(u0, d0, q)], { uv: [[from, p], [to, p], [to, q], [from, q]].map((e) => spotOn(look, ...e)) }); }
}
/**
 * A buttress that gets narrower toward its top. `stages` go from the bottom up, each with the height `z` where it ends and how far it stands out, `d`. Between two of them lies a sloping cap, `cap` meters high, and on top one of `last` meters. Above the stage number `narrow` it is also a little narrower.
 * The look `quoin` has blocks at both edges, and `wall` is what lies between them on a deep side. From far away it is one plain pier.
 */
export function buttress(P, f, { quoin, wall, stone }, a, b, z, stages, { cap = 0.45, last, narrow }) {
  const all = P.light ? [{ z: stages.at(-1).z, d: stages[stages.length >> 1].d }] : stages, o = P.light ? 0 : 0.07, t = P.light ? 0 : 0.1;
  all.forEach(({ z: end, d }, i) => {
    const next = all[i + 1], wide = min(0.5, d), rise = end + (next ? cap : last), q = i + 1 === narrow && next ? 0.12 : 0, back = next?.d ?? -0.02;
    side(P, f, quoin, [a, d], [b, d], 0, 1, z, end); side(P, f, quoin, [b, d], [b, d - wide], 0, wide, z, end); side(P, f, quoin, [a, d - wide], [a, d], 1 - wide, 1, z, end);
    if (d > wide + 0.05) { side(P, f, wall, [b, d - wide], [b, 0], 0, d - wide, z, end); side(P, f, wall, [a, 0], [a, d - wide], 0, d - wide, z, end); }
    // The cap: a slope with an edge that stands out all around.
    const [u, v, u1, v1] = [a - o, b + o, a - o + q, b + o - q];
    P.quad(stone, [f.at(u, d + o, end + t), f.at(v, d + o, end + t), f.at(v1, back, rise), f.at(u1, back, rise)], { uv: [[a, 0], [b, 0], [b, 0.6], [a, 0.6]].map((e) => spotOn(stone, ...e)) });
    if (!P.light) f.box(stone, u, v, end, end + t, 0, d + o, { skip: "t" });
    for (const [p, r, s] of [[u, u1, 1], [v, v1, -1]]) { const c = [f.at(p, 0, end + t), f.at(p, d + o, end + t), f.at(r, back, rise), f.at(r, 0, rise)]; P.quad(stone, s > 0 ? c : c.reverse(), { uv: [[0, 0], [d, 0], [back, rise - end], [0, rise - end]].map((e) => spotOn(stone, ...e)) }); }
    z = end + t; a += q; b -= q;
  });
}

/** The corners of a plan, each moved so that every side lies `far` meters farther out. They run counterclockwise, and with `open` the plan is a line with two ends. */
export function offset(plan, far, { open = false } = {}) {
  const n = plan.length, way = (i) => { const [a, b] = [plan[(i + n) % n], plan[(i + 1 + n) % n]], l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; };
  return plan.map((p, i) => { const a = way(open && i === 0 ? 0 : i - 1), b = way(open && i === n - 1 ? n - 2 : i), k = far / (1 + a[0] * b[0] + a[1] * b[1]); return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k]; });
}
/** A molding around a plan, as in `offset`. `profile` is a list of [out, z] from the bottom up. */
export function course(P, F, look, plan, profile, { open = false, tint } = {}) {
  const rings = profile.map(([d, z]) => offset(plan, d, { open }).map((p) => [...p, z])), n = plan.length; let up = 0;
  for (let j = 0; j + 1 < profile.length; j++) {
    const l = hypot(...sub(profile[j + 1], profile[j]));
    for (let i = 0; i < (open ? n - 1 : n); i++) { const k = (i + 1) % n, long = hypot(...sub(plan[k], plan[i])); P.quad(look, [rings[j][i], rings[j][k], rings[j + 1][k], rings[j + 1][i]].map(F), { tint, uv: [[0, up], [long, up], [long, up + l], [0, up + l]].map((q) => spotOn(look, ...q)) }); }
    up += l;
  }
}
/** One side of a roof. Its corners [x, y, z] run counterclockwise for whoever looks at it, the first two along the eave, and a third corner alone is its tip. Tiles lie along the eave, and their rows are counted up the slope. */
export function slope(P, F, look, [a, b, c, d = c], { step = 4 } = {}) {
  const ab = sub(b, a), t = unit(ab), spot = (p) => { const v = sub(p, a), x = v[0] * t[0] + v[1] * t[1] + v[2] * t[2]; return spotOn(look, x, hypot(...plus(v, t, -x))); };
  const n = P.plain ? 1 : max(1, round(hypot(...ab) / step)), m = P.plain ? 1 : max(1, round(hypot(...sub(d, a)) / step)), at = (i, j) => { const [p, q] = [plus(a, ab, i / n), plus(d, sub(c, d), i / n)]; return plus(p, sub(q, p), j / m); };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const four = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; P.quad(look, four.map(F), { uv: four.map(spot) }); }
}

// ---- Free-standing stone ----

/** An egg-shaped lump of stone. `axes` are its three half axes. */
function lump(P, F, look, o, [a, b, c]) {
  const sides = 6, rows = 3, [x, y, z] = cross(a, b), axes = x * c[0] + y * c[1] + z * c[2] > 0 ? [a, b, c] : [b, a, c];
  const zero = F([0, 0, 0]), at = (i, k) => { const a = (i / rows - 0.5) * PI, b = (k / sides) * 2 * PI, w = [cos(a) * cos(b), cos(a) * sin(b), sin(a)], n = [0, 1, 2].map((j) => axes.reduce((t, x, q) => t + (x[j] * w[q]) / hypot(...x) ** 2, 0)); return { p: F(axes.reduce((t, x, q) => plus(t, x, w[q]), o)), n: sub(F(n), zero) }; };
  for (let i = 0; i < rows; i++) for (let k = 0; k < sides; k++) { const c = [at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)]; P.quad(look, c.map((q) => q.p), { normals: c.map((q) => q.n) }); }
}
/** A carved leaf that grows out of an edge at `o` and curls up. `out` leads away from the edge, `up` along it, both of length 1, and `s` is its size in meters. */
export function crocket(P, F, look, o, out, up, s) {
  const wide = unit(cross(up, out)), at = (a, b, c) => F(plus(plus(plus(o, out, a * s), up, b * s), wide, c * s));
  if (P.phone) { const tip = at(1, 0.45, 0), foot = [at(0, -0.35, -0.3), at(0, -0.35, 0.3), at(0, 0.45, 0)]; for (const i of [0, 1, 2]) P.tri(look, [foot[i], foot[(i + 1) % 3], tip]); return; }
  if (s > 0.24) {
    // A large one is a bunch: a leaf that curls over in the middle, and one on each side.
    const u = (a, b, c) => plus(plus(out.map((v) => v * a * s), up, b * s), wide, c * s), leaf = (at, ...axes) => lump(P, F, look, plus(o, u(...at)), axes.map((v) => u(...v)));
    leaf([0.12, 0, 0], [0, 0, 0.3], [0.3, 0, 0], [0, 0.42, 0]); leaf([0.5, 0.16, 0], [0, 0, 0.24], [0.26, 0.12, 0], [-0.08, 0.2, 0]);
    for (const c of [-1, 1]) leaf([0.3, -0.12, c * 0.36], [-0.06, 0, 0.2], [0.24, 0, 0.1 * c], [0, 0.25, 0]);
    return;
  }
  const rings = [[-0.1, 0, 0.26, 0.3], [0.5, 0.05, 0.42, 0.26], [0.95, 0.38, 0.42, 0.24], [0.86, 0.74, 0.22, 0.12]].map(([a, b, w, h], i) => { const [p, q] = [[0, 1], [0.35, 0.95], [0.9, 0.45], [1, -0.2]][i]; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => at(a - p * y * h, b + q * y * h, x * w)); });
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) P.quad(look, [rings[i][k], rings[i][(k + 1) % 4], rings[i + 1][(k + 1) % 4], rings[i + 1][k]]);
  P.quad(look, rings[3]);
}
/** A flower of leaves in two rows around a stem, as on top of a pinnacle. `s` is how far the leaves reach. */
export function finial(P, F, look, [x, y, z], s, { rows = [[0, 0.62], [0.95, 1]], deg = 0 } = {}) {
  const high = rows.at(-1)[0] * s + s * 0.9;
  P.turned(F, look, [x, y], [[s * 0.24, z - s * 0.1], [s * 0.2, z + high * 0.7], [s * 0.26, z + high * 0.84], [0, z + high + s * 0.3]], { sides: P.phone ? 4 : 6, soft: false });
  for (const [up, k] of rows) {
    const h = z + up * s, r = s * k;
    if (!P.phone) P.turned(F, look, [x, y], [[s * 0.2, h - r * 0.32], [r * 0.62, h - r * 0.1], [r * 0.62, h + r * 0.04], [s * 0.2, h + r * 0.16]], { sides: 4, soft: false });
    for (let i = 0; i < 4; i++) { const a = rad(deg + i * 90), out = [cos(a), sin(a), 0]; crocket(P, F, look, [x + out[0] * r * 0.3, y + out[1] * r * 0.3, h], out, [0, 0, 1], r * 0.78); }
  }
}
/** A slim stone spire with leaves along its edges. `r0` and `r1` are its radius at the foot and the tip, and `turn` is where its first edge stands, in degrees. */
export function spire(P, F, look, [x, y], z0, z1, r0, r1, { sides, turn, rows, leaf, top, low }) {
  const at = (k, t) => { const a = rad(turn + (k * 360) / sides), r = r0 + (r1 - r0) * t; return [x + r * cos(a), y + r * sin(a), z0 + (z1 - z0) * t]; };
  const parts = P.phone ? 1 : 3;
  for (let k = 0; k < sides; k++) {
    for (let i = 0; i < parts; i++) { const c = [at(k, i / parts), at(k + 1, i / parts), at(k + 1, (i + 1) / parts), at(k, (i + 1) / parts)], l = hypot(...sub(c[1], c[0])); P.quad(look, c.map(F), { uv: [[0, c[0][2]], [l, c[0][2]], [l, c[2][2]], [0, c[2][2]]].map((q) => spotOn(look, ...q)) }); }
    const a = rad(turn + (k * 360) / sides), out = [cos(a), sin(a), 0], up = unit(sub(at(k, 1), at(k, 0))), n = P.phone ? ceil(rows * 0.6) : rows;
    for (let i = 0; i < n; i++) crocket(P, F, look, at(k, low + ((0.97 - low) * i) / n), out, up, leaf * (1 - (0.35 * i) / n));
  }
  finial(P, F, look, [x, y, z1 - 0.02], top, { deg: turn });
}
/** A small gable on the wall `f`, from `u0` to `u1`, with its foot at `z` and its point `h` meters higher. It reaches from the depth `d0` to `d1`. */
export function gablet(P, f, look, u0, u1, z, h, d0, d1, { cap = look, o = 0.05 } = {}) {
  const c = (u0 + u1) / 2; f.sheet(look, [[u0, z], [u1, z], [c, z + h]], d1);
  const t = P.plain ? 0 : 0.07, fall = h / (c - u0), e = P.plain ? 0 : o;
  for (const s of [-1, 1]) {
    const w = c - u0 + e, p = (k, d, up) => f.at(c + s * w * k, d, z + h - fall * w * k + up), flip = (q) => (s > 0 ? q : q.reverse());
    P.quad(cap, flip([p(0, d1 + e, t), p(1, d1 + e, t), p(1, d0, t), p(0, d0, t)]), { uv: [[0, 0], [w, 0], [w, 0.5], [0, 0.5]].map((q) => spotOn(cap, ...q)) });
    if (!P.plain) { const b = -0.02; for (const q of [[p(0, d1 + e, b), p(1, d1 + e, b), p(1, d1 + e, t), p(0, d1 + e, t)], [p(1, d1 + e, b), p(1, d0, b), p(1, d0, t), p(1, d1 + e, t)], [p(0, d0, b), p(1, d0, b), p(1, d1 + e, b), p(0, d1 + e, b)]]) P.quad(cap, flip(q)); }
  }
}
/** A pinnacle: a square shaft `w` wide from `z0` to `z1`, with a small gable `h` high on every side and a spire of leaves that ends at `zt`. Each of its `steps` is a blind window on every side, from one height to another. */
export function pinnacle(P, F, look, [x, y], deg, w, z0, z1, zt, { h, rows, leaf, top, steps = [] }) {
  const G = around(F, [x, y], deg), r = w / 2;
  P.block(G, look, -r, r, -r, r, z0, z1, { cap: null });
  if (P.light) return P.turned(G, look, [0, 0], [[r * 1.2, z1], [0, zt]], { sides: 4, soft: false });
  for (const [a, b] of [[[r, -r], [r, r]], [[r, r], [-r, r]], [[-r, r], [-r, -r]], [[-r, -r], [r, -r]]]) {
    const f = P.wall(G, a, b); gablet(P, f, look, 0, w, z1, h, -r, 0);
    if (!P.phone) for (const [p, q] of steps) { const o = light(r, w * 0.24, p, q - w * 0.35, q, w * 0.07); f.sheet(look, o, 0.018, { tint: "#5d5650" }); f.ring(look, r - w * 0.3, r + w * 0.3, p - 0.06, q + 0.08, w * 0.06, 0, 0.025, { skip: "" }); }
  }
  spire(P, G, look, [0, 0], z1 + h * 0.35, zt - top * 2.1, r * 0.92, w * 0.11, { sides: 4, turn: 45, rows, leaf, top, low: 0.16 });
}
/** A soft shape from a distance function in meters: x to the right, y up and z toward whoever looks at the wall `f`. Its foot stands at [u, z], `d` meters in front of the wall. */
export function carve(P, f, look, [u, z], d, shape, box, cell) {
  const g = mesh(shape, box, cell), zero = f.at(0, 0, 0), read = (list, i) => f.at(list[i * 3], list[i * 3 + 2], list[i * 3 + 1]), foot = sub(f.at(u, d, z), zero);
  for (let i = 0; i < g.index.length; i += 3) { const t = [0, 1, 2].map((k) => g.index[i + k]); P.tri(look, t.map((v) => plus(read(g.position, v), foot)), { normals: t.map((v) => sub(read(g.normal, v), zero)) }); }
}
/**
 * Soot and rain: the stone toward the south and west has turned nearly black, and toward the north and east it is still light. This colors every triangle of `picture` by the way it faces.
 * `dark` and `bright` are the two colors, laid over the picture, and `moss` a third one for what looks up.
 */
export function age(m, picture, dark, bright, moss) {
  const { kind, normal, color, flat } = m.s, [a, b, g] = [dark, bright, moss].map(rgb), pack = (c) => c.reduce((n, v) => n * 256 + round(v), 0);
  m.s.picture.forEach((p, t) => {
    if (p !== picture || kind[t] < 10) return;
    const [x, y, z] = [0, 1, 2].map((j) => (normal[t * 9 + j] + normal[t * 9 + 3 + j] + normal[t * 9 + 6 + j]) / 3), k = round(4 * (0.5 + (x - z) * 0.45)) / 4, c = mix(mix(a, b, k), g, y > 0.45 ? 0.75 : 0);
    const over = (was) => pack(c.map((v, i) => (v * ((was >> (16 - 8 * i)) & 255)) / 255));
    for (let j = 0; j < 3; j++) color[t * 3 + j] = over(color[t * 3 + j]);
    flat[t] = over(flat[t]);
  });
}

// ---- Pictures of stone ----

const lit = (c, k) => c.map((v) => v * k);

/**
 * Stones in rows, on a picture that covers `W` by `H` meters and repeats. `high` and `long` are the shortest and longest height and length of a stone, and `tones` its colors, the commonest first.
 * `rough` is how much its face stands out unevenly, and `gap` how wide the joints are in meters. It gives back a function of a spot in meters, with y down.
 */
function masonry({ W, H, high, long, tones, joint, gap = 0.016, rough = 1, spread = 0.12, common = 2, wave = 0.012, k }) {
  const c = chances(1000 + k * 37), cutUp = (all, [a, b]) => { const list = []; let at = 0; while (all - at > b * 1.35) { const s = a + (b - a) * c(); list.push(s); at += s; } list.push(all - at); return list; };
  let y0 = 0;
  const rows = cutUp(H, high).map((h) => { let x = 0; const shift = c() * long[1], stones = cutUp(W, long).map((l) => { const s = { a: x, b: x + l, tone: lit(rgb(tones[min(tones.length - 1, floor(c() ** common * tones.length))]), 1 - spread / 2 + c() * spread), lean: c() - 0.5, up: c() }; x += l; return s; }), row = { a: y0, b: y0 + h, shift, stones }; y0 += h; return row; });
  const fine = grid(512, (u, v) => cloud(u, v, 110, k, 2)), lumps = grid(256, (u, v) => cloud(u, v, 26, k + 5, 3)), bend = grid(128, (u, v) => cloud(u, v, 9, k + 9, 2)), dust = rgb(joint);
  return (x, y) => {
    const u = (((x / W) % 1) + 1) % 1, v = (((y / H) % 1) + 1) % 1, w = (bend(u, v) - 0.5) * 2 * wave, yy = min(H - 1e-6, max(0, v * H + w)), row = rows.find((r) => yy < r.b) ?? rows.at(-1), xx = (u * W + row.shift + (bend(v, u) - 0.5) * wave) % W, stone = row.stones.find((s) => xx < s.b) ?? row.stones.at(-1);
    const edge = min(xx - stone.a, stone.b - xx, yy - row.a, row.b - yy) + (lumps(u, v) - 0.5) * gap * 0.9, face = smooth(gap * 0.35, gap * 1.1, edge), body = smooth(0, 0.05, edge), grain = fine(u, v) - 0.5, lump = lumps((u + 0.37) % 1, (v + 0.21) % 1) - 0.5;
    const tilt = stone.lean * ((yy - row.a) / (row.b - row.a) - 0.5) * 0.3;
    return [...mix(dust.map((q) => q + grain * 24), stone.tone.map((q) => q * (1 + lump * 0.2 * rough + grain * 0.13) - (1 - body) * 10), face), face * (0.42 + body * 0.2 + stone.up * 0.12 * rough + tilt * rough + lump * 0.62 * rough + grain * 0.12) + (1 - face) * 0.08];
  };
}
/** A picture of masonry that covers `W` by `H` meters. */
export const stones = (w, h, o) => { const at = masonry(o); return relief(w, h, (u, v) => at(u * o.W, v * o.H)); };
/** A pier 1 meter wide and as high as the picture of `wall`: `n` blocks over each other at both edges, long and short by turns, and the stones of the wall between them. */
export function quoined(w, h, wall, { n, tones, joint, k }) {
  const { H } = wall, long = [0.42, 0.26], c = chances(500 + k), pick = () => ({ tone: lit(rgb(tones[min(tones.length - 1, floor(c() ** 1.2 * tones.length))]), 0.92 + c() * 0.16), more: (c() - 0.5) * 0.1 }), blocks = [0, 1].map(() => Array.from({ length: n }, pick)), at = masonry(wall), fine = grid(512, (u, v) => cloud(u, v, 90, k, 2)), soft = grid(256, (u, v) => cloud(u, v, 20, k + 3, 3)), dust = rgb(joint);
  return relief(w, h, (u, v) => {
    const y = v * n, i = floor(y), fy = y - i, grain = fine(u, v) - 0.5, patch = soft(u, v) - 0.5;
    for (const s of [0, 1]) {
      const x = s ? 1 - u : u, b = blocks[s][i], l = long[(i + s) % 2] + b.more; if (x > l) continue;
      const edge = min(l - x, min(fy, 1 - fy) * (H / n)) + patch * 0.01, face = smooth(0.005, 0.016, edge);
      return [...mix(dust.map((q) => q + grain * 24), b.tone.map((q) => q * (1 + patch * 0.22) + grain * 26), face), face * (0.6 + patch * 0.3 + grain * 0.14) + (1 - face) * 0.1];
    }
    return at(u + 3, v * H);
  });
}
