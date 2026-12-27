// Draws a barn with feed silos in the south of Oelde, beside Bergelerweg, written to places/de/oelde/models and near. OpenStreetMap doesn't have it, so its models have no map id.
// Its outline comes from the state's 3D buildings. The roof, chimneys, silos and store are measured in the state's 3D mesh of 2024 and its 10 cm photo of March 2026, and everything on the walls in a photo from the road, with a camera worked out from the corners of the roof.
// Run with: node site/scripts/art/oelde-stall.mjs, then npm run solar -- places/de/oelde, because the solar panels lie on this roof.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { packNear, sheetOf, soup } from "../../../packages/opencities/src/builder/detail.mjs";
import { surfaceOf } from "../../../packages/opencities/src/builder/glb.mjs";
import { addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { fromGrid } from "../../../packages/opencities/src/builder/nrw.mjs";
import { hillsIn } from "../../../packages/opencities/src/builder/relief.mjs";
import { checkModel, lowestOf, outlinesOf } from "../../../packages/opencities/src/check.mjs";

const { PI, abs, cos, hypot, max, min, round, sign, sin, tan } = Math;
const folder = new URL("../../../places/de/oelde/", import.meta.url).pathname, json = (f) => JSON.parse(readFileSync(`${folder}${f}`, "utf8"));
const { center, reach } = json("place.json"), KY = 111320, KX = KY * cos((center[0] * PI) / 180), hills = hillsIn(folder), smooth = groundFrom(hills);

/** The barn has its own grid: u runs across it toward the east, v along it toward the north, both in meters from its middle, and z is the height above the yard. The middle and the turn are on the state's grid. */
const EAST = 442727.57, NORTH = 5741406.5, TURN = (7.75 * PI) / 180;
const spot = (e, n) => { const [lon, lat] = fromGrid(e, n); return [(lon - center[1]) * KX, (lat - center[0]) * KY]; };
// fromGrid rounds, so the two directions of the state's grid are read from spots a kilometer apart.
const across = (de, dn) => { const [a, b] = [spot(EAST - de, NORTH - dn), spot(EAST + de, NORTH + dn)]; return [(b[0] - a[0]) / 1000, (b[1] - a[1]) / 1000]; }, MID = spot(EAST, NORTH), E = across(500, 0), N = across(0, 500);
/** Meters east and north of the map's center. */
export const onMap = (u, v) => { const e = u * cos(TURN) - v * sin(TURN), n = u * sin(TURN) + v * cos(TURN); return [MID[0] + e * E[0] + n * N[0], MID[1] + e * E[1] + n * N[1]]; };
const latLon = ([x, y]) => [center[0] + y / KY, center[1] + x / KX].map((q) => round(q * 1e6) / 1e6), offCenter = ([lat, lon]) => [(lon - center[1]) * KX, (lat - center[0]) * KY];
const groundAt = (u, v) => { const [x, y] = onMap(u, v); return smooth([x * 2, y * 2]); };
/** Every piece counts its heights from the same ground, in the north of the barn, where the yard is. */
const YARD = round(groundAt(0, 30) * 10) / 10, earth = (u, v) => groundAt(u, v) - YARD;

const GREEN = "paint #5d6c68", SEAM = "paint #4a5653", SHADE = "paint #39423f", WHITE = "paint #e4e7e8", RED = "paint #7f3e40", CAP = "paint #86484a", VERGE = "paint #9a8183", UNDER = "dull #40403e", ZINC = "metal #a9b0b3", GUTTER = "metal #6b7276", STEEL = "metal #8b9296", DARK = "dull #1b1f20", PANE = "glass #55646e", CONCRETE = "concrete #a8a69d", GRAVEL = "dull #a59a8d", TIMBER = "dull #37332e", NET = "dull #4a4239", GAP = "dull #26221e", SHAFT = "paint #c2c8cb", FLARE = "paint #8d969a", RESIN = "paint #9b9069", HOPPER = "paint #8a8059", POST = "paint #6a7580", CLEAR = "paint #c9d3e6";

/** Triangles in the barn's grid, by material, with smooth light on round things. */
function kit() {
  const list = [], minus = (a, b) => a.map((q, i) => q - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return a.map((q) => q / l); };
  const k = {
    list,
    /** `soft` holds a direction for each corner, and `uv` a spot on the picture. */
    tri(m, a, b, c, soft, uv) { const n = cross(minus(b, a), minus(c, a)); if (hypot(...n) > 1e-7) list.push({ m, at: [a, b, c], n: soft ?? [unit(n), unit(n), unit(n)], uv }); },
    quad(m, a, b, c, d, soft, uv) { k.tri(m, a, b, c, soft && [soft[0], soft[1], soft[2]], uv && [uv[0], uv[1], uv[2]]); k.tri(m, a, c, d, soft && [soft[0], soft[2], soft[3]], uv && [uv[0], uv[2], uv[3]]); },
    box(m, u0, u1, v0, v1, z0, z1) {
      const [a, b, c, d] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], ring = [a, b, c, d];
      ring.forEach((p, i) => { const q = ring[(i + 1) % 4]; k.quad(m, [...p, z0], [...q, z0], [...q, z1], [...p, z1]); });
      k.quad(m, ...ring.map((p) => [...p, z1])); k.quad(m, ...[...ring].reverse().map((p) => [...p, z0]));
    },
    /** A round shape around an upright line, from [radius, height] steps, from the bottom up. */
    turned(m, u, v, steps, n = 24, { cap = false, from = 0, to = 2 * PI } = {}) {
      const at = (r, z, i) => { const a = from + ((to - from) * i) / n; return [u + r * cos(a), v + r * sin(a), z]; };
      for (let j = 0; j + 1 < steps.length; j++) {
        const [[r0, z0], [r1, z1]] = [steps[j], steps[j + 1]], l = hypot(r1 - r0, z1 - z0) || 1, out = (z1 - z0) / l, up = (r0 - r1) / l, dir = (i) => { const a = from + ((to - from) * i) / n; return [cos(a) * out, sin(a) * out, up]; };
        for (let i = 0; i < n; i++) k.quad(m, at(r0, z0, i), at(r0, z0, i + 1), at(r1, z1, i + 1), at(r1, z1, i), [dir(i), dir(i + 1), dir(i + 1), dir(i)]);
      }
      if (cap) { const [r, z] = steps.at(-1); for (let i = 0; i < n; i++) k.tri(m, [u, v, z], at(r, z, i), at(r, z, i + 1)); }
    },
    /** A pipe along a line of spots. */
    pipe(m, line, r, n = 10) {
      const rings = line.map((p, i) => { const d = unit(minus(line[min(i + 1, line.length - 1)], line[max(i - 1, 0)])), s = unit(cross(d, abs(d[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1])), t = cross(s, d); return Array.from({ length: n }, (_, j) => { const a = (j * 2 * PI) / n, o = s.map((q, h) => q * cos(a) + t[h] * sin(a)); return { p: p.map((q, h) => q + o[h] * r), o }; }); });
      for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) { const h = (j + 1) % n, [a, b, c, d] = [rings[i][j], rings[i + 1][j], rings[i + 1][h], rings[i][h]]; k.quad(m, a.p, b.p, c.p, d.p, [a.o, b.o, c.o, d.o]); }
      for (const [ring, flip] of [[rings[0], false], [rings.at(-1), true]]) for (let j = 1; j + 1 < n; j++) { const t3 = [ring[0].p, ring[j].p, ring[j + 1].p]; k.tri(m, ...(flip ? [t3[0], t3[2], t3[1]] : t3)); }
    },
  };
  return k;
}

