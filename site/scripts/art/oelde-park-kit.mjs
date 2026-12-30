// The parts that the drawings of Oelde's Bewegungspark are made of: surfaces laid over the ground, rough stones, logs, tubes, fences, tall grass and signs, and a way to put a model on the map.
// Points are [x, y, h]: park meters east and south, as in oelde-park-data.mjs, and meters above the map's zero.
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { ShapeUtils, Vector2 } from "three";
import { checkModel, lowestOf, outlinesOf } from "../../../packages/opencities/src/check.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { lightShape, packNear, sheetOf, soup } from "../../../packages/opencities/src/builder/detail.mjs";
import { putModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundIn } from "../../../packages/opencities/src/builder/apart.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { AREAS, CENTER, FLOORS, FOLDER, heights, KX, KY, mapOf, parkOf, SCENE, within } from "./oelde-park-data.mjs";
import { mesh, noise } from "./sculpt.mjs";

const { PI, abs, atan2, cos, floor, hypot, max, min, round, sin } = Math;
const read = (f) => JSON.parse(readFileSync(f, "utf8")), hills = groundIn(FOLDER).drawn, drawn = groundOf(hills), smooth = groundFrom(hills);
/** The ground as the viewer draws it, in meters above the map's zero. */
export const ground = (x, y) => { const [e, n] = mapOf([x, y]); return drawn(e, -n); };

/** The height of a drawn floor: the measured one, or the ground where that is still higher, as at the western edge of the park. */
export const floorAt = (x, y) => max(heights(x, y), ground(x, y));
/** What someone stands on: a drawn floor or the ground. */
export const stand = (x, y) => ([...AREAS, ...FLOORS].some((a) => within(a, [x, y])) ? floorAt(x, y) + 0.02 : ground(x, y));

/** Surfaces, as in SURFACES in builder/detail.mjs. */
export const STONE = 1, BRICK = 2, PAINT = 4, METAL = 5, DULL = 7, LAMP = 9, PICTURE = 11, ROOM = 15;
const sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); };
/** A new row of chances that is the same on every run. */
export const chances = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// The small squares that the ground is drawn in, each as two triangles.
export const cell = (2 * hills.half) / (hills.across - 1) / (hills.fine?.across ?? 8), [OX, OY] = parkOf([-hills.half, hills.half]);
/** Cuts a flat outline to one side of a line. `f` is above 0 on the side that stays. */
export const cut = (ring, f) => { const out = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], a = f(p), b = f(q); if (a >= 0) out.push(p); if (a >= 0 !== b >= 0) { const t = a / (a - b); out.push(p.map((v, j) => v + (q[j] - v) * t)); } }); return out; };
/** Cuts a triangle into the pieces that lie in one square of a grid each, and in one of its two triangles. */
function pieces(ring, size, x0, y0) {
  const u = (p) => (p[0] - x0) / size, v = (p) => (p[1] - y0) / size, out = [], [a, b] = [u, v].map((f) => [floor(min(...ring.map(f)) + 1e-6), floor(max(...ring.map(f)) - 1e-6)]);
  for (let i = a[0]; i <= a[1]; i++) {
    const column = cut(cut(ring, (p) => u(p) - i), (p) => i + 1 - u(p));
    if (column.length > 2) for (let j = b[0]; j <= b[1]; j++) {
      const square = cut(cut(column, (p) => v(p) - j), (p) => j + 1 - v(p));
      if (square.length > 2) for (const side of [1, -1]) { const half = cut(square, (p) => side * (1 - (u(p) - i) - (v(p) - j))); if (half.length > 2) out.push(half); }
    }
  }
  return out;
}
/** Joins the pieces that fill one triangle of the grid, so that a wide floor has two triangles in each square and no thin splinters. */
function whole(parts, size, x0, y0) {
  const at = new Map();
  for (const p of parts) {
    const [u, v] = [[0, x0], [1, y0]].map(([j, o]) => p.reduce((t, q) => t + q[j], 0) / p.length / size - o / size), [i, j] = [floor(u), floor(v)], low = u - i + v - j < 1, key = `${i},${j},${low}`;
    if (!at.has(key)) at.set(key, { i, j, low, area: 0, list: [] });
    const e = at.get(key);
    e.list.push(p); e.area += abs(p.reduce((t, [x, y], k) => { const [a, b] = p[(k + 1) % p.length]; return t + (x - p[0][0]) * (b - p[0][1]) - (a - p[0][0]) * (y - p[0][1]); }, 0)) / 2;
  }
  return [...at.values()].flatMap(({ i, j, low, area, list }) => (area < (size * size) / 2 - 1e-6 ? list : [(low ? [[i, j], [i + 1, j], [i, j + 1]] : [[i + 1, j + 1], [i, j + 1], [i + 1, j]]).map(([a, b]) => [x0 + a * size, y0 + b * size])]));
}

