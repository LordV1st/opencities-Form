// What the two models of Oelde's library share: the building's own grid, a pen that draws in it, and parts such as moldings, windows, pipes and bent iron.
// The grid starts at the southwest corner of the house. x runs east along its long front, y into the house, and z up from the ground at its southeast corner, all in meters.
// It lies on the map after the outline in OpenStreetMap, and its measures come from the state's 3D mesh and from photos. See oelde-buecherei.mjs.
import { ShapeUtils, Vector2 } from "three";
import { cut, DULL, ground, ROOM } from "./oelde-park-kit.mjs";
import { CENTER, KX, KY, mapOf, parkOf } from "./oelde-park-data.mjs";
import { cross, plus, sub, unit } from "./tools.mjs";

const { PI, abs, ceil, cos, floor, hypot, max, min, sin } = Math;
const O = [-91.072, -206.4583], EX = [0.940972, 0.334152], EY = [-0.333286, 0.943431];
/** From the library's grid to meters east and north of the city's center. */
export const onMap = ([x, y]) => [0, 1].map((j) => O[j] + x * EX[j] + y * EY[j]);
export const toPark = (p) => parkOf(onMap(p));
/** The way back, from the park's meters to the grid. */
export const toGrid = (p) => { const [e, n] = mapOf(p).map((v, j) => v - O[j]); return [e * EX[0] + n * EX[1], e * EY[0] + n * EY[1]]; };
/** How high the grid's zero is above the map's. */
export const ZERO = 23.11;
/** The ground of the map, in the grid's own height. */
export const groundAt = (x, y) => ground(...toPark([x, y])) - ZERO;

export { plus, sub, unit };
/** The point between two others. */
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** From 0 to 1 in even steps. */
export const steps = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
/** Points on an arc, in degrees. */
export const arc = (x, y, r, from, to, n) => steps(n).map((t) => { const a = ((from + (to - from) * t) * PI) / 180; return [x + r * cos(a), y + r * sin(a)]; });
/** A smooth line through a few points. */
export const curve = (list, n = 6) => list.slice(1).flatMap((b, i) => { const a = list[i], p = list[i - 1] ?? a, q = list[i + 2] ?? b; return steps(n).slice(i ? 1 : 0).map((t) => a.map((_, j) => 0.5 * (2 * a[j] + (b[j] - p[j]) * t + (2 * p[j] - 5 * a[j] + 4 * b[j] - q[j]) * t * t + (3 * a[j] - p[j] - 3 * b[j] + q[j]) * t ** 3))); });
/** A scroll, as smiths bend it: from its outer end inward. `way` 1 turns left. */
export const scroll = ([x, y], r, from, turns, way = 1, n = 22, tight = 0.28) => steps(n).map((t) => { const a = ((from + way * 360 * turns * t) * PI) / 180, s = r * (1 - (1 - tight) * t); return [x + s * cos(a), y + s * sin(a)]; });

/** Surfaces, as in SURFACES in builder/detail.mjs. A picture is [kind, tint, number, color from far away, surface from far away, whether it is turned on its side]. */
export { DULL as ROUGH, LAMP, METAL, PAINT, PICTURE, STONE as SMOOTH } from "./oelde-park-kit.mjs";
export const SLATE = 3, GLASS = 8, RELIEF = 12;

/** A window with a room behind it. `kind` is the room's number in near-shaders.ts, and `middle` how far the middle of the window is from the room's left wall. `share` up to 99 is how far curtains are closed, and above 100 how far a blind is down. */
export const roomLook = (kind, middle, share, seed) => [ROOM, `#${[middle * 20, share, seed % 256].map((v) => max(0, min(255, Math.round(v))).toString(16).padStart(2, "0")).join("")}`, kind, "#39454c", GLASS];

/** Which way is right at each corner of a line, long enough that a parallel line keeps its distance. */
export const rightOf = (path, closed) => { const n = path.length, side = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; }; return path.map((p, i) => { const a = i || closed ? side(path[(i + n - 1) % n], p) : null, b = i < n - 1 || closed ? side(p, path[(i + 1) % n]) : null; if (!a || !b) return a ?? b; const k = 1 + a[0] * b[0] + a[1] * b[1]; return [(a[0] + b[0]) / k, (a[1] + b[1]) / k]; }); };
/** The same line, moved to its right. */
export const aside = (path, by, closed) => { const right = rightOf(path, closed); return path.map((p, i) => [p[0] + right[i][0] * by, p[1] + right[i][1] * by]); };

