// The front garden of the brick hall of the Schwarze distillery in Oelde, with its old copper stills between herbs and blocks of sandstone, and the paving of its courtyard.
// The stills follow photos that were only looked at. The paving is an estimate, because the courtyard was a building site when the photos were taken.
import { chances, frame } from "./oelde-rathaus-kit.mjs";
import { pave } from "./oelde-rathaus-hof.mjs";
import { hoop, shrub } from "./oelde-rathaus-things.mjs";
import { arc, E, L, N, pen, S, T, W } from "./oelde-brennerei-kit.mjs";

const { cos, floor, hypot, max, min, round, sin } = Math;
/** The two beds: north of the entrance, and along the hall. */
const BEDS = [[[-10.2, -2.3], [-9.6, -3.2], [-10.6, -10.1], [-13.1, -10.1], [-12.2, -6.7], [-10.9, -2.1]], [[-11.8, -11.4], [-11.8, -25.6], [-18.5, -25.6], [-15.4, -17], [-13.6, -11.4]]];
const YARD = frame(-20, -280, 0);

export function yard(m, light, phone) { const P = pen(m, light, phone); stills(P); if (light) return; garden(P); courtyard(P); }

function garden(P) {
  const c = chances(1887);
  for (const [i, ring] of BEDS.entries()) {
    pave(P, S, L.soil, ring, 0.05);
    // Blocks of sandstone on the sides of the sidewalk and of the ways.
    ring.forEach((a, j) => {
      const b = ring[(j + 1) % ring.length], long = hypot(b[0] - a[0], b[1] - a[1]); if (i === 1 && j === 0) return;
      const n = max(1, round(long / (P.phone ? 1.6 : 0.85))), t = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
      for (let k = 0; k < n; k++) { const wide = long / n - 0.03, u = (k + 0.5) * (long / n); block(P, [a[0] + t[0] * u, a[1] + t[1] * u], t, wide, 0.3 + c() * 0.1, 0.24 + c() * 0.14, c); }
    });
    const inside = (x, y) => ring.every(([px, py], j) => { const [qx, qy] = ring[(j + 1) % ring.length]; return (qx - px) * (y - py) - (qy - py) * (x - px) < -0.34 * hypot(qx - px, qy - py); }), xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), list = [];
    for (let k = 0; k < 3000 && list.length < (i ? 46 : 18); k++) { const x = min(...xs) + c() * (max(...xs) - min(...xs)), y = min(...ys) + c() * (max(...ys) - min(...ys)), r = 0.34 + c() * 0.3; if (inside(x, y) && STILLS.every(([, u, v, s]) => hypot(x - u, y - v) > s + r * 0.6) && list.every((q) => hypot(q[0] - x, q[1] - y) > (q[2] + r) * 0.7)) list.push([x, y, r]); }
    list.forEach(([x, y, r], k) => { const herb = c() < 0.45, tall = i === 0 && k % 3 === 0 ? 0.95 : 0.35 + c() * 0.4; shrub(P, S, [x, y], tall > 0.9 ? 0.62 : r, tall, herb ? L.herbs : L.leaves, { k: 31 * i + k }); });
  }
  // Tall bushes along the street, north of the brewhouse.
  for (let k = 0; k < 6; k++) shrub(P, YARD, [-12.9 + 0.12 * k + (k % 2) * 0.35, 32.7 + k * 1.15], 1.15, 3 + (k % 3) * 0.35, L.leaves, { k: 90 + k });
  // The board beside the entrance.
  const z = S.ground([-11.1, -9.9]), G = P.wall(S, [-10.95, -9.72], [-11.5, -9.72]); G.box(L.rust, 0, G.long, z - 0.1, z + 2.15, -0.09, 0); P.sign(G, "stele", 0.02, G.long - 0.02, z + 0.05, z + 2.12, P.over);
  for (let k = 0; k < 4; k++) hoop(P, N, [27.35, 44.2 + k * 0.85], 0, { wide: 0.7, tall: 0.5 });
}
/** A rough block of stone that lies along `t`. */
function block(P, [x, y], t, wide, deep, tall, c) {
  const z = S.ground([x, y]) - 0.08, j = () => (c() - 0.5) * 0.07, corner = (u, v, h) => { const [a, b, e] = [u * (wide / 2) + (h ? j() - u * 0.02 : 0), v * (deep / 2) + (h ? j() - v * 0.02 : 0), h ? tall + 0.08 + j() : 0]; return [x + t[0] * a + t[1] * b, y + t[1] * a - t[0] * b, z + e]; };
  const low = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([u, v]) => corner(u, v, 0)), high = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([u, v]) => corner(u, v, 1)), s = c() * 5, tint = ["#ffffff", "#e9dcc4", "#d6c8ae"][floor(c() * 3)];
  P.quad(L.stone, high.map((p) => S(p)), { tint, uv: [[s, 0.3], [s + wide / 1.6, 0.3], [s + wide / 1.6, 0], [s, 0]] });
  low.forEach((p, i) => { const q = (i + 1) % 4, l = (i % 2 ? deep : wide) / 1.6; P.quad(L.stone, [S(p), S(low[q]), S(high[q]), S(high[i])], { tint, uv: [[s, 1], [s + l, 1], [s + l, 1 - (tall + 0.08) / 1.6], [s, 1 - (tall + 0.08) / 1.6]] }); });
}

