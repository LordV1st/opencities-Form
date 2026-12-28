// Draws the church of St. Vitus in Sünninghausen near Oelde, and puts it on the map as a detailed model. Run it from the main folder:
//   node site/scripts/art/oelde-vitus-suenninghausen.mjs
// The walls follow photos and a 3D mesh that were only looked at and measured: every picture on them is drawn by code.
import { clock, cock, coping, dialFace, eave, facet, helm, ironCross, lancet, panes, saint, slates } from "./oelde-kirchen-kit.mjs";
import { buttress, gablet, ledge, mold, pierced, pointed, stones } from "./oelde-gotik-kit.mjs";
import { putOnMap } from "./oelde-park-kit.mjs";
import { bricks, copper, frameOn, pen, sandstone, slats } from "./oelde-rathaus-kit.mjs";

const { abs, cos, max, min, PI, sin } = Math;
/** The church's grid: x runs along the nave to the choir, y to the north. */
const S = frameOn(441272.8, 5735554.9, 16);
const GROUND = 137.25, LOW = 136.5, MID = 2.95;
const PICTURES = [
  bricks({ w: 640, h: 624, across: 10, rows: 32, tones: ["#6b4637", "#5f3f34", "#774e3e", "#4f3a34", "#845a47", "#3d3330", "#6b4c3f"], joint: "#a3957f", k: 41 }),
  sandstone({ base: "#ac9469" }), slates({ tones: ["#4c4d50", "#46474a", "#535457", "#424345"], lichen: 0.35, k: 5 }), dialFace, panes({ base: [66, 74, 80], across: 3, rows: 6, k: 12 }), slats({ color: "#2f2b28", n: 8 }),
  copper({ base: "#6fae98", light: "#93cbb5", dark: "#3f7a6a" }), stones(512, 512, { W: 2.4, H: 1.2, high: [0.38, 0.42], long: [0.5, 1], tones: ["#b7aa90", "#a89a80", "#c2b69d", "#9c9079"], joint: "#8f866f", gap: 0.014, rough: 0.7, k: 23 }),
];
const L = {
  brick: { kind: 12, color: "#ffffff", picture: 0, size: [2.6, 2.56], flat: "#654738", under: 2 }, edge: { kind: 12, color: "#d8c8c4", picture: 0, size: [2.56, 2.6], flat: "#6b4437", under: 2 },
  stone: { kind: 12, color: "#ffffff", picture: 1, size: [1.6, 1.6], flat: "#b59765", under: 1, worn: "#a7a38c" }, moss: { kind: 12, color: "#b9b89c", picture: 1, size: [1.6, 1.6], flat: "#837247", under: 1 }, base: { kind: 12, color: "#ffffff", picture: 7, size: [2.4, 1.2], flat: "#aea188", under: 0 },
  slate: { kind: 12, color: "#ffffff", picture: 2, size: [2, 2.1], flat: "#4b4c4f", under: 3 }, cap: { kind: 3, color: "#3f4043" }, dial: { kind: 11, color: "#ffffff", picture: 3, flat: "#25231f", under: 4 },
  glass: { kind: 11, color: "#ffffff", picture: 4, size: [0.6, 1.2], flat: "#434b50", under: 8 }, louver: { kind: 12, color: "#ffffff", picture: 5, size: [2, 1.2], flat: "#262321", under: 7 }, copper: { kind: 12, color: "#ffffff", picture: 6, size: [1.2, 2.4], flat: "#6aa993", under: 5 },
  cream: { kind: 4, color: "#d8cba8" }, statue: { kind: 1, color: "#d9cfb8" }, gold: { kind: 6, color: "#dcb95e" }, black: { kind: 7, color: "#17181b" }, iron: { kind: 5, color: "#33363a" }, zinc: { kind: 5, color: "#5f8478" }, board: { kind: 7, color: "#3a332d" }, patina: { kind: 5, color: "#4f8474" }, flat: { kind: 7, color: "#6d6c68" },
};
const LANCET = { trim: L.stone, glass: L.glass, bar: L.iron, ring: L.edge }, PIER = { quoin: L.brick, wall: L.brick, stone: L.moss };

