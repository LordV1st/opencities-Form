// What the town hall of Oelde is drawn with: walls with openings, standing seams of copper, windows with blinds, roofs, railings and letters, and the pictures of their surfaces.
// Points are [x, y, z]: meters in a grid of their own, turned like the wall they belong to, and heights in meters above the sea.
// Other buildings can use the parts too. Every picture is drawn by the code below, and none is a photo.
import { ShapeUtils, Vector2 } from "three";
import { fromGrid } from "../../../packages/opencities/src/builder/nrw.mjs";
import { CENTER, KX, KY, parkOf } from "./oelde-park-data.mjs";
import { chances, cloud, cut, fromSvg, ground, hash, mix, painted, rgb } from "./oelde-park-kit.mjs";
import { step as smooth } from "./sculpt.mjs";
import { cross, sub, unit } from "./tools.mjs";
import { seaLevel } from "./oelde-ground.mjs";

const { PI, abs, asin, atan2, cos, floor, hypot, max, min, round, sin, sqrt } = Math;
export const rad = (a) => (a * PI) / 180;
const hex = (c) => `#${c.map((v) => round(max(0, min(255, v))).toString(16).padStart(2, "0")).join("")}`;
/** A color made lighter or darker. */
export const tone = (c, k) => hex(rgb(c).map((v) => v * k));
export { chances, rgb, smooth };

// ---- Shapes on a wall ----

/** The triangles that fill an outline around its holes, as numbers of their corners. Holes that touch each other or the edge, and an outline that crosses itself, would be filled in or left open, so this says where. */
function filled(ring, holes) {
  const sets = [ring, ...holes].map((r) => r.map((p) => new Vector2(...p))), all = sets.flat(), triangles = ShapeUtils.triangulateShape(sets[0], sets.slice(1)), size = (r) => abs(ShapeUtils.area(r));
  const drawn = triangles.reduce((t, q) => t + size(q.map((i) => all[i])), 0), wanted = sets.slice(1).reduce((t, h) => t - size(h), size(sets[0]));
  if (abs(drawn - wanted) > 0.02 + wanted * 0.01) console.warn(`! A piece of wall that begins at ${ring[0].map((v) => v.toFixed(2)).join(", ")} fills ${drawn.toFixed(2)} instead of ${wanted.toFixed(2)} square meters. Do its holes touch, or does its outline cross itself?`);
  return triangles;
}
/** Points along an arc around [u, z] from one angle to another, in degrees counterclockwise from the right. */
export const arc = (u, z, r, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / n) * PI) / 180; return [u + r * cos(a), z + r * sin(a)]; });
/** An opening `w` wide around `c` whose head is an arc from the height `zs` up to `zt`, counterclockwise from its lower left corner. */
export function arched(c, w, z0, zs, zt, n = 10) {
  const h = zt - zs, half = w / 2;
  if (h < 0.01) return [[c - half, z0], [c + half, z0], [c + half, zt], [c - half, zt]];
  const r = (half * half + h * h) / (2 * h), a = (asin(min(1, half / r)) * 180) / PI, wide = h > half - 1e-6 ? 180 - a : a;
  return [[c - half, z0], [c + half, z0], ...arc(c, zt - r, r, 90 - wide, 90 + wide, n)];
}
/** What a rectangle up to the arc's crown leaves over at both sides of the arc. */
export const beside = (ring, top) => { const head = ring.slice(2); return [[head[0][0], top], [head.at(-1)[0], top], ...[...head].reverse()]; };

/**
 * Which rooms have light at night. The viewer draws lots with the tint of a lit picture, so windows close together share one of 64 tints that all look white.
 * `spot` is on the state's grid.
 */
const lit = (look, [x, y, z]) => { if (look.kind !== 14) return undefined; const n = floor(hash(floor(x / 3.4), floor(y / 3.4), floor((z - 93) / 3.3)) * 64); return hex([n & 3, (n >> 2) & 3, n >> 4].map((v) => 255 - v)); };

// ---- Where things are ----

/** The spot that the grids count from, on the state's grid (UTM 32). */
const HOME = [440900, 5742200], flat = (x, y) => { const [lon, lat] = fromGrid(HOME[0] + x, HOME[1] + y); return [(lon - CENTER[1]) * KX, (lat - CENTER[0]) * KY]; };
const [O, X, Y] = [flat(0, 0), flat(100, 0), flat(0, 100)], toMap = (x, y) => [0, 1].map((j) => O[j] + ((X[j] - O[j]) * x + (Y[j] - O[j]) * y) / 100);
/** A grid with its corner `x`, `y` meters from that spot, turned by `turn` degrees from east toward north. It gives back spots on the state's grid. */
export function frame(x, y, turn) {
  const c = cos(rad(turn)), s = sin(rad(turn)), f = ([u, v, ...z]) => [x + u * c - v * s, y + u * s + v * c, ...z];
  /** From another grid into this one. */
  f.from = (g) => (p) => { const [e, n, ...z] = g(p), [a, b] = [e - x, n - y]; return [a * c + b * s, b * c - a * s, ...z]; };
  /** Latitude and longitude, and the same spot in the park's meters. */
  f.earth = (p) => { const [e, n] = toMap(...f(p)); return [CENTER[0] + n / KY, CENTER[1] + e / KX]; };
  f.park = (p) => parkOf(toMap(...f(p)));
  /** The map's own ground, in meters above the sea. */
  f.ground = (p) => seaLevel(f.earth(p));
  return f;
}
/** From meters on the park's map, counted from that spot, back onto the state's grid. */
const back = ([e, n]) => { const [a, b] = [X, Y].map((p) => [0, 1].map((j) => (p[j] - O[j]) / 100)), much = a[0] * b[1] - a[1] * b[0]; return [(e * b[1] - n * b[0]) / much, (n * a[0] - e * a[1]) / much]; };
/** The same grid from a place in latitude and longitude, however far from the town hall. x runs toward the compass direction `along`. The state's own numbers would be off by half a meter 2 km away, because `toMap` is straight. */
export function frameAt([lat, lon], along) {
  const [x, y] = back([(lon - CENTER[1]) * KX - O[0], (lat - CENTER[0]) * KY - O[1]]), [east, north] = back([sin(rad(along)), cos(rad(along))]);
  return frame(x, y, (atan2(north, east) * 180) / PI);
}
/** The same for a corner on the state's grid, turned by `turn` degrees as in `frame`. */
export const frameOn = (east, north, turn) => frame(...back(flat(east - HOME[0], north - HOME[1]).map((v, j) => v - O[j])), turn);

