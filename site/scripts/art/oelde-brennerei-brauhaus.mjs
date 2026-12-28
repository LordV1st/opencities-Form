// The white brewery of the Schwarze distillery in Oelde with its tower and chimney, the brick houses north of it, and the bridge with the name of the firm.
// Shapes and heights follow the state's 3D mesh and photos that were only looked at. The house stood in scaffolding then, so the ground floor of its gable and its side toward the courtyard are estimates.
import { chances } from "./oelde-rathaus-kit.mjs";
import { arc, arched, headOf, L, N, office, pen, rect, S, W } from "./oelde-brennerei-kit.mjs";

const { cos, max, min } = Math;
/** The roof of the white house from west to east, as [x at the gable, x at the tower, height]. Its ridge and its eastern side run away from the street a little. */
const PROFILE = [[-0.42, -0.42, 96.55], [0.1, 0.1, 96.95], [0.62, 0.62, 97.75], [1.1, 1.1, 98.75], [1.62, 1.62, 99.85], [2.2, 2.2, 100.45], [6.05, 6.95, 103.5], [9.7, 11.0, 100.75], [12.75, 14.75, 96.5]];
const Y0 = -0.35, Y1 = 23.5, lineAt = ([a, b], y) => a + ((b - a) * y) / 20;
/** The height of that roof over a spot, and where on its western side it reaches a height. */
const upAt = (x, y) => { let i = 0; while (i < PROFILE.length - 2 && x > lineAt(PROFILE[i + 1], y)) i++; const [p, q] = [PROFILE[i], PROFILE[i + 1]], [a, b] = [lineAt(p, y), lineAt(q, y)]; return p[2] + ((q[2] - p[2]) * (x - a)) / (b - a); };
const reach = (z, y) => { for (let i = 0; i < 6; i++) if (z <= PROFILE[i + 1][2]) { const [p, q] = [PROFILE[i], PROFILE[i + 1]], [a, b] = [lineAt(p, y), lineAt(q, y)]; return a + ((b - a) * (z - p[2])) / (q[2] - p[2]); } return lineAt(PROFILE[6], y); };

export function brewery(m, light, phone) { const P = pen(m, light, phone); house(P); tower(P); chimney(P); annex(P); bridge(P); }

const row = (list, w, z0, z1, o) => list.map((u) => ({ u0: u - w / 2, u1: u + w / 2, z0, z1, ...o }));
/** The curved outline of a dormer: [half its width, height above its foot] from the foot to the top. */
const BELL = [[1.55, 0], [1.5, 0.22], [1.28, 0.6], [1.08, 1.05], [0.98, 1.6], [0.9, 1.95], [0.66, 2.35], [0.34, 2.6]], TALL = [[2, 0], [1.92, 0.3], [1.62, 0.95], [1.38, 1.75], [1.22, 2.6], [1.12, 3.3], [0.95, 3.85], [0.62, 4.25], [0.3, 4.42]];

