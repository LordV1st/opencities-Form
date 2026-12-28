// Draws Haus Geist near Oelde, a castle in the water: the manor house, the gatehouse with its portal, the bridge and the wall along the moat. Run it from the main folder:
//   node site/scripts/art/oelde-haus-geist.mjs
// The walls follow photos and a 3D mesh that were only looked at and measured: every picture on them is drawn by code.
import { stones } from "./oelde-gotik-kit.mjs";
import { dormer, eave, facet, slates, textured } from "./oelde-kirchen-kit.mjs";
import { cloud, fromSvg, hash, putOnMap } from "./oelde-park-kit.mjs";
import { arched, boards, bricks, frameOn, pantiles, pavers, pen, rad, relief, rgb, sandstone, spotOn } from "./oelde-rathaus-kit.mjs";

const { abs, cos, hypot, max, min, PI, round, sin } = Math;
/** The manor's grid: x runs along its southern front to the east. */
const G = frameOn(438150, 5743181, 4.2);
/** The gatehouse's grid: x runs through the gate into the courtyard, and y along its front to the north. */
const T = frameOn(438123.46, 5743172.43, 5.8);
const LOW = 87, YARD = 90.05, EAVE = 101.4, ROAD = 90;
/** The windows of the manor's three floors: the lower and the upper edge of their stone frames. */
const UP = [97.6, 100.45], MID = [93.5, 96.35], BASE = [91, 92.3];

// ---- Pictures ----