/** A wall from `a` to `b`, seen from outside with `a` on the left. `put(s, z, d)` is a spot s meters along it and d meters in front. */
function face(k, a, b) {
  const long = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], put = (s, z, d = 0) => [a[0] + t[0] * s + t[1] * d, a[1] + t[1] * s - t[0] * d, z];
  const pane = (m, s0, s1, low0, low1, top0, top1, d) => k.quad(m, put(s0, low0, d), put(s1, low1, d), put(s1, top1, d), put(s0, top0, d));
  const f = {
    long, put, pane,
    /** A block that stands in front of the wall. */
    block(m, s0, s1, z0, z1, d0, d1) {
      pane(m, s0, s1, z0, z0, z1, z1, d1);
      k.quad(m, put(s1, z0, d1), put(s1, z0, d0), put(s1, z1, d0), put(s1, z1, d1)); k.quad(m, put(s0, z0, d0), put(s0, z0, d1), put(s0, z1, d1), put(s0, z1, d0));
      k.quad(m, put(s0, z1, d1), put(s1, z1, d1), put(s1, z1, d0), put(s0, z1, d0)); k.quad(m, put(s0, z0, d0), put(s1, z0, d0), put(s1, z0, d1), put(s0, z0, d1));
    },
    /** Upright metal panels with a real groove between them, up to `top(s)`, around holes { s0, s1, z0, z1, deep }. */
    panels(m, s0, s1, low, top, holes = [], { every = 1, groove = 0.03, deep = 0.03, seam = SEAM } = {}) {
      const joints = [];
      if (every) for (let s = s0 + every; s < s1 - every / 2; s += every) if (!holes.some((h) => s > h.s0 - 0.2 && s < h.s1 + 0.2)) joints.push([s - groove / 2, s + groove / 2]);
      const cuts = [...new Set([s0, s1, ...joints.flat(), ...holes.flatMap((h) => [h.s0, h.s1]), ...(top.peak !== undefined ? [top.peak] : [])].map((q) => round(q * 1000) / 1000))].filter((q) => q >= s0 && q <= s1).sort((p, q) => p - q);
      for (let i = 0; i + 1 < cuts.length; i++) {
        const [p, q] = [cuts[i], cuts[i + 1]], mid = (p + q) / 2, sunk = joints.some(([a0, b0]) => mid > a0 && mid < b0), d = sunk ? -deep : 0, over = holes.filter((h) => h.s0 < mid && h.s1 > mid).sort((x, y) => x.z0 - y.z0);
        let z = low;
        for (const h of over) { if (h.z0 > z + 0.001) pane(sunk ? seam : m, p, q, z, z, h.z0, h.z0, d); z = h.z1; }
        pane(sunk ? seam : m, p, q, z, z, top(p), top(q), d);
        if (sunk) { k.quad(seam, put(p, low, 0), put(p, low, d), put(p, top(p), d), put(p, top(p), 0)); k.quad(seam, put(q, low, d), put(q, low, 0), put(q, top(q), 0), put(q, top(q), d)); }
      }
      for (const h of holes) {
        const e = -h.deep, side = h.side ?? SHADE;
        k.quad(side, put(h.s0, h.z0, 0), put(h.s0, h.z0, e), put(h.s0, h.z1, e), put(h.s0, h.z1, 0)); k.quad(side, put(h.s1, h.z0, e), put(h.s1, h.z0, 0), put(h.s1, h.z1, 0), put(h.s1, h.z1, e));
        k.quad(side, put(h.s0, h.z1, e), put(h.s1, h.z1, e), put(h.s1, h.z1, 0), put(h.s0, h.z1, 0)); k.quad(side, put(h.s0, h.z0, 0), put(h.s1, h.z0, 0), put(h.s1, h.z0, e), put(h.s0, h.z0, e));
        pane(h.back ?? DARK, h.s0, h.s1, h.z0, h.z0, h.z1, h.z1, e);
        h.fill?.(h);
      }
    },
    /** White bars around a hole and at the spots in `split`. */
    frame({ s0, s1, z0, z1, deep }, { w = 0.055, out = 0.02, split = [], sill = false, foot = true, color = WHITE } = {}) {
      const d0 = -deep, bar = (a0, a1, b0, b1) => f.block(color, a0, a1, b0, b1, d0, out);
      bar(s0, s0 + w, z0, z1); bar(s1 - w, s1, z0, z1); bar(s0 + w, s1 - w, z1 - w, z1);
      if (!foot) bar(s0 + w, s1 - w, z0, z0 + w);
      for (const s of split) bar(s - w * 0.35, s + w * 0.35, z0, z1 - w);
      if (sill) f.block(WHITE, s0 - 0.15, s1 + 0.15, z0 - 0.09, z0, 0, 0.16);
    },
  };
  return f;
}

