// Draws the church of St. Lambertus in Stromberg near Oelde, and puts it on the map as a detailed model. Run it from the main folder:
//   node site/scripts/art/oelde-lambertus.mjs
// The walls follow photos and a 3D mesh that were only looked at and measured: every picture on them is drawn by code.
import { cock, dormer, eave, facet, helm, ironCross, lancet, limewash, panes, slates, zigzag } from "./oelde-kirchen-kit.mjs";
import { buttress, mold, pierced, pointed, standing } from "./oelde-gotik-kit.mjs";
import { fromSvg, putOnMap } from "./oelde-park-kit.mjs";
import { bricks, frameOn, pen, sandstone, slats } from "./oelde-rathaus-kit.mjs";

const { abs, max, min } = Math;
/** The church's grid: x runs along the nave to the choir, y to the north. */
const B = frameOn(445813, 5739279.5, 8);
const GROUND = 115.05, LOW = 114.2;
const numbers = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
/** The dial: white, with Roman numbers in black and hands that show ten past ten. */
const dial = fromSvg(384, 384, `<rect width="384" height="384" fill="#1d1d1f"/><rect x="7" y="7" width="370" height="370" fill="#efeee8"/>${numbers.map((n, i) => `<g transform="rotate(${i * 30} 192 192)">${[...n].map((c, j) => { const x = 192 + (j - (n.length - 1) / 2) * 11; return c === "I" ? `<path d="M${x} 24v46" stroke="#1d1d1f" stroke-width="6"/>` : `<path d="M${x - 7} 24${c === "V" ? "l7 46 7-46" : "l14 46m0-46l-14 46"}" fill="none" stroke="#1d1d1f" stroke-width="5"/>`; }).join("")}</g>`).join("")}${Array.from({ length: 60 }, (_, i) => `<circle cx="192" cy="88" r="2.4" fill="#1d1d1f" transform="rotate(${i * 6} 192 192)"/>`).join("")}<path d="M192 192l-66-42" stroke="#1d1d1f" stroke-width="12"/><path d="M192 192l112-66" stroke="#1d1d1f" stroke-width="8"/><circle cx="192" cy="192" r="9" fill="#1d1d1f"/>`);
const PICTURES = [
  limewash({ base: "#e4e0d6" }), slates({ tones: ["#565b63", "#50555d", "#5d626a", "#4a4f57"], lichen: 0.35, k: 6 }), sandstone({ base: "#b3a078" }), sandstone({ base: "#8d9079", k: 51 }), panes({ base: [62, 72, 84], across: 5, rows: 10, k: 9 }), dial,
  bricks({ w: 512, h: 512, across: 8, rows: 26, tones: ["#a4604f", "#985645", "#ae6a57", "#8b4f41", "#a66553"], joint: "#c4b4a2", k: 61 }), zigzag({ colors: ["#3f2a24", "#372420", "#48312a"], turns: 2, k: 33 }), slats({ color: "#3b3833", n: 7 }),
];
const L = {
  white: { kind: 12, color: "#ffffff", picture: 0, size: [4, 4], flat: "#e4e0d6", under: 4 }, slate: { kind: 12, color: "#ffffff", picture: 1, size: [2, 2.1], flat: "#53585f", under: 3 }, ochre: { kind: 12, color: "#ffffff", picture: 2, size: [1.6, 1.6], flat: "#b3a078", under: 1 }, green: { kind: 12, color: "#ffffff", picture: 3, size: [1.6, 1.6], flat: "#8d9079", under: 1 },
  glass: { kind: 11, color: "#ffffff", picture: 4, size: [0.8, 1.6], flat: "#404a55", under: 8 }, dial: { kind: 11, color: "#ffffff", picture: 5, flat: "#d9d8d2", under: 4 }, brick: { kind: 12, color: "#ffffff", picture: 6, size: [2.1, 2.08], flat: "#a0604f", under: 2 }, door: { kind: 12, color: "#ffffff", picture: 7, flat: "#3f2a24", under: 7 }, louver: { kind: 12, color: "#ffffff", picture: 8, size: [1.4, 0.7], flat: "#2f2c28", under: 7 },
  timber: { kind: 7, color: "#6a625a" }, board: { kind: 7, color: "#3c3a38" }, zinc: { kind: 5, color: "#767b7f" }, iron: { kind: 5, color: "#2e3134" }, black: { kind: 7, color: "#1b1c1e" }, gold: { kind: 6, color: "#dcb95e" }, oak: { kind: 7, color: "#9a7144" }, lead: { kind: 3, color: "#878d93" }, flat: { kind: 7, color: "#6d6f70" }, paint: { kind: 4, color: "#e7e5df" }, stone: { kind: 1, color: "#a39a80" },
};
const LANCET = { trim: L.ochre, glass: L.glass, bar: L.iron, ring: L.ochre }, PIER = { quoin: L.white, wall: L.white, stone: L.slate };
/** A buttress with a steep cap of slate and a small step of slate lower down. */
const pier = (P, f, a, b, d) => buttress(P, f, PIER, a, b, LOW, [{ z: 118.35, d: d + 0.2 }, { z: 122.1, d }], { cap: 0.3, last: 1.35 });
/** A plain door in a stone frame. */
function doorway(P, f, u0, u1, z0, z1, look, { frame = 0.22, deep = 0.25, part = [0, 0, 1, 1] } = {}) {
  if (P.light) return f.pane(look, u0, u1, z0, z1, 0.02, { part });
  f.reveal(L.ochre, u0, u1, z0, z1, 0, deep); f.pane(look, u0, u1, z0, z1, 0.01 - deep, { part }); if (frame) f.ring(L.ochre, u0 - frame, u1 + frame, z0, z1 + frame, frame, -0.01, 0.025, { skip: "b" });
}
/** A wall with pointed windows and square openings. */
const wall = (P, f, look, u0, u1, z0, z1, arches, holes = []) => pierced(P, { ...f, field: (l, a, b, c, d, o) => f.field(l, a, b, c, d, { ...o, holes: [...(o.holes ?? []), ...(P.light ? [] : holes)] }) }, look, u0, u1, z0, z1, P.light ? [] : arches);

