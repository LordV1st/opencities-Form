// What a newer home in Oelde with a carport is drawn with: its grid, the surfaces and their pictures, windows, tiled roofs, gutters and panels.
// The grid starts at the southwest corner of the house. x runs east along its long front, y north into the house, and heights count from the paving around it, all in meters.
// Heights come from the state's 3D model LoD2 and from photos whose cameras were worked out from the corners of the house. The photos were only looked at and measured: every picture is drawn by the code below.
import { frameAt, grid, relief, rgb, smooth, spotOn } from "./oelde-rathaus-kit.mjs";
import { cloud, cut, hash } from "./oelde-park-kit.mjs";
import { PLAN } from "./oelde-polterkuhle-plan.mjs";

const { PI, abs, ceil, cos, floor, hypot, max, min, sin } = Math;
const [EAST, NORTH, TURN, ZERO] = PLAN[12];
export const H = frameAt(EAST, NORTH, TURN);
/** From the house's grid, with heights above its paving, to the state's. */
export const F = ([x, y, z]) => H([x, y, z + ZERO]);
/** The map's own ground at a spot, above the paving. */
export const groundAt = (x, y) => H.ground([x, y]) - ZERO;

// ---- Surfaces ----

/** White plaster, scraped while it was wet: short grooves in every direction. */
const plaster = () => { const fine = grid(512, (u, v) => cloud(u, v, 80, 3, 2)), worm = grid(256, (u, v) => cloud(u, v, 44, 9, 2)), wide = grid(128, (u, v) => cloud(u, v, 4, 15, 4)); return relief(512, 512, (u, v) => { const rough = fine(u, v) - 0.5, groove = 1 - smooth(0.02, 0.09, abs(worm(u, v) - 0.5)); return [...rgb("#f4f3f0").map((c) => c + rough * 22 + (wide(u, v) - 0.5) * 16 - groove * 13), 0.62 + rough * 0.24 - groove * 0.13]; }); };
/** Four by four dark roof tiles with two soft waves each. Every row lies on the one below it, toward the foot of the picture. */
const tiles = () => { const grain = grid(256, (u, v) => cloud(u, v, 60, 5, 2)), worn = grid(128, (u, v) => cloud(u, v, 6, 13, 4)); return relief(512, 512, (u, v) => { const [c, r] = [u * 4, v * 4], [i, j] = [floor(c), floor(r)], [x, y] = [c - i, r - j], wave = 0.5 + 0.5 * cos(2 * PI * (x * 2 + 0.12)), seam = x < 0.035 ? 1 : 0, lap = smooth(0.1, 0, y), own = (hash(i, j, 4) - 0.5) * 9; return [...rgb("#4b4e53").map((k) => k * (0.74 + 0.3 * wave) * (1 - lap * 0.45) * (1 - seam * 0.3) + own + (grain(u, v) - 0.5) * 20 + (worn(u, v) - 0.5) * 16), (0.2 + 0.5 * wave + 0.24 * y) * (1 - lap * 0.6) - seam * 0.16]; }); };
/** One solar panel: six by ten dark cells behind glass in a black frame. It is drawn upright. */
const panel = () => relief(256, 512, (u, v) => { const edge = min(u * 0.81, (1 - u) * 0.81, v * 1.58, (1 - v) * 1.58), [x, y] = [(u * 0.81 - 0.028) / 0.754, (v * 1.58 - 0.03) / 1.52], [p, q] = [(x * 6) % 1, (y * 10) % 1], gap = min(p, 1 - p, q, 1 - q), bus = min(abs(p - 0.33), abs(p - 0.67)) < 0.014; return [...(edge < 0.024 ? rgb("#15171a") : gap < 0.02 ? rgb("#39424d") : rgb("#1d2733").map((c) => c + (bus ? 26 : 0) + (hash(floor(x * 6), floor(y * 10), 2) - 0.5) * 7)), 1]; });
/** Small slates around a chimney, each row moved by half a slate. */
const slates = () => { const grain = grid(128, (u, v) => cloud(u, v, 30, 7, 3)); return relief(256, 256, (u, v) => { const r = v * 8, j = floor(r), c = u * 6 + (j % 2) * 0.5, i = floor(c) % 6, [x, y] = [c - floor(c), r - j], edge = min(x, 1 - x) < 0.05 || y > 0.93; return [...rgb("#4a5462").map((k) => k * (edge ? 0.55 : 0.86 + 0.24 * hash(i, j, 6)) + (grain(u, v) - 0.5) * 26), edge ? 0.2 : 0.4 + y * 0.5]; }); };
/** Gravel on a flat roof. */
const gravel = () => { const wide = grid(128, (u, v) => cloud(u, v, 5, 3, 3)); return relief(256, 256, (u, v, i, j) => { const k = hash(i >> 1, j >> 1, 3) * 0.6 + hash(i, j, 8) * 0.4; return [...rgb("#85827c").map((c) => c * (0.6 + 0.62 * k) + (wide(u, v) - 0.5) * 26), k]; }); };
export const PICTURES = [plaster(), tiles(), panel(), slates(), gravel()];

