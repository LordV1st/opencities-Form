// What the village churches, chapels and old walls around Oelde are made of: round arches, twin windows, rows of small arches, portals with columns, slate roofs, spires and iron crosses.
// It adds to `pen` in oelde-rathaus-kit.mjs and to oelde-gotik-kit.mjs. Every picture is drawn by the code below, and none is a photo.
import { light as cusped, foil, mold, pointed, recess, standing } from "./oelde-gotik-kit.mjs";
import { chances, grid, rad, relief, rgb, smooth, spotOn } from "./oelde-rathaus-kit.mjs";
import { cloud, fromSvg, hash, mix } from "./oelde-park-kit.mjs";
import { cross, dot, plus, sub, unit } from "./tools.mjs";

const { PI, abs, cos, floor, hypot, max, min, round, sin } = Math;

// ---- Openings ----

/** A round-headed opening, 2 `w` wide around `c`, from `z0` up to its crown at `zt`. It works wherever a pointed arch does. */
export const arch = (c, w, z0, zt) => pointed(c, w, z0, zt - w, zt);
/** How many pieces half an arch has. */
const bend = (P) => (P.phone ? 4 : 8);

/** A window under an arch `a`: glass `deep` behind the wall, and a stone frame `frame` wide around it that stands out a little. `bars` lays strips of lead or wood over the glass: [upright, level]. */
export function window(P, f, { trim, glass, bar }, a, { frame = 0.2, deep = 0.3, d = 0, out = 0.03, sill = true, bars, slope = 0 } = {}) {
  const { c, w, z0, zt } = a;
  if (P.light) return f.sheet(glass, a.ring(0, 4), d + 0.02);
  // The sides of an old window lean outward, so that more light gets in.
  mold(P, f, trim, a, [[-slope, d - deep], [0, d + out], ...(frame ? [[frame, d + out], [frame, d - 0.01]] : [])], { n: bend(P) });
  f.sheet(glass, a.ring(-slope, bend(P)), d - deep + 0.004);
  if (sill) { f.box(trim, c - w - frame - 0.04, c + w + frame + 0.04, z0 - 0.15, z0, d - 0.01, d + out + 0.05); P.quad(trim, [f.at(c - w, d + out, z0), f.at(c + w, d + out, z0), f.at(c + w, d - deep, z0 + 0.04), f.at(c - w, d - deep, z0 + 0.04)], { uv: [[0, 0], [2 * w, 0], [2 * w, deep], [0, deep]].map((q) => spotOn(trim, ...q)) }); }
  if (bars && !P.phone) {
    const [nu, nz] = bars, W = w - slope, e = 0.018, at = d - deep;
    for (let i = 1; i < nu; i++) { const u = c - W + (2 * W * i) / nu; f.box(bar, u - e, u + e, z0, a.top(u, -slope), at, at + 0.03, { skip: "tb" }); }
    for (let i = 1; i < nz; i++) { const z = z0 + ((zt - z0) * i) / nz, half = z < a.zs ? W : Math.sqrt(max(0, W * W - (z - a.zs) ** 2)); f.box(bar, c - half, c + half, z - e, z + e, at, at + 0.034, { skip: "lr" }); }
  }
}
/** A twin window: two small lights under one arch `a`, with a slim column between them. */
export function twin(P, f, { trim, pane }, a, { frame = 0.22, deep = 0.22, d = 0 } = {}) {
  const { c, w, z0, zt } = a, n = bend(P);
  if (P.light) return f.sheet(pane, a.ring(0, 4), d + 0.02);
  mold(P, f, trim, a, [[0, d - deep], [0, d + 0.015], [0.05, d + 0.05], [frame, d + 0.05], [frame, d - 0.01]], { n });
  f.box(trim, c - w - frame - 0.05, c + w + frame + 0.05, z0 - 0.17, z0, d - 0.01, d + 0.1);
  const half = w * 0.38, lights = [-1, 1].map((s) => arch(c + s * w * 0.5, half, z0 + 0.02, zt - w * 0.55)), rings = lights.map((l) => l.ring(0, P.phone ? 3 : 6));
  f.sheet(trim, a.ring(0, n), d - deep, { holes: rings });
  for (const ring of rings) { recess(P, f, trim, ring, 0.12, { d: d - deep }); f.sheet(pane, ring, d - deep - 0.11); }
  // The column has a foot and a capital that widens to carry both arches.
  const r = w * 0.1, foot = z0 + 0.02, top = lights[0].zs;
  P.turned(standing(f), trim, [d - deep + 0.05, c], [[r * 1.7, foot], [r * 1.7, foot + 0.08], [r * 1.1, foot + 0.14], [r, foot + 0.2], [r, top - 0.2], [r * 1.15, top - 0.18], [r * 1.9, top - 0.03], [r * 1.9, top + 0.03]], { sides: P.phone ? 5 : 10 });
}
/** A round window that narrows toward its glass. */
export function oculus(P, f, { trim, glass, bar }, [u, z], r, r1, deep, { d = 0 } = {}) {
  const n = P.phone ? 12 : 28, ring = (q) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return [u + q * cos(a), z + q * sin(a)]; });
  if (P.light) return f.sheet(glass, ring(r).filter((_, i) => i % 3 === 0), d + 0.02);
  const rings = [[r + 0.16, d - 0.01], [r + 0.16, d + 0.03], [r, d + 0.03], [r1 + 0.06, d - deep + 0.05], [r1, d - deep + 0.05], [r1, d - deep]];
  for (let j = 0; j + 1 < rings.length; j++) { const [a, b] = [rings[j], rings[j + 1]], [p, q] = [ring(a[0]), ring(b[0])]; for (let i = 0; i < n; i++) { const k = (i + 1) % n; P.quad(trim, [f.at(p[i][0], a[1], p[i][1]), f.at(p[k][0], a[1], p[k][1]), f.at(q[k][0], b[1], q[k][1]), f.at(q[i][0], b[1], q[i][1])], { uv: [[i * 0.2, 0], [i * 0.2 + 0.2, 0], [i * 0.2 + 0.2, 0.3], [i * 0.2, 0.3]].map((v) => spotOn(trim, ...v)) }); } }
  f.sheet(glass, ring(r1), d - deep + 0.004);
  if (!P.phone) for (const s of [-r1 / 3, r1 / 3]) { const l = Math.sqrt(r1 * r1 - s * s); f.box(bar, u + s - 0.012, u + s + 0.012, z - l, z + l, d - deep, d - deep + 0.03, { skip: "tb" }); f.box(bar, u - l, u + l, z + s - 0.012, z + s + 0.012, d - deep, d - deep + 0.034, { skip: "lr" }); }
}
/**
 * A portal with steps, columns and a relief over the door. The door is 2 `w` wide around `c`, from `z0` to `zd`. `steps` counts the columns on each side, `frame` is the width of the flat band around it, and `leaves` how many wings the door has.
 * It gives back the opening that the wall needs.
 */