/** The tower: plain white walls with slits, a clock on the south, and a pointed roof with small dormers. */
function tower(P) {
  const [w, e, s, n] = [-16.1, -7.9, -3.75, 4.5], TOP = 130.45, [x, y] = [(w + e) / 2, (s + n) / 2], W = P.wall(B, [w, n], [w, s]), S = P.wall(B, [w, s], [e, s]), N = P.wall(B, [e, n], [w, n]), E = P.wall(B, [e, s], [e, n]);
  const slit = (f, u, z, h = 1.1, b = 0.13) => { if (P.light) return; f.reveal(L.white, u - b / 2, u + b / 2, z, z + h, 0, 0.3); f.pane(L.black, u - b / 2, u + b / 2, z, z + h, -0.29); }, at = (u, z, h = 1.1, b = 0.13) => [u - b / 2, u + b / 2, z, z + h];
  const south = [at(3, 125.6), at(3, 120.3), at(3.1, 117, 0.95, 0.42)], west = [at(4.1, 126.2), at(4.1, 121.5)];
  wall(P, S, L.white, 0, S.long, LOW, TOP, [], south); wall(P, N, L.white, 0, N.long, LOW, TOP, [], south.slice(0, 2)); E.field(L.white, 0, E.long, 126, TOP);
  for (const f of [S, N]) for (const [a, b, z0, z1] of south.slice(0, f === S ? 3 : 2)) slit(f, (a + b) / 2, z0, z1 - z0, b - a);
  // The small door on the west has a stone frame with a pointed head.
  const c = 5.35, gate = [c - 0.5, c + 0.5, GROUND, GROUND + 2.05]; wall(P, W, L.white, 0, W.long, LOW, TOP, [], [...west, gate]); for (const [a, b, z0, z1] of west) slit(W, (a + b) / 2, z0, z1 - z0, b - a);
  doorway(P, W, ...gate, L.door, { frame: 0 });
  if (!P.light) { W.sheet(L.ochre, [[c - 0.75, GROUND], [c - 0.5, GROUND], [c - 0.5, GROUND + 2.05], [c + 0.5, GROUND + 2.05], [c + 0.5, GROUND], [c + 0.75, GROUND], [c + 0.75, GROUND + 2.15], [c, GROUND + 2.75], [c - 0.75, GROUND + 2.15]], 0.02); }
  const r = 0.82, u = 4.3, z = 128.6; if (P.light) S.pane(L.dial, u - r, u + r, z - r, z + r, 0.03, { part: [0, 0, 1, 1] }); else { S.box(L.black, u - r - 0.02, u + r + 0.02, z - r - 0.02, z + r + 0.02, 0, 0.05); S.pane(L.dial, u - r, u + r, z - r, z + r, 0.07, { part: [0, 0, 1, 1] }); }
  const half = 4.42, up = (133.6 - TOP) / (half - 2.45);
  helm(P, B, L.slate, [x, y], { half, z0: TOP, z1: 133.6, z2: 141.3, r: 2.45, cap: L.lead });
  for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) eave(P, B, L, [x + a[0] * half, y + a[1] * half], [x + b[0] * half, y + b[1] * half], TOP + 0.02, 0.35, { high: 0.14, pipes: a[1] < 0 && b[1] < 0 ? [0.86] : [], low: GROUND });
  for (const deg of [180, 270]) { const a = (deg * Math.PI) / 180, k = 3.75; dormer(P, B, { front: L.louver, slate: L.slate, edge: L.board }, [x + Math.cos(a) * k, y + Math.sin(a) * k, TOP + (half - k) * up], deg, { w: 0.62, h: 0.62, tip: 0.5, rise: up }); }
  dormer(P, B, { front: L.louver, slate: L.slate, edge: L.board }, [x, y + 4, TOP + (half - 4) * up], 90, { w: 1.6, h: 1.5, tip: 0.5, rise: up }); dormer(P, B, { front: L.louver, slate: L.slate, edge: L.lead }, [x + 1.75, y, 136.3], 0, { w: 0.6, h: 0.75, tip: 0.5, rise: 3.1 });
  P.turned(B, L.lead, [x, y], [[0.2, 140.7], [0.1, 141.2], [0.05, 141.5]], { sides: 8 }); ironCross(P, B, { iron: L.iron }, [x, y], 141.55, 1.75, { r: 0.14 }); cock(P, B, L.gold, [x, y], 143.3, { turn: 200 });
}