/** An empty model on its own spot. */
export function model([sx, sy]) {
  const [e, n] = mapOf([sx, sy]), at = [CENTER[0] + n / KY, CENTER[1] + e / KX].map((v) => round(v * 1e6) / 1e6), [x0, y0] = parkOf([(at[1] - CENTER[1]) * KX, (at[0] - CENTER[0]) * KY]);
  const foot = round(10 * smooth(mapOf([x0, y0]).map((v) => v * 2))) / 10, s = soup();
  const m = {
    at, foot, s,
    /** One triangle. `look` is [surface, color] or, for a picture, [PICTURE, color, number of the picture, its usual color, its usual surface]. */
    tri(look, three, { uv, out, normals, tints } = {}) {
      let p = three.map(([x, y, h]) => [x - x0, h - foot, y - y0]), q = uv, own = tints, w = normals?.map(([a, b, c]) => [a, c, b]), nn = cross(sub(p[1], p[0]), sub(p[2], p[0]));
      if (hypot(...nn) < 1e-7) return;
      // `out` is a point inside a solid, which its sides face away from. Without it, a flat piece faces up.
      const away = out ? sub(p[0], [out[0] - x0, out[2] - foot, out[1] - y0]) : [0, 1, 0];
      if (nn[0] * away[0] + nn[1] * away[1] + nn[2] * away[2] < 0) { p = [p[0], p[2], p[1]]; q = q && [q[0], q[2], q[1]]; w = w && [w[0], w[2], w[1]]; own = own && [own[0], own[2], own[1]]; nn = nn.map((v) => -v); }
      const flat = unit(nn), [kind, color, picture = 0, usual = color, under = DULL] = look, hex = (c) => parseInt(c.slice(1), 16);
      const low = q && [0, 1].map((j) => floor(min(...q.map((c) => c[j])) + 1e-6));
      p.forEach((c, i) => { s.position.push(...c); s.normal.push(...(w ? unit(w[i]) : flat)); s.uv.push(...(q ? q[i].map((v, j) => max(0, v - low[j])) : [0, 0])); s.color.push(hex(own?.[i] ?? color)); });
      s.kind.push(kind); s.picture.push(picture); s.flat.push(hex(usual)); s.under.push(kind < 10 ? kind : under);
    },
    quad(look, [a, b, c, d], { uv, ...o } = {}) { m.tri(look, [a, b, c], { ...o, uv: uv && [uv[0], uv[1], uv[2]] }); m.tri(look, [a, c, d], { ...o, uv: uv && [uv[0], uv[2], uv[3]] }); },
    /** A flat outline laid over the ground. `size` is how many meters one copy of a picture covers, or its [width, height], and `turn` how far it is turned, in degrees. `up` gives another height than the ground's, `smooth` hides the edges between the pieces, with the slope read this many meters to each side (0.4 if true), and `tint` gives every spot a color of its own. */
    lay(look, ring, lift, { holes = [], size, turn = 0, up = ground, fine = cell, from = [OX, OY], smooth, tint } = {}) {
      const all = [ring, ...holes], points = all.flat(), a = (turn * PI) / 180, e = smooth === true ? 0.4 : smooth, lean = ([x, y]) => [(up(x - e, y) - up(x + e, y)) / (2 * e), (up(x, y - e) - up(x, y + e)) / (2 * e), 1], [wide, tall = wide] = [size].flat(), uv = size && (([x, y]) => [(x * cos(a) + y * sin(a)) / wide, (y * cos(a) - x * sin(a)) / tall]);
      const parts = ShapeUtils.triangulateShape(ring.map((p) => new Vector2(...p)), holes.map((h) => h.map((p) => new Vector2(...p)))).flatMap((t) => pieces(t.map((i) => points[i]), fine, ...from));
      for (const piece of whole(parts, fine, ...from)) for (let i = 1; i + 1 < piece.length; i++) {
        const three = [piece[0], piece[i], piece[i + 1]];
        if (abs((three[1][0] - three[0][0]) * (three[2][1] - three[0][1]) - (three[1][1] - three[0][1]) * (three[2][0] - three[0][0])) > 2e-5) m.tri(look, three.map(([x, y]) => [x, y, up(x, y) + lift]), { uv: uv && three.map(uv), normals: smooth && three.map(lean), tints: tint && three.map(([x, y]) => tint(x, y)) });
      }
    },
    /** A painted line on the ground. */
    line(look, list, wide, lift, o) { list.slice(1).forEach((b, i) => { const a = list[i], l = hypot(b[0] - a[0], b[1] - a[1]), t = [((b[0] - a[0]) / l) * wide / 2, ((b[1] - a[1]) / l) * wide / 2]; m.lay(look, [[a[0] - t[0] - t[1], a[1] - t[1] + t[0]], [b[0] + t[0] - t[1], b[1] + t[1] + t[0]], [b[0] + t[0] + t[1], b[1] + t[1] - t[0]], [a[0] - t[0] + t[1], a[1] - t[1] - t[0]]], lift, o); }); },
    /** An upright edge along an outline, such as the side of a floor that stands higher than the ground beside it. It follows the height every so many meters, and `size` is how many meters one copy of a picture covers. */
    skirt(look, ring, up, deep, { every = 0.7, size } = {}) { ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], l = hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / every); for (let k = 0; k < n; k++) { const [p, q] = [k / n, (k + 1) / n].map((t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]), h = [up(...p), up(...q)], [u, v] = [(k * l) / n / size, ((k + 1) * l) / n / size]; m.quad(look, [[...p, h[0]], [...q, h[1]], [...q, h[1] - deep], [...p, h[0] - deep]], { uv: size && [[u, 0], [v, 0], [v, deep / size], [u, deep / size]] }); } }); },
    /** The lawn that rises to the edge of a floor, `wide` meters across. Beside another floor, where `taken` says so, the edge stays upright. */
    bank(look, ring, up, { wide = 0.7, deep = 0.3, taken = () => false } = {}) {
      const turn = ring.reduce((t, p, i) => { const q = ring[(i + 1) % ring.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1, points = [];
      ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], l = hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 0.7); for (let k = 0; k < n; k++) points.push({ at: [0, 1].map((j) => a[j] + ((b[j] - a[j]) * k) / n), out: [((b[1] - a[1]) / l) * turn, ((a[0] - b[0]) / l) * turn] }); });
      const edge = points.map(({ at, out }, i) => {
        const was = points.at(i - 1).out, sum = [out[0] + was[0], out[1] + was[1]], l = max(0.6, hypot(...sum) ** 2 / 2), foot = [0, 1].map((j) => at[j] + (sum[j] / l) * wide), h = up(...at), low = ground(...foot) - 0.03;
        return { top: [...at, h], foot: taken(foot) || low > h - 0.03 ? [...at, h - deep] : [...foot, low] };
      });
      edge.forEach((a, i) => { const b = edge[(i + 1) % edge.length]; m.quad(look, [a.top, a.foot, b.foot, b.top], { out: [(a.top[0] + b.top[0]) / 2, (a.top[1] + b.top[1]) / 2, min(a.foot[2], b.foot[2]) - 5] }); });
    },
    /** A rough block: an outline from `low` to `high`. `top` moves its upper corners toward the middle, `rough` bends its sides, and `tops` gives every upper corner its own height. */
    rock(look, ring, low, high, { top = 0.06, rough = 0.05, tops, cap = look, faces = [], size = 1.6, lean = [0, 0], step = 0.35 } = {}) {
      const mid = [0, 1].map((j) => ring.reduce((t, p) => t + p[j], 0) / ring.length), up = ring.map((p, i) => [p[0] + (mid[0] - p[0]) * top + lean[0], p[1] + (mid[1] - p[1]) * top + lean[1], tops?.[i] ?? high]), down = ring.map((p) => [...p, low]), inner = [...mid, (low + high) / 2];
      const bend = ([x, y, h]) => { const f = 1.7 / max(0.5, size), k = rough * min(1, 0.35 + (h - low) * 2); return [x + noise(x * f + 3.1, y * f, h * f) * k, y + noise(x * f, y * f + 7.7, h * f) * k, h + (h > low + 0.02 ? noise(x * f, y * f, h * f + 5.3) * k * 0.7 : 0)]; };
      const skin = (k, [a, b, c, d], [w, t]) => {
        const nu = max(1, Math.ceil(w / step)), nv = max(1, Math.ceil(t / step)), P = (u, v) => bend(a.map((_, j) => (a[j] * (1 - u) + b[j] * u) * (1 - v) + (d[j] * (1 - u) + c[j] * u) * v));
        for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([e, f]) => [e / nu, f / nv]); m.quad(k, q.map((e) => P(...e)), { out: inner, uv: k[0] >= 10 ? q.map(([e, f]) => [(e * w + a[0]) / size + 40, ((1 - f) * t + a[1]) / size + 40]) : undefined }); }
      };
      ring.forEach((_, i) => { const j = (i + 1) % ring.length, w = hypot(ring[j][0] - ring[i][0], ring[j][1] - ring[i][1]); skin(faces[i] ?? look, [down[i], down[j], up[j], up[i]], [w, max(up[i][2], up[j][2]) - low]); });
      if (ring.length === 4) skin(cap, up, [hypot(up[1][0] - up[0][0], up[1][1] - up[0][1]), hypot(up[3][0] - up[0][0], up[3][1] - up[0][1])]);
      else ring.forEach((_, i) => { const c = [...mid, up.reduce((t, p) => t + p[2], 0) / up.length], t = [c, up[i], up[(i + 1) % ring.length]].map(bend); m.tri(cap, t, { out: inner, uv: cap[0] >= 10 ? t.map(([x, y]) => [x / size + 40, y / size + 40]) : undefined }); });
    },
    /** A straight or bent round bar through a list of points. `r` is its radius, or its radius at both ends. */
    tube(look, list, r, { sides = 8, caps = true, size, around = 1, end = look } = {}) {
      const [ra, rb] = [r].flat().length > 1 ? r : [r, r], n = list.length, dirs = list.map((p, i) => unit(sub(list[min(n - 1, i + 1)], list[max(0, i - 1)])));
      let side = unit(cross(dirs[0], abs(dirs[0][2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), far = 0;
      const rings = list.map((p, i) => { side = unit(sub(side, dirs[i].map((v) => v * (side[0] * dirs[i][0] + side[1] * dirs[i][1] + side[2] * dirs[i][2])))); const other = cross(dirs[i], side), w = ra + ((rb - ra) * i) / (n - 1); if (i) far += hypot(...sub(p, list[i - 1])); return { far, at: Array.from({ length: sides }, (_, k) => { const a = (k / sides) * 2 * PI, o = side.map((v, j) => v * cos(a) + other[j] * sin(a)); return { p: p.map((v, j) => v + o[j] * w), o }; }) }; });
      for (let i = 0; i + 1 < n; i++) for (let k = 0; k < sides; k++) {
        const q = [rings[i].at[k], rings[i].at[(k + 1) % sides], rings[i + 1].at[(k + 1) % sides], rings[i + 1].at[k]], mid = list[i].map((v, j) => (v + list[i + 1][j]) / 2);
        m.quad(look, q.map((e) => e.p), { out: mid, normals: undefined, uv: size && [[k, i], [k + 1, i], [k + 1, i + 1], [k, i + 1]].map(([a, b]) => [(a * around) / sides, rings[b].far / size]) });
      }
      if (caps) for (const [ringed, c, inner] of [[rings[0], list[0], list[1]], [rings[n - 1], list[n - 1], list[n - 2]]]) ringed.at.forEach((q, k) => m.tri(end, [c, q.p, ringed.at[(k + 1) % sides].p], { out: inner }));
    },
    /** A box between two spots: `wide` across, from `low` to `high`. */
    bar(look, a, b, wide, low, high, { top = look, ends = 0 } = {}) { const l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], p = [a[0] - t[0] * ends, a[1] - t[1] * ends], q = [b[0] + t[0] * ends, b[1] + t[1] * ends], n = [(-t[1] * wide) / 2, (t[0] * wide) / 2]; m.box(look, [[p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]], low, high, { top }); },
    box(look, ring, low, high, { top = look, base = false } = {}) {
      const L = (i) => (Array.isArray(low) ? low[i] : low), H = (i) => (Array.isArray(high) ? high[i] : high), mid = [...[0, 1].map((j) => ring.reduce((t, p) => t + p[j], 0) / ring.length), ring.reduce((t, _, i) => t + L(i) + H(i), 0) / ring.length / 2];
      ring.forEach((p, i) => { const j = (i + 1) % ring.length, q = ring[j]; m.quad(look, [[...p, L(i)], [...q, L(j)], [...q, H(j)], [...p, H(i)]], { out: mid }); });
      for (const t of ShapeUtils.triangulateShape(ring.map((p) => new Vector2(...p)), [])) { const under = [...mid.slice(0, 2), -1e4]; m.tri(top, t.map((i) => [...ring[i], H(i)]), { out: under }); if (base) m.tri(look, t.map((i) => [...ring[i], L(i)]), { out: [...mid.slice(0, 2), 1e4] }); }
    },
    /** A picture on an upright board. `a` and `b` are its left and right end, seen from the front. */
    board(look, a, b, low, high, [u0, v0, u1, v1] = [0, 0, 1, 1], back) {
      const t = unit([b[0] - a[0], b[1] - a[1]]), out = [t[1], -t[0]].map((v) => -v), e = 0.012, P = (p, h, k) => [p[0] + out[0] * k, p[1] + out[1] * k, h], inner = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (low + high) / 2];
      m.quad(look, [P(a, low, e), P(b, low, e), P(b, high, e), P(a, high, e)], { out: inner, uv: [[u0, v1], [u1, v1], [u1, v0], [u0, v0]].map((q) => q.map((v) => 1e-4 + v * 0.9998)) });
      if (back) m.quad(back, [P(a, low, -e), P(b, low, -e), P(b, high, -e), P(a, high, -e)], { out: inner });
    },
    /** An upright sheet that both sides show, such as wire mesh or a tuft of grass. `high` may differ at both ends. */
    sheet(look, a, b, low, high, uv) { const [l0, l1] = [low].flat().length > 1 ? low : [low, low], [h0, h1] = [high].flat().length > 1 ? high : [high, high]; m.quad(look, [[...a, l0], [...b, l1], [...b, h1], [...a, h0]], { out: [a[0] + (b[1] - a[1]), a[1] - (b[0] - a[0]), l0], uv: uv.map((q) => q.map((v) => max(1e-4, v))) }); },
    /** A soft shape from a distance function, in meters around a spot, with its height above that spot as the second number. */
    soft(look, [x, y, h], f, box, size) { const g = mesh(f, box, size), P = (i) => [x + g.position[i * 3], y + g.position[i * 3 + 2], h + g.position[i * 3 + 1]], N = (i) => [g.normal[i * 3], g.normal[i * 3 + 2], g.normal[i * 3 + 1]]; for (let i = 0; i < g.index.length; i += 3) { const t = [0, 1, 2].map((k) => g.index[i + k]), nn = t.map(N), p = t.map(P); m.tri(look, p, { normals: nn, out: p[0].map((v, j) => v - nn[0][j]) }); } },
  };
  return m;
}

