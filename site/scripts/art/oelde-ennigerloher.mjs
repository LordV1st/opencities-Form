// Houses along Ennigerloher Straße and Wallstraße: the old rectory, a brick villa, two villas in white stucco, and three corner houses.
import { HEIGHTS, house, PANE, SASH, shade, sources } from "./oelde-strassen.mjs";

const DARKZINC = "#565a5c";
/** A hip roof that gets flatter near its foot, over the walls x0 to x1 and y0 to y1. `out` is how far it reaches over them at the height `eaves`. The bend lies `inn` inside the walls at the height `kink`. `ridge` has the two ends of the ridge, along x or along y. */
const hip = (b, { x0, x1, y0, y1, out = 0.4, eaves, inn = 0.15, kink, ridge: [p, q], top, wall, tile, edge = DARKZINC }) => {
  const box = (o, z) => [[x0 - o, y0 - o, z], [x1 + o, y0 - o, z], [x1 + o, y1 + o, z], [x0 - o, y1 + o, z]], foot = box(out, eaves), mid = box(-inn, kink), P = [...p, top], Q = [...q, top], along = p[1] === q[1];
  for (let k = 0; k < 4; k++) b.facet([foot[k], foot[(k + 1) % 4], mid[(k + 1) % 4], mid[k]], eaves - 0.1, edge, tile);
  for (const [k, ...r] of along ? [[0, Q, P], [1, Q], [2, P, Q], [3, P]] : [[0, P], [1, Q, P], [2, Q], [3, P, Q]]) b.facet([mid[k], mid[(k + 1) % 4], ...r], kink - 0.25, wall, tile);
};
/** The thin point with a ball on the end of a ridge. */
const finial = ({ add, ring }, x, y, z, high = 1.1, color = "#8b9396") => { add(ring(x, y, 0.09, 6), z - 0.1, z + high * 0.6, color); add(ring(x, y, 0.15, 8), z + high * 0.55, z + high * 0.72, color); add(ring(x, y, 0.09, 6), z + high * 0.7, z + high, color, { roof: "pointed", rise: high * 0.28 }); };