// ---- Drawing ----

/** Where a spot [u, z] on a wall lies in the picture of a look. `shift` moves the picture along. */
export const spotOn = (look, u, z, shift = 0) => { const [w, h] = look.size ?? [1, 1]; return [(u + shift) / w + 40, 40 - z / h]; };
/** The top and the sides of a standing seam, which catch more and less light than the sheets between them. */
const fold = (look) => [1.42, 0.62].map((k) => ({ kind: 4, color: tone(look.flat, k) }));

/**
 * The tools for one model `m` from oelde-park-kit.mjs. A look is { kind, color, picture, size, flat, under }: the surface, its color, the number of its picture, how many meters one copy covers, and the color and surface that stand in for it from far away.
 * With `phone` or `light`, small parts are left out by whoever draws.
 */
export function pen(m, { phone = false, light = false } = {}) {
  const [e0, n0] = [(m.at[1] - CENTER[1]) * KX, (m.at[0] - CENTER[0]) * KY], zero = seaLevel(m.at) - ground(...parkOf([e0, n0])), s = m.s, plain = phone || light;
  const put = ([x, y, z]) => { const [e, n] = toMap(x, y); return [e - e0, z - zero - m.foot, n0 - n]; }, whole = (c) => parseInt(c.slice(1), 16);
  /** One triangle, whose corners run counterclockwise for whoever sees it. */
  const tri = (look, three, { uv, normals, tint } = {}) => {
    const p = three.map(put), n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
    if (hypot(...n) < 1e-7) return;
    const flatN = unit(n), own = normals?.map((v) => { const [a, b] = [put([0, 0, 0]), put(v)]; return unit(sub(b, a)); }), low = uv && [0, 1].map((j) => floor(min(...uv.map((c) => c[j])) + 1e-6)), pictured = look.picture !== undefined, color = tint ?? look.color ?? "#ffffff", usual = tint && look.flat ? hex(rgb(look.flat).map((v, i) => (v * rgb(tint)[i]) / 255)) : look.flat ?? color;
    p.forEach((c, i) => { s.position.push(...c); s.normal.push(...(own ? own[i] : flatN)); s.uv.push(...(pictured && uv ? uv[i].map((v, j) => max(0, v - low[j])) : [0, 0])); s.color.push(whole(color)); });
    s.kind.push(look.kind); s.picture.push(look.picture ?? 0); s.flat.push(whole(usual)); s.under.push(look.kind < 10 ? look.kind : look.under ?? 7);
  };
  const quad = (look, c, { uv, normals, tint } = {}) => { for (const t of [[0, 1, 2], [0, 2, 3]]) { const of = (list) => list && t.map((i) => list[i]); tri(look, of(c), { uv: of(uv), normals: of(normals), tint }); } };

  /** The wall from `a` to `b` as someone outside sees it, from left to right. On it, `u` runs along the wall, `d` stands out toward the viewer, and `z` is the height. */
  const wall = (F, a, b) => {
    const long = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], at = (u, d, z) => F([a[0] + t[0] * u + t[1] * d, a[1] + t[1] * u - t[0] * d, z]);
    const f = {
      long, at,
      /** A flat piece of any outline, given as [u, z] counterclockwise. Its `holes` must not touch each other or the edge. */
      sheet(look, ring, d = 0, { holes = [], uv, shift, tint = lit(look, at(...ring[0].toSpliced(1, 0, d))) } = {}) { const all = [ring, ...holes].flat(); for (const q of filled(ring, holes)) { const [i, j, k] = q, [A, B, C] = [all[i], all[j], all[k]], turn = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0 ? [A, B, C] : [A, C, B]; tri(look, turn.map(([u, z]) => at(u, d, z)), { uv: turn.map(([u, z]) => (uv ? uv(u, z) : spotOn(look, u, z, shift))), tint }); } },
      /** An upright rectangle. `part` is the piece of the picture it shows, as [left, top, right, bottom] from 0 to 1. */
      pane(look, u0, u1, z0, z1, d = 0, { part, shift, tint = lit(look, at((u0 + u1) / 2, d, (z0 + z1) / 2)) } = {}) { const c = [[u0, z0], [u1, z0], [u1, z1], [u0, z1]]; quad(look, c.map(([u, z]) => at(u, d, z)), { tint, uv: part ? [[part[0], part[3]], [part[2], part[3]], [part[2], part[1]], [part[0], part[1]]].map((v) => v.map((x) => 0.001 + x * 0.998)) : c.map(([u, z]) => spotOn(look, u, z, shift)) }); },
      /** A wall with openings, each as [u0, u1, z0, z1]. It is cut into pieces, because soft shade is kept only at corners. */
      field(look, u0, u1, z0, z1, { holes = [], d = 0, step = 1.4, tint, shift } = {}) {
        const inside = holes.filter((h) => h[1] > u0 && h[0] < u1 && h[3] > z0 && h[2] < z1), line = (a, b, more, by) => { const l = [...new Set([a, b, ...more.filter((v) => v > a && v < b)])].sort((p, q) => p - q); return plain ? l : l.flatMap((v, i) => { const next = l[i + 1]; if (next === undefined) return [v]; const n = max(1, round((next - v) / by)); return Array.from({ length: n }, (_, k) => v + ((next - v) * k) / n); }); };
        const us = line(u0, u1, inside.flatMap((h) => h.slice(0, 2)), step), zs = line(z0, z1, inside.flatMap((h) => h.slice(2)), step);
        for (let j = 0; j + 1 < zs.length; j++) {
          const z = (zs[j] + zs[j + 1]) / 2, open = (i) => inside.some((h) => (us[i] + us[i + 1]) / 2 > h[0] && (us[i] + us[i + 1]) / 2 < h[1] && z > h[2] && z < h[3]);
          for (let i = 0; i + 1 < us.length; i++) { if (open(i)) continue; let e = i; if (plain) while (e + 2 < us.length && !open(e + 1)) e++; f.pane(look, us[i], us[e + 1], zs[j], zs[j + 1], d, { tint, shift }); i = e; }
        }
      },
      /** A box from depth `d0` to `d1`. `skip` leaves out sides that nobody sees: l, r, t, b and f. */
      box(look, u0, u1, z0, z1, d0, d1, { skip = "", tint } = {}) {
        if (!skip.includes("f")) f.pane(look, u0, u1, z0, z1, d1, { tint });
        const side = (l, c, uv) => quad(l, c, { tint, uv: uv.map(([u, z]) => spotOn(l, u, z)) });
        if (!skip.includes("l")) side(look, [at(u0, d0, z0), at(u0, d1, z0), at(u0, d1, z1), at(u0, d0, z1)], [[d0, z0], [d1, z0], [d1, z1], [d0, z1]]);
        if (!skip.includes("r")) side(look, [at(u1, d1, z0), at(u1, d0, z0), at(u1, d0, z1), at(u1, d1, z1)], [[d1, z0], [d0, z0], [d0, z1], [d1, z1]].map(([v, z]) => [u1 - v, z]));
        if (!skip.includes("t")) quad(look, [at(u0, d1, z1), at(u1, d1, z1), at(u1, d0, z1), at(u0, d0, z1)], { tint: look.worn ?? tint, uv: [[u0, d1], [u1, d1], [u1, d0], [u0, d0]].map(([u, z]) => spotOn(look, u, z)) });
        if (!skip.includes("b")) side(look, [at(u0, d0, z0), at(u1, d0, z0), at(u1, d1, z0), at(u0, d1, z0)], [[u0, d0], [u1, d0], [u1, d1], [u0, d1]]);
      },
      /** The four sides of an opening, from the wall back to `deep` meters behind it. */
      reveal(look, u0, u1, z0, z1, d, deep, { skip = "" } = {}) {
        const q = (l, c, uv) => quad(l, c, { uv: uv.map(([a, b]) => spotOn(l, a, b)) }), e = d - deep;
        if (!skip.includes("l")) q(look, [at(u0, d, z0), at(u0, e, z0), at(u0, e, z1), at(u0, d, z1)], [[0, z0], [deep, z0], [deep, z1], [0, z1]]);
        if (!skip.includes("r")) q(look, [at(u1, e, z0), at(u1, d, z0), at(u1, d, z1), at(u1, e, z1)], [[0, z0], [deep, z0], [deep, z1], [0, z1]]);
        if (!skip.includes("b")) q(look, [at(u0, d, z0), at(u1, d, z0), at(u1, e, z0), at(u0, e, z0)], [[u0, 0], [u1, 0], [u1, deep], [u0, deep]]);
        if (!skip.includes("t")) q(look, [at(u0, e, z1), at(u1, e, z1), at(u1, d, z1), at(u0, d, z1)], [[u0, 0], [u1, 0], [u1, deep], [u0, deep]]);
      },
      /** A straight bar on the wall between two spots [u, z], `wide` across and from depth `d0` to `d1`. */
      bar(look, [u0, z0], [u1, z1], wide, d0, d1, { tint } = {}) {
        const l = hypot(u1 - u0, z1 - z0), [a, b] = [((z1 - z0) / l) * (wide / 2), ((u1 - u0) / l) * (wide / 2)], c = [[u0 + a, z0 - b], [u1 + a, z1 - b], [u1 - a, z1 + b], [u0 - a, z0 + b]];
        f.solid(look, c, d0, d1, { tint });
      },
      /** An outline [u, z], counterclockwise, that stands out from `d0` to `d1`. `edge` is the look of its sides. Without `front` it is an opening, and its sides are seen from within. */
      solid(look, ring, d0, d1, { holes = [], edge = look, tint, uv, front = true } = {}) {
        if (front) f.sheet(look, ring, d1, { holes, tint, uv });
        for (const r of [ring, ...holes]) {
          const area = r.reduce((q, [x, y], i) => { const [v, w] = r[(i + 1) % r.length]; return q + x * w - v * y; }, 0), way = (area > 0) === (r === ring && front) ? r : [...r].reverse();
          way.forEach((p, i) => {
            const q = way[(i + 1) % way.length], l = hypot(q[0] - p[0], q[1] - p[1]);
            quad(edge, [at(p[0], d1, p[1]), at(p[0], d0, p[1]), at(q[0], d0, q[1]), at(q[0], d1, q[1])], { tint, uv: [[0, d1], [0, d0], [l, d0], [l, d1]].map(([a, b]) => spotOn(edge, a, b)) });
          });
        }
      },
      /** Sheets of metal between standing seams. The upper and lower edge may slope: `z0` and `z1` are heights or functions of `u`. On a phone and from far away the seams are only drawn. */
      seams(look, u0, u1, z0, z1, { d = 0, pitch = 0.535, cap, joints = [], tints = 0.16, seed = 7, proud = 0.03, first = 0 } = {}) {
        const L = typeof z0 === "function" ? z0 : () => z0, H = typeof z1 === "function" ? z1 : () => z1;
        if (plain) return f.sheet({ kind: 3, color: look.flat }, [[u0, L(u0)], [u1, L(u1)], [u1, H(u1)], [u0, H(u0)]], d);
        const c = chances(seed), n = max(1, round((u1 - u0) / pitch)), w = (u1 - u0) / n, uv = (u, z) => spotOn(look, u - u0, z), thin = 0.014;
        for (let i = 0; i < n; i++) {
          const a = u0 + i * w, b = a + w, k = 1 - tints / 2 + c() * tints, at0 = joints.filter((_, j) => (i + j + first) % 2 === 0).map((z) => z + (c() - 0.5) * 0.04), cuts = [0, ...at0, 1], away = c() * 3, own = (u, z) => { const [x, y] = uv(u, z); return [x + away, y + away]; };
          for (let j = 0; j + 1 < cuts.length; j++) {
            const lo = (u) => (j ? cuts[j] : L(u)), hi = (u) => (j + 2 < cuts.length ? cuts[j + 1] : H(u)), q = [[a, lo(a)], [b, lo(b)], [b, hi(b)], [a, hi(a)]];
            quad(look, q.map(([u, z]) => at(u, d, z)), { uv: q.map(([u, z]) => own(u, z)), tint: tone("#ffffff", min(1, k * (0.94 + c() * 0.08))) });
            // Where two sheets overlap, the upper one stands a little proud.
            if (j) f.box({ ...look, color: "#c9cec9" }, a + thin, b - thin, cuts[j] - 0.012, cuts[j] + 0.012, d, d + 0.011, { skip: "lr", tint: "#b9bfba" });
          }
          if (cap) { const e = [[a, H(a) - cap], [b, H(b) - cap], [b, H(b)], [a, H(a)]]; quad(look, e.map(([u, z]) => at(u, d + 0.022, z)), { uv: e.map(([u, z]) => own(u, z)), tint: tone("#ffffff", min(1, k * 1.02)) }); quad(look, [at(a, d, H(a) - cap), at(b, d, H(b) - cap), at(b, d + 0.022, H(b) - cap), at(a, d + 0.022, H(a) - cap)], { uv: [[0, 0], [w, 0], [w, 0.02], [0, 0.02]].map((v) => spotOn(look, ...v)), tint: "#555b57" }); }
        }
        for (let i = 0; i <= n; i++) { const u = u0 + i * w, [a, b] = [u - thin, u + thin], [top, side] = fold(look), p = [[a, L(u)], [b, L(u)], [b, H(u)], [a, H(u)]], e = d + proud; quad(top, p.map(([v, z]) => at(v, e, z))); for (const [v, g] of [[a, 1], [b, -1]]) { const r = [at(v, d, L(u)), at(v, e, L(u)), at(v, e, H(u)), at(v, d, H(u))]; quad(side, g > 0 ? r : [r[1], r[0], r[3], r[2]]); } }
      },
      /** A small roof of sheet metal along the wall, from the height `z1` at depth `d1` down and out to `z0` at `d0`, with a folded edge below. */
      apron(look, u0, u1, z0, z1, d0, d1, { pitch = 0.535, lip = 0.07, seed = 3 } = {}) {
        const c = chances(seed), n = max(1, round((u1 - u0) / pitch)), w = (u1 - u0) / n, long = hypot(z1 - z0, d0 - d1), face = [d0 - d1, z1 - z0], P = (u, t, k = 0) => at(u, d1 + (d0 - d1) * t + (face[1] / long) * k, z1 + (z0 - z1) * t + (face[0] / long) * k);
        for (let i = 0; i < n; i++) { const [a, b] = [u0 + i * w, u0 + (i + 1) * w], tint = tone("#ffffff", 0.86 + c() * 0.14); quad(look, [P(a, 1), P(b, 1), P(b, 0), P(a, 0)], { tint, uv: [[a, 0], [b, 0], [b, long], [a, long]].map((v) => spotOn(look, ...v, i * 0.7)) }); f.pane(look, a, b, z0 - lip, z0, d0, { tint: tone(tint, 0.92) }); }
        if (!plain) for (let i = 0; i <= n; i++) { const u = min(u1 - 0.012, max(u0 + 0.012, u0 + i * w)), e = 0.012, k = 0.03, [top, side] = fold(look); quad(top, [P(u - e, 1, k), P(u + e, 1, k), P(u + e, 0, k), P(u - e, 0, k)]); for (const g of [-1, 1]) { const q = [P(u + g * e, 1), P(u + g * e, 1, k), P(u + g * e, 0, k), P(u + g * e, 0)]; quad(side, g < 0 ? q.reverse() : q); } }
        quad(look, [at(u0, d1, z0 - lip), at(u1, d1, z0 - lip), at(u1, d0, z0 - lip), at(u0, d0, z0 - lip)], { tint: "#8b918c", uv: [[u0, 0], [u1, 0], [u1, 0.3], [u0, 0.3]].map((v) => spotOn(look, ...v)) });
        for (const [u, g] of [[u0, 1], [u1, -1]]) { const q = [at(u, d1, z0 - lip), at(u, d0, z0 - lip), at(u, d0, z0), at(u, d1, z1)]; quad(look, g > 0 ? q : q.reverse(), { tint: "#c9cec9", uv: [[0, 0], [0.3, 0], [0.3, 0.1], [0, 0.4]].map((v) => spotOn(look, ...v)) }); }
      },
      /** A ring of four bars around an opening, `wide` across, from depth `d0` to `d1`. */
      ring(look, u0, u1, z0, z1, wide, d0, d1, o) { for (const [a, b, c, e, skip] of [[u0, u0 + wide, z0, z1, "ltb"], [u1 - wide, u1, z0, z1, "rtb"], [u0 + wide, u1 - wide, z0, z0 + wide, "lrb"], [u0 + wide, u1 - wide, z1 - wide, z1, "lrt"]]) f.box(look, a, b, c, e, d0, d1, { skip, ...o }); },
      /**
       * A molding along a path of [u, z] on the wall, such as a cornice, a sill or the edge of a gable. `profile` is a list of [up, out]: how far each edge lies to the left of the path and how far it stands out.
       * `ends` closes both ends, `round` shades a path that is a curve, and what looks up gets the look's own `worn` tint.
       */
      sweep(look, path, profile, { ends = true, round = false, tint, closed = false } = {}) {
        const dirs = path.map((p, i) => { const q = path[i + 1] ?? (closed ? path[0] : undefined); return q && unit([q[0] - p[0], q[1] - p[1]]); }), n = path.length, side = ([x, y]) => [-y, x], o = at(0, 0, 0), way = (u, d, z) => sub(at(u, d, z), o);
        const miter = path.map((_, i) => { const a = dirs[i - 1] ?? (closed ? dirs[n - 1] : dirs[i]), b = dirs[i] ?? a, [p, q] = [side(a), side(b)], m = unit([p[0] + q[0], p[1] + q[1]]); return m.map((v) => v / max(0.3, m[0] * p[0] + m[1] * p[1])); });
        const P = (i, [k, d]) => at(path[i][0] + miter[i][0] * k, d, path[i][1] + miter[i][1] * k);
        for (let i = 0; i < (closed ? n : n - 1); i++) for (let j = 0; j + 1 < profile.length; j++) {
          const k = (i + 1) % n, [a, b] = [profile[j], profile[j + 1]], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, [up, out] = [(a[1] - b[1]) / l, (b[0] - a[0]) / l], N = (m) => { const s = round ? unit(m) : side(dirs[i]); return way(s[0] * up, out, s[1] * up); }, far = hypot(path[k][0] - path[i][0], path[k][1] - path[i][1]);
          quad(look, [P(i, a), P(k, a), P(k, b), P(i, b)], { tint: up > 0.8 && dirs[i][0] > 0.6 ? look.worn ?? tint : tint, normals: [N(miter[i]), N(miter[k]), N(miter[k]), N(miter[i])], uv: [[0, 0], [far, 0], [far, l], [0, l]].map(([x, y]) => spotOn(look, x + path[i][0], y + path[i][1])) });
        }
        if (ends && !closed) for (const [i, first] of [[0, true], [n - 1, false]]) for (const t of ShapeUtils.triangulateShape(profile.map((p) => new Vector2(...p)), [])) { const [a, b, c] = t, k = first ? [a, c, b] : [a, b, c]; tri(look, k.map((j) => P(i, profile[j])), { tint, uv: k.map((j) => spotOn(look, profile[j][1], path[i][1] + profile[j][0])) }); }
      },
      /** A round boss that stands out from the wall, turned around the spot [u, z]: a list of [radius, out] from the rim to the middle. */
      boss(look, [u, z], list, { sides = phone ? 10 : 20, petals = 0 } = {}) { for (let i = 0; i + 1 < list.length; i++) for (let k = 0; k < sides; k++) { const p = (j, n) => { const a = (n / sides) * 2 * PI, [r, d] = list[j]; return at(u + r * cos(a), d - (petals && r > 0 && n % (sides / petals) === 0 ? 0.018 : 0), z + r * sin(a)); }; quad(look, [p(i, k), p(i, k + 1), p(i + 1, k + 1), p(i + 1, k)]); } },
    };
    return f;
  };

  /** A flat or sloping surface seen from above, or from below with `down`. `up` gives the height of every spot, `seam` lays sheets of metal between standing seams that run along `along`, and `step` cuts a wide surface into pieces for soft shade. */
  const plate = (F, look, ring, up, { down = false, along = [0, 1], seam, step, tint, seed = 11 } = {}) => {
    const H = typeof up === "function" ? up : () => up, [ax, ay] = unit(along), [w, h] = look.size ?? [1, 1], across = ([x, y]) => x * ay - y * ax, forward = ([x, y]) => x * ax + y * ay, uv = (p) => [across(p) / w + 40, forward(p) / h + 40];
    const show = (r, own) => { for (const t3 of ShapeUtils.triangulateShape(r.map((p) => new Vector2(...p)), [])) { const [A, B, C] = t3.map((i) => r[i]), left = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0, t = left !== down ? [A, B, C] : [A, C, B]; tri(look, t.map(([x, y]) => F([x, y, H(x, y)])), { uv: t.map(uv), tint: own }); } };
    const strips = (r, by, get) => { const [a, b] = [min(...r.map(get)), max(...r.map(get))], n = max(1, round((b - a) / by)), g = (b - a) / n; return Array.from({ length: n }, (_, i) => ({ ring: cut(cut(r, (p) => get(p) - a - i * g), (p) => a + (i + 1) * g - get(p)), at: a + i * g, end: a + (i + 1) * g })); };
    if (seam && !light) {
      const c = chances(seed);
      for (const { ring: r, end } of strips(ring, seam, across)) {
        if (r.length < 3) continue;
        show(r, tone(tint ?? "#ffffff", 0.88 + c() * 0.12));
        const edge = r.filter((p) => abs(across(p) - end) < 1e-6).sort((p, q) => forward(p) - forward(q));
        if (edge.length > 1) {
          const [p, q] = [edge[0], edge.at(-1)], e = 0.014, P = (o, k, z) => F([o[0] + ay * k, o[1] - ax * k, H(...o) + z]);
          for (const [k0, z0, k1, z1, own] of phone ? [[-e, 0.015, e, 0.015, 0]] : [[-e, 0, -e, 0.03, 1], [-e, 0.03, e, 0.03, 0], [e, 0.03, e, 0, 1]]) quad(fold(look)[own], [P(p, k0, z0), P(q, k0, z0), P(q, k1, z1), P(p, k1, z1)].reverse());
        }
      }
    } else if (step && !plain) for (const s1 of strips(ring, step, across)) for (const s2 of s1.ring.length > 2 ? strips(s1.ring, step, forward) : []) { if (s2.ring.length > 2) show(s2.ring, tint); }
    else show(ring, tint);
  };
  /** An upright solid over an outline that runs counterclockwise. `top` may be a function, and `cap` and `under` are the looks of its lid and its floor. */
  const prism = (F, look, ring, z0, z1, { cap = look, under, sides = true, tint } = {}) => {
    if (sides) ring.forEach((p, i) => { const f = wall(F, p, ring[(i + 1) % ring.length]); f.field(look, 0, f.long, z0, z1, { tint }); });
    if (cap) plate(F, cap, ring, z1, { tint });
    if (under) plate(F, under, ring, z0, { down: true });
  };
  const block = (F, look, x0, x1, y0, y1, z0, z1, o) => prism(F, look, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z0, z1, o);
  /** A round bar through a list of points. */
  const rod = (F, look, list, r, { sides = phone ? 5 : 8, ends = true } = {}) => {
    const p = list.map(F), dirs = p.map((_, i) => unit(sub(p[min(p.length - 1, i + 1)], p[max(0, i - 1)])));
    let side = unit(cross(dirs[0], abs(dirs[0][2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]));
    const rings = p.map((c, i) => { side = unit(sub(side, dirs[i].map((v) => v * (side[0] * dirs[i][0] + side[1] * dirs[i][1] + side[2] * dirs[i][2])))); const up = cross(dirs[i], side); return Array.from({ length: sides }, (_, k) => { const a = (k / sides) * 2 * PI, n = side.map((v, j) => v * cos(a) + up[j] * sin(a)); return { n, at: c.map((v, j) => v + n[j] * (Array.isArray(r) ? r[i] : r)) }; }); });
    for (let i = 0; i + 1 < p.length; i++) for (let k = 0; k < sides; k++) { const q = [rings[i][k], rings[i][(k + 1) % sides], rings[i + 1][(k + 1) % sides], rings[i + 1][k]]; quad(look, q.map((e) => e.at), { normals: q.map((e) => e.n) }); }
    if (ends) for (const [ring, c, way] of [[rings[0], p[0], -1], [rings.at(-1), p.at(-1), 1]]) ring.forEach((q, k) => { const o = ring[(k + 1) % sides]; tri(look, way > 0 ? [c, q.at, o.at] : [c, o.at, q.at]); });
  };
  /** A turned shape around an upright axis: a list of [radius, height], from the foot up. `from` and `sweep` draw only a part of the circle, in degrees, for what stands before a wall. */
  const turned = (F, look, [x, y], list, { sides = phone ? 8 : 16, soft = true, from = 0, sweep = 360 } = {}) => {
    const turn = (k) => rad(from) + (k / sides) * rad(sweep), P = (k, [r, z]) => { const a = turn(k); return F([x + r * cos(a), y + r * sin(a), z]); }, zeroAt = F([0, 0, 0]);
    list.slice(1).forEach((b, i) => {
      const a = list[i], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], N = (k) => { const g = turn(k); return sub(F([n[0] * cos(g), n[0] * sin(g), n[1]]), zeroAt); };
      for (let k = 0; k < sides; k++) { const q = [P(k, a), P(k + 1, a), P(k + 1, b), P(k, b)]; quad(look, q, { normals: soft ? [N(k), N(k + 1), N(k + 1), N(k)] : undefined }); }
    });
  };
  return { m, tri, quad, wall, plate, prism, block, rod, turned, phone, light, plain, zero };
}