/** Joins the pictures into one sheet. Each gets a border of its own repeated edge, or its neighbors on the sheet would show as dark lines where it repeats. */
async function sheetOfRepeats(list, pad = 16) {
  const wider = await Promise.all(list.map(async (p) => (p.repeats ? { w: p.w + 2 * pad, h: p.h + 2 * pad, data: await sharp(p.data).extend({ top: pad, bottom: pad, left: pad, right: pad, extendWith: "repeat" }).png().toBuffer() } : p))), { sheet, spots } = await sheetOf(wider);
  if (!sheet) return { sheet, spots };
  const { width, height } = await sharp(sheet).metadata();
  return { sheet, spots: wider.map((p, i) => (list[i].repeats ? [(p.x + pad) / width, (p.y + pad) / height, list[i].w / width, list[i].h / height] : spots[i])) };
}

/** Puts a model on the map. `draw(m, light, phone)` draws it; with `light` it leaves out everything that only shows up close. A model with `phone` is drawn once more for phones, with fewer triangles, instead of taking corners away from the full one. `phone` can also be how wide the sheet of pictures is there, instead of 1024 pixels. A model marked `thin` keeps every chain and rope on phones, as long as a phone can take them all. */
export async function putOnMap(id, o, pictures) {
  const [full, plain] = [model(o.spot), model(o.spot)], scene = read(SCENE), place = read(`${FOLDER}place.json`), outlines = outlinesOf(scene);
  o.draw(full, false); o.draw(plain, true);
  outlines.set(o.building, []);
  const { corners, faces } = await lightShape(plain.s), made = { id, name: o.name, building: o.building, by: "LordV1st", at: full.at, source: o.source, license: "ODbL-1.0", near: true, ...Object.fromEntries(["partly", "hollow", "replaces", "gates", "deck"].filter((k) => o[k]).map((k) => [k, o[k]])), ...((o.open ?? true) && { open: true }), notes: o.notes, corners, faces };
  const bad = checkModel(made, `${id}.json`, { center: place.center, reach: scene.reach, outlines, low: lowestOf(scene.hills) });
  if (bad.length) throw new Error(bad.join("\n"));
  // Only the pictures that a drawing shows go into its file. The one for phones can show others than the full one.
  const packed = async ({ s }, { wide, fine, room, small, thin } = {}) => {
    const shown = (_, t) => s.kind[t] >= 10 && s.kind[t] !== ROOM, all = s.picture.filter(shown), used = [...new Set(all)];
    // On a phone, a picture on more triangles than this turns into a plain color, and then a tuft of grass would be a solid board.
    if (small) for (const n of used) { const many = all.filter((q) => q === n).length; if (pictures[n].cutout && many > 2400) throw new Error(`Picture ${n} of ${id} is on ${many} triangles. A cutout can be on 2400.`); }
    const { sheet, spots } = await sheetOfRepeats(await Promise.all(used.map((n) => pictures[n]())));
    return packNear({ ...s, picture: s.picture.map((n, t) => (s.kind[t] === ROOM ? n : max(0, used.indexOf(n)))) }, { sheet: wide && sheet ? await sharp(sheet).resize({ width: wide, withoutEnlargement: true }).png().toBuffer() : sheet, spots: spots.map((r, i) => (pictures[used[i]].shine ? [...r, pictures[used[i]].shine] : r)), fine, room, thin });
  };
  const near = await packed(full, { fine: o.fine, room: o.room, small: !o.phone, thin: o.thin });
  if (o.phone) {
    const phone = model(o.spot);
    o.draw(phone, false, true);
    const { full: small, faces: smallFaces } = await packed(phone, { wide: o.phone === true ? 1024 : o.phone, small: true });
    if (small.length > 580 * 1024 || smallFaces > 45000) throw new Error(`${id} is too large for a phone: ${smallFaces} triangles, ${round(small.length / 1024)} KB.`);
    Object.assign(near, { small, smallFaces });
  }
  // Read again, because another script may have put its own model on the map since.
  putModel(FOLDER, read(SCENE), made, near, place.center, hills);
  console.log(`${o.name}: ${full.s.kind.length} triangles drawn, ${near.faces} kept, ${round(near.full.length / 1024)} KB, on a phone ${near.smallFaces} and ${round(near.small.length / 1024)} KB, from far away ${faces.reduce((n, f) => n + (f.length - 2) / 3, 0)}`);
}