const TILE = [0.3, 0.335], SLOPE = 0.69;
/** Every surface, with the number of its picture. */
export const L = {
  white: { kind: 12, color: "#ffffff", picture: 0, size: [1.15, 1.15], flat: "#ebeae6", under: 1 }, brown: { kind: 12, color: "#7d6a70", picture: 0, size: [1.15, 1.15], flat: "#6f5d63", under: 1 },
  tiles: { kind: 12, color: "#ffffff", picture: 1, size: [4 * TILE[0], (4 * TILE[1]) / hypot(1, SLOPE)], flat: "#45484c", under: 3 }, slates: { kind: 12, color: "#ffffff", picture: 3, size: [0.96, 0.96], flat: "#46505d", under: 3 }, gravel: { kind: 12, color: "#ffffff", picture: 4, size: [1.6, 1.6], flat: "#7e7b75", under: 7 },
  // A picture behind glass glows at night with some tints. White stays dark.
  panel: { kind: 14, color: "#ffffff", picture: 2, size: [0.81, 1.58], flat: "#252d37", under: 8 },
  tile: { kind: 7, color: "#515158" }, frame: { kind: 4, color: "#33383d" }, black: { kind: 4, color: "#1e2124" }, glass: { kind: 8, color: "#1e272c" }, smooth: { kind: 7, color: "#e9e8e4" }, zinc: { kind: 5, color: "#7d8387" }, pipe: { kind: 5, color: "#a9aeb0" }, steel: { kind: 5, color: "#c3c6c7" }, mail: { kind: 5, color: "#b0a89c" },
  granite: { kind: 1, color: "#4b4d4e" }, edge: { kind: 1, color: "#5d5f5f" }, plinth: { kind: 1, color: "#8b8982" }, shade: { kind: 7, color: "#2b2c2e" }, lamp: { kind: 9, color: "#fff3d6" }, clear: { kind: 8, color: "#aab6bc" }, tube: { kind: 8, color: "#3a3140" },
};

// ---- Walls ----

/** The ways to look at the house: walls from their left end to their right one, as someone outside sees them. `u` gives a stretch of x or y on each as [from, to]. */
export const sides = (P) => ({
  south: (y, x0, x1) => Object.assign(P.wall(F, [x0, y], [x1, y]), { u: (a, b) => [a - x0, b - x0] }), north: (y, x0, x1) => Object.assign(P.wall(F, [x1, y], [x0, y]), { u: (a, b) => [x1 - b, x1 - a] }),
  east: (x, y0, y1) => Object.assign(P.wall(F, [x, y0], [x, y1]), { u: (a, b) => [a - y0, b - y0] }), west: (x, y0, y1) => Object.assign(P.wall(F, [x, y1], [x, y0]), { u: (a, b) => [y1 - b, y1 - a] }),
});