const sash = (() => { const w = "#eeece4", bar = (x, y, W, H) => `<rect x="${x}" y="${y}" width="${W}" height="${H}" fill="${w}"/>`, xs = [18, 71, 141, 194], ys = [14, 88, 176, 252, 328, 404]; return fromSvg(256, 512, `<rect width="256" height="512" fill="${w}"/>${ys.map((y, j) => xs.map((x, i) => `<rect x="${x}" y="${y}" width="44" height="${j < 2 ? 66 : 68}" fill="${["#2f3b45", "#3a4752", "#28323a", "#45535e"][(i * 3 + j * 5) % 4]}"/>`).join("")).join("")}${bar(118, 0, 20, 512)}${bar(0, 158, 256, 12)}<path d="M128 0v512M0 170h256" stroke="#c4c1b6" stroke-width="2"/>`); })();
const arms = fromSvg(256, 330, `<rect width="256" height="330" fill="#c9c2b0"/><g fill="none" stroke="#8d8571" stroke-width="5"><path d="M14 14h228v302H14z"/><path d="M60 120h58v62q0 34-29 46q-29-12-29-46z" fill="#b8b09c"/><path d="M138 120h58v62q0 34-29 46q-29-12-29-46z" fill="#b8b09c"/><path d="M78 96q50-46 100 0M96 66q32-34 64 0M40 130q-20 60 24 118M216 130q20 60-24 118M60 262q68 34 136 0"/><path d="M70 140l38 44M108 140l-38 44M152 146h30M152 164h30M152 182h30"/></g><g fill="#a69e8a"><circle cx="128" cy="44" r="14"/><circle cx="66" cy="78" r="11"/><circle cx="190" cy="78" r="11"/></g>`);
/** Stone blocks whose faces are carved into rows of small pits, as on the portal. */
const bossed = relief(512, 256, (u, v) => { const x = u * 6, y = v * 3, row = Math.floor(y), i = Math.floor(x + (row % 2) * 0.5), a = x + (row % 2) * 0.5 - i - 0.5 + (hash(i, row, 3) - 0.5) * 0.4, b = y - row - 0.5 + (hash(i, row, 7) - 0.5) * 0.36, pit = max(0, 1 - hypot(a * 1.5, b * 1.9) * 1.7), g = cloud(u, v, 40, 5, 3) - 0.5, c = cloud(u, v, 5, 9, 3); return [...rgb("#a99a78").map((e, k) => e * (0.96 - pit * 0.5 + g * 0.34 + (c - 0.5) * 0.3) - k * 4 * c), 0.75 - pit * 0.75 + g * 0.2]; });
const PICTURES = [
  bricks({ w: 768, h: 640, across: 12, rows: 32, tones: ["#9c5a43", "#a9664c", "#8c4d3b", "#b5745a", "#7c463a", "#a05f49"], joint: "#c6b5a1", gap: 0.17, k: 41 }),
  bricks({ w: 768, h: 640, across: 11, rows: 30, tones: ["#a4523a", "#b86a4d", "#8b4534", "#b07a60", "#995040", "#b99a84", "#7d4538"], joint: "#c3b4a1", gap: 0.2, pits: 1.3, k: 47 }),
  stones(1024, 640, { W: 4, H: 2.5, high: [0.06, 0.2], long: [0.14, 0.6], tones: ["#c2bba8", "#b3ac99", "#cfc8b6", "#a59d89", "#bdb091", "#99927f"], joint: "#8e8672", gap: 0.014, rough: 1.4, spread: 0.24, common: 1.6, wave: 0.03, k: 89 }),
  sandstone({ base: "#cfc6b2", k: 12 }), slates({ tones: ["#545a64", "#50565f", "#585e67", "#4d535c", "#5b6069"], lichen: 0.08, k: 27 }), pantiles({ tones: ["#bd6a50", "#b8654b", "#c27056", "#b36049", "#c5765c"], k: 19, patches: 18 }), sash,
  boards({ colors: ["#4d4239", "#3f362f", "#302924"], n: 6, k: 37, groove: 0.04 }), bossed, pavers({ colors: ["#8f897f", "#7e7970", "#a09a8e", "#746f68", "#96897a"], joint: "#5d584f", across: 9, rows: 9, gap: 0.07, k: 23 }), arms, pantiles({ tones: ["#6a655e", "#5f5b55", "#746d64", "#57534e", "#7a6a5e"], k: 29 }),
];
const L = {
  brick: textured(0, [2.96, 2.46], "#9d6450", 2), dark: textured(0, [2.96, 2.46], "#7c5145", 2, { color: "#cbb9b2" }), old: textured(1, [2.7, 2.3], "#a56a54", 2), violet: textured(0, [2.6, 2.3], "#8a6e69", 2, { color: "#d8d2d8" }), rubble: textured(2, [4, 2.5], "#b6af9c", 1),
  frame: textured(3, [1.6, 1.6], "#cfc6b2", 1), sand: textured(3, [1.6, 1.6], "#b89a66", 1, { color: "#e2c08a" }), gray: textured(3, [1.6, 1.6], "#a9a797", 1, { color: "#cfd0c4" }), slate: textured(4, [2.2, 2.3], "#585e67", 3), tile: textured(5, [1.75, 2.05], "#bd674c", 9), shade: textured(11, [1.75, 2.05], "#67605b", 9),
  sash: { kind: 11, color: "#ffffff", picture: 6, flat: "#8b949b", under: 8 }, wood: textured(7, [0.9, 2.4], "#43392f", 7), beam: textured(7, [0.9, 2.4], "#7b736a", 7, { color: "#f0e8de" }), bossed: textured(8, [0.9, 0.42], "#a08f6c", 1), bossedGray: textured(8, [0.9, 0.42], "#9a937f", 1, { color: "#e2e2de" }), setts: textured(9, [1.1, 1.1], "#8a847a", 1), arms: textured(10, undefined, "#bfb8a6", 1),
  green: { kind: 0, color: "#4a5636" }, white: { kind: 4, color: "#eeece4" }, cornice: { kind: 4, color: "#dfdacd" }, zinc: { kind: 5, color: "#5a5e62" }, lead: { kind: 3, color: "#73807c" }, iron: { kind: 5, color: "#26282a" }, soffit: { kind: 7, color: "#5a5148" }, black: { kind: 7, color: "#1c1816" }, plaque: { kind: 4, color: "#e8e8e4" }, sheet: { kind: 3, color: "#a5a7a6" },
};

/** Bricks that stand upright around an arch from [u, z] `rim`, `high` meters long, on a face `d` meters in front of the wall. */
function soldiers(f, P, look, rim, high, d, middle) {
  let s = 0; const out = rim.map(([u, z]) => { const [x, y] = [u - middle[0], z - middle[1]], l = hypot(x, y); return [u + (x / l) * high, z + (y / l) * high]; });
  for (let i = 0; i + 1 < rim.length; i++) { const [a, b, c, e] = [rim[i], rim[i + 1], out[i + 1], out[i]], n = s + hypot(c[0] - e[0], c[1] - e[1]); P.quad(look, [a, e, c, b].map(([u, z]) => f.at(u, d, z)), { uv: [[0, s], [high, s], [high, n], [0, n]].map((v) => spotOn(look, ...v)) }); s = n; }
}

// ---- Openings ----

/** A window with a frame of stone: `z` holds the lower and the upper edge of the frame, which is `side` wide. `flat` has a straight top instead of a shallow arch. */
const WINDOW = { wide: 1.84, side: 0.31, foot: 0.17, head: 0.27 };
const glassOf = ({ c, z: [z0, z1], flat, wide = WINDOW.wide }, n) => { const w = wide - 2 * WINDOW.side, top = z1 - WINDOW.head; return flat ? [[c - w / 2, z0 + WINDOW.foot], [c + w / 2, z0 + WINDOW.foot], [c + w / 2, top], [c - w / 2, top]] : arched(c, w, z0 + WINDOW.foot, top - 0.13, top, n); };
function window(P, f, o) {
  const { c, z: [z0, z1], look = L.frame, flat, wide = WINDOW.wide, low = false } = o, n = P.phone ? 4 : 8, w = wide - 2 * WINDOW.side, glass = glassOf(o, n), [g0, g1] = [z0 + WINDOW.foot, z1 - WINDOW.head], part = low ? [0, 0, 1, 0.52] : [0, 0, 1, 1];
  if (P.light) return f.pane(L.sash, c - w / 2 - 0.12, c + w / 2 + 0.12, g0, g1, 0.03, { part });
  const outer = flat ? [[c - wide / 2, z0], [c + wide / 2, z0], [c + wide / 2, z1], [c - wide / 2, z1]] : arched(c, wide, z0, z1 - 0.17, z1, n);
  f.solid(look, outer, -0.01, 0.035, { holes: [glass] }); f.solid(look, glass, 0.035, -0.2, { front: false });
  f.sheet(L.sash, glass, -0.17, { uv: (u, z) => [0.002 + (0.996 * (u - c + w / 2)) / w, part[1] + 0.002 + (part[3] - part[1] - 0.004) * (1 - (z - g0) / (g1 - g0))] });
  if (P.phone) return;
  // The bars that hold the four wings stand out from the panes.
  const cross = low ? g0 + (g1 - g0) * 0.33 : g0 + (g1 - g0) * 0.67; f.box(L.white, c - 0.045, c + 0.045, g0, g1 - 0.02, -0.17, -0.115, { skip: "tb" }); if (!low) f.box(L.white, c - w / 2, c + w / 2, cross - 0.04, cross + 0.04, -0.17, -0.11, { skip: "lr" });
  f.box(look, c - wide / 2 - 0.02, c + wide / 2 + 0.02, z0 - 0.02, z0 + 0.09, 0.03, 0.07, { skip: "b" });
}
/** A wall of the manor with its windows, and a door or other holes. */
function front(P, f, look, list, { z0 = LOW, z1 = EAVE, holes = [], tall } = {}) {
  if (P.light) f.field(look, 0, f.long, z0, z1); else f.sheet(look, tall ?? [[0, z0], [f.long, z0], [f.long, z1], [0, z1]], 0, { holes: [...list.map((o) => glassOf(o, P.phone ? 4 : 8)), ...holes] });
  for (const o of list) window(P, f, o);
}

// ---- The manor house ----

const X0 = -15.1, X1 = 10.3, X2 = 22, Y0 = 3.95, Y1 = 7.35, Y2 = 17.9;
/** The outline of the manor, `off` meters inside its walls. */
const outline = (off) => [[X0 + off, Y1 + off], [X1 + off, Y1 + off], [X1 + off, Y0 + off], [X2 - off, Y0 + off], [X2 - off, Y2 - off], [X0 + off, Y2 - off]];

function manor(P) {
  const S = P.wall(G, [X0, Y1], [X1, Y1]), W = P.wall(G, [X1, Y1], [X1, Y0]), S2 = P.wall(G, [X1, Y0], [X2, Y0]), E = P.wall(G, [X2, Y0], [X2, Y2]), N = P.wall(G, [X2, Y2], [X0, Y2]), W0 = P.wall(G, [X0, Y2], [X0, Y1]);
  const at = (from, way) => (list, z, more) => list.map((x) => ({ c: (x - from) * way, z, ...more })), s = at(X0, 1), s2 = at(X1, 1), n = at(X2, -1), e = at(Y0, 1), low = { low: true };
  const south = [-12.5, -9.4, -6.2, -2.95, 0.05, 3, 5.95, 8.85], wing = [13, 16.25, 19.35], north = [19.2, 15.9, 12.1, 8.4, 4.7, 0.9, -3, -6.5, -9.9], east = [6.1, 9.5, 12.7, 15.9];
  const door = arched(-2.95 - X0, 1.2, YARD + 0.1, 91.95, 92.22, 8), side = arched(-12.45 - X0, 0.95, YARD + 0.35, 92.1, 92.25, 6);
  front(P, S, L.brick, [...s(south, UP), ...s(south, MID), ...s([-9.4, -6.2, 0.05, 3, 8.85], BASE, low), ...s([5.95], BASE, { low: true, look: L.sand })], { holes: P.light ? [] : [door, side] });
  front(P, S2, L.brick, [...s2(wing, UP), ...s2(wing, MID), ...s2(wing, [90.6, 92.2], low)]);
  front(P, W, L.brick, [{ c: Y1 - 5.55, z: UP }, { c: Y1 - 5.55, z: MID }, { c: Y1 - 5.55, z: [90.2, 92.3] }]);
  front(P, E, L.dark, [...e(east, UP), ...e(east, MID), ...e(east, [90.9, 92.2], low)]);
  front(P, N, L.dark, [...n(north, UP), ...n(north, MID), ...n([15.9, 12.1], [90.2, 91.95]), ...n([4.7, 0.9, -3, -6.5, -9.9], [90.85, 92.2], low)]);
  front(P, W0, L.dark, [{ c: 5.45, z: UP, look: L.sand, flat: true, wide: 1.7 }, { c: 5.45, z: MID, look: L.gray, flat: true, wide: 1.8 }, { c: 5.45, z: [90.75, 92.25], look: L.gray, flat: true, wide: 1.8, low: true }]);
  // A foot of rough limestone stands in the moat.
  const foot = 89.95; for (const [f, a, b] of [[N, 0, N.long], [E, 3.5, E.long], [W0, 0, 5]]) { f.box(L.rubble, a, b, LOW, foot, -0.05, 0.14, { skip: "b" }); if (!P.light) f.box(L.frame, a, b, foot, foot + 0.12, 0, 0.17, { skip: "b" }); }
  if (!P.phone && !P.light) for (const x of [0.9, -3.1, -7, -10.4]) { const c = X2 - x; f3(N, c); }
  function f3(f, c) { f.box(L.black, c - 0.22, c + 0.22, 88.75, 89.25, 0.1, 0.15); f.ring(L.frame, c - 0.34, c + 0.34, 88.63, 89.37, 0.12, 0.13, 0.19); }

  // The cornice, the gutters and smooth strips of stone at the corners toward the courtyard.
  for (const [f, a, b] of [[S, -0.3, S.long], [S2, -0.3, S2.long + 0.3], [E, -0.3, E.long + 0.3], [N, -0.3, N.long + 0.3], [W0, -0.3, W0.long + 0.3], [W, 0, W.long + 0.3]]) { if (P.light) { f.box(L.cornice, a, b, 101, 101.35, 0, 0.3, { skip: "lr" }); continue; } f.box(L.cornice, a, b, 101.14, 101.36, 0, 0.3); f.box(L.cornice, a + 0.18, b - (b > f.long ? 0.18 : 0), 100.98, 101.14, 0, 0.12); }
  const strip = (f, a, b) => f.box(L.frame, a, b, 88.6, 100.98, 0, 0.06, { skip: "tb" }); if (!P.light) { strip(S, 0, 0.5); strip(S2, -0.06, 0.48); strip(S2, S2.long - 0.48, S2.long + 0.06); strip(W, W.long - 0.48, W.long + 0.06); strip(E, -0.06, 0.4); }
  const O = 0.5, o = outline(-O), board = L.soffit, zinc = L.iron;
  for (let i = 0; i < 6; i++) { const [a, b] = [o[i], o[(i + 1) % 6]]; eave(P, G, { board, zinc }, a, b, EAVE, O, { high: 0.1, low: 90.2, pipes: { 0: [0.985], 2: [0.93], 4: [0.03, 0.97] }[i] ?? [] }); }
  if (!P.light && !P.phone) for (const x of [-4.45, -1.5, 4.5]) S.box(L.brick, x - X0 - 0.06, x - X0 + 0.06, 92.4, 100.7, 0, 0.035, { skip: "tb" });

  // The doors, and over the main one the stone with the arms of the builders.
  if (P.light) S.pane(L.black, -3.55 - X0, -2.35 - X0, YARD, 92.2, 0.03);
  else {
    for (const [ring, w, c, look] of [[door, 1.2, -2.95 - X0, L.sand], [side, 0.95, -12.45 - X0, L.frame]]) { const out = arched(c, w + 0.44, ring[0][1], ring[2][1] + 0.05, max(...ring.map((p) => p[1])) + 0.24, 8); S.solid(look, out, -0.01, 0.045, { holes: [ring] }); S.solid(look, ring, 0.045, -0.3, { front: false }); S.sheet(L.wood, ring, -0.28); S.box(L.frame, c - w / 2 - 0.3, c + w / 2 + 0.3, YARD - 0.4, ring[0][1], -0.3, 0.42); }
    const c = -2.95 - X0; S.box(L.frame, c - 0.44, c + 0.44, 92.44, 93.42, 0, 0.05); S.pane(L.arms, c - 0.42, c + 0.42, 92.46, 93.4, 0.07, { part: [0, 0, 1, 1] });
    if (!P.phone) { S.box(L.iron, c - 1.12, c - 0.92, 91.8, 92.15, 0.16, 0.36); S.box(L.iron, c - 1.04, c - 1, 92.2, 92.24, 0, 0.3); S.box(L.black, c - 0.012, c + 0.012, YARD + 0.12, 92.2, -0.28, -0.265); }
  }

  // The roof has two slopes on every side. The lower one ends in a flatter foot, and the upper one stands out a little over it.
  const rings = [[-O, EAVE], [-0.02, 101.98], [1.5, 105.38]].map(([d, z]) => outline(d).map((p) => [...p, z]));
  for (let j = P.light ? 1 : 0; j + 1 < rings.length; j++) for (let i = 0; i < 6; i++) { const k = (i + 1) % 6, r0 = P.light ? rings[0] : rings[j]; facet(P, G, L.slate, [r0[i], r0[k], rings[j + 1][k], rings[j + 1][i]]); }
  const edge = outline(1.36).map((p) => [...p, 105.37]), [a, b, c, d, g, h] = edge, top = 108.95, west = [-11, 12.62, top], joint = [16.15, 12.62, top], end = [16.15, 9, top];
  if (!P.light) edge.forEach((p, i) => { const q = edge[(i + 1) % 6], f = P.wall(G, p, q); f.pane({ kind: 3, color: "#33383f" }, 0, f.long, 105.3, 105.38, 0.005); P.quad({ kind: 3, color: "#2c3036" }, [f.at(0, -0.2, 105.3), f.at(f.long, -0.2, 105.3), f.at(f.long, 0.005, 105.3), f.at(0, 0.005, 105.3)]); });
  for (const face of [[a, b, joint, west], [b, c, end, joint], [c, d, end], [d, g, joint, end], [g, h, west, joint], [h, a, west]]) facet(P, G, L.slate, face);
  if (!P.light) { P.rod(G, L.lead, [west, joint, end], 0.07, { sides: 5 }); for (const [p, q] of [[a, west], [h, west], [c, end], [d, end], [g, joint]]) P.rod(G, L.slate, [p, q], 0.05, { sides: 4, ends: false }); }

  // Dormers with wooden shutters. The one over the door goes down to the eaves, because goods were pulled up there.
  const small = { w: 0.95, h: 0.86, tip: 0.42, rise: 2.24, over: 0.2 }, z = 103.25, off = -0.02 + (z - 101.98) / 2.24, looks = { front: L.wood, slate: L.slate, edge: L.soffit };
  const row = (deg, list) => { for (const p of list) dormer(P, G, looks, [...p, z], deg, small); };
  row(-90, [-11.05, -6.1, 3.25, 8.4].map((x) => [x, Y1 + off - 0.06])); row(-90, [13.55, 18.4].map((x) => [x, Y0 + off - 0.06])); row(90, [16.6, 10.4, 3.1, -4.3, -11.1].map((x) => [x, Y2 - off + 0.06])); row(180, [14, 11.2].map((y) => [X0 + off - 0.06, y]));
  dormer(P, G, looks, [-1.3, Y1 - 0.1, 101.5], -90, { w: 1.2, h: 2.35, tip: 0.55, rise: 2.24, over: 0.24 }); if (!P.light) S.box(L.frame, -1.95 - X0, -0.65 - X0, 101.2, 101.52, 0, 0.55);

  // In the east, a wide gable with a flat roof stands over the middle of the wall.
  const f = E, [y0, y1, m] = [7.3 - Y0, 15.1 - Y0, 11.2 - Y0], tall = [[y0, 101], [y1, 101], [y1, 103.42], [m, 105.2], [y0, 103.42]]; f.sheet(L.dark, tall, 0.01);
  for (const [p, q] of [[[y0 - 0.4, 103.33], [m, 105.33]], [[m, 105.33], [y1 + 0.4, 103.33]]]) { const z = (u) => p[1] + ((q[1] - p[1]) * (u - p[0])) / (q[0] - p[0]), into = (v) => (v > 105.3 ? 1.6 : 0.62), four = [[p[0], 0.45, p[1]], [q[0], 0.45, q[1]], [q[0], -into(q[1]), q[1]], [p[0], -into(p[1]), p[1]]]; facet(P, ([u, d, h]) => G([X2 + d, Y0 + u, h]), L.slate, four.map(([u, e, h]) => [u, e, h]), { step: 9 }); if (!P.light) f.bar(L.soffit, [p[0], z(p[0]) - 0.09], [q[0], z(q[0]) - 0.09], 0.16, 0.38, 0.46); }
  if (!P.light) for (const u of [m - 1.5, m + 1.5]) { f.box(L.frame, u - 0.5, u + 0.5, 102.2, 103.4, 0, 0.05); f.pane(L.sash, u - 0.36, u + 0.36, 102.32, 103.28, 0.07, { part: [0, 0, 1, 0.52] }); }
  // Chimneys, and a window in the roof.
  for (const [x, y, w, t] of [[-8.4, 12.2, 0.95, 109.75], [10.2, 12.5, 0.95, 109.8], [17.2, 10.9, 0.85, 109.6]]) { P.block(G, L.brick, x - w / 2, x + w / 2, y - 0.35, y + 0.35, 107, t, { cap: L.brick }); if (!P.light) P.block(G, L.brick, x - w / 2 - 0.05, x + w / 2 + 0.05, y - 0.4, y + 0.4, t - 0.24, t - 0.1, { cap: L.brick, under: L.brick }); }
}

// ---- The gatehouse ----

const DEEP = 13.85, SIDE = 13.7, RIDGE = 103.4, STEEP = 1.034, half = 6.95, edgeAt = (x) => RIDGE - abs(x - half) * STEEP;
/** The middle of the gate, and the front of the gatehouse on which `u` runs from the north to the south. */
const GATE = 11, HALF = 1.21, LINTEL = 93.64;

/** A figure without arms free, as on the portal: it grows out of a pillar that gets narrower toward its foot, and crosses its arms. */
function herm(P, f, look, [u, z], high, beard) {
  const k = high / 1.76, W = ([d, a, h]) => f.at(a, d, h), sides = P.phone ? 6 : 12, d = 0.13, ball = (r, h, wide = r) => P.turned(W, look, [d + 0.02, u], Array.from({ length: 7 }, (_, i) => { const t = (i / 6 - 0.5) * PI; return [max(0, wide * cos(t)), h + r * sin(t)]; }), { sides });
  f.solid(look, [[u - 0.11 * k, z + 0.1], [u + 0.11 * k, z + 0.1], [u + 0.19 * k, z + 0.78 * k], [u - 0.19 * k, z + 0.78 * k]], 0.05, 0.17); f.box(look, u - 0.17 * k, u + 0.17 * k, z, z + 0.1, 0.05, 0.2);
  P.turned(W, look, [d, u], [[0.17 * k, z + 0.76 * k], [0.15 * k, z + 0.92 * k], [0.21 * k, z + 1.16 * k], [0.22 * k, z + 1.3 * k], [0.08 * k, z + 1.38 * k], [0.065 * k, z + 1.44 * k]], { sides }); ball(0.125 * k, z + 1.53 * k, 0.095 * k);
  if (beard) P.turned(W, look, [d + 0.07, u], [[0, z + 1.28 * k], [0.06 * k, z + 1.38 * k], [0.075 * k, z + 1.47 * k], [0, z + 1.5 * k]], { sides: 7 }); else for (const s of [-1, 1]) f.boss(look, [u + s * 0.085 * k, z + 1.17 * k], [[0.07 * k, 0.28], [0.05 * k, 0.33], [0, 0.345]], { sides: 8 });
  if (P.phone) return;
  for (const s of [-1, 1]) P.rod(W, look, [[d + 0.02, u + s * 0.2 * k, z + 1.27 * k], [d + 0.06, u + s * 0.235 * k, z + 1.06 * k], [d + 0.22, u + s * 0.05 * k, z + 1.03 * k], [d + 0.21, u - s * 0.12 * k, z + 1.1 * k]], 0.046 * k, { sides: 7 });
  // Curls and fruit hang down the pillar.
  for (let i = 0; i < 9; i++) f.boss(look, [u + (i % 2 ? 0.035 : -0.035) * k, z + (0.24 + i * 0.058) * k], [[0.05 * k, 0.16], [0.035 * k, 0.2], [0, 0.212]], { sides: 7 }); for (const s of [-1, 1]) f.boss(look, [u + s * 0.17 * k, z + 0.72 * k], [[0.06 * k, 0.15], [0.04 * k, 0.2], [0, 0.205]], { sides: 8 });
}
function portal(P, f, c) {
  const n = P.phone ? 10 : 24, bow = (w, h) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * PI; return [c + w * cos(a), LINTEL + h * sin(a)]; }), inner = bow(1.3, 1.02), outer = bow(1.48, 1.44), z = (px) => ROAD + (1340 - px) / 208;
  if (P.light) { f.pane(L.black, c - HALF, c + HALF, ROAD, LINTEL, 0.02); f.sheet(L.sand, bow(1.45, 1.4), 0.03); for (const s of [-1, 1]) f.box(L.bossed, c + s * 1.67 - 0.4, c + s * 1.67 + 0.4, 89, 95, 0, 0.2, { skip: "tb" }); return; }
  f.sheet(L.sand, inner, -0.12); f.box(L.sand, c - 1.3, c + 1.3, LINTEL - 0.01, LINTEL + 0.02, -0.5, -0.1);
  for (let i = 0; i < n; i++) { const q = [inner[i], outer[i], outer[i + 1], inner[i + 1]], uv = (p) => spotOn(L.sand, ...p); P.quad(L.sand, q.map(([u, h]) => f.at(u, 0.09, h)), { uv: q.map(uv) }); for (const [ring, d, way] of [[inner, -0.12, 1], [outer, 0, -1]]) { const e = [f.at(ring[i][0], 0.09, ring[i][1]), f.at(ring[i + 1][0], 0.09, ring[i + 1][1]), f.at(ring[i + 1][0], d, ring[i + 1][1]), f.at(ring[i][0], d, ring[i][1])]; P.quad(L.sand, way > 0 ? e : e.reverse(), { uv: [[0, 0], [0.15, 0], [0.15, 0.2], [0, 0.2]].map((v) => spotOn(L.sand, ...v)) }); } }
  if (!P.phone) for (const [a, w0, w1, h0, h1, d] of [...[24, 52, 78, 102, 128, 156].map((a) => [a, 1.3, 1.48, 1.02, 1.44, 0.094]), ...[31, 56, 79, 98, 119, 143].map((a) => [a, 0.1, 1.28, 0.1, 1, -0.116])]) f.bar({ kind: 4, color: "#d9d0bb" }, [c + w0 * cos(rad(a)), LINTEL + h0 * sin(rad(a))], [c + w1 * cos(rad(a)), LINTEL + h1 * sin(rad(a))], 0.018, d - 0.02, d);
  f.solid(L.gray, [[c - 0.12, LINTEL + 0.93], [c + 0.12, LINTEL + 0.93], [c + 0.17, LINTEL + 1.44], [c - 0.17, LINTEL + 1.44]], 0, 0.2); if (!P.phone) { f.boss(L.gray, [c, LINTEL + 1.17], [[0.12, 0.2], [0.1, 0.25], [0.05, 0.28], [0, 0.285]], { sides: 12 }); for (const s of [-1, 1]) f.boss(L.black, [c + s * 0.045, LINTEL + 1.2], [[0.018, 0.262], [0, 0.275]], { sides: 6 }); }
  // On each side a pillar of brick with bands of carved stone, and on top of it a figure.
  const bands = [[757, 805], [855, 915], [980, 1050], [1115, 1200], [1270, 1345]].map(([a, b]) => [z(b), z(a)]);
  for (const s of [-1, 1]) {
    const [a, b] = s < 0 ? [c - 2.09, c - HALF] : [c + HALF, c + 2.09], look = s < 0 ? L.bossedGray : L.bossed; f.box(L.old, a, b, LOW, z(710), -0.5, 0.18, { skip: "tb" });
    for (const [z0, z1] of bands) f.box(look, a - 0.03, b + 0.03, z0, z1, -0.5, 0.29);
    for (const [px0, px1, w, d] of [[710, 700, 0.0, 0.24], [700, 662, 0.03, 0.3], [662, 645, 0.09, 0.37]]) f.box(L.gray, a - w, b + w, z(px0), z(px1), -0.3, d, { skip: "" });
    const m = s < 0 ? c - 1.77 : c + 1.75; f.box(L.gray, m - 0.28, m + 0.28, z(645), 95.02, -0.02, 0.06, { skip: "b" }); herm(P, f, L.gray, [m, z(645) + 0.02], 1.72, s < 0);
  }
  // Two small signs, one on each pillar.
  for (const u of [c - 1.72, c + 1.66]) f.box(L.plaque, u - 0.15, u + 0.15, z(972), z(932), 0.17, 0.2);
}

function gatehouse(P) {
  const W = P.wall(T, [0, SIDE], [0, 0]), S = P.wall(T, [0, 0], [DEEP, 0]), N = P.wall(T, [DEEP, SIDE], [0, SIDE]), E = P.wall(T, [DEEP, 3.7], [DEEP, SIDE]), E2 = P.wall(T, [DEEP + 1.05, 0], [DEEP + 1.05, 3.7]), c = SIDE - GATE, top = edgeAt(0) - 0.22;
  const n = P.phone ? 5 : 10, bow = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * PI; return [c + 1.3 * cos(a), LINTEL + 1.02 * sin(a)]; }), gate = [[c - HALF, LOW], [c + HALF, LOW], [c + HALF, LINTEL], ...bow, [c - HALF, LINTEL]], pane = (y, z0, z1, w) => ({ c: SIDE - y, w, z0, z1 });
  const windows = [pane(7, 91.95, 93.95, 1.12), pane(2.62, 91.95, 93.95, 1.12)], ring = ({ c, w, z0, z1 }) => arched(c, w, z0, z1 - 0.1, z1, 6);
  /** White wooden windows right in the brick, under a shallow arch of upright bricks. */
  const plain = (f, o, tall = true) => { const r = ring(o), { c, w, z0, z1 } = o; if (P.light) return f.pane(L.sash, c - w / 2, c + w / 2, z0, z1, 0.03, { part: [0, 0, 1, 1] }); f.solid(L.old, r, 0, -0.14, { front: false }); f.sheet({ kind: 8, color: "#4a5862" }, r, -0.12); if (!P.phone) soldiers(f, P, L.old, r.slice(2), 0.24, 0.012, [c, z1 - 1.5]); const e = 0.07; f.ring(L.white, c - w / 2, c + w / 2, z0, z1 - 0.05, e, -0.12, -0.06); f.box(L.white, c - 0.05, c + 0.05, z0, z1 - 0.02, -0.12, -0.05, { skip: "tb" }); if (tall) f.box(L.white, c - w / 2, c + w / 2, z0 + (z1 - z0) * 0.7 - 0.05, z0 + (z1 - z0) * 0.7 + 0.03, -0.12, -0.045, { skip: "lr" }); if (P.phone) return; if (tall) f.box(L.white, c - w / 2, c + w / 2, z0 + (z1 - z0) * 0.35 - 0.02, z0 + (z1 - z0) * 0.35 + 0.02, -0.12, -0.075, { skip: "lr" }); f.box(L.old, c - w / 2 - 0.08, c + w / 2 + 0.08, z0 - 0.1, z0, -0.1, 0.05); };
  if (P.light) W.field(L.old, 0, SIDE, LOW, top); else W.sheet(L.old, [[0, LOW], [SIDE, LOW], [SIDE, top], [0, top]], 0, { holes: [gate, ...windows.map(ring)] });
  windows.forEach((o) => plain(W, o)); portal(P, W, c);
  if (!P.light) {
    // The timber that carries the rafters, blocks at the corners, and a drainpipe.
    W.box(L.wood, 5, SIDE, 95.55, 95.95, 0, 0.1, { skip: "l" }); for (let i = 0; i < 9; i++) W.box(L.sand, SIDE - (i % 2 ? 0.42 : 0.68), SIDE + 0.02, 90.75 + i * 0.52, 91.25 + i * 0.52, 0, 0.025, { skip: "" }); for (let i = 0; i < 5; i++) W.box(L.bossed, -0.02, i % 2 ? 0.24 : 0.36, ROAD + i * 0.62, ROAD + 0.4 + i * 0.62, 0, 0.09);
    P.rod(([u, d, z]) => W.at(u, d, z), L.zinc, [[4.92, 0.95, 94.95], [4.98, 0.3, 94.5], [5, 0.1, 94.2], [5, 0.1, 88.6]], 0.05, { sides: P.phone ? 4 : 8 }); W.pane(L.black, 4.72, 5.1, 91.1, 91.5, 0.01);
  }
  // Below the string course, the foot of the wall is rough limestone that goes down into the moat.
  W.box(L.rubble, 5.2, SIDE, LOW, 90.05, 0, 0.05, { skip: "b" }); if (!P.light) { W.box(L.sand, 4.95, SIDE, 90.56, 90.7, 0, 0.09); W.solid(L.old, arched(SIDE - 7.88, 0.86, 88.2, 89.5, 89.85, 8), 0.04, 0.08, { holes: [arched(SIDE - 7.88, 0.46, 88.2, 89.2, 89.42, 8)] }); W.sheet(L.wood, arched(SIDE - 7.88, 0.46, 88.2, 89.2, 89.42, 8), 0.06); }
  // A small round tower of limestone at the foot, under a roof of lead.
  const turret = [[0, 4.1], [-0.85, 3.7], [-1.25, 2.9], [-1.3, 1.6], [-1.15, 0.4], [-0.7, -0.4], [0, -0.65]]; for (let i = 0; i + 1 < turret.length; i++) { const f = P.wall(T, turret[i], turret[i + 1]), out = (k) => { const [x, y] = turret[k]; return [x * 1.12 - 0.04, 1.75 + (y - 1.75) * 1.06]; }; f.pane(L.rubble, 0, f.long, LOW, 90.3); facet(P, T, L.lead, [[...out(i), 90.3], [...out(i + 1), 90.3], [0, turret[i + 1][1] * 0.9 + 0.17, 90.62], [0, turret[i][1] * 0.9 + 0.17, 90.62]], { step: 9 }); if (!P.light) { const g = P.wall(T, out(i), out(i + 1)); g.pane(L.lead, 0, g.long, 90.2, 90.3, 0.002); } if (i === 3 && !P.phone && !P.light) { f.box(L.black, 0.45, 0.8, 88.4, 88.95, 0, 0.02); f.ring(L.frame, 0.36, 0.89, 88.31, 89.04, 0.1, 0, 0.05); f.box(L.sand, 0.4, 0.75, 89.45, 89.95, 0, 0.28); } }

  // The two gables: brick below, and timber framing with brick between the posts above.
  const cut = 99.5, x0 = (cut - edgeAt(0)) / STEEP, gable = (f, w, { posts, low = LOW } = {}) => {
    const ring = [[0, low], [w, low], [w, top], [w - x0, cut], [x0, cut], [0, top]]; f.sheet(L.old, ring, 0); if (P.light) return;
    const b = (p, q, wide = 0.17) => f.bar(L.beam, p, q, wide, 0, 0.03); b([0.05, 96.05], [w - 0.05, 96.05], 0.2); b([0.95, 97.05], [w - 0.95, 97.05], 0.15); b([1.95, 98.1], [w - 1.95, 98.1], 0.15); b([x0 + 0.05, 99.4], [w - x0 - 0.05, 99.4], 0.18); b([0.05, 96.05], [x0, 99.42], 0.16); b([w - 0.05, 96.05], [w - x0, 99.42], 0.16);
    for (const u of posts) b([u, 96.1], [u, min(99.35, edgeAt(u) - 0.25)], 0.16);
  };
  const posts = [1.7, 2.9, 4.1, 5.3, 6.4, 7.5, 8.6, 9.8, 11, 12.2]; gable(S, DEEP, { posts }); gable(N, DEEP, { posts });
  if (!P.light) { const u = 7.9, a = arched(u, 0.95, 97.2, 98.35, 98.6, 8); S.solid(L.beam, arched(u, 1.25, 97.05, 98.42, 98.76, 8), 0, 0.05, { holes: [a] }); S.pane(L.sash, u - 0.47, u + 0.47, 97.2, 98.36, 0.02, { part: [0, 0, 1, 0.52] }); N.box(L.black, 6.6, 7.2, 98.4, 99, 0, 0.02); N.ring(L.beam, 6.5, 7.3, 98.3, 99.1, 0.1, 0, 0.05); }
  // The side toward the courtyard, with the inner arch of the gate.
  const arch = arched(7.5, 2.6, ROAD, 92.95, 94.15, P.phone ? 6 : 14), open = [{ c: 1.25, w: 1.1, z0: 91.2, z1: 94 }, { c: 4.6, w: 1, z0: 91.9, z1: 92.95 }];
  if (P.light) { E.field(L.dark, 0, E.long, LOW, top); E.sheet(L.black, arch, 0.03); E2.field(L.dark, 0, 3.7, LOW, 95.05); } else { E.sheet(L.dark, [[0, LOW], [E.long, LOW], [E.long, top], [0, top]], 0, { holes: [[[6.2, LOW], [8.8, LOW], ...arch.slice(2)], ...open.map(ring)] }); E.solid(L.dark, arch, 0, -0.45, { front: false }); }
  plain(E, open[0]); plain(E, open[1], false);
  if (!P.light) {
    const door = [[0.7, YARD], [3, YARD], [3, 92.6], [0.7, 92.6]]; E2.sheet(L.dark, [[0, LOW], [3.7, LOW], [3.7, 95.05], [0, 95.05]], 0, { holes: [door] }); E2.solid(L.dark, door, 0, -0.2, { front: false }); for (const [a, b] of [[0.7, 1.85], [1.85, 3]]) { E2.pane(L.wood, a, b, YARD, 92.6, -0.18); E2.ring(L.white, a, b, YARD + 0.02, 92.6, 0.09, -0.18, -0.13); E2.pane(L.sash, a + 0.16, b - 0.16, YARD + 0.95, 92.45, -0.165, { part: [0, 0.34, 1, 1] }); } E2.box(L.beam, 0.5, 3.2, 92.6, 92.8, -0.02, 0.04);
  }
  for (const [a, b] of [[[DEEP, 0], [DEEP + 1.05, 0]], [[DEEP + 1.05, 3.7], [DEEP, 3.7]]]) { const f = P.wall(T, a, b), z = (u) => edgeAt(a[0] + (b[0] - a[0]) * (u / f.long)) - 0.2; f.sheet(L.dark, [[0, LOW], [f.long, LOW], [f.long, z(f.long)], [0, z(0)]]); }

  // The way through: walls of dark brick, a ceiling of beams, and stone paving that rises toward the courtyard.
  if (!P.light) {
    const [y0, y1] = [9.45, 12.95], up = 94.3, slope = (x) => ROAD + 0.03 + (max(0, x) / DEEP) * 0.2, a = P.wall(T, [DEEP - 0.05, y0], [0.05, y0]), b = P.wall(T, [0.05, y1], [DEEP - 0.05, y1]); for (const f of [a, b]) f.field(L.dark, 0, f.long, 88.5, up, { step: 3 });
    P.plate(T, L.setts, [[-0.35, y0 - 0.02], [DEEP + 0.5, y0 - 0.02], [DEEP + 0.5, y1 + 0.02], [-0.35, y1 + 0.02]], (x) => slope(x)); P.plate(T, L.wood, [[0, y0], [DEEP, y0], [DEEP, y1], [0, y1]], up, { down: true });
    if (!P.phone) for (let i = 0; i < 8; i++) P.block(T, L.wood, 1.2 + i * 1.65, 1.42 + i * 1.65, y0, y1, up - 0.24, up, { under: L.wood });
    // The backs of both outer walls.
    const front = P.wall(T, [0.5, y0], [0.5, y1]), back = P.wall(T, [DEEP - 0.45, y1], [DEEP - 0.45, y0]), g = [[GATE - y0 - HALF, 88.5], [GATE - y0 + HALF, 88.5], [GATE - y0 + HALF, LINTEL], [GATE - y0 - HALF, LINTEL]], m = y1 - 3.7 - 7.5; front.sheet(L.dark, [[0, 88.5], [front.long, 88.5], [front.long, up], [0, up]], 0, { holes: [g] }); back.sheet(L.dark, [[0, 88.5], [back.long, 88.5], [back.long, up], [0, up]], 0, { holes: [[[m - 1.3, 88.5], [m + 1.3, 88.5], ...arched(m, 2.6, ROAD, 92.95, 94.15, P.phone ? 6 : 14).slice(2)]] });
    W.reveal(L.old, c - HALF, c + HALF, LOW, LINTEL, 0, 0.5, { skip: "tb" });
  }

  // The roof of red tiles. It comes down lower over the gate and over the part that stands out toward the courtyard.
  const [ys, yn, r0, r1] = [-0.35, SIDE + 0.32, 2.7, 11.5], at = (x, y) => [x, y, edgeAt(x)], x1 = x0 - 0.02, other = (x) => 2 * half - x, F = (...q) => facet(P, T, L.tile, q);
  F(at(-0.45, yn), at(-0.45, ys), at(x1, ys), at(x1, yn)); F(at(x1, yn), at(x1, ys), [half, r0, RIDGE], [half, r1, RIDGE]); F(at(-1.1, yn), at(-1.1, 8.75), at(-0.45, 8.75), at(-0.45, yn));
  F(at(other(-0.45), ys), at(other(-0.45), yn), at(other(x1), yn), at(other(x1), ys)); F(at(other(x1), ys), at(other(x1), yn), [half, r1, RIDGE], [half, r0, RIDGE]); F(at(other(-1.5), ys), at(other(-1.5), 3.95), at(other(-0.45), 3.95), at(other(-0.45), ys));
  F(at(x1, ys), at(other(x1), ys), [half, r0, RIDGE]); F(at(other(x1), yn), at(x1, yn), [half, r1, RIDGE]);
  if (!P.light) {
    P.rod(T, L.tile, [[half, r0, RIDGE], [half, r1, RIDGE]], 0.11, { sides: 6 }); for (const [p, q] of [[at(x1, ys), r0], [at(other(x1), ys), r0], [at(x1, yn), r1], [at(other(x1), yn), r1]]) P.rod(T, L.tile, [p, [half, q, RIDGE]], 0.1, { sides: 5, ends: false });
    const looks = { board: L.soffit, zinc: L.zinc }, z = (x) => edgeAt(x) - 0.02; eave(P, T, looks, [-1.1, yn], [-1.1, 8.75], z(-1.1), 1.1, { high: 0.12 }); eave(P, T, looks, [-0.45, 8.75], [-0.45, ys], z(-0.45), 0.45, { high: 0.12 }); eave(P, T, looks, [other(-1.5), ys], [other(-1.5), 3.95], z(-1.5), 0.45, { high: 0.12 }); eave(P, T, looks, [other(-0.45), 3.95], [other(-0.45), yn], z(-0.45), 0.45, { high: 0.12 }); eave(P, T, looks, [x1, ys], [other(x1), ys], cut - 0.02, 0.35, { high: 0.1 }); eave(P, T, looks, [other(x1), yn], [x1, yn], cut - 0.02, 0.32, { high: 0.1 });
    // Boards along the slanting edges, and the undersides of the lower parts.
    for (const [f, d, lo, hi, w] of [[S, 0.35, -0.45, -1.5, 0], [N, 0.32, -0.45, -1.1, DEEP]]) { const u = (x) => (w ? w - x : x); for (const [a, b] of [[lo, x1], [other(f === S ? hi : lo), other(x1)], ...(f === N ? [[hi, x1]] : [])]) { const [p, q] = [[u(a), edgeAt(a) - 0.1], [u(b), edgeAt(b) - 0.1]]; f.bar(L.beam, p[0] < q[0] ? p : q, p[0] < q[0] ? q : p, 0.17, d - 0.07, d); const s = [[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], d, q[1]], [p[0], d, p[1]]].map(([m, e, h]) => f.at(m, e, h)); P.quad(L.soffit, p[0] < q[0] ? s : s.reverse()); } }
    for (const [x, xi, y] of [[-1.1, -0.45, 8.75], [other(-1.5), other(-0.45), 3.95]]) { const q = [[x, y, edgeAt(x)], [xi, y, edgeAt(xi)], [xi, y, edgeAt(xi) - 0.14], [x, y, edgeAt(x) - 0.14]].map(T); P.quad(L.soffit, q); P.quad(L.soffit, [...q].reverse()); }
  }
  P.block(T, L.violet, 5.85, 6.8, 4.55, 5.5, 102, 104.55, { cap: L.violet }); if (!P.light) P.block(T, L.lead, 5.75, 6.9, 4.45, 5.6, 102, edgeAt(5.85) + 0.12, { cap: L.lead });
}