// Pictures. Each is a function, so that only those a model needs are drawn.
export const hash = (i, j, k = 0) => { const v = sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - floor(v); };
/** Soft random patches from 0 to 1 that repeat after `period` steps. */
const soft = (x, y, period, k) => { const i = floor(x), j = floor(y), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = (n) => ((n % period) + period) % period, at = (a, b) => hash(w(i + a), w(j + b), k); return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v; };
export const cloud = (u, v, start, k, turns = 4) => { let sum = 0, all = 0; for (let n = 0, p = start, w = 1; n < turns; n++, p *= 2, w *= 0.55) { sum += soft(u * p, v * p, p, k + n) * w; all += w; } return sum / all; };
export const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * max(0, min(1, t)));
/** A picture from a function that gives red, green, blue and how solid each spot is, for u and v from 0 to 1. */
export const painted = (w, h, f) => async () => { const raw = Buffer.alloc(w * h * 4); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = f((i + 0.5) / w, (j + 0.5) / h, i, j); for (let k = 0; k < 4; k++) raw[(j * w + i) * 4 + k] = max(0, min(255, round(c[k] ?? 255))); } return { w, h, repeats: true, data: await sharp(raw, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer() }; };
export const fromSvg = (w, h, svg) => async () => ({ w, h, data: await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${svg}</svg>`)).png().toBuffer() });
/** How solid the empty parts of a cutout are, out of 255. The viewer leaves out anything this thin, but with nothing at all a browser forgets the color there, and every edge turns black. */
export const EMPTY = 10;
/** A picture with a clear ground, whose edges blend toward `color`. */
export const clear = (w, h, color, inner) => Object.assign(fromSvg(w, h, `<rect width="${w}" height="${h}" fill="${color}" fill-opacity="${EMPTY / 255}"/>${inner}`), { cutout: true });
/** A picture on something with light in it or on it, which after dark is this many times as bright as its own paint. */
export const shines = (picture, shine) => Object.assign(picture, { shine });
/** A word exactly `wide` across and `tall` high from its left lower end at `x`, `y`. Its letters are `own` wide at 100 pixels, because the program that draws the pictures passes over `textLength`. */
export const word = (text, own, x, y, wide, tall, look) => `<text transform="translate(${x} ${y}) scale(${wide / own} ${tall / 73})" font-size="100" ${look}>${text}</text>`;
/** Paving stones in rows, each row moved by half a stone. */
export const paving = (color, joint, across, rows, { gap = 0.05, moss = 0.4, spread = 22 } = {}) => painted(512, 512, (u, v) => {
  const r = floor(v * rows), q = u * across + (r % 2) * 0.5, i = floor(q) % across, fx = q - floor(q), fy = v * rows - r, near = min(min(fx, 1 - fx) * (rows / across), min(fy, 1 - fy)), one = (hash(i, r, 2) - 0.5) * spread, grain = (cloud(u, v, 32, 5, 3) - 0.5) * 46, stone = rgb(color).map((c) => c + one + grain);
  return mix(rgb(joint).map((c) => c + grain), stone, (near - gap * (0.6 + moss * cloud(u, v, 8, 9, 2))) / (gap * 0.9));
});
/** Broken sandstone: soft patches of two colors, faint layers, and `stains` of a third color. */
export const sandstone = (a, b, stain, k, { stains = 0.4, layers = 0.12 } = {}) => painted(512, 512, (u, v) => {
  const patch = cloud(u, v, 2, k, 4), grain = cloud(u, v, 64, k + 11, 3), chips = cloud(u, v, 14, k + 17, 3), layer = cloud(u, v, 2, k + 23, 4), bands = 0.5 + 0.5 * sin((v * 9 + layer * 2.4) * 2 * PI), rusty = cloud(u, v, 3, k + 31, 5);
  return mix(mix(rgb(a), rgb(b), (patch - 0.5) * 3.4 + 0.5), rgb(stain), (rusty - 1 + stains) * 3.2 + bands * layers).map((c) => c + (grain - 0.5) * 34 + (chips - 0.5) * 42);
});
/** Gray, weathered wood. The grain runs down the picture. */
export const wood = (a, b, dark) => painted(256, 512, (u, v) => { const wave = u + cloud(u, v, 4, 3, 2) * 0.05, grain = cloud(wave, v * 0.12, 48, 7, 3), wide = cloud(wave, v * 0.25, 8, 13, 3), split = cloud(wave, v * 0.06, 20, 17, 2); return mix(mix(rgb(a), rgb(b), wide * 1.6 - 0.3), rgb(dark), (split - 0.66) * 7).map((c) => c + (grain - 0.5) * 64); });
/** Welded wire mesh in one square meter: upright wires every 5 cm and double cross wires every 20 cm. White, so that a triangle's own color shows. */
export const wires = () => painted(512, 512, (u, v) => { const wire = (t, n, w) => abs(t * n - floor(t * n) - 0.5) / n < w, on = wire(u, 20, 0.0034) || wire(v + 0.012, 5, 0.0036) || wire(v - 0.012, 5, 0.0036); return [255, 255, 255, on ? 255 : EMPTY]; });
/** A tuft of dry grass in winter: many fine blades that bend outward, and `plumes` feathery heads on thin stems. `wide` is how far it spreads. */
export const tuft = (w, h, blades, plumes, k, [straw, dark, head], wide = 1) => {
  const c = chances(k), list = [], line = (x0, y0, bx, by, x1, y1, color, thick) => list.push(`<path d="M${x0.toFixed(1)} ${y0.toFixed(1)}Q${bx.toFixed(1)} ${by.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="rgb(${color.map(round)})" stroke-width="${thick.toFixed(1)}" stroke-linecap="round"/>`);
  for (let i = 0; i < blades; i++) { const far = (c() - 0.5) * 2 * wide, tall = h * (0.3 + c() * 0.45) * (1 - abs(far) * 0.3), x0 = w * (0.5 + (c() - 0.5) * 0.34), x1 = x0 + far * w * 0.4; line(x0, h, x0 + far * w * 0.08, h - tall * 1.05, x1, h - tall * (1 - abs(far) * 0.35), mix(rgb(dark), rgb(straw), c() * 1.1), 1.4 + c() * 1.4); }
  for (let i = 0; i < plumes; i++) {
    const far = (c() - 0.5) * 2 * wide, tall = h * (0.62 + c() * 0.34) * (1 - abs(far) * 0.16), x0 = w * (0.5 + (c() - 0.5) * 0.26), [x1, y1] = [x0 + far * w * 0.36, h - tall], [bx, by] = [x0 + far * w * 0.1, h - tall * 0.8], color = mix(rgb(head), rgb(straw), c() * 0.7);
    line(x0, h, bx, by, x1, y1, mix(rgb(dark), rgb(straw), 0.6), 1.5);
    // The head: short hairs on both sides of the last part of the stem.
    const [dx, dy] = [x1 - bx, y1 - by], l = hypot(dx, dy) || 1, long = h * (0.13 + c() * 0.05);
    for (let n = 0; n < 34; n++) { const t = n / 34, s = c() < 0.5 ? -1 : 1, [px, py] = [x1 - (dx / l) * long * t, y1 - (dy / l) * long * t], out = (3 + 9 * sin(PI * min(1, 0.12 + t))) * (0.6 + c() * 0.6); line(px, py, px + (-dy / l) * s * out * 0.5, py + (dx / l) * s * out * 0.5, px + (-dy / l) * s * out + (dx / l) * 9, py + (dx / l) * s * out + (dy / l) * 9, color.map((v) => v + (c() - 0.5) * 36), 1.7); }
  }
  return Object.assign(fromSvg(w, h, `<rect width="${w}" height="${h}" fill="${straw}" fill-opacity="${EMPTY / 255}"/>${list.join("")}`), { cutout: true });
};
/** A hedge or climbing plants on a fence in winter, with a ragged upper edge. `full` is how much of it is covered. */
export const leaves = (a, b, dark, full, k) => painted(512, 256, (u, v) => { const n = cloud(u, v * 0.5, 10, k, 5), fine = cloud(u, v * 0.5, 64, k + 9, 2), upper = 0.1 + cloud(u, 0.3, 12, k + 4, 3) * 0.16, solid = v > upper && cloud(u, v * 0.5, 14, k + 21, 5) < full + v * 0.12; return [...mix(mix(rgb(a), rgb(b), n * 2.4 - 0.7), rgb(dark), 1.5 - fine * 2.6).map((c) => c + (fine - 0.5) * 60), solid ? 255 : EMPTY]; });
