// Draws the church of St. Vitus in Lette near Oelde with its courtyard, and puts it on the map as a detailed model. Run it from the main folder:
//   node site/scripts/art/oelde-vitus-lette.mjs
// The walls follow photos and a 3D mesh that were only looked at and measured: every picture on them is drawn by code.
import { arch, bands, clock, dialFace, dormer, eave, facet, frieze, helm, ironCross, oculus, panes, portal, portalOf, slates, twin, window, zigzag } from "./oelde-kirchen-kit.mjs";
import { course, ledge, pierced, stones } from "./oelde-gotik-kit.mjs";
import { putOnMap } from "./oelde-park-kit.mjs";
import { bricks, frameOn, pen, sandstone, slats } from "./oelde-rathaus-kit.mjs";

/** The grid of the old church: x runs along the nave to the east, y to the north. The hall of the 20th century is turned a little against it. */
const F = frameOn(442093, 5748545, 5.5), H = frameOn(442093, 5748545, 7.4);
const GROUND = 74.95, LOW = 74.3;

const PALE = { W: 3.2, H: 3.2, high: [0.15, 0.25], long: [0.35, 0.95], tones: ["#d0c3a3", "#cabc99", "#d5c9ab", "#c1b38f", "#cdc0a2", "#b8aa87", "#c4ad82"], joint: "#aca087", gap: 0.02, rough: 1.5, spread: 0.12, common: 1.6, wave: 0.02, k: 4 };
const OLD = { W: 3.2, H: 3.2, high: [0.15, 0.3], long: [0.22, 0.65], tones: ["#c5b591", "#bcab85", "#cdc0a0", "#b2a07b", "#c6b48c", "#a69474", "#d6cbb0", "#b98d55", "#8f6d48"], joint: "#a99a7e", gap: 0.022, rough: 1.5, spread: 0.16, common: 1.4, wave: 0.028, k: 14 };
const BROWN = { W: 3.2, H: 3.2, high: [0.14, 0.26], long: [0.2, 0.55], tones: ["#ad8a5e", "#a27c50", "#b7996e", "#8e6c49", "#c0a57a", "#95613f", "#a5937a"], joint: "#8b7a63", gap: 0.022, rough: 1.4, spread: 0.16, common: 1.2, wave: 0.028, k: 27 };
const PICTURES = [
  stones(1024, 1024, PALE), stones(1024, 1024, OLD), stones(768, 768, BROWN), sandstone({ base: "#c39c69" }), slates({ tones: ["#5b5c61", "#55565b", "#626368", "#4f5055"], lichen: 0.6 }),
  bricks({ w: 512, h: 512, across: 8, rows: 26, tones: ["#96604a", "#8a5542", "#a36c54", "#7d4b3b", "#9c6a55", "#6f4638"], joint: "#b5a591", k: 17 }),
  dialFace, zigzag({ colors: ["#7d4527", "#743e22", "#86502f"], turns: 4 }), zigzag({ colors: ["#4b2722", "#43221e", "#54302a"], turns: 4, k: 29 }), panes(), slats({ color: "#5b5148", n: 8 }), slats({ color: "#e4e4de", n: 8 }), panes({ base: [70, 80, 88], across: 4, rows: 6, lead: "#e6e6e0", k: 3 }),
];
const L = {
  pale: { kind: 12, color: "#ffffff", picture: 0, size: [3.2, 3.2], flat: "#c9bc9c", under: 0 }, old: { kind: 12, color: "#ffffff", picture: 1, size: [3.2, 3.2], flat: "#bfaf8d", under: 0 }, brown: { kind: 12, color: "#ffffff", picture: 2, size: [3.2, 3.2], flat: "#a48460", under: 0 },
  ochre: { kind: 12, color: "#ffffff", picture: 3, size: [1.6, 1.6], flat: "#c39c69", under: 1, worn: "#cfc5b4" }, weathered: { kind: 12, color: "#a99f98", picture: 3, size: [1.6, 1.6], flat: "#816c50", under: 1 }, light: { kind: 12, color: "#f6f8ff", picture: 0, size: [6.4, 6.4], flat: "#cdc5b0", under: 1 },
  smooth: { kind: 1, color: "#cfc3a6" }, carved: { kind: 1, color: "#b98f5c" }, pale_: { kind: 1, color: "#cbbf9f" }, band: { kind: 1, color: "#c3b7a2" },
  slate: { kind: 12, color: "#ffffff", picture: 4, size: [2, 2.1], flat: "#5a5b60", under: 3 }, cap: { kind: 3, color: "#4b4c51" }, brick: { kind: 12, color: "#ffffff", picture: 5, size: [2.1, 2.08], flat: "#8c5b48", under: 2 },
  dial: { kind: 11, color: "#ffffff", picture: 6, flat: "#25231f", under: 4 }, door: { kind: 12, color: "#ffffff", picture: 7, flat: "#6c3d23", under: 7 }, gate: { kind: 12, color: "#ffffff", picture: 8, flat: "#43241f", under: 7 },
  glass: { kind: 11, color: "#ffffff", picture: 9, size: [0.6, 1.2], flat: "#3b444c", under: 8 }, louver: { kind: 12, color: "#ffffff", picture: 10, size: [1, 0.8], flat: "#3f3933", under: 7 }, blind: { kind: 12, color: "#ffffff", picture: 11, size: [3, 1.6], flat: "#c4c5c0", under: 4 }, grid: { kind: 11, color: "#ffffff", picture: 12, size: [1.2, 2.4], flat: "#8b9296", under: 8 },
  gold: { kind: 6, color: "#dcb95e" }, black: { kind: 7, color: "#17181b" }, iron: { kind: 5, color: "#2e3032" }, zinc: { kind: 5, color: "#6b7073" }, board: { kind: 7, color: "#4a443d" }, white: { kind: 4, color: "#e6e4dc" }, dark: { kind: 7, color: "#3a2a22" }, see: { kind: 8, color: "#3c474b" }, wood: { kind: 7, color: "#a8794c" }, green: { kind: 5, color: "#2f4437" },
};
const OPEN = { trim: L.weathered, pane: L.glass }, RIM = { trim: L.light, glass: L.glass, bar: L.black, zinc: L.zinc, board: L.board };