export const portalOf = ({ c, w, z0, zd, steps = 1, step = 0.24 }) => arch(c, w + 0.14 + steps * step, z0, zd + w + 0.14 + steps * step);
export function portal(P, f, { trim, door, stone = trim, iron, carved = trim }, { c, w, z0, zd, steps = 1, step = 0.24, frame = 0.26, d = 0, deep = 0.18, leaves = 1 }) {
  const a = pointed(c, w, z0, zd, zd + w), back = d - 0.1 - steps * deep, n = bend(P), edge = 0.14 + steps * step, whole = w + edge;
  if (P.light) { f.sheet(trim, arch(c, whole, z0, zd + whole).ring(0, 4), d + 0.02); return f.pane(door, c - w, c + w, z0, zd, d + 0.045, { part: [0, 0, 1, 1] }); }
  const profile = [[0, back - 0.08], [0, back], [0.14, back]];
  for (let i = 0; i < steps; i++) { const k = 0.14 + i * step, e = back + i * deep; profile.push([k, e + deep * 0.55], [k + step, e + deep * 0.55], [k + step, e + deep]); }
  mold(P, f, trim, a, [...profile.slice(0, -1), [edge, d + (frame ? 0.04 : 0)], ...(frame ? [[edge + frame, d + 0.04], [edge + frame, d - 0.01]] : [])], { n });
  // Columns stand in the corners of the steps, and above each capital a round molding goes on over the door.
  for (let i = 0; i < steps; i++) {
    const k = 0.14 + i * step + step * 0.5, e = back + i * deep + deep * 0.42, r = step * 0.3, S = standing(f);
    for (const s of [-1, 1]) P.turned(S, stone, [e, c + s * (w + k)], [[r * 1.75, z0 + 0.02], [r * 1.75, z0 + 0.14], [r * 1.5, z0 + 0.16], [r * 1.6, z0 + 0.22], [r * 1.15, z0 + 0.27], [r, z0 + 0.32], [r, zd - 0.3], [r * 1.2, zd - 0.28], [r * 1.05, zd - 0.24], [r * 1.7, zd - 0.08], [r * 1.85, zd - 0.06], [r * 1.85, zd + 0.02]], { sides: P.phone ? 6 : 12 });
    P.rod(([u, q, z]) => f.at(u, q, z), trim, a.edge(k, n, { low: zd }).map(({ p }) => [p[0], e, p[1]]).reverse(), r, { sides: P.phone ? 5 : 8, ends: false });
  }
  // The stone over the door, with a border of leaves around a cross.
  const field = arch(c, w, zd, zd + w).ring(0, n).slice(2); f.sheet(trim, field, back - 0.03);
  if (!P.phone) {
    const leaf = chances(floor(c * 10) + 5), dot = (u, z, r) => f.boss(carved, [u, z], [[r, back - 0.03], [r * 0.75, back + 0.005], [0, back + 0.012]], { sides: 6 });
    for (let i = 0; i <= 26; i++) { const t = rad(6 + (i * 168) / 26), r = w * (0.86 + 0.05 * (i % 2)); dot(c + r * cos(t), zd + r * sin(t), 0.028 + leaf() * 0.016); }
    for (let i = 0; i <= 18; i++) dot(c - w * 0.84 + (i * w * 1.68) / 18, zd + 0.07 + 0.03 * (i % 2), 0.028 + leaf() * 0.014);
    f.box(carved, c - 0.022, c + 0.022, zd + w * 0.22, zd + w * 0.68, back - 0.03, back + 0.01); f.box(carved, c - 0.11, c + 0.11, zd + w * 0.5 - 0.02, zd + w * 0.5 + 0.024, back - 0.03, back + 0.01);
  }
  f.box(trim, c - w, c + w, zd - 0.02, zd + 0.06, back - 0.09, back, { skip: "lr" });
  for (let i = 0; i < leaves; i++) { const long = (2 * w) / leaves, u = c - w + i * long; f.pane(door, u + 0.008, u + long - 0.008, z0 + 0.03, zd - 0.02, back - 0.08, { part: leaves === 1 ? [0, 0, 1, 1] : i ? [0.5, 0, 1, 1] : [0, 0, 0.5, 1] }); }
  if (!P.phone) { const u = leaves === 1 ? c - w + 0.12 : c + 0.09; f.box(iron, u - 0.022, u + 0.022, z0 + 0.95, z0 + 1.2, back - 0.08, back - 0.065); f.box(iron, u - 0.02, u + 0.11, z0 + 1.08, z0 + 1.1, back - 0.045, back - 0.025); if (leaves > 1) f.box(iron, c - 0.012, c + 0.012, z0 + 0.03, zd - 0.03, back - 0.085, back - 0.066, { skip: "tb" }); }
  f.box(stone, c - whole - 0.1, c + whole + 0.1, z0 - 0.5, z0 + 0.03, back - 0.1, d + 0.22);
}

