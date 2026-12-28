// What the Marienhospital in Oelde is drawn with: its grid, the surfaces and their pictures, walls of exposed concrete, windows with roller shutters, and the edges of its roofs.
// The grid starts at the southwest corner of the south wing. x runs east along Spellerstraße, y north into the house, and heights are meters above the sea.
// It was laid out in the state's aerial photo. The heights and windows come from photos whose cameras were worked out from the corners of the house. They were only looked at and measured: every picture is drawn by the code below.
import { chances, frame, grid, relief, rgb, smooth, tone } from "./oelde-rathaus-kit.mjs";
import { cloud, EMPTY, fromSvg, painted } from "./oelde-park-kit.mjs";
import { rightOf, roomLook } from "./oelde-buecherei-kit.mjs";

const { PI, hypot, max, min, round, sin } = Math;
export const H = frame(18.65, -666.77, 3.85);

// ---- Surfaces ----

/** Exposed concrete: small stones in light cement, and the marks of the formwork every half meter. `stain` lets the rain of fifty years run down from its upper edge. */
const concrete = ({ stain = 0, k = 7 } = {}) => {
  const fine = grid(256, (u, v) => cloud(u, v, 90, k, 2)), wide = grid(128, (u, v) => cloud(u, v, 5, k + 5, 4)), run = grid(256, (u, v) => cloud(u, v * 0.05, 46, k + 11, 3)), broad = grid(128, (u, v) => cloud(u, v * 0.1, 9, k + 17, 3));
  return relief(512, 512, (u, v) => {
    const grain = fine((u * 2) % 1, (v * 2) % 1) - 0.5, half = (u * 4) % 1, joint = min(half, 1 - half) < 0.012 ? 1 : 0, pebble = smooth(0.62, 0.74, fine((v * 2 + 0.3) % 1, (u * 2 + 0.6) % 1)), worn = stain * (0.62 * (1 - smooth(0.05, 0.62, v)) + max(0, min(1, (run(u, v) - 0.4) * 1.9 + (broad(u, v) - 0.45) * 1.5)) * 0.55 * (1 - smooth(0.2 + broad(u, 0.5) * 0.7, 1.02, v)));
    return [...rgb("#dddbd5").map((c, i) => (c + grain * 38 + (wide(u, v) - 0.5) * 16 - pebble * 32 - joint * 24) * (1 - worn * [0.42, 0.425, 0.43][i])), 0.62 + grain * 0.5 + pebble * 0.2 - joint * 0.45];
  });
};
/** White painted concrete with the fine marks of narrow boards. */
const painting = () => { const fine = grid(256, (u, v) => cloud(u, v, 70, 21, 2)), wide = grid(128, (u, v) => cloud(u, v * 0.4, 6, 27, 4)); return relief(256, 256, (u, v) => { const f = (u * 16) % 1, line = min(f, 1 - f) < 0.07 ? 1 : 0, grain = fine(u, v) - 0.5; return [...rgb("#e9e8e2").map((c) => c + grain * 14 + (wide(u, v) - 0.5) * 24 - line * 15), 0.7 + grain * 0.2 - line * 0.3]; }); };
/** A white roller shutter: narrow slats that touch each other. */
const shutter = () => relief(64, 256, (u, v) => { const f = (v * 12) % 1, line = f < 0.12 ? 1 : 0; return [...rgb("#efefec").map((c) => c * (line ? 0.72 : 0.94 + 0.06 * sin(f * PI))), line ? 0.2 : 0.4 + 0.5 * sin(((f - 0.12) / 0.88) * PI)]; });
/** Gravel on a flat roof, with moss where water stands. */
const gravel = () => { const k = 3, [light, dark, moss] = ["#aaa59c", "#7d7970", "#6f7350"].map(rgb), wide = grid(128, (u, v) => cloud(u, v, 3, k, 4)); return painted(256, 256, (u, v, i, j) => { const n = sin(i * 12.9 + j * 78.2 + k) * 43758.5, r = n - Math.floor(n), m = sin(((i >> 1) * 41.3 + (j >> 1) * 17.7 + k) * 3.1) * 9137.1, t = r * 0.5 + (m - Math.floor(m)) * 0.5, g = smooth(0.5, 0.95, wide(u, v)) * 0.4; return [...dark.map((c, e) => { const s = c + (light[e] - c) * t; return s + (moss[e] * (0.7 + t * 0.5) - s) * g; }), 110 + 140 * t]; }); };
/** Sheet steel with round holes, as in the screen beside the stairs. */
const holes = () => Object.assign(painted(128, 128, (u, v) => { const [x, y] = [(u * 8) % 1, (v * 8) % 1], open = hypot(x - 0.5, y - 0.5) < 0.31; return [...rgb("#83302c"), open ? EMPTY : 255]; }), { cutout: true });
/** The small notice on the parapet of the open stairs. */
const notice = () => fromSvg(224, 128, `<rect width="224" height="128" fill="#f5f5f2"/><path d="M14 20h120M14 40h170" stroke="#c4545c" stroke-width="7"/>${[62, 78, 94].map((y) => `<path d="M14 ${y}h${150 - (y % 31)}" stroke="#a2a6a8" stroke-width="5"/>`).join("")}<path d="M170 88h36v26h-36z" fill="#2a2d30"/>`);
/** The dark letters on the northern front of the tower, each standing free. */
const word = () => Object.assign(fromSvg(1024, 96, `<rect width="1024" height="96" fill="#26282a" fill-opacity="${EMPTY / 255}"/><text x="6" y="71" font-family="DejaVu Sans, sans-serif" font-size="88" font-weight="700" fill="#26282a" textLength="1010">marienhospital</text>`), { cutout: true });