/** Old openings in the wall over the moat, closed with bricks under an arch. */
function niches(P, f, list) { for (const c of list) { const hole = arched(c, 0.55, 88.3, 89.4, 89.62, 8); f.sheet(L.brick, hole, 0.03); soldiers(f, P, L.old, hole.slice(2), 0.3, 0.035, [c, 89.2]); for (const s of [-1, 1]) f.box(L.sand, c + s * 0.4 - 0.1, c + s * 0.4 + 0.1, 88.3, 89.35, 0, 0.05, { skip: "b" }); } }
/** The low house beside the gatehouse, under a roof of gray tiles. */
function annex(P) {
  const w = 9.2, y = -6, z = 92.9, o = 0.38, top = [4.6, -1.5, 96.45], W = P.wall(T, [0, 0], [0, y]), S = P.wall(T, [0, y], [w, y]), E = P.wall(T, [w, y], [w, 0]), eaves = z + 0.1;
  for (const f of [W, S, E]) f.field(L.dark, 0, f.long, f === W ? 90.6 : LOW, eaves + 0.12); W.pane(L.rubble, 0, 6, LOW, 89.95, 0.02); W.pane(L.old, 0, 6, 89.95, 90.6, 0.02);
  if (!P.light) { niches(P, W, [1.6, 4.3]); W.box(L.sand, 0, 6, 90.56, 90.7, 0, 0.09); W.box(L.white, 2.8, 3.5, 91.75, 92.4, 0, 0.03); for (const u of [2.86, 3.18]) W.pane({ kind: 8, color: "#3d4a54" }, u, u + 0.26, 91.81, 92.34, 0.05); E.box(L.wood, 1.2, 2.3, YARD, 92.35, 0, 0.04); E.ring(L.beam, 1.1, 2.4, YARD, 92.45, 0.1, 0, 0.07); E.box(L.white, 3.6, 4.6, 91.3, 92.3, 0, 0.03); E.pane(L.sash, 3.66, 4.54, 91.36, 92.24, 0.05, { part: [0, 0, 1, 0.52] }); }
  const a = [-o, 0, z], b = [-o, y - o, z], c = [w + o, y - o, z], d = [w + o, 0, z], m = [4.6, 0, 96.45], F = (...q) => facet(P, T, L.shade, q); F(a, b, top, m); F(b, c, top); F(c, d, m, top);
  if (!P.light) { for (const p of [b, c, m]) P.rod(T, L.shade, [p, top], 0.09, { sides: 5, ends: false }); const looks = { board: L.soffit, zinc: L.zinc }; eave(P, T, looks, [-o, 0], [-o, y - o], z, o, { high: 0.12 }); eave(P, T, looks, [-o, y - o], [w + o, y - o], z, o, { high: 0.12 }); eave(P, T, looks, [w + o, y - o], [w + o, 0], z, o, { high: 0.12 }); }
  // A shed leans against it.
  const f = P.wall(T, [3.2, y - 1.55], [6.5, y - 1.55]); f.field(L.dark, 0, f.long, 89.5, 92.05); for (const [p, q] of [[[3.2, y], [3.2, y - 1.55]], [[6.5, y - 1.55], [6.5, y]]]) P.wall(T, p, q).field(L.dark, 0, 1.55, 89.5, 92.05); facet(P, T, L.sheet, [[3, y - 1.75, 92], [6.7, y - 1.75, 92], [6.7, y, 92.7], [3, y, 92.7]], { step: 9 });
  if (!P.light) f.box(L.wood, 0.6, 2.7, 90.2, 91.8, 0, 0.03);
}