/** Turns around a spot, in degrees: from meters to its right and behind it to the grid. */
export const around = ([x, y], turn) => { const c = cos((turn * PI) / 180), s = sin((turn * PI) / 180); return (u, v) => [x + u * c - v * s, y + u * s + v * c]; };

/** Words in a picture. */
export const text = (x, y, size, color, words, more = "") => `<text x="${x}" y="${y}" font-family="Inter, DejaVu Sans, sans-serif" font-size="${size}" fill="${color}" ${more}>${words}</text>`;
/** The round letter of the library's sign: a yellow O with darker waves, and a blue bar under it. */
export const mark = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><defs><clipPath id="o${Math.round(x)}"><path d="M40,0H60C88,0 100,12 100,42V68C100,98 88,110 60,110H40C12,110 0,98 0,68V42C0,12 12,0 40,0Z"/></clipPath></defs><g clip-path="url(#o${Math.round(x)})"><rect width="100" height="110" fill="#ffd500"/><path d="M0,40C35,28 65,62 100,46V110H0Z" fill="#fbb900"/><path d="M0,86C40,60 60,96 100,72V110H0Z" fill="#f39200"/></g><rect x="37" y="24" width="26" height="62" rx="12" fill="#e9ebe9"/><rect x="12" y="122" width="76" height="11" fill="#0067b1"/></g>`;

/** How dark the hollows of a molding are: for both ends of every edge of its profile, from 0.6 to 1. The viewer works out the shade of large things only. `way` says on which side of the profile the air is. */
const hollows = new Map();
export function hollowsOf(profile, way) {
  const key = `${way} ${profile}`;
  if (!hollows.has(key)) {
    const first = profile[0], last = profile.at(-1), wall = way > 0 ? [[first[0] - 1, first[1]], [last[0] + 1, last[1]]] : [[first[0], first[1] - 1], [last[0], last[1] + 1]], all = [wall[0], ...profile, wall[1]];
    hollows.set(key, profile.slice(1).map((q, k) => {
      const p = profile[k], l = hypot(q[0] - p[0], q[1] - p[1]) || 1, n = [(-way * (q[1] - p[1])) / l, (way * (q[0] - p[0])) / l], turn = Math.atan2(n[1], n[0]);
      return [0.08, 0.92].map((t) => {
        const from = [p[0] + (q[0] - p[0]) * t + n[0] * 1e-4, p[1] + (q[1] - p[1]) * t + n[1] * 1e-4];
        let free = 0, sum = 0;
        for (let i = 0; i < 25; i++) {
          const a = ((i + 0.5) / 25 - 0.5) * PI, d = [cos(turn + a), sin(turn + a)], weight = cos(a);
          sum += weight;
          if (!all.slice(1).some((e, j) => { const s = all[j], r = [e[0] - s[0], e[1] - s[1]], c = d[0] * r[1] - d[1] * r[0]; if (abs(c) < 1e-12) return false; const w = [s[0] - from[0], s[1] - from[1]], far = (w[0] * r[1] - w[1] * r[0]) / c, on = (w[0] * d[1] - w[1] * d[0]) / c; return far > 1e-5 && on >= 0 && on <= 1; })) free += weight;
        }
        return Math.round((0.6 + (0.4 * free) / sum) * 16) / 16;
      });
    }));
  }
  return hollows.get(key);
}

/** A flat wall as seen from outside: `u` runs to the right, `z` up and `d` out of it. */
export const wall = ([x, y], [ax, ay], [ox, oy]) => (u, z, d = 0) => [x + ax * u + ox * d, y + ay * u + oy * d, z];
/** The same wall, but with everything moved out by `by`. */
export const out = (F, by) => (u, z, d = 0) => F(u, z, d + by);

/** Cuts a flat outline into the squares of a grid. */
function squares(ring, size) {
  const range = (j) => [floor(min(...ring.map((p) => p[j])) / size + 1e-6), ceil(max(...ring.map((p) => p[j])) / size - 1e-6)], [a, b] = [range(0), range(1)], out = [];
  for (let i = a[0]; i < a[1]; i++) { const column = cut(cut(ring, (p) => p[0] - i * size), (p) => (i + 1) * size - p[0]); if (column.length > 2) for (let j = b[0]; j < b[1]; j++) { const square = cut(cut(column, (p) => p[1] - j * size), (p) => (j + 1) * size - p[1]); if (square.length > 2) out.push(square); } }
  return out;
}

/** Draws into a model of oelde-park-kit.mjs, in the library's grid. Corners run counterclockwise as seen from outside. */
export function pen(m, phone = false) {
  const e0 = (m.at[1] - CENTER[1]) * KX, n0 = (m.at[0] - CENTER[0]) * KY, { s } = m, hex = (c) => parseInt(c.slice(1), 16), shaded = (c, k) => [16, 8, 0].reduce((all, b) => all + (Math.round(((hex(c) >> b) & 255) * k) << b), 0);
  const place = ([x, y, z]) => { const [e, n] = onMap([x, y]); return [e - e0, z + ZERO - m.foot, n0 - n]; }, turned = ([x, y, z]) => unit([x * EX[0] + y * EY[0], z, -(x * EX[1] + y * EY[1])]);
  const w = {
    /** How far a sign, a pane or a poster has to stand in front of what is behind it. Corners move by a few millimeters when a file is packed, and by more in the one for phones. */
    over: phone ? 0.012 : 0.006,
    /** `n` gives each corner its own direction, `dark` its own shade, and `raw` keeps the second numbers of a picture as they are. */
    tri(look, a, b, c, { uv, n, raw, dark } = {}) {
      const nn = cross(sub(b, a), sub(c, a));
      if (hypot(...nn) < 1e-9) return;
      const [kind, color, picture = 0, usual = color, under = DULL, turn] = look;
      if (turn) uv = uv?.map(([e, f]) => [f, e]);
      const low = uv && !raw ? [0, 1].map((j) => floor(min(...uv.map((q) => q[j])) + 1e-6)) : [0, 0], flat = n ? null : turned(nn);
      [a, b, c].forEach((p, i) => { s.position.push(...place(p)); s.normal.push(...(flat ?? turned(n[i]))); s.uv.push(...(uv ? uv[i].map((v, j) => max(0, v - low[j])) : [0, 0])); s.color.push(dark ? shaded(color, dark[i]) : hex(color)); });
      s.kind.push(kind); s.picture.push(picture); s.flat.push(hex(usual)); s.under.push(kind < 10 ? kind : under);
    },
    quad(look, a, b, c, d, { uv, n, raw, dark } = {}) { for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) { const own = (list) => list && [list[i], list[j], list[k]], p = [a, b, c, d]; w.tri(look, p[i], p[j], p[k], { uv: own(uv), n: own(n), raw, dark: own(dark) }); } },
    /** Gives faces that meet at less than `angle` degrees one soft light. */
    soft(angle, draw) {
      const from = s.kind.length, least = cos((angle * PI) / 180), at = new Map(), own = [];
      draw();
      for (let t = from; t < s.kind.length; t++) {
        const p = [0, 1, 2].map((k) => s.position.slice(t * 9 + k * 3, t * 9 + k * 3 + 3)), n = cross(sub(p[1], p[0]), sub(p[2], p[0])), l = hypot(...n) || 1;
        own.push(p.map((q, k) => { const key = q.map((v) => Math.round(v * 2000)).join(), one = { n: n.map((v) => v / l), size: l * Math.acos(max(-1, min(1, unit(sub(p[(k + 1) % 3], q)).reduce((e, v, j) => e + v * unit(sub(p[(k + 2) % 3], q))[j], 0)))) }; if (!at.has(key)) at.set(key, []); at.get(key).push(one); return { key, one }; }));
      }
      own.forEach((three, i) => three.forEach(({ key, one }, k) => { const sum = [0, 0, 0]; for (const o of at.get(key)) if (o.n[0] * one.n[0] + o.n[1] * one.n[1] + o.n[2] * one.n[2] > least) for (const j of [0, 1, 2]) sum[j] += o.n[j] * o.size; unit(sum).forEach((v, j) => { s.normal[(from + i) * 9 + k * 3 + j] = v; }); }));
    },
    /** Leaves out what `draw` draws below a height. */
    above(z, draw) {
      const from = s.kind.length, level = z + ZERO - m.foot, old = {};
      draw();
      for (const [k, n] of Object.entries({ position: 9, normal: 9, uv: 6, color: 3, kind: 1, picture: 1, flat: 1, under: 1 })) old[k] = s[k].splice(from * n);
      old.kind.forEach((kind, t) => {
        const ring = trim([0, 1, 2].map((k) => ({ p: old.position.slice(t * 9 + k * 3, t * 9 + k * 3 + 3), n: old.normal.slice(t * 9 + k * 3, t * 9 + k * 3 + 3), uv: old.uv.slice(t * 6 + k * 2, t * 6 + k * 2 + 2) })), (p) => p[1] - level);
        for (let k = 1; k + 1 < ring.length; k++) { for (const c of [ring[0], ring[k], ring[k + 1]]) { s.position.push(...c.p); s.normal.push(...c.n); s.uv.push(...c.uv); } s.color.push(...old.color.slice(t * 3, t * 3 + 3)); s.kind.push(kind); for (const e of ["picture", "flat", "under"]) s[e].push(old[e][t]); }
      });
    },
    /** A flat outline with holes on a wall `F`. `size` is how many meters one copy of a picture covers, and `grid` cuts a large wall into squares, because its shade is kept only at corners. */
    face(look, F, ring, d = 0, { holes = [], size, grid } = {}) {
      const all = [ring, ...holes], points = all.flat(), uv = ([u, z]) => [u / size, -z / size];
      for (const t of ShapeUtils.triangulateShape(ring.map((p) => new Vector2(...p)), holes.map((h) => h.map((p) => new Vector2(...p))))) { const p = t.map((i) => points[i]), turn = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]) < 0 ? [p[0], p[2], p[1]] : p; for (const piece of grid ? squares(turn, grid) : [turn]) for (let k = 1; k + 1 < piece.length; k++) { const three = [piece[0], piece[k], piece[k + 1]]; w.tri(look, ...three.map(([u, z]) => F(u, z, d)), { uv: size && three.map(uv) }); } }
    },
    /** A block on a wall, from `d0` out to `d1`, with its front edges cut off by `bevel`. Its back is left out, and so are the `skip`ped sides: l, r, b or t. */
    block(look, F, u0, u1, z0, z1, d0, d1, { bevel = 0, skip = "", size, sides = look } = {}) {
      const back = [[u0, z0], [u1, z0], [u1, z1], [u0, z1]], b = bevel, front = [[u0 + b, z0 + b], [u1 - b, z0 + b], [u1 - b, z1 - b], [u0 + b, z1 - b]], uv = (q) => size && q.map(([u, z, d = 0]) => [(u + d) / size, -z / size]);
      w.quad(look, ...front.map(([u, z]) => F(u, z, d1)), { uv: uv(front) });
      ["b", "r", "t", "l"].forEach((name, i) => {
        const j = (i + 1) % 4;
        if (b) w.quad(look, F(...back[i], d1 - b), F(...back[j], d1 - b), F(...front[j], d1), F(...front[i], d1), { uv: uv([back[i], back[j], front[j], front[i]]), dark: [0.72, 0.72, 0.9, 0.9] });
        if (!skip.includes(name)) w.quad(sides, F(...back[i], d0), F(...back[j], d0), F(...back[j], d1 - b), F(...back[i], d1 - b), { uv: sides[0] >= 10 ? uv([[...back[i], d0], [...back[j], d0], [...back[j], d1], [...back[i], d1]]) : undefined });
      });
    },
    /** A molding along a line on a wall. `profile` holds how far each edge is to the right of the line, and how far out of the wall. */
    band(look, F, path, profile, { closed = false, size } = {}) {
      const n = path.length, right = rightOf(path, closed), dark = hollowsOf(profile, 1);
      const at = (i, [o, d]) => [path[i % n][0] + right[i % n][0] * o, path[i % n][1] + right[i % n][1] * o, d];
      for (let i = 0; i < (closed ? n : n - 1); i++) profile.slice(1).forEach((q, k) => { const p = profile[k], four = [at(i, p), at(i, q), at(i + 1, q), at(i + 1, p)]; w.quad(look, ...four.map((c) => F(...c)), { dark: [dark[k][0], dark[k][1], dark[k][1], dark[k][0]], uv: size && four.map(([u, z, d]) => [(u + (abs(q[1] - p[1]) > abs(q[0] - p[0]) ? d : 0)) / size, -z / size]) }); });
    },
    /** A molding around the house. `path` runs with the outside on its right, and `profile` holds how far out each edge is and how high. */
    ledge(look, path, profile, { closed = false, caps = true, size } = {}) {
      const n = path.length, right = rightOf(path, closed), dark = hollowsOf(profile, -1);
      const at = (i, [o, z]) => [path[i % n][0] + right[i % n][0] * o, path[i % n][1] + right[i % n][1] * o, z];
      let far = 0;
      for (let i = 0; i < (closed ? n : n - 1); i++) { const l = hypot(...sub(path[(i + 1) % n], path[i])); profile.slice(1).forEach((q, k) => { const p = profile[k]; w.quad(look, at(i, p), at(i + 1, p), at(i + 1, q), at(i, q), { dark: [dark[k][0], dark[k][0], dark[k][1], dark[k][1]], uv: size && [[far, p], [far + l, p], [far + l, q], [far, q]].map(([e, c]) => [e / size, (c[0] - c[1]) / size]) }); }); far += l; }
      if (closed || !caps) return;
      for (const [i, back] of [[0, true], [n - 1, false]]) for (const t of ShapeUtils.triangulateShape(profile.map((p) => new Vector2(...p)), [])) { const three = t.map((k) => at(i, profile[k])), nn = cross(sub(three[1], three[0]), sub(three[2], three[0])), way = sub(path[back ? 0 : n - 1], path[back ? 1 : n - 2]); w.tri(look, ...(nn[0] * way[0] + nn[1] * way[1] < 0 ? [three[0], three[2], three[1]] : three)); }
    },
    /** A round bar through a list of points. `r` is its radius, or its radius at each point. */
    tube(look, list, r, { sides = 8, caps = true, flat = 1 } = {}) {
      const dirs = list.map((_, i) => unit(sub(list[min(list.length - 1, i + 1)], list[max(0, i - 1)])));
      let side = unit(cross(dirs[0], abs(dirs[0][2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]));
      const rings = list.map((p, i) => { side = unit(plus(side, dirs[i], -(side[0] * dirs[i][0] + side[1] * dirs[i][1] + side[2] * dirs[i][2]))); const other = cross(dirs[i], side), size = Array.isArray(r) ? r[i] : r; return Array.from({ length: sides }, (_, k) => { const a = (k / sides) * 2 * PI, o = side.map((v, j) => v * cos(a) + other[j] * sin(a) * flat); return { p: plus(p, o, size), n: unit(o) }; }); });
      for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < sides; k++) { const l = (k + 1) % sides, four = [rings[i][k], rings[i][l], rings[i + 1][l], rings[i + 1][k]]; w.quad(look, ...four.map((q) => q.p), { n: four.map((q) => q.n) }); }
      if (caps) for (const [ring, back] of [[rings[0], true], [rings.at(-1), false]]) for (let k = 1; k + 1 < sides; k++) w.tri(look, ring[0].p, ring[back ? k + 1 : k].p, ring[back ? k : k + 1].p);
    },
    /** Something round that stands upright: `profile` holds radius and height from the bottom up. */
    turned(look, [x, y], profile, { sides = 12, from = 0, angle = 40 } = {}) {
      const at = ([r, z], k) => { const a = from + (k / sides) * 2 * PI; return [x + r * cos(a), y + r * sin(a), z]; };
      w.soft(angle, () => profile.slice(1).forEach((q, i) => { for (let k = 0; k < sides; k++) w.quad(look, at(profile[i], k), at(profile[i], k + 1), at(q, k + 1), at(q, k)); }));
    },
    /** A box that stands on the ground, turned around its middle. */
    box(look, [x, y], [wide, deep], z0, z1, { turn = 0, bevel = 0, base = false, size, sides } = {}) {
      const on = around([x, y], turn);
      for (const [a, l, h] of [[0, wide, deep], [90, deep, wide], [180, wide, deep], [270, deep, wide]]) { const e = ((a + turn) * PI) / 180, F = wall([x, y], [cos(e), sin(e)], [sin(e), -cos(e)]); w.block(look, F, -l / 2, l / 2, z0, z1, h / 2, h / 2, { bevel, skip: "lrbt", size, sides }); }
      const top = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [...on(i * (wide / 2 - bevel), j * (deep / 2 - bevel)), z1]), uv = size && top.map(([p, q]) => [p / size, q / size]);
      w.quad(sides ?? look, ...top, { uv: (sides ?? look)[0] >= 10 ? uv : undefined });
      if (base) w.quad(look, ...[[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => [...on((i * wide) / 2, (j * deep) / 2), z0]), { uv });
    },
    /** A flat picture on a wall. */
    sign(look, F, u0, u1, z0, z1, d) { w.quad(look, F(u0, z0, d), F(u1, z0, d), F(u1, z1, d), F(u0, z1, d), { uv: [[0, 1], [1, 1], [1, 0], [0, 0]].map((q) => q.map((v) => 1e-4 + v * 0.9998)) }); },
  };
  return w;
}
/** Cuts a flat outline of corners { p, n } to the side where `f` is above 0. */
export function trim(ring, f) {
  const out = [];
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], x = f(a.p), y = f(b.p); if (x >= 0) out.push(a); if (x >= 0 !== y >= 0) { const t = x / (x - y); out.push({ p: mix(a.p, b.p, t), n: a.n && mix(a.n, b.n, t), uv: a.uv && mix(a.uv, b.uv, t) }); } });
  return out;
}