// ---------- The barn ----------
/** The edges of the roof, how steep it is, and its height over the middle. The walls stand well inside, with an open strip under the eaves. */
const ROOF = { u: 13.85, v: 41.05, slope: tan((15 * PI) / 180), ridge: 6.5 }, WALL = { u: 12.2, v: 40.75 }, over = (u) => ROOF.ridge - ROOF.slope * abs(u);
/** The chimneys stand by turns on both sides of the ridge. */
const CHIMNEYS = [[-0.8, 19.38], [0.85, 9.12], [-0.8, -1.32], [0.85, -11.58], [-0.8, -21.84], [0.85, -32.04]], TOP = 11;

/** A ribbed metal roof between two spots down its slope. `z(u)` is the height of the ribs. */
function ribbed(k, m, [ua, ub], [v0, v1], z, fine) {
  const down = ub > ua, put = (v, d) => { const [p, q] = [[ua, v, z(ua) - d], [ub, v, z(ub) - d]]; return down ? [p, q] : [q, p]; }, strip = (a, da, b, db) => { const [p, q] = put(a, da), [r, s] = put(b, db); k.quad(m, p, q, s, r); };
  if (!fine) return strip(v0, 0, v1, 0);
  const n = round((v1 - v0) / 0.333), step = (v1 - v0) / n, D = 0.035;
  for (let i = 0; i < n; i++) { const v = v0 + i * step; strip(v, D, v + 0.18, D); strip(v + 0.18, D, v + 0.215, 0); strip(v + 0.215, 0, v + 0.295, 0); strip(v + 0.295, 0, v + step, D); }
}