// ---- On walls ----

/** A row of `n` small arches that hang from a band, as below the eaves of Romanesque churches. */
export function frieze(P, f, look, u0, u1, z0, z1, n, { d = 0, out = 0.09, back = look } = {}) {
  if (P.light) return f.box(look, u0, u1, z0 + (z1 - z0) * 0.4, z1, d, d + out, { skip: "lr" });
  const p = (u1 - u0) / n, t = p * 0.24, r = (p - t) / 2, zs = max(z0 + (z1 - z0) * 0.25, z1 - r - (z1 - z0) * 0.22), m = P.phone ? 3 : 7;
  f.pane(back, u0, u1, z0, z1, d + 0.02);
  for (let i = 0; i < n; i++) {
    const a = u0 + i * p, c = a + p / 2, bow = Array.from({ length: m + 1 }, (_, k) => { const g = PI - (k / m) * PI; return [c + r * cos(g), zs + r * sin(g)]; });
    f.sheet(look, [[a, z1], [a, z0], [c - r, z0], ...bow, [c + r, z0], [a + p, z0], [a + p, z1]], d + out);
    const under = [[c - r, z0], ...bow, [c + r, z0]]; for (let k = 0; k + 1 < under.length; k++) { const [q, w] = [under[k], under[k + 1]]; P.quad(look, [f.at(q[0], d + out, q[1]), f.at(q[0], d, q[1]), f.at(w[0], d, w[1]), f.at(w[0], d + out, w[1])].reverse(), { uv: [[0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1]].map((v) => spotOn(look, ...v)) }); }
    if (!P.phone) P.quad(look, [f.at(a, d, z0), f.at(a + t / 2, d, z0), f.at(a + t / 2, d + out, z0), f.at(a, d + out, z0)]);
  }
}
/** A dial with golden hands that show ten past ten. */
export function clock(P, f, { dial, gold, black }, [u, z], r, { d = 0 } = {}) {
  const n = P.phone || P.light ? 16 : 40, ring = Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return [u + r * cos(a), z + r * sin(a)]; }), uv = (a, b) => [0.5 + (a - u) / (2 * r), 0.5 - (b - z) / (2 * r)];
  if (P.light) return f.sheet(dial, ring, d + 0.06, { uv });
  f.solid(dial, ring, d, d + 0.07, { edge: black, uv });
  for (const [deg, long, wide] of [[-52, 0.55, 0.075], [60, 0.82, 0.05]]) { const [s, c] = [sin(rad(deg)), cos(rad(deg))]; f.bar(gold, [u - s * r * 0.16, z - c * r * 0.16], [u + s * r * long, z + c * r * long], r * wide, d + 0.08, d + 0.1); }
  f.boss(gold, [u, z], [[r * 0.08, d + 0.08], [r * 0.08, d + 0.11], [0, d + 0.12]], { sides: 10 });
}
/** Level strips of stone across a wall, which stop at its `holes`, given as [u0, u1, z0, z1]. */
export function bands(P, f, look, u0, u1, heights, high, holes = [], out = 0.02) {
  if (P.light) return;
  for (const z of heights) { let at = u0; for (const h of [...holes.filter((h) => z + high > h[2] && z < h[3]).sort((a, b) => a[0] - b[0]), [u1, u1]]) { if (h[0] - at > 0.05) f.box(look, at, h[0], z, z + high, 0, out, { skip: "lr" }); at = max(at, h[1]); } }
}