/** Ennigerloher Straße 1: the old rectory of dark red brick, with pointed windows, steep slate hips and a pointed arch over its steps. */
export function ennigerloher_strasse_1() {
  const b = house(440823.224, 5741980.08, -171.11), { add, block, facet, ring, plane, wall } = b;
  const BRICK = "#a25343", DARK = "#7f4034", LIGHT = "#b0624f", STONE = "#947263", BAND = "#857867", SLATE = "#5d6268", WHITE = "#efede6", LEAD = "#5b6668", EAVES = 9.62;
  const N = 5, S = 11.97, L = 0.6, R = 12.45;
  const body = (notch) => [[0, 0], [5.1, 0], [5.1, -1.2], [8.69, -1.2], [8.69, -0.08], [13.47, -0.08], [13.45, 4.95], [R, 4.95], [R, S], [13.27, S], [13.2, 16.95], [-0.15, 17], [-0.12, S], [L, S], ...notch, [L, N], [0, N]];
  add(body([[L, 9.09], [2.1, 9.09], [2.1, 7.13], [L, 7.13]]), 0, 5.15, BRICK); add(body([]), 5.15, 9.5, BRICK);
  // The roofs: two wings with a lower part between them, and the stair tower in the north
  hip(b, { x0: 0, x1: 13.47, y0: 0, y1: 5.0, eaves: EAVES, kink: 10.4, ridge: [[2.4, 2.6], [10.95, 2.6]], top: 14.62, wall: "#474c51", tile: SLATE });
  hip(b, { x0: -0.12, x1: 13.25, y0: S, y1: 17, eaves: EAVES, kink: 10.4, ridge: [[2.0, 14.6], [10.75, 14.6]], top: 14.56, wall: "#474c51", tile: SLATE });
  hip(b, { x0: L, x1: R, y0: 2.8, y1: 14.4, eaves: EAVES, kink: 10.05, inn: 0.1, ridge: [[6.5, 2.7], [6.5, 14.5]], top: 14.5, wall: "#474c51", tile: shade(SLATE, 6) });
  hip(b, { x0: 5.1, x1: 8.69, y0: -1.2, y1: 2.0, eaves: EAVES, kink: 10.3, ridge: [[6.9, 0.2], [6.9, 2.1]], top: 13.1, wall: "#474c51", tile: SLATE });
  for (const [x, y, z] of [[2.4, 2.6, 14.62], [10.95, 2.6, 14.62], [2.0, 14.6, 14.56], [10.75, 14.6, 14.56], [6.9, 0.2, 13.1]]) finial(b, x, y, z);
  block(9.0, 10.3, 13.95, 14.85, 13.2, 15.25, "#5c6166"); block(8.9, 10.4, 13.85, 14.95, 15.2, 15.42, "#74797c");
  plane([[6.0, -0.86], [6.45, -0.86], [6.45, -0.58], [6.0, -0.58]], null, ([, y]) => 10.8 + (y + 0.86) * 2.24, "#8b9396", "#b9c4c8");
  // Two small slate dormers with spires, on the east ends of both wings
  for (const y of [2.72, 15.65]) {
    block(0.36, 1.2, y - 0.3, y + 0.3, 10.7, 11.75, "#4b5055"); facet([[0.3, y - 0.46, 11.55], [1.3, y - 0.46, 11.55], [1.3, y, 12.05], [0.3, y, 12.05]], 11.45, "#4b5055", SLATE); facet([[0.3, y + 0.46, 11.55], [1.3, y + 0.46, 11.55], [1.3, y, 12.05], [0.3, y, 12.05]], 11.45, "#4b5055", SLATE);
    add([[0.12, y - 0.47], [0.98, y - 0.47], [0.98, y + 0.47], [0.12, y + 0.47]], 11.58, 12.3, "#4b5055", { roof: "pointed", rise: 0.66, roofColor: "#5d6267" }); add([[0.27, y - 0.28], [0.83, y - 0.28], [0.83, y + 0.28], [0.27, y + 0.28]], 11.8, 13.1, "#5d6267", { roof: "pointed", rise: 1.2 }); add(ring(0.55, y, 0.09, 6), 12.75, 13.35, "#aab1b4", { roof: "pointed", rise: 0.4 });
    const d = wall([0.36, y + 0.3], [0.36, y - 0.3]); d.box(0, 0.6, 10.72, 11.6, 0.03, "#8a6250"); d.box(0.09, 0.51, 10.78, 11.5, 0.05, "#4d3431"); d.box(-0.12, 0.72, 11.48, 11.62, 0.12, "#3f3a3a");
  }

  /** What runs around the whole house: sandstone at the foot, ledges, a row of teeth and a cornice of brick under the gutter. `a` and `c` say if the wall ends at an outer corner. */
  const around = (f, a, c, { sill = true, foot = true, gray } = {}) => {
    const Z = f.long, run = (z0, z1, d, color, back) => f.box(a ? -d : 0, c ? Z + d : Z, z0, z1, d, color, back === undefined ? {} : { back });
    if (foot) { run(0, 1.4, 0.06, STONE); run(1.38, 1.47, 0.11, shade(STONE, 12)); if (Z > 2) f.box(0, Z, 0.7, 0.73, 0.074, shade(STONE, -22)); run(2.08, 2.21, 0.11, BAND); }
    if (sill) { run(6.24, 6.37, 0.11, BAND); if (Z > 2) f.box(0.25, Z - 0.25, 5.5, 5.64, 0.014, DARK); }
    run(9.08, 9.17, gray ? 0.12 : 0.07, gray ?? DARK); if (Z > 0.8) f.dentils(0, Z, 9.2, 9.42, BRICK, { step: 0.5, w: 0.25, d: 0.1 }); run(9.4, 9.56, 0.16, DARK); f.box(a ? -0.4 : 0.3, c ? Z + 0.4 : Z - 0.3, 9.5, 9.67, 0.47, DARKZINC, { back: 0.36 });
  };
  /** A pointed double light in white stone over a ledge, and a plain window under it, in a deep opening with a flat arch of brick. */
  const gothic = (f, u, z0, z1, { w = 1.1, blind, plain } = {}) => {
    const l = z1 - 1.0; f.hood(u, w + 0.24, z1 - 0.13, 0.15, LIGHT, { thick: 0.27, d: 0.03, n: 3 });
    if (blind) { f.arch(u, w, z0, z1 - 0.14, z1, 0.012, DARK, { n: 4 }); f.box(u - w / 2, u + w / 2 - 0.16, z0 + 0.03, z1 - 0.18, 0.026, shade(BRICK, -10)); return; }
    if (plain) { f.box(u - w / 2, u + w / 2, z0, z1 - 0.06, 0.02, "#6d352c"); f.win(u, w - 0.1, z0 + 0.03, z1 - 0.1, { bar: 0.4, d: 0.036, t: 0.07 }); return; }
    f.box(u - w / 2, u + w / 2, z0, z1 - 0.12, 0.02, "#6d352c"); f.arch(u, w - 0.06, l + 0.1, z1 - 0.16, z1 - 0.02, 0.036, WHITE, { n: 4 });
    for (const s of [-1, 1]) f.arch(u + s * 0.25, 0.37, l + 0.2, l + 0.5, l + 0.84, 0.058, LEAD, { n: 2 });
    f.box(u - w / 2 - 0.04, u + w / 2 + 0.04, l - 0.06, l + 0.12, 0.12, WHITE); f.win(u, w - 0.12, z0 + 0.03, l - 0.06, { d: 0.036, t: 0.07 });
  };
  /** An arched cellar window in the sandstone. */
  const cellar = (f, u, w, z0, z1) => { f.arch(u, w, z0, z1 - 0.12, z1, 0.08, "#6b4a40", { n: 6 }); f.arch(u, w - 0.12, z0 + 0.04, z1 - 0.18, z1 - 0.06, 0.1, "#3c4142", { n: 6 }); };

  const e1 = wall([0, N], [0, 0]), e2 = wall([L, S], [L, N]), e3 = wall([-0.15, 17], [-0.12, S]), n1 = wall([0, 0], [5.1, 0]), nb = wall([5.1, -1.2], [8.69, -1.2]), n2 = wall([8.69, -0.08], [13.47, -0.08]), w1 = wall([13.47, -0.08], [13.45, 4.95]), w2 = wall([R, 4.95], [R, S]), w3 = wall([13.27, S], [13.2, 16.95]), s1 = wall([13.2, 16.95], [-0.15, 17]);
  around(e1, 1, 1); around(e3, 1, 1); around(n1, 1, 0); around(n2, 0, 1, { sill: false, gray: "#c5c3bb" }); around(w1, 1, 1); around(w2, 0, 0); around(w3, 1, 1); around(s1, 1, 1);
  around(nb, 1, 1, { sill: false }); for (const f of [wall([5.1, 0], [5.1, -1.2]), wall([8.69, -1.2], [8.69, -0.08])]) around(f, 0, 0, { sill: false });
  for (const f of [wall([0.6, N], [0, N]), wall([-0.12, S], [0.6, S]), wall([13.45, 4.95], [R, 4.95]), wall([R, S], [13.27, S])]) around(f, 0, 0);
  // The recessed middle in the east stands between the wings, with the arch of the entrance cut out of its foot
  { const Z = e2.long; for (const [u0, u1] of [[0, 2.86], [4.84, Z]]) { e2.box(u0, u1, 0, 1.4, 0.06, STONE); e2.box(u0, u1, 1.38, 1.47, 0.11, shade(STONE, 12)); e2.box(u0, u1, 2.08, 2.21, 0.11, BAND); } around(e2, 0, 0, { foot: false }); }
  for (const u of [1.72, 3.45]) { gothic(e1, u, 6.38, 8.75); gothic(e1, u, 2.22, 4.42); }
  for (const u of [1.2, 3.85, 6.35]) gothic(e2, u, 6.38, 8.72); for (const u of [1.2, 6.35]) gothic(e2, u, 2.22, 4.4); for (const u of [1.5, 3.2]) { gothic(e3, u, 6.38, 8.72); gothic(e3, u, 2.22, 4.4); }
  cellar(e1, 2.6, 1.0, 0.05, 0.85); cellar(e3, 2.45, 0.95, 0.05, 0.85); cellar(n1, 4.1, 1.0, 0.02, 0.86); e1.box(3.55, 4.85, 1.58, 2.02, 0.05, "#4d5c55");
  // The pointed arch: steps of the wall behind a smooth ring of bricks
  { const u = 3.86, half = 0.98, rise = 1.75, from = 3.3, r = (half * half + rise * rise) / (2 * half), up = (x) => from + Math.sqrt(Math.max(0, r * r - (Math.abs(x) + r - half) ** 2)), n = 12;
    for (let i = 0; i < n; i++) { const [p, q] = [i, i + 1].map((k) => -half + (k * 2 * half) / n); e2.box(u + p, u + q, Math.min(up(p), up(q)) + 0.02, 5.2, 0, BRICK, { back: -0.35 }); }
    for (const s of [-1, 1]) { e2.box(u + s * (half + 0.1) - 0.1, u + s * (half + 0.1) + 0.1, 2.22, from, 0.03, LIGHT); let [x, z] = [half, from]; for (let k = 1; k <= 8; k++) { const nx = half * (1 - k / 8) ** 1.25, nz = up(nx); e2.bar(u + s * (x + 0.07), z + 0.05, u + s * (nx + (k < 8 ? 0.07 : 0)), nz + 0.05, 0.24, 0.03, LIGHT, { step: 0.2 }); [x, z] = [nx, nz]; } }
    for (const [q, v] of [[[L + 0.1, 9.09], [2.1, 9.09]], [[2.1, 7.13], [L + 0.1, 7.13]], [[2.1, 9.09], [2.1, 7.13]]]) { const g = wall(q, v); g.box(0, g.long, 1.42, 5.14, 0.012, "#7a3f34"); } const door = wall([2.1, 9.09], [2.1, 7.13]); door.door(0.98, 1.3, 1.42, 4.1, "#5c4034", { leaves: 2, over: 0.7, pane: PANE }); block(L - 0.05, 2.15, 7.13, 9.09, 0, 1.42, STONE); e2.box(4.56, 4.7, 3.6, 3.95, -0.1, "#3f4547", { back: -0.25 }); }
  // Steps up to it, and a landing with an iron rail beside them
  for (let i = 0; i < 7; i++) block(-1.35 + i * 0.29, L, 7.05, 8.75, i * 0.2, (i + 1) * 0.2, i % 2 ? "#8b6f64" : "#94776b"); block(-0.95, L, 6.8, 7.08, 0, 0.75, STONE); plane([[-0.95, 6.78], [L, 6.78], [L, 7.1], [-0.95, 7.1]], 0.7, ([x]) => 0.8 + (x + 0.95) * 0.42, STONE, shade(STONE, 10)); block(-1.15, -0.85, 6.72, 7.14, 0, 0.92, shade(STONE, 8));
  block(-0.85, L, 8.75, 10.5, 0, 0.56, "#84675b"); block(-0.95, L, 8.7, 10.55, 0.52, 0.62, shade(STONE, 4)); for (let i = 0; i < 3; i++) block(-0.85, L, 10.5, 10.5 + (3 - i) * 0.32, i * 0.2, (i + 1) * 0.2, "#8b6f64"); block(-0.95, L, 11.5, 11.85, 0, 1.0, STONE); block(-1.0, L, 11.45, 11.9, 0.98, 1.08, shade(STONE, 10));
  { const r = wall([-0.88, 11.5], [-0.88, 8.7]), IRON = "#5c6467", o = { back: 0 }; r.bar(0.0, 1.05, 1.0, 1.55, 0.06, 0.05, "#4b3e3a", o); r.box(1.0, 2.75, 1.5, 1.57, 0.06, "#4b3e3a", { back: -0.02 }); for (let i = 0; i <= 9; i++) { const u = i * 0.3 + 0.03; r.box(u, u + 0.03, u < 1 ? 0.18 + u * 0.42 : 0.62, u < 1 ? 1.03 + u * 0.5 : 1.52, 0.04, IRON, o); } r.box(1.0, 2.75, 1.34, 1.38, 0.05, IRON, o); }

  // The north side with the stair tower: the lower ledge ends at its corner
  gothic(nb, 1.8, 5.1, 7.8, { w: 1.08 }); nb.box(1.05, 2.6, 4.96, 5.08, 0.1, "#4f4a47"); n1.box(4.1, 4.66, 6.74, 8.12, 0.012, "#6d352c"); n1.win(4.38, 0.46, 6.8, 8.08, { cols: 1, d: 0.03 }); n1.box(4.02, 4.74, 8.14, 8.4, 0.02, LIGHT); n1.box(4.05, 4.72, 6.64, 6.74, 0.08, "#4f4a47"); gothic(n1, 4.12, 2.22, 4.42);
  n1.pipe(0.75, 0, 9.55, "#7b8285"); nb.cap(1.0, 2.5, 3.95, 4.25, 0.95, "#7d4a3c"); nb.door(1.75, 1.05, 1.5, 3.42, "#dddcd6", { pane: PANE }); nb.box(1.0, 2.5, 0, 1.5, 0.95, STONE); for (let i = 0; i < 6; i++) nb.box(2.5 + i * 0.27, 2.77 + i * 0.27, 0, 1.26 - i * 0.24, 0.95, "#8b6f64"); nb.box(1.05, 2.45, 0.45, 1.0, 0.97, "#3c4142");
  // The west side
  for (const u of [1.6, 3.2]) { gothic(w1, u, 6.38, 8.74); gothic(w1, u, 2.22, 4.42); } for (const u of [3.35, 5.75]) gothic(w2, u, 6.38, 8.72); for (const u of [1.6, 3.35, 5.75]) gothic(w2, u, 2.22, 4.4, { plain: true }); for (const u of [1.55, 3.2]) { gothic(w3, u, 6.38, 8.7, { blind: true }); gothic(w3, u, 2.22, 4.4, { plain: true }); } w1.pipe(0.72, 0, 9.55, "#7b8285");
  // The south side with its flat annex is on no photo
  block(3.3, 9.6, 16.9, 19.63, 0, 5.2, BRICK); block(3.2, 9.7, 16.9, 19.73, 5.15, 5.3, BAND); for (const [p, q] of [[[9.6, 19.63], [3.3, 19.63]], [[9.6, 16.95], [9.6, 19.63]], [[3.3, 19.63], [3.3, 16.95]]]) { const f = wall(p, q); f.box(0, f.long, 0, 1.4, 0.05, STONE); f.box(0, f.long, 5.8, 5.87, 0.02, "#5c6467"); for (let u = 0.1; u < f.long; u += 0.45) f.box(u, u + 0.04, 5.3, 5.82, 0.0, "#5c6467", { back: -0.05 }); for (let u = 1.35; u < f.long - 0.6; u += 1.8) f.win(u, 1.1, 2.2, 4.4, { bar: 0.34 }); }
  for (const u of [1.8, 5.2, 8.2, 11.5]) gothic(s1, u, 6.38, 8.7, { plain: true }); for (const u of [1.8, 11.5]) gothic(s1, u, 2.22, 4.4, { plain: true });
  return {
    id: "w346629291", zero: 89.44, name: "Altes Pastorat", shapeSources: sources(346629291, "Ennigerloher Straße 1, 2, Oelde, Landkreis Warendorf.jpg", "Ennigerloher Straße 1, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The east side with the entrance, the north side and the upper floor in the west follow two photos. The door inside the arch, the small door under the stair tower, the ground floor in the west and the whole south side are estimated.`, sections: b.out,
  };
}

/** Ennigerloher Straße 7: a villa of violet-brown brick with white shutters, a columned doorway and a high slate roof with a long dormer. */
export function ennigerloher_strasse_7() {
  const b = house(440713.331, 5741965.592, -170), { add, block, ring, shed, wall } = b;
  const BRICK = "#856a63", SOLDIER = "#73564f", CREAM = "#dcd5c5", STONE = "#cbc4b4", LEAF = "#f1f0ec", SLATE = "#74797d", CLAD = "#5f656a", W = 18.05, D = 13.1, WEST = [W, D], EDGE = "#4a4e51";
  add([[0, 0], [W, 0], WEST, [0, D]], 0, 7.55, BRICK); add([[0, 0.45], [0, 13.15], [-3.12, 13.18], [-3.25, 0.45]], 0, 5.1, BRICK); add([[0, 0.45], [0, 8.1], [-3.2, 8.1], [-3.25, 0.45]], 5, 7.55, BRICK);
  const top = 15.25, kink = 8.4, up = (y) => kink + ((y - 0.8) * (top - kink)) / 5.75, at = (z) => 0.8 + ((z - kink) * 5.75) / (top - kink);
  hip(b, { x0: 0, x1: W, y0: 0, y1: D, out: 0.5, eaves: 7.62, inn: 0.8, kink, ridge: [[6.4, 6.55], [11.35, 6.55]], top, wall: EDGE, tile: SLATE });
  hip(b, { x0: -3.25, x1: 1.5, y0: 0.45, y1: 7.95, eaves: 7.6, inn: 0.35, kink: 8.45, ridge: [[-2.6, 4.2], [1.2, 4.2]], top: 11.6, wall: EDGE, tile: shade(SLATE, -6) });
  // A flat roof fills the corner behind the wing
  block(-2.95, -0.1, 7.9, 11.4, 5, 7.3, CLAD, { roofColor: "#9a9e9f" }); block(-3.2, 0, 8.05, 13.2, 5.1, 5.25, "#8f9495");
  for (const [x0, x1, y] of [[13.0, 14.3, 7.0], [3.5, 4.8, 7.1]]) { block(x0, x1, y - 0.45, y + 0.45, 10.5, 15.6, CLAD); block(x0 - 0.05, x1 + 0.05, y - 0.5, y + 0.5, 15.52, 15.66, "#7d8386"); }

  // The long dormer in the front, and the one the aerial photo shows in the back
  const three = (f, us) => { for (const u of us) { f.box(u - 0.63, u + 0.63, 8.98, 10.34, 0.03, LEAF); f.win(u, 1.08, 9.06, 10.27, { rows: 3, d: 0.05, t: 0.06 }); f.shutters(u, 1.2, 9.0, 10.32, 0.68, LEAF, { step: 0.33, d: 0.06 }); } };
  const f1 = shed({ at, x0: 4.4, x1: 13.5, y: 1.35, foot: 8.6, eaves: 10.66, top: 11.3, wall: CLAD, tile: "#7b8184", out: 0.16 }); f1.box(-0.1, f1.long + 0.1, 10.56, 10.68, 0.2, "#4a4e51", { back: 0 }); f1.rows(0, f1.long, 8.98, 10.5, 0.38, shade(CLAD, -12)); three(f1, [1.46, 4.62, 7.76]);
  const far = (y) => D - y; block(4.0, 14.0, far(3.2), far(1.35), 8.6, 10.66, CLAD); b.plane([[3.88, far(1.15)], [14.12, far(1.15)], [14.12, far(3.27)], [3.88, far(3.27)]], 10.5, ([, y]) => 10.66 + (far(1.15) - y) * 0.3, CLAD, "#7b8184"); { const f = wall([14.0, far(1.35)], [4.0, far(1.35)]); for (const u of [1.7, 5, 8.3]) f.win(u, 1.2, 9.06, 10.27, { rows: 3 }); }
  // An eyebrow window high on the roof
  { const e = wall([7.75, 4.0], [10.15, 4.0]), rise = (u) => 12.05 + 0.82 * Math.cos(((u - 1.2) / 1.2) * Math.PI / 2) ** 2; e.under(0, 2.4, 11.9, rise, 10, 0.12, "#83888c", { back: -0.75 }); e.under(0.62, 1.78, 12.2, (u) => 12.2 + 0.36 * (1 - ((u - 1.2) / 0.58) ** 2), 4, 0.14, "#383c3e"); e.box(0.82, 1.58, 12.24, 12.38, 0.16, "#e2e1dc"); }

  /** The cream frieze, the moulding and the gutter under the roof, and the band between the floors. */
  const around = (f, { a = 0, c = 0, band = true, ends = 0.5 } = {}) => { const Z = f.long; f.box(-a * 0.05, Z + c * 0.05, 7.16, 7.52, 0.05, CREAM); f.box(-a * 0.42, Z + c * 0.42, 7.48, 7.6, 0.42, shade(CREAM, 8)); f.box(-a * ends, Z + c * ends, 7.58, 7.7, 0.55, "#45494b", { back: 0.38 }); if (band) f.box(-a * 0.05, Z + c * 0.05, 4.98, 5.15, 0.05, CREAM); };
  const f = wall([0, 0], [W, 0]), w = wall([W, 0], WEST), g = wall(WEST, [0, D]), n = wall([-3.25, 0.45], [0, 0.45]), o = wall([-3.2, 8.1], [-3.25, 0.45]);
  around(f, { a: 1, c: 1 }); around(w, { a: 1, c: 1 }); around(g, { a: 1, c: 1 }); around(n, { a: 1 }); around(o, { c: 1 });
  /** A white window with a crossbar and shutters under a row of upright bricks. */
  const window = (f, u, z0, z1, { w = 1.16, leaf = 0.6, cols = 2, leaves = true } = {}) => { f.box(u - w / 2 - 0.12, u + w / 2 + 0.12, z1 + 0.02, z1 + 0.26, 0.014, SOLDIER); f.win(u, w, z0, z1, { cols, rows: 2, bar: 0.31, d: 0.02 }); f.box(u - w / 2 - 0.05, u + w / 2 + 0.05, z0 - 0.09, z0, 0.1, LEAF); if (leaves) f.shutters(u, w + 0.02, z0 - 0.04, z1 + 0.05, leaf, LEAF, { step: 0.3, d: 0.05 }); };
  /** A small window with leaded diamonds. */
  const lattice = (f, u, w, z0, z1) => { f.box(u - w / 2, u + w / 2, z0, z1, 0.02, LEAF); f.box(u - w / 2 + 0.06, u + w / 2 - 0.06, z0 + 0.06, z1 - 0.06, 0.036, PANE, { windows: "glass" }); const h = (z1 - z0 - 0.12) / 3, l = u - w / 2 + 0.07, r = u + w / 2 - 0.07; for (let i = 0; i < 3; i++) { const z = z0 + 0.06 + i * h; f.bar(l, z, r, z + h, 0.045, 0.05, LEAF, { step: 2 }); f.bar(l, z + h, r, z, 0.045, 0.056, LEAF, { step: 2 }); } };
  for (const u of [2.6, 5.95, 9, 11.98, 15.4]) window(f, u, 5.22, 6.86); for (const u of [2.6, 11.98, 15.4]) window(f, u, 1.55, 3.28); for (const u of [5.35, 6.6]) lattice(f, u, 0.68, 1.45, 2.75); f.box(4.9, 7.05, 2.78, 3.02, 0.014, SOLDIER);
  lattice(n, 0.35, 0.46, 5.4, 6.42); lattice(n, 1.92, 0.56, 5.2, 6.42); n.box(2.42, 3.2, 0, 7.16, 0.01, SOLDIER); for (const u of [0.9, 2.0]) lattice(n, u, 0.6, 1.5, 2.8);
  window(w, 5.05, 5.22, 6.86, { w: 0.86, leaf: 0.62 }); window(w, 5.05, 1.55, 3.28, { w: 0.86, leaf: 0.62 });
  // The doorway: a stone frame, two columns and a flat roof over a few steps
  for (let i = 0; i < 4; i++) block(6.75 + i * 0.12, 11.25 - i * 0.12, -2.3 + i * 0.3, 0, i * 0.18, (i + 1) * 0.18, i % 2 ? "#b3ada0" : "#beb8aa");
  f.box(7.4, 10.6, 0.72, 3.95, 0.12, STONE); f.box(8.08, 9.92, 0.72, 3.92, 0.17, shade(STONE, 10)); f.box(8.25, 9.75, 0.72, 3.75, 0.19, "#34383a"); f.door(9, 1.44, 0.72, 2.95, "#3d4244", { leaves: 2, panel: "#454b4e", d: 0.21 }); f.box(8.33, 9.67, 3.02, 3.68, 0.21, PANE, { windows: "glass" }); for (let i = 0; i < 4; i++) f.box(8.42 + i * 0.36, 8.47 + i * 0.36, 3.02, 3.68, 0.235, "#2f3335");
  for (const x of [7.68, 10.32]) { add(ring(x, -0.95, 0.24, 12), 0.85, 3.6, shade(STONE, 8)); add(ring(x, -0.95, 0.29, 12), 3.58, 3.72, STONE); block(x - 0.32, x + 0.32, -1.27, -0.63, 3.7, 3.9, shade(STONE, 12)); block(x - 0.31, x + 0.31, -1.26, -0.64, 0.7, 0.87, STONE); }
  block(7.25, 10.75, -1.3, 0, 3.88, 4.24, shade(STONE, 6)); block(7.0, 11.0, -1.52, 0, 4.22, 4.38, "#a7a193");
  w.pipe(0.3, 0, 7.5, "#5b6063", 0.14); w.pipe(12.85, 0, 7.5, "#5b6063", 0.14); f.pipe(0.1, 0, 7.5, "#5b6063", 0.14);
  // The garden side is estimated in the rhythm of the front
  for (const u of [2.65, 6.1, 9.05, 12.1, 15.45]) window(g, u, 5.22, 6.86, { leaves: false }); for (const u of [2.65, 15.45]) window(g, u, 1.55, 3.28, { leaves: false }); for (const u of [6.1, 9.05, 12.1]) { g.box(u - 0.95, u + 0.95, 3.27, 3.5, 0.014, SOLDIER); g.win(u, 1.7, 0.5, 3.25, { bar: 0.24, rows: 2 }); }
  for (const u of [2.2, 5.4]) { window(o, u, 5.22, 6.86, { w: 0.86, leaves: false }); window(o, u, 1.55, 3.28, { w: 0.86, leaves: false }); }
  return {
    id: "w346629375", zero: 91.15, name: "Ennigerloher Straße 7", shapeSources: sources(346629375, "Ennigerloher Straße 7, 2, Oelde, Landkreis Warendorf.jpg", "Ennigerloher Straße 7, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The front and the west side follow two photos, except the foot of the walls behind the hedge. The small wing in the east is only seen from the front. The garden side and the flat roof in the southeast are estimated, with their outline from an aerial photo of 2024.`, sections: b.out,
  };
}

/** Ennigerloher Straße 8: a villa of red brick covered in white stucco, with a bay under a tall gable, a glazed arcade in the east and black glazed tiles. */
export function ennigerloher_strasse_8() {
  const b = house(440766.807, 5742019.075, 3.15), { add, block, plane, roof, saddle, chimney, wall } = b;
  const BRICK = "#ab4d3c", WHITE = "#f0efea", SOFT = "#dddbd4", TILE = "#40434a", IRON = "#34383a", GLASS = "#434b50", W = 15, D = 12.55, B0 = 4.85, B1 = 10.1, Q = { long: 0.46, short: 0.3, high: 0.42, d: 0.06 };
  add([[0, 0], [W, 0], [W, D], [0, D]], 0, 6.95, BRICK); block(9.05, 14.98, D - 0.1, 15.08, 0, 4.1, BRICK); block(8.95, 15.08, D, 15.18, 4.05, 4.25, SOFT, { roofColor: "#8d9294" });
  const main = saddle({ x0: 0, x1: W, front: [-0.42, 6.76], back: [13.0, 7.48], top: [6.7, 12.99], wall: BRICK, tile: TILE });
  // Tall gables over the bay in the front and, as the aerial photo shows, in the back
  block(B0, B1, 0, 3.6, 6.8, 9.6, BRICK); const g = { left: [4.42, 9.52], right: [10.53, 9.52], top: [7.475, 12.86], wall: BRICK, tile: TILE }; roof({ ...g, y0: 0, y1: 6.7 }); block(4.1, 10.0, 9.8, D + 0.6, 0, 9.4, BRICK); roof({ y0: 6.7, y1: D + 0.6, left: [3.7, 9.25], right: [10.4, 9.25], top: [7.05, 12.86], wall: BRICK, tile: TILE });
  chimney(14.6, 6.7, 0.65, 0.6, 12.4, 13.8, "#93503f", "#7a4438"); chimney(6.5, 6.75, 0.7, 0.6, 12.4, 13.45, "#7d4a3e", "#3a3d40"); block(6.05, 6.95, 6.3, 7.2, 13.5, 13.66, "#3a3d40");
  for (const [x, w] of [[9.75, 2.2], [12.05, 2.2]]) b.pane(x, x + w, 5.0, 5.95, ([, y]) => main.F(y), { frame: "#aeb4b7", glass: "#39424d" });

  /** A gable of brick with white boards along the edge of its roof. */
  const boards = (f, spots, out = 0.5) => { f.verge(spots, out, WHITE, TILE, { step: out > 0.35 ? 0.16 : 0.32, thick: 0.24, lift: 0.05, under: SOFT }); };
  /** Pilasters with a capital and a pedestal at both sides of an opening. */
  const pilasters = (f, u, half, z0, z1, d = 0.13) => { for (const s of [-1, 1]) { const c = u + s * half; f.box(c - 0.13, c + 0.13, z0, z1, d, WHITE); f.box(c - 0.17, c + 0.17, z1 - 0.34, z1, d + 0.05, SOFT); f.box(c - 0.18, c + 0.18, z1 - 0.05, z1 + 0.03, d + 0.08, WHITE); f.box(c - 0.16, c + 0.16, z0, z0 + 0.72, d + 0.04, WHITE); } };
  /** The casing and the glass of a tall window, with a narrow light on top. */
  const light = (f, u, w, z0, z1) => { f.box(u - w / 2 - 0.2, u + w / 2 + 0.2, z0 - 0.02, z1 + 0.18, 0.05, WHITE); f.win(u, w, z0, z1, { cols: 1, bar: 0.3, d: 0.066, t: 0.075, pane: GLASS }); };
  /** What stands under a window: a ledge over a row of small balusters. */
  const apron = (f, u, half, z = 2.02) => { f.box(u - half, u + half, z - 0.14, z, 0.22, WHITE); f.box(u - half + 0.04, u + half - 0.04, z - 0.72, z - 0.14, 0.03, "#c9c6bd"); f.box(u - half, u + half, z - 0.8, z - 0.68, 0.18, WHITE); const n = Math.round(half * 3.2); for (let i = 0; i < n; i++) { const c = u - half + ((i + 0.5) * 2 * half) / n, k = i && i < n - 1 ? 0.06 : 0.14; f.box(c - k, c + k, z - 0.7, z - 0.13, 0.13, WHITE); } };
  /** A window with pilasters under a triangle of stucco. */
  const temple = (f, u, { w = 1.0, z0 = 2.17, z1 = 4.27, half = 0.78, high = 0.56, base = true } = {}) => {
    light(f, u, w, z0, z1); pilasters(f, u, half, z0 - 0.02, z1 + 0.12); f.box(u - half - 0.14, u + half + 0.14, z1 + 0.14, z1 + 0.62, 0.11, WHITE); f.box(u - 0.14, u + 0.14, z1 + 0.02, z1 + 0.6, 0.2, SOFT); f.box(u - half - 0.18, u + half + 0.18, z1 + 0.6, z1 + 0.72, 0.24, WHITE);
    f.triangle(u - half - 0.22, u + half + 0.22, z1 + 0.68, z1 + 0.74 + high, 0.2, WHITE); f.triangle(u - half + 0.16, u + half - 0.16, z1 + 0.74, z1 + 0.56 + high, 0.215, SOFT); if (base) apron(f, u, half + 0.18, z0 - 0.12);
  };
  /** A white ring around a small round window, with four keystones. */
  const eye = (f, u, z, r = 0.4) => { f.box(u - 0.09, u + 0.09, z - r - 0.08, z + r + 0.08, 0.1, WHITE); f.box(u - r - 0.08, u + r + 0.08, z - 0.09, z + 0.09, 0.1, WHITE); f.disc(u, z, r, 0.08, WHITE, 8); f.disc(u, z, r * 0.52, 0.115, "#5b6266", 6); };
  /** A rosette with a head in it, between two scrolls. */
  const rosette = (f, u, z) => { f.box(u - 0.55, u + 0.55, z - 0.1, z + 0.1, 0.05, WHITE); f.disc(u, z, 0.38, 0.09, WHITE, 6); f.disc(u, z, 0.25, 0.11, SOFT, 4); f.disc(u, z, 0.13, 0.15, WHITE, 4); };
  /** The band of stucco between the floors. */
  const frieze = (f, a = 0, c = 0) => { const Z = f.long; f.box(-a * 0.1, Z + c * 0.1, 5.5, 5.94, 0.09, WHITE); f.box(-a * 0.1, Z + c * 0.1, 5.62, 5.78, 0.105, SOFT); f.box(-a * 0.16, Z + c * 0.16, 5.44, 5.54, 0.15, WHITE); f.box(-a * 0.24, Z + c * 0.24, 5.88, 6.0, 0.24, WHITE); };
  const plinth = (f, a = 0, c = 0) => { f.box(-a * 0.1, f.long + c * 0.1, 0, 1.0, 0.1, SOFT); f.box(-a * 0.15, f.long + c * 0.15, 0.96, 1.08, 0.15, WHITE); };
  /** An arched window in a white frame with a keystone, on two brackets. */
  const round = (f, u, z0, z1) => { f.arch(u, 0.95, z0 - 0.05, z1 - 0.42, z1, 0.06, WHITE, { n: 8 }); for (const s of [-1, 1]) f.box(u + s * 0.42 - 0.12, u + s * 0.42 + 0.12, z1 - 0.62, z1 - 0.44, 0.1, WHITE); f.arch(u, 0.54, z0 + 0.06, z1 - 0.5, z1 - 0.23, 0.08, GLASS, { n: 6, windows: "glass" }); f.box(u - 0.27, u + 0.27, z1 - 0.64, z1 - 0.56, 0.1, WHITE); f.box(u - 0.03, u + 0.03, z0 + 0.06, z1 - 0.6, 0.1, WHITE); f.box(u - 0.12, u + 0.12, z1 - 0.2, z1 + 0.14, 0.13, SOFT); f.box(u - 0.58, u + 0.58, z0 - 0.17, z0 - 0.03, 0.16, WHITE); for (const s of [-1, 1]) f.box(u + s * 0.42 - 0.08, u + s * 0.42 + 0.08, z0 - 0.42, z0 - 0.17, 0.12, SOFT); };

  // The front beside the bay
  const f = wall([0, 0], [W, 0]); plinth(f, 1, 1); frieze(f, 1, 1); f.quoins(0, 1, 1.08, 5.44, WHITE, Q); f.quoins(W, -1, 1.08, 5.44, WHITE, Q); f.quoins(0, 1, 6.0, 6.7, WHITE, Q); f.quoins(W, -1, 6.0, 6.7, WHITE, Q);
  for (const u of [1.65, 3.82, 10.98, 13.2]) temple(f, u); for (const u of [1.65, 3.8, 11.05, 13.2]) rosette(f, u, 6.4); b.gutter(-0.45, B0 - 0.1, -0.45, 6.84, "#4b5053"); b.gutter(B1 + 0.1, W + 0.45, -0.45, 6.84, "#4b5053"); f.pipe(4.78, 0, 6.7, "#a9aeb0");
  // The bay: three windows under round arches, a cornice on brackets and a balcony on top
  const bay = (d) => [[4.9 - d, 0.2], [4.9 - d, -1 - d * 0.41], [6.4 - d * 0.41, -2.5 - d], [8.6 + d * 0.41, -2.5 - d], [10.1 + d, -1 - d * 0.41], [10.1 + d, 0.2]];
  add(bay(0), 0, 5.95, BRICK); add(bay(0.1), 0, 1.0, SOFT); add(bay(0.15), 0.98, 1.1, WHITE); add(bay(0.07), 5.5, 5.8, WHITE); add(bay(0.3), 5.78, 5.96, WHITE); add(bay(0.42), 5.94, 6.06, SOFT); add(bay(0.46), 6.04, 6.12, "#5f6467");
  const faces = [0, 1, 2, 3, 4].map((i) => wall(bay(0)[i], bay(0)[i + 1])); for (const [i, k] of [[0, 3], [1, 7], [2, 7], [3, 7], [4, 3]]) { const q = faces[i]; for (let n = 0; n < k; n++) q.box(((n + 0.35) * q.long) / k, ((n + 0.72) * q.long) / k, 5.62, 5.8, 0.24, WHITE); }
  for (const i of [1, 2, 3]) { const q = faces[i], u = q.long / 2; light(q, u, 1.0, 2.17, 4.27); pilasters(q, u, 0.78, 2.15, 4.42); q.box(u - 0.92, u + 0.92, 4.45, 4.84, 0.11, WHITE); q.box(u - 0.98, u + 0.98, 4.82, 4.96, 0.22, WHITE); q.arch(u, 1.5, 4.9, 4.92, 5.5, 0.18, WHITE, { n: 8 }); q.arch(u, 1.1, 4.95, 4.96, 5.34, 0.195, SOFT, { n: 6 }); q.box(u - 0.13, u + 0.13, 4.3, 4.86, 0.2, SOFT); apron(q, u, 0.96, 2.05); }
  for (let i = 0; i < 5; i++) { const q = wall(bay(0.1)[i], bay(0.1)[i + 1]), Z = q.long, o = { back: -0.14 }; q.box(0, Z, 6.1, 6.32, 0.08, WHITE, o); q.box(-0.03, Z + 0.03, 6.8, 6.93, 0.12, WHITE, { back: -0.18 }); q.box(-0.04, Z + 0.04, 6.92, 6.97, 0.14, "#6a6e70", { back: -0.2 }); const n = i % 4 ? 7 : 3; for (const [u0, u1] of [[0, 0.26], [Z - 0.26, Z]]) q.box(u0, u1, 6.3, 6.82, 0.08, WHITE, o); for (let k = 0; k < n; k++) { const u = 0.26 + ((k + 0.5) * (Z - 0.52)) / n; q.box(u - 0.065, u + 0.065, 6.3, 6.82, 0.03, WHITE, { back: -0.11 }); } }
  // The gable over it
  const t = wall([B0, 0], [B1, 0]), T = t.long, m = T / 2; t.quoins(0, 1, 6.95, 9.65, WHITE, Q); t.quoins(T, -1, 6.95, 9.65, WHITE, Q); boards(t, [[-0.43, 9.52], [m, 12.86], [T + 0.43, 9.52]]); eye(t, m, 10.85);
  t.box(m - 1.62, m + 1.62, 6.95, 8.95, 0.05, WHITE); for (const s of [-1, 1]) t.win(m + s * 0.75, 1.05, 6.98, 8.78, { cols: 1, bar: 0.36, d: 0.066, pane: "#8e999f" }); for (const u of [m - 1.48, m, m + 1.48]) { t.box(u - 0.16, u + 0.16, 6.95, 8.92, 0.12, WHITE); t.box(u - 0.2, u + 0.2, 8.82, 8.95, 0.17, SOFT); } t.box(m - 1.7, m + 1.7, 8.94, 9.24, 0.12, WHITE); t.box(m - 1.98, m + 1.98, 9.2, 9.36, 0.26, WHITE); t.triangle(m - 2.02, m + 2.02, 9.3, 10.16, 0.2, WHITE); t.triangle(m - 1.35, m + 1.35, 9.37, 9.95, 0.215, SOFT); t.disc(m, 9.58, 0.2, 0.25, WHITE, 6);
  for (const s of [wall([B0, 3], [B0, 0]), wall([B1, 0], [B1, 3])]) s.box(0, 3, 9.3, 9.55, 0.1, WHITE);

  // The east side: a gable behind a balcony on three arches, and a lower wing beside it
  const X = 17.2, Y0 = 0.64, Y1 = 7.68, Y2 = 12.72, e = wall([W, 0], [W, D]); boards(e, [[-0.42, 6.76], [6.7, 12.99], [D + 0.45, 7.48]]); boards(wall([0, D], [0, 0]), [[-0.45, 7.48], [D - 6.7, 12.99], [D + 0.42, 6.76]], 0.34); eye(e, 6.7, 11.0); round(e, 3.35, 7.0, 8.75); temple(e, 6.75, { w: 0.9, z0: 6.3, z1: 8.68, half: 0.72, base: false }); e.box(6.05, 7.45, 6.1, 6.3, 0.1, WHITE);
  block(W, X, Y0, Y1, 0, 5.98, WHITE); block(W, X + 0.24, Y0 - 0.24, Y1, 5.88, 6.02, WHITE, { roofColor: "#b9b6ae" }); block(W - 0.1, X, Y1, Y2, 0, 6.7, BRICK); saddle({ x0: 13.4, x1: X, front: [7.32, 6.68], back: [13.08, 6.68], top: [10.2, 9.6], wall: BRICK, tile: TILE });
  const c = wall([X, Y0], [X, Y1]), s = wall([W, Y0], [X, Y0]), rough = (f, u0, u1, z0, z1) => f.box(u0, u1, z0, z1, 0.012, "#e3e1da");
  /** A glazed arch between pillars. */
  const arch = (f, u) => { f.arch(u, 1.98, 4.3, 4.36, 5.34, 0.05, WHITE, { n: 10 }); f.arch(u, 1.56, 0.9, 4.36, 5.12, 0.065, GLASS, { n: 10, windows: "glass" }); f.box(u - 0.78, u + 0.78, 4.3, 4.39, 0.1, WHITE); f.box(u - 0.1, u + 0.1, 5.08, 5.42, 0.13, SOFT); };
  rough(c, 0, c.long, 4.4, 5.44); rough(s, 0, s.long, 4.4, 5.44); for (const u of [1.35, 3.6, 5.82]) arch(c, u); arch(s, 1.12); frieze(c, 1, 0); frieze(s, 0, 1); plinth(c, 1, 0); plinth(s, 0, 1);
  for (const u of [0.28, 2.47, 4.71, 6.85]) { c.box(u - 0.24, u + 0.24, 0.9, 4.3, 0.09, WHITE); c.box(u - 0.33, u + 0.33, 4.06, 4.38, 0.13, SOFT); c.box(u - 0.36, u + 0.36, 4.36, 4.44, 0.17, WHITE); } for (const u of [0.18, 2.02]) { s.box(u - 0.16, u + 0.16, 0.9, 4.3, 0.09, WHITE); s.box(u - 0.2, u + 0.2, 4.06, 4.42, 0.13, SOFT); }
  /** The posts of the balcony and its wrought iron. */
  const rail = (f, posts, u0, u1) => { const o = { back: -0.04 }; for (const z of [6.1, 6.42, 6.66]) f.box(u0, u1, z, z + 0.04, 0.0, IRON, o); const n = Math.round((u1 - u0) / 0.36); for (let i = 0; i < n; i++) { const u = u0 + ((i + 0.5) * (u1 - u0)) / n; f.box(u - 0.02, u + 0.02, 6.1, 6.68, 0.0, IRON, o); } for (const u of posts) { f.box(u - 0.22, u + 0.22, 6.0, 6.88, 0.1, WHITE, { back: -0.3 }); f.box(u - 0.28, u + 0.28, 6.86, 6.97, 0.16, WHITE, { back: -0.36 }); } };
  rail(c, [0.22, 2.47, 4.71], 0.5, 6.62); rail(s, [], 0, 1.9); e.quoins(0, 1, 1.08, 5.44, WHITE, Q); c.box(6.62, 7.0, 6.0, 6.7, 0.02, WHITE);
  const v = wall([X, Y1], [X, Y2]), V = v.long; plinth(v, 0, 1); frieze(v, 0, 1); v.quoins(0, 1, 1.08, 5.44, WHITE, Q); v.quoins(V, -1, 1.08, 5.44, WHITE, Q); v.quoins(0, 1, 6.0, 6.7, WHITE, Q); v.quoins(V, -1, 6.0, 6.7, WHITE, Q); boards(v, [[-0.36, 6.68], [V / 2, 9.6], [V + 0.36, 6.68]]); round(v, V / 2, 6.85, 8.55); for (const u of [1.55, 3.6]) temple(v, u); v.pipe(0.02, 0, 6.5, "#c9cccc");
  block(X - 2.2, X + 0.5, 7.24, 7.36, 6.5, 6.72, WHITE);

  // The back and the west side are estimated
  const h = wall([10.0, D + 0.6], [4.1, D + 0.6]), H = h.long, n = wall([4.1, D], [0, D]), w = wall([0, D], [0, 0]), k = wall([14.98, 15.08], [9.05, 15.08]); boards(h, [[-0.4, 9.25], [2.95, 12.86], [H + 0.4, 9.25]], 0.34); for (const g of [h, n, w]) frieze(g);
  const plain = (g, u, z, high = 2.1) => { g.box(u - 0.68, u + 0.68, z - 0.02, z + high + 0.2, 0.04, WHITE); g.win(u, 1.0, z, z + high, { cols: 2, bar: 0.32, d: 0.055 }); g.box(u - 0.76, u + 0.76, z - 0.12, z, 0.14, WHITE); };
  for (const u of [1.6, 4.3]) { plain(h, u, 2.1); plain(h, u, 6.9, 1.7); } eye(h, 2.95, 10.6); plain(n, 2.0, 2.1); for (const u of [2.3, 5.9, 9.9]) plain(w, u, 2.1); for (const u of [4.4, 7.4]) plain(w, u, 7.3, 1.7); eye(w, D - 6.7, 10.9); for (const u of [1.3, 4.4]) plain(k, u, 1.4, 1.7);
  return {
    id: "w346629273", zero: 91.55, name: "Ennigerloher Straße 8", shapeSources: sources(346629273, "Ennigerloher Straße 8, 1, Oelde, Landkreis Warendorf.jpg", "Ennigerloher Straße 8, 2, Oelde, Landkreis Warendorf.jpg", "Ennigerloher Straße 8, 3, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The front and the east side follow three photos, with simple shapes for the carving. Trees hide the southwest corner, which is drawn like the southeast one, and the lowest meter. The back and the west side are estimated, with the back gable after an aerial photo of 2024.`, sections: b.out,
  };
}

/** A row of stone balusters between two rails, standing on top of a wall. `posts` are the thicker ones, as [u, half its width]. */
const balustrade = (f, z, high, color, { d = 0.12, deep = 0.2, step = 0.34, posts = [[0.14, 0.14], [f.long - 0.14, 0.14]], cap = color } = {}) => {
  const Z = f.long, o = { back: d - deep }, free = posts.map(([u, w]) => [u - w, u + w]).sort((p, q) => p[0] - q[0]); f.box(-0.02, Z + 0.02, z, z + 0.12, d, color, o); f.box(-0.05, Z + 0.05, z + high - 0.13, z + high, d + 0.05, cap, { back: d - deep - 0.05 }); for (const [p, q] of free) f.box(p, q, z + 0.1, z + high - 0.12, d, color, o);
  for (let i = 0; i + 1 < free.length; i++) { const [p, q] = [free[i][1], free[i + 1][0]], n = Math.max(1, Math.round((q - p) / step)); for (let k = 0; k < n; k++) { const u = p + ((k + 0.5) * (q - p)) / n; f.box(u - 0.07, u + 0.07, z + 0.1, z + high - 0.12, d - 0.03, color, { back: d - deep + 0.03 }); } }
};

/** Ennigerloher Straße 14: a white villa in stucco under a dark mansard roof, with a bay, a round-arched attic and a pavilion with a terrace on top. */
export function ennigerloher_strasse_14() {
  const b = house(440705.613, 5742018.251, 8.85), { add, block, facet, chimney, ring, wall } = b;
  const WHITE = "#ecebe6", EDGE = "#f3f2ee", ROUGH = "#d6d4cd", LINE = "#c9c7c0", SLATE = "#4a4e55", ZN = "#8f9598", W = 17.9, D = 12.97, GL = "#4a545c";
  add([[0, 0], [W, 0], [W, D], [0, D]], 0, 9.6, WHITE);
  // The mansard roof with a flat top
  { const foot = [[0.05, 0.05], [W - 0.05, 0.05], [W - 0.05, D - 0.05], [0.05, D - 0.05]].map((p) => [...p, 9.8]), top = [[1.4, 1.5], [16.35, 1.5], [16.35, 11.5], [1.4, 11.5]].map((p) => [...p, 12.9]); for (let k = 0; k < 4; k++) facet([foot[k], foot[(k + 1) % 4], top[(k + 1) % 4], top[k]], 9.5, SLATE, SLATE); add(top.map(([x, y]) => [x, y]), 12.6, 12.92, SLATE, { roofColor: "#85898b" }); block(1.36, 16.39, 1.44, 1.54, 12.84, 12.98, "#3c4045"); block(16.3, 16.41, 1.5, 11.5, 12.84, 12.98, "#3c4045"); block(1.34, 1.45, 1.5, 11.5, 12.84, 12.98, "#3c4045"); }
  for (const [x, y] of [[4.6, 8.4], [12.9, 8.3]]) chimney(x, y, 0.8, 0.6, 12.8, 14.2, "#6d6f70");

  const f = wall([0, 0], [W, 0]), w = wall([0, D], [0, 0]), e1 = wall([W, 0], [W, 2.91]), e2 = wall([W, 2.91], [W, 9.77]), e3 = wall([W, 9.77], [W, D]), g = wall([W, D], [0, D]);
  /** The cornice, the ledge between the floors, the joints of the ground floor and the foot of the wall. */
  const around = (f, a = 0, c = 0, { joints = true, low = true } = {}) => {
    const Z = f.long, run = (z0, z1, d, color) => f.box(-a * d, Z + c * d, z0, z1, d, color); run(9.42, 9.52, 0.08, EDGE); run(9.52, 9.66, 0.2, WHITE); run(9.64, 9.78, 0.36, EDGE); run(9.76, 9.88, 0.3, "#d9d9d5"); if (Z > 3) f.dentils(0, Z, 9.44, 9.53, LINE, { step: 0.42, w: 0.21, d: 0.12 });
    if (low) { run(5.12, 5.24, 0.1, EDGE); run(5.22, 5.38, 0.2, WHITE); run(0, 1.0, 0.08, ROUGH); run(0.98, 1.08, 0.12, WHITE); if (joints) for (const z of [1.45, 1.82, 2.19, 2.56, 2.93, 3.3, 3.67, 4.04, 4.41, 4.78]) f.box(0, Z, z, z + 0.035, 0.012, LINE); }
  };
  around(f, 1, 1); around(w, 1, 1); around(e1, 1, 0); around(e2, 0, 0, { low: false }); around(e3, 0, 1); around(g, 1, 1, { joints: false });
  /** Rough blocks up a corner, one over a gap of the same height. */
  const blocks = (f, u0, u1, low = true) => { for (const z of [...(low ? [1.5, 2.23, 2.97, 3.7, 4.44] : []), 5.55, 6.5, 7.25, 8.0, 8.75]) f.box(u0, u1, z, z + 0.36, 0.04, ROUGH); };
  /** The panes of a white window: one light on top and two below. */
  const panes = (f, u, w, z0, z1, d = 0.066) => { f.win(u, w, z0, z1 - (z1 - z0) * 0.29, { d, t: 0.075, pane: GL }); f.win(u, w, z1 - (z1 - z0) * 0.31, z1, { cols: 1, d: d + 0.004, t: 0.075, pane: GL }); };
  const upper = (f, u, { arc, blind } = {}) => {
    f.box(u - 0.64, u + 0.64, 6.2, 8.46, 0.05, EDGE); f.box(u - 0.5, u + 0.5, 6.2, 8.32, 0.058, LINE); if (blind) f.box(u - 0.45, u + 0.45, 6.24, 8.28, 0.07, "#e4e3de"); else panes(f, u, 0.94, 6.22, 8.28);
    f.box(u - 0.66, u + 0.66, 8.54, 8.82, 0.05, ROUGH); f.box(u - 0.88, u + 0.88, 8.86, 8.98, 0.2, EDGE); if (arc) { f.arch(u, 1.36, 8.94, 8.96, 9.42, 0.15, EDGE, { n: 8 }); f.arch(u, 1.02, 8.98, 8.99, 9.3, 0.165, ROUGH, { n: 6 }); for (const k of [-0.24, 0, 0.24]) f.bar(u + k * 0.4, 9.0, u + k, 9.24, 0.05, 0.18, EDGE, { step: 1 }); } else { f.triangle(u - 0.86, u + 0.86, 8.94, 9.42, 0.17, EDGE); f.triangle(u - 0.56, u + 0.56, 8.99, 9.3, 0.185, ROUGH); }
    f.box(u - 0.86, u + 0.86, 6.04, 6.16, 0.16, EDGE); f.box(u - 0.58, u + 0.58, 5.52, 5.98, 0.03, EDGE); for (const s of [-1, 1]) f.box(u + s * 0.7 - 0.08, u + s * 0.7 + 0.08, 5.52, 6.05, 0.08, ROUGH);
  };
  /** The frame of a ground floor window: a straight ledge with a scroll under it. */
  const lower = (f, u, { w = 0.96, z0 = 2.0, z1 = 4.18, open = true } = {}) => { f.box(u - w / 2 - 0.2, u + w / 2 + 0.2, z0 - 0.02, 4.56, 0.05, EDGE); f.box(u - w / 2 - 0.42, u + w / 2 + 0.42, 4.58, 4.72, 0.2, EDGE); f.box(u - w / 2 - 0.36, u + w / 2 + 0.36, 4.5, 4.6, 0.12, WHITE); f.box(u - 0.11, u + 0.11, 4.24, 4.56, 0.16, ROUGH); if (open) { panes(f, u, w, z0, z1); f.box(u - w / 2 - 0.26, u + w / 2 + 0.26, z0 - 0.14, z0, 0.14, EDGE); } };
  for (const u of [1.9, 4.0, 11.75, 13.93, 16.1]) { upper(f, u); lower(f, u); } for (const u of [6.88, 9.06]) upper(f, u, { arc: true });
  blocks(f, 0, 0.48); blocks(f, W - 0.48, W); blocks(f, 5.15, 5.66, false); blocks(f, 10.02, 10.53, false); f.pipe(4.95, 0, 9.5, "#d9d9d6"); f.pipe(10.72, 0, 9.5, "#d9d9d6");
  for (const u of [6.28, 8.58]) upper(w, u, { blind: true }); for (const u of [4.3, 7.45]) { w.box(u - 0.56, u + 0.56, 2.5, 4.28, 0.04, EDGE); w.win(u, 0.92, 2.6, 4.2, { d: 0.055 }); } blocks(w, 0, 0.48); blocks(w, D - 0.48, D);

  // The attic over the middle, with a round-arched window between pilasters
  const X0 = 6.27, X1 = 9.77; block(X0, X1, 0, 1.8, 9.6, 12.05, WHITE); block(X0 - 0.16, X1 + 0.16, -0.16, 1.6, 12.0, 12.16, EDGE, { roofColor: ZN }); block(X0 + 0.02, X1 - 0.08, 0.02, 0.4, 12.1, 12.86, WHITE); block(X0 - 0.04, X1 - 0.02, -0.06, 0.46, 12.84, 12.96, EDGE);
  { const a = wall([X0, 0], [X1, 0]), m = a.long / 2; a.box(0, 0.4, 9.85, 11.98, 0.05, EDGE); a.box(a.long - 0.4, a.long, 9.85, 11.98, 0.05, EDGE); for (const u of [0.2, a.long - 0.2]) { a.box(u - 0.24, u + 0.24, 11.82, 11.95, 0.12, EDGE); a.box(u - 0.1, u + 0.1, 11.3, 11.8, 0.1, ROUGH); } a.box(0, a.long, 10.98, 11.04, 0.07, LINE); a.box(0.75, a.long - 0.75, 11.86, 11.98, 0.06, WHITE);
    a.arch(m, 1.3, 9.9, 11.1, 11.75, 0.085, EDGE, { n: 10 }); a.arch(m, 0.94, 9.92, 11.1, 11.57, 0.1, LINE, { n: 8 }); a.win(m, 0.84, 9.95, 11.12, { d: 0.115, pane: GL }); a.arch(m, 0.72, 11.14, 11.16, 11.5, 0.12, GL, { n: 6, windows: "glass" }); a.box(m - 0.09, m + 0.09, 11.6, 11.9, 0.14, EDGE); a.box(0.9, 1.5, 12.4, 12.6, 0.0, ROUGH); a.box(1.62, 2.0, 12.36, 12.64, 0.0, ROUGH); a.box(2.1, 2.7, 12.4, 12.6, 0.0, ROUGH); }
  /** A round window in a frame of stucco, standing on the slates. */
  for (const x of [3.7, 12.85]) { const o = wall([x - 0.65, 0.5], [x + 0.65, 0.5]), u = 0.65, k = { back: -0.7 }; o.box(u - 0.4, u + 0.4, 10.7, 11.3, 0.02, WHITE, k); o.under(u - 0.42, u + 0.42, 11.2, (v) => 11.3 + 0.5 * Math.sqrt(Math.max(0, 1 - ((v - u) / 0.43) ** 2)), 8, 0.02, WHITE, k); o.box(u - 0.55, u + 0.55, 10.68, 10.86, 0.06, EDGE, k); o.box(u - 0.48, u + 0.48, 10.84, 10.95, 0.05, WHITE, k); for (const s of [-1, 1]) o.box(u + s * 0.47 - 0.09, u + s * 0.47 + 0.09, 11.12, 11.42, 0.08, EDGE, k); o.box(u - 0.12, u + 0.12, 11.74, 11.98, 0.08, ROUGH); o.disc(u, 11.3, 0.36, 0.06, EDGE, 8); o.disc(u, 11.3, 0.26, 0.09, "#5b656c", 8); }

  // The bay with the front door, under a balcony
  const bay = (d) => [[5.31 - d, 0.1], [5.31 - d, -1.09 - d * 0.41], [6.83 - d * 0.41, -2.76 - d], [9.12 + d * 0.41, -2.76 - d], [10.64 + d, -1.45 - d * 0.41], [10.64 + d, 0.1]];
  add(bay(0), 0, 5.2, WHITE); add(bay(0.08), 0, 1.0, ROUGH); add(bay(0.12), 0.98, 1.08, WHITE); add(bay(0.1), 4.92, 5.08, EDGE); add(bay(0.22), 5.06, 5.24, WHITE); add(bay(0.38), 5.22, 5.36, EDGE, { roofColor: ZN }); add(bay(0.42), 5.34, 5.39, "#6a6e70");
  const faces = [0, 1, 2, 3, 4].map((i) => wall(bay(0)[i], bay(0)[i + 1])); for (const q of faces) for (const z of [1.45, 1.82, 2.19, 2.56, 2.93, 3.3, 3.67, 4.04, 4.41, 4.78]) q.box(0, q.long, z, z + 0.035, 0.012, LINE);
  lower(faces[1], faces[1].long / 2 + 0.05, { z0: 1.35 }); lower(faces[3], faces[3].long / 2, { w: 0.9 }); { const q = faces[2], u = q.long / 2; lower(q, u, { w: 1.06, z0: 1.12, open: false }); q.door(u, 1.06, 1.1, 3.36, "#e3e3df", { d: 0.066, panel: EDGE }); q.box(u - 0.53, u + 0.53, 3.36, 4.18, 0.066, SASH); q.box(u - 0.46, u + 0.46, 3.44, 4.1, 0.09, GL, { windows: "glass" }); for (const k of [-0.27, 0.27]) q.box(u + k - 0.02, u + k + 0.02, 3.44, 4.1, 0.105, SASH); for (const z of [3.6, 3.92]) q.box(u - 0.46, u + 0.46, z, z + 0.035, 0.11, SASH); }
  for (let i = 0; i < 5; i++) { const q = wall(bay(0.12)[i], bay(0.12)[i + 1]); balustrade(q, 5.38, 0.8, EDGE, { posts: [[0.16, 0.16], ...(q.long > 2 ? [[q.long / 2 + 0.75, 0.2]] : []), [q.long - 0.16, 0.16]] }); }
  for (let i = 0; i < 6; i++) block(6.85 - i * 0.1, 9.1 + i * 0.1, -3.25 - i * 0.3, -2.7, 0, 1.08 - i * 0.18, i % 2 ? "#a8a59c" : "#b4b1a8");

  // The pavilion in the east, with rough walls, plain arches and a terrace on top
  const pav = (d) => [[W - 0.1, 2.91 - d], [20.65 + d * 0.5, 2.91 - d], [21.88 + d, 5.18 - d * 0.5], [21.88 + d, 7.33 + d * 0.5], [20.67 + d * 0.5, 9.77 + d], [W - 0.1, 9.77 + d]];
  add(pav(0), 0, 4.6, WHITE); add(pav(0.08), 0, 1.0, ROUGH); add(pav(0.1), 4.36, 4.52, EDGE); add(pav(0.28), 4.5, 4.66, EDGE, { roofColor: "#a3a6a6" }); add(pav(0.32), 4.64, 4.69, "#6a6e70");
  for (let i = 0; i < 5; i++) { const q = wall(pav(0)[i], pav(0)[i + 1]), Z = q.long, u = i ? (i === 4 ? Z / 2 : Z / 2) : Z / 2 + 0.05, half = Math.min(0.95, Z / 2 - 0.3); q.box(0, Z, 1.05, 4.36, 0.012, "#dfddd6"); q.arch(u, half * 2 + 0.3, 1.05, 3.0, 3.98, 0.05, EDGE, { n: 10 }); q.arch(u, half * 2, 1.05, 3.0, 3.8, 0.065, i === 2 ? GL : "#d3d3ce", { n: 10, windows: i === 2 ? "glass" : "none" }); if (i === 2) for (const z of [2.95]) { q.box(u - half, u + half, z, z + 0.08, 0.085, SASH); for (const k of [-half + 0.04, 0, half - 0.04]) q.box(u + k - 0.04, u + k + 0.04, 1.05, 3.0, 0.09, SASH); } q.box(u - 0.12, u + 0.12, 3.86, 4.2, 0.1, EDGE); }
  for (let i = 0; i < 5; i++) balustrade(wall(pav(0.08)[i], pav(0.08)[i + 1]), 4.68, 0.8, EDGE, { step: 0.38 });
  // The upper floor over the pavilion, the rest of the east side and the back are on no photo
  e2.win(1.7, 1.0, 6.2, 8.3, { bar: 0.3 }); e2.win(5.2, 1.0, 6.2, 8.3, { bar: 0.3 }); e2.door(3.43, 1.1, 4.7, 8.1, EDGE, { pane: GL, over: 0.7 }); blocks(e1, 0, 0.48); upper(e1, 1.55); lower(e1, 1.55);
  for (const u of [2, 5.4, 8.95, 12.5, 15.9]) { for (const [z0, z1] of [[2.0, 4.18], [6.2, 8.3]]) { g.box(u - 0.66, u + 0.66, z0 - 0.02, z1 + 0.16, 0.04, EDGE); g.win(u, 1.0, z0, z1, { bar: 0.3, d: 0.055, pane: GL }); g.box(u - 0.74, u + 0.74, z0 - 0.13, z0, 0.13, EDGE); } }
  return {
    id: "w346629284", zero: 93.45, name: "Ennigerloher Straße 14", shapeSources: sources(346629284, "Ennigerloher Straße 14, 2, Oelde, Landkreis Warendorf.jpg", "Ennigerloher Straße 14, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The front follows two photos down to the top of the hedge, and the west side what one of them shows between trees. The foot of the house, the steps, the other sides of the pavilion and the back are estimated. The stucco is simplified.`, sections: b.out,
  };
}

/** Ennigerloher Straße 44: a corner house of red-brown brick with bands of teeth, and a curved gable with a stone ball over the corner. */
export function ennigerloher_strasse_44() {
  const b = house(440375.82, 5741937.908, 20.11), { add, facet, ring, wall } = b;
  const BRICK = "#96635a", DARK = "#6d463e", ARCH = "#a86c5b", TILE = "#7f6054", STONE = "#8d8878", SHUTTER = "#e8e8e5", GUTTER = "#8e9396", S = { back: -0.36 };
  const A = [0, 0], B = [8.62, 0], C = [12.45, 1.97], E = [16.48, 8.75], G = [9.93, 12.63], H = [7.98, 9.39], I = [6.5, 6.88], K = [0, 6.89], at = (u, y) => [B[0] + 0.8893 * u - 0.4574 * y, B[1] + 0.4574 * u + 0.8893 * y];
  // The walls, with the entrance cut into the corner
  add([A, B, at(1.66, 0), at(1.66, 1), at(2.82, 1), at(2.82, 0), C, E, G, H, I, K], 0, 3.4, BRICK); add([A, B, C, E, G, H, I, K], 3.4, 7.62, BRICK);
  // Two roofs, which meet behind the small roof of the gable
  const low = 7.84, top = 11.3, M = [8.5, 3.55, top], N = [13.08, 11.14, top], foot = 7.55; facet([[-0.08, -0.36, low], [8.5, -0.36, low], [9.0, 0.3, 8.42], M, [-0.08, 3.5, top]], foot, BRICK, TILE); facet([[12.76, 1.79, low], [16.84, 8.72, low], N, M, [12, 2.2, low]], foot, BRICK, TILE);
  facet([[-0.08, 3.5, top], M, [6.3, 7.2, low], [-0.08, 7.2, low]], foot, BRICK, shade(TILE, -10)); facet([N, [9.74, 12.96, low], [6.3, 7.2, low], M], foot, BRICK, shade(TILE, -10));
  { const front = [...at(2.16, 0.2), 10.75]; facet([front, [...at(4.15, 0.2), 8.1], M.with(2, 10.75)], foot, BRICK, TILE); facet([[...at(0.17, 0.2), 8.1], front, M.with(2, 10.75)], foot, BRICK, TILE); }
  { const c = [11.45, 8.55], q = (s, t) => [c[0] + 0.511 * s - 0.86 * t, c[1] + 0.86 * s + 0.511 * t], box = (r) => [q(-r, r), q(-r, -r), q(r, -r), q(r, r)]; add(box(0.3), 10.4, 11.66, "#8d5648"); add(box(0.35), 11.6, 11.76, "#7d5146"); }

  const a = wall(A, B), c = wall(B, C), e = wall(C, E), back = [wall(E, G), wall(G, H), wall(H, I), wall(I, K)], k = wall(K, A);
  /** A row of slanted bricks, seen as teeth over a dark gap, left out where `gaps` are. */
  const teeth = (f, z, { gaps = [], u0 = 0, u1 = f.long, step = 0.32, ledge = true, second } = {}) => { let u = u0; for (const [p, q] of [...gaps, [u1, u1]]) { if (p - u > 0.15) { f.box(u, p, z, z + 0.13, 0.012, DARK); f.dentils(u, p, z + 0.02, z + 0.13, shade(BRICK, -6), { step, d: 0.05 }); if (ledge) f.box(u, p, z + 0.12, z + 0.19, 0.06, shade(BRICK, -10)); if (second) f.box(u, p, z - 0.09, z + 0.01, 0.05, shade(BRICK, -10)); } u = q; } };
  /** The bands, the foot of rough stone and the row under the gutter. `low` and `high` are the openings of the two floors as [middle, width]. */
  const bands = (f, low, high) => { const gap = (list) => list.map(([u, w]) => [u - w / 2 - 0.18, u + w / 2 + 0.18]); teeth(f, 3.05, { gaps: gap(low) }); teeth(f, 6.42, { gaps: gap(high) }); teeth(f, 4.38, { second: true }); };
  const base = (f, u0 = 0, u1 = f.long, long = 0.62) => { f.box(u0, u1, 0, 0.98, 0.04, "#77705f"); f.stones(u0, u1, 0.1, 0.96, ["#a1977f", "#988e7a", "#a9a08a", "#8f8874"], { high: 0.42, long, d: 0.055 }); f.box(u0, u1, 0.94, 1.06, 0.1, STONE); };
  const eaves = (f, a0 = 0, c0 = 0) => { teeth(f, 7.36, { ledge: false }); f.box(0, f.long, 7.47, 7.6, 0.08, DARK); f.box(-a0, f.long + c0, 7.74, 7.86, 0.44, GUTTER, { back: 0.3 }); };
  /** A window under a flat arch of brick with a stone in its middle. `shut` is how far its white shutter is down. */
  const window = (f, u, w, z0, z1, { shut = 1, stone = true, sill = true, d = 0.02 } = {}) => { f.hood(u, w + 0.44, z1 - 0.14, 0.17, ARCH, { thick: 0.23, d: d + 0.01, n: 6 }); if (shut < 1) f.win(u, w, z0, z1, { arch: 0.16, bar: 0.26, shut, shutter: SHUTTER, d }); else { f.arch(u, w, z0, z1 - 0.16, z1, 0.02, DARK, { n: 8 }); f.box(u - w / 2 + 0.03, u + w / 2 - 0.02, z0 + 0.02, z1 - 0.17, 0.035, SHUTTER); f.box(u - w * 0.38, u + w * 0.38, z1 - 0.18, z1 - 0.06, 0.032, shade(SHUTTER, -8)); f.rows(u - w / 2 + 0.03, u + w / 2 - 0.02, z0, z1 - 0.2, 0.36, shade(SHUTTER, -30), { d: 0.047, high: 0.02 }); } if (stone) f.box(u - 0.11, u + 0.11, z1 + 0.02, z1 + 0.3, 0.075, STONE); if (sill) f.box(u - w / 2 - 0.14, u + w / 2 + 0.14, z0 - 0.17, z0, d + 0.1, STONE); };
  base(a); bands(a, [[2.24, 1.36], [6.9, 1.36]], [[2.26, 1.3], [6.93, 0.86]]); eaves(a, 0.05, 0.1); window(a, 2.24, 1.36, 1.87, 3.7, { shut: 0.08 }); window(a, 6.9, 1.36, 1.87, 3.7, { shut: 0.1 }); window(a, 2.26, 1.3, 5.12, 7.0); window(a, 6.93, 0.86, 5.12, 7.0, { shut: 0.68 }); for (const u of [2.1, 6.88]) a.box(u - 0.34, u + 0.34, 0.3, 0.66, 0.095, "#3b3a37");
  base(e); bands(e, [[1.48, 1.45], [6.36, 1.4]], [[1.46, 0.98], [6.36, 1.4]]); eaves(e, 0.12, 0.05); window(e, 1.48, 1.45, 1.85, 3.72, { shut: 0.78 }); window(e, 6.36, 1.4, 1.92, 3.74); window(e, 1.46, 0.98, 5.14, 6.98); window(e, 6.36, 1.4, 5.14, 6.98);

  // The corner: a gable with two curves on each side, a stone ball on top and the entrance below
  base(c, 0, 1.66, 0.45); base(c, 2.82, c.long, 0.45); teeth(c, 3.05, { gaps: [[1.45, 3.0]] }); teeth(c, 6.42, { gaps: [[1.0, 3.32]] }); teeth(c, 4.38, { second: true });
  const mid = 2.17, up = (u) => { const s = Math.abs(u - mid); return s <= 0.6 ? 11.22 : s <= 1.4 ? 10.08 + 1.05 * ((1.4 - s) / 0.8) ** 1.9 : 8.62 + 0.66 * Math.sqrt(Math.max(0, 1 - ((s - 1.4) / 0.6) ** 2)); }, cuts = [0.17, 0.27, 0.42, 0.58, 0.765, 0.775, 0.95, 1.12, 1.28, 1.43, 1.565, 1.575], both = [...cuts, ...cuts.map((u) => 2 * mid - u).reverse()], line = (t) => both.map((u) => [u, up(Math.abs(u - mid) < 0.6 ? mid : u) + t]);
  c.shape(line(0.07), 7.5, 0.05, DARK, S); c.shape(line(-0.03), 7.5, 0.065, BRICK, S); c.box(mid - 0.72, mid + 0.72, 11.2, 11.36, 0.13, "#7d5146", { back: -0.44 }); c.box(mid - 0.64, mid + 0.64, 11.08, 11.22, 0.09, BRICK, { back: -0.4 });
  { const [x, y] = c.at(mid, -0.15), stone = "#8b8a80"; add(ring(x, y, 0.5, 4), 11.36, 11.86, stone, { roof: "pointed", rise: 0.42 }); add(ring(x, y, 0.15, 8), 11.4, 11.84, stone); for (const [r, z0, z1] of [[0.13, 11.72, 12.22], [0.19, 11.76, 12.18], [0.23, 11.83, 12.11]]) add(ring(x, y, r, 10), z0, z1, stone); }
  c.box(mid - 0.3, mid + 0.3, 10.42, 10.8, 0.085, "#a39c86"); c.box(mid - 0.23, mid + 0.23, 10.48, 10.74, 0.1, "#8f8975"); window(c, 2.2, 0.8, 8.62, 9.92, { stone: false, shut: 0.24, d: 0.078 });
  c.hood(2.16, 2.36, 6.74, 0.1, ARCH, { thick: 0.24, d: 0.03, n: 8 }); c.arch(2.16, 2.02, 5.26, 6.74, 6.83, 0.02, DARK, { n: 6 }); c.box(1.2, 3.14, 5.28, 6.72, 0.036, SHUTTER); c.rows(1.2, 3.14, 5.28, 6.72, 0.29, shade(SHUTTER, -30), { d: 0.048, high: 0.02 }); c.box(1.1, 3.22, 5.18, 5.27, 0.09, DARK);
  c.hood(2.24, 1.42, 3.5, 0.15, ARCH, { thick: 0.24, d: 0.03, n: 6 }); { const door = wall(at(1.66, 1), at(2.82, 1)), dark = "#4a3029"; for (const [p, q] of [[at(1.66, 0), at(1.66, 1)], [at(2.82, 1), at(2.82, 0)]]) wall(p, q).box(0.02, 1, 0.9, 3.4, 0.01, shade(BRICK, -46)); door.box(0, 1.16, 0.9, 3.4, 0.02, dark); door.door(0.58, 0.96, 0.95, 3.2, dark, { d: 0.05, over: 0.5, panel: "#553830" }); }
  for (let i = 0; i < 4; i++) c.box(i < 1 ? 1.5 : 1.67, i < 1 ? 2.9 : 2.81, 0, 0.36 + i * 0.19, 0.42 - i * 0.28, i % 2 ? "#a9aaa6" : "#b9bab6", { back: -1 });
  // Blocks of stone at the two bends of the wall, and the brackets under the gable
  for (const [f, u0, u1] of [[a, B[0] - 0.3, B[0]], [c, 0, 0.34], [c, c.long - 0.36, c.long], [e, 0, 0.3]]) for (const z of [1.68, 3.05, 4.38, 5.12, 6.42]) f.box(u0, u1, z, z + 0.18, 0.08, STONE);
  for (const [u0, u1] of [[-0.02, 0.62], [c.long - 0.64, c.long + 0.02]]) { c.box(u0, u1, 7.62, 7.78, 0.14, STONE); c.box(u0, u1, 7.76, 8.0, 0.2, shade(STONE, -10)); }
  a.pipe(0.12, 0, 7.8, "#c5c8c8"); e.pipe(7.72, 0, 7.8, "#c5c8c8");
  // The back is on no photo
  for (const f of back) { f.box(0, f.long, 0, 0.98, 0.05, "#8d8472"); f.box(0, f.long, 4.4, 4.52, 0.04, shade(BRICK, -10)); } for (const [f, us] of [[back[1], [2]], [back[3], [1.6, 4.9]], [back[0], [2.2, 5.4]]]) for (const u of us) for (const z of [1.9, 5.14]) window(f, u, 1.0, z, z + 1.7, { shut: 0.12, stone: false }); k.box(0, k.long, 4.4, 4.52, 0.04, shade(BRICK, -10));
  return {
    id: "w346629385", zero: 93.04, name: "Ennigerloher Straße 44", shapeSources: sources(346629385, "Oelde - Ennigerloher Straße 44.jpg"),
    notes: `${HEIGHTS} The three walls to the streets follow one photo. The back is estimated, and the small roof behind the gable follows an aerial photo of 2024.`, sections: b.out,
  };
}

/** Wallstraße 15: a corner villa in gray stucco, with a stepped edge of rough stones in its gable, an arcade under a white balcony and big dormers to the street. */
export function wallstrasse_15() {
  const b = house(440816.356, 5742127.81, 158.37), { add, block, facet, saddle, chimney, wall } = b;
  const WALL = "#adafb0", LOW = "#9b9d9d", TRIM = "#cdcdca", LIGHT = "#d9d9d6", ROUGH = "#b4b4af", JOINT = "#7c7e7e", FOOT = "#63655f", LEDGE = "#55575a", TILE = "#5f554c", SLATE = "#55585c", DARK = "#474a4c", GL = "#48525a", W = 12.91, D = 9.9;
  add([[0, 0], [W, 0], [W, D], [0, D]], 0, 4.65, LOW); add([[0, 0], [W, 0], [W, D], [0, D]], 4.65, 8.4, WALL);
  saddle({ x0: 0, x1: W, front: [-0.35, 8.42], back: [D + 0.35, 8.42], top: [4.95, 13.1], wall: WALL, tile: TILE, base: 8.38 });
  chimney(4.6, 4.05, 0.95, 0.7, 11.5, 13.72, "#7c5c52", "#6d5048"); chimney(6.95, 6.15, 0.8, 0.7, 11, 13.6, "#7c5c52", "#6d5048");
  const f = wall([0, 0], [W, 0]), g = wall([0, D], [0, 0]), w = wall([W, 0], [W, D]), h = wall([W, D], [0, D]);

  /** The ledges around the house, the joints of the ground floor and the dark foot with its cut stones. */
  const around = (f, a = 0, c = 0, { rows = true, skip = [] } = {}) => {
    const Z = f.long, run = (z0, z1, d, color, u0 = 0, u1 = Z) => f.box(u0 - (u0 ? 0 : a * d), u1 + (u1 === Z ? c * d : 0), z0, z1, d, color); run(4.54, 4.62, 0.07, TRIM); run(4.62, 4.74, 0.14, LIGHT); run(7.98, 8.1, 0.1, TRIM); run(8.08, 8.2, 0.2, TRIM); run(8.18, 8.38, 0.34, LIGHT);
    const parts = []; let from = 0; for (const [p, q] of [...skip, [Z, Z]]) { if (p - from > 0.05) parts.push([from, p]); from = q; } for (const [p, q] of parts) { run(0, 1.1, 0.08, FOOT, p, q); run(1.08, 1.2, 0.14, LEDGE, p, q); if (!rows) continue; for (const z of [0.4, 0.75]) run(z, z + 0.04, 0.092, "#4b4d4b", p, q); for (let z = 1.62; z < 4.4; z += 0.345) run(z, z + 0.05, 0.014, JOINT, p, q); }
  };
  around(f, 1, 1); around(g, 1, 1, { skip: [[2.63, 6.87]] }); around(w, 1, 1, { rows: false }); around(h, 1, 1, { rows: false });
  /** Smooth stones up the corner of the upper floor, and rough ones below. `side` says to which side of `u` they reach. */
  const corner = (f, u, side, { long = 0.62, short = 0.42, both = true } = {}) => { f.quoins(u, side, 4.78, 7.98, LIGHT, { long, short, high: 0.4, d: 0.07 }); if (both) f.quoins(u, side, 1.24, 4.54, ROUGH, { long, short, high: 0.33, d: 0.055 }); };
  corner(f, 0, 1); corner(f, W, -1); corner(g, 0, 1, { long: 0.55, short: 0.4 }); corner(g, D, -1); corner(w, 0, 1); for (const u of [4.44, 8.24]) corner(f, u, 1, { long: 0.52, short: 0.4 }); f.pipe(4.28, 0, 8.4, "#8b8e90"); f.pipe(4.28, 8.6, 10.8, "#8b8e90");

  /** An upper window in a frame with ears, a small mask on top and feet. */
  const upper = (f, u, w = 0.92, { z0 = 5.55, blind } = {}) => {
    const e = w / 2; f.box(u - e - 0.2, u + e + 0.2, z0, 7.68, 0.05, TRIM); f.box(u - e - 0.29, u + e + 0.29, 7.36, 7.7, 0.045, TRIM); f.box(u - e - 0.31, u + e + 0.31, 7.68, 7.75, 0.09, LIGHT); if (z0 > 5.2) for (const s of [-1, 1]) f.box(u + s * (e + 0.14) - 0.12, u + s * (e + 0.14) + 0.12, z0, 5.9, 0.07, TRIM); f.box(u - 0.1, u + 0.1, 7.5, 7.86, 0.13, LIGHT); f.box(u - 0.16, u + 0.16, 7.66, 7.78, 0.115, LIGHT);
    if (blind) f.box(u - e, u + e, z0, 7.48, 0.062, "#989a9a"); else { f.box(u - e, u + e, 7.26, 7.48, 0.066, "#b9b5ae"); f.win(u, w, z0, 7.27, { cols: 1, bar: 0.27, d: 0.066, pane: GL }); }
  };
  /** A ground floor window under wedge stones, on its own sill. */
  const lower = (f, u, w = 0.94, shut = 0) => { const e = w / 2; f.box(u - e - 0.03, u + e + 0.03, 2.02, 3.96, 0.03, "#7f8282"); f.box(u - e, u + e, 3.74, 3.95, 0.045, "#b9b5ae"); f.win(u, w, 2.03, 3.76, { cols: shut ? 2 : 1, bar: shut ? 0 : 0.27, d: 0.045, pane: GL, shut, shutter: "#c9cac8" }); f.box(u - e - 0.26, u + e + 0.26, 1.88, 2.02, 0.16, TRIM); f.box(u - 0.12, u + 0.12, 3.98, 4.4, 0.1, LIGHT); for (const s of [-1, 1]) for (const [k, t] of [[0.34, 0.07], [0.62, 0.13]]) f.bar(u + s * k, 3.98, u + s * (k + t), 4.36, 0.05, 0.03, JOINT, { step: 0.4 }); };
  /** A cellar window with one bar. */
  const cellar = (f, u) => { f.box(u - 0.34, u + 0.34, 0.14, 0.72, 0.1, "#7f7c70"); for (const s of [-1, 1]) f.box(u + s * 0.16 - 0.125, u + s * 0.16 + 0.125, 0.2, 0.67, 0.115, "#33383a"); };
  for (const [p, q] of [[1.6, 3.2], [5.83, 7.37], [9.6, 11.08]]) { for (const u of [p, q]) { upper(f, u); lower(f, u, 0.94, u === 3.2 ? 0.6 : 0); cellar(f, u); } f.box(p - 0.76, q + 0.84, 5.4, 5.54, 0.15, TRIM); f.box(p - 0.72, q + 0.8, 5.32, 5.41, 0.08, WALL); }

  // The round pediment in the middle, which stands out a little with its cornice
  { const m = 6.72, o = { back: 0 }; for (const [u0, u1] of [[4.36, 5.5], [7.94, 8.86]]) { f.box(u0, u1, 8.0, 8.22, 0.26, TRIM, o); f.box(u0 - 0.05, u1 + 0.05, 8.2, 8.42, 0.42, LIGHT, o); f.box(u0 - 0.02, u1 + 0.02, 8.4, 8.5, 0.36, "#8b8d8c", o); } const arc = (r, z) => (u) => z + r * Math.sqrt(Math.max(0, 1 - ((u - m) / 1.36) ** 2)); f.under(m - 1.36, m + 1.36, 8.3, arc(0.8, 8.32), 14, 0.4, LIGHT); f.under(m - 1.16, m + 1.16, 8.36, (u) => 8.36 + 0.56 * Math.sqrt(Math.max(0, 1 - ((u - m) / 1.16) ** 2)), 12, 0.415, "#8f9191"); for (const [u, z, r] of [[m, 8.6, 0.16], [m - 0.42, 8.55, 0.13], [m + 0.42, 8.55, 0.13]]) { f.disc(u, z, r, 0.435, TRIM, 8); f.disc(u, z, r * 0.5, 0.45, "#8f9191", 6); } for (const s of [-1, 1]) f.bar(m + s * 0.55, 8.46, m + s * 0.95, 8.42, 0.07, 0.435, TRIM, { step: 1 }); }
  // The roof's foot with its gutters
  for (const [u0, u1] of [[-0.12, 4.36], [8.86, W + 0.12]]) f.box(u0, u1, 8.4, 8.54, 0.5, DARK, { back: 0.32 }); h.box(-0.1, W + 0.1, 8.4, 8.54, 0.5, DARK, { back: 0.32 });

  // Three dormers side by side, the middle one with a hipped roof, and one at the back
  /** A flat dormer with slates on its sides, from its wall at y to where it meets the roof. */
  const flat = (x0, x1, y, end, near) => { const [a, c] = [Math.min(y, end), Math.max(y, end)], s = y < end ? -1 : 1; block(x0, x1, a, c, 8.42, 10.66, WALL); for (const x of near) block(x - 0.03, x + 0.03, s < 0 ? a + 0.12 : a, s < 0 ? c : c - 0.12, 8.6, 10.55, SLATE); const over = (o, z0, z1, color, more) => block(x0 - (near.includes(x0) ? o : 0), x1 + (near.includes(x1) ? o : 0), s < 0 ? a - o : a, s < 0 ? c : c + o, z0, z1, color, more); over(0.1, 10.5, 10.62, TRIM); over(0.24, 10.6, 10.74, TRIM); over(0.34, 10.72, 10.86, DARK, { roofColor: "#9da0a0" }); };
  flat(0.9, 4.46, 0.68, 3.1, [0.9]); flat(8.6, 12.02, 0.68, 3.1, [12.02]); flat(0.9, 6.2, 9.22, 6.8, [0.9, 6.2]);
  const dorm = (f, u, w, z0, z1) => { f.box(u - w / 2 - 0.02, u + w / 2 + 0.02, z0, z1 + 0.04, 0.012, "#8a8c8c"); f.win(u, w, z0, z1, { bar: 0.33, d: 0.03, pane: GL }); f.box(u - w / 2 - 0.1, u + w / 2 + 0.16, z0 - 0.1, z0, 0.12, TRIM); };
  dorm(wall([0.9, 0.68], [4.46, 0.68]), 1.75, 0.92, 9.14, 10.46); dorm(wall([8.6, 0.68], [12.02, 0.68]), 2.3, 0.84, 9.14, 10.46); { const k = wall([6.2, 9.22], [0.9, 9.22]); dorm(k, 1.4, 0.95, 9.14, 10.44); dorm(k, 3.9, 0.95, 9.14, 10.44); }
  { const x0 = 4.45, x1 = 8.65, e = 11.06; block(x0, x1, 0, 4, 8.4, 10.8, WALL); block(x0 - 0.1, x1 + 0.1, -0.1, 3.6, 10.62, 10.76, TRIM); block(x0 - 0.24, x1 + 0.24, -0.24, 3.6, 10.74, 10.94, TRIM); const L = [x0 - 0.36, -0.36, e], R = [x1 + 0.36, -0.36, e], P = [6.55, 2.1, 13.12], Q = [6.55, 4.95, 13.12]; facet([L, R, P], 10.92, DARK, TILE); facet([L, P, Q, [x0 - 0.36, 4.95, e]], 10.92, DARK, TILE); facet([P, R, [x1 + 0.36, 4.95, e], Q], 10.92, DARK, TILE);
    const m = wall([x0, 0], [x1, 0]); for (const u of [0, m.long - 0.5]) m.box(u, u + 0.5, 8.5, 10.62, 0.04, TRIM); m.box(0, m.long, 9.0, 9.05, 0.06, TRIM); dorm(m, 2.08, 1.0, 9.28, 10.5); for (const z of [9.45, 9.6]) m.box(1.5, 2.66, z, z + 0.03, 0.12, LIGHT, { back: 0.09 }); const k = wall([x0, 0.68], [x0, 0]); k.box(0.06, 0.52, 9.26, 10.14, 0.03, TRIM); k.box(0.12, 0.46, 9.34, 10.06, 0.045, GL, { windows: "glass" }); }

  // The gable: a white edge, rough stones in steps below it, and three windows on one ledge
  const mid = D / 2, edge = (z) => (13.1 - z) / 0.883; for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const z = 8.42 + i * 0.32, out = edge(z + 0.32) - 0.06, inn = Math.max(0, edge(z) - 1.25); g.box(s < 0 ? mid - out : mid + inn, s < 0 ? mid - inn : mid + out, z, z + 0.3, 0.05, ROUGH); }
  g.verge([[-0.35, 8.42], [mid, 13.1], [D + 0.35, 8.42]], 0.18, LIGHT, TILE, { step: 0.16, thick: 0.3 }); g.box(mid - 0.95, mid + 0.95, 11.94, 12.18, 0.055, ROUGH); g.box(mid - 0.95, mid + 0.95, 12.18, 12.26, 0.1, LIGHT); g.triangle(mid - 0.72, mid + 0.72, 12.26, 12.92, 0.05, "#989a99"); for (const [u, z, r] of [[0, 12.62, 0.13], [-0.27, 12.4, 0.1], [0.27, 12.4, 0.1], [0, 12.38, 0.08]]) g.disc(mid + u, z, r, 0.075, LIGHT, 7);
  g.disc(mid, 11.38, 0.3, 0.05, LIGHT, 12); g.disc(mid, 11.38, 0.19, 0.065, WALL, 10); for (const s of [-1, 1]) g.box(mid + s * 0.27 - 0.07, mid + s * 0.27 + 0.07, 11.33, 11.43, 0.08, LIGHT);
  g.box(1.35, 8.55, 8.9, 9.0, 0.06, TRIM); g.box(2.85, 6.95, 8.98, 9.08, 0.14, LIGHT); for (const [u, kind] of [[3.6, 1], [4.98, 2], [6.4, 0]]) { const w = 0.72; g.box(u - w / 2 - 0.18, u + w / 2 + 0.18, 9.06, 10.62, 0.06, TRIM); g.box(u - w / 2 - 0.2, u + w / 2 + 0.2, 10.6, 10.67, 0.1, LIGHT); if (kind === 1) g.box(u - w / 2, u + w / 2, 9.08, 10.44, 0.075, "#989a9a"); else g.win(u, w, 9.08, 10.44, { cols: 1, d: 0.075, pane: kind ? GL : "#8d9294" }); if (kind === 2) { g.box(u - 0.5, u + 0.5, 10.66, 10.86, 0.06, TRIM); g.box(u - 0.64, u + 0.64, 10.84, 10.95, 0.16, LIGHT); } }
  upper(g, 2.12, 0.92, { z0: 4.95, blind: true }); upper(g, 4.92, 0.92, { z0: 4.95 }); upper(g, 7.68, 0.95, { blind: true }); g.box(6.95, 8.42, 5.4, 5.54, 0.14, TRIM); lower(g, 7.68, 0.9, 0.55); for (const u of [7.68]) cellar(g, u);

  // The arcade with its stairs to both sides, and the balcony on top
  const X = -1.49, y0 = 3.03, y1 = 7.27, a = wall([X, y1], [X, y0]), s0 = wall([X, y0], [0, y0]), s1 = wall([0, y1], [X, y1]), COLUMN = "#c6c6c3", k = { back: -0.28 };
  /** An open arch: the wall over it falls from its top to the two sides. */
  const over = (f, u0, u1) => { const m = (u0 + u1) / 2, r = (u1 - u0) / 2, n = 18, up = (u, r) => 3.62 + r * Math.sqrt(Math.max(0, 1 - ((u - m) / r) ** 2)); for (let i = 0; i < n; i++) { const [p, q] = [i, i + 1].map((j) => m - r * Math.cos((Math.PI * j) / n)), low = (up(p, r) + up(q, r)) / 2 + 0.02; f.box(p, q, low, 4.58, 0, "#a2a29e", k); f.lean(p, q, low, up(p, r + 0.13), up(q, r + 0.13), 0.03, LIGHT, { back: 0 }); } for (const s of [-1, 1]) { const [u, v] = [m + s * r, m + s * (r + 0.12)]; f.lean(Math.min(u, v), Math.max(u, v), 3.62, s < 0 ? 3.68 : up(u, r + 0.13), s < 0 ? up(u, r + 0.13) : 3.68, 0.03, LIGHT, { back: 0 }); } f.box(m - 0.09, m + 0.09, 4.14, 4.42, 0.07, LIGHT); };
  const column = (x, y) => { const box = (r, z0, z1, color) => block(x - r, x + r, y - r, y + r, z0, z1, color); box(0.21, 0, 1.08, FOOT); box(0.25, 1.06, 1.2, LEDGE); box(0.14, 1.2, 3.42, COLUMN); box(0.17, 1.2, 1.29, COLUMN); box(0.17, 3.36, 3.44, LIGHT); box(0.21, 3.44, 3.54, LIGHT); box(0.25, 3.52, 3.64, LIGHT); box(0.14, 3.62, 4.58, "#a2a29e"); const e = wall([x - 0.14, y + 0.14], [x - 0.14, y - 0.14]), t = wall([x - 0.14, y - 0.14], [x + 0.14, y - 0.14]); for (const v of [e, t]) for (const u of [0.06, 0.14, 0.22]) v.box(u - 0.018, u + 0.018, 1.36, 3.3, 0.01, "#a3a39f"); };
  const ys = [y1 - 0.14, y1 - 1.42, y1 - 2.76, y0 + 0.14]; for (const y of ys) column(X + 0.14, y); column(-0.1, y0 + 0.14); block(-0.12, 0, y1 - 0.28, y1, 0, 4.58, ROUGH); for (const [p, q] of [[0.28, 1.28], [1.56, 2.62], [2.9, 3.96]]) over(a, p, q); over(s0, 0.28, 1.25); over(s1, 0.12, 1.21);
  block(X - 0.05, 0, y0 - 0.05, y1 + 0.05, 4.56, 4.66, LIGHT); block(X - 0.02, 0, y0 - 0.02, y1 + 0.02, 4.64, 4.92, TRIM); block(X - 0.08, 0, y0 - 0.08, y1 + 0.08, 4.88, 4.95, LIGHT, { roofColor: "#8d8f8e" });
  for (const f of [a, s0, s1]) { const o = { back: -0.05 }; f.box(0.02, f.long - 0.02, 5.02, 5.66, -0.02, "#dcdcda", o); f.box(0, f.long, 5.72, 5.77, 0.0, LIGHT, o); f.dentils(0, f.long, 4.95, 5.74, LIGHT, { step: 0.2, w: 0.03, d: 0.012 }); } for (const [f, u] of [[a, 0.6], [a, 3.2], [s0, 0.75]]) { f.box(u - 0.38, u + 0.38, 5.66, 5.84, 0.2, "#4d5052", { back: 0.03 }); f.box(u - 0.4, u + 0.4, 5.84, 6.02, 0.2, "#77793f", { back: 0.02 }); f.box(u - 0.24, u + 0.26, 6.0, 6.22, 0.17, "#8a7f4c", { back: 0.05 }); }
  block(X + 0.3, 0, ys[2], ys[1], 0, 1.2, "#83857f"); for (let i = 0; i < 5; i++) { const t = i * 0.27, z = 1.0 - i * 0.2; block(X + 0.3, 0, ys[2] - 0.17 - t - 0.27, ys[2] - t, 0, z, i % 2 ? "#96917f" : "#8b8676"); block(X + 0.3, 0, ys[1] + t, ys[1] + 0.17 + t + 0.27, 0, z, i % 2 ? "#96917f" : "#8b8676"); }
  { const o = { back: -0.26 }, P = 1.45, Q = 2.76; a.box(P, Q, 1.2, 1.9, -0.06, LOW, o); a.box(P, Q, 1.88, 1.98, -0.02, TRIM, { back: -0.3 }); a.box(P, Q, 0, 1.08, -0.04, "#73756f", o); a.box(1.82, 2.46, 0.14, 0.66, -0.025, "#4d4a40", o); a.box(P, Q, 1.06, 1.2, 0, LEDGE, o); a.lean(0.2, P, 0, 1.22, 1.84, -0.06, LOW, o); a.lean(0.2, P, 0, 0.3, 0.95, -0.03, "#73756f", o); a.lean(Q, 4.05, 0, 1.84, 1.22, -0.06, LOW, o); a.lean(Q, 4.05, 0, 0.95, 0.3, -0.03, "#73756f", o); a.bar(0.2, 1.25, P, 1.86, 0.09, 0.0, TRIM, { step: 0.12, back: -0.3 }); a.bar(Q, 1.86, 4.05, 1.25, 0.09, 0.0, TRIM, { step: 0.12, back: -0.3 }); }
  g.box(4.2, 5.4, 1.2, 3.7, 0.03, LEDGE); g.door(4.8, 1.0, 1.2, 3.55, "#565a5b", { d: 0.045, over: 0.6, panel: "#606465" }); lower(g, 3.42, 0.8);
  // The back and the west side are on no photo
  for (const u of [2, 4.8, 8, 10.9]) { h.box(u - 0.62, u + 0.62, 5.5, 7.6, 0.04, TRIM); h.win(u, 0.92, 5.55, 7.45, { bar: 0.27, d: 0.055, pane: GL }); h.box(u - 0.62, u + 0.62, 5.42, 5.54, 0.13, TRIM); h.win(u, 0.92, 2.03, 3.9, { bar: 0.27, d: 0.03, pane: GL }); h.box(u - 0.62, u + 0.62, 1.9, 2.02, 0.13, TRIM); } for (const u of [3.2, 6.7]) { w.win(u, 0.92, 5.55, 7.45, { bar: 0.27, d: 0.03, pane: GL }); w.box(u - 0.6, u + 0.6, 5.42, 5.54, 0.13, TRIM); w.win(u, 0.92, 2.03, 3.9, { bar: 0.27, d: 0.03, pane: GL }); w.box(u - 0.6, u + 0.6, 1.9, 2.02, 0.13, TRIM); } w.win(mid, 0.8, 9.2, 10.5, { d: 0.03, pane: GL });
  return {
    id: "w346630632", zero: 92.18, name: "Wallstraße 15", shapeSources: sources(346630632, "Wallstraße 15, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The street side and the gable with the arcade follow one photo. The back, the west side, the back dormer's length and what stands behind the columns are estimated. The flat annex on the left of the photo is a building of its own on the map and isn't drawn here.`, sections: b.out,
  };
}

/** Wallstraße 18: a pale pink corner house with trim in old rose, shells over its upper windows, a frieze with scrolls and dormers in slate under red tiles. */
export function wallstrasse_18() {
  const b = house(440796.782, 5742148.875, -22.36), { add, facet, wall } = b;
  const WALL = "#e6dada", SHADY = "#dccfce", ROSE = "#c19c99", DEEP = "#a98481", GROOVE = "#a89c9b", RED = "#8f4b42", CUT = "#6f3831", TILE = "#ae6c52", SLATE = "#474c50", SHELL = "#ddd3cf", GUTTER = "#474a48", GL = "#59605f", WHITE = "#ecebe6";
  const A = [0, 0], B = [14.84, 0], C = [16.85, 3.01], D = [12.07, 14.57], H = [8.02, 12.95], I = [7.33, 14.54], J = [3.7, 13.09], K = [4.41, 11.31], L = [3.82, 10.4], M = [0.11, 10.4];
  // The walls, with the recess of the front door
  add([A, [4.25, 0], [4.25, 0.7], [5.5, 0.7], [5.5, 0], B, C, D, H, I, J, K, L, M], 0, 4.02, WALL); add([A, B, C, D, H, I, J, K, L, M], 4.02, 8.92, WALL); add([H, I, J, K], 8.9, 9.3, WALL);
  const f = wall(A, B), c = wall(B, C), e = wall(C, D), g = wall(D, H), h = wall(H, I), i = wall(I, J), j = wall(J, K), k = wall(K, L), l = wall(L, M), n = wall(M, A);
  // The roof: a slope to each street with a hip over the corner, the back, and the lower roof of the bay with the stairs
  const z0 = 8.98, z1 = 13.9, low = 8.88, P = [10.2, 5, z1], Q = [9.2, 7.6, z1], R = [3.6, 5.2, z1], S = [0, 5.2, z1], b1 = [15.13, -0.55, z0], c1 = [17.47, 2.95, z0], d1 = [12.37, 15.28, z0];
  facet([[0, -0.55, z0], b1, P, S], low, WALL, TILE); facet([b1, c1, P], low, GUTTER, TILE); facet([c1, d1, Q, P], low, GUTTER, TILE); facet([Q, d1, [4.1, 11.97, z0], [3.5, 10.8, z0], R], low, GUTTER, shade(TILE, -14)); facet([[0, 10.8, 9.0], [3.9, 10.8, 9.0], [3.6, 5.2, z1], S], low, WALL, shade(TILE, -14)); add([[3.6, 5.2], [10.2, 5], [9.2, 7.6]], 13.5, 13.88, TILE); facet([[3.6, 5.2, z1], [3.9, 10.8, 9.84], [2.6, 10.8, 9.0]], low, SHADY, shade(TILE, -14));
  { const p = [7.58, 15.13, 9.35], q = [3.12, 13.34, 9.35], u = [7.61, 10.73, 11.1], v = [5.56, 9.92, 11.1]; facet([p, q, v, u], 9.24, GUTTER, shade(TILE, -10)); facet([[8.42, 13.15, 9.35], p, u], 9.24, GUTTER, shade(TILE, -8)); facet([q, [3.97, 11.15, 9.35], v], 9.24, GUTTER, shade(TILE, -12)); }

  /** A strip along a wall that goes around its corners. `a` and `c` say how sharply it turns there. */
  const strip = (f, z0, z1, d, color, a = 0, c = 0, more) => f.box(-a * d, f.long + c * d, z0, z1, d, color, more), T = 0.535;
  const around = (f, a, c, street = true) => {
    strip(f, 7.88, 8.02, 0.03, ROSE, a, c); strip(f, 8.52, 8.66, 0.2, ROSE, a, c); strip(f, 8.64, 8.78, 0.36, shade(ROSE, -10), a, c); strip(f, 8.76, 8.9, 0.5, ROSE, a, c); strip(f, 8.88, 9.04, 0.64, GUTTER, a, c, { back: 0.44 });
    if (!street) return; strip(f, 5.5, 5.64, 0.03, ROSE, a, c); strip(f, 4.48, 4.62, 0.07, ROSE, a, c); strip(f, 4.6, 4.72, 0.15, DEEP, a, c); strip(f, 4.7, 4.82, 0.24, ROSE, a, c);
  };
  around(f, 0, T); around(c, T, T); around(e, T, 1); around(g, 1, 0, false); for (const [z, d, t, color] of [[4.48, 0.07, 0.14, ROSE], [4.6, 0.15, 0.12, DEEP], [4.7, 0.24, 0.12, ROSE]]) g.box(-d, 0.7, z, z + t, d, color);
  /** The red foot and the grooves of the ground floor between u0 and u1. */
  const ground = (f, u0, u1) => { f.box(u0, u1, 0, 0.98, 0.06, RED); for (const z of [0.32, 0.65]) f.box(u0, u1, z, z + 0.04, 0.072, CUT); f.box(u0, u1, 0.96, 1.09, 0.13, shade(RED, 8)); for (let z = 1.25; z < 4.45; z += 0.31) f.box(u0, u1, z, z + 0.045, 0.014, GROOVE); };
  ground(f, 0, 4.25); ground(f, 5.5, f.long); for (const z of [4.04, 4.35]) f.box(4.25, 5.5, z, z + 0.045, 0.014, GROOVE); ground(c, 0, c.long); ground(e, 0, e.long); for (const f of [g, h, i, j, k, l]) { f.box(0, f.long, 0, 0.95, 0.05, RED); }

  /** An upper window: a rose frame, a ledge with a shell under a round arch, and scrolls under the sill. */
  const upper = (f, u, blind) => {
    f.box(u - 0.66, u + 0.66, 5.62, 7.88, 0.05, ROSE); f.box(u - 0.71, u + 0.71, 7.5, 7.9, 0.06, ROSE); for (const s of [-1, 1]) f.box(u + s * 0.6 - 0.11, u + s * 0.6 + 0.11, 5.62, 6.0, 0.075, ROSE); f.box(u - 0.725, u + 0.725, 7.9, 8.04, 0.17, ROSE);
    f.box(u - 0.52, u + 0.52, 5.64, 7.66, 0.062, DEEP); if (blind) f.box(u - 0.47, u + 0.47, 5.66, 7.6, 0.075, WALL); else f.win(u, 0.94, 5.68, 7.62, { bar: 0.27, d: 0.075, frame: WHITE, pane: GL });
    f.arch(u, 1.0, 8.02, 8.06, 8.54, 0.15, ROSE, { n: 8 }); f.arch(u, 0.76, 8.03, 8.06, 8.44, 0.165, SHELL, { n: 6 }); for (const t of [-1.0, 0, 1.0]) f.bar(u + Math.sin(t) * 0.08, 8.07 + Math.cos(t) * 0.06, u + Math.sin(t) * 0.32, 8.06 + Math.cos(t) * 0.3, 0.035, 0.18, DEEP, { step: 0.17 });
    f.box(u - 0.725, u + 0.725, 5.5, 5.65, 0.17, ROSE); for (const s of [-1, 1]) { f.box(u + s * 0.56 - 0.1, u + s * 0.56 + 0.1, 5.28, 5.4, 0.04, DEEP); f.box(u + s * 0.56 - 0.06, u + s * 0.56 + 0.06, 5.24, 5.44, 0.041, DEEP); f.box(u + s * 0.56 - 0.035, u + s * 0.56 + 0.035, 5.305, 5.375, 0.053, WALL); f.bar(u + s * 0.5, 5.42, u + s * 0.12, 5.45, 0.045, 0.035, DEEP, { step: 1 }); }
  };
  /** Wedge stones over a ground floor window, with a rose one in the middle. */
  const wedges = (f, u) => { f.box(u - 0.1, u + 0.1, 4.04, 4.38, 0.05, ROSE); for (const s of [-1, 1]) for (const [p, q] of [[0.27, 0.34], [0.56, 0.68]]) f.bar(u + s * p, 4.05, u + s * q, 4.36, 0.045, 0.02, GROOVE, { step: 0.4 }); };
  const lower = (f, u, kind = "plain") => {
    wedges(f, u); f.box(u - 0.72, u + 0.72, 1.64, 1.82, 0.17, ROSE); if (kind === "blind") return f.box(u - 0.5, u + 0.5, 1.84, 4.0, 0.028, SHADY);
    if (kind === "rose") { f.box(u - 0.57, u + 0.57, 1.82, 3.78, 0.035, ROSE); f.box(u - 0.68, u + 0.68, 3.76, 3.98, 0.1, ROSE); f.box(u - 0.7, u + 0.7, 3.95, 4.03, 0.15, DEEP); f.win(u, 1.0, 1.86, 3.72, { bar: 0.25, d: 0.05, frame: WHITE, pane: GL }); } else { f.box(u - 0.5, u + 0.5, 1.84, 4.0, 0.028, "#a79c9b"); f.win(u, 0.94, 1.88, 3.96, { bar: 0.32, d: 0.04, frame: WHITE, pane: GL }); }
  };
  const cellar = (f, u, w = 0.72) => { f.box(u - w / 2, u + w / 2, 0.1, 0.7, 0.08, "#37302e"); for (const s of [-1, 1]) f.box(u + s * w * 0.17 - 0.015, u + s * w * 0.17 + 0.015, 0.1, 0.7, 0.092, "#5a4c48"); };
  /** The brackets that carry the cornice, and scrolls of leaves between them. */
  const bracket = (f, u) => { f.box(u - 0.09, u + 0.09, 8.0, 8.36, 0.1, ROSE); f.box(u - 0.11, u + 0.11, 8.3, 8.48, 0.28, ROSE); f.box(u - 0.14, u + 0.14, 8.46, 8.54, 0.34, DEEP); };
  const scroll = (f, u0, u1) => { const m = (u0 + u1) / 2, r = Math.min(0.17, (u1 - u0) / 5); for (const s of [-1, 1]) { const u = m + s * (u1 - u0) * 0.27; f.disc(u, 8.25, r, 0.025, DEEP, 6); f.disc(u, 8.25, r * 0.7, 0.038, SHELL, 5); f.box(u - r * 0.3, u + r * 0.3, 8.25 - r * 0.3, 8.25 + r * 0.3, 0.05, DEEP); } f.bar(m - (u1 - u0) * 0.14, 8.36, m + (u1 - u0) * 0.14, 8.16, 0.05, 0.03, DEEP, { step: 0.1 }); };

  for (const u of [1.32, 2.77, 4.75, 6.8, 8.33, 11.33, 12.9]) upper(f, u); for (const u of [1.32, 2.77, 6.85, 8.35]) { lower(f, u); cellar(f, u); } for (const u of [11.4, 12.95]) { lower(f, u, "rose"); cellar(f, u); } wedges(f, 4.87); for (const u of [0.12, 0.58, 2.05, 3.51, 4.0, 5.5, 6.05, 7.57, 9.08, 10.58, 12.12, 13.65, 14.66]) bracket(f, u); scroll(f, 9.2, 10.45); scroll(f, 13.76, 14.55); f.pipe(9.85, 0, 8.6, "#d3c4c4", 0.1);
  { const d = wall([4.25, 0.7], [5.5, 0.7]); d.box(0, 1.25, 0, 4.02, 0.01, "#b8acab"); d.box(0.1, 1.15, 0, 3.98, 0.03, WHITE); d.box(0.2, 1.05, 3.12, 3.88, 0.05, GL, { windows: "glass" }); d.door(0.62, 0.95, 0.08, 2.9, "#e4e2dd", { d: 0.05, panel: "#d3d1cb" }); }
  // The corner itself, with one large window on each floor
  upper(c, 1.82); { const u = 1.82; c.box(u - 0.64, u + 0.64, 1.82, 3.78, 0.035, ROSE); c.box(u - 0.72, u + 0.72, 3.76, 3.98, 0.1, ROSE); c.box(u - 0.74, u + 0.74, 3.95, 4.04, 0.15, DEEP); c.win(u, 1.22, 1.86, 3.74, { cols: 3, bar: 0.24, d: 0.05, frame: WHITE, pane: GL }); c.box(u - 0.79, u + 0.79, 1.62, 1.82, 0.17, ROSE); c.box(u - 0.13, u + 0.13, 4.04, 4.38, 0.05, ROSE); cellar(c, u, 0.84); for (const v of [0.08, 1.16, 2.48, 3.54]) bracket(c, v); scroll(c, 0.2, 1.05); scroll(c, 2.6, 3.44); }
  for (const [u, blind] of [[1.83, 1], [3.38, 1], [6.22], [9.1], [10.65]]) upper(e, u, blind); for (const [u, kind] of [[1.85, "blind"], [3.4, "blind"], [6.35, "rose"], [9.12, "rose"], [10.7, "rose"]]) { lower(e, u, kind); cellar(e, u); } for (const u of [0.1, 1.08, 2.6, 4.13, 5.47, 6.97, 8.35, 9.87, 11.4, 12.4]) bracket(e, u); scroll(e, 0.2, 1.0); scroll(e, 4.24, 5.36); scroll(e, 7.08, 8.24); scroll(e, 11.5, 12.3); e.pipe(7.75, 0, 8.6, "#d3c4c4", 0.1);

  // The dormers: slate walls under small hipped roofs
  const dormer = (f, u) => {
    const at = (v, d, z) => [...f.at(u + v, d), z], around = (o, z0, z1, color) => add([f.at(u - 0.65 - o, o - 0.2), f.at(u + 0.65 + o, o - 0.2), f.at(u + 0.65 + o, -2.3), f.at(u - 0.65 - o, -2.3)], z0, z1, color); around(0, 9.1, 11.16, SLATE); around(0.12, 11.12, 11.26, "#a39b8f"); around(0.24, 11.24, 11.4, "#aca598");
    const [p, q, r, s] = [at(-0.94, 0.1, 11.44), at(0.94, 0.1, 11.44), at(0, -0.62, 11.98), at(0, -3.0, 11.98)]; facet([p, q, r], 11.34, "#8f877c", TILE); facet([p, r, s, at(-0.94, -3, 11.44)], 11.34, "#8f877c", TILE); facet([r, q, at(0.94, -3, 11.44), s], 11.34, "#8f877c", TILE);
    const w = wall(f.at(u - 0.65, -0.2), f.at(u + 0.65, -0.2)); w.box(0.2, 1.1, 9.5, 10.98, 0.012, "#2f3336"); w.win(0.65, 0.8, 9.66, 10.9, { d: 0.03, frame: WHITE, pane: GL });
  };
  for (const u of [3.2, 7.05, 11.25]) dormer(f, u); for (const u of [3.35, 8.75]) dormer(e, u);

  // The plain back with the bay of the stairs
  for (const u of [0.12, 2.2, g.long - 0.12]) bracket(g, u); const plain = (f, u, w, z0, z1, more) => { f.box(u - w / 2 - 0.02, u + w / 2 + 0.02, z0, z1 + 0.03, 0.012, "#b7a6a4"); f.win(u, w, z0, z1, { d: 0.025, frame: WHITE, pane: GL, ...more }); f.box(u - w / 2 - 0.09, u + w / 2 + 0.12, z0 - 0.15, z0, 0.11, ROSE); };
  for (const z of [3.95, 7.2]) { plain(i, 1.52, 0.94, z, z + (z < 5 ? 1.85 : 1.5), { bar: 0.32 }); plain(i, 3.33, 0.5, z < 5 ? 3.78 : 7.24, z < 5 ? 4.75 : 8.2, { cols: 1 }); } plain(i, 3.33, 0.5, 1.68, 2.62, { cols: 1 });
  h.box(0.28, 1.28, 0.1, 2.74, 0.062, "#b7a6a4"); h.door(0.84, 0.82, 0.12, 2.68, "#f0efec", { d: 0.078, leaves: 2, pane: "#4d5557", over: 0.62 }); h.box(0.2, 1.36, 0, 0.12, 0.35, "#a9a49b");
  plain(l, 2.68, 0.95, 5.75, 7.7, { bar: 0.4 }); l.box(2.2, 3.18, 2.08, 3.56, 0.03, "#e3e2df"); l.rows(2.2, 3.18, 2.08, 3.56, 0.3, "#bdbab6", { d: 0.042, high: 0.02 }); l.box(-0.4, l.long, 8.9, 9.05, 0.5, GUTTER, { back: 0.34 }); l.pipe(3.6, 0, 8.9, "#d3c4c4", 0.1); i.box(-0.4, i.long + 0.4, 9.22, 9.36, 0.52, GUTTER, { back: 0.4 });
  n.box(0, n.long, 4.6, 4.72, 0.03, SHADY);
  return {
    id: "w348380720", zero: 92.48, name: "Wallstraße 18", shapeSources: sources(348380720, "Wallstraße 18, 1, Oelde, Landkreis Warendorf.jpg", "Wallstraße 18, 3, Oelde, Landkreis Warendorf.jpg", "Oelde - Wallstraße 18.jpg"),
    notes: `${HEIGHTS} All three street walls and the back follow three photos. The recess behind the bay and the bare wall in the west are estimated. The scrolls, shells and brackets are simplified.`, sections: b.out,
  };
}