/** The tower: a lower part with the portal, and above a ledge two rows of twin windows between flat strips, under a slate spire. */
function tower(P) {
  const [w0, e0, s0, n0] = [-18.45, -11.9, 4.45, 11.05], ring = [[w0, s0], [e0, s0], [e0, n0], [w0, n0]], o = 0.1, sides = ring.map((p, i) => [p, ring[(i + 1) % 4]]), long = e0 - w0, mid = long / 2;
  // Below: the west side has the portal and a twin window.
  const low = [[w0 - o, s0 - o], [e0 + o, s0 - o], [e0 + o, n0 + o], [w0 - o, n0 + o]], W = P.wall(F, low[3], low[0]), S = P.wall(F, low[0], low[1]), c = W.long / 2;
  const door = { c, w: 0.66, z0: GROUND, zd: GROUND + 2.2, steps: 1, step: 0.3, deep: 0.3, frame: 0.3, leaves: 2 }, over = arch(c, 0.46, 78.95, 81.5);
  pierced(P, W, L.pale, 0, W.long, LOW, 83.4, P.light ? [] : [portalOf(door), over]); S.field(L.pale, 0, S.long, LOW, 83.4);
  P.wall(F, low[2], low[3]).field(L.pale, 0, W.long, 79, 83.4);
  portal(P, W, { trim: L.ochre, door: L.gate, iron: L.iron, carved: L.carved }, door); twin(P, W, { trim: L.ochre, pane: L.glass }, over);
  for (const f of [W, S]) { if (!P.light) f.box(L.smooth, 0, f.long, LOW, GROUND + 0.35, 0, 0.05); f.field(L.pale, 0, f.long, 83.4, 84, { d: -0.01 }); frieze(P, f, L.ochre, 0, f.long, 83.42, 83.95, 15, { back: L.weathered }); }
  course(P, F, L.weathered, low, [[0, 83.92], [0.12, 83.98], [0.12, 84.06], [-o, 84.2]]);
  // Above: two hollows on each side that end in round arches, with the windows in them.
  sides.forEach(([a, b], i) => {
    const f = P.wall(F, a, b), hollows = [-1, 1].map((s) => arch(mid + s * 1.42, 0.93, 84.25, 94.45)), top = 95.4;
    if (P.light) f.field(L.pale, 0, long, 84, top);
    else {
      pierced(P, f, L.pale, 0, long, 84, top, hollows);
      for (const a of hollows) {
        const rows = [arch(a.c, 0.5, 91.35, 93.72), ...(i === 1 ? [] : [arch(a.c, 0.5, 85.65, 87.85)])];
        f.solid(L.pale, a.ring(0, P.phone ? 4 : 8), 0, -0.1, { front: false });
        // The back of a hollow is a wall of its own, cut where the arch begins.
        pierced(P, { ...f, field: (look, u0, u1, z0, z1, q) => f.field(look, u0, u1, z0, z1, { ...q, d: -0.1 }), sheet: (look, r) => f.sheet(look, r, -0.1) }, L.pale, a.c - a.w, a.c + a.w, 84.25, a.zs, rows.map((r) => (r.zt > a.zs ? arch(r.c, r.w, r.z0, r.zt) : r)));
        f.sheet(L.pale, a.ring(0, P.phone ? 4 : 8, a.zs), -0.1, { holes: [] });
        rows.forEach((r, j) => twin(P, f, { trim: L.weathered, pane: j ? L.glass : L.louver }, r, { d: -0.1 }));
        frieze(P, f, L.weathered, a.c - a.w, a.c + a.w, 89.45, 89.95, 5, { d: -0.1, out: 0.08, back: L.ochre }); ledge(P, f, L.weathered, a.c - a.w, a.c + a.w, 90.05, 0.1, { high: 0.06, face: 0.04 });
      }
    }
    if (P.light) for (const s of [-1, 1]) for (const [z0, z1] of [[91.35, 93.72], [85.65, 87.85]]) twin(P, f, { trim: L.weathered, pane: L.glass }, arch(mid + s * 1.42, 0.5, z0, z1));
    frieze(P, f, L.weathered, 0, long, 94.92, 95.4, 15, { out: 0.12, back: L.ochre });
    clock(P, f, L, [mid, 94.32], 0.58, { d: 0.02 });
  });
  const [x, y] = [(w0 + e0) / 2, (s0 + n0) / 2], half = long / 2 + 0.36;
  helm(P, F, L.slate, [x, y], { half, z0: 95.35, z1: 98.2, z2: 111.3, r: 2.35, cap: L.cap });
  for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) eave(P, F, L, [x + a[0] * half, y + a[1] * half], [x + b[0] * half, y + b[1] * half], 95.36, 0.38, { high: 0.1, gutter: false });
  P.turned(F, L.zinc, [x, y], [[0.16, 111], [0.12, 111.35], [0.05, 111.5]], { sides: 8 }); ironCross(P, F, { iron: L.iron }, [x, y], 111.55, 2, { turn: 90 });
  if (!P.light) { const f = P.wall(F, [x - half, y + 0.3], [x - half, y - 0.3]); f.box(L.zinc, 0.3, 0.75, 96.75, 97.35, -1.9, -1.35); }
}

