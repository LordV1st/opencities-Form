// What the models of the Schwarze distillery in Oelde share: the grids of its houses, their surfaces, and parts such as windows with real rooms behind them, tiled roofs, gutters, railings and doors.
// It builds on `pen` in oelde-rathaus-kit.mjs. Heights are in meters above the sea.
import { frame, pen as plainPen, tone } from "./oelde-rathaus-kit.mjs";
import { NUMBER, sign } from "./oelde-brennerei-pictures.mjs";
import { roomLook } from "./oelde-buecherei-kit.mjs";

const { PI, asin, ceil, cos, floor, hypot, max, min, round, sin, sqrt } = Math;
export { sign, tone };

/**
 * The grids. All but the first two share one spot in the courtyard, and differ in how far they are turned.
 * W: the white brewery, with x into the house from Paulsburg and y north along the street. S: the brick hall. T: the southern wing. N: everything along Herrenstraße, the tower and the long wing. E: the eastern wing.
 */
export const W = frame(-23.78, -279.91, 16.9), S = frame(-20, -280, 23), N = frame(-20, -280, 7.8), E = frame(-20, -280, 13.5), T = frame(-20, -280, 21.8);

// ---- Surfaces ----

const picture = (kind, name, size, flat, under, color = "#ffffff") => ({ kind, color, picture: NUMBER[name], size, flat, under });
const plaster = (color) => picture(12, "plaster", [1.7, 1.7], tone(color, 0.95), 1, color), tiles = (color, flat) => picture(12, "tiles", [2.4, 2.04], flat, 7, color);
export const L = {
  brick: picture(12, "brick", [2.6, 1.85], "#875647", 2), light: picture(12, "brick", [2.6, 1.85], "#9d5b4a", 2, "#f3d6c9"), dark: picture(12, "brick", [2.6, 1.85], "#6f3f3b", 2, "#c9b9bb"),
  white: plaster("#f5f6f6"), cream: plaster("#e9e1cf"), wing: plaster("#e3dfd6"), mauve: plaster("#b9a196"), trim: plaster("#f4f2ee"), base: plaster("#b9b4aa"),
  red: tiles("#b3806a", "#885a47"), orange: tiles("#e08058", "#a85c3e"), brown: tiles("#8a7d76", "#5d534d"), black: tiles("#73747a", "#4c4d51"), mossy: tiles("#a39a8e", "#6a635a"),
  felt: picture(12, "felt", [4, 6], "#4c4d50", 7), copper: picture(12, "copper", [1.4, 1.4], "#98664c", 5), old: picture(12, "copper", [1.4, 1.4], "#64493d", 5, "#b0a29b"), stone: picture(12, "stone", [1.6, 1.6], "#b19b76", 1),
  oak: picture(11, "oak", [1.8, 1.2], "#9a6c3c", 7), herring: picture(11, "herring", [1.3, 1.3], "#b38a5a", 7), rows: picture(10, "rows", [1, 1], "#a8763f", 7), shelves: picture(10, "shelves", [2, 3], "#a87c48", 7), signs: picture(11, "signs", [1, 1], "#8a857c", 4), lit: picture(10, "signs", [1, 1], "#e9e3d4", 4),
  leaves: picture(11, "leaves", [1, 1], "#6b8548", 7), herbs: picture(11, "herbs", [1, 1], "#74866a", 7),
  anthracite: { kind: 4, color: "#3c4046" }, door: { kind: 4, color: "#4d5159" }, board: { kind: 4, color: "#efe9da" }, paint: { kind: 4, color: "#f2f1ed" }, frame: { kind: 4, color: "#eceae5" }, sill: { kind: 5, color: "#8d9194" }, zinc: { kind: 5, color: "#7d8184" }, iron: { kind: 4, color: "#2b2d30" }, steel: { kind: 5, color: "#b9bdbf" }, brass: { kind: 6, color: "#b8924e" }, glass: { kind: 8, color: "#2d3a42" }, lamp: { kind: 9, color: "#ffedc4" }, ceiling: { kind: 7, color: "#efece4" }, olive: { kind: 7, color: "#70745f" }, black2: { kind: 4, color: "#1d1e21" }, clay: { kind: 7, color: "#a5563f" }, gravel: { kind: 7, color: "#8d8a83" }, blue: { kind: 4, color: "#2c3a56" }, concrete: { kind: 1, color: "#b3b0a8" }, soil: { kind: 7, color: "#54483a" }, letters: { kind: 4, color: "#2f3338" }, gate: { kind: 5, color: "#a4a8aa" }, dome: { kind: 8, color: "#d9e0e2" }, shaft: picture(12, "brick", [2.6, 1.85], "#75594f", 2, "#c4b0a6"), bronze: { kind: 5, color: "#7d5642" }, pavers: picture(12, "pavers", [0.96, 0.96], "#7f7e7a", 1), rust: { kind: 7, color: "#7a4a34" }, tank: { kind: 5, color: "#96593c" }, groove: { kind: 4, color: "#9b8478" }, gravelly: { kind: 7, color: "#8b8c8c" }, bin: { kind: 4, color: "#2f3f5e" }, purple: { kind: 4, color: "#5d2a6d" }, tan: plaster("#c3a48f"), cover: { kind: 7, color: "#6d625b" }, slate: { kind: 3, color: "#5b616b" }, bright: { kind: 7, color: "#d5d6d3" },
};