/** A buttress with a small stone gable on its top. */
function pier(P, f, a, b, stages, top = 0.75) {
  buttress(P, f, PIER, a, b, LOW, stages, { cap: 0.4, last: top });
  if (!P.plain) { const s = stages.at(-1); gablet(P, f, L.moss, a - 0.03, b + 0.03, s.z + 0.02, top * 0.8, 0, s.d + 0.06, { o: 0.05 }); }
  if (!P.light) f.box(L.base, a - 0.06, b + 0.06, LOW, GROUND + 0.55, 0, stages[0].d + 0.06, { skip: "b" });
}
/** A plinth of pale stone along a wall, and the ledge that runs under the windows. */
function foot(P, f, u0, u1, ledgeAt) { if (P.light) return; f.box(L.base, u0, u1, LOW, GROUND + 0.5, 0, 0.09, { skip: "lrb" }); if (ledgeAt) ledge(P, f, L.moss, u0, u1, ledgeAt + 0.12, 0.13, { high: 0.12 }); }

/** The tower on the west: a portal and a large window, two windows side by side, and the bells behind slats, with a clock on each side. */
function tower(P) {
  const [w, e, s, n] = [-17.05, -10.85, -0.3, 5.9], ring = [[w, s], [e, s], [e, n], [w, n]], long = e - w, c = long / 2, TOP = 162.2;
  const bell = pointed(c, 0.62, 156.95, 159.35, 160.6), pair = [-0.95, 0.95].map((v) => pointed(c + v, 0.58, 148.95, 150.85, 151.95)), low = pointed(c, 0.62, 138.85, 141.15, 142.35), high = pointed(c, 0.76, 143.1, 145.6, 147), gate = pointed(c, 1.12, GROUND, 140.35, 142.05);
  ring.forEach((a, i) => {
    // 0 south, 1 east, 2 north, 3 west.
    const f = P.wall(S, a, ring[(i + 1) % 4]), all = i === 1 ? [bell] : i === 3 ? [gate, high, ...pair, bell] : i === 2 ? [low, ...pair, bell] : [...pair, bell], from = i === 1 ? 147 : LOW, cuts = [from, ...(i === 1 ? [] : [142.6, 148]), 154.9, TOP].filter((z, j, l) => !j || z > l[j - 1]);
    for (let j = 0; j + 1 < cuts.length; j++) pierced(P, f, L.brick, 0, long, cuts[j], cuts[j + 1], P.light ? [] : all.filter((o) => o.z0 >= cuts[j] - 0.01 && o.zt <= cuts[j + 1] + 0.01));
    lancet(P, f, { ...LANCET, glass: L.louver, bar: null }, bell, { lights: 1, deep: 0.34, foils: 4 });
    if (i !== 1) for (const o of pair) lancet(P, f, LANCET, o, { deep: 0.3, sill: 0.35 });
    if (i === 2) lancet(P, f, LANCET, low, { deep: 0.3 });
    clock(P, f, L, [c, 155.55], 0.6, { d: 0.02 });
    if (P.light) return;
    // The ledge steps up on both sides of the clock and carries the sill of the bell window.
    for (const g of [-1, 1]) { const [a, b, k] = [c + g * (long / 2 + 0.06), c + g * 1.05, c + g * 0.7]; f.box(L.stone, min(a, b), max(a, b), 154.92, 155.07, 0, 0.12); f.box(L.stone, min(b, b - g * 0.16), max(b, b - g * 0.16), 154.92, 156.75, 0, 0.12); f.box(L.stone, min(b, k), max(b, k), 156.6, 156.75, 0, 0.12); }
    if (i !== 1) ledge(P, f, L.stone, -0.06, long + 0.06, 148.15, 0.14, { high: 0.14 }); ledge(P, f, L.stone, -0.06, long + 0.06, TOP + 0.02, 0.16, { high: 0.02, face: 0.16 });
    if (i !== 1) foot(P, f, i === 3 ? 0.95 : 0, i === 3 ? c - 1.6 : long, i === 3 ? 0 : 138.3); if (i === 3) foot(P, f, c + 1.6, long - 0.95, 0);
  });
  const [W, N, So] = [P.wall(S, ring[3], ring[0]), P.wall(S, ring[2], ring[3]), P.wall(S, ring[0], ring[1])], stages = [{ z: 142.6, d: 1.15 }, { z: 146.4, d: 0.75 }];
  pier(P, W, 0, 0.9, stages); pier(P, W, long - 0.9, long, stages); pier(P, N, long - 0.9, long, stages); pier(P, So, 0, 0.9, stages);
  lancet(P, W, LANCET, high, { lights: 2, deep: 0.35 });

  // The portal: a stone frame with a saint over the green doors.
  if (P.light) W.pane(L.copper, c - 0.8, c + 0.8, GROUND, GROUND + 2.75, 0.03);
  else {
    mold(P, W, L.stone, gate, [[-0.32, -0.6], [-0.32, -0.5], [-0.2, -0.4], [-0.16, -0.24], [-0.06, -0.2], [-0.02, -0.06], [0, 0.03], [0.06, 0.05], [0.34, 0.05], [0.42, 0.1], [0.46, 0.02], [0.46, -0.01]], { n: P.phone ? 5 : 10 });
    const door = GROUND + 2.72; W.sheet(L.cream, gate.ring(-0.32, 8, door + 0.2), -0.52); W.box(L.stone, c - 0.8, c + 0.8, door, door + 0.26, -0.58, -0.42, { skip: "lr" });
    for (const g of [-1, 1]) W.solid(L.stone, [[c + g * 0.8, door - 0.22], [c + g * 0.8, door], [c + g * 0.58, door]], -0.6, -0.48);
    W.pane(L.copper, c - 0.8, c + 0.8, GROUND, door, -0.58);
    if (!P.phone) { for (let j = 1; j < 7; j++) W.box(L.patina, c - 0.8, c + 0.8, GROUND + j * 0.39 - 0.012, GROUND + j * 0.39 + 0.012, -0.58, -0.565, { skip: "lr" }); for (const u of [-0.27, 0, 0.27]) W.box(L.patina, c + u - 0.012, c + u + 0.012, GROUND, door, -0.58, u ? -0.568 : -0.55, { skip: "tb" }); }
    W.box(L.stone, c - 0.16, c + 0.16, door + 0.34, door + 0.44, -0.52, -0.2); W.box(L.stone, c - 0.1, c + 0.1, door + 0.2, door + 0.34, -0.52, -0.3); saint(P, W, L.statue, [-0.34, c, door + 0.44], 1.05);
    W.box(L.base, c - 1.61, c + 1.61, LOW, GROUND + 0.04, -0.6, 0.2);
  }
  // The round stairs on the south side.
  const at = [-12.1, -0.55], r = 1.25, oct = (q, z) => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * 2 * PI; return [at[0] + q * cos(a), at[1] + q * sin(a), ...(z === undefined ? [] : [z])]; });
  P.prism(S, L.brick, oct(r), LOW, 149.3, { cap: null });
  if (!P.light) { for (const [z, o] of [[148.05, 0.1], [149.2, 0.14]]) P.prism(S, L.stone, oct(r + o), z, z + 0.13, { under: L.stone }); [0, 5, 6, 7].forEach((k) => { const o = oct(r), f = P.wall(S, o[k], o[(k + 1) % 8]); if (k === 6 || k === 5) { const a = pointed(f.long / 2, 0.16, 148.35, 148.7, 148.92); f.sheet(L.black, a.ring(0, 4), 0.02); f.solid(L.stone, a.ring(0.09, 4), 0, 0.03, { holes: [a.ring(0, 4)] }); } }); }
  oct(r + 0.2, 149.33).forEach((p, i, l) => facet(P, S, L.slate, [p, l[(i + 1) % 8], [at[0], at[1] + 0.3, 151.1]], { step: 9 }));

  const [x, y] = [(w + e) / 2, (s + n) / 2], half = long / 2 + 0.38;
  helm(P, S, L.slate, [x, y], { half, z0: 162.25, z1: 164.8, z2: 177, r: 2.12, cap: L.cap });
  for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) eave(P, S, L, [x + a[0] * half, y + a[1] * half], [x + b[0] * half, y + b[1] * half], 162.27, 0.38, { high: 0.1, gutter: false });
  P.turned(S, L.patina, [x, y], [[0.16, 176.5], [0.11, 176.95], [0.09, 177.2]], { sides: 8 }); ironCross(P, S, { iron: L.iron, ball: L.patina }, [x, y], 177.45, 2.1, { r: 0.33 });
  cock(P, S, L.gold, [x, y], 179.55, { turn: 20 });
}