function house(P) {
  const c = chances(1826), dark = { frame: L.anthracite, reveal: L.white, sill: L.sill, deep: 0.2 }, foot = 88.5, street = P.wall(W, [0, Y1], [0, Y0]), at = (y) => Y1 - y;
  // Toward the street, four groups of three tall windows.
  P.facade(street, L.white, 0, street.long, foot, 96.6, [20.24, 15.2, 9, 3.03].flatMap((y) => row([-1.1, 0, 1.1].map((d) => at(y) + d), 0.62, 90.1, 94.3, { ...dark, cols: 1, rows: [91.15, 92.2, 93.25], room: office(c, { share: 0 }) })));
  if (!P.light) { street.box(L.base, 0, street.long, foot, 89.35, 0, 0.04, { skip: "lrb" }); street.sweep(L.trim, [[-0.1, 96.1], [at(17.25), 96.1]], [[0, 0], [0.05, 0.08], [0.2, 0.12], [0.36, 0.34], [0.4, 0.34]]); street.sweep(L.trim, [[at(13.35), 96.1], [street.long + 0.1, 96.1]], [[0, 0], [0.05, 0.08], [0.2, 0.12], [0.36, 0.34], [0.4, 0.34]]); }

  // The gable toward the hall.
  const [a, b] = [[0, Y0], [12.55, -1.2]], south = P.wall(W, a, b), tilt = south.long / 12.55, edge = [...PROFILE].map(([x, , z]) => [(max(0, min(12.55, x)) + 0) * tilt, z + 0.22]), windows = [...row([3.55, 6.2, 8.85], 1.0, 98.75, 100.4, { ...dark, rows: [99.85] }), ...row([6.2, 8.85], 1.0, 96.55, 98.05, { ...dark, rows: [97.55] }), ...row([6.2, 8.85], 1.0, 90.4, 94.5, { ...dark, rows: [91.4, 92.4, 93.45] })].map((q) => ({ ...q, room: office(c) })), eye = arc(6.05, 102.2, 1, 0, 360, P.plain ? 10 : 24).slice(0, -1).map(([u, z]) => [6.05 + (u - 6.05) * 0.62, 102.2 + (z - 102.2) * 0.36]);
  const doors = [10.35, 11.95, 88.85, 91.6], open = P.light ? [] : [...windows.map((q) => rect(q.u0, q.u1, q.z0, q.z1)).filter((r) => r[0][1] > 96), eye];
  south.field(L.white, 0, south.long, foot, 96.5, { holes: P.light ? [] : [...windows.filter((q) => q.z0 < 96).map((q) => [q.u0, q.u1, q.z0, q.z1]), doors] });
  south.sheet(L.white, [[0, 96.5], [south.long, 96.5], ...[...edge].reverse()], 0, { holes: open });
  for (const q of windows) P.window(south, q);
  if (!P.light) {
    P.room(south, eye, -0.16, { kind: 3, seed: 4 }); south.solid(L.white, eye, -0.16, 0, { front: false }); south.solid(L.anthracite, eye, -0.16, -0.1, { holes: [eye.map(([u, z]) => [6.05 + (u - 6.05) * 0.87, 102.2 + (z - 102.2) * 0.78])] }); south.box(L.anthracite, 6.03, 6.07, 101.87, 102.53, -0.15, -0.1, { skip: "tb" });
    P.door(south, ...doors, { look: L.anthracite, leaves: 2, glass: 89.05, over: 0.45, room: office(c, { share: 0 }) }); south.box(L.zinc, 10.1, 12.2, 91.75, 91.83, 0, 1.1); south.box(L.concrete, 10.1, 12.2, foot, 88.83, 0, 1.2, { skip: "b" }); P.sign(south, "plaque", 9.55, 10.0, 90.2, 90.55, 0.03); south.box(L.steel, 9.54, 10.01, 90.19, 90.56, 0, 0.02);
    // The gable stands above the roof, with a copper edge.
    for (let i = 0; i + 1 < edge.length; i++) { const [p, q] = [edge[i], edge[i + 1]]; south.bar(L.bronze, p, q, 0.05, -0.36, 0.05); if (p[0] < q[0]) P.quad(L.white, [south.at(p[0], -0.36, p[1] - 0.3), south.at(p[0], -0.36, p[1]), south.at(q[0], -0.36, q[1]), south.at(q[0], -0.36, q[1] - 0.3)]); }
  }
  const north = P.wall(W, [lineAt(PROFILE[8], Y1) - 0.2, Y1], [0, Y1]); north.sheet(L.white, [[0, 96], [north.long, 96], ...PROFILE.map(([x, y, z]) => [north.long - max(0, min(north.long, lineAt([x, y], Y1))), z + 0.1])]);

  // The roof: dark tiles on the steep sides, and brown ones above. Its edge follows the gable, which stands at a slant.
  const front = (p) => [p[0], Y0 - (0.85 * max(0, p[0])) / 12.55 - 0.06];
  for (let i = 0; i + 1 < PROFILE.length; i++) { const [p, q] = [PROFILE[i], PROFILE[i + 1]], ring = [front(p), front(q), [lineAt(q, Y1), Y1], [lineAt(p, Y1), Y1]], look = i === 5 || i === 6 ? L.red : L.brown; P.plate(W, { ...look, size: [2.4, 2.04 * cos(Math.atan2(Math.abs(q[2] - p[2]), q[0] - p[0]))] }, ring, upAt, { along: [i < 6 ? -1 : 1, 0], step: 2.4 }); }
  P.ridge(W, [lineAt(PROFILE[6], 0), Y0 + 0.3, 103.52], [lineAt(PROFILE[6], 17.5), 17.5, 103.52]);
  if (!P.light) { const e = PROFILE[8]; P.gutter(W, [-0.5, Y0, 96.48], [-0.5, 13.3, 96.48], { look: L.bronze }); P.gutter(W, [-0.5, 17.3, 96.48], [-0.5, Y1, 96.48], { look: L.bronze }); P.gutter(W, [lineAt(e, -1) + 0.05, -1.1, 96.42], [lineAt(e, 16.4) + 0.05, 16.4, 96.42], { look: L.bronze }); for (const y of [0.1, Y1 - 0.2]) P.pipe(W, [[-0.5, y, 96.4], [-0.09, y, 95.95], [-0.09, y, 88.9]], { look: L.bronze }); }

  for (const [y, shape, z] of [[20.2, BELL, 97.25], [15.32, TALL, 97], [8.93, BELL, 97.25], [3.1, BELL, 97.25]]) dormer(P, y, shape, z, dark, c);

  // Toward the courtyard: a lean-to with a flat roof, and windows above it.
  const from = [12.55, -1.2], to = [14.3, 16.3], yard = P.wall(W, from, to), lean = P.wall(W, [13.6, 1.5], [14.95, 14.8]);
  P.facade(yard, L.white, 0, yard.long, foot, 96.5, row([1.35], 0.62, 90.4, 94.3, { ...dark, cols: 1, rows: [91.4, 92.4, 93.4], room: office(c) }));
  P.facade(lean, L.white, 0, lean.long, foot, 95, [1.6, 4.4, 7.2, 10, 12].flatMap((u) => row([u - 0.42, u + 0.42], 0.62, 90.1, 93.9, { ...dark, cols: 1, rows: [91.1, 92.05, 93], room: office(c, { share: 0 }) })));
  const ring = [[12.75, 1.5], [13.6, 1.5], [14.95, 14.8], [14.1, 14.8]]; P.wall(W, ring[0], ring[1]).pane(L.white, 0, 0.85, foot, 95); P.wall(W, ring[2], ring[3]).pane(L.white, 0, 0.85, foot, 95); P.flat(W, L.felt, ring, 95.02, { edge: L.bronze });
}
/** A dormer with a curved white front. Its cover follows that curve back into the roof. */
function dormer(P, y, shape, z, dark, c) {
  const tall = shape === TALL, d = tall ? 0.025 : 0.06, f = P.wall(W, [-0.03, y + 2], [-0.03, y - 2]), half = P.phone ? shape.filter((_, i) => i % 2 === 0) : shape, left = half.map(([w, h]) => [2 - w, z + h]), ring = [...left, ...half.map(([w, h]) => [2 + w, z + h]).reverse()].reverse(), panes = tall ? [{ u0: 1.52, u1: 2.48, z0: 95.75, z1: 97.65 }, { u0: 1.52, u1: 2.48, z0: 98.15, z1: 100.2 }] : [{ u0: 1.56, u1: 2.44, z0: z + 0.55, z1: z + 1.72 }];
  const holes = P.light ? [] : panes.map((q) => rect(q.u0, q.u1, max(q.z0, z + 0.001), q.z1));
  f.sheet(L.white, ring, d, { holes });
  if (tall) f.field(L.white, 0, 4, 95.4, z, { d, holes: P.light ? [] : [[1.52, 2.48, 95.75, z]] });
  for (const q of panes) P.window(f, { ...dark, ...q, d, rows: [q.z1 - 0.5], room: office(c, { share: 0 }) });
  if (P.light) return;
  // The cover: from each piece of the curve straight back to the roof.
  const over = [...left, ...[...left].reverse().map(([u, h]) => [4 - u, h])];
  for (let i = 0; i + 1 < over.length; i++) { const [p, q] = [over[i], over[i + 1]], back = ([u, h]) => -(reach(h, y + 2 - u) + 0.03) - 0.05; P.quad(L.cover, [f.at(p[0], d + 0.12, p[1] + 0.05), f.at(q[0], d + 0.12, q[1] + 0.05), f.at(q[0], back(q), q[1] + 0.05), f.at(p[0], back(p), p[1] + 0.05)]); f.bar(L.bronze, p, q, 0.07, d - 0.02, d + 0.12); }
  if (tall) { f.boss(L.black2, [2, z + 3.72], [[0.19, d], [0.19, d + 0.03], [0, d + 0.04]], { sides: P.phone ? 8 : 16 }); if (!P.phone) f.box(L.iron, 1.95, 2.05, z + 4.05, z + 4.15, d, d + 0.75); }
}