/** A wall of any outline [u, z], with openings [u0, u1, z0, z1]. It is cut into pieces of about `step` meters, because soft shade is kept only at corners. */
export function gable(f, look, ring, holes, step = 1.3) {
  const line = (j, more) => { const [a, b] = [min, max].map((g) => g(...ring.map((p) => p[j]))), l = [...new Set([a, b, ...more])].filter((v) => v >= a && v <= b).sort((p, q) => p - q); return l.flatMap((v, i) => { const next = l[i + 1] ?? v, n = max(1, ceil((next - v) / step)); return Array.from({ length: n }, (_, k) => v + ((next - v) * k) / n); }); };
  const [us, zs] = [line(0, holes.flatMap((h) => h.slice(0, 2))), line(1, holes.flatMap((h) => h.slice(2)))];
  for (const [i, u0] of us.slice(0, -1).entries()) {
    const u1 = us[i + 1], strip = cut(cut(ring, (p) => p[0] - u0), (p) => u1 - p[0]);
    for (const [j, z0] of zs.slice(0, -1).entries()) { const z1 = zs[j + 1], [u, z] = [(u0 + u1) / 2, (z0 + z1) / 2]; if (holes.some((h) => u > h[0] && u < h[1] && z > h[2] && z < h[3])) continue; const piece = cut(cut(strip, (p) => p[1] - z0), (p) => z1 - p[1]); if (piece.length > 2) f.sheet(look, piece); }
  }
}

/** A window set back into the wall, in a dark frame. `panes` are the shares of its width, `sashes` says which of them open and so have a frame of their own, and `jamb` is the wall that its sides are cut into. */
export function pane(P, f, [u0, u1], z0, z1, { panes = [1], deep = 0.13, sill = 0.05, sash = 0.055, jamb = L.white } = {}) {
  if (P.light) return f.pane(L.glass, u0, u1, z0, z1, 0.03);
  f.reveal(jamb, u0, u1, z0, z1, 0, deep);
  const w = 0.055, d = -deep; f.ring(L.frame, u0, u1, z0, z1, w, d - 0.05, d);
  let from = u0 + w; const wide = u1 - u0 - w * 2, all = panes.reduce((a, b) => a + b, 0);
  for (const [i, part] of panes.entries()) {
    const to = from + (wide * part) / all; if (i) f.box(L.frame, from - 0.03, from + 0.03, z0 + w, z1 - w, d - 0.05, d, { skip: "tb" });
    const [a, b] = [from + (i ? 0.03 : 0), to - (i + 1 < panes.length ? 0.03 : 0)]; if (sash) f.ring(L.frame, a, b, z0 + w, z1 - w, sash, d - 0.05, d - 0.015);
    f.pane(L.glass, a + sash, b - sash, z0 + w + sash, z1 - w - sash, d - 0.035); from = to;
  }
  if (sill) f.box(L.frame, u0 - 0.03, u1 + 0.03, z0 - 0.035, z0 + 0.004, d, sill);
}
/** A smooth dark door leaf. `bar` puts a long handle at one of its sides, and otherwise it has a small one. */
export function leaf(P, f, [u0, u1], z0, z1, { bar, deep = 0.12 } = {}) {
  if (P.light) return f.pane(L.frame, u0, u1, z0, z1, 0.03);
  f.reveal(L.white, u0, u1, z0, z1, 0, deep); f.box(L.frame, u0, u1, z0, z1, -deep - 0.02, -deep, { skip: "lrtb" }); f.ring(L.black, u0 + 0.045, u1 - 0.045, z0 + 0.02, z1 - 0.045, 0.012, -deep - 0.01, -deep + 0.003);
  if (bar) { const u = bar < 0 ? u0 + 0.16 : u1 - 0.16; P.rod((p) => f.at(...p), L.steel, [[u, -deep + 0.055, z0 + 0.25], [u, -deep + 0.055, z1 - 0.12]], 0.017); for (const z of [z0 + 0.45, z1 - 0.32]) f.box(L.steel, u - 0.012, u + 0.012, z - 0.012, z + 0.012, -deep, -deep + 0.055, { skip: "f" }); f.box(L.steel, u0 + 0.05, u1 - 0.05, z0, z0 + 0.03, -deep - 0.01, -deep + 0.012, { skip: "b" }); }
  else { const u = u0 + 0.12; f.box(L.steel, u - 0.022, u + 0.022, z0 + 0.9, z0 + 1.1, -deep, -deep + 0.01); f.box(L.steel, u, u + 0.13, z0 + 1.04, z0 + 1.06, -deep + 0.03, -deep + 0.05); }
}