export const PICTURES = [
  concrete(),
  concrete({ stain: 1, k: 31 }),
  painting(),
  shutter(),
  gravel(),
  holes(),
  notice(),
  word(),
];
/** A plain color for long strips. A plain surface is cut every 5 meters when it is packed, and one with a picture is not. That saves half of the building's triangles. */
const long = (color, under = 7) => ({ kind: 12, color, picture: 2, size: [6, 6], flat: color, under });
/** Every surface, with the number of its picture. */
export const L = {
  wall: { kind: 12, color: "#eae8e3", picture: 0, size: [2, 2], flat: "#c9c6bf", under: 1 }, stained: { kind: 12, color: "#eeece7", picture: 1, size: [4, 1.9], flat: "#b3b0a9", under: 1 },
  white: { kind: 12, color: "#ffffff", picture: 2, size: [1.6, 1.6], flat: "#e4e3dd", under: 1 }, shutter: { kind: 12, color: "#ffffff", picture: 3, size: [1.2, 0.5], flat: "#e9e9e7", under: 4 },
  gravel: { kind: 12, color: "#ffffff", picture: 4, size: [2.4, 2.4], flat: "#97938a", under: 7 }, sedum: { kind: 12, color: "#cfa496", picture: 4, size: [2.4, 2.4], flat: "#77604f", under: 7 },
  holes: { kind: 11, color: "#ffffff", picture: 5, size: [0.4, 0.4], flat: "#7c302b", under: 4 }, notice: { kind: 11, color: "#ffffff", picture: 6, flat: "#e6e8e4", under: 4 }, word: { kind: 11, color: "#ffffff", picture: 7, flat: "#6f7071", under: 4 },
  cap: { kind: 7, color: "#e6e4dd" }, sill: long("#4a443f", 5), soffit: long("#c9c7c1"), shade: long("#2b2927"), joint: { kind: 7, color: "#8f8b84" }, brown: { kind: 4, color: "#50443e" }, frame: { kind: 4, color: "#2c2826" }, glass: { kind: 8, color: "#39454c" },
  rust: { kind: 4, color: "#6e4a43" }, rail: { kind: 4, color: "#a95c4c" }, red: { kind: 4, color: "#762f2b" }, steel: { kind: 5, color: "#b7babb" }, dark: { kind: 4, color: "#34373a" }, night: { kind: 7, color: "#171615" }, lamp: { kind: 9, color: "#f3f2e6" }, orange: { kind: 4, color: "#b4622f" }, tar: { kind: 7, color: "#6d6a66" }, sheet: { kind: 5, color: "#a4a8a6" }, plastic: { kind: 4, color: "#e6e7e5" }, plum: { kind: 4, color: "#6d555b" },
};

// ---- Walls, windows and edges ----

/** A window with a real room behind it. `middle` is how far the window is from the room's left wall. */
const room = (middle, seed) => { const [kind, color, picture, flat, under] = roomLook(2, middle, 0, seed); return { kind, color, picture, flat, under }; };