function barn(fine) {
  const k = kit(), { u: U, v: V } = ROOF, thick = 0.2, wide = WALL.u, far = WALL.v, eaves = over(wide) - thick;
  for (const s of [-1, 1]) {
    ribbed(k, RED, [0, s * U], [-V, V], over, fine);
    // The underside, the metal along the gables, and the gutter.
    const low = (u) => over(u) - thick, ring = [[0, -V], [s * U, -V], [s * U, V], [0, V]].map(([u, v]) => [u, v, low(u)]);
    k.quad(UNDER, ...(s > 0 ? [...ring].reverse() : ring));
    for (const e of [-1, 1]) { const p = [[0, 0.03], [s * U, 0.03], [s * U, -0.21], [0, -0.21]].map(([u, d]) => [u, e * (V + 0.04), over(u) + d]); k.quad(VERGE, ...(s * e < 0 ? p : [...p].reverse()).reverse()); if (fine) { const i = p.map(([u, , z]) => [u, e * V, z]), [t, b] = [[p[0], p[1], i[1], i[0]], [i[3], i[2], p[2], p[3]]]; for (const q of [t, b]) k.quad(VERGE, ...(s * e < 0 ? q : [...q].reverse())); } }
    if (fine) k.pipe(GUTTER, [[s * (U + 0.07), -V, over(U) - 0.07], [s * (U + 0.07), V, over(U) - 0.07]], 0.08, 8);
    else { const p = [[s * U, -V], [s * U, V]].flatMap(([u, v], i) => (i ? [[u, v, over(u)], [u, v, low(u)]] : [[u, v, low(u)], [u, v, over(u)]])); k.quad(GUTTER, ...(s > 0 ? [p[0], p[3], p[2], p[1]] : p)); }
    // The cap over the ridge.
    if (fine) { const q = [[0, 0.09], [s * 0.3, 0.05]].map(([u, d]) => [u, over(u) + d]), r = [[q[0][0], -V], [q[1][0], -V], [q[1][0], V], [q[0][0], V]].map(([u, v], i) => [u, v, q[i === 1 || i === 2 ? 1 : 0][1]]); k.quad(CAP, ...(s > 0 ? r : [...r].reverse())); const e = [[s * 0.3, -V, over(0.3) + 0.05], [s * 0.3, -V, over(0.3) - 0.03], [s * 0.3, V, over(0.3) - 0.03], [s * 0.3, V, over(0.3) + 0.05]]; k.quad(CAP, ...(s > 0 ? e : [...e].reverse())); }
  }
  const every = fine ? 1 : 0, LOW = -1.4, gable = Object.assign((s) => over(s - wide) - thick, { peak: wide });
  // The north gable, seen from outside: s runs from east to west.
  const north = face(k, [wide, far], [-wide, far]), S = (u) => wide - u, leaf = (u1, u0, z1) => ({ s0: S(u1), s1: S(u0), z0: 0, z1, deep: 0.07, back: GREEN }), holes = [
    { ...leaf(11.4, 8.25, 2.53), fill: (h) => north.frame(h, { split: [(h.s0 + h.s1) / 2] }) },
    { ...leaf(-0.2, -3.4, 3), fill: (h) => north.frame(h, { split: [(h.s0 + h.s1) / 2] }) },
    { ...leaf(-7.55, -9, 2.12), fill: (h) => north.frame(h) },
    ...[[2.25, 0.15, 3.28, 4.4], [-0.8, -3.1, 3.28, 4.42], [-6.45, -7.4, 0.95, 2.12]].map(([u1, u0, z0, z1]) => ({ s0: S(u1), s1: S(u0), z0, z1, deep: 0.14, back: PANE, fill: (h) => north.frame(h, { w: 0.075, out: -0.08, split: [(h.s0 + h.s1) / 2], sill: true, foot: false }) })),
  ];
  north.panels(GREEN, 0, 2 * wide, LOW, gable, fine ? holes : [], { every });
  if (!fine) for (const { s0, s1, z0, z1, back } of holes) if (back === PANE) north.block("paint #a9b4bb", s0, s1, z0, z1, 0, 0.1);
  if (fine) for (const [u, z] of [[-0.3, 5.36], [-9, 3.52]]) { north.block(DARK, S(u) - 0.03, S(u) + 0.03, z - 0.04, z + 0.02, 0, 0.5); north.block(DARK, S(u) - 0.17, S(u) + 0.17, z - 0.14, z + 0.06, 0.45, 0.6); }
  face(k, [-wide, -far], [wide, -far]).panels(GREEN, 0, 2 * wide, LOW, gable, [], { every });
  // The long sides. The north end has the same metal as the gable, and beside the meadow come posts with netting over a low concrete wall. The east side doesn't show in any photo, so it repeats the west side without its doors.
  for (const side of [-1, 1]) {
    const f = side < 0 ? face(k, [-wide, far], [-wide, -far]) : face(k, [wide, -far], [wide, far]), at = (v) => (side < 0 ? far - v : far + v), top = () => eaves, span = (a, b) => [at(a), at(b)].sort((p, q) => p - q), CLAD = 24.4, REST = far;
    const doors = side > 0 || !fine ? [] : [
      { v: [39.36, 40.35], z0: 0.12, z1: 2.13, deep: 0.3, back: "paint #a9b1b5", fill: (h) => {
        f.frame(h, { foot: false }); const m = (h.s0 + h.s1) / 2;
        f.block(WHITE, m - 0.18, m + 0.14, 1.32, 1.86, -0.3, -0.12); f.block(DARK, m - 0.07, m + 0.03, 1.6, 1.72, -0.12, -0.09);
        for (const [a, b] of [[-0.24, -0.28], [0.17, 0.12]]) k.pipe(DARK, [f.put(m + a * 0.6, 1.36, -0.16), f.put(m + a, 0.9, -0.14), f.put(m + b, 0.15, -0.18)], 0.025, 6);
      } },
      { v: [35.7, 36.66], z0: 0, z1: 2.15, deep: 0.6, back: DARK, side: DARK, fill: (h) => f.frame({ ...h, deep: 0.08 }) },
    ].map(({ v, ...h }) => { const [s0, s1] = span(...v); return { ...h, s0, s1 }; });
    const [c0, c1] = span(CLAD, REST);
    f.panels(GREEN, c0, c1, LOW, top, doors, { every });
    const [n0, n1] = span(-far, CLAD), KERB = 1.3;
    // Narrow upright strips behind the posts, and an open slot above them.
    const NETS = eaves - 0.32, strips = face(k, f.put(n0, 0, -0.25), f.put(n1, 0, -0.25));
    strips.panels(NET, 0, n1 - n0, KERB, () => NETS, [], { every: fine ? 0.24 : 0, groove: 0.05, seam: GAP });
    f.pane(DARK, n0, n1, NETS, NETS, eaves, eaves, -0.27);
    f.pane(CONCRETE, n0, n1, LOW, LOW, KERB, KERB, 0);
    k.quad(CONCRETE, f.put(n0, KERB, 0), f.put(n1, KERB, 0), f.put(n1, KERB, -0.25), f.put(n0, KERB, -0.25));
    if (!fine) continue;
    const post = (v, w = 0.09) => f.block("paint #cbc9be", at(v) - w / 2, at(v) + w / 2, KERB, eaves, -0.2, 0);
    for (let v = 14.85; v > -far; v -= 2.55) post(v);
    for (const v of [22.5, 19.95, 17.4]) post(v);
    // The strip under the eaves that carries the netting.
    f.block(UNDER, n0, n1, eaves - 0.08, eaves, -0.22, -0.02);
    if (side > 0) continue;
    // A piece of wall with flat ribs, a door in the netting, and the pipe at the end of the metal wall.
    const [g0, g1] = span(17, 18.5);
    for (let z = KERB; z < eaves - 0.15; z += 0.2) f.block("paint #5b6a71", g0, g1, z, min(z + 0.185, eaves - 0.1), -0.2, -0.05);
    const [d0, d1] = span(-5.4, -4.3);
    f.block("dull #57503f", d0, d1, 0, 2.4, -0.2, 0.02); f.frame({ s0: d0 - 0.05, s1: d1 + 0.05, z0: 0, z1: 2.45, deep: 0 }, { w: 0.05, out: 0.05, color: "paint #b9b49f" });
    k.pipe(DARK, [f.put(at(24.35), LOW, 0.14), f.put(at(24.35), eaves, 0.14)], 0.11, 8);
  }
  // The path along the walls goes on under the eaves, where the photo of the ground shows the roof.
  if (fine) {
    const strip = (u0, u1, v0, v1) => k.quad(GRAVEL, ...[[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => [u, v, earth(u, v) + 0.06]));
    for (let i = 0; i < 20; i++) { const v0 = -far - 0.7 + (i * (2 * far + 1.1)) / 20, v1 = v0 + (2 * far + 1.1) / 20; strip(-U - 0.4, -wide, v0, v1); strip(wide, U + 0.3, v0, v1); }
    for (let i = 0; i < 6; i++) { const u0 = -wide + (i * wide) / 3, u1 = u0 + wide / 3; strip(u0, u1, far, far + 0.4); strip(u0, u1, -far - 0.7, -far); }
  }
  for (const [u, v] of CHIMNEYS) {
    const n = fine ? 24 : 8, s = sign(u), base = over(u) - 0.35, R = 0.4;
    k.turned(SHAFT, u, v, [[R, base], [R, TOP - 0.67]], n);
    k.turned(FLARE, u, v, [[R, TOP - 0.67], [R + 0.02, TOP - 0.6], [0.52, TOP]], n);
    if (!fine) { k.turned(DARK, u, v, [[0.52, TOP]], n, { cap: true }); continue; }
    // It is open at the top.
    k.turned(FLARE, u, v, [[0.52, TOP], [0.46, TOP], [0.36, TOP - 0.7]], n); k.turned(DARK, u, v, [[0.36, TOP - 0.7]], n, { cap: true });
    for (const z of [TOP - 0.69, TOP - 1.72, TOP - 2.21, TOP - 3.65]) k.turned(ZINC, u, v, [[R + 0.005, z - 0.04], [R + 0.03, z - 0.03], [R + 0.03, z + 0.03], [R + 0.005, z + 0.04]], n);
    // The gray sheet around its foot reaches down the slope.
    const out = (d, w) => [[u + s * d, v + w], [u + s * d, v - w]].map(([a, b]) => [a, b, over(a) + 0.05]), [a, b] = out(-0.35 * s * s, 0.55), [c, d] = out(1.15, 0.55), sheet = s < 0 ? [a, c, d, b] : [b, d, c, a];
    k.quad("paint #5c4a4c", ...sheet);
    // Four stays, held by feet on both slopes.
    for (const e of [-1, 1]) for (const t of [-1, 1]) {
      const foot = [u + (e === s ? 3.5 * s : -3.4 * s), v + t * 2.95], z = over(foot[0]), d = [foot[0] - u, foot[1] - v], l = hypot(...d), from = [u + (d[0] / l) * R, v + (d[1] / l) * R, TOP - 1.72], to = [...foot, z + 0.08], part = (p) => from.map((q, i) => q + (to[i] - q) * p);
      k.pipe(ZINC, [from, part(0.8)], 0.016, 5); k.pipe(WHITE, [part(0.8), to], 0.032, 6);
      k.box(WHITE, foot[0] - 0.07, foot[0] + 0.07, foot[1] - 0.07, foot[1] + 0.07, z - 0.04, z + 0.08);
    }
  }
  return k;
}

// ---------- The silos ----------
const SILOS = [[-17.84, 36.66], [-17.84, 33.9]];
function silos(fine) {
  const k = kit(), n = fine ? 40 : 12, RING = 3.02;
  k.box(CONCRETE, -19.5, -16.2, 32.3, 38.5, -0.6, 0.14);
  SILOS.forEach(([u, v], i) => {
    const boot = i ? "paint #cfd6d8" : "paint #27415f";
    k.turned(HOPPER, u, v, [[0.27, 1.3], [1.13, RING - 0.05]], n);
    k.turned(RESIN, u, v, [[1.15, RING + 0.05], [0.93, 9.1]], n);
    k.turned("paint #dce2e5", u, v, [[0.95, 9.08], [0.95, 9.12], [0.2, 9.5], [0.16, 9.56]], n, { cap: true });
    if (!fine) { k.turned(boot, u, v, [[0.27, 0.7], [0.27, 1.3]], 8); for (const a of [45, 135, 225, 315]) { const c = [u + 1.15 * cos((a * PI) / 180), v + 1.15 * sin((a * PI) / 180)]; k.box(STEEL, c[0] - 0.05, c[0] + 0.05, c[1] - 0.05, c[1] + 0.05, 0.1, RING); } return; }
    k.turned(ZINC, u, v, [[1.12, RING - 0.06], [1.21, RING - 0.06], [1.21, RING + 0.06], [1.15, RING + 0.06]], n);
    k.turned("paint #857b58", u, v, [[0.545, 1.8], [0.565, 1.81], [0.585, 1.86], [0.57, 1.88]], n);
    // The outlet, and the box from which the feed goes to the barn.
    k.turned(boot, u, v, i ? [[0.06, 0.62], [0.28, 1.28], [0.29, 1.32]] : [[0.3, 0.66], [0.33, 0.72], [0.33, 1.24], [0.29, 1.32]], 16);
    k.box(STEEL, u - 0.16, u + 0.16, v - 0.16, v + 0.16, 0.5, 0.74);
    // A blank white band where the maker's name is.
    k.turned("paint #e8ecee", u, v, [[0.965, 8.63], [0.952, 9.06]], 18, { from: (112 * PI) / 180, to: (223 * PI) / 180 });
    // A flap for looking in, on the side toward the road.
    const a0 = (166 * PI) / 180, a1 = (196 * PI) / 180, r = (z) => 0.27 + ((z - 1.3) / 1.67) * 0.86 + 0.03;
    k.turned(ZINC, u, v, [[r(2.12), 2.12], [r(2.62), 2.62]], 6, { from: a0, to: a1 }); k.turned(WHITE, u, v, [[r(2.06) + 0.05, 2.02], [r(2.06) + 0.05, 2.12]], 6, { from: a0 + 0.2, to: a1 - 0.1 });
    // Four legs, and crossed rods between them.
    const legs = [45, 135, 225, 315].map((a) => [u + 1.16 * cos((a * PI) / 180), v + 1.16 * sin((a * PI) / 180)]);
    legs.forEach((p, j) => { const q = legs[(j + 1) % 4]; k.pipe(ZINC, [[...p, 0.14], [...p, RING - 0.02]], 0.045, 8); k.box(ZINC, p[0] - 0.1, p[0] + 0.1, p[1] - 0.1, p[1] + 0.1, 0.13, 0.16); k.pipe(ZINC, [[...p, 0.25], [...q, RING - 0.15]], 0.018, 5); k.pipe(ZINC, [[...q, 0.25], [...p, RING - 0.15]], 0.018, 5); });
    // Trucks blow the feed up one pipe. The air comes back down the wider one.
    const way = (236 * PI) / 180, by = (d, turn = 0) => [u + d * cos(way + turn), v + d * sin(way + turn)], bend = [];
    for (let j = 0; j <= 6; j++) { const a = (j / 6) * (PI / 2); bend.push([...by(1.2 + 0.18 * cos(a), 0.12), 9.62 + 0.18 * sin(a)]); }
    for (let j = 0; j <= 6; j++) { const a = (j / 6) * (PI / 2); bend.push([...by(0.24 - 0.18 * sin(a), 0.12), 9.62 + 0.18 * cos(a)]); }
    k.pipe(ZINC, [[...by(1.38, 0.12), 2.3], ...bend, [...by(0.06, 0.12), 9.5]], 0.05, 8);
    k.pipe(ZINC, [[...by(0.2), 9.6], [...by(1.2), 9.22], [...by(1.31), 9.05], [...by(1.31), 3.9]], 0.075, 10); k.pipe("metal #c3c9cb", [[...by(1.31), 3.95], [...by(1.31), 1.84]], 0.085, 10); k.pipe(DARK, [[...by(1.31), 1.86], [...by(1.31), 1.74]], 0.05, 8);
    for (const z of [3.85, 6.5, 8.9]) { const near = 1.15 - ((z - RING) / 6.08) * 0.22; k.pipe(ZINC, [[...by(near - 0.02), z], [...by(1.42), z]], 0.022, 5); }
  });
  return k;
}

// ---------- The small store in the northeast ----------
const STORE = { u0: 17.86, u1: 25.42, v0: 32.4, v1: 40.9 }, storeTop = (u) => 4.36 + ((u - STORE.u0) / (STORE.u1 - STORE.u0)) * 1.46;
function store(fine) {
  const k = kit(), { u0, u1, v0, v1 } = STORE, [a, b, c, d] = [18.15, 25.12, 32.65, 40.65], HIGH = 2.7, thick = 0.28;
  ribbed(k, "paint #94504a", [u1, u0], [v0, v1], storeTop, fine);
  const low = (u) => storeTop(u) - thick;
  k.quad(TIMBER, [u0, v0, low(u0)], [u0, v1, low(u0)], [u1, v1, low(u1)], [u1, v0, low(u1)]);
  for (const [p, q] of [[[u0, v0], [u1, v0]], [[u1, v0], [u1, v1]], [[u1, v1], [u0, v1]], [[u0, v1], [u0, v0]]]) k.quad(VERGE, [...p, low(p[0])], [...q, low(q[0])], [...q, storeTop(q[0])], [...p, storeTop(p[0])]);
  if (fine) for (const [x0, x1, y0, y1] of [[21.8, 23.65, 38.5, 39.6], [20.05, 21.85, 37.4, 38.45], [21.85, 23.7, 35.35, 36.5], [20.05, 21.9, 34.3, 35.45]]) k.quad(CLEAR, [x0, y0, storeTop(x0) + 0.05], [x1, y0, storeTop(x1) + 0.05], [x1, y1, storeTop(x1) + 0.05], [x0, y1, storeTop(x0) + 0.05]);
  // Concrete below, boards above, and open toward the yard.
  const walls = [[[a, d], [a, c]], [[a, c], [b, c]], [[b, c], [b, d]]];
  for (const [p, q] of walls) {
    const f = face(k, p, q), top = (s) => low(p[0] + ((q[0] - p[0]) * s) / f.long);
    f.pane(CONCRETE, 0, f.long, -1.2, -1.2, HIGH, HIGH, 0); k.quad(CONCRETE, f.put(0, HIGH, 0), f.put(f.long, HIGH, 0), f.put(f.long, HIGH, -0.24), f.put(0, HIGH, -0.24));
    const boards = fine ? round(f.long / 0.22) : 1;
    for (let i = 0; i < boards; i++) { const s0 = (i * f.long) / boards, s1 = ((i + 1) * f.long) / boards - (fine ? 0.02 : 0); f.pane(TIMBER, s0, s1, HIGH, HIGH, top(s0), top(s1), i % 2 ? -0.08 : -0.12); }
    // The inside.
    k.quad(CONCRETE, f.put(f.long, -0.1, -0.24), f.put(0, -0.1, -0.24), f.put(0, HIGH, -0.24), f.put(f.long, HIGH, -0.24)); k.quad(TIMBER, f.put(f.long, HIGH, -0.2), f.put(0, HIGH, -0.2), f.put(0, top(0), -0.2), f.put(f.long, top(f.long), -0.2));
  }
  for (const u of [a, b - 0.24]) k.quad(CONCRETE, [u + 0.24, d, -1.2], [u, d, -1.2], [u, d, HIGH], [u + 0.24, d, HIGH]);
  k.quad(CONCRETE, [a, c, 0.06], [b, c, 0.06], [b, d, 0.06], [a, d, 0.06]);
  if (fine) for (const u of [a + 0.12, (a + b) / 2, b - 0.12]) k.box(STEEL, u - 0.08, u + 0.08, d - 0.24, d - 0.06, abs(u - (a + b) / 2) < 1 ? 0 : HIGH, low(u));
  return k;
}

// ---------- The yard: the feed pipes, the belt to the store, and the fence along the drive ----------
/** The south edge of the drive on the photo of 2026, from the road to the barn, with a gate beside the silos. The posts are 2.35 meters apart, as their shadows and the photo from the road show. */
const FENCE = [[-111.1, 58], [-109.1, 52.7], [-106.2, 48.2], [-102.6, 45.7], [-97.1, 44.38], [-40.7, 43.5], [-22.8, 27.1], [-22.7, 24.1], [-21.15, 24.05], [-16.7, 23.92], [-12.3, 23.8]], GATE = 8, TALL = 2.3;
/** A piece of the wire mesh between two spots, from `h0` to `h1` above the ground there. */
function wires(k, p, q, h0, h1) { const long = hypot(q[0] - p[0], q[1] - p[1]) / 0.4, up = (h1 - h0) / 0.4; k.quad("mesh #5f676b", [p[0], p[1], p[2] + h0], [q[0], q[1], q[2] + h0], [q[0], q[1], q[2] + h1], [p[0], p[1], p[2] + h1], undefined, [[0, up], [long, up], [long, 0], [0, 0]]); }
/** Two light leaves between two strong posts. */
function gate(k, a, b, fine) {
  const at = (t) => { const u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t; return [u, v, earth(u, v)]; }, up = ([u, v, z], h) => [u, v, z + h], FRAME = "paint #ccd4da";
  for (const t of [0, 1]) { const [u, v, z] = at(t); k.box("paint #8398a6", u - 0.08, u + 0.08, v - 0.08, v + 0.08, z - 0.4, z + 2.45); }
  if (!fine) return;
  for (const [t0, t1] of [[0.03, 0.495], [0.505, 0.97]]) {
    const [p, q] = [at(t0), at(t1)];
    k.pipe(FRAME, [up(p, 0.12), up(p, 2.3)], 0.035, 8); k.pipe(FRAME, [up(q, 0.12), up(q, 2.3)], 0.035, 8);
    for (const h of [0.12, 2.3]) k.pipe(FRAME, [up(p, h), up(q, h)], 0.03, 8);
    wires(k, p, q, 0.12, 2.3);
  }
}
function yard(fine) {
  const k = kit();
  if (fine) for (const line of [[[-17.6, 36.5, 0.72], [-16.75, 34.4, 1.15], [-12.1, 27.55, 2.5]], [[-17.6, 33.75, 0.72], [-12.1, 26.1, 2.55]]]) { k.pipe("paint #e9ebe8", line, 0.07, 10); const [u, v, z] = line.at(-1); k.pipe(STEEL, [[u - 1.5, v + 2.1, z - 0.5], [u - 1.5, v + 2.1, earth(u - 1.5, v + 2.1)]], 0.025, 6); }
  // The belt comes out of the barn in a box, and runs up to the store under a round cover.
  k.box("paint #dfe3e4", 12.2, 14.2, 25.6, 26.6, 1.45, 2.2); k.box("paint #dfe3e4", 14.05, 15.35, 25.35, 26.8, 0.9, 2.4);
  const from = [15.15, 26.7, 1.25], to = [18.75, 32.75, 3.2], l = hypot(to[0] - from[0], to[1] - from[1]), side = [(to[1] - from[1]) / l, -(to[0] - from[0]) / l], half = (n) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * PI; return [cos(a) * 0.4, sin(a) * 0.36]; }), arc = [[0.4, -0.3], ...half(fine ? 12 : 4), [-0.4, -0.3]], put = (p, [s, h]) => [p[0] + side[0] * s, p[1] + side[1] * s, p[2] + h];
  arc.forEach((p, i) => { const q = arc[(i + 1) % arc.length]; k.quad("metal #c6cccf", put(from, p), put(to, p), put(to, q), put(from, q)); });
  if (fine) for (const t of [0.12, 0.55]) for (const s of [-0.34, 0.34]) { const p = put(from.map((q, i) => q + (to[i] - q) * t), [s, -0.3]); k.pipe(STEEL, [p, [p[0], p[1], earth(p[0], p[1]) - 0.1]], 0.035, 6); }
  for (let i = 0; i + 1 < FENCE.length; i++) {
    const [a, b] = [FENCE[i], FENCE[i + 1]];
    if (i === GATE) { gate(k, a, b, fine); continue; }
    const n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 2.35)), at = (j) => { const t = j / n, u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t; return [u, v, earth(u, v)]; };
    for (let j = 0; j < n; j++) {
      const p = at(j), q = at(j + 1);
      if (!fine) { if (j % 2 === 0) k.box(POST, p[0] - 0.05, p[0] + 0.05, p[1] - 0.05, p[1] + 0.05, p[2] - 0.2, p[2] + TALL); continue; }
      k.box(POST, p[0] - 0.035, p[0] + 0.035, p[1] - 0.035, p[1] + 0.035, p[2] - 0.5, p[2] + TALL);
      // The mesh is a picture with holes, in front and behind.
      wires(k, p, q, 0.05, TALL - 0.05);
    }
  }
  return k;
}