// ---- Shapes ----

/** Points along an arc around [u, z], in degrees counterclockwise from the right. */
export const arc = (u, z, r, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / n) * PI) / 180; return [u + r * cos(a), z + r * sin(a)]; });
export const rect = (u0, u1, z0, z1) => [[u0, z0], [u1, z0], [u1, z1], [u0, z1]];
/** An opening `w` wide around `c` whose head is an arc from the height `zs` up to `zt`, counterclockwise from its lower left corner. */
export function arched(c, w, z0, zs, zt, n = 10) {
  const h = zt - zs, half = w / 2;
  if (h < 0.01) return rect(c - half, c + half, z0, zt);
  const r = (half * half + h * h) / (2 * h), a = (asin(min(1, half / r)) * 180) / PI, wide = h > half - 1e-6 ? 180 - a : a;
  return [[c - half, z0], [c + half, z0], ...arc(c, zt - r, r, 90 - wide, 90 + wide, n)];
}
/** The radius of such a head, the height of its middle, and how far it reaches to each side in degrees. */
export const headOf = (w, zs, zt) => { const h = zt - zs, r = ((w / 2) ** 2 + h * h) / (2 * h); return { r, mid: zt - r, a: (asin((w / 2) / r) * 180) / PI }; };
const boxOf = (ring) => [min(...ring.map((p) => p[0])), max(...ring.map((p) => p[0])), min(...ring.map((p) => p[1])), max(...ring.map((p) => p[1]))];
/** What a rectangle up to an arc's crown leaves over beside the arc. */
const beside = (ring, top) => { const head = ring.slice(2); return [[head[0][0], top], [head.at(-1)[0], top], ...[...head].reverse()]; };