// ---- The wall along the moat ----

/** Where the wall's outer face runs, from the gatehouse to the southwest, around the bastion and along the south, always with the moat on the left hand's outside. */
const BASTION = { at: [-25.2, -30.2], r: 4.95, from: 108, to: 334 };
function moat(P) {
  const own = G.from(T), round1 = (n) => Array.from({ length: n + 1 }, (_, i) => { const a = rad(BASTION.from + ((BASTION.to - BASTION.from) * i) / n); return [BASTION.at[0] + BASTION.r * cos(a), BASTION.at[1] + BASTION.r * sin(a)]; });
  const start = own([0, -6.02, 0]).slice(0, 2), curve = round1(P.light ? 5 : P.phone ? 10 : 22), south = [6.4, -34.15], corner = [[6.4, -35.6], [13.4, -36.1], [13.75, -27]];
  const line = (a, b, more) => ({ a, b, top: 91.6, ...more }), legs = [line(start, curve[0], { arches: true }), ...curve.slice(1).map((p, i) => line(curve[i], p, { top: 91.8, plain: true })), line(curve.at(-1), south, { posts: true }), line(south, corner[0], { plain: true }), line(corner[0], corner[1], { slit: true }), line(corner[1], corner[2], { plain: true })];
  for (const { a, b, top, posts, arches, slit, plain } of legs) {
    const f = P.wall(G, a, b), l = f.long, thick = 0.55, back = P.wall(G, b, a);
    if (P.light) { f.field(L.old, 0, l, top - 1, top); f.field(L.rubble, 0, l, LOW, top - 1); f.box(L.old, 0, l, top - 0.1, top, -thick, 0, { skip: "lrfb" }); continue; }
    f.field(L.rubble, 0, l, LOW, top - 1.12, { step: 3 }); f.field(L.old, 0, l, top - 1.12, top, { step: 3 }); f.box(L.sand, 0, l, top - 0.62, top - 0.5, 0, 0.07, { skip: "lr" }); f.box(L.brick, 0, l, top - 0.08, top + 0.02, -thick - 0.05, 0.05, { skip: "" }); back.field(L.old, 0, l, 90, top, { d: thick, step: 3 });
    for (const u of [0, l]) if (!plain) f.box(L.old, u - 0.02, u + 0.02, LOW, top, -thick, 0, { skip: "f" });
    if (P.phone) continue;
    if (posts) { const n = round(l / 0.62), g = l / n; f.box(L.frame, 0, l, top - 1.92, top - 1.8, 0, 0.05, { skip: "lr" }); f.pane(L.old, 0, l, top - 1.8, top - 1.12, 0.012); for (let i = 0; i <= n; i++) if (hash(i, 3, 5) > 0.08) f.box(L.frame, max(0, i * g - 0.08), min(l, i * g + 0.08), top - 1.8, top - 1.2, 0.01, 0.06, { skip: "" }); }
    if (arches) niches(P, f, [1.4, 4, 6.8, 9.6]);
    if (slit) { const c = l - 2, a = arched(c, 0.2, 89.7, 90.05, 90.17, 6); f.solid(L.sand, arched(c, 0.44, 89.58, 90.08, 90.3, 6), 0, 0.04, { holes: [a] }); f.sheet(L.black, a, 0.01); f.box(L.sand, l - 3.5, l - 3.15, LOW, top - 1.12, 0, 0.12, { skip: "tb" }); }
    if (slit || (plain && b === corner[2])) for (let i = 0; i < 6; i++) f.box(L.sand, slit ? l - (i % 2 ? 0.32 : 0.55) : -0.02, slit ? l + 0.02 : i % 2 ? 0.55 : 0.32, 88.2 + i * 0.4, 88.58 + i * 0.4, 0, 0.03, { skip: "" });
  }
  // The ground of the map can't rise as steeply as these walls, so the terrace has a floor of its own under its plants.
  P.plate(G, L.green, [[-24.5, 9.5], [-15.2, 7.4], [-15.2, 17.1], [-24.5, 16.3]], 90.64); P.plate(G, L.green, [[-28.1, 7.5], [-15.2, 7.4], [-24.5, 9.5]], 90.64);
  // The bastion's floor of small stones, level with the garden.
  if (!P.light) P.plate(G, L.setts, round1(20), 90.75);
  stairs(P, south);
  // Between the bridge and the manor lies a small terrace over the moat.
  for (const [a, b] of [[[-15.2, 17.2], [-24.6, 16.4]], [[-24.6, 16.4], [-24.4, 9.4]], [[-24.4, 9.4], [-28.2, 7.4]]]) { const f = P.wall(G, a, b); f.field(L.rubble, 0, f.long, LOW, 90.75, { step: 3 }); f.box(L.frame, -0.05, f.long + 0.05, 90.72, 90.82, -0.4, 0.05, { skip: "b" }); P.wall(G, b, a).field(L.rubble, 0, f.long, 90, 90.72, { d: -0.4, step: 3 }); }
}
/** Brick stairs along the outside of the wall, with a white railing. */
function stairs(P, [x1]) {
  if (P.light) return;
  const [y0, y1] = [-35.55, -34.05], steps = 13, z0 = 88.75, z1 = 90.85, x0 = 1.9, F = P.wall(G, [x0, y0], [x1, y0]), long = x1 - x0, run = (long - 0.8 - 0.9) / steps, X = (i) => i * run + (i > 6 ? 0.9 : 0), H = (i) => z0 + ((z1 - z0) * i) / steps;
  for (let i = 0; i < steps; i++) { const a = X(i), b = i === 6 ? X(7) : i === steps - 1 ? long : X(i + 1), z = H(i + 1); P.block(G, L.old, x0 + a, x0 + b, y0, y1, LOW, z, { cap: L.brick }); if (!P.phone) P.block(G, L.sand, x0 + a - 0.03, x0 + a + 0.25, y0 - 0.02, y1, z - 0.05, z + 0.012, { cap: L.frame }); }
  const knees = [[0, H(1)], [X(6), H(6)], [X(7), H(7)], [X(12), H(13)], [long, H(13)]], rail = (up, w) => { for (let i = 0; i + 1 < knees.length; i++) { const [p, q] = [knees[i], knees[i + 1]]; for (const g of [F, P.wall(G, [x1, y0], [x0, y0])]) { const m = g === F ? (v) => v : (v) => long - v, ends = [[m(p[0]), p[1] + up], [m(q[0]), q[1] + up]]; g.bar(L.white, ...(g === F ? ends : ends.reverse()), w, g === F ? 0 : 0.0, g === F ? 0.05 : 0.02); } } };
  for (const [up, w] of [[0.95, 0.12], [0.6, 0.1], [0.28, 0.1]]) rail(up, w); for (const [u, z] of knees) P.block((p) => F.at(p[0], p[1], p[2]), L.white, u - 0.05, u + 0.05, -0.06, 0.04, z - 0.1, z + 1.05, { cap: L.white });
}
/** Two brick pillars with balls, and between them an iron gate into the garden in the east. */
function garden(P) {
  const y = 1.6; for (const x of [19.2, 20.75]) { P.block(G, L.brick, x - 0.24, x + 0.24, y - 0.24, y + 0.24, 88.4, 91.75, { cap: L.brick }); if (P.light) continue; P.block(G, L.frame, x - 0.32, x + 0.32, y - 0.32, y + 0.32, 91.75, 91.9, { cap: L.frame, under: L.frame }); P.turned(G, L.frame, [x, y], [[0.1, 91.88], [0.08, 91.98], ...Array.from({ length: 8 }, (_, i) => { const a = (-0.38 + (i / 7) * 0.88) * PI; return [max(0, 0.2 * cos(a)), 92.17 + 0.2 * sin(a)]; })], { sides: P.phone ? 8 : 16 }); }
  if (P.light || P.phone) return;
  const f = P.wall(G, [19.44, y], [20.51, y]), at = ([u, d, z]) => f.at(u, d, z), top = (u) => 91.1 + 0.35 * sin((u / f.long) * PI); for (let i = 0; i <= 9; i++) { const u = (i / 9) * f.long; P.rod(at, L.iron, [[u, 0, 89.5], [u, 0, top(u)]], 0.011, { sides: 5 }); } for (const z of [89.6, 90.4]) P.rod(at, L.iron, [[0, 0, z], [f.long, 0, z]], 0.014, { sides: 5 }); P.rod(at, L.iron, Array.from({ length: 12 }, (_, i) => { const u = (i / 11) * f.long; return [u, 0, top(u)]; }), 0.014, { sides: 5 });
}