/** The old nave with its southern wall, and the aisle under the long northern side of the same roof. */
function nave(P) {
  const S = P.wall(F, [-11.9, 3.1], [3.4, 3.1]), u = (x) => x + 11.9, windows = [arch(u(-8.2), 0.6, 79.5, 82.02), arch(u(-0.6), 0.38, 79.7, 81.8)], eyes = [u(-9.6), u(-6.6)], door = { c: u(-0.5), w: 0.56, z0: GROUND, zd: GROUND + 1.98, steps: 2, step: 0.24, deep: 0.2, frame: 0 }, hole = portalOf(door);
  const wallTop = 82.3;
  if (P.light) S.field(L.old, 0, S.long, LOW, wallTop);
  else {
    // The two round windows need openings with a round edge, so the wall around them is one sheet.
    const [a, b] = [eyes[0] - 1.3, eyes[1] + 1.3], n = P.phone ? 12 : 28, round = eyes.map((c) => Array.from({ length: n }, (_, i) => [c + 0.82 * Math.cos((i / n) * 2 * Math.PI), 76.5 + 0.82 * Math.sin((i / n) * 2 * Math.PI)]));
    S.sheet(L.old, [[a, 75.4], [b, 75.4], [b, 77.6], [a, 77.6]], 0, { holes: round });
    S.field(L.old, 0, a, 75.4, 77.6); S.field(L.old, b, door.c - 1.6, 75.4, 77.6); S.field(L.old, 0, door.c - 1.6, LOW, 75.4);
    pierced(P, S, L.old, 0, door.c - 1.6, 77.6, wallTop, [windows[0]]); pierced(P, S, L.old, door.c - 1.6, S.long, 78.6, wallTop, [windows[1]]); S.field(L.old, door.c + 1.6, S.long, LOW, 78.6); S.field(L.old, door.c - 1.6, door.c - 1.6, 77.6, 78.6);
    // The portal sits in a block that stands out from the wall.
    const D = P.wall(F, [door.c - 1.6 - 11.9, 2.75], [door.c + 1.6 - 11.9, 2.75]), own = { ...door, c: 1.6 }; pierced(P, D, L.light, 0, 3.2, LOW, 78.5, [portalOf(own)]);
    portal(P, D, { trim: L.ochre, stone: L.pale_, door: L.door, iron: L.iron, carved: L.pale_ }, own);
    for (const [v, w] of [[0, "l"], [3.2, "r"]]) D.box(L.light, v, v, LOW, 78.5, -0.4, 0, { skip: w === "l" ? "rtbf" : "ltbf" }); D.box(L.smooth, -0.06, 3.26, 78.5, 78.64, -0.4, 0.05);
    S.box(L.old, u(-4.4), u(-3.1), LOW, wallTop, 0, 0.25, { skip: "b" }); S.box(L.brown, u(2.3), u(3.2), LOW, wallTop, 0, 0.45, { skip: "b" });
  }
  if (P.light) { S.pane(L.door, hole.c - 0.56, hole.c + 0.56, GROUND, GROUND + 2, 0.4, { part: [0, 0, 1, 1] }); S.box(L.light, hole.c - 1.6, hole.c + 1.6, LOW, 78.6, 0, 0.35, { skip: "b" }); }
  window(P, S, RIM, windows[0], { frame: 0.22, deep: 0.35, bars: [4, 8] }); window(P, S, RIM, windows[1], { frame: 0.2, deep: 0.35, bars: [3, 7] });
  for (const c of eyes) oculus(P, S, RIM, [c, 76.5], 0.66, 0.31, 0.42);
  // Beside the tower the end of the nave shows.
  const E = P.wall(F, [-11.95, 4.6], [-11.95, 3.1]); E.field(L.old, 0, E.long, LOW, 82.6); P.wall(F, [-11.95, 11.2], [-11.95, 11.0]).field(L.old, 0, 0.2, 83, 85.4);

  const ridge = 87.85, rn = (y) => ridge - (y - 8.4) * ((ridge - 78.3) / 10.4), rs = (y) => ridge - (8.4 - y) * ((ridge - 82.2) / 5.85);
  facet(P, F, L.slate, [[-12.2, 2.55, rs(2.55)], [6, 2.55, rs(2.55)], [8.6, 8.4, ridge], [-12.2, 8.4, ridge]]);
  facet(P, F, L.slate, [[8.6, 18.8, rn(18.8)], [-12.0, 18.8, rn(18.8)], [-12.0, 8.4, ridge], [8.6, 8.4, ridge]]);
  facet(P, F, L.slate, [[-12.0, 18.8, rn(18.8)], [-18.9, 18.8, rn(18.8)], [-18.9, 11.0, rn(11)], [-12.0, 11.0, rn(11)]]);
  if (!P.light) P.rod(F, L.cap, [[-12, 8.4, ridge + 0.02], [8.6, 8.4, ridge + 0.02]], 0.09, { sides: 6 });
  eave(P, F, L, [-12.2, 2.55], [3.5, 2.55], rs(2.55), 0.55, { pipes: [0.985], low: GROUND }); eave(P, F, L, [3.6, 18.8], [-18.9, 18.8], rn(18.8), 0.3, { pipes: [0.02, 0.98], low: GROUND });

  // The aisle: brown stone with a row of small windows.
  const N = P.wall(F, [3.6, 18.5], [-18.6, 18.5]), v = (x) => 3.6 - x, small = [1, -1.3, -3.9, -6.5, -8.9, -11.3, -14.8].map((x) => [v(x) - 0.55, v(x) + 0.55, 76.2, 77.6]), topN = rn(18.5) - 0.1;
  N.field(L.brown, 0, N.long, LOW, topN, { holes: P.light ? [] : small });
  const pane = (f, [a, b, z0, z1]) => { if (P.light) return f.pane(L.grid, a, b, z0, z1, 0.02); f.reveal(L.brown, a, b, z0, z1, 0, 0.16); f.pane(L.grid, a, b, z0, z1, -0.15, { part: [0, 0, 1, 1] }); f.ring(L.white, a, b, z0, z1, 0.07, -0.15, -0.09); f.box(L.white, (a + b) / 2 - 0.035, (a + b) / 2 + 0.035, z0 + 0.07, z1 - 0.07, -0.15, -0.1, { skip: "tb" }); f.box(L.smooth, a - 0.06, b + 0.06, z0 - 0.12, z0, 0, 0.07); };
  for (const h of small) pane(N, h);
  const A = P.wall(F, [-18.6, 18.5], [-18.6, 11.05]), few = [13.1, 15.7, 17].map((y) => [18.5 - y - 0.33, 18.5 - y + 0.33, 76.6, 77.35]), edge = 18.5 - 11.05;
  A.field(L.brown, 0, edge, LOW, topN, { holes: P.light ? [] : few }); A.sheet(L.brown, [[0, topN], [edge, topN], [edge, rn(11.05) - 0.1]]); for (const h of few) pane(A, h);
  if (!P.light) A.bar(L.board, [-0.32, rn(18.8) - 0.1], [edge, rn(11.05) - 0.1], 0.2, 0, 0.3);
  // Three dormers stand on the long side of the roof.
  for (const x of [-0.8, -7.8, -14.8]) {
    dormer(P, F, { front: L.white, slate: L.slate }, [x, 17.35, rn(17.35)], 90, { w: 1.24, h: 1.15, tip: 0.6, rise: (ridge - 78.3) / 10.4 });
    const f = P.wall(F, [x + 0.62, 17.35], [x - 0.62, 17.35]), z = rn(17.35); f.pane(L.grid, 0.1, 1.14, z + 0.25, z + 1.07, 0.02, { part: [0, 0, 1, 1] }); if (!P.light) f.box(L.white, 0.59, 0.65, z + 0.25, z + 1.07, 0.01, 0.05, { skip: "tb" });
  }
}