/**
 * One window in its dark frame, with a narrow sash beside a wide pane. `shut` says how far its white roller shutter is down, from 0 to 1, and `low` is the height of a second, lower pane.
 */
export function pane(P, f, u0, u1, z0, z1, { d = -0.16, shut = 0, seed = 1, sash = 0.68, low = 0 } = {}) {
  if (P.light) { f.pane(shut > 0.6 ? { kind: 4, color: "#dededb" } : L.glass, u0, u1, z0, z1, d + 0.05); return; }
  const w = 0.06, i = P.phone ? 0 : w, [a, b, c, e] = [u0 + i, u1 - i, z0 + i, z1 - i], left = 0.4 + ((seed * 7) % 5) * 0.12, over = 0.66;
  P.quad(room(left + (b - a) / 2, seed * 37), [[a, c], [b, c], [b, e], [a, e]].map(([u, z]) => f.at(u, d - 0.07, z)), { uv: [[left, over + e - c], [left + b - a, over + e - c], [left + b - a, over], [left, over]] });
  if (!P.phone) {
    f.ring(L.frame, u0, u1, z0, z1, w, d - 0.08, d);
    if (sash && u1 - u0 > 1.5) f.box(L.frame, u0 + (u1 - u0) * sash - 0.045, u0 + (u1 - u0) * sash + 0.045, z0 + w, z1 - w, d - 0.08, d - 0.01, { skip: "tb" });
    if (low) f.box(L.frame, u0 + w, u1 - w, z0 + low - 0.04, z0 + low + 0.04, d - 0.08, d, { skip: "lr" });
  }
  if (shut > 0) { const foot = z1 - (z1 - z0 - low) * shut; f.pane(L.shutter, u0 + 0.03, u1 - 0.03, foot, z1, d + 0.035); if (!P.phone) f.box(L.plastic, u0 + 0.03, u1 - 0.03, foot - 0.035, foot, d + 0.012, d + 0.045, { skip: "lrt" }); }
}
/** How far the shutters are down, as in the photos: halfway on the wards, some of each kind on the south wing, and hardly any toward the garden. */
export const SHUT = {
  wards: (c) => { const r = c(), k = c(); return r < 0.2 ? 0 : r < 0.92 ? 0.42 + k * 0.26 : 1; },
  mixed: (c) => { const r = c(), k = c(); return r < 0.34 ? 0 : r < 0.84 ? 0.3 + k * 0.35 : 1; },
  open: (c) => { const r = c(), k = c(); return r < 0.8 ? 0 : 0.2 + k * 0.3; },
  none: () => 0,
};
/** A row of windows with brown sheets between them, set back into the wall. From far away they lie in front of it, so the wall needs no openings. `list` holds [u0, u1, { low }] for each window. */
export function band(P, f, u0, u1, z0, z1, list, { seed = 1, shut = SHUT.mixed } = {}) {
  const d = P.light ? 0.1 : -0.16, c = chances(seed * 911 + 13), edges = [u0, ...list.flatMap(([a, b]) => [a, b]), u1];
  if (P.light) f.pane(L.brown, u0, u1, z0, z1, d);
  else {
    for (let i = 0; i < edges.length; i += 2) if (edges[i + 1] - edges[i] > 0.02) f.box(L.brown, edges[i], edges[i + 1], z0, z1, d - 0.08, d + 0.02, { skip: P.phone ? "lrtb" : "tb" });
    f.reveal(L.soffit, u0, u1, z0, z1, 0, -d + 0.08, { skip: "b" });
    f.box(L.sill, u0, u1, z0 - 0.03, z0 + 0.012, d - 0.08, 0.035, { skip: "lr" });
  }
  list.forEach(([a, b, o = {}], i) => { if (o.low) { f.reveal(L.soffit, a, b, z0 - o.low, z0, 0, -d + 0.08, { skip: "t" }); f.box(L.sill, a, b, z0 - o.low - 0.03, z0 - o.low + 0.012, d - 0.08, 0.035, { skip: "lr" }); } pane(P, f, a, b, z0 - (o.low ?? 0), z1, { d, seed: seed * 17 + i, shut: shut(c), ...o }); });
}
/** Windows `wide` across that repeat every `pitch` meters from `u`. */
export const every = (u, pitch, wide, n) => Array.from({ length: n }, (_, i) => [u + i * pitch, u + i * pitch + wide]);