// ---- Pictures ----
// Those with relief keep in their alpha how far each spot stands out, from 0 to 1.

export const relief = (w, h, f) => painted(w, h, (u, v, i, j) => { const [r, g, b, up] = f(u, v, i, j); return [r, g, b, 102 + 153 * max(0, min(1, up))]; });
export const grid = (n, f) => { const made = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) made[j * n + i] = f(i / n, j / n); return (u, v) => { const x = u * n - 0.5 + n, y = v * n - 0.5 + n, i = floor(x), j = floor(y), at = (a, b) => made[(b % n) * n + (a % n)]; return mix([at(i, j) * (1 - x + i) + at(i + 1, j) * (x - i)], [at(i, j + 1) * (1 - x + i) + at(i + 1, j + 1) * (x - i)], y - j)[0]; }; };
/** Bricks laid without a strict pattern, `across` whole bricks wide and `rows` high, with joints `gap` of a row high. `tones` are the bricks' colors, the commonest first. */
export const bricks = ({ w, h, across, rows, tones, joint, gap = 0.13, pits = 1, k = 3 }) => {
  const lines = Array.from({ length: rows }, (_, r) => { const c = chances(floor(1e6 * hash(r, k)) + 77), list = []; let at = (r % 2) * 0.5 + (c() < 0.3 ? 0.25 : 0), left = across; while (left > 0) { const long = left === 0.5 || (left >= 1.5 && c() < 0.13) ? 0.5 : 1; list.push([at, at + long, tones[min(tones.length - 1, floor(c() ** 1.7 * tones.length))], c()]); at += long; left -= long; } return list; });
  const fine = grid(512, (u, v) => cloud(u, v, 90, k, 2)), coarse = grid(256, (u, v) => cloud(u, v, 24, k + 5, 3)), dust = rgb(joint);
  return relief(w, h, (u, v) => {
    const y = v * rows, r = floor(y), fy = y - r, line = lines[r], x = u * across, q = line.find(([a, b]) => (x >= a && x < b) || (x + across >= a && x + across < b)), X = x >= q[0] ? x : x + across, ratio = (w / across) / (h / rows);
    const wave = (coarse(u, v) - 0.5) * 0.09, edge = min(min(X - q[0], q[1] - X) * ratio, min(fy, 1 - fy)) + wave * 0.6, face = smooth(gap * 0.5 - 0.02, gap * 0.5 + 0.05, edge), rough = fine(u, v) - 0.5, hole = pits * smooth(0.7, 0.8, fine((u + 0.31) % 1, (v + 0.37) % 1)) * smooth(gap, gap + 0.12, edge);
    const clay = mix(rgb(q[2]).map((c) => c * (0.9 + q[3] * 0.2)), [70, 40, 36], hole * 0.6).map((c) => c + rough * 34 + (coarse(u + 0.3, v) - 0.5) * 26), lime = dust.map((c) => c + rough * 30 - 10 * smooth(0.03, 0, edge));
    return [...mix(lime, clay, face), 0.25 + face * (0.62 + rough * 0.24 - hole * 0.4) + (1 - face) * rough * 0.15];
  });
};
/** Sheet copper with its patina: drips that run down, and spots where the rain has washed it. */
export const copper = ({ base, light, dark, drips = 1, k = 5 }) => painted(512, 1024, (u, v) => {
  const wide = cloud(u, v * 0.5, 5, k, 4), run = cloud(u, v * 0.06, 40, k + 3, 3), thin = cloud(u, v * 0.05, 110, k + 9, 2), spot = cloud(u, v, 46, k + 17, 3), c = mix(mix(rgb(base), rgb(dark), (0.52 - wide) * 2.6), rgb(light), (run - 0.6) * 2.4 * drips + (wide - 0.62) * 1.2);
  return [...mix(c, [196, 208, 198], drips * (smooth(0.74, 0.86, thin) * 0.4 * smooth(0.35, 0.6, wide) + smooth(0.8, 0.88, spot) * 0.5)).map((q) => q + (spot - 0.5) * 16), 102 + 153 * (0.45 + (wide - 0.5) * 0.24 + (spot - 0.5) * 0.07)];
});
/** Boards beside each other with a groove between them. They run down the picture. `strong` is how clearly their grain shows, which is little where boards only left their mark in concrete. */
export const boards = ({ colors, n = 8, k = 9, groove = 0.06, strong = 1 }) => relief(512, 512, (u, v) => {
  const x = u * n, i = floor(x), f = x - i, own = hash(i, 3, k), y = v + own, end = min(abs(y - floor(y) - 0.5), 1), wave = u + cloud(u, v, 3, k + i, 2) * 0.02, grain = cloud(wave, (y % 1) * 0.1, 64, k, 3), wide = cloud(wave, (y % 1) * 0.2, 12, k + 4, 3), knot = smooth(0.8, 0.9, cloud(u, v * 0.6, 16, k + 21, 2)), edge = min(f, 1 - f), face = smooth(groove * 0.5, groove, edge) * (own < 0.4 && end < 0.002 ? 0.45 : 1);
  return [...mix([22, 15, 11], mix(mix(rgb(colors[0]), rgb(colors[1]), own * 0.7 + wide * 0.6 - 0.15), rgb(colors[2]), ((grain - 0.6) * 4 + knot) * strong).map((c) => c * (0.88 + own * 0.2 * strong) + (grain - 0.5) * 38 * strong), face), face * (0.8 + (grain - 0.5) * 0.2 * strong)];
});
/**
 * Small stones laid in arcs side by side, as on many squares here. `wide` is the span of one arc in meters, `radius` its radius, and `stone` how long one stone is.
 * The picture is `arcs` arcs wide and as high as `rows` rows, so one copy covers [arcs * wide, rows * stone] meters.
 */