// ---- Roofs ----

/** A solid between two outlines of the same corners, counterclockwise from above: the lower one and the upper one, as [x, y, z]. `top` is the look of its lid, and `uv` the four corners of that one's picture. */
export function hexa(P, look, low, high, { top = look, uv, under = false } = {}) {
  const G = (c) => F(c);
  P.quad(top, high.map(G), { uv: uv ?? high.map(([x, y]) => spotOn(top, x, y)) });
  low.forEach((a, i) => { const j = (i + 1) % 4, l = hypot(low[j][0] - a[0], low[j][1] - a[1]); P.quad(look, [a, low[j], high[j], high[i]].map(G), { uv: [[0, a[2]], [l, low[j][2]], [l, high[j][2]], [0, high[i][2]]].map((v) => spotOn(look, ...v)) }); });
  if (under) P.quad(look, [...low].reverse().map(G), { uv: low.map(([x, y]) => spotOn(look, x, y)) });
}
/** The same on a slope `up`, which gives the height at a spot: from `lift[0]` to `lift[1]` meters over it. */
export const laid = (P, look, [x0, x1, y0, y1], up, [z0, z1], o) => { const ring = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; hexa(P, look, ring.map(([x, y]) => [x, y, up(x, y) + z0]), ring.map(([x, y]) => [x, y, up(x, y) + z1]), o); };
/** Upright pictures of panels on a slope that falls toward smaller y. */
export const UPRIGHT = [[0, 1], [1, 1], [1, 0], [0, 0]].map((p) => p.map((v) => 40 + 0.001 + v * 0.998));

/** Half a pipe along x, open at the top, with its seams. */
export function gutter(P, x0, x1, y, z, r = 0.083) {
  const n = P.light ? 3 : 8, at = (x, k, s = r) => { const a = PI + (PI * k) / n; return F([x, y + s * cos(a), z + s * sin(a)]); };
  const half = (a, b, s, inner) => { for (let k = 0; k < n; k++) { const q = [at(a, k, s), at(b, k, s), at(b, k + 1, s), at(a, k + 1, s)]; P.quad(L.zinc, inner ? q : q.reverse()); } };
  half(x0, x1, r, false); if (P.light) return;
  half(x0, x1, r - 0.006, true); for (const x of [x0, x1]) for (let k = 0; k < n; k++) { const t = [F([x, y, z]), at(x, k), at(x, k + 1)]; P.tri(L.zinc, x === x0 ? t.reverse() : t); }
  for (const s of [-1, 1]) P.rod(F, L.zinc, [[x0, y + s * r, z], [x1, y + s * r, z]], 0.009, { sides: 5 });
  for (let x = x0 + 0.5; x < x1; x += 1.02) half(x - 0.018, x + 0.018, r + 0.006, false);
}
/** A pipe for rain through a list of spots, with a collar every so often on its upright part. */
export function pipe(P, list, collars = []) { P.rod(F, L.pipe, list, 0.048, { sides: P.light ? 4 : 10 }); const [x, y] = list.at(-1); if (!P.light) for (const z of collars) P.rod(F, L.pipe, [[x, y, z], [x, y, z + 0.035]], 0.057, { sides: 10 }); }