// ---------- Onto the map ----------
/** Turns the barn's grid into meters east, up and south of a spot on the map. */
const moved = ([u, v, z], [x0, y0]) => { const [x, y] = onMap(u, v); return [x - x0, z, y0 - y]; };
function soupOf({ list }, from) {
  const out = soup(), turned = ([a, b, c]) => { const [x, y] = onMap(a, b), l = hypot(x - MID[0], y - MID[1], c) || 1; return [(x - MID[0]) / l, c / l, (MID[1] - y) / l]; };
  for (const { m, at, n, uv } of list) {
    const [name, hex] = m.split(" "), color = parseInt(hex.slice(1), 16), kind = name === "mesh" ? 11 : surfaceOf({ name });
    at.forEach((p, i) => { out.position.push(...moved(p, from)); out.normal.push(...turned(n[i])); out.uv.push(...(uv?.[i] ?? [0, 0])); out.color.push(name === "mesh" ? 0xffffff : color); });
    out.kind.push(kind); out.under.push(kind < 10 ? kind : 5); out.picture.push(0); out.flat.push(color);
  }
  return out;
}
/** The light shape for the view from far away. It is drawn simply from the start, so nothing has to be thinned out. */
function lightOf({ list }, from) {
  const corners = [], known = new Map(), groups = new Map();
  for (const { m, at } of list) {
    const three = at.map((p) => { const [x, y, z] = moved(p, from), q = [x, y, -z].map((r) => round(r * 10)), key = q.join(); if (!known.has(key)) { known.set(key, corners.length); corners.push(q); } return known.get(key); });
    if (new Set(three).size < 3) continue;
    const color = m.split(" ")[1];
    if (!groups.has(color)) groups.set(color, []);
    groups.get(color).push(...three);
  }
  return { corners: corners.flatMap((c, i) => (i ? c.map((q, j) => q - corners[i - 1][j]) : c)), faces: [...groups].map(([color, f]) => [color, "plain", ...f]) };
}
/** Welded wire: 40 by 40 centimeters of it, with upright wires every 5 and level ones every 20 centimeters. */
async function wire() {
  const w = 128, data = Buffer.alloc(w * w * 4);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const on = x % 16 === 0 || y % 64 < 2; data.set([0x5f, 0x67, 0x6b, on ? 255 : 0], (y * w + x) * 4); }
  return { data: await sharp(data, { raw: { width: w, height: w, channels: 4 } }).png().toBuffer(), w, h: w, mean: 0x5f676b };
}