/** The nave: three bays with pointed windows between buttresses, and in the east a gable of timber and brick. */
function nave(P) {
  const [w, e, s, n] = [-9, 7.9, -8.5, 8.45], EAVE = 124.1, RIDGE = 134.5, o = 0.45, MID = (s + n) / 2, rise = (RIDGE - EAVE) / (n + o - MID), top = (y) => RIDGE - abs(y - MID) * rise, bays = [-6.1, -0.1, 5.25], long = e - w;
  for (const south of [true, false]) {
    const f = south ? P.wall(B, [w, s], [e, s]) : P.wall(B, [e, n], [w, n]), u = (x) => (south ? x - w : e - x), arches = bays.map((x, i) => pointed(u(x), i === 0 ? 0.68 : i === 1 && south ? 0.8 : 0.86, 117.85, 121.85, 123.35)), gate = [u(bays[1]) - 0.72, u(bays[1]) + 0.72, GROUND, GROUND + 2.25];
    wall(P, f, L.white, 0, long, LOW, EAVE, arches, south ? [gate] : []);
    arches.forEach((a, i) => lancet(P, f, LANCET, a, { deep: 0.4, rim: 0.12, foils: i === 2 ? 6 : 3, sill: 0.25 })); if (south) doorway(P, f, ...gate, L.oak);
    if (south && !P.phone && !P.light) for (let i = 1; i < 6; i++) f.box(L.board, gate[0] + i * 0.24 - 0.008, gate[0] + i * 0.24 + 0.008, gate[2], gate[3], -0.24, -0.225, { skip: "tb" });
    for (const x of [-2.8, 2.6]) pier(P, f, u(x) - 0.5, u(x) + 0.5, 1.45);
    const y = south ? s - o : n + o, ends = [[w - 0.2, y], [e + 0.2, y]]; eave(P, B, L, ...(south ? ends : ends.reverse()), EAVE, o, { high: 0.16, pipes: [0.02, 0.98], low: GROUND });
    if (!P.light) for (const x of [-4.4, 3.35]) { const y1 = south ? s + 0.6 : n - 0.6; dormerless(P, x, y1, top(y1), south, rise); }
  }
  for (const [x, y, deg] of [[w, s, 225], [e, s, 315], [e, n, 45], [w, n, 135]]) { const a = (deg * Math.PI) / 180, [c, d] = [Math.cos(a), Math.sin(a)], p = [x - c * 0.35, y - d * 0.35]; pier(P, P.wall(B, [p[0] + d * 0.5, p[1] - c * 0.5], [p[0] - d * 0.5, p[1] + c * 0.5]), 0, 1, 1.9); }
  // The roof, and the gable walls that close it.
  const [x0, x1] = [w - 0.2, e + 0.25]; facet(P, B, L.slate, [[x0, s - o, EAVE], [x1, s - o, EAVE], [x1, MID, RIDGE], [x0, MID, RIDGE]]); facet(P, B, L.slate, [[x1, n + o, EAVE], [x0, n + o, EAVE], [x0, MID, RIDGE], [x1, MID, RIDGE]]);
  if (!P.light) P.rod(B, L.lead, [[x0, MID, RIDGE + 0.02], [x1, MID, RIDGE + 0.02]], 0.07, { sides: 6 });
  const W = P.wall(B, [w, n], [w, s]), E = P.wall(B, [e, s], [e, n]), l = n - s, c = MID - s, under = 0.12;
  W.sheet(L.white, [[0, LOW], [l, LOW], [l, top(s) - under], [c, RIDGE - under], [0, top(n) - under]].slice()); const from = 125.05, side = [[0.95, 5.6], [l - 0.95 - 0, 0]];
  const eyes = [1.95, l - 1.95].map((u) => pointed(u, 0.62, 118.6, 121.9, 123.1)); wall(P, E, L.white, 0, l, LOW, from - 0.5, eyes); for (const a of eyes) lancet(P, E, LANCET, a, { deep: 0.4, rim: 0.12, foils: 4, sill: 0.25 });
  const at = (z) => (RIDGE - under - z) / rise; E.sheet(L.white, [[0, from - 0.5], [l, from - 0.5], [c + at(from), from], [c - at(from), from]]); E.sheet(L.brick, [[c - at(from), from], [c + at(from), from], [c, RIDGE - under]], 0.02);
  if (!P.light) {
    // Timbers: sills and rails, short posts that stand by turns over each other's gaps, and the rafters at the edge.
    const rails = [125.12, 126.45, 127.75, 129, 130.2, 131.35, 132.45]; rails.forEach((z, i) => { const h = at(z) - 0.05; E.box(L.timber, c - h, c + h, z - 0.08, z + 0.08, 0.02, 0.05); const next = rails[i + 1] ?? 133.6; for (let u = i % 2 ? 0.55 : 0; u < at(next) - 0.1; u += 1.1) for (const g of u ? [-1, 1] : [1]) E.box(L.timber, c + g * u - 0.07, c + g * u + 0.07, z + 0.08, next - 0.08, 0.02, 0.045, { skip: "tb" }); });
    for (const g of [-1, 1]) E.bar(L.timber, [c + g * at(from), from], [c, RIDGE - under - 0.05], 0.2, 0.02, 0.055); for (const f of [W, E]) for (const g of [-1, 1]) { const m = f === E ? c : l - c; f.bar(L.board, [m + g * (c + o), EAVE - 0.05], [m, RIDGE - 0.08], 0.2, f === E ? 0.05 : 0, f === E ? 0.24 : 0.19); }
  }
}
/** A hatch of glass that lies in the roof. */
function dormerless(P, x, y, z, south, rise) { const g = south ? 1 : -1, k = 0.32, c = [[x - k, y, z + 0.05], [x + k, y, z + 0.05], [x + k, y + g * 0.45, z + 0.45 * rise + 0.05], [x - k, y + g * 0.45, z + 0.45 * rise + 0.05]]; P.quad(L.zinc, (south ? c : c.reverse()).map(B)); const i = [[x - k + 0.06, y + g * 0.05], [x + k - 0.06, y + g * 0.05], [x + k - 0.06, y + g * 0.4], [x - k + 0.06, y + g * 0.4]].map(([a, b]) => [a, b, z + abs(b - y) * rise + 0.08]); P.quad({ kind: 8, color: "#4a565e" }, (south ? i : i.reverse()).map(B)); }

