// The newer part of the town hall of Oelde: a brick building around the courtyard with a gateway to Bahnhofstraße, and the council hall clad in copper that stands on pillars.
// Heights are in meters above the sea. They come from the state's laser scan and 3D mesh, and the walls from photos that show them straight on.
import { readFileSync } from "node:fs";
import { boards, bricks, chances, copper, folds, frame, pen, rgb, room, rooms, slats } from "./oelde-rathaus-kit.mjs";
import { cut, fromSvg, painted } from "./oelde-park-kit.mjs";
import { along as valueAt } from "./tools.mjs";

const { abs, floor, max, min, round } = Math;
/** The grids of the council hall, the courtyard and the hall's northeastern wing. */
export const A = frame(-18.3, -46.5, -0.75), B = frame(0.2, -14.3, 6.5), C = frame(-1.6, -42.9, 44.2);
/** Where the line `x` or `y` = `v` of one grid crosses that of another, on the state's grid. */
const cross = (F, i, v, G, j, w) => { const line = (H, k, q) => { const a = H(k ? [0, q] : [q, 0]), b = H(k ? [1, q] : [q, 1]); return [a, [b[0] - a[0], b[1] - a[1]]]; }, [p, r] = line(F, i, v), [q, s] = line(G, j, w), t = ((q[0] - p[0]) * s[1] - (q[1] - p[1]) * s[0]) / (r[0] * s[1] - r[1] * s[0]); return [p[0] + r[0] * t, p[1] + r[1] * t]; };
const W = (p) => p, inA = A.from(W), inB = B.from(W), inC = C.from(W);

// ---- Surfaces ----