/** The hall of the 20th century: brick with level strips of pale stone, under a high slate roof whose ends are nearly upright. */
function hall(P) {
  const [w, e, s, n] = [3.6, 24.6, -16.8, 18.5], TOP = 83.1, heights = [76.8, 77.5, 78.5, 79.4, 80.3, 81.4, 82.4], big = (c) => arch(c, 0.95, 79.35, 82.05);
  const wall = (a, b, arches, { more = [], from = LOW } = {}) => {
    const f = P.wall(H, a, b), real = P.light ? [] : arches; pierced(P, { ...f, field: (look, u0, u1, z0, z1, q) => f.field(look, u0, u1, z0, z1, { ...q, holes: [...(q.holes ?? []), ...(P.light ? [] : more)] }) }, L.brick, 0, f.long, from, TOP, real);
    bands(P, f, L.band, 0, f.long, heights.filter((z) => z > from), 0.13, [...arches.map((a) => [a.c - a.w - 0.2, a.c + a.w + 0.2, a.z0 - 0.15, a.zt + 0.2]), ...more]);
    for (const a of arches) window(P, f, { trim: L.band, glass: L.grid, bar: L.white }, a, { frame: 0.2, deep: 0.25, bars: [4, 6] });
    for (const [a, b, z0, z1] of more) { if (P.light) { f.pane(L.grid, a, b, z0, z1, 0.02); continue; } f.reveal(L.brick, a, b, z0, z1, 0, 0.18); f.pane(L.grid, a, b, z0, z1, -0.17, { part: [0, 0, 1, 1] }); f.ring(L.band, a - 0.12, b + 0.12, z0 - 0.12, z1 + 0.12, 0.12, 0, 0.03, { skip: "" }); }
    return f;
  };
  const W = wall([w, n], [w, s], [big(n + 1), big(n + 9)]);
  wall([w, s], [e, s], [big(10.5)], { more: [8, 14.2, 20.2].map((x) => [x - w - 0.55, x - w + 0.55, 76.75, 77.65]) });
  wall([e, s], [e, 3.3], [big(s * -1 - 9), big(s * -1 - 1)]); wall([e, 13.3], [e, n], []);
  wall([e, n], [w, n], [big(e - 21.2), big(e - 7)]);
  if (!P.light) { W.box(L.band, n + 4.62, n + 4.78, 76, 77.2, 0, 0.05); W.box(L.band, n + 4.2, n + 5.2, 76.68, 76.84, 0, 0.05); }
  // The roof.
  const o = 0.35, [x0, x1, y0, y1] = [w - o, e + o, s - o, n + o], x = (w + e) / 2, z = 93.45, [ys, yn] = [-14.4, 16.8];
  facet(P, H, L.slate, [[x0, y1, TOP], [x0, y0, TOP], [x, ys, z], [x, yn, z]], { step: 4 }); facet(P, H, L.slate, [[x1, y0, TOP], [x1, y1, TOP], [x, yn, z], [x, ys, z]], { step: 4 });
  facet(P, H, L.slate, [[x0, y0, TOP], [x1, y0, TOP], [x, ys, z]], { step: 4 }); facet(P, H, L.slate, [[x1, y1, TOP], [x0, y1, TOP], [x, yn, z]], { step: 4 });
  if (!P.light) { const hips = [[x0, y0, x, ys], [x1, y0, x, ys], [x1, y1, x, yn], [x0, y1, x, yn]]; for (const [a, b, c, d] of hips) P.rod(H, L.cap, [[a, b, TOP + 0.03], [c, d, z]], 0.08, { sides: 5, ends: false }); P.rod(H, L.cap, [[x, ys, z + 0.02], [x, yn, z + 0.02]], 0.1, { sides: 6 }); }
  eave(P, H, L, [x0, 2.5], [x0, y0], TOP, o, { pipes: [0.98], low: GROUND }); eave(P, H, L, [x0, y1], [x0, 14.6], TOP, o); eave(P, H, L, [x0, y0], [x1, y0], TOP, o); eave(P, H, L, [x1, y0], [x1, 2.8], TOP, o, { pipes: [0.02], low: GROUND }); eave(P, H, L, [x1, 13.8], [x1, y1], TOP, o, { pipes: [0.98], low: GROUND }); eave(P, H, L, [x1, y1], [x0, y1], TOP, o);
  // White slats in a dormer over the south end, for the sound of the organ and the air of the attic.
  const f = P.wall(H, [x - 1.5, y0 + 0.35], [x + 1.5, y0 + 0.35]), slope = (ys - y0) / (z - TOP), at = (q) => y0 + slope * (q - TOP);
  f.sheet(L.blind, [[0, 83.5], [3, 83.5], [3, 85.1], [1.5, 86.45], [0, 85.1]], 0);
  if (!P.light) for (const [a, b] of [[[0, 83.5], [0, 85.1]], [[3, 83.5], [3, 85.1]], [[0, 85.1], [1.5, 86.45]], [[1.5, 86.45], [3, 85.1]]]) f.bar(L.white, a, b, 0.12, 0, 0.05);
  const front = y0 + 0.25; for (const g of [-1, 1]) { const X = (u) => x + g * u, side = [[X(1.5), front + 0.1, 83.4], [X(1.5), at(85.1), 85.1], [X(1.5), front + 0.1, 85.1]]; facet(P, H, L.slate, g > 0 ? side : [side[0], side[2], side[1]], { step: 9 }); const r = [[X(1.75), front - 0.1, 84.95], [X(1.75), at(84.95), 84.95], [X(0), at(86.6) + 0.05, 86.6], [X(0), front - 0.1, 86.6]]; facet(P, H, L.slate, g > 0 ? r : [r[3], r[2], r[1], r[0]], { step: 9 }); }

  // The chapel with five sides on the east.
  const plan = [[24.6, 2.9], [27.8, 6], [27.7, 10.9], [24.8, 13.7]], z3 = 82.9;
  plan.slice(1).forEach((b, i) => { const f = P.wall(H, plan[i], b), a = arch(f.long / 2, 0.5, 78.9, 81.6); pierced(P, f, L.brick, 0, f.long, LOW, z3, P.light ? [] : [a]); bands(P, f, L.band, 0, f.long, heights, 0.13, [[a.c - 0.7, a.c + 0.7, 78.75, 81.8]]); window(P, f, { trim: L.band, glass: L.glass, bar: L.black }, a, { deep: 0.25, bars: [2, 6] }); });
  const eaves = [[24.35, 2.45], [28.2, 5.85], [28.1, 11.1], [24.35, 14.2]].map((p) => [...p, z3]), tip = [23.1, 8.4, 88], inner = [19.4, 8.4, 88];
  for (let i = 0; i < 3; i++) { facet(P, H, L.slate, [eaves[i], eaves[i + 1], tip]); eave(P, H, L, eaves[i], eaves[i + 1], z3, 0.4, { pipes: i === 1 ? [0.02] : [], low: GROUND }); if (!P.light && i) P.rod(H, L.cap, [eaves[i], tip], 0.07, { sides: 5, ends: false }); }
  facet(P, H, L.slate, [eaves[0], tip, inner]); facet(P, H, L.slate, [tip, eaves[3], inner]);
}