export const arcs = ({ wide = 1.35, radius = 0.98, stone = 0.1, arcs: count = 2, rows = 27, colors, joint, px = 1024, moss, k = 13 }) => {
  const W = count * wide, H = rows * stone, around = max(5, 2 * round((radius * asin(wide / 2 / radius)) / stone) + 1), dust = rgb(joint), green = moss && rgb(moss), fine = grid(512, (u, v) => cloud(u, v, 100, k, 2));
  return Object.assign(relief(px, round((px * H) / W), (u, v) => {
    const x = u * W, y = v * H, col = floor(x / wide), xc = x - (col + 0.5) * wide, drop = sqrt(radius * radius - xc * xc) - sqrt(radius * radius - (wide * wide) / 4), r = (y + drop) / stone + (cloud(u, v, 7, k + 2, 2) - 0.5) * 0.3, i = floor(r), q = ((asin(xc / radius) / asin(wide / 2 / radius)) * 0.5 + 0.5) * around + (i % 2 ? 0 : 0.5) + (hash(((i % rows) + rows) % rows, col, k + 5) - 0.5) * 0.3, j = floor(q), row = ((i % rows) + rows) % rows;
    const own = hash(row * 7 + 3, j + col * 40, k), fx = q - j - 0.5, fy = r - i - 0.5, size = 0.455 + own * 0.04, square = (abs(fx) / size) ** 5 + (abs(fy) / size) ** 5, head = 1 - min(1, square), face = smooth(0, 0.35, head), grain = fine(u, v) - 0.5;
    const c = colors[min(colors.length - 1, floor(hash(row, j * 3 + col * 50, k + 9) ** 1.3 * colors.length))];
    return [...mix(mix(dust, green ?? dust, green ? smooth(0.5, 0.75, cloud(u, v, 5, k + 31, 3)) : 0).map((e) => e + grain * 40), rgb(c).map((e) => e * (0.86 + own * 0.26) + grain * 34), face), face * (0.62 + 0.38 * smooth(0, 0.9, head)) + grain * 0.12];
  }), { size: [W, H] });
};
/** Pavers in rows, each moved by `shift` of a paver. One copy covers `across` pavers and `rows` rows. */
export const pavers = ({ colors, joint, across, rows, shift = 0.5, w = 512, h = 512, gap = 0.035, k = 7 }) => { const fine = grid(256, (u, v) => cloud(u, v, 60, k, 2)); return relief(w, h, (u, v) => {
  const y = v * rows, r = floor(y), x = u * across + (r % 2) * shift, i = floor(x) % across, fx = x - floor(x), fy = y - r, ratio = (w / across) / (h / rows), edge = min(min(fx, 1 - fx) * ratio, min(fy, 1 - fy)), face = smooth(gap * 0.5, gap * 1.6, edge), own = hash(i, r, k), grain = fine(u, v) - 0.5;
  return [...mix(rgb(joint).map((c) => c + grain * 30), rgb(colors[floor(own * colors.length)]).map((c) => c * (0.9 + hash(i, r, k + 3) * 0.2) + grain * 30), face), face * 0.6 + grain * 0.1 + 0.1];
}); };
/** Smooth sandstone, with a fine grain and faint beds. */
export const sandstone = ({ base, k = 33 }) => { const fine = grid(256, (u, v) => cloud(u, v, 110, k, 2)), beds = grid(128, (u, v) => cloud(u, v, 3, k + 3, 3)), [r, g, b] = rgb(base); return relief(512, 512, (u, v) => { const grain = fine(u, v) - 0.5, bed = beds(u, (v * 6) % 1) - 0.5, wide = beds(u, v) - 0.5, e = 1 + grain * 0.16 + bed * 0.05 + wide * 0.09, spot = smooth(0.76, 0.86, fine(v, u)) * 0.2; return [r * e, g * (e - 0.004), b * (e - wide * 0.05) - spot * 20, 0.6 + grain * 0.16 - spot * 0.6]; }); };
/** Roof tiles with a round fold, `across` tiles wide and `rows` rows high. `patches` is how much wide spots differ: a large roof needs little, or their pattern shows. */
export const pantiles = ({ tones, across = 8, rows = 6, k = 11, patches = 26 }) => { const fine = grid(256, (u, v) => cloud(u, v, 60, k, 2)), wide = grid(128, (u, v) => cloud(u, v, 5, k + 4, 3)); return relief(640, 640, (u, v) => {
  const x = u * across, y = v * rows, i = floor(x), j = floor(y), f = x - i, g = y - j, own = hash(i, j, k), hump = f < 0.62 ? sin((f / 0.62) * PI) * 0.8 : 0.12 * sin(((f - 0.62) / 0.38) * PI), edge = smooth(0, 0.1, g) * smooth(0, 0.05, f), c = rgb(tones[floor(own * tones.length)]), grain = fine(u, v) - 0.5;
  return [...c.map((e) => e * (0.55 + 0.45 * edge) * (0.82 + 0.3 * hump) * (0.96 + hash(i, j, k + 2) * 0.08) + grain * 22 + (wide(u, v) - 0.5) * patches), 0.15 + hump * 0.6 + g * 0.2];
}); };
/** The lowered slats of an outside blind, `n` of them in one copy, with their two tapes. */
export const slats = ({ color, n = 8 }) => relief(256, 256, (u, v) => { const f = (v * n) % 1, tape = min(abs(u - 0.18), abs(u - 0.82)) < 0.006, c = rgb(color).map((e) => e * (f < 0.1 ? 0.25 : 0.66 + 0.5 * sin(min(1, (f - 0.1) / 0.9) * PI * 0.72))); return [...(tape ? [205, 205, 200] : c), f < 0.1 ? 0 : 0.35 + 0.65 * sin(((f - 0.1) / 0.9) * PI)]; });
/** A curtain that hangs in soft folds. */
export const folds = (light, shade, n = 9) => painted(512, 512, (u, v) => { const x = u + 0.012 * sin(v * 5 + u * 20), p = sin(x * n * 2 * PI) * 0.6 + sin(x * n * 4 * PI + 1.3) * 0.25 + (cloud(u, v * 0.05, 30, 5, 2) - 0.5) * 0.9; return mix(rgb(shade), rgb(light), 0.55 + p * 0.45); });
/**
 * What can be seen behind the panes: eight rooms side by side, in two rows. Every one has the same daylight on the pane, but its own things: plants on the sill, a lamp, shelves, slats that hang down, or white film below.
 */