/** The old stills: which one, where, and how much room it takes. */
const STILLS = [["pot", -13.35, -15.05, 0.95], ["column", -13.2, -20.25, 0.4], ["kettle", -13.75, -22.4, 0.95], ["column", -13.2, -24.5, 0.42]];
function stills(P) {
  for (const [kind, x, y, r] of STILLS) {
    const z = S.ground([x, y]), sides = P.light ? 8 : P.phone ? 14 : 36, D = (look, list, o) => (P.light ? P.turned(S, L.tank, [x, y], list.map(([a, h]) => [a, z + h]), { sides }) : P.drum(S, look, [x, y], list.map(([a, h]) => [a, z + h]), { sides, ...o })), T2 = (look, list) => P.light || P.turned(S, look, [x, y], list.map(([a, h]) => [a, z + h]), { sides });
    const band = (a, h, wide = 0.05) => T2(L.iron, [[a, h - wide / 2], [a + 0.025, h - wide / 2], [a + 0.025, h + wide / 2], [a, h + wide / 2]]), spout = (a, h, look = L.brass, long = 0.16) => { if (P.plain) return; const [p, q] = [cos(a), sin(a)]; P.rod(S, look, [[x + p * r * 0.8, y + q * r * 0.8, z + h], [x + p * (r + long), y + q * (r + long), z + h]], 0.035, { sides: 10 }); P.rod(S, look, [[x + p * (r + long - 0.03), y + q * (r + long - 0.03), z + h], [x + p * (r + long + 0.01), y + q * (r + long + 0.01), z + h]], 0.062, { sides: 12 }); };
    const rivets = (a, h, n) => { if (P.plain) return; for (let k = 0; k < n; k++) { const g = (k / n) * 2 * Math.PI; P.turned(S, L.tank, [x + a * cos(g), y + a * sin(g)], [[0.014, z + h - 0.012], [0.014, z + h + 0.012], [0, z + h + 0.014]], { sides: 5 }); } };
    if (kind === "pot") {
      // A drum of dark copper, and on it a pot whose neck bends over to the side.
      D(L.old, [[0.88, -0.1], [0.88, 0.98], [0.86, 1.04], [0, 1.06]]); band(0.88, 0.12, 0.08); band(0.88, 0.9, 0.06); rivets(0.885, 0.52, 40);
      D(L.copper, [[0.3, 1.04], [0.44, 1.12], [0.52, 1.3], [0.52, 1.45], [0.44, 1.62], [0.26, 1.76], [0.17, 1.84], [0.15, 1.95]]); band(0.52, 1.38, 0.05); if (P.light) continue;
      const bend = [[0, 1.93], [0, 2.18], ...arc(0.27, 2.18, 0.27, 165, 20, P.phone ? 5 : 12), [0.58, 1.9], [0.6, 1.5]], thick = bend.map((_, k) => 0.12 - (k / bend.length) * 0.075); P.rod(S, L.tank, bend.map(([a, h]) => [x + a * 0.25, y - a * 0.97, z + h]), thick, { sides: P.phone ? 6 : 14 });
      P.drum(S, L.copper, [x + 0.15, y - 0.6], [[0.12, 1.06], [0.2, 1.14], [0.2, 1.46], [0.12, 1.52], [0, 1.52]].map(([a, h]) => [a, z + h]), { sides: P.phone ? 8 : 20 }); spout(3.4, 0.25);
    } else if (kind === "column") {
      const tall = y < -23 ? 2.7 : 2.95; T2(L.iron, [[0.4, -0.05], [0.4, 0.08], [0.28, 0.1]]); D(L.copper, [[0.27, 0.06], [0.27, tall - 0.04], [0.34, tall - 0.02], [0.34, tall + 0.03], [0.1, tall + 0.05], [0, tall + 0.05]]); if (P.light) continue;
      for (const h of y < -23 ? [0.5, tall - 0.4] : [0.35, 0.65, 0.95, 1.25, 1.55, 1.85, 2.15, 2.45]) { T2(L.tank, [[0.27, h - 0.02], [0.286, h - 0.01], [0.286, h + 0.01], [0.27, h + 0.02]]); } rivets(0.32, tall + 0.03, 12); if (y < -23) P.turned(S, L.brass, [x, y], [[0.05, z + tall + 0.05], [0.05, z + tall + 0.14], [0, z + tall + 0.16]], { sides: 8 });
    } else {
      D(L.copper, [[0.84, -0.1], [0.84, 1.62], [0.8, 1.7], [0.62, 1.86], [0.32, 1.96], [0.2, 2.0], [0.19, 2.32], [0.13, 2.42], [0.05, 2.46], [0.05, 2.54], [0, 2.56]]); band(0.84, 0.96, 0.09); band(0.84, 1.62, 0.04); rivets(0.87, 0.96, 36); band(0.2, 2.02, 0.04); if (P.light) continue;
      const a = 2.95, p = [cos(a), sin(a)]; spout(a, 0.8); if (!P.phone) { for (const [g, h] of [[2.3, 1.98], [3.9, 2.02]]) { const q = [x + 0.42 * cos(g), y + 0.42 * sin(g)]; P.rod(S, L.brass, [[...q, z + 1.9], [...q, z + h + 0.12]], 0.022, { sides: 8 }); P.rod(S, L.steel, [[q[0], q[1], z + h + 0.18], [q[0] + 0.05 * p[0], q[1] + 0.05 * p[1], z + h + 0.18]], 0.075, { sides: 14 }); } P.rod(S, L.iron, [[x + 0.83 * cos(3.5), y + 0.83 * sin(3.5), z + 1.5], [x + 0.9 * cos(3.5), y + 0.9 * sin(3.5), z + 1.45], [x + 0.9 * cos(3.5), y + 0.9 * sin(3.5), z + 1.25]], 0.016, { sides: 6 }); }
    }
  }
}