// ---- Roofs ----

/** One flat side of a roof or a spire, with three or four corners that run counterclockwise for whoever looks at it. Its picture lies level, whatever way the side is turned. */
export function facet(P, F, look, corners, { step = 3 } = {}) {
  const [a, b, c, d] = corners.length === 4 ? corners : [...corners, corners[2]], n0 = unit(cross(sub(corners[1], corners[0]), sub(corners.at(-1), corners[0]))), level = hypot(n0[0], n0[1]) > 1e-3 ? unit([-n0[1], n0[0], 0]) : [1, 0, 0], up = cross(n0, level);
  const n = P.plain ? 1 : max(1, round(max(hypot(...sub(b, a)), hypot(...sub(c, d))) / step)), m = P.plain ? 1 : max(1, round(max(hypot(...sub(d, a)), hypot(...sub(c, b))) / step)), at = (i, j) => { const [p, q] = [plus(a, sub(b, a), i / n), plus(d, sub(c, d), i / n)]; return plus(p, sub(q, p), j / m); };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const four = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; P.quad(look, four.map(F), { uv: four.map((p) => spotOn(look, dot(p, level), dot(p, up))) }); }
}
/** What a surface looks like that shows a picture: which one, how many meters it covers, and its plain color and material from far away. */
export const textured = (picture, size, flat, under, more) => ({ kind: 12, color: "#ffffff", picture, size, flat, under, ...more });
/** The edge of a roof above a wall, from `a` to `b` as someone outside sees it: a board, its underside back to the wall `deep` meters behind it, and a gutter with `pipes` down to the ground at some shares of its length. */
export function eave(P, F, { board, zinc }, [ax, ay], [bx, by], z, deep, { high = 0.2, gutter = true, pipes = [], low = z - 5 } = {}) {
  const f = P.wall(F, [ax, ay], [bx, by]), l = f.long;
  if (P.light) return;
  f.pane(board, 0, l, z - high, z + 0.02, 0);
  P.quad(board, [f.at(0, -deep, z - high), f.at(l, -deep, z - high), f.at(l, 0, z - high), f.at(0, 0, z - high)], { uv: [[0, 0], [l, 0], [l, deep], [0, deep]].map((q) => spotOn(board, ...q)) });
  if (!gutter) return;
  P.rod(([u, d, h]) => f.at(u, d, h), zinc, [[-0.05, 0.07, z - 0.07], [l + 0.05, 0.07, z - 0.07]], 0.075, { sides: P.phone ? 5 : 8 });
  for (const t of pipes) P.rod(([u, d, h]) => f.at(u, d, h), zinc, [[t * l, 0.05, z - 0.1], [t * l, 0.02, z - 0.35], [t * l, -deep + 0.09, z - 0.75], [t * l, -deep + 0.09, low]], 0.05, { sides: P.phone ? 4 : 7 });
}
/** The eaves around a square tower like the one of `helm`. `pipes` lead down on its south side. */
export function eavesAround(P, F, looks, [x, y], half, z, deep, { pipes, ...rest } = {}) {
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * half, y + b * half]);
  corners.forEach((a, i) => eave(P, F, looks, a, corners[(i + 1) % 4], z, deep, { ...rest, ...(i === 0 && { pipes }) }));
}
/** A pointed roof on a square tower: a flat skirt that turns into a steep spire with eight sides. `half` is half the skirt's width at the height `z0`. The spire starts at `z1`, where its sides are `r` meters from the middle, and ends at `z2`. */
export function helm(P, F, look, [x, y], { half, z0, z1, z2, r, cap }) {
  const R = r / cos(PI / 8), at = (k, z, q = R) => { const a = PI / 8 + (k * PI) / 4; return [x + q * cos(a), y + q * sin(a), z]; }, tip = [x, y, z2];
  for (let k = 0; k < 8; k++) {
    facet(P, F, look, [at(k - 1, z1), at(k, z1), tip], { step: 3 });
    const e = k / 2, turn = ([p, q]) => { const c = [1, 0, -1, 0][floor(e)], s = [0, 1, 0, -1][floor(e)]; return [x + p * c - q * s, y + p * s + q * c, z0]; };
    if (k % 2 === 0) facet(P, F, look, [turn([half, -half]), turn([half, half]), at(k, z1), at(k - 1, z1)]);
    else facet(P, F, look, [turn([half, half]), at(k, z1), at(k - 1, z1)], { step: 9 });
    if (cap && !P.plain) P.rod(F, cap, [at(k, z1), plus(at(k, z1), sub(tip, at(k, z1)), 0.99)], [0.05, 0.03], { sides: 5, ends: false });
  }
}
/** A wrought-iron cross on a ball, `high` meters from the ball to its top. `turn` is where its arms point, in degrees. */
export function ironCross(P, F, { iron, ball = iron }, [x, y], z, high, { turn = 0, r = 0.16 } = {}) {
  const c = cos(rad(turn)), s = sin(rad(turn)), at = (u, h) => [x + u * c, y + u * s, z + h], arm = high * 0.3, mid = high * 0.66, t = max(0.022, high * 0.016);
  if (P.light) return P.rod(F, iron, [at(0, 0), at(0, high)], 0.05, { sides: 3, ends: false });
  P.turned(F, ball, [x, y], Array.from({ length: 7 }, (_, i) => { const a = (i / 6 - 0.5) * PI; return [max(0, r * cos(a)), z + r * sin(a)]; }), { sides: P.phone ? 6 : 12 });
  P.rod(F, iron, [at(0, 0), at(0, high)], t); P.rod(F, iron, [at(-arm, mid), at(arm, mid)], t);
  for (const [u, h] of [[0, high], [-arm, mid], [arm, mid]]) P.turned(F, iron, [at(u, h)[0], at(u, h)[1]], [[0, z + h - t * 2.6], [t * 2.6, z + h], [0, z + h + t * 2.6]], { sides: 6 });
  if (P.phone) return;
  // Curls fill the four corners.
  for (const [p, q] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) P.rod(F, iron, Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * (PI / 2); return at(p * arm * 0.62 * (1 - sin(a) * 0.94), mid + q * arm * 0.62 * (1 - cos(a) * 0.94)); }), t * 0.6, { sides: 5 });
}
/** A small dormer with a pointed roof. Its front stands at `at`, looks toward `deg` (0 is x, 90 is y) and is `w` wide, `h` high up to its eaves and `tip` higher in the middle. Behind it, the roof rises by `rise` meters for each meter. */
export function dormer(P, F, { front, slate, edge = front }, [x, y, z], deg, { w, h, tip, rise, over = 0.12 }) {
  const c = cos(rad(deg)), s = sin(rad(deg)), G = ([a, b, q]) => F([x + a * c - b * s, y + a * s + b * c, z + q]), f = P.wall(G, [0, -w / 2], [0, w / 2]), back = (q) => -q / rise, half = w / 2 + over, low = h - (over * tip) / (w / 2);
  f.sheet(front, [[0, 0], [w, 0], [w, h], [w / 2, h + tip], [0, h]]);
  if (!P.light) f.ring(edge, 0, w, 0, h, 0.06, 0, 0.03, { skip: "b" });
  for (const g of [-1, 1]) {
    const side = [[0, g * (w / 2), 0], [back(h), g * (w / 2), h], [0, g * (w / 2), h]], top = [[over, g * half, low], [back(low), g * half, low], [back(h + tip), 0, h + tip], [over, 0, h + tip]];
    facet(P, G, slate, g > 0 ? side.reverse() : side, { step: 9 }); facet(P, G, slate, g > 0 ? top : top.reverse(), { step: 9 });
  }
}
/** A golden weathercock on top of a cross. `turn` is where it looks, in degrees. */
export function cock(P, F, look, [x, y], z, { turn = 0, size = 0.6 } = {}) {
  if (P.light) return;
  const c = cos(rad(turn)) * size, s = sin(rad(turn)) * size, f = P.wall(F, [x - c / 2, y - s / 2], [x + c / 2, y + s / 2]), k = size, bird = [[0.36, 0], [0.62, 0], [0.74, 0.2], [0.92, 0.5], [1.06, 0.56], [0.95, 0.62], [0.9, 0.74], [0.78, 0.7], [0.66, 0.36], [0.42, 0.34], [0.3, 0.72], [0.06, 0.78], [-0.08, 0.5], [0.1, 0.52], [0.18, 0.22]];
  f.solid(look, bird.map(([a, b]) => [a * k, z + b * k]), -0.012, 0.012);
}