function tower(P) {
  const c = chances(9), ring = [[-2.05, 18.25], [2.45, 18.25], [2.45, 24.25], [-2.05, 24.25]], three = (u, z0, z1) => row([u - 0.75, u, u + 0.75], 0.42, z0, z1, { frame: L.anthracite, reveal: L.white, sill: L.sill, cols: 1, rows: [z1 - 0.4], deep: 0.14, room: office(c, { share: 0 }) });
  P.walls(N, L.white, ring, 95, 107.75, { sides: { 0: three(2.25, 105.55, 106.85), 2: three(2.25, 105.55, 106.85), 3: three(3, 105.55, 106.85) } });
  const [x0, x1, y0, y1] = [-2.42, 2.82, 17.88, 24.62], [mx, my, top] = [0.2, 21.25, 110.6], low = 107.72;
  // A slate roof with four sides that flares a little at its foot.
  const inner = 0.62, z1 = 108.55, foot = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], waist = foot.map(([x, y]) => [mx + (x - mx) * (1 - inner / 2.62), my + (y - my) * (1 - inner / 3.37)]);
  foot.forEach((p, i) => { const j = (i + 1) % 4, q = foot[j], [v, w] = [waist[i], waist[j]]; P.quad(L.slate, [N([...p, low]), N([...q, low]), N([...w, z1]), N([...v, z1])]); P.tri(L.slate, [N([...v, z1]), N([...w, z1]), N([mx, my, top])]); if (!P.light) { P.rod(N, L.zinc, [[...p, low + 0.02], [...v, z1 + 0.02], [mx, my, top]], 0.05, { sides: 5 }); P.gutter(N, [...p, low - 0.05], [...q, low - 0.05]); } });
  if (P.light) return;
  P.plate(N, L.paint, foot, low - 0.02, { down: true }); P.turned(N, L.zinc, [mx, my], [[0.12, top - 0.1], [0.1, top + 0.15], [0.03, top + 0.2], [0.02, top + 0.9], [0, top + 0.92]], { sides: 8 });
}