const grit = (light, dark, k) => painted(256, 256, (u, v, i, j) => { const n = Math.sin(i * 12.9 + j * 78.2 + k) * 43758.5, r = n - Math.floor(n), m = Math.sin(((i >> 2) * 41.3 + (j >> 2) * 17.7 + k) * 3.1) * 9137.1, q = m - Math.floor(m), t = r * 0.5 + q * 0.5; return [...rgb(dark).map((c, e) => c + (rgb(light)[e] - c) * t), 110 + 140 * t]; });
/** Posters, signs and stickers. None copies a real one, and none shows a person. */
const signs = () => {
  const poster = (i, paper, ink, art) => `<g transform="translate(${i * 128})"><rect width="128" height="181" fill="${paper}"/>${art}<path d="M12 ${i % 2 ? 24 : 148}h${84 - i * 6}M12 ${i % 2 ? 36 : 160}h${60 + i * 5}" stroke="${ink}" stroke-width="6"/></g>`, wave = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="50" fill="#fff"/><path d="M-32 0a32 32 0 0 1 64 0" fill="none" stroke="#f2b233" stroke-width="16"/><path d="M-32 0a32 32 0 0 0 32 32" fill="none" stroke="#2f7fb8" stroke-width="16"/><path d="M32 0a32 32 0 0 1-32 32" fill="none" stroke="#5ea54a" stroke-width="16"/></g>`;
  const text = (x, y, size, words, color = "#26282a", more = "") => `<text x="${x}" y="${y}" font-family="Fira Sans, DejaVu Sans, sans-serif" font-size="${size}" fill="${color}" ${more}>${words}</text>`;
  return fromSvg(1024, 512, `<rect width="1024" height="512" fill="#cfd2cf"/>
  ${poster(0, "#f4f3ee", "#30353a", '<path d="M20 30h88v90H20z" fill="#c8d6c0"/><path d="M20 120l30-44 22 26 16-18 20 36z" fill="#5f8a5a"/><circle cx="86" cy="52" r="11" fill="#eec75a"/>')}
  ${poster(1, "#23272b", "#e9e4d6", '<circle cx="64" cy="104" r="42" fill="#c4472f"/><circle cx="64" cy="104" r="22" fill="#23272b"/>')}
  ${poster(2, "#fbfbf8", "#1f5f8a", '<path d="M16 26h96v28H16z" fill="#1f7fb0"/><path d="M16 66h96M16 80h80M16 94h92M16 108h70M16 122h88" stroke="#9aa3a8" stroke-width="5"/>')}
  ${poster(3, "#8c2431", "#f6efe2", '<path d="M64 62l16 34 36 4-27 25 8 36-33-18-33 18 8-36-27-25 36-4z" fill="#f0c454"/>')}
  ${poster(4, "#e9e4d2", "#3a3a34", '<path d="M18 128V66l46-34 46 34v62z" fill="#a4553f"/><path d="M34 128V84h18v44M76 84h18v24H76z" fill="#f4efe0"/><path d="M12 68l52-40 52 40" fill="none" stroke="#54443a" stroke-width="7"/>')}
  <g transform="translate(640)"><rect width="180" height="180" fill="#e6eef0"/><path d="M90 6v168M6 90h168M48 48l84 84M132 48l-84 84" stroke="#a9bcc2" stroke-width="5"/><circle cx="90" cy="90" r="34" fill="none" stroke="#9fb4bb" stroke-width="6"/><circle cx="90" cy="90" r="12" fill="#b9cad0"/></g>
  <g transform="translate(0 190)"><rect width="256" height="128" fill="#e8e5da"/>${text(128, 56, 25, "EINGANG ZU DEN", "#3a3c3c", 'text-anchor="middle" font-weight="600"')}${text(128, 94, 25, "SITZUNGSSÄLEN", "#3a3c3c", 'text-anchor="middle" font-weight="600"')}</g>
  <g transform="translate(256 190)"><rect width="128" height="128" fill="#d5d8d6"/>${wave(64, 64, 1.1)}</g>
  <g transform="translate(384 190)"><rect width="86" height="172" fill="#4b4d45"/><path d="M14 20q26 14 20 44t24 40M66 16q-30 30-14 60t-34 52M20 150q24-22 48 0M30 40l30 14M24 96l40 10" fill="none" stroke="#7d8073" stroke-width="7"/><path d="M16 22q26 14 20 44t24 40" fill="none" stroke="#2c2e29" stroke-width="3"/></g>
  <g transform="translate(470 190)"><rect width="128" height="172" fill="#f6f5f0"/><path d="M10 12h108v22H10z" fill="#275d86"/>${[52, 66, 80, 94, 108, 122, 136, 150].map((y, i) => `<path d="M12 ${y}h${70 + ((i * 37) % 34)}" stroke="#8c9296" stroke-width="5"/>`).join("")}</g>
  <g transform="translate(700 190)"><rect width="90" height="120" fill="#ece9df"/><path d="M10 14h70v36H10z" fill="#2a4f74"/><path d="M12 64h64M12 78h54M12 92h60" stroke="#777d80" stroke-width="5"/></g>`);
};

const CLAY = ["#c5784f", "#cb8159", "#bf704a", "#d08b63", "#b86a47", "#c17553"];
/** The pictures of the surfaces below. */
export const PICTURES = [
  bricks({ w: 928, h: 768, across: 12, rows: 24, tones: CLAY, joint: "#cdc5b5" }),
  copper({ base: "#6c776e", light: "#97a499", dark: "#565f57" }),
  copper({ base: "#a6b8ad", light: "#c9d6cd", dark: "#8c9f94", drips: 0.7, k: 23 }),
  boards({ colors: ["#86603f", "#9c7049", "#54381f"] }),
  rooms(),
  slats({ color: "#837d75" }),
  folds("#f3f5f8", "#b9c3d0"),
  signs(),
  grit("#aaa294", "#6d675c", 3),
  boards({ colors: ["#d6d0c3", "#cdc6b8", "#c4bdae"], n: 6, groove: 0.008, strong: 0.22, k: 31 }),
];
/** Every surface, with the number of its picture. */
const L = {
  brick: { kind: 12, color: "#ffffff", picture: 0, size: [3.12, 2.16], flat: "#b0694c", under: 2 },
  copper: { kind: 13, color: "#ffffff", picture: 1, size: [2.4, 4.8], flat: "#6d7a6d", under: 3 },
  roof: { kind: 13, color: "#ffffff", picture: 2, size: [2.4, 4.8], flat: "#a3bbae", under: 3 },
  wood: { kind: 12, color: "#ffffff", picture: 3, size: [1.04, 2.6], flat: "#7a5638", under: 7 },
  rooms: { kind: 14, color: "#ffffff", picture: 4, flat: "#2b3436", under: 8 },
  slats: { kind: 13, color: "#ffffff", picture: 5, size: [1.2, 0.64], flat: "#6b665f", under: 5 },
  folds: { kind: 14, color: "#ffffff", picture: 6, size: [1.6, 3.9], flat: "#c9ced2", under: 4 },
  signs: { kind: 11, color: "#ffffff", picture: 7, flat: "#d8d8d2", under: 4 },
  gravel: { kind: 12, color: "#ffffff", picture: 8, size: [2, 2], flat: "#8d877c", under: 7 },
  bronze: { kind: 4, color: "#5a5248" }, dark: { kind: 4, color: "#332f2b" }, frame: { kind: 4, color: "#4a443d" }, steel: { kind: 5, color: "#a9abab" }, white: { kind: 4, color: "#e9e9e6" }, letter: { kind: 5, color: "#c9ccce" }, concrete: { kind: 12, color: "#ffffff", picture: 9, size: [0.9, 2.8], flat: "#b5ad9c", under: 1 }, night: { kind: 7, color: "#171513" }, lamp: { kind: 9, color: "#fff3d6" }, glass: { kind: 8, color: "#27343a" }, plastic: { kind: 4, color: "#dfe3e4" }, pipe: { kind: 5, color: "#4d4a43" },
};

// ---- Windows and walls that repeat ----

/** One window in its frame. `blind` says how far the slats are down, from 0 to 1. */
function pane(P, f, u0, u1, z0, z1, { d = -0.13, blind = 0, view = 0, sash = true } = {}) {
  if (P.light) return f.pane(L.glass, u0, u1, z0, z1, d);
  const slim = P.phone, w = 0.055, i = 0.05;
  f.pane(L.rooms, u0 + (slim ? 0 : w), u1 - (slim ? 0 : w), z0 + (slim ? 0 : w), z1, d - 0.09, { part: room(view) });
  if (!slim) {
    f.ring(L.frame, u0, u1, z0, z1, w, d - 0.1, d);
    if (sash) f.ring(L.bronze, u0 + w, u1 - w, z0 + w, z1 - w, i, d - 0.09, d - 0.035);
  }
  if (blind > 0) {
    const low = z1 - (z1 - z0) * blind;
    f.pane(L.slats, u0 + 0.03, u1 - 0.03, low, z1, d + 0.03);
    if (!slim) f.box(L.steel, u0 + 0.03, u1 - 0.03, low - 0.03, low, d + 0.005, d + 0.045, { tint: "#8a8a8a" });
  }
}
/** Windows side by side with posts of sheet metal between them, from one pier to the next. `list` holds [u0, u1, blind, view] for each. */
function strip(P, f, a, b, z0, z1, list, { d = -0.13 } = {}) {
  if (P.light) return f.pane(L.glass, a, b, z0, z1, d);
  const edges = [a, ...list.flatMap(([u, v]) => [u, v]), b];
  for (let i = 0; i < edges.length; i += 2) if (edges[i + 1] - edges[i] > 0.01) f.box(L.bronze, edges[i], edges[i + 1], z0, z1, d - 0.1, d + 0.03, { skip: P.phone ? "lrtb" : "tb" });
  for (const [u, v, blind, view] of list) pane(P, f, u, v, z0, z1, { d, blind, view });
  // The sheet that sheds the rain below the windows, and the box of the blinds above them.
  f.box(L.steel, a, b, z0 - 0.035, z0, d - 0.1, 0.05, { skip: "lr", tint: "#6d6961" });
  if (!P.phone) f.box(L.bronze, a, b, z1 - 0.05, z1 + 0.02, d - 0.1, d + 0.07, { skip: "lr" });
}
/** Evenly spread windows for walls that no photo shows close up. */
const spread = (P, a, b, c, wide = 1.12, post = 0.3) => { const n = max(1, round((b - a - post) / (wide + post))), w = (b - a - (n + 1) * post) / n; return Array.from({ length: n }, (_, i) => { const u = a + post + i * (w + post), r = c(); return [u, u + w, r < 0.3 ? 0 : r < 0.62 ? 0.3 + c() * 0.3 : r < 0.75 ? 0.98 : 0.62 + c() * 0.2, floor(c() * 8)]; }); };
/** A square downpipe with its brackets. */
const pipe = (P, f, u, z0, z1, d) => { if (P.light) return; f.box(L.pipe, u - 0.045, u + 0.045, z0, z1, d, d + 0.09, { skip: "b" }); if (!P.phone) for (let z = z0 + 0.6; z < z1; z += 1.9) f.box(L.pipe, u - 0.075, u + 0.075, z, z + 0.05, d - 0.03, d + 0.1); };
/** The letters, as outlines made from the font Fira Sans. */
const LETTERS = JSON.parse(readFileSync(new URL("oelde-rathaus-letters.json", import.meta.url), "utf8")).letters;
/** The word Rathaus as solid letters, `high` from the foot of the R to its top. On a phone they are flat. */
function word(P, f, look, u, z, high, d0, d1, edge) {
  const k = high / 689; let x = u;
  for (const [i, c] of [..."Rathaus"].entries()) {
    const set = i < 3 ? "bold" : "plain", { wide, rings } = LETTERS[set][c], [ring, ...holes] = rings.map((r) => r.map(([a, b]) => [x + a * k, z + b * k]));
    if (P.phone) f.sheet(look, ring, d0, { holes }); else f.solid(look, ring, d0, d1, { holes, edge });
    x += wide * k * (set === "bold" ? 0.97 : 0.95);
  }
}

/** Heights of the storeys: windows from sill to head, and the copper apron over them. */
const FLOORS = [{ sill: 94.0, head: 96.12, apron: [96.36, 96.68] }, { sill: 98.0, head: 100.03, apron: [100.16, 100.44] }, { sill: 101.35, head: 103.36 }];

/**
 * A wall of brick piers with rows of windows between them, `floors` of the storeys above high, under a band of copper that ends at `top`.
 * `piers` are [u0, u1], in order. `rows` holds the windows of every storey for each bay, or nothing for evenly spread ones. `foot` is where the brick begins.
 */
function front(P, f, { from = 0, to = f.long, piers, foot, first = 0, last = 1, top, eaves = 0.72, rows = {}, chance, pipes = [], proud = 0.12, band = 0.16 }) {
  const bays = [], edge = [[from, from], ...piers, [to, to]];
  for (let i = 0; i + 1 < edge.length; i++) if (edge[i + 1][0] - edge[i][1] > 0.35) bays.push([edge[i][1], edge[i + 1][0]]);
  const holes = [], list = FLOORS.map((_, s) => bays.map(([a, b], i) => (s < first || s > last ? null : rows[s]?.[i] ?? spread(P, a, b, chance))));
  FLOORS.forEach(({ sill, head }, s) => bays.forEach(([a, b], i) => list[s][i] && holes.push([a, b, sill, head])));
  f.field(L.brick, from, to, foot, top - eaves + 0.05, { holes, step: 1.5 });
  list.forEach((row, s) => row.forEach((windows, i) => {
    if (!windows) return;
    const { sill, head, apron } = FLOORS[s], [a, b] = bays[i];
    strip(P, f, a, b, sill, head, windows);
    if (!P.plain) f.reveal(L.brick, a, b, sill, head, 0, 0.16, { skip: "tb" });
    if (s < last) { if (P.light) f.pane({ kind: 3, color: L.copper.flat }, a, b, head, apron[1], 0.1); else { f.apron(L.copper, a, b, apron[0], apron[1], 0.36, 0.015, { seed: s * 7 + i + 2 }); if (!P.phone) f.pane(L.bronze, a, b, head, apron[0], -0.1); } }
  }));
  for (const [a, b] of piers) f.box(L.brick, a, b, foot, top - eaves + 0.03, 0, proud, { skip: "tb" });
  for (const u of pipes) pipe(P, f, u, foot, top - eaves, proud * 0.4);
  if (eaves) copperBand(P, f, from, to, top - eaves, top, band);
}
/** The band of copper along the edge of a roof, with its folded lower edge and the wood below it. */
function copperBand(P, f, u0, u1, z0, z1, d, { seed = 5 } = {}) {
  f.seams(L.copper, u0, u1, z0, z1, { d, cap: 0.09, seed, proud: 0.035 });
  if (P.light) return;
  f.box(L.copper, u0, u1, z0 - 0.05, z0 + 0.01, 0, d + 0.02, { skip: "lr", tint: "#aeb5b0" });
  f.box(L.copper, u0, u1, z1 - 0.01, z1 + 0.035, d - 0.12, d + 0.035, { skip: "lrb", tint: "#e8ece8" });
}
/** The metal that covers the edge of a brick gable, along a list of [u, z]. */
const verge = (f, list, { d0 = -0.3, d1 = 0.05, high = 0.13 } = {}) => list.slice(1).forEach(([u1, z1], i) => { const [u0, z0] = list[i]; f.solid(L.copper, [[u0, z0 - high], [u1, z1 - high], [u1, z1 + 0.03], [u0, z0 + 0.03]], d0, d1, { tint: "#b9c0ba" }); });
/** A gable under a sloping edge, of brick or of another `look`. It is cut into pieces of `step` meters, because soft shade is kept only at corners. */
export function gable(P, f, ring, { holes = [], look = L.brick, step = 1.6 } = {}) {
  if (P.plain) f.sheet(look, ring, 0, { holes: holes.map(([a, b, c, d]) => [[a, c], [b, c], [b, d], [a, d]]) });
  else { const [a, b] = [min(...ring.map((p) => p[0])), max(...ring.map((p) => p[0]))], [lo, hi] = [min(...ring.map((p) => p[1])), max(...ring.map((p) => p[1]))]; for (let z = lo; z < hi - 0.01; z += step) for (let u = a; u < b - 0.01; u += step) { let r = ring; for (const g of [(p) => p[0] - u, (p) => u + step - p[0], (p) => p[1] - z, (p) => z + step - p[1]]) r = cut(r, g); if (r.length > 2) pieces(r, holes).forEach((q) => f.sheet(look, q)); } }
}
/** What is left of a convex outline after some rectangles are cut out of it. */
export function pieces(ring, holes) {
  let list = [ring];
  for (const [x0, x1, z0, z1] of holes) list = list.flatMap((r) => { const out = [], keep = (q) => { if (q.length > 2 && abs(q.reduce((s, [x, y], i) => { const [a, b] = q[(i + 1) % q.length]; return s + x * b - a * y; }, 0)) > 1e-5) out.push(q); }; keep(cut(r, (p) => x0 - p[0])); keep(cut(r, (p) => p[0] - x1)); const mid = cut(cut(r, (p) => p[0] - x0), (p) => x1 - p[0]); if (mid.length > 2) { keep(cut(mid, (p) => z0 - p[1])); keep(cut(mid, (p) => p[1] - z1)); } return out; });
  return list;
}
/** Tall panes from the floor to the ceiling, with posts between them. `list` holds [u0, u1, what]: `door`, `film` for white film below, `poster` with its number, or nothing. */
function glazing(P, f, u0, u1, z0, z1, list, { d = 0, over = 0.62, post = 0.09 } = {}) {
  if (P.light) return f.pane(L.glass, u0, u1, z0, z1, d);
  const bar = (a, b, c, e, out = 0.05, look = L.frame) => f.box(look, a, b, c, e, d - 0.07, d + out, { skip: P.phone ? "lrtb" : "" }), high = z1 - over;
  f.pane(L.night, u0, u1, z0, z1, d - 0.09);
  bar(u0, u1, z0, z0 + 0.1); bar(u0, u1, z1 - 0.09, z1);
  // A sill goes down into the paving, which isn't level.
  f.box(L.frame, u0, u1, z0 - 0.35, z0 + 0.01, d - 0.07, d + 0.05, { skip: "tb" });
  if (over) bar(u0, u1, high - 0.04, high + 0.04, 0.06);
  list.forEach(([a, b, o = {}], i) => {
    bar(a - post / 2, a + post / 2, z0, z1, 0.09);
    if (i === list.length - 1) bar(b - post / 2, b + post / 2, z0, z1, 0.09);
    const [p, q] = [a + post / 2, b - post / 2];
    if (o.curtain) f.pane(L.folds, p, q, z0 + 0.1, z1 - 0.09, d - 0.05, { shift: i * 0.37 });
    else { f.pane(L.rooms, p, q, z0 + 0.1, over ? high : z1 - 0.09, d - 0.05, { part: room(o.view ?? 7) }); if (over) f.pane(L.rooms, p, q, high, z1 - 0.09, d - 0.05, { part: room(5) }); }
    if (o.film) f.pane(L.white, p + 0.01, q - 0.01, z0 + 0.12, z0 + 0.78, d - 0.034, { tint: "#dcdedb" });
    if (o.poster !== undefined) { const c = (p + q) / 2, w = min(0.3, (q - p) / 2 - 0.04); f.pane(L.signs, c - w, c + w, z0 + 1.02, z0 + 1.02 + w * 2.83, d - 0.034, { part: SIGN.poster(o.poster) }); }
    if (o.door) { if (!P.phone) f.ring(L.bronze, p, q, z0 + 0.02, high - 0.05, 0.1, d - 0.05, d + 0.03); if (o.door > 1) f.box(L.bronze, p, q, z0 + 1.02, z0 + 1.16, d - 0.05, d + 0.035, { skip: "lr" }); if (!P.phone) f.box(L.steel, q - 0.17, q - 0.13, z0 + 0.95, z0 + 1.3, d + 0.03, d + 0.09, { tint: "#8b8b88" }); }
  });
}
/** Where each sign is on its picture, which is 1024 units wide and 512 high. */
const on = (x, y, w, h) => [x / 1024, y / 512, (x + w) / 1024, (y + h) / 512];
export const SIGN = { poster: (i) => on((i % 5) * 128, 0, 128, 181), entrance: on(0, 190, 256, 128), sticker: on(256, 190, 128, 128), plaque: on(384, 190, 86, 172), info: on(470, 190, 128, 172), letterbox: on(700, 190, 90, 120) };

/** A round light let into a wooden ceiling. */
const downlight = (P, F, x, y, z) => { if (P.plain) return; P.turned(F, L.steel, [x, y], [[0.1, z + 0.01], [0.115, z - 0.012], [0.085, z - 0.014], [0.08, z - 0.002]].reverse(), { sides: 14 }); P.turned(F, L.lamp, [x, y], [[0.0, z - 0.004], [0.082, z - 0.004]], { sides: 14, soft: false }); };
/** A ceiling of boards that run along `along`. */
const ceiling = (P, F, ring, z, along) => P.plate(F, L.wood, ring, z, { down: true, along, step: 1.8 });
/** A pillar of concrete with cut corners. */
const pillar = (P, F, x, y, z0, z1, wide = 0.54) => { const r = wide / 2, c = 0.13, ring = [[r, -r + c], [r, r - c], [r - c, r], [c - r, r], [-r, r - c], [-r, c - r], [c - r, -r], [r - c, -r]].map(([a, b]) => [x + a, y + b]); P.prism(F, L.concrete, ring, z0, z1, { cap: null }); };

// ---- The brick building ----

const EAVES = 104.15, SLOPE = 0.415, FLAT = 100.62;
/** How the row of windows over the courtyard's entrance looks: the blinds hang as on a summer's day. */
const COURT = [[[0.11, 1.1, 0.78, 1], [1.38, 2.34, 0.78, 6]], [[2.99, 4.04, 0.5, 7], [4.34, 5.5, 0.6, 3], [5.83, 7.0, 0.6, 3], [7.3, 8.5, 0.56, 0], [8.78, 9.78, 0.97, 1]], [[10.4, 11.4, 0.9, 1], [11.73, 12.9, 0, 6], [13.2, 14.23, 0.53, 0]], [[14.86, 15.8, 0.55, 4], [16.1, 17.3, 0.55, 4], [17.6, 18.8, 0.12, 3], [19.1, 20.24, 0.2, 7]], [[20.85, 22.0, 0.93, 1], [22.3, 23.35, 0.93, 6], [23.65, 24.5, 0, 7]]];

export function brickBuilding(m, light, phone) {
  const P = pen(m, { phone, light }), chance = chances(41), up = (F, x, y) => F.ground([x, y]) - 0.25;
  const wall = P.wall, side = (F, x, y0, y1, east = true) => (east ? wall(F, [x, y0], [x, y1]) : wall(F, [x, y1], [x, y0])), along = (F, y, x0, x1, south = true) => (south ? wall(F, [x0, y], [x1, y]) : wall(F, [x1, y], [x0, y]));

  // The upper roofs. Every slope starts at the same height and rises alike, so they meet in straight valleys.
  const inner = cross(A, 0, 10.55, B, 1, 7.25), ridge = cross(A, 0, 3.4, B, 1, 14.6), outer = cross(A, 0, -2.35, B, 1, 20.4), hip = cross(A, 0, 3.3, B, 1, 14.65);
  const south = (x, y) => EAVES + SLOPE * (y - 7.25), north = (x, y) => EAVES + SLOPE * (20.4 - y), seam = { seam: 0.53 };
  P.plate(B, L.roof, [inB(inner), [20.85, 7.25], [20.85, 14.6], inB(ridge)], south, seam);
  P.plate(B, L.roof, [inB(hip), inB(outer), [1.65, 20.4], [7.4, 14.65]].reverse(), north, seam);
  P.plate(B, L.roof, [[9.1, 14.65], [22.3, 14.65], [22.3, 20.4], [14.85, 20.4]], north, seam);
  P.plate(B, L.roof, [[1.65, 20.4], [7.4, 14.65], [7.5, 14.65], [7.5, 38.05], [1.65, 38.05]], (x) => EAVES + SLOPE * (x - 1.65), { ...seam, along: [-1, 0] });
  P.plate(B, L.roof, [[7.5, 14.62], [9.1, 14.65], [14.85, 20.4], [14.85, 35.15], [7.5, 35.15]], (x) => EAVES + SLOPE * (14.85 - x), { ...seam, along: [1, 0] });
  P.plate(A, L.roof, [[3.4, 25.25], [10.55, 25.25], inA(inner), inA(ridge)], (x) => EAVES + SLOPE * (10.55 - x), { ...seam, along: [1, 0] });
  P.plate(A, L.roof, [[-2.35, 29.65], [3.3, 29.65], inA(hip), inA(outer)], (x) => EAVES + SLOPE * (x + 2.35), { ...seam, along: [-1, 0] });
  // Where one slope stands higher than the one behind it, a strip of copper closes the step.
  along(B, 14.62, inB(ridge)[0], 7.5, false).seams(L.copper, 0, 7.5 - inB(ridge)[0], 106.4, 107.22, { cap: 0.06 });
  along(B, 14.62, 9.2, 20.85, false).seams(L.copper, 0, 11.65, 106.4, 107.22, { cap: 0.06 });
  side(B, 7.48, 14.65, 38.05, false).seams(L.copper, 0, 23.4, 106.4, 107.22, { cap: 0.06 });
  side(A, 3.38, 25.25, inA(ridge)[1], false).seams(L.copper, 0, inA(ridge)[1] - 25.25, 106.3, 107.14, { cap: 0.06 });
  if (light) P.plate(B, L.gravel, [[-14, 0.5], [20, 0.5], [20, 19], [-14, 19]], 99);

  // The chimney.
  P.block(B, L.copper, 11.2, 12.6, 9.8, 12.6, 105, 108.1, { sides: P.plain, cap: null });
  if (!P.plain) for (const [f, l] of [[along(B, 9.8, 11.2, 12.6), 1.4], [along(B, 12.6, 11.2, 12.6, false), 1.4], [side(B, 12.6, 9.8, 12.6), 2.8], [side(B, 11.2, 9.8, 12.6, false), 2.8]]) f.seams(L.copper, 0, l, 105, 108.1, { cap: 0.12, pitch: 0.47, seed: 9 });
  P.block(B, L.copper, 11.14, 12.66, 9.74, 12.66, 108.1, 108.16, { tint: "#c5ccc6" });
  if (!P.plain) for (const y of [10.4, 11.2, 12.0]) P.turned(B, L.night, [11.9, y], [[0.16, 108.16], [0.16, 108.3], [0.12, 108.3], [0.0, 108.2]], { sides: 12 });

  // The two lower roofs around the courtyard, and the gravel behind them.
  const low = 100.72, rise = 0.215, innerLow = cross(A, 0, 18.05, B, 1, 0), backLow = cross(A, 0, 15.35, B, 1, 2.72), k = inC(A([18.05, 25.24]))[0];
  P.plate(B, L.roof, [inB(innerLow), [25.45, 0], [25.45, 2.72], inB(backLow)], (x, y) => low + rise * y, seam);
  P.plate(A, L.roof, [inA(backLow), [15.35, 24.15], [18.05, 25.24], inA(innerLow)], (x) => low + rise * (18.05 - x), { ...seam, along: [1, 0] });
  const behind = inA(C([k - 2.72, 9.6]));
  P.plate(C, L.roof, [[k, 9.5], inC(A([18.05, 25.24])), inC(A([15.35, 24.15])), [k - 2.72, 9.5]], (x) => low + rise * (k - x), { ...seam, along: [1, 0] });
  for (const [f, l] of [[along(B, 2.74, inB(backLow)[0], 25.45, false), 25.45 - inB(backLow)[0]], [side(A, 15.33, 24.15, inA(backLow)[1], false), inA(backLow)[1] - 24.15]]) f.seams(L.copper, 0, l, FLAT - 0.1, low + rise * 2.72 + 0.04, {});
  P.plate(W, L.gravel, [cross(A, 0, 10.55, B, 1, 7.25), backLow, B([25.45, 2.72]), B([25.45, 7.35])].reverse(), FLAT, { step: 2 });
  P.plate(A, L.gravel, [[10.5, 16.9], [16.7, 16.9], behind, [15.35, 24.15], inA(backLow), inA(inner)], FLAT, { step: 2 });
  if (!P.plain) for (const x of [2.3, 20.05]) P.block(B, L.roof, x - 0.08, x + 0.08, 2.8, 7.2, FLAT, FLAT + 0.12);

  // Upper storey of the main wing toward the courtyard: a row of windows over the lower roof.
  const upper = along(B, 7.3, inB(inner)[0], 20.85), x0 = inB(inner)[0], pier = (x, w = 0.5) => [x - x0, x - x0 + w];
  front(P, upper, { piers: [pier(x0 + 0.02, 0.3), pier(-2.25), pier(2.39), pier(9.84), pier(14.3), pier(20.3)], foot: 100.3, first: 2, last: 2, top: EAVES + 0.06, eaves: 0.8, chance });
  front(P, side(A, 10.5, 25.3, inA(inner)[1]), { piers: [[0, 0.5], [4.2, 4.7], [8.8, 9.3], [inA(inner)[1] - 25.6, inA(inner)[1] - 25.3]], foot: 100.3, first: 2, last: 2, top: EAVES + 0.06, eaves: 0.8, chance });

  // The courtyard's north side.
  const c = along(B, 0, inB(innerLow)[0], 25.39), o = inB(innerLow)[0], shift = (l) => l.map(([a, b, ...r]) => [a - o, b - o, ...r]), piers = shift([[2.39, 2.89], [9.84, 10.34], [14.3, 14.8], [20.32, 20.78], [24.57, 25.39]]);
  c.field(L.brick, 0, c.long, 96.66, 100.05, { holes: [[0, 2.39], [2.89, 9.84], [10.34, 14.3], [14.8, 20.32], [20.78, 24.57]].map(([a, b]) => [max(0, a - o), b - o, 98.0, 100.03]) });
  [[0.02, 2.39], [2.89, 9.84], [10.34, 14.3], [14.8, 20.32], [20.78, 24.57]].forEach(([a, b], i) => {
    strip(P, c, a - o, b - o, 98.0, 100.03, shift(COURT[i]));
    if (!light) c.apron(L.copper, a - o, b - o, 96.36, 96.68, 0.38, 0.015, { seed: 21 + i });
    else c.pane({ kind: 3, color: L.copper.flat }, a - o, b - o, 96.3, 96.68, 0.1);
  });
  for (const [a, b] of piers) P.block(B, L.brick, a + o, b + o, -0.12, 0.5, up(B, a + o, -0.3), 100.05, { cap: null });
  for (const x of [10.02, 20.52]) pipe(P, c, x - o, 93.4, 100, 0.13);
  copperBand(P, c, 0, c.long, 100.02, low + 0.03, 0.17);
  if (!light) {
    // Letters of brushed metal over the entrance.
    word(P, c, L.letter, 5.32 - o, 97.12, 0.5, phone ? 0.09 : 0.05, 0.12, { kind: 5, color: "#8e9294" });
    // Dark metal closes the wall behind the sheds of copper, down to the ceiling.
    c.box(L.bronze, 0, c.long, 96.2, 96.67, -0.12, 0, { skip: "lrt" });
    // The ground floor lies back behind the piers.
    const back = along(B, 2.62, 0, 20.5), z0 = 93.26, z1 = 96.22;
    ceiling(P, B, [inB(innerLow), [25.3, 0], [25.3, 7.3], [0, 7.3]], z1, [0, 1]);
    glazing(P, back, 2.89, 5.0, z0, z1, [[2.93, 3.6, { view: 4 }], [3.6, 4.3, { view: 7 }], [4.3, 4.97, { view: 3 }]], { over: 0 });
    for (const [a, b] of [[[5.0, 2.62], [5.62, 1.0]], [[7.64, 1.0], [8.8, 2.62]]]) { const f = wall(B, a, b); f.box(L.bronze, 0, f.long, z0 - 0.35, z1, -0.08, 0, { skip: "tb" }); if (!phone) for (const u of [0.03, f.long / 2, f.long - 0.03]) f.box(L.frame, u - 0.02, u + 0.02, z0, z1, 0, 0.015, { skip: "tb" }); }
    const door = along(B, 1.0, 5.62, 7.64);
    door.box(L.bronze, 0, door.long, 95.72, z1, -0.1, 0.02); door.box(L.steel, 0.05, door.long - 0.05, 95.74, 95.9, 0.02, 0.09, { tint: "#77736b" });
    glazing(P, door, 0, door.long, z0, 95.74, [[0.05, 0.52, { view: 7 }], [0.52, 1.01, { view: 7 }], [1.01, 1.5, { view: 7 }], [1.5, 1.97, { view: 7 }]], { over: 0, post: 0.05 });
    // White film at the height of the eyes, so that nobody walks into the glass, with the round sticker of the town.
    for (const u of [0.55, 1.04]) { door.pane(L.white, u, u + 0.43, 94.32, 94.92, -0.035, { tint: "#d5d8d6" }); door.pane(L.signs, u + 0.1, u + 0.33, 94.5, 94.73, -0.016, { part: SIGN.sticker }); }
    const slant = wall(B, [7.64, 1.0], [8.8, 2.62]); slant.pane(L.signs, 0.7, 0.86, 94.75, 94.97, 0.012, { part: SIGN.letterbox }); slant.box(L.steel, 0.72, 0.84, 95.05, 95.2, 0, 0.03);
    glazing(P, back, 8.8, 9.9, z0, z1, [[8.86, 9.84, { door: 1, view: 4, poster: 0 }]]);
    glazing(P, back, 10.3, 14.4, z0, z1, [[10.36, 11.5, { door: 1, view: 0 }], [11.5, 12.6, { door: 1, view: 4 }], [12.6, 13.5, { film: 1, poster: 1 }], [13.5, 14.34, { film: 1, poster: 2 }]]);
    glazing(P, back, 14.7, 20.5, z0, z1, [[14.76, 15.7, { film: 1, poster: 3 }], [15.7, 16.66, { film: 1, poster: 0 }], [16.66, 17.62, { film: 1, poster: 4 }], [17.62, 18.58, { film: 1, poster: 1 }], [18.58, 19.54, { film: 1, poster: 2 }], [19.54, 20.44, { door: 1 }]]);
    // In the corner, the wall under the ceiling meets the one of the west side.
    const corner = cross(A, 0, 18.05, B, 1, 0.42), x1 = inB(corner)[0], low1 = along(B, 0.42, x1, 2.39);
    low1.field(L.brick, 0, low1.long, 93, 94.05); strip(P, low1, 0, low1.long, 94.05, 96.2, [[0.14 - x1, 1.12 - x1, 0, 5], [1.4 - x1, 2.3 - x1, 0.2, 4]]);
    const turn = inA(corner)[1] - inA(innerLow)[1] + 0.25; side(A, 18.05, inA(innerLow)[1], inA(innerLow)[1] + turn).field(L.brick, 0, turn, 93, z1);
    // The wall beside it turns the corner, and brick closes the gaps in the glass behind the piers.
    side(B, 2.39, 0.42, 2.74).field(L.brick, 0, 2.32, 93, z1);
    for (const [a, b] of [[2.39, 2.89], [9.9, 10.3], [14.4, 14.7]]) P.block(B, L.brick, a, b, 2.58, 2.74, 93, z1, { cap: null });
    for (const x of [6.6, 4, 9.3, 12.3, 16.2, 18.8]) downlight(P, B, x, x === 6.6 ? 0.3 : 1.2, z1);
    // The brick wall on the way out of the passage.
    side(B, 20.5, 2.62, 14.63).field(L.brick, 0, 12.01, 93, z1); P.block(B, L.brick, 23.65, 24.15, 2.9, 3.4, 93, z1, { cap: null });
  }

  // The courtyard's west side.
  const w = side(A, 18.05, 25.24, inA(innerLow)[1]);
  front(P, w, { piers: [[0.0, 0.48], [4.2, 4.7]], foot: 93.2, first: 0, last: 1, top: low + 0.03, eaves: 0.7, chance, band: 0.17, rows: { 0: [[[0.6, 1.6, 0, 5], [1.9, 2.95, 0.3, 4], [3.2, 4.1, 0, 5]], [[4.85, 5.75, 0.2, 5], [6.0, 7.0, 0, 4]]], 1: [[[0.62, 1.62, 0, 7], [1.9, 2.95, 0, 0], [3.2, 4.12, 0.1, 4]], [[4.84, 5.75, 0.5, 3], [6.0, 7.0, 0.62, 1]]] } });
  link(P, k);

  // The gable at the east end of the courtyard's north side, and the narrow gap to the old building.
  const e = side(B, 25.39, 0.5, 4.6); e.field(L.brick, 0, 4.1, 96.2, 100.02); copperBand(P, side(B, 25.39, 0, 4.6), 0, 4.6, 100.02, 100.75, 0.12, { seed: 8 });

  // The main wing's two gables toward the street. The northern one stands farther out, with a slot of glass between them.
  const g = side(B, 20.8, 7.25, 14.65), slot = [[6.72, 7.32, 100.75, 102.65], [6.72, 7.32, 97.7, 99.6], [6.72, 7.32, 94.0, 96.0]];
  gable(P, g, [[0, 100.3], [7.4, 100.3], [7.4, EAVES + SLOPE * 7.4 - 0.05], [0, EAVES - 0.05]], { holes: slot.slice(0, 1) }); g.field(L.brick, 6.1, 7.4, 93, 100.3, { holes: slot });
  for (const [a, b, c1, d1] of slot) { pane(P, g, a, b, c1, d1, { d: -0.1, view: 6 }); g.reveal(L.brick, a, b, c1, d1, 0, 0.1); }
  verge(g, [[-0.1, EAVES + 0.02], [7.4, EAVES + SLOPE * 7.4 + 0.05]]);
  const n = side(B, 22.3, 14.65, 20.4), high = EAVES + SLOPE * 5.75;
  gable(P, n, [[0, up(B, 22.5, 17)], [5.75, up(B, 22.5, 20)], [5.75, EAVES], [0, high]]); verge(n, [[-0.05, high + 0.05], [5.85, EAVES + 0.02]]);
  gable(P, along(B, 14.65, 20.8, 22.3), [[0, 93], [1.5, 93], [1.5, high], [0, high]]); verge(along(B, 14.65, 20.8, 22.3), [[0, high + 0.05], [1.5, high + 0.05]]);

  // North side, from the street's gable to the northern wing, then that wing, and what lies toward the garden in the west.
  const third = { last: 2, top: EAVES + 0.06, eaves: 0.86, chance };
  front(P, along(B, 20.4, 14.85, 22.3, false), { ...third, piers: [[0, 0.75], [6.95, 7.45]], foot: up(B, 18, 20.6) });
  front(P, side(B, 14.85, 20.4, 35.15), { ...third, piers: [[0, 2.3], [4.72, 5.25], [10.8, 11.35], [14.1, 14.75]], pipes: [5.0], foot: up(B, 15, 28), rows: Object.fromEntries([0, 1, 2].map((s) => [s, [[[2.42, 3.35], [3.7, 4.6]], [[5.36, 6.3], [6.6, 7.75], [8.1, 9.2], [9.6, 10.7]], [[11.44, 12.4], [12.75, 13.9]]].map((l) => l.map(([a, b]) => { const r = chance(); return [a, b, r < 0.35 ? 0 : r < 0.7 ? 0.3 + r * 0.4 : 0.97, floor(chance() * 8)]; }))])) });
  const end = along(B, 35.15, 7.5, 14.85, false), h1 = EAVES + SLOPE * 7.35, slots = [0, 1, 2].map((s) => [6.62, 7.2, FLOORS[s].sill, FLOORS[s].head]);
  gable(P, end, [[0, up(B, 11, 35.4)], [7.35, up(B, 9, 35.4)], [7.35, h1 - 0.05], [0, EAVES - 0.05]], { holes: slots }); for (const [a, b, c1, d1] of slots) { pane(P, end, a, b, c1, d1, { d: -0.1, view: 1 }); end.reveal(L.brick, a, b, c1, d1, 0, 0.1); } verge(end, [[-0.1, EAVES + 0.02], [7.35, h1 + 0.05]]);
  const end2 = along(B, 38.05, 1.65, 7.5, false), h2 = EAVES + SLOPE * 5.85;
  gable(P, end2, [[0, 91.2], [5.85, 91.2], [5.85, EAVES - 0.05], [0, h2 - 0.05]]); verge(end2, [[0, h2 + 0.05], [5.95, EAVES + 0.02]]);
  gable(P, side(B, 7.5, 35.15, 38.05), [[0, 93.5], [2.9, 93.5], [2.9, h2], [0, h2]]);
  front(P, side(B, 1.65, 20.4, 38.05, false), { ...third, piers: [[0, 0.7], [5.4, 5.9], [10.9, 11.4], [16.95, 17.65]], foot: 90.0 });
  const nw = along(B, 20.4, inB(outer)[0], 1.65, false);
  front(P, nw, { ...third, piers: [[0, 0.5], [4.1, 4.6], [9.6, 10.1], [14.9, 15.4], [nw.long - 0.75, nw.long]], foot: 90.4 });
  const ww = side(A, -2.35, 29.65, inA(outer)[1], false);
  front(P, ww, { ...third, piers: [[0, 0.7], [5.2, 5.7], [10.4, 10.9], [15.4, 15.9], [ww.long - 0.7, ww.long]], foot: 92.0 });
  const s1 = along(A, 29.65, -2.35, 3.38); gable(P, s1, [[0, up(A, -1, 29)], [5.73, up(A, 3, 29)], [5.73, EAVES + SLOPE * 5.65 - 0.05], [0, EAVES - 0.05]]); verge(s1, [[-0.1, EAVES + 0.02], [5.73, EAVES + SLOPE * 5.73 + 0.05]]);
  side(A, 3.38, 25.25, 29.65, false).field(L.brick, 0, 4.4, 93, 106.3);
  const s2 = along(A, 25.25, 3.38, 10.5); gable(P, s2, [[0, 100.4], [7.12, 100.4], [7.12, EAVES - 0.05], [0, EAVES + SLOPE * 7.12 - 0.05]]); verge(s2, [[0, EAVES + SLOPE * 7.12 + 0.05], [7.2, EAVES + 0.02]]);

  // The lower part between the west wing and the council hall.
  const bit = (x) => 101.02 + 0.386 * (x - 2.47);
  P.plate(A, L.roof, [[2.47, 19.3], [10.5, 19.3], [10.5, 25.25], [2.47, 25.25]], bit, { ...seam, along: [-1, 0] });
  front(P, side(A, 2.47, 19.3, 25.25, false), { piers: [[0, 0.4], [5.35, 5.95]], foot: up(A, 2, 22), last: 1, top: 101.05, eaves: 0.75, chance });
  // It stands farther out than the west wing's wall, so a short wall leads back to that.
  const nook = along(A, 25.25, 2.47, 3.4, false); gable(P, nook, [[0, 92.5], [0.93, 92.5], [0.93, 100.97], [0, bit(3.4) - 0.05]]); verge(nook, [[0, bit(3.4) + 0.05], [1.03, 101.05]]);
  const s3 = along(A, 19.3, 2.47, 10.5); gable(P, s3, [[0, up(A, 3, 19)], [8.03, 93], [8.03, bit(10.5) - 0.05], [0, 100.97]]); verge(s3, [[-0.1, 101.05], [8.03, bit(10.5) + 0.05]]);
  side(A, 10.5, 19.3, 25.25).seams(L.copper, 0, 5.95, FLAT - 0.1, bit(10.5) + 0.05, { cap: 0.08 });
  P.plate(A, L.roof, [[3.5, 16.7], [10.7, 16.7], [10.7, 19.3], [3.5, 19.3]], (x) => 100.98 + 0.25 * max(0, x - 4), { ...seam, along: [-1, 0] });
  for (const [x, east] of [[3.5, false], [10.7, true]]) side(A, x, 16.7, 19.3, east).seams(L.copper, 0, 2.6, east ? 100.5 : 96.2, east ? 102.7 : 101, { cap: 0.08 });

  gate(P, { side, along, up, chance });
}

/** The short piece at an angle between the courtyard's west side and the council hall, with a window of six-sided panes. */
function link(P, k) {
  const f = P.wall(C, [k, 9.44], inC(A([18.05, 25.24]))), l = f.long;
  copperBand(P, f, -0.1, l, 100.02, 100.75, 0.17, { seed: 13 });
  f.seams(L.copper, 0, l, 96.2, 97.9, { cap: 0.06, seed: 17 });
  honeycomb(P, f, 0.05, l - 0.05, 97.95, 100.0, { across: 4, deep: 0.16, curtain: false, tall: [98.15, 99.8] });
  if (P.light) return;
  // Below it, the ground floor lies back.
  const g = P.wall(C, [k - 0.9, 9.0], [k - 0.9, 14.1]);
  g.field(L.brick, 0, 5.1, 93.1, 94.0); strip(P, g, 0, 5.1, 94.0, 96.2, [[0.3, 1.5, 0, 4], [1.8, 3.2, 0, 5], [3.5, 4.8, 0.35, 4]]);
  ceiling(P, C, [[k - 0.9, 9.0], [k, 9.0], [k, 14.2], [k - 0.9, 14.2]], 96.2, [1, 0]);
  // Brick on both sides of it, to the wall under the council hall and to the pier of the west side.
  for (const [a, b] of [[[13.5, 9.1], [k - 0.9, 9.1]], [[k - 1.15, 14.1], inC(A([18.05, 25.24]))]]) { const s = P.wall(C, a, b); s.field(L.brick, 0, s.long, 93, 96.2); }
}

/** The gateway to Bahnhofstraße: rooms on brick piers over a drive that leads into the courtyard. */
function gate(P, { side, along, up, chance }) {
  const top = (y) => EAVES - 1.08 - SLOPE * (y - 7.35), E = 41.87, S = 4.62, N = 13.25, Z = 96.2, hipTop = 103.1, fall = 0.4;
  P.plate(B, L.roof, [[20.8, 7.35], [36, 7.35], [36.2, 7.6], [E, N], [22.3, N], [20.8, N]], (x, y) => top(y), { seam: 0.53 });
  P.plate(B, L.roof, [[36, S], [E, S], [E, N], [36.2, 7.6], [36, 7.35]], (x) => min(hipTop, hipTop - fall * (x - 36.1)), { seam: 0.53, along: [1, 0] });
  // The high side over the flat roofs, and those with their domes.
  along(B, 7.35, 20.8, 36).seams(L.copper, 0, 15.2, 100.6, hipTop, { cap: 0.09, seed: 31 });
  side(B, 36, S, 7.35, false).seams(L.copper, 0, 2.73, 100.6, hipTop, { cap: 0.09, seed: 32 });
  P.plate(B, L.gravel, [[25.4, S - 0.1], [36, S - 0.1], [36, 7.35], [25.4, 7.35]], 100.74, { step: 2 });
  const s0 = along(B, S, 25.39, 36); s0.field(L.brick, 0, 10.61, Z, 100.1); copperBand(P, s0, 0, 10.61, 100.1, 100.82, 0.1, { seed: 33 });
  P.block(B, L.copper, 33.2, 36.9, 1.2, S, 96.2, 100.9, { cap: null, sides: P.plain }); if (!P.plain) { side(B, 36.9, 1.2, S).seams(L.copper, 0, 3.42, 96.2, 100.9, { cap: 0.1 }); side(B, 33.2, 1.2, S, false).seams(L.copper, 0, 3.42, 96.2, 100.9, { cap: 0.1 }); }
  P.plate(B, L.gravel, [[33.2, 1.2], [36.9, 1.2], [36.9, S], [33.2, S]], 100.86);
  if (!P.plain) for (const [x, y] of [[25.95, 6.25], [34.2, 6.4], [35.2, 3.3]]) { P.block(B, L.steel, x - 0.62, x + 0.62, y - 0.45, y + 0.45, 100.7, 101.02, { tint: "#c9ccca" }); P.turned(B, L.plastic, [x, y], [[0.56, 101.02], [0.52, 101.16], [0.38, 101.3], [0.18, 101.37], [0, 101.39]], { sides: 12 }); }

  // The front toward the street, with five windows.
  const f = side(B, E, S, N), l = f.long, p = [[0.0, 0.66], [l - 0.82, l]], wins = [[0.8, 1.83, 0, 4], [2.15, 3.26, 0, 7], [3.6, 4.81, 0.42, 4], [5.13, 6.36, 0.24, 2], [6.65, 7.73, 0.24, 2]];
  f.field(L.brick, 0, l, Z, 99.95, { holes: [[0.66, l - 0.82, 97.95, 99.9]] });
  strip(P, f, 0.66, l - 0.82, 97.95, 99.9, wins); if (!P.light) f.apron(L.copper, 0.66, l - 0.82, 96.36, 96.68, 0.36, 0.015, { seed: 35 });
  copperBand(P, f, -0.02, l + 0.15, 99.87, 100.8, 0.16, { seed: 36 });
  pipe(P, f, 0.42, 92.8, 99.9, 0.12);
  // The pier at the northern corner belongs to both sides.
  for (const [a, b] of p) P.block(B, L.brick, E - 0.72, E + 0.12, S + a - (a ? 0 : 0.02), a ? N + 0.12 : S + b, up(B, E, S + a), 99.92, { cap: null });
  // Its south side is one plain wall whose edge follows the roof.
  const s = along(B, S, 36, E); gable(P, s, [[0, Z], [E - 36, Z], [E - 36, 100.75], [0, hipTop - 0.05]]); verge(s, [[0, hipTop + 0.05], [E - 36 + 0.12, 100.84]]);

  // The north side.
  const n = along(B, N, 22.3, E, false), rows = [[0.72, 4.95], [5.45, 10.35], [10.85, 15.45], [15.95, n.long]], posts = [[4.95, 5.45], [10.35, 10.85], [15.45, 15.95]];
  n.field(L.brick, 0, n.long, Z, 99.95, { holes: rows.map(([a, b]) => [a, b, 97.95, 99.9]) });
  rows.forEach(([a, b], i) => { strip(P, n, a, b, 97.95, 99.9, spread(P, a, b, chance)); if (!P.light) n.apron(L.copper, a, b, 96.36, 96.68, 0.36, 0.015, { seed: 41 + i }); });
  for (const [a, b] of posts) P.block(B, L.brick, E - b, E - a, N - 0.5, N + 0.12, up(B, E - b, N), 99.95, { cap: null });
  copperBand(P, n, -0.15, n.long, 99.87, 100.66, 0.16, { seed: 45 });
  // The last bit of it, beside the main wing's gable, has no window.
  const last = along(B, N, 20.8, 22.3, false); last.field(L.brick, 0, last.long, Z, 99.95); copperBand(P, last, 0, last.long, 99.87, 100.66, 0.16, { seed: 46 });
  if (P.light) return;

  // Under the rooms: boards on the ceiling with lights, a brick wall to the south with a notice board and lamps, and pillars that carry the middle.
  ceiling(P, B, [[20.5, S], [E, S], [E, N], [20.5, N]], Z, [0, 1]);
  const wall = along(B, S + 0.3, 25.0, E - 0.7), z0 = 92.6; wall.field(L.brick, 0, wall.long, z0, Z);
  P.block(B, L.brick, 26.0, 26.5, S, S + 0.55, 93, Z, { cap: null });
  if (!P.phone) {
    for (const [x, y] of [[23.4, 9], [27.4, 8.2], [31.4, 8.2], [35.4, 8.2], [39.4, 8.2], [22.6, 4]]) downlight(P, B, x, y, Z);
    const south = along(B, S + 0.3, 25.0, E - 0.7, false);
    // Seen from under the gateway, this wall faces north.
    south.field(L.brick, 0, south.long, z0, Z, { d: 0.01 });
    south.box(L.bronze, 4.2, 5.7, 94.2, 95.35, 0.01, 0.08); south.pane(L.signs, 4.26, 4.93, 94.25, 95.3, 0.096, { part: SIGN.info }); south.pane(L.signs, 4.97, 5.64, 94.25, 95.3, 0.096, { part: SIGN.poster(3) });
    south.box(L.bronze, 7.6, 8.75, 93.3, 95.6, 0.01, 0.05); south.ring(L.frame, 7.6, 8.75, 93.3, 95.6, 0.09, 0.02, 0.08);
    for (const u of [2.6, 6.7, 10.6]) { south.box(L.dark, u - 0.1, u + 0.1, 95.0, 95.25, 0.01, 0.12); south.box(L.lamp, u - 0.08, u + 0.08, 95.03, 95.18, 0.12, 0.136); }
  }
}

// ---- The council hall in copper ----

const HALL = [16.67, 16.8], SOFFIT = 96.2, PROFILE = [[0, 103.95], [1.5, 103.8], [3, 103.5], [4.5, 103.15], [6, 102.8], [7, 102.68], [16.8, 102.75]];
/** The height of the hall's upper edge, which falls from the front in a curve. */
const crest = (y) => valueAt(PROFILE, y);

/** A window of six-sided panes: upright bars, with squares standing on their corners between them. `across` is how many panes lie side by side. */
function honeycomb(P, f, u0, u1, z0, z1, { across = 6, deep = 0.28, curtain = true, tall, squares = true, edge = 0.1 } = {}) {
  const w = (u1 - u0) / across, mid = (z0 + z1) / 2, half = tall ? (tall[1] - tall[0]) / 2 : 1.5, a = min(0.47, w * 0.33), hs = min(0.45, (z1 - z0) * 0.115), d = -deep, thick = min(0.09, w * 0.075);
  f.reveal(L.copper, u0, u1, z0, z1, 0, deep + 0.02);
  // With this tint the viewer has light behind the curtain at night.
  if (curtain) f.pane(L.folds, u0, u1, z0, z1, d - 0.05, { tint: "#fdffff" }); else f.pane(L.glass, u0, u1, z0, z1, d - 0.05);
  if (P.light) return;
  f.ring(L.bronze, u0, u1, z0, z1, edge * 0.7, d - 0.04, d + 0.06);
  const bar = (p, q) => f.bar(L.bronze, p, q, thick, d - 0.03, d + 0.035), clip = (u) => max(u0, min(u1, u)), up = mid + hs, low = mid - hs, crown = mid + half, foot = mid - half;
  for (let i = 0; i <= across; i++) {
    const u = u0 + i * w, inside = i > 0 && i < across, [l, r] = [clip(u - a), clip(u + a)];
    if (inside) { bar([u, up], [u, crown]); bar([u, low], [u, foot]); }
    if (i < across) bar([u + a, mid], [u + w - a, mid]);
    const zl = l < u - 0.01, zr = r > u + 0.01;
    if (zl) { bar([l, mid], [u, up]); bar([u, low], [l, mid]); bar([u, crown], [u - a * 1.06, z1]); bar([u - a * 1.06, z0], [u, foot]); }
    if (zr) { bar([u, up], [r, mid]); bar([r, mid], [u, low]); bar([u + a * 1.06, z1], [u, crown]); bar([u, foot], [u + a * 1.06, z0]); }
    // Etched glass in the squares.
    if (squares) for (const g of [zl && [[l, mid], [u, low], [u, up]], zr && [[u, low], [r, mid], [u, up]]]) if (g) f.sheet(L.signs, g, d + 0.005, { uv: (x, z) => [(640 + 4 + ((x - u) / a + 1) * 86) / 1024, (4 + (1 - (z - mid) / hs) * 86) / 512], tint: "#e4ecef" });
  }
}

export function copperBuilding(m, light, phone) {
  const P = pen(m, { phone, light }), wall = P.wall, [X, Y] = HALL, joints = [101.12, 97.3], big = { cap: 0.22, joints, tints: 0.2, proud: 0.034 };
  // South front: two towers with the wide window of the council hall between them.
  const s = wall(A, [0, 0], [X, 0]), [a, b] = [3.98, 12.7];
  s.seams(L.copper, 0, a, SOFFIT, PROFILE[0][1], { ...big, seed: 51 }); s.seams(L.copper, b, X, SOFFIT, PROFILE[0][1], { ...big, seed: 52 });
  s.seams(L.copper, a, b, SOFFIT, 97.05, { seed: 53, cap: 0.05 }); s.seams(L.copper, a, b, 101.1, 102.3, { seed: 54 });
  honeycomb(P, s, a, b, 97.05, 101.1, { across: 6, deep: 0.28 });
  if (!light) { s.box(L.copper, a - 0.05, b + 0.05, 96.99, 97.06, -0.02, 0.09, { tint: "#d6dbd6" }); s.box(L.copper, a, b, 102.27, 102.33, -0.05, 0.06, { tint: "#dfe4df" }); word(P, s, L.white, 13.0, 101.33, 0.74, phone ? 0.1 : 0.06, 0.16, { kind: 4, color: "#b9bcbd" }); }
  // Roofs of lighter copper: over the towers they follow the curve, and between them a steep strip leads down to the front.
  const curve = (x, y) => crest(y), lip = (x, y) => (y < 1.4 ? 102.32 + (y / 1.4) * 1.14 : min(103.46, crest(y)));
  for (const [x0, x1] of [[0, a], [b, X]]) for (let i = 0; i < 4; i++) P.plate(A, L.roof, [[x0, i * 1.5], [x1, i * 1.5], [x1, min(5.7, i * 1.5 + 1.5)], [x0, min(5.7, i * 1.5 + 1.5)]], curve, { seam: 0.535, seed: 61 });
  for (const [y0, y1] of [[0, 1.4], [1.4, 3.05], [3.05, 4.5], [4.5, 5.7]]) P.plate(A, L.roof, [[a, y0], [b, y0], [b, y1], [a, y1]], lip, { seam: 0.535, seed: 62 });
  for (const [x, east] of [[a, true], [b, false]]) { const f = east ? wall(A, [x, 0], [x, 3.05]) : wall(A, [x, 3.05], [x, 0]), y = (u) => (east ? u : 3.05 - u), cuts = [0, 0.7, 1.4, 2.2, 3.05]; cuts.slice(1).forEach((v, i) => { const [p, q] = east ? [cuts[i], v] : [3.05 - v, 3.05 - cuts[i]]; f.sheet(P.plain ? { kind: 3, color: L.copper.flat } : L.copper, [[p, lip(0, y(p)) - 0.02], [q, lip(0, y(q)) - 0.02], [q, crest(y(q))], [p, crest(y(p))]]); }); }
  P.plate(A, L.gravel, [[0.12, 5.7], [X - 0.1, 5.7], [X - 0.1, Y - 0.12], [0.12, Y - 0.12]], 102.6, { step: 2 });
  // Its other sides.
  const west = wall(A, [0, Y], [0, 0]), east = wall(A, [X, 0], [X, 4.0]), north = wall(A, [X, Y], [0, Y]), back = wall(A, [X, 4.0], [X, Y]);
  west.seams(L.copper, 0, Y, SOFFIT, (u) => crest(Y - u), { ...big, seed: 55 }); east.seams(L.copper, 0, 4.0, SOFFIT, (u) => crest(u), { ...big, seed: 56 }); north.seams(L.copper, 0, X, SOFFIT, 102.75, { ...big, seed: 57 }); back.seams(L.copper, 0, Y - 4, 101.9, (u) => max(102.75, crest(u + 4)), { seed: 58 });
  if (P.light) return low(P);

  // The wing toward the courtyard, turned by 45 degrees.
  wing(P, big);
  // Edges of metal around the flat roofs.
  if (!phone) { for (const f of [west, north]) f.box(L.copper, 0, f === west ? Y - 5.6 : X, 102.74, 102.8, -0.2, 0.04, { tint: "#d9dfda" }); s.box(L.copper, 0, a, 103.93, 103.98, -0.12, 0.05, { tint: "#d9dfda" }); s.box(L.copper, b, X, 103.93, 103.98, -0.12, 0.05, { tint: "#d9dfda" });
    for (const [x, y, l] of [[17.75, 11.1, 1.2], [17.75, 12.9, 1.5], [17.75, 14.7, 0.9]]) { P.block(A, L.steel, x - 0.35, x + 0.35, y - l / 2, y + l / 2, 102.05, 102.85, { tint: "#d5d8d8" }); P.block(A, L.steel, x - 0.42, x + 0.42, y - l / 2 - 0.05, y + l / 2 + 0.05, 102.85, 102.9, { tint: "#c4c8c8" }); } }
  under(P);
}
const HIGH = 103.3, LEVEL = 102.2, ridgeAt = 3.3, edgeAt = -2, END = 17.95, NW = 9.44;
/** The wing's upper edge falls from its southeastern side to the middle and is level from there. */
const slant = (y) => (y < ridgeAt ? HIGH - ((y - edgeAt) * (HIGH - LEVEL)) / (ridgeAt - edgeAt) : LEVEL);
/** What the wing looks like from far away. */
function low(P) {
  const start = inC(A([16.67, 4.0]));
  for (const [f, u0, u1, z] of [[P.wall(C, [END, edgeAt], [END, ridgeAt]), 0, ridgeAt - edgeAt, (u) => slant(u + edgeAt)], [P.wall(C, [END, ridgeAt], [END, NW]), 0, NW - ridgeAt, LEVEL], [P.wall(C, [2.25, edgeAt], [END, edgeAt]), 0, END - 2.25, HIGH], [P.wall(C, [END, NW], [0, NW]), 0, END, LEVEL], [P.wall(A, [16.67, 4.0], inA(C([2.25, edgeAt]))), 0, 2.98, HIGH]]) f.seams(L.copper, u0, u1, SOFFIT, z);
  P.plate(C, L.roof, [[2.25, edgeAt], [END, edgeAt], [END, ridgeAt], start], (x, y) => slant(y)); P.plate(C, L.gravel, [[0, ridgeAt], [END, ridgeAt], [END, NW], [0, NW]], LEVEL);
  P.block(A, L.brick, 3.5, 15.5, 7.5, 16.8, 93, SOFFIT, { cap: null });
  P.block(C, L.brick, 3, 13.5, 4.8, NW, 93, SOFFIT, { cap: null });
  P.plate(A, L.wood, [[0, 0], [HALL[0], 0], HALL, [0, HALL[1]]], SOFFIT, { down: true });
  P.plate(C, L.wood, [[2.25, edgeAt], [END, edgeAt], [END, NW], [0, NW]], SOFFIT, { down: true });
  for (const [F, x, y] of PILLARS) pillar(P, F, x, y, 93, SOFFIT);
}
const PILLARS = [...[1.7, 8.35, 15.0].map((x) => [A, x, 1.5]), ...[6.6, 11.7].map((y) => [A, 1.7, y]), ...[2.85, 9.45, 16.1].map((x) => [C, x, 0]), [C, 16.1, 4.1], [C, 16.1, 8.2]];

function wing(P, big) {
  const wall = P.wall, end = wall(C, [END, edgeAt], [END, NW]), se = wall(C, [2.25, edgeAt], [END, edgeAt]), nw = wall(C, [END, NW], [0.2, NW]), notch = wall(A, [16.67, 4.0], inA(C([2.25, edgeAt])));
  end.seams(L.copper, 0, ridgeAt - edgeAt, SOFFIT, (u) => slant(u + edgeAt), { ...big, seed: 71 }); end.seams(L.copper, ridgeAt - edgeAt, NW - edgeAt, SOFFIT, LEVEL, { ...big, seed: 72, first: 1 });
  // On the side toward the trees there is a second window like the one of the council hall.
  const l = END - 2.25, [u0, u1] = [l - 9.6, l - 1.3];
  se.seams(L.copper, 0, u0, SOFFIT, HIGH, { ...big, seed: 73 }); se.seams(L.copper, u1, l, SOFFIT, HIGH, { ...big, seed: 74 }); se.seams(L.copper, u0, u1, SOFFIT, 97.05, { seed: 75, cap: 0.05 }); se.seams(L.copper, u0, u1, 101.1, HIGH, { seed: 76, cap: 0.2 });
  honeycomb(P, se, u0, u1, 97.05, 101.1, { across: 6, deep: 0.28 });
  nw.seams(L.copper, 0, nw.long, SOFFIT, LEVEL, { ...big, seed: 77 }); notch.seams(L.copper, 0, notch.long, SOFFIT, HIGH, { ...big, seed: 78 });
  const corner = inC(A([16.67, 4.0])), at = (y) => { const [p, q] = [inC(A([16.67, 0])), inC(A([16.67, 16.8]))]; return p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]); };
  P.plate(C, L.roof, [corner, [2.25, edgeAt], [END, edgeAt], [END, ridgeAt], [at(ridgeAt), ridgeAt]], (x, y) => slant(y), { seam: 0.535, seed: 63 });
  P.plate(C, L.gravel, [[at(ridgeAt), ridgeAt], [END - 0.12, ridgeAt], [END - 0.12, NW - 0.12], [at(NW), NW - 0.12]], LEVEL - 0.12, { step: 2 });
  if (!P.phone) { end.box(L.copper, ridgeAt - edgeAt, NW - edgeAt, LEVEL - 0.02, LEVEL + 0.04, -0.2, 0.045, { tint: "#d9dfda" }); nw.box(L.copper, 0, nw.long, LEVEL - 0.02, LEVEL + 0.04, -0.2, 0.045, { tint: "#d9dfda" }); se.box(L.copper, 0, l, HIGH - 0.02, HIGH + 0.03, -0.12, 0.045, { tint: "#d9dfda" }); }
}

/** What stands under the hall: pillars, a wooden ceiling whose boards change their direction, brick walls, and the entrance to the council's rooms. */
function under(P) {
  const wall = P.wall, z0 = 92.95, floor0 = 93.3, Z = SOFFIT, p = [15.5, 7.5], r = [15.5, 11.2], q = inA(C([6.0, 4.9])), turn = inA(C([2.25, edgeAt]));
  // The boards run from front to back under the hall and across the wing, and meet along a line from the corner of the brick wall.
  ceiling(P, A, [[0, 0], [16.67, 0], [16.67, 4.0], p, [p[0], 16.8], [0, 16.8]], Z, [0, 1]);
  ceiling(P, C, [inC(A(p)), inC(A([16.67, 4.0])), inC(A(turn)), [END, edgeAt], [END, NW], [0.2, NW]], Z + 0.02, [0, 1]);
  for (const [F, x, y] of PILLARS) pillar(P, F, x, y, F.ground([x, y]) - 0.2, Z);
  if (!P.phone) for (const [F, x, y] of [[A, 5, 2.6], [A, 11.7, 2.6], [A, 5, 5.6], [A, 11.7, 5.6], [A, 14.2, 4.2], [C, 5.6, 2.4], [C, 8.6, 2.4], [C, 11.6, 2.4], [C, 14.9, 2.2], [C, 14.9, 6.4], [C, 11.6, -0.9], [C, 6.6, -0.9]]) downlight(P, F, x, y, Z);
  // Brick walls with the entrance to the council's rooms between them.
  const s = wall(A, [3.5, 7.5], [15.5, 7.5]), brick = (f, u0 = 0, u1 = f.long) => f.field(L.brick, u0, u1, z0, Z);
  brick(s, 0, 6.2); brick(s, 11.4, 12); brick(wall(A, [9.7, 7.5], [9.7, 7.8])); wall(A, [14.9, 7.8], [14.9, 7.5]).field(L.brick, 0, 0.3, z0, Z);
  const d = wall(A, [9.7, 7.8], [14.9, 7.8]); glazing(P, d, 0, 5.2, floor0, Z, [[0.05, 0.82, { view: 7 }], [0.82, 1.86, { door: 1, view: 4 }], [1.86, 2.96, { door: 1, view: 3 }], [2.96, 4.05, { door: 2, view: 7, poster: 4 }], [4.05, 5.15, { door: 2, view: 4 }]], { over: 0.66 });
  d.pane(L.signs, 3.2, 3.84, 95.72, 96.02, 0.02, { part: SIGN.entrance });
  const e = wall(A, p, r); brick(e); e.box(L.bronze, 1.05, 1.5, 94.45, 95.35, 0, 0.03, { skip: "f" }); e.pane(L.signs, 1.05, 1.5, 94.45, 95.35, 0.03, { part: SIGN.plaque });
  const g = wall(A, r, q), h = wall(C, [6.0, 4.9], [10.3, 4.75]), c2 = { curtain: true };
  glazing(P, g, 0, g.long, floor0, Z, [[0.05, g.long / 2, c2], [g.long / 2, g.long - 0.05, c2]], { over: 0.66 }); glazing(P, h, 0, h.long, floor0, Z, [0, 1, 2, 3].map((i) => [0.05 + (i * (h.long - 0.1)) / 4, 0.05 + ((i + 1) * (h.long - 0.1)) / 4, c2]), { over: 0.66 });
  brick(wall(C, [10.3, 4.75], [13.5, 4.65])); brick(wall(C, [13.5, 4.65], [13.5, 9.2]));
  const w = wall(A, [3.5, 19.3], [3.5, 7.5]); brick(w, 0, 5.8); brick(w, 7.9, 11.8); glazing(P, w, 5.8, 7.9, floor0, Z, [[5.86, 6.85, { door: 1, view: 7 }], [6.85, 7.84, { door: 1, view: 0 }]], { d: -0.25, over: 0.66 });
  // The door lies back, so the wall has a thickness on both sides of it.
  for (const [y0, y1] of [[11.2, 11.4], [13.5, 13.7]]) P.block(A, L.brick, 3.512, 3.9, y0, y1, z0, Z, { cap: null });
  brick(wall(A, [11, 16.8], [3.5, 16.8]));
}

/** Where people walk under the building: from one spot to another, this wide. The rest of it stops them. On an open side a way reaches past the walls, and at a wall it ends where people stop. */
export const WAYS = [
  // Under the council hall, before its glass and west of the brick wall, and under the wing toward the courtyard.
  [A, [-0.9, 3.3], [17.6, 3.3], 8.4], [A, [1.3, -0.9], [1.3, 17.6], 4.4], [C, [0, 0.85], [END + 0.9, 0.85], 7.5], [C, [16.25, 0], [16.25, NW + 0.9], 5.3],
  // Before the entrance, on both sides of its lobby.
  [B, [-0.9, 0.05], [26, 0.05], 1.9], [B, [3.7, 0], [3.7, 2.2], 2.5], [B, [9.2, 0.85], [26, 0.85], 3.5],
  // From there past the brick pier to the gateway, and through that to Bahnhofstraße.
  [B, [22.8, -0.9], [22.8, 14.1], 4.4], [B, [21, 9.5], [42.8, 9.5], 9.1],
  // Under the link of copper to the old building.
  [B, [32.4, 2.9], [37.8, 2.9], 3.4],
].map(([F, a, b, width]) => ({ width, height: 2.9, ends: [F.earth(a), F.earth(b)] }));