// ---- Pictures ----

/** Slates in level rows, with the pale spots of lichen that old roofs have. `lichen` is how many there are, from 0 to 1. */
export const slates = ({ tones, across = 8, rows = 12, lichen = 0.5, k = 19 }) => {
  const fine = grid(256, (u, v) => cloud(u, v, 70, k, 2)), wide = grid(128, (u, v) => cloud(u, v, 4, k + 4, 3)), c = chances(k * 91), spots = Array.from({ length: round(46 * lichen) }, () => [c(), c(), 0.0025 + c() ** 3 * 0.009]);
  return relief(640, 640, (u, v) => {
    const y = v * rows, j = floor(y), x = u * across + (j % 2) * 0.5, i = floor(x) % across, f = x - floor(x), g = y - j, own = hash(i, j, k), grain = fine(u, v) - 0.5, edge = smooth(0, 0.035, min(f, 1 - f)) * smooth(1, 0.94, g);
    const tone = rgb(tones[floor(own * tones.length)]).map((e) => e * (0.6 + 0.4 * edge) * (0.94 + hash(i, j, k + 2) * 0.12) * (0.94 + g * 0.1) + grain * 16 + (wide(u, v) - 0.5) * 12);
    let pale = 0; for (const [a, b, r] of spots) { const [p, q] = [min(abs(u - a), 1 - abs(u - a)), min(abs(v - b), 1 - abs(v - b))]; if (p < r * 1.4 && q < r * 1.4) pale = max(pale, smooth(r * 1.3, r * 0.5, hypot(p, q) + grain * r * 0.9)); }
    return [...mix(tone, [186, 186, 176], pale * 0.8), 0.2 + g * 0.42 * edge + own * 0.12 + grain * 0.12];
  });
};
/** Boards of a door that zigzag, with a plain board below. `n` is the number of rows, and `turns` how often they change direction. */
export const zigzag = ({ colors, n = 14, turns = 4, k = 23 }) => relief(384, 720, (u, v) => {
  const x = u * turns, i = floor(x), f = x - i, slant = (i % 2 ? f : 1 - f) * 1.05, foot = v > 0.955, y = foot ? 0.5 : v * n + slant, j = floor(y), g = y - j, own = hash(j, i, k), grain = cloud(u + v * 0.6 * (i % 2 ? 1 : -1), v * 0.2, 60, k, 3) - 0.5, edge = foot ? smooth(0.955, 0.962, v) : smooth(0.02, 0.09, min(g, 1 - g)) * smooth(0, 0.03, min(f, 1 - f));
  return [...rgb(colors[floor(own * colors.length)]).map((c) => c * (0.35 + 0.65 * edge) * (0.93 + own * 0.14) + grain * 30), 0.1 + 0.6 * edge + grain * 0.2];
});
/** A dial: black, with golden numbers of the hours as strokes and a thin ring. */
export const dialFace = fromSvg(384, 384, `<rect width="384" height="384" fill="#15161a"/><circle cx="192" cy="192" r="82" fill="none" stroke="#dcc27c" stroke-width="5"/>${Array.from({ length: 12 }, (_, i) => `<rect x="${i % 3 ? 183 : 179}" y="14" width="${i % 3 ? 18 : 26}" height="44" fill="#e2c983" transform="rotate(${i * 30} 192 192)"/>`).join("")}${Array.from({ length: 60 }, (_, i) => `<circle cx="192" cy="74" r="2.6" fill="#dcc27c" transform="rotate(${i * 6} 192 192)"/>`).join("")}`);
/** Dark panes in lead, `across` wide and `rows` high, each with a slightly different shine. */
export const panes = ({ base = [52, 60, 68], across = 3, rows = 6, lead = "#26282a", k = 8 } = {}) => relief(256, 512, (u, v) => { const x = u * across, y = v * rows, i = floor(x), j = floor(y), own = hash(i, j, k), e = min(min(x - i, i + 1 - x) / across, (min(y - j, j + 1 - y) / rows) * 2), line = smooth(0.016, 0.008, e); return [...mix(base.map((c) => c * (0.8 + own * 0.5) + (cloud(u, v, 5, k + i, 2) - 0.5) * 18), rgb(lead), line), 0.5 + line * 0.3]; });