/** Into how many pieces a wall `long` meters long is cut for phones. */
const bays = (P, long) => (P.phone ? max(1, round(long / 3.8)) : 1);

/**
 * A wall of exposed concrete with openings [u0, u1, z0, z1]. The upper `stain` meters are streaked by rain, and `joints` are the heights where one pour ends and the next begins.
 * `edge` is the height of its upper edge, or gives it along the wall when that slopes. Then `bends` lists where the slope changes.
 */
export function concreteWall(P, f, u0, u1, z0, edge, { holes = [], stain = 0, joints = [], bends } = {}) {
  const wet = P.light ? 0 : stain, end = bends ? edge : () => edge, low = bends ? z0 : edge - wet;
  // Soft shade is kept only at corners, and `field` leaves a wall whole for phones. A corner inside another wing is dark, and would then darken a wall from end to end.
  if (!bends) { const [across, up] = [bays(P, u1 - u0), bays(P, low - z0)], [du, dz] = [(u1 - u0) / across, (low - z0) / up]; for (let i = 0; i < across; i++) for (let j = 0; j < up; j++) f.field(L.wall, u0 + i * du, u0 + (i + 1) * du, z0 + j * dz, z0 + (j + 1) * dz, { holes, step: 1.9 }); }
  if (bends || wet) {
    const look = { ...L.stained, size: [4, wet] }, own = holes.filter((h) => h[3] > low), us = [...new Set([u0, u1, ...(bends ?? []), ...own.flatMap((h) => h.slice(0, 2))])].filter((u) => u >= u0 && u <= u1).sort((a, b) => a - b);
    for (let i = 0; i + 1 < us.length; i++) {
      const [a, b] = [us[i], us[i + 1]], open = own.filter((h) => h[0] < b - 0.01 && h[1] > a + 0.01).sort((p, q) => p[2] - q[2]), tops = [end(a), end(b)], n = P.plain ? bays(P, b - a) : max(1, round((b - a) / 1.9));
      // One piece between a lower and an upper line, each given by its heights at both ends.
      const piece = (rain, [c0, c1], [e0, e1]) => { for (let k = 0; k < n; k++) { const at = (t, p, q) => [a + (b - a) * t, p + (q - p) * t], [s, t] = [k / n, (k + 1) / n], four = [at(s, c0, c1), at(t, c0, c1), at(t, e0, e1), at(s, e0, e1)]; P.quad(rain ? look : L.wall, four.map(([u, z]) => f.at(u, 0, z)), { uv: four.map(([u, z]) => (rain ? [u / 4, min(0.998, max(0.002, (end(u) - z) / wet))] : [u / 2 + 40, 40 - z / 2])) }); } };
      let from = low;
      for (const [, , foot, head] of [...open, []]) {
        const upper = foot === undefined ? tops : [foot, foot], dry = upper.map((z, e) => min(z, max(from, tops[e] - wet)));
        if (max(...dry) > from + 0.01) piece(false, [from, from], dry);
        if (upper.some((z, e) => z - dry[e] > 0.01)) piece(true, dry, upper);
        from = head;
      }
    }
  }
  if (P.plain) return;
  // Each joint is a thin line of shade, left out where a window is.
  for (const z of joints) { const cuts = holes.filter((h) => h[2] - 0.02 < z && h[3] + 0.02 > z).sort((a, b) => a[0] - b[0]); let a = u0; for (const h of [...cuts, [u1]]) { if (h[0] - a > 0.1) f.pane(L.joint, a, min(h[0], u1), z - 0.007, z + 0.007, 0.008); a = max(a, h[1] ?? u1); } }
}

/**
 * A strip along a path of [x, y] or [x, y, lift] that shows its right side to the outside. `profile` holds [how far out, height] from the foot up and over.
 * `ends` closes both ends, and `every` cuts it into sheets of slightly different light.
 */