/** The choir, with a wide window of green sandstone and the old portal on its south side. */
function choir(P) {
  const [w, e, s, n] = [7.9, 16.3, -4.6, 4.6], EAVE = 124.45, RIDGE = 129.75, o = 0.35, rise = (RIDGE - EAVE) / (n + o), long = e - w;
  const S = P.wall(B, [w, s], [e, s]), N = P.wall(B, [e, n], [w, n]), E = P.wall(B, [e, s], [e, n]), wide = pointed(3.75, 1.22, 118.9, 121.25, 122.95), north = pointed(long - 3.75, 0.95, 118.5, 121.4, 122.9), east = pointed(-s - 0.2, 1.3, 118.5, 121.1, 122.85), green = { ...LANCET, trim: L.green, ring: L.green };
  const c = 1.75, z0 = GROUND + 0.15, head = pointed(c, 0.86, z0, z0 + 2.1, z0 + 3.05);
  wall(P, S, L.white, 0, long, LOW, 118.6, [head]); wall(P, S, L.white, 0, long, 118.6, EAVE, [wide]); wall(P, N, L.white, 0, long, LOW, EAVE, [north]); wall(P, E, L.white, 0, E.long, LOW, EAVE, [east]); E.sheet(L.white, [[0, EAVE], [E.long, EAVE], [E.long, EAVE + 0.2], [-s, RIDGE - 0.12], [0, EAVE + 0.2]]);
  lancet(P, S, green, wide, { lights: 3, deep: 0.45, rim: 0.2, foils: 5, sill: 0.25 }); lancet(P, N, LANCET, north, { lights: 3, deep: 0.4, rim: 0.12, foils: 4, sill: 0.25 }); lancet(P, E, green, east, { lights: 3, deep: 0.45, rim: 0.16, foils: 4, sill: 0.25 });
  // The portal: a block of ochre and green stone with a pointed arch in steps, slim columns and a dark door.
  if (P.light) S.pane(L.door, c - 0.5, c + 0.5, z0, z0 + 2.05, 0.02, { part: [0, 0, 1, 1] });
  else {
    const f = S, d = 0.12, ring = head.ring(0, 8); f.solid(L.ochre, [[c - 1.42, LOW], [c + 1.42, LOW], [c + 1.42, z0 + 3.35], [c - 1.42, z0 + 3.35]], 0, d, { holes: [ring] });
    mold(P, f, L.ochre, head, [[-0.36, -0.42], [-0.36, -0.36], [-0.24, -0.3], [-0.24, -0.2], [-0.12, -0.14], [-0.12, -0.04], [0, 0.02], [0, d + 0.01], [0.08, d + 0.03], [0.12, d - 0.01]], { n: P.phone ? 4 : 9 });
    f.sheet(L.ochre, pointed(c, 0.5, z0 + 2.05, z0 + 2.1, z0 + 2.75).ring(0, 8), -0.4); f.pane(L.door, c - 0.5, c + 0.5, z0, z0 + 2.05, -0.42, { part: [0, 0, 1, 1] }); f.box(L.green, c - 0.5, c + 0.5, z0 - 0.06, z0 + 0.12, -0.42, -0.1);
    f.box(L.green, c - 1.5, c + 1.5, z0 + 3.35, z0 + 3.5, 0, d + 0.1); for (const g of [-1, 1]) { const a = c + g * 0.86, b = c + g * 1.48; f.box(L.green, min(a, b), max(a, b), z0 + 2.02, z0 + 2.16, 0, d + 0.09); f.box(L.green, min(a, b), max(a, b), LOW, z0 + 0.42, 0, d + 0.14); for (const [k, q] of [[0.8, 0.02], [0.68, -0.12]]) P.turned(standing(f), L.green, [q, c + g * k], [[0.1, z0], [0.1, z0 + 0.34], [0.055, z0 + 0.42], [0.055, z0 + 1.72], [0.1, z0 + 1.98], [0.11, z0 + 2.12]], { sides: P.phone ? 6 : 10 }); }
    if (!P.phone) for (const z of [0.45, 1.55]) f.box(L.iron, c - 0.48, c - 0.05, z0 + z, z0 + z + 0.06, -0.42, -0.4, { skip: "" });
    for (const q of [S, E, N]) q.box(L.white, q === S ? 3.3 : 0, q.long, LOW, GROUND + 0.55, 0, 0.07, { skip: "b" });
  }
  const x1 = e + 0.25; facet(P, B, L.slate, [[w, s - o, EAVE], [x1, s - o, EAVE], [x1, 0, RIDGE], [w, 0, RIDGE]]); facet(P, B, L.slate, [[x1, n + o, EAVE], [w, n + o, EAVE], [w, 0, RIDGE], [x1, 0, RIDGE]]);
  eave(P, B, L, [w, s - o], [x1, s - o], EAVE, o, { high: 0.16, pipes: [0.05], low: GROUND }); eave(P, B, L, [x1, n + o], [w, n + o], EAVE, o, { high: 0.16, pipes: [0.05], low: GROUND });
  if (!P.light) { P.rod(B, L.lead, [[w, 0, RIDGE + 0.02], [x1, 0, RIDGE + 0.02]], 0.07, { sides: 6 }); for (const g of [-1, 1]) E.bar(L.board, [n + g * (n + o), EAVE - 0.05], [n, RIDGE - 0.08], 0.18, 0, 0.24); dormerless(P, 11.3, s + 0.55, EAVE + (0.55 + o) * rise, true, rise); dormerless(P, 11.3, n - 0.55, EAVE + (0.55 + o) * rise, false, rise); }
}