/** The covered walk around the courtyard, with two round rooms, a chimney, and the glass house with the old works of the tower clock. */
function court(P) {
  const E = 77.9, R = 80.1, [W0, W1, S0, S1] = [-18, -12.4, -17.5, -12.2], o = 0.4, x = -15.3, y = -14.9;
  facet(P, F, L.slate, [[W0 - o, 4.4, E], [W0 - o, S0 - o, E], [x, y, R], [x, 4.4, R]]); facet(P, F, L.slate, [[W1 + o, S1 + o, E], [W1 + o, 4.4, E], [x, 4.4, R], [x, y, R]]);
  facet(P, F, L.slate, [[W0 - o, S0 - o, E], [3.7, S0 - o, E], [3.7, y, R], [x, y, R]]); facet(P, F, L.slate, [[3.7, S1 + o, E], [W1 + o, S1 + o, E], [x, y, R], [3.7, y, R]]);
  if (!P.light) P.rod(F, L.cap, [[x, 4.4, R + 0.02], [x, y, R + 0.02], [3.7, y, R + 0.02]], 0.07, { sides: 5 });
  const side = { board: L.white, zinc: L.zinc };
  eave(P, F, side, [W0 - o, 4.4], [W0 - o, S0 - o], E, o, { high: 0.28, pipes: [0.02, 0.55], low: GROUND }); eave(P, F, side, [W0 - o, S0 - o], [3.7, S0 - o], E, o, { high: 0.28, pipes: [0.4], low: GROUND }); eave(P, F, side, [3.4, S1 + o], [W1 + o, S1 + o], E, o, { high: 0.28 }); eave(P, F, side, [W1 + o, S1 + o], [W1 + o, 2.9], E, o, { high: 0.28 });
  const top = E - 0.28;
  // Outside: brick with openings between piers on the west side, and a closed wall toward the tower and on the south.
  const block = (x0, x1, y0, y1, look = L.brick) => P.block(F, look, x0, x1, y0, y1, LOW, top, { cap: null });
  for (const y1 of [-8, -12.9, -17]) block(W0, W0 + 0.5, y1 - 0.5, y1);
  block(W0, W0 + 0.36, -8, 4.4); block(W0, 3.6, S0, S0 + 0.36);
  // The ceiling of the walk, and glass toward the court.
  P.plate(F, L.board, [[W0, S0], [W1, S0], [W1, 4.4], [W0, 4.4]], top, { down: true }); P.plate(F, L.board, [[W1, S0], [3.6, S0], [3.6, S1], [W1, S1]], top, { down: true });
  const glazed = (a, b, gaps) => { const f = P.wall(F, a, b), n = Math.round(f.long / 1.5), w = f.long / n; for (let i = 0; i < n; i++) if (!gaps.some(([p, q]) => (i + 0.5) * w > p && (i + 0.5) * w < q)) { f.pane(L.see, i * w, (i + 1) * w, GROUND, top); if (!P.light) { f.box(L.dark, i * w - 0.05, i * w + 0.05, GROUND, top, -0.05, 0.05, { skip: "tb" }); f.box(L.dark, i * w, (i + 1) * w, GROUND, GROUND + 0.4, -0.02, 0.03); } } };
  glazed([W1, -7.4], [W1, 2.9], []); for (const y1 of [-7.4, -11.9]) block(W1 - 0.45, W1, y1 - 0.45, y1);
  glazed([3.6, S1], [W1, S1], [[2.4, 9.8], [13.6, 17]]);
  for (const [cx, cy, r] of [[-5.2, -12, 1.65], [0.3, -11.9, 1.55]]) { P.turned(F, L.brick, [cx, cy], [[r, LOW], [r, 78.6]], { sides: P.phone ? 10 : 24 }); const n = P.phone ? 10 : 20; for (let i = 0; i < n; i++) { const at = (k, q, z) => [cx + q * Math.cos((k / n) * 2 * Math.PI), cy + q * Math.sin((k / n) * 2 * Math.PI), z]; facet(P, F, L.slate, [at(i, r + 0.25, 78.55), at(i + 1, r + 0.25, 78.55), at(i + 0.5, 0, 80.8)], { step: 9 }); } P.turned(F, L.zinc, [cx, cy], [[r, 78.4], [r + 0.27, 78.46], [r + 0.27, 78.56]], { sides: n }); }
  P.block(F, L.brick, 2.45, 3.55, -12.3, -10.8, LOW, 84.8); P.block(F, L.band, 2.35, 3.65, -12.4, -10.7, 84.8, 84.95, { under: L.band });

  const G = (p) => F([p[0] - 29, p[1] - 2.7, ...p.slice(2)]), g = GROUND + 0.02, q = 1.45, t = 0.09;
  P.block(G, L.old, -q - 0.12, q + 0.12, -q - 0.12, q + 0.12, g - 0.5, g + 0.25); P.block(G, L.dark, -q, q, -q, q, g + 0.25, g + 0.42);
  if (P.light) P.block(G, L.see, -q, q, -q, q, g + 0.4, g + 2.6);
  else {
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.block(G, L.dark, a * (q - t) - t, a * (q - t) + t, b * (q - t) - t, b * (q - t) + t, g + 0.4, g + 2.6);
    for (const s of [-1, 1]) P.block(G, L.dark, s * 0.45 - 0.04, s * 0.45 + 0.04, q - 0.12, q - 0.02, g + 0.4, g + 2.4);
    P.prism(G, L.dark, [[-q, -q], [q, -q], [q, q], [-q, q]], g + 2.38, g + 2.62, { under: L.white });
    // The works: two iron frames full of brass wheels on a wooden stand, with the pendulum.
    for (const s of [-1, 1]) { P.block(G, L.wood, -0.95, 0.95, s * 0.42 - 0.07, s * 0.42 + 0.07, g + 0.95, g + 1.1); for (const u of [-0.75, 0.75]) P.block(G, L.wood, u - 0.07, u + 0.07, s * 0.42 - 0.07, s * 0.42 + 0.07, g + 0.42, g + 0.95); const f = P.wall(G, [-0.75, s * 0.36], [0.75, s * 0.36]); f.ring(L.green, 0, 1.5, g + 1.1, g + 1.95, 0.05, -0.02, 0.02, { skip: "" }); }
    const f = P.wall(G, [-0.75, 0], [0.75, 0]); for (const [u, z, r] of [[0.3, 1.5, 0.27], [0.75, 1.6, 0.22], [1.16, 1.48, 0.28], [0.55, 1.78, 0.14], [0.98, 1.8, 0.13]]) for (const d of [-0.24, 0.24]) f.boss(L.gold, [u, g + z], [[r, d - 0.01], [r, d + 0.02], [r * 0.8, d + 0.02], [r * 0.8, d], [r * 0.2, d], [r * 0.2, d + 0.03], [0, d + 0.03]], { sides: P.phone ? 8 : 18 });
    P.rod(G, L.wood, [[0, -0.6, g + 1.9], [0, -0.6, g + 0.75]], 0.025); P.turned(G, L.white, [0, -0.6], [[0, g + 0.55], [0.13, g + 0.62], [0.17, g + 0.75], [0.13, g + 0.88], [0, g + 0.95]], { sides: 10 });
  }
  const r = q + 0.4, tip = [0, 0, g + 3.5]; [[-r, -r], [r, -r], [r, r], [-r, r]].forEach((p, i, l) => { const b = l[(i + 1) % 4]; facet(P, G, L.slate, [[...p, g + 2.66], [...b, g + 2.66], tip], { step: 9 }); eave(P, G, side, p, b, g + 2.66, 0.4, { high: 0.16 }); });
}

await putOnMap("st-vitus-lette", {
  name: "St. Vitus", building: "w289395113", source: "https://commons.wikimedia.org/wiki/Category:St._Vitus_(Lette)", spot: F.park([0, 0]), phone: true, hollow: true,
  gates: [[-10.3, 3.8], [-15.1, 3]].map(([y, width]) => ({ width, height: 2.5, ends: [[-19.4, y], [-11, y]].map((p) => F.earth(p).map((v) => +v.toFixed(6))) })),
  draw: (m, light, phone) => { const P = pen(m, { light, phone }); tower(P); nave(P); hall(P); court(P); },
  notes: "Drawn by code after photos on Wikimedia Commons by Ath (CC0), Chris06 (public domain) and Andreas Vogel (CC BY-SA 3.0), a plan by Albert Ludorff (public domain) and a public 3D mesh of 2019 that were only looked at and measured. No picture of a real wall is used. Estimated: the top 2 m of the spire, the windows on the north and east sides of the hall, which trees hide, the chapel's windows, the glass toward the courtyard, and the single stones.",
}, PICTURES);