/** The nave with five windows on each side between buttresses, and a stone gable at both ends. */
function nave(P) {
  const [w, e, s, n] = [-10.85, 9.7, -2.95, 8.85], EAVE = 148.1, RIDGE = 154.1, bay = (e - w) / 5, over = 0.32, long = e - w;
  const side = (a, b, north) => {
    const f = P.wall(S, a, b), door = north ? 4.5 : -1, arches = Array.from({ length: 5 }, (_, i) => pointed((i + 0.5) * bay, 0.76, i + 0.5 === door ? 141.05 : 140.75, 145.25, 146.7)), hole = north ? [[door * bay - 0.56, door * bay + 0.56, GROUND, GROUND + 2.5]] : [];
    pierced(P, { ...f, field: (l, u0, u1, z0, z1, o) => f.field(l, u0, u1, z0, z1, { ...o, holes: [...(o.holes ?? []), ...(P.light ? [] : hole)] }) }, L.brick, 0, long, LOW, EAVE, P.light ? [] : arches);
    for (const a of arches) lancet(P, f, LANCET, a, { lights: 3, foils: 6, deep: 0.32 });
    for (let i = 0; i <= 5; i++) { const u = min(max(i * bay, 0.4), long - 0.4); pier(P, f, u - 0.4, u + 0.4, [{ z: 139.95, d: 1.15 }, { z: 143.8, d: 0.9 }, { z: 146.6, d: 0.6 }]); }
    for (let i = 0; i < 5; i++) { const [u0, u1] = [i * bay + 0.4, (i + 1) * bay - 0.4]; if (i + 0.5 === door) { foot(P, f, u0, door * bay - 0.85, 139.95); foot(P, f, door * bay + 0.85, u1, 139.95); } else foot(P, f, u0, u1, 139.95); }
    if (!P.light) f.box(L.stone, 0, long, EAVE - 0.42, EAVE - 0.24, 0, 0.1, { skip: "lr" });
    for (const [u0, u1, z0, z1] of hole) {
      if (P.light) { f.pane(L.copper, u0, u1, z0, z1, 0.02); continue; }
      f.reveal(L.stone, u0, u1, z0, z1, 0, 0.35); f.pane(L.copper, u0, u1, z0, z1, -0.34); f.ring(L.stone, u0 - 0.24, u1 + 0.24, LOW, z1 + 0.32, 0.24, -0.02, 0.07, { skip: "" }); f.box(L.moss, u0 - 0.38, u1 + 0.38, z1 + 0.3, z1 + 0.44, 0, 0.16);
      if (!P.phone) for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) f.boss(L.patina, [u0 + 0.16 + i * 0.267, z0 + 0.2 + j * 0.3], [[0.03, -0.34], [0.02, -0.315], [0, -0.31]], { sides: 6 });
    }
    return f;
  };
  side([w, s], [e, s], false); side([e, n], [w, n], true);
  // The end walls beside the tower and beside the choir.
  for (const [a, b] of [[[w, n], [w, 5.9]], [[w, -0.3], [w, s]], [[e + 0.15, s], [e + 0.15, -1.1]], [[e + 0.15, 7], [e + 0.15, n]]]) { const f = P.wall(S, a, b); f.field(L.brick, 0, f.long, LOW, EAVE); foot(P, f, 0, f.long, 139.95); }
  const slope = (RIDGE - EAVE) / (MID - s + over), o = 0.02; // Up along the roof for each meter across.
  facet(P, S, L.slate, [[w, s - over, EAVE], [e, s - over, EAVE], [e, MID, RIDGE], [w, MID, RIDGE]]); facet(P, S, L.slate, [[e, n + over, EAVE], [w, n + over, EAVE], [w, MID, RIDGE], [e, MID, RIDGE]]);
  if (!P.light) P.rod(S, L.cap, [[w, MID, RIDGE + o], [e, MID, RIDGE + o]], 0.09, { sides: 6 });
  eave(P, S, L, [w, s - over], [e, s - over], EAVE, over, { pipes: [0.215, 0.61], low: GROUND }); eave(P, S, L, [e, n + over], [w, n + over], EAVE, over, { pipes: [0.39, 0.785], low: GROUND });
  // The gables: brick up to the coping, 0.5 m over the roof.
  const gable = (x0, x1, up) => {
    const top = (y) => RIDGE + up - abs(y - MID) * slope, ys = [s - 0.35, n + 0.35], f = P.wall(S, [x1, ys[0]], [x1, ys[1]]), g = P.wall(S, [x0, ys[1]], [x0, ys[0]]), l = f.long, c = MID - ys[0], path = [[0, top(ys[0])], [c, top(MID)], [l, top(ys[1])]];
    for (const q of [f, g]) { q.sheet(L.brick, [[0, EAVE - 0.8], [l, EAVE - 0.8], ...(q === f ? [...path].reverse() : path.map(([u, z]) => [l - u, z]))], 0); }
    P.quad(L.brick, [S([x0, ys[0], EAVE - 0.8]), S([x1, ys[0], EAVE - 0.8]), S([x1, ys[0], path[0][1]]), S([x0, ys[0], path[0][1]])], { uv: [[0, 0], [0.13, 0], [0.13, 0.4], [0, 0.4]] }); P.quad(L.brick, [S([x1, ys[1], EAVE - 0.8]), S([x0, ys[1], EAVE - 0.8]), S([x0, ys[1], path[0][1]]), S([x1, ys[1], path[0][1]])], { uv: [[0, 0], [0.13, 0], [0.13, 0.4], [0, 0.4]] });
    coping(P, f, L.stone, [...path].reverse(), x1 - x0); if (!P.light) for (const u of [0, l]) f.box(L.stone, u ? l - 0.45 : -0.06, u ? l + 0.06 : 0.45, EAVE - 0.95, EAVE - 0.7, x0 - x1 - 0.05, 0.08, { skip: "" });
    return top(MID);
  };
  gable(w - 0.02, w + 0.3, 0.35); const z = gable(e - 0.25, e + 0.15, 0.75), X = e - 0.05;
  if (!P.light) { P.block(S, L.stone, X - 0.16, X + 0.16, MID - 0.16, MID + 0.16, z, z + 0.35); for (const [a, b, c, d] of [[-0.09, 0.09, 0.3, 1.45], [-0.42, 0.42, 0.85, 1.03]]) P.block(S, L.stone, X - 0.08, X + 0.08, MID + a, MID + b, z + c, z + d, { under: L.stone }); for (const [y, h] of [[-0.42, 0.94], [0.42, 0.94], [0, 1.45]]) P.turned(S, L.stone, [X, MID + y], [[0, z + h - 0.15], [0.14, z + h - 0.05], [0.14, z + h + 0.05], [0, z + h + 0.15]], { sides: 6 }); }
}