function chimney(P) {
  const sides = P.light ? 8 : P.phone ? 14 : 28, [x, y] = [11.83, 8.75], at = (z) => 0.74 - (z - 96) * 0.0095;
  if (P.light) return P.turned(W, L.shaft, [x, y], [[0.74, 96], [0.6, 111.8], [0, 111.8]], { sides });
  // The shaft, its wider head, and iron bands against cracks.
  P.drum(W, L.shaft, [x, y], [[at(96), 96], [at(101), 101], [at(106), 106], [at(110.5), 110.5], [0.68, 110.62], [0.68, 110.95], [0.75, 111.07], [0.75, 111.5], [0.64, 111.62], [0.62, 111.85]], { sides });
  P.turned(W, L.black2, [x, y], [[0.62, 111.85], [0.45, 111.85], [0.45, 111.4], [0, 111.4]], { sides: P.phone ? 10 : 20 });
  if (!P.phone) for (const z of [98.4, 100.8, 103.2, 105.6, 108, 109.8]) P.turned(W, L.iron, [x, y], [[at(z), z - 0.04], [at(z) + 0.012, z - 0.04], [at(z) + 0.012, z + 0.04], [at(z), z + 0.04]], { sides: 28 });
  P.turned(W, L.bronze, [x, y], [[1, 97.1], [0.78, 97.9], [0.74, 97.95]], { sides: P.phone ? 8 : 16 });
  if (!P.phone) P.rod(W, L.steel, [[x + 0.6, y + 0.45, 97], [x + 0.45, y + 0.4, 112.6]], 0.012, { sides: 4 });
}