// ---- The bridge ----

/** It runs on from the gate to the west. Its road drops a little toward the farm. */
const BRIDGE = { from: -20.5, wide: 1.95, thick: 0.42, arches: [-3.1, -7.4, -11.7, -16] }, roadAt = (x) => ROAD + 0.04 - max(0, -x - 9) ** 2 * 0.0067;
function bridge(P) {
  const { from, wide, thick, arches } = BRIDGE, n = P.light ? 2 : P.phone ? 6 : 14, cuts = Array.from({ length: n + 1 }, (_, i) => from - (from * i) / n), m = P.phone ? 6 : 12, holes = arches.map((c) => arched(c - from, 2.7, LOW, 87.55, 88.9, m)), z = (u) => roadAt(from + u), high = 0.86;
  for (const s of [-1, 1]) {
    const [a, b] = [[from, GATE + s * (wide + thick)], [-0.05, GATE + s * (wide + thick)]], f = s < 0 ? P.wall(T, a, b) : P.wall(T, b, a), l = f.long, way = (u) => (s < 0 ? u : l - u), upper = cuts.map((x) => [way(x - from), z(x - from) + high]), ring = [[0, LOW], [l, LOW], ...(s < 0 ? [...upper].reverse() : upper)], own = holes.map((h) => (s < 0 ? h : h.map(([u, v]) => [l - u, v]).reverse()));
    f.sheet(L.violet, ring, 0, { holes: P.light ? [] : own }); if (P.light) { for (const h of own) f.sheet(L.black, h.filter((_, i) => i < 2 || i % 3 === 2), 0.03); }
    const inner = s < 0 ? P.wall(T, [b[0], b[1] + thick], [a[0], a[1] + thick]) : P.wall(T, [a[0], a[1] - thick], [b[0], b[1] - thick]);
    for (let i = 0; i < n; i++) {
      const [x, y] = [cuts[i], cuts[i + 1]], [p, q] = [x, y].map((v) => (s < 0 ? inner.long - (v - from) : v - from)), [zx, zy] = [z(x - from), z(y - from)], c = [[p, zx - 0.1], [q, zy - 0.1], [q, zy + high], [p, zx + high]]; inner.sheet(L.violet, s < 0 ? [c[1], c[0], c[3], c[2]] : c);
      // Slabs of stone lie on the parapet.
      const k = P.light ? 1 : P.phone ? 1 : 2; for (let j = 0; j < k; j++) { const [e, g] = [x + ((y - x) * j) / k, x + ((y - x) * (j + 1)) / k - (P.light ? 0 : 0.015)], mid = GATE + s * (wide + thick / 2), r = thick / 2 + 0.06; P.block(([X, Y, h]) => T([X, mid + Y, h + roadAt(X)]), L.gray, e, g, -r, r, high, high + 0.13, { cap: L.gray, under: L.gray }); }
    }
    if (P.light) continue;
    const end = P.wall(T, [from, max(a[1], a[1] - s * thick)], [from, min(a[1], a[1] - s * thick)]); end.pane(L.violet, 0, thick, LOW, z(0) + high);
    for (const h of own) { const c = (h[0][0] + h[1][0]) / 2; soldiers(f, P, L.violet, arched(c, 2.7, LOW, 87.55, 88.9, m).slice(2), 0.36, 0.015, [c, 87.3]); }
  }
  // One piece for each slab, because a phone would draw the whole bent road as one straight board.
  for (let i = 0; i < n; i++) { const [x, y] = [cuts[i], i + 1 < n ? cuts[i + 1] : 0.02]; P.plate(T, L.setts, [[x, GATE - wide], [y, GATE - wide], [y, GATE + wide], [x, GATE + wide]], (x) => roadAt(x)); }
  // At the corner between the bridge and the gatehouse, a pier of rough stone carries a small landing.
  P.block(T, L.rubble, -2.1, 0, GATE - wide - thick - 0.95, GATE - wide - thick, LOW, 89.92, { cap: L.gray });
  // The vaults under the road.
  if (!P.light) for (const c of arches) { const h = arched(c, 2.7, LOW, 87.55, 88.9, m), y = wide + thick; for (let i = 1; i < h.length; i++) { const [p, q] = [h[i], h[(i + 1) % h.length]]; P.quad(L.violet, [T([p[0], GATE + y, p[1]]), T([p[0], GATE - y, p[1]]), T([q[0], GATE - y, q[1]]), T([q[0], GATE + y, q[1]])].reverse(), { uv: [[0, i * 0.4], [4.7, i * 0.4], [4.7, i * 0.4 + 0.4], [0, i * 0.4 + 0.4]].map((v) => spotOn(L.violet, ...v)) }); } }
}