// ---- For churches of the 19th century, which are Gothic again ----

/** A pointed window with stone tracery: `lights` slim lights, and above them a ring of foils. `ring` is the look of the bricks that stand on edge around its arch. */
export function lancet(P, f, { trim, glass, bar, ring }, a, { lights = 2, deep = 0.3, d = 0, foils = 4, bars = 0.55, sill = 0.3, rim = 0.24 } = {}) {
  const { c, w, z0, zs, zt } = a, n = P.phone ? 4 : 8, h = zt - zs;
  if (P.light) return f.sheet(glass, a.ring(0, 3), d + 0.02);
  if (ring) mold(P, f, ring, a, [[0, d - 0.01], [0, d + 0.012], [rim, d + 0.012], [rim, d - 0.01]], { n, low: zs - 0.1 });
  mold(P, f, trim, a, [[-0.1, d - deep], [-0.1, d - deep + 0.12], [-0.02, d - 0.06], [0, d - 0.06], [0, d]], { n });
  // The lights keep a little stone around them: holes that touch each other or the edge would be filled in.
  const inner = w - 0.14, m = 0.085, half = (2 * inner - (lights - 1) * m) / (2 * lights), foot = zs - w * 0.35, mid = zs + h * 0.4, r = w * 0.44;
  const holes = Array.from({ length: lights }, (_, i) => { const u = c - inner + half + i * (2 * half + m), up = min(foot + half * 1.7, zs + h * 0.2, foils && abs(u - c) < half ? mid - r - 0.04 : zt); return P.phone ? pointed(u, half, z0 + 0.02, foot, up).ring(0, 2) : cusped(u, half, z0 + 0.02, foot, up, half * 0.3, 12); });
  if (foils) holes.push(foil(c, mid, foils, r * 0.52, r * 0.47, 45, P.phone ? 12 : 32));
  f.sheet(trim, a.ring(-0.1, n), d - deep + 0.1, { holes }); if (!P.phone) for (const q of holes) f.solid(trim, q, d - deep + 0.1, d - deep + 0.02, { front: false });
  f.sheet(glass, a.ring(-0.08, n), d - deep + 0.02);
  if (bars && bar && !P.phone) for (let z = z0 + bars; z < foot; z += bars) f.box(bar, c - inner, c + inner, z - 0.012, z + 0.012, d - deep + 0.02, d - deep + 0.05, { skip: "lr" });
  if (sill) P.quad(trim, [f.at(c - w - 0.06, d + 0.08, z0 - sill), f.at(c + w + 0.06, d + 0.08, z0 - sill), f.at(c + w, d - deep + 0.1, z0 + 0.03), f.at(c - w, d - deep + 0.1, z0 + 0.03)], { uv: [[0, 0], [2 * w, 0], [2 * w, sill], [0, sill]].map((q) => spotOn(trim, ...q)) }), f.box(trim, c - w - 0.06, c + w + 0.06, z0 - sill - 0.12, z0 - sill, d - 0.01, d + 0.08, { skip: "" });
}
/** A small standing figure in a long robe before a wall, `high` meters tall, with its feet at [d, u, z]: how far it stands out, where along the wall, and how high. */
export function saint(P, f, look, [d, u, z], high) {
  const W = standing(f), k = high / 1.75, sides = P.phone ? 6 : 12;
  P.turned(W, look, [d, u], [[0.24 * k, z], [0.22 * k, z + 0.5 * k], [0.18 * k, z + 0.95 * k], [0.21 * k, z + 1.25 * k], [0.2 * k, z + 1.4 * k], [0.07 * k, z + 1.47 * k], [0.065 * k, z + 1.52 * k]], { sides });
  P.turned(W, look, [d, u], Array.from({ length: 6 }, (_, i) => { const a = (i / 5 - 0.5) * PI; return [0.095 * k * cos(a), z + (1.62 + 0.13 * sin(a)) * k]; }), { sides: min(sides, 8) });
  if (P.phone) return;
  for (const s of [-1, 1]) P.rod(W, look, [[d, u + s * 0.2 * k, z + 1.36 * k], [d + 0.06 * k, u + s * 0.25 * k, z + 1.1 * k], [d + 0.2 * k, u + s * 0.08 * k, z + 1.14 * k]], 0.05 * k, { sides: 6 });
  for (let i = 0; i < 7; i++) { const a = rad(-75 + i * 25), r = 0.225 * k; P.rod(W, look, [[d + r * cos(a), u + r * sin(a), z + 0.02], [d + r * 0.92 * cos(a), u + r * 0.92 * sin(a), z + 0.55 * k], [d + r * 0.78 * cos(a), u + r * 0.78 * sin(a), z + 0.98 * k]], 0.022 * k, { sides: 4, ends: false }); }
}
/** The top of a gable wall that stands higher than the roof behind it: a coping of stone along the slope from [u0, z0] up to [u1, z1] and down again to [u2, z2]. */
export function coping(P, f, look, path, thick, { high = 0.16, over = 0.08 } = {}) {
  if (P.light) return;
  f.sweep(look, path, [[-0.02, -thick - over], [high * 0.5, -thick - over], [high, -thick / 2], [high * 0.5, over], [-0.02, over]], { ends: true });
}
/** A wall with a thin coat of lime over uneven stone. */
export const limewash = ({ base, k = 37 }) => { const wide = grid(256, (u, v) => cloud(u, v, 6, k, 4)), fine = grid(512, (u, v) => cloud(u, v, 70, k + 5, 3)), run = grid(256, (u, v) => cloud(u, v * 0.12, 24, k + 9, 3)); return relief(768, 768, (u, v) => { const a = wide(u, v) - 0.5, b = fine(u, v) - 0.5, d = run(u, v) - 0.5; return [...rgb(base).map((c, i) => c * (1 + a * 0.1 + b * 0.05 + d * 0.06) - i * max(0, -a) * 10), 0.5 + a * 0.7 + b * 0.25]; }); };