const plant = (x, y, s, c = "#5d7f3a") => Array.from({ length: 9 }, (_, i) => { const a = -1.25 + i * 0.31, l = s * (0.7 + 0.3 * sin(i * 2.4)); return `<path d="M${x} ${y}q${(sin(a) * l * 0.4).toFixed(1)} ${(-l * 0.8).toFixed(1)} ${(sin(a) * l).toFixed(1)} ${(-cos(a) * l).toFixed(1)}" stroke="${i % 3 ? c : "#88a855"}" stroke-width="${s * 0.09}" fill="none" stroke-linecap="round"/>`; }).join("") + `<path d="M${x - s * 0.24} ${y}h${s * 0.48}l${-s * 0.07} ${s * 0.36}h${-s * 0.34}z" fill="#c9c2b4"/>`;
export const rooms = () => {
  const one = (i) => {
    const x = (i % 4) * 256, y = floor(i / 4) * 256, at = (g) => `<g transform="translate(${x} ${y})"><clipPath id="c${i}"><rect width="256" height="256"/></clipPath><g clip-path="url(#c${i})">${g}</g></g>`, back = `<rect width="256" height="256" fill="url(#room)"/>`, lamps = [40, 78].map((q) => `<path d="M${60 - q * 0.3} ${q * 0.8}h${136 + q * 0.6}" stroke="#e8e6da" stroke-width="${q * 0.07}" opacity=".75"/>`).join(""), c = chances(300 + i * 71), sky = `<rect width="256" height="256" fill="url(#air)"/><g filter="url(#soft)" opacity=".5">${Array.from({ length: 26 }, () => `<circle cx="${(c() * 280 - 12).toFixed(0)}" cy="${(96 + (c() - 0.5) * 70).toFixed(0)}" r="${(12 + c() * 24).toFixed(0)}" fill="${c() < 0.5 ? "#26312a" : "#39453a"}"/>`).join("")}</g><path d="M${120 + i * 9} 0h34l-90 256h-34z" fill="#fff" opacity=".035"/>`;
    const things = [
      `${lamps}<rect x="150" y="70" width="86" height="150" fill="#6d6357"/>${[96, 124, 152, 180].map((q) => `<path d="M150 ${q}h86" stroke="#3b342d" stroke-width="3"/><path d="M156 ${q - 11}h${30 + (q % 40)}" stroke="#a8493c" stroke-width="15" stroke-dasharray="6 2 9 2 5 3" opacity=".8"/>`).join("")}${plant(56, 226, 60)}`,
      `${lamps}<rect x="26" y="150" width="92" height="62" rx="3" fill="#15181a"/><rect x="31" y="155" width="82" height="50" fill="#33424c"/><path d="M70 212v24M40 238h60" stroke="#15181a" stroke-width="7"/>${plant(196, 232, 46)}`,
      `${lamps}${Array.from({ length: 15 }, (_, q) => `<rect x="${q * 17.4}" y="0" width="${11 + (q % 3)}" height="236" fill="${q % 4 ? "#d5d2c8" : "#bcb8ad"}" opacity=".88"/>`).join("")}`,
      `${lamps}${plant(48, 230, 80)}${plant(120, 232, 50, "#7d9a45")}${plant(206, 230, 66)}`,
      `${lamps}<rect y="176" width="256" height="80" fill="#e3e6e4" opacity=".92"/>`,
      `<rect width="256" height="256" fill="#d9dad4" opacity=".55"/>${lamps}${Array.from({ length: 12 }, (_, q) => `<path d="M${q * 22} 0v256" stroke="#fff" stroke-width="9" opacity=".35"/>`).join("")}`,
      `${lamps}<path d="M160 120h66v116h-66z" fill="#4b443c"/><circle cx="193" cy="96" r="24" fill="#f1e3b8" opacity=".85"/><path d="M193 120v90" stroke="#777" stroke-width="4"/><path d="M20 236v-70h70v70" fill="none" stroke="#7c5a3a" stroke-width="9"/>`,
      `${lamps}<path d="M20 60h80v60h-80z" fill="#e6e2d4"/><path d="M28 70h40v40h-40z" fill="#88a4b8"/><path d="M120 236v-90h100v90" fill="#3d4a52"/>`,
    ][i];
    return at(back + things + sky + `<path d="M0 252h256" stroke="#0c0e0f" stroke-width="8" opacity=".5"/>`);
  };
  return fromSvg(1024, 512, `<defs><filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="8"/></filter><linearGradient id="air" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9bccb" stop-opacity=".42"/><stop offset=".45" stop-color="#8fa3b2" stop-opacity=".2"/><stop offset="1" stop-color="#5c6a70" stop-opacity=".04"/></linearGradient><linearGradient id="room" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#46504f"/><stop offset=".45" stop-color="#2c3233"/><stop offset="1" stop-color="#1d2122"/></linearGradient></defs>${Array.from({ length: 8 }, (_, i) => one(i)).join("")}`);
};
/** The part of `rooms` that shows room `i`. */
export const room = (i) => { const x = (i % 4) / 4, y = floor((i % 8) / 4) / 2; return [x + 0.003, y + 0.005, x + 0.247, y + 0.495]; };