const source = "https://commons.wikimedia.org/wiki/Category:Haus_Geist", spot = (F, p) => { const [lat, lon] = F.earth(p); return [lat, lon].map((v) => Number(v.toFixed(6))); };
const seen = "Drawn by code after photos on Wikimedia Commons by Ath (CC0) and Wik FGK (CC BY-SA 4.0) and a public 3D mesh of 2019 that were only looked at and measured. No picture of a real wall is used.";
// The outline of the wall around the moat covers the gatehouse too, so both need the way through. It begins well outside of either outline.
const gates = [{ width: 2.4, height: 3.4, ends: [spot(T, [-2.6, GATE]), spot(T, [DEEP + 1.2, 11.2])] }];
const only = process.argv[2];
if (!only || only === "haus") await putOnMap("haus-geist", {
  name: "Haus Geist", building: "w57132333", replaces: ["w925299028", "w925299029"], source, spot: G.park([0, 8]), phone: true, open: false,
  gates,
  draw: (m, light, phone) => { const P = pen(m, { light, phone }); manor(P); gatehouse(P); annex(P); },
  notes: `${seen} The southern front, the gate and its portal are close to the photos. The northern and eastern walls follow the mesh, which shows where their windows are. Estimated: the gable in the east, the walls of the gatehouse toward the courtyard, the low house beside it, and what is under the gate.`,
}, PICTURES);
if (!only || only === "bruecke") await putOnMap("haus-geist-bruecke", {
  name: "Brücke zum Haus Geist", source, spot: T.park([-10, GATE]), phone: true, open: true, hollow: true, deck: { width: 2 * BRIDGE.wide, ends: [spot(T, [BRIDGE.from, GATE]), spot(T, [0, GATE])] },
  draw: (m, light, phone) => bridge(pen(m, { light, phone })),
  notes: `${seen} The parapets, the slabs on them and the round arches follow a photo from the west. Estimated: that there are four arches, how far apart they stand, and how the road drops toward the farm.`,
}, PICTURES);
if (!only || only === "mauer") await putOnMap("haus-geist-mauer", {
  name: "Mauer am Wassergraben", source, spot: G.park([-7, -28]), phone: true, open: false, gates,
  draw: (m, light, phone) => { const P = pen(m, { light, phone }); moat(P); garden(P); },
  notes: `${seen} The round bastion and the southern wall follow the mesh, and their stones, posts and stairs two photos from the south. Estimated: the wall behind the bushes in the west, where the wall ends in the east, and the spot of the garden gate with its two pillars, which only the distant photo shows.`,
}, PICTURES);