/** The brick houses in the north: a new front with narrow windows, and behind it the old house with orange tiles. */
function annex(P) {
  const c = chances(66), foot = 88.5, dark = { frame: L.anthracite, reveal: L.brick, deep: 0.2, cols: 1 }, ring = [[0.04, Y1], [4.2, Y1], [5.3, 28.9], [0.04, 28.9]];
  P.walls(W, L.brick, ring, foot, 96.2, { skip: [0, 1], sides: { 3: row([1.1, 2.6, 4.1], 0.62, 90.1, 94.6, { ...dark, rows: [91.2, 92.3, 93.45], room: office(c, { share: 0 }) }) } }); P.flat(W, L.felt, ring, 96.3, { edge: L.bronze });
  const [w, e, y0, y1] = [-2.3, 7.85, 24.2, 31.55], mid = 2.85, top = 102, up = (x) => top - Math.abs(x - mid) * (x > mid ? 0.655 : 0.665), front = P.wall(N, [e, y1], [w, y1]), at = (x) => e - x, old = { frame: L.paint, reveal: L.brick, sill: L.concrete, deep: 0.14, cols: 2 }, axes = [[6, 0.75], [4.1, 0.95], [1.7, 0.95], [-0.1, 0.75]], floors = [[90, 91.6], [92.4, 94.4], [96, 97.6]];
  const windows = floors.flatMap(([z0, z1]) => axes.flatMap(([x, wide]) => row([at(x)], wide, z0, z1, { ...old, zs: z1 - 0.12, rows: [z1 - 0.55], room: office(c) }))), eave = up(w) - 0.1, eye = arc(at(3), 99.9, 0.36, 0, 360, P.plain ? 8 : 18).slice(0, -1);
  P.facade(front, L.brick, 0, front.long, 87.8, eave, windows); front.sheet(L.brick, [[0, eave], [front.long, eave], [at(mid), top - 0.1]], 0, { holes: P.light ? [] : [eye] });
  P.walls(N, L.brick, [[w, y0], [e, y0], [e, y1], [w, y1]], 87.8, eave, { skip: [0, 2], sides: { 1: row([5.4], 0.9, 92.4, 94.2, { ...old, room: office(c) }) } });
  if (!P.light) {
    P.room(front, eye, -0.14, { kind: 3, seed: 8 }); front.solid(L.brick, eye, -0.14, 0, { front: false }); front.solid(L.dark, arc(at(3), 99.9, 0.52, 0, 360, 18).slice(0, -1), 0, 0.03, { holes: [eye] }); front.box(L.paint, at(3) - 0.02, at(3) + 0.02, 99.55, 100.25, -0.13, -0.09, { skip: "tb" }); front.box(L.paint, at(3) - 0.35, at(3) + 0.35, 99.88, 99.92, -0.13, -0.09, { skip: "lr" });
    for (const q of windows) { const { r, mid: h, a } = headOf(q.u1 - q.u0, q.zs, q.z1), k = (q.u0 + q.u1) / 2; front.solid(L.light, [...arc(k, h, r + 0.24, 90 - a - 3, 90 + a + 3, 5), ...arc(k, h, r + 0.004, 90 + a + 3, 90 - a - 3, 5)], 0, 0.025); }
    for (const z of [92.05, 95.45]) front.box(L.dark, 0, front.long, z, z + 0.12, 0, 0.05, { skip: "lr" });
    P.gutter(N, [e + 0.42, y0, up(e + 0.35) - 0.1], [e + 0.42, y1 + 0.3, up(e + 0.35) - 0.1]); P.pipe(N, [[e + 0.42, y1 - 0.2, up(e + 0.35) - 0.12], [e + 0.1, y1 - 0.2, 98], [e + 0.1, y1 - 0.2, 88.6]]);
    P.turned(N, L.steel, [-3.35, 30.6], [[0.72, 88.6], [0.72, 97.6], [0.5, 98.05], [0.12, 98.2], [0, 98.2]], { sides: P.phone ? 10 : 24 });
    P.turned(N, L.steel, [-3.4, 32.75], [[0.9, 88.6], [0.9, 93.3], [0.7, 93.65], [0.2, 93.8], [0, 93.8]], { sides: P.phone ? 10 : 24 });
    // The low old shed between the new front and the tanks, with a hipped end.
    const [a, b, near, end, ridge, low, high] = [-8.25, -4.75, 29.3, 31.9, -6.45, 92.6, 95.4], hip = end - 1.6, [l, r] = [(high - low) / (ridge - a), (high - low) / (b - ridge)];
    P.walls(N, L.dark, rect(a, b, near, end), 88.3, low - 0.02, { skip: [0], sides: { 1: row([1.3], 0.9, 89, 91.1, { frame: L.anthracite, reveal: L.dark, deep: 0.12, cols: 1, room: office(c) }) } });
    P.slope(N, L.brown, [[ridge, near], [ridge, hip], [a - 0.15, end + 0.15], [a - 0.15, near]], (x) => low + (x - a) * l, [-1, 0], { open: [0, 1, 3] }); P.slope(N, L.brown, [[ridge, near], [b + 0.15, near], [b + 0.15, end + 0.15], [ridge, hip]], (x) => low + (b - x) * r, [1, 0], { open: [0, 2, 3] });
    P.slope(N, L.brown, [[a - 0.15, end + 0.15], [ridge, hip], [b + 0.15, end + 0.15]], (_, y) => low + ((end - y) * (high - low)) / 1.6, [0, 1], { open: [0, 1] }); P.ridge(N, [ridge, near, high + 0.02], [ridge, hip, high + 0.02]);
  }
  P.slope(N, L.orange, [[mid, y0 - 1.8], [mid, y1 + 0.3], [w - 0.35, y1 + 0.3], [w - 0.35, y0]], up, [-1, 0], { open: [0, 3], step: 2.2 }); P.slope(N, L.orange, [[mid, y0 - 1.8], [e + 0.35, y0 - 1.8], [e + 0.35, y1 + 0.3], [mid, y1 + 0.3]], up, [1, 0], { open: [0, 3], step: 2.2 }); P.ridge(N, [mid, y0, top + 0.02], [mid, y1 + 0.3, top + 0.02]);
}