const SOURCE = "https://www.gis.nrw.de/geobasis/3D_mesh/SceneServer", DRAWN = "Drawn for this map. Where it stands, its roof and its height come from the state's 3D mesh of 2024 and its aerial photo of March 2026.";
const PIECES = [
  { id: "stall-bergelerweg", name: "Stall am Bergelerweg", draw: barn, at: [0, 30], notes: `${DRAWN} The north and west walls follow a photo from the road. The south and east walls don't show in it, so the east repeats the west without its doors and the south is plain. Below 1 m, a rise hides the walls in the photo. Colors are estimated.` },
  { id: "stall-bergelerweg-silos", name: "Silos am Stall", draw: silos, at: [-17.84, 35.3], notes: `${DRAWN} The silos, legs and pipes are measured in a photo from the road. The maker's name on them is left out. Colors are estimated.` },
  { id: "stall-bergelerweg-lager", name: "Lager am Stall", draw: store, at: [21.6, 36.6], notes: `${DRAWN} The west wall follows a photo from the road. The other walls and the inside are estimated.` },
  { id: "stall-bergelerweg-hof", name: "Zaun und Förderband am Stall", draw: yard, at: [-17, 30], open: true, notes: `${DRAWN} The fence follows the drive in the aerial photo, with posts 2.35 m apart as in a photo from the road. It ends at the road here, although the real one goes on around the meadow. The supports of the belt are estimated.` },
];
export { barn, silos, store, yard };
if (import.meta.url === `file://${process.argv[1]}`) {
  for (const f of ["models", "near"]) mkdirSync(`${folder}${f}`, { recursive: true });
  const sheet = await sheetOf([await wire()]);
  let scene = json("scene.json");
  for (const { draw, at, ...about } of PIECES) {
    const spotAt = latLon(onMap(...at)), from = offCenter(spotAt), foot = round(smooth([from[0] * 2, from[1] * 2]) * 10) / 10;
    // Each piece stands on the ground at its own spot, so its heights are counted from there.
    const lift = YARD - foot, raised = (k) => ({ list: k.list.map((t) => ({ ...t, at: t.at.map(([u, v, z]) => [u, v, z + lift]) })) });
    const full = soupOf(raised(draw(true)), from), { corners, faces } = lightOf(raised(draw(false)), from), { open, notes, ...head } = about, model = { ...head, by: "LordV1st", at: spotAt, source: SOURCE, license: "CC0-1.0", near: true, ...(open && { open }), notes, corners, faces };
    const bad = checkModel(model, `${model.id}.json`, { center, reach, outlines: outlinesOf(scene), low: lowestOf(scene.hills) });
    if (bad.length) throw new Error(bad.join("\n"));
    const near = await packNear(full, full.kind.includes(11) ? sheet : { sheet: null, spots: [] });
    // A phone can take 45,000 triangles. A model below that stays whole, because thinning it out tore the narrow grooves open and dropped the wires.
    const whole = near.faces <= 45_000;
    writeFileSync(`${folder}near/${model.id}.bin`, near.full); writeFileSync(`${folder}near/${model.id}-small.bin`, whole ? near.full : near.small);
    saveModel(folder, model);
    scene = addToScene(scene, model, center, hills);
    console.log(`${model.name}: ${full.kind.length} triangles drawn, ${near.faces} kept in ${round(near.full.length / 1024)} KB, on a phone ${whole ? "the same" : `${near.smallFaces} in ${round(near.small.length / 1024)} KB`}, from far away ${faces.reduce((n, f) => n + (f.length - 2) / 3, 0)}`);
  }
  writeFileSync(`${folder}scene.json`, JSON.stringify(scene));
}