/** The low sacristy on the north, joined to the church by a passage with a flat roof. */
function sacristy(P) {
  const [x0, x1, y0, y1] = [2.5, 8.75, 13.8, 19.9], EAVE = 117.85, o = 0.4, z = GROUND + 0.02, E = P.wall(B, [x1, y0], [x1, y1]), strip = [0.6, 5.5, 116.75, 117.4], gate = [0.35, 1.3, z, z + 2.1];
  wall(P, E, L.white, 0, E.long, LOW, EAVE, [], P.light ? [] : [[2, 5.75, 116.65, 117.4], gate]); doorway(P, E, ...gate, L.door, { frame: 0, deep: 0.12 });
  for (const [a, b] of [[[x0, y0], [x1, y0]], [[x1, y1], [x0, y1]], [[x0, y1], [x0, y0]]]) { const f = P.wall(B, a, b); f.field(L.white, 0, f.long, LOW, EAVE); }
  if (!P.light) { E.reveal(L.paint, 2, 5.75, 116.65, 117.4, 0, 0.15); E.pane(L.glass, 2, 5.75, 116.65, 117.4, -0.14); E.ring(L.paint, 1.94, 5.81, 116.59, 117.46, 0.07, 0, 0.04, { skip: "" }); for (const u of [3.25, 4.5]) E.box(L.paint, u - 0.05, u + 0.05, 116.65, 117.4, -0.14, 0.03, { skip: "tb" }); if (!P.phone) for (let u = 2.12; u < 5.7; u += 0.125) E.box(L.black, u - 0.009, u + 0.009, 116.72, 117.33, -0.05, -0.035, { skip: "tb" }); }
  const c = [[x0 - o, y0 - o], [x1 + o, y0 - o], [x1 + o, y1 + o], [x0 - o, y1 + o]].map((p) => [...p, EAVE]), tip = [(x0 + x1) / 2, (y0 + y1) / 2, 119.95]; c.forEach((p, i) => { const q = c[(i + 1) % 4]; facet(P, B, L.slate, [p, q, tip]); eave(P, B, L, p, q, EAVE, o, { high: 0.14, pipes: i === 1 ? [0.97] : [], low: GROUND }); if (!P.light) P.rod(B, L.lead, [p, tip], 0.05, { sides: 5, ends: false }); });
  P.block(B, L.white, 5.6, 6.7, y1 - 0.35, y1 + 0.15, LOW, 119.9); if (!P.light) P.block(B, L.flat, 5.5, 6.8, y1 - 0.45, y1 + 0.25, 119.9, 119.98, { under: L.flat });
  const [a0, a1, top] = [4.9, 8.5, 117.55], Q = P.wall(B, [a1, 8.4], [a1, y0]), doors = [[0.75, 1.65], [3.55, 4.5]].map(([a, b]) => [a, b, z, z + 2.05]); wall(P, Q, L.white, 0, Q.long, LOW, top, [], doors); for (const d of doors) doorway(P, Q, ...d, L.door, { frame: 0, deep: 0.12 }); const R = P.wall(B, [a0, y0], [a0, 8.4]); R.field(L.white, 0, R.long, LOW, top);
  P.block(B, L.flat, a0 - 0.15, a1 + 0.2, 8.4, y0, top, top + 0.14, { under: L.flat });
}

await putOnMap("st-lambertus-stromberg", {
  name: "St. Lambertus", building: "w41434276", replaces: ["w563364882"], source: "https://commons.wikimedia.org/wiki/Category:St._Lambertus_(Stromberg)", spot: B.park([0, 2]), phone: true, open: false,
  draw: (m, light, phone) => { const P = pen(m, { light, phone }); tower(P); nave(P); choir(P); sacristy(P); },
  notes: "Drawn by code after photos on Wikimedia Commons by Ath (CC0) and Chris06 (public domain), a plan by Albert Ludorff of 1897 (public domain) and a public 3D mesh of 2019 that were only looked at and measured. No picture of a real wall is used. Estimated: the tracery, the slits in the tower, the timbers of the gable, the back of the sacristy, and the western wall behind the trees.",
}, PICTURES);