/** The choir with its five sides under a tent of slate, and the low sacristy on the south. */
function choir(P) {
  const plan = [[9.8, -1.1], [15.7, -1.1], [17.85, 1.05], [17.85, 4.85], [15.7, 7], [9.8, 7]], EAVE = 148.1;
  plan.slice(1).forEach((b, i) => {
    const f = P.wall(S, plan[i], b), long = f.long, side = i === 0 || i === 4, spots = side ? [i ? 3.9 : 2] : [long / 2], arches = spots.map((u) => pointed(u + (i === 0 ? 2 : 0), i === 2 ? 0.62 : 0.55, 141.9, 145.1, 146.3));
    pierced(P, f, L.brick, 0, long, LOW, EAVE, P.light ? [] : arches); for (const a of arches) lancet(P, f, LANCET, a, { deep: 0.3 });
    if (!P.light) { ledge(P, f, L.moss, 0, long, 141.3, 0.12, { high: 0.12 }); f.box(L.stone, 0, long, EAVE - 0.42, EAVE - 0.2, 0, 0.12, { skip: "lr" }); foot(P, f, 0, long, 0); }
  });
  // Buttresses stand on the corners and point outward.
  for (const [i, deg] of [[1, -67.5], [2, -22.5], [3, 22.5], [4, 67.5]]) { const a = (deg * PI) / 180, [x, y] = plan[i], t = [-sin(a), cos(a)], back = 0.25, p = [x - cos(a) * back, y - sin(a) * back], f = P.wall(S, [p[0] - t[0] * 0.4, p[1] - t[1] * 0.4], [p[0] + t[0] * 0.4, p[1] + t[1] * 0.4]); pier(P, f, 0, 0.8, [{ z: 141.2, d: 1.35 }, { z: 146.4, d: 0.95 }]); }
  const o = 0.36, k = 0.15, eaves = [[9.8, -1.1 - o], [15.7 + k, -1.1 - o], [17.85 + o, 1.05 - k], [17.85 + o, 4.85 + k], [15.7 + k, 7 + o], [9.8, 7 + o]].map((p) => [...p, EAVE]), tip = [13.8, MID, 152.75], inner = [9.8, MID, 152.75];
  facet(P, S, L.slate, [eaves[0], eaves[1], tip, inner]); for (const i of [1, 2, 3]) facet(P, S, L.slate, [eaves[i], eaves[i + 1], tip]); facet(P, S, L.slate, [eaves[4], eaves[5], inner, tip]);
  for (let i = 0; i < 5; i++) { eave(P, S, L, eaves[i], eaves[i + 1], EAVE, o, { pipes: i === 0 ? [0.04] : i === 4 ? [0.96] : [], low: GROUND }); if (!P.light && i) P.rod(S, L.cap, [eaves[i], tip], 0.07, { sides: 5, ends: false }); }
  if (!P.light) P.rod(S, L.cap, [inner, tip], 0.08, { sides: 6 });
  const [x0, x1, y0, y1] = [10, 14.5, -5, -1.1], top = 141; P.block(S, L.brick, x0, x1, y0, y1, LOW, top, { cap: null }); P.plate(S, L.flat, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], top - 0.12);
  if (!P.light) for (const [a, b] of [[[x0, y1], [x0, y0]], [[x0, y0], [x1, y0]], [[x1, y0], [x1, y1]]]) { const f = P.wall(S, a, b), c = f.long / 2; f.box(L.moss, -0.05, f.long + 0.05, top - 0.02, top + 0.12, -0.35, 0.08, { skip: "" }); foot(P, f, 0, f.long, 0); const w = pointed(c, 0.35, 138.7, 139.6, 140.1); lancet(P, f, LANCET, w, { lights: 1, foils: 0, deep: 0.02, d: 0.06, sill: 0.15 }); }
}
await putOnMap("st-vitus-suenninghausen", {
  name: "St. Vitus", building: "w360022642", source: "https://commons.wikimedia.org/wiki/Category:St._Vitus_(Sünninghausen)", spot: S.park([0, 2]), phone: true, open: false,
  draw: (m, light, phone) => { const P = pen(m, { light, phone }); tower(P); nave(P); choir(P); },
  notes: "Drawn by code after photos on Wikimedia Commons by smial (Free Art License 1.3) and Kateer (CC BY-SA 3.0) and a public 3D mesh of 2019 that were only looked at and measured. No picture of a real wall is used. Estimated: the cross on the spire, the tracery, the windows of the choir and the walls of the sacristy, which trees hide, and the single bricks.",
}, PICTURES);