/** The tools of `pen` in oelde-rathaus-kit.mjs and those below, for one model. */
export function pen(m, light, phone) {
  const P = plainPen(m, { light, phone }), { s } = m, { plain } = P;
  /** How far a sign or a pane has to stand in front of what is behind it, or it flickers. */
  P.over = phone ? 0.014 : 0.007;
  /** A sign from the sheet of signs. */
  P.sign = (f, name, u0, u1, z0, z1, d, look = L.signs) => f.pane(look, u0, u1, z0, z1, d, { part: sign(name) });

  /** An outline on a wall with a real room behind it. `kind` is the room, as in near-shaders.ts: 2 an office, 3 an attic, 4 stairs. `share` above 100 is how far a blind is down, and `drop` how far the ceiling is above the outline. */
  P.room = (f, ring, d, { kind = 2, share = 0, seed = 1, drop = 0.35 } = {}) => {
    // A room is 3.35 m high, so a taller window looks into one room above the other.
    const [l, r, foot, head] = boxOf(ring), floors = ring.length === 4 ? ceil((head - foot + drop) / 3.35) : 1;
    if (floors > 1) { const tall = (head - foot) / floors; for (let i = 0; i < floors; i++) P.room(f, rect(l, r, foot + i * tall, foot + (i + 1) * tall), d, { kind, share: i ? 0 : share, seed, drop: 0.05 }); return; }
    const [, color, number, flat, under] = roomLook(kind, 2.7, share, seed), look = { kind: 15, color, picture: number, flat, under }, [u0, u1, , top] = boxOf(ring), own = ([u, z]) => [2.7 + u - (u0 + u1) / 2, top + drop - z];
    for (let i = 1; i + 1 < ring.length; i++) { const three = [ring[0], ring[i], ring[i + 1]], had = s.uv.length; P.tri(look, three.map(([u, z]) => f.at(u, d, z))); if (s.uv.length > had) s.uv.splice(had, 6, ...three.flatMap(own)); }
  };

  /**
   * A window in an opening. `zs` is where its arch starts, if it has one. `cols` is how many panes it has side by side, and `rows` are the heights of its crossbars.
   * `deep` is how far it sits behind the wall, `frame` and `reveal` are looks, `sill` the look of the ledge below, and `room` is what `P.room` takes.
   */
  P.window = (f, { u0, u1, z0, z1, zs = z1, cols = 2, rows = [], deep = 0.16, frame = L.frame, reveal, sill, room, wide = 0.07, bar = 0.05, d = 0 }) => {
    const c = (u0 + u1) / 2, w = u1 - u0, e = d - deep, ring = arched(c, w, z0, zs, z1, plain ? 4 : 10);
    if (light) return f.sheet(L.glass, ring, d + 0.02);
    P.room(f, ring, e - 0.02, room);
    f.solid(reveal ?? L.paint, ring, e - 0.02, d, { front: false });
    const top = (u) => { if (z1 - zs < 0.01) return z1; const { r, mid } = headOf(w, zs, z1); return mid + sqrt(max(0, r * r - (u - c) ** 2)); };
    const ups = Array.from({ length: cols - 1 }, (_, i) => u0 + (w * (i + 1)) / cols);
    if (phone) { for (const u of ups) f.pane(frame, u - bar * 0.7, u + bar * 0.7, z0, top(u), e); for (const z of rows) f.pane(frame, u0, u1, z - bar * 0.7, z + bar * 0.7, e + 0.002); }
    else {
      f.solid(frame, ring, e - 0.02, e + 0.05, { holes: [arched(c, w - 2 * wide, z0 + wide, max(z0 + wide, zs - (z1 - zs > 0.01 ? 0.01 : wide)), z1 - wide)] });
      for (const u of ups) f.box(frame, u - bar / 2, u + bar / 2, z0 + wide, top(u) - wide * 0.6, e - 0.02, e + 0.055, { skip: "tb" });
      for (const z of rows) f.box(frame, u0 + wide, u1 - wide, z - bar / 2, z + bar / 2, e - 0.02, e + 0.06, { skip: "lr" });
    }
    if (sill) f.box(sill, u0 - 0.04, u1 + 0.04, z0 - (phone ? 0.05 : 0.045), z0, d - deep, d + 0.06, { skip: "b" });
  };
  /** A wall with its windows. Far away the wall is whole, and the windows are panes on it. */
  P.facade = (f, look, u0, u1, z0, z1, windows, { step = 1.6, d = 0, more = [] } = {}) => {
    const rings = windows.filter((q) => q.zs !== undefined && q.z1 - q.zs > 0.01);
    f.field(look, u0, u1, z0, z1, { d, step, holes: light ? [] : [...windows.map((q) => [q.u0, q.u1, q.z0, q.z1]), ...more] });
    if (!light) for (const q of rings) f.sheet(look, beside(arched((q.u0 + q.u1) / 2, q.u1 - q.u0, q.z0, q.zs, q.z1, plain ? 4 : 10), q.z1), d);
    for (const q of windows) P.window(f, { reveal: look, d, ...q });
  };

  /**
   * A sloping roof over an outline that runs counterclockwise. `up` gives its height, and `along` points down the slope.
   * `thick` is how thick its edge is, `edge` the look of that edge, and `under` the look of its underside, where it can be seen.
   */
  P.slope = (F, look, ring, up, along, { thick = 0.16, edge = L.clay, under = L.paint, step, open = [] } = {}) => {
    const l = hypot(...along), t = along.map((v) => v / l), o = ring[0], fall = (up(o[0] + t[0], o[1] + t[1]) - up(...o)), tilt = 1 / hypot(1, fall), own = look.size ? { ...look, size: [look.size[0], look.size[1] * tilt] } : look;
    P.plate(F, own, ring, up, { along: t, step });
    if (light) return;
    if (under) P.plate(F, under, ring, (x, y) => up(x, y) - thick, { down: true });
    ring.forEach((p, i) => { if (open.includes(i)) return; const q = ring[(i + 1) % ring.length]; P.quad(edge, [F([...p, up(...p) - thick]), F([...q, up(...q) - thick]), F([...q, up(...q)]), F([...p, up(...p)])]); });
  };
  /** Rounded tiles along a ridge or a hip, from `a` to `b`. */
  P.ridge = (F, a, b, { look = L.clay, r = 0.12 } = {}) => {
    if (light) return;
    const long = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = phone ? 1 : max(1, round(long / 0.4)), at = (k) => a.map((v, i) => v + ((b[i] - v) * k) / n);
    if (phone) return P.rod(F, look, [a, b], r, { sides: 5 });
    P.rod(F, look, Array.from({ length: n }, (_, k) => [at(k), at(k + 0.97)]).flat(), Array.from({ length: n }, () => [r, r * 0.87]).flat(), { sides: 7 });
  };
  /** A gutter along a line, and pipes that lead down from it. */
  P.gutter = (F, a, b, { r = 0.075, look = L.zinc } = {}) => { if (!light) P.rod(F, look, [a, b], r, { sides: phone ? 4 : 8 }); };
  P.pipe = (F, list, { r = 0.05, look = L.zinc } = {}) => { if (light) return; P.rod(F, look, list, r, { sides: phone ? 4 : 8 }); };
  /** Like `turned`, with the picture of a look laid around the shape. */
  P.drum = (F, look, [x, y], list, { sides = phone ? 10 : 24 } = {}) => {
    const wide = (2 * PI * max(...list.map((p) => p[0]))) / look.size[0], O = F([0, 0, 0]); let up = 20;
    list.slice(1).forEach((b, i) => {
      const a = list[i], l = hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], next = up + l / look.size[1], at = (k, [r, z]) => { const g = (k / sides) * 2 * PI; return F([x + r * cos(g), y + r * sin(g), z]); }, way = (k) => { const g = (k / sides) * 2 * PI; return F([n[0] * cos(g), n[0] * sin(g), n[1]]).map((v, j) => v - O[j]); };
      for (let k = 0; k < sides; k++) { const [u, v] = [k, k + 1].map((q) => (q * wide) / sides + 1); P.quad(look, [at(k, a), at(k + 1, a), at(k + 1, b), at(k, b)], { normals: [way(k), way(k + 1), way(k + 1), way(k)], uv: [[u, 60 - up], [v, 60 - up], [v, 60 - next], [u, 60 - next]] }); }
      up = next;
    });
  };
  /** A railing of upright bars along a line of [x, y, z]. */
  P.railing = (F, list, { tall = 0.95, gap = 0.12, look = L.iron, r = 0.009, rail = 0.021 } = {}) => {
    if (light) return;
    P.rod(F, look, list.map(([x, y, z]) => [x, y, z + tall]), rail, { sides: phone ? 4 : 8 }); P.rod(F, look, list.map(([x, y, z]) => [x, y, z + 0.1]), r * 1.5, { sides: 4 });
    list.slice(1).forEach((b, i) => { const a = list[i], n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / (phone ? gap * 5 : gap))); for (let k = 0; k <= n; k++) { const p = a.map((v, j) => v + ((b[j] - v) * k) / n), post = k === 0 || k === n; P.rod(F, look, [[p[0], p[1], p[2] - (post ? 0.1 : -0.1)], [p[0], p[1], p[2] + tall]], post ? rail * 0.9 : r, { sides: post && !phone ? 6 : 4, ends: false }); } });
  };
  /** Walls around an outline that runs counterclockwise. `sides` holds the windows of each side by its number, with `u` from its left end as seen from outside, and `skip` the sides that touch another house. */
  P.walls = (F, look, ring, z0, z1, { sides = {}, skip = [], plinth, step } = {}) => ring.forEach((a, i) => {
    if (skip.includes(i)) return;
    const f = P.wall(F, a, ring[(i + 1) % ring.length]);
    P.facade(f, look, 0, f.long, z0, z1, sides[i] ?? [], { step });
    if (plinth && !light) f.box(plinth[0], -plinth[2], f.long + plinth[2], z0, plinth[1], 0, plinth[2], { skip: "b" });
  });
  /** A flat roof with an edge of sheet metal that stands out by `out`. */
  P.flat = (F, look, ring, z, { out = 0.12, tall = 0.22, edge = L.zinc } = {}) => {
    P.plate(F, look, ring, z, { along: [0, 1] });
    if (!light) ring.forEach((a, i) => { const f = P.wall(F, a, ring[(i + 1) % ring.length]); f.box(edge, -out, f.long + out, z - tall, z + 0.05, phone ? out : -0.1, out, { skip: phone ? "lrtb" : "" }); });
  };
  /** A window in a roof, from [x0, y0] to [x1, y1], on the height that `up` gives. */
  P.pane = (F, x0, y0, x1, y1, up, { look = L.zinc, tall = 0.09, glass = L.glass } = {}) => {
    if (light) return;
    const at = (x, y, k) => F([x, y, up(x, y) + k]), ring = rect(x0, x1, y0, y1), inner = rect(x0 + 0.07, x1 - 0.07, y0 + 0.07, y1 - 0.07);
    P.quad(look, ring.map(([x, y]) => at(x, y, tall))); P.quad(glass, inner.map(([x, y]) => at(x, y, tall + P.over)));
    ring.forEach((p, i) => { const q = ring[(i + 1) % 4]; P.quad(look, [at(...p, -0.05), at(...q, -0.05), at(...q, tall), at(...p, tall)]); });
  };
  /** A door in an opening: a frame, one or two leaves that are glass from the height `glass` on, and handles. */
  P.door = (f, u0, u1, z0, z1, { look = L.door, frame = look, leaves = 1, glass, over = 0, deep = 0.12, reveal, room = { kind: 4, seed: 3 } } = {}) => {
    if (light) return f.pane(glass === undefined ? look : L.glass, u0, u1, z0, z1, 0.02);
    const e = -deep, ring = rect(u0, u1, z0, z1), leaf = z1 - over, w = (u1 - u0 - 0.1) / leaves;
    f.solid(reveal ?? L.paint, ring, e - 0.02, 0, { front: false });
    if (glass !== undefined || over) P.room(f, ring, e - 0.02, room);
    if (!phone) f.solid(frame, ring, e - 0.02, e + 0.05, { holes: [rect(u0 + 0.05, u1 - 0.05, z0 + 0.001, z1 - 0.05)] });
    if (over) f.box(frame, u0, u1, leaf - 0.03, leaf + 0.03, e, e + 0.05, { skip: "lr" });
    for (let i = 0; i < leaves; i++) {
      const p = u0 + 0.05 + i * w + 0.004, q = p + w - 0.008, h = i % 2 ? p + 0.07 : q - 0.07;
      if (glass === undefined) f.pane(look, p, q, z0 + 0.01, leaf - 0.03, e + 0.02);
      else if (phone) { f.pane(look, p, q, z0, glass, e + 0.02); f.ring(look, p, q, glass, leaf - 0.03, 0.09, e, e + 0.02); }
      else f.solid(look, rect(p, q, z0 + 0.01, leaf - 0.03), e - 0.01, e + 0.035, { holes: [rect(p + 0.1, q - 0.1, glass, leaf - 0.13)] });
      if (!phone) { f.box(L.steel, h - 0.012, h + 0.012, z0 + 0.98, z0 + 1.16, e + 0.02, e + 0.045); f.box(L.steel, i % 2 ? h : h - 0.12, i % 2 ? h + 0.12 : h, z0 + 1.05, z0 + 1.075, e + 0.06, e + 0.08); }
    }
  };
  /** A gate of slats that rolls up. */
  P.shutter = (f, u0, u1, z0, z1, { look = L.gate, deep = 0.18, reveal } = {}) => {
    if (light) return f.pane(look, u0, u1, z0, z1, 0.02);
    f.solid(reveal ?? L.paint, rect(u0, u1, z0, z1), -deep, 0, { front: false });
    if (phone) return f.pane(look, u0, u1, z0, z1, -deep);
    for (let z = z0; z < z1 - 0.01; z += 0.25) { f.box(look, u0, u1, z, min(z1, z + 0.225), -deep, -deep + 0.03, { skip: "lr" }); f.pane({ ...look, color: "#6f7377" }, u0, u1, z + 0.225, min(z1, z + 0.25), -deep); }
  };
  return P;
}
/** The profiles of moldings, as [up, out] from their lower edge. */
export const LEDGE = [[0, 0], [0, 0.05], [0.04, 0.07], [0.05, 0.11], [0.12, 0.12], [0.14, 0]], CORNICE = [[0, 0], [0, 0.05], [0.07, 0.08], [0.1, 0.16], [0.18, 0.2], [0.22, 0.28], [0.3, 0.32], [0.34, 0.32], [0.36, 0]];
/** A room for each window: mostly offices, some with their blinds down. `chance` gives the next number from 0 to 1. */
export const office = (chance, o) => ({ kind: 2, seed: 1 + floor(chance() * 250), share: chance() < 0.3 ? 104 + round(chance() * 38) : 0, ...o });