/** The courtyard and the drive below the name of the firm. */
function courtyard(P) {
  const from = (F, list) => list.map(YARD.from(F)), ring = [...from(W, [[0.3, -0.45], [12.6, -1.3], [13.6, 1.4], [15, 14.9]]), ...from(N, [[7.5, 16.85], [16.4, 16.85], [16.4, 17.8], [29.4, 17.8]]), ...from(E, [[30.4, 15.2], [30.4, 2.5], [30.9, -4.8], [30.9, -9.7]]), ...from(T, [[29.2, -13.5], [2.2, -13.5], [2.2, -10.8], [-2.5, -10.8]]), ...from(S, [[-3, -10.3], [-9.3, -10.3], [-9.4, -3.2], [-9.9, -1.2]])];
  pave(P, YARD, L.pavers, ring.toReversed(), 0.035);
  pave(P, N, L.pavers, [[20.7, 17.9], [26.4, 17.9], [26.4, 37.7], [20.7, 37.7]], 0.035);
  // Drains, and the line of flat stones that leads to them.
  for (const [x, y] of [[14, 2], [21, 4], [24, 10], [0.5, -7]]) { const z = YARD.ground([x, y]) + 0.045; P.block(YARD, L.iron, x - 0.24, x + 0.24, y - 0.24, y + 0.24, z - 0.1, z + 0.005); if (!P.phone) for (let i = 0; i < 6; i++) P.block(YARD, L.black2, x - 0.18, x + 0.18, y - 0.18 + i * 0.065, y - 0.15 + i * 0.065, z, z + 0.012, { sides: false }); }
}