export function ledge(P, F, look, path, profile, { closed = false, ends = false, every: sheet = 0, seed = 3 } = {}) {
  const n = path.length, out = rightOf(path, closed), c = chances(seed * 77 + 5);
  const at = (i, [o, z]) => [path[i][0] + out[i][0] * o, path[i][1] + out[i][1] * o, z + (path[i][2] ?? 0)], between = (a, b, t) => a.map((v, j) => v + (b[j] - v) * t), [w, h] = look.size ?? [1, 1];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const k = (i + 1) % n, far = hypot(path[k][0] - path[i][0], path[k][1] - path[i][1]), parts = sheet && !P.plain ? max(1, round(far / sheet)) : 1, shades = Array.from({ length: parts }, () => 0.94 + c() * 0.06);
    let up = 0;
    profile.slice(1).forEach((q, j) => {
      const p = profile[j], l = hypot(q[0] - p[0], q[1] - p[1]), four = [at(i, p), at(k, p), at(k, q), at(i, q)];
      for (let s = 0; s < parts; s++) { const [t0, t1] = [s / parts, (s + 1) / parts]; P.quad(look, [between(four[0], four[1], t0), between(four[0], four[1], t1), between(four[3], four[2], t1), between(four[3], four[2], t0)].map((v) => F(v)), { tint: look.picture === undefined ? tone(look.color, shades[s]) : undefined, uv: [[far * t0, up], [far * t1, up], [far * t1, up + l], [far * t0, up + l]].map(([a, b]) => [a / w + 40, 40 - b / h]) }); }
      up += l;
    });
  }
  if (ends && !closed) for (const i of [0, n - 1]) { const ring = profile.map((p) => at(i, p)), mid = ring[0].map((_, j) => ring.reduce((s, p) => s + p[j], 0) / ring.length); ring.forEach((p, j) => { const q = ring[(j + 1) % ring.length]; P.tri(look, (i ? [mid, p, q] : [mid, q, p]).map((v) => F(v)), { uv: [[0.1, 0.1], [0.4, 0.1], [0.4, 0.4]] }); }); }
}
/** The edge of a roof: a dark gap, and white sheet metal that leans inward from `z` up to `z` + `rise`. */
export function cap(P, F, path, z, { rise = 1, inset = 1, roof, closed = false, seed = 1 } = {}) {
  if (P.light) return ledge(P, F, L.cap, path, [[0, z], [-inset, z + rise], [-inset - 0.1, roof]], { closed });
  ledge(P, F, L.shade, path, [[0, z - 0.09], [0.02, z - 0.09], [0.02, z]], { closed });
  ledge(P, F, P.phone ? long(L.cap.color) : L.cap, path, [[0, z], [0.06, z], [0.06, z + 0.1], [-inset, z + rise], [-inset - 0.14, z + rise], [-inset - 0.14, roof]], { closed, every: 3.1, seed });
}
/** The edge of a roof in concrete that leans inward, dark from the rain. */
export const rim = (P, F, path, z, { rise = 0.5, inset = 0.55, roof, closed = false } = {}) => ledge(P, F, { ...L.stained, size: [4, 4], color: "#e6e3dc", flat: "#b1ada5" }, path, [[0, z], [-inset, z + rise], [-inset - 0.35, z + rise], [-inset - 0.35, roof]], { closed });
/** A slab of a white parapet on the wall `f`, with its upper corners cut off, and with cut edges toward the viewer. */
export function slab(P, f, u0, u1, z0, z1, { thick, cut }) {
  const look = L.white, ring = [[u0, z0], [u1, z0], [u1, z1 - cut], [u1 - cut, z1], [u0 + cut, z1], [u0, z1 - cut]];
  if (P.plain) return f.solid(look, ring, -thick, 0);
  const c = 0.03, inner = [[u0 + c, z0 + c], [u1 - c, z0 + c], [u1 - c, z1 - cut - c * 0.4], [u1 - cut - c * 0.4, z1 - c], [u0 + cut + c * 0.4, z1 - c], [u0 + c, z1 - cut - c * 0.4]], [w, h] = look.size;
  f.solid(look, ring, -thick, -c, { front: true });
  f.sheet(look, inner);
  ring.forEach((p, i) => { const j = (i + 1) % ring.length, q = ring[j]; P.quad(look, [f.at(p[0], -c, p[1]), f.at(q[0], -c, q[1]), f.at(inner[j][0], 0, inner[j][1]), f.at(inner[i][0], 0, inner[i][1])], { uv: [p, q, inner[j], inner[i]].map(([u, z]) => [u / w + 40, 40 - z / h]) }); });
}
export { chances, hypot, max, min, PI, sin, tone };