/** The bridge over the drive, with the name of the firm toward the street. */
function bridge(P) {
  const [x0, x1, y0, y1, z0, z1] = [-1.45, 1.25, -11.2, -0.1, 94.95, 97.75], west = P.wall(S, [x0, y1], [x0, y0]), far = P.wall(S, [x1, y0], [x1, y1]), long = y1 - y0, wide = 9.35, tall = (wide * 300) / 1024;
  west.pane(L.board, 0, long, z0, z1); far.pane(L.cream, 0, long, z0, z1);
  P.sign(west, "bridge", (long - wide) / 2, (long + wide) / 2, z0 + 0.03, z0 + 0.03 + tall, P.light ? 0.04 : P.over + 0.004, P.light ? { ...L.signs, flat: "#cfc8ba" } : L.signs);
  P.flat(S, L.felt, rect(x0, x1, y0, y1), z1 + 0.06, { edge: L.bronze, tall: 0.16 });
  if (P.light) return;
  P.plate(S, L.concrete, rect(x0, x1, y0, y1), z0, { down: true });
  for (const x of [x0 + 0.12, x1 - 0.12]) P.block(S, L.iron, x - 0.1, x + 0.1, y0, y1, z0 - 0.28, z0); if (!P.phone) for (let y = y0 + 0.9; y < y1; y += 1.55) P.block(S, L.iron, x0 + 0.2, x1 - 0.2, y - 0.05, y + 0.05, z0 - 0.2, z0);
  for (const f of [west, far]) f.box(L.trim, 0, long, z0 - 0.02, z0 + 0.09, 0, 0.05, { skip: "lr" });
  const o = { frame: L.anthracite, reveal: L.cream, cols: 2, deep: 0.1 }; for (const u of [2.4, 5.55, 8.7]) { const q = row([u], 1.3, 96, 97.1, o)[0]; far.solid(L.anthracite, rect(q.u0, q.u1, q.z0, q.z1), 0, 0.02); P.room(far, rect(q.u0 + 0.07, q.u1 - 0.07, q.z0 + 0.07, q.z1 - 0.07), 0.02 + P.over, { kind: 2, seed: 20 + u }); far.box(L.anthracite, u - 0.03, u + 0.03, q.z0, q.z1, 0, 0.05, { skip: "tb" }); }
}
