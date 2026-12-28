// Draws the old windmill in Lette near Oelde, and puts it on the map as a detailed model. Run it from the main folder:
//   node site/scripts/art/oelde-windmuehle-lette.mjs
// The walls follow a photo and a 3D mesh that were only looked at and measured: every picture on them is drawn by code.
import { facet } from "./oelde-kirchen-kit.mjs";
import { fromSvg, putOnMap } from "./oelde-park-kit.mjs";
import { arched, beside, boards, bricks, frameOn, pantiles, pen, rad, spotOn } from "./oelde-rathaus-kit.mjs";
import { sub } from "./tools.mjs";

const { abs, ceil, cos, max, min, PI, round, sin, sqrt } = Math;
/** The mill's grid: x runs out of the gate to the southwest, and 90 degrees is on the right of someone who looks at the gate. */
const M = frameOn(441689.75, 5746326, 236);
/** The house beside it, with eight sides. */
const V = frameOn(441695.6, 5746334.3, 3.5);
const GROUND = 78.62, LOW = 77.9, DECK = 83.85, CAP = 95.1;
/** How far the wall is from the middle at some heights. */
const ROUND = [[77.9, 5.6], [78.65, 5.42], [80, 5.15], [82, 4.82], [84, 4.5], [86, 4.22], [88, 3.98], [90, 3.77], [92, 3.6], [94, 3.45], [95.4, 3.36]];
const wide = (z) => { const i = max(0, min(ROUND.length - 2, ROUND.findIndex((p) => p[0] > z) - 1)), [[a, r], [b, s]] = [ROUND[i], ROUND[i + 1]]; return r + ((s - r) * (z - a)) / (b - a); };

const cross = fromSvg(256, 320, `<rect width="256" height="320" fill="#2c343b"/><path d="M0 0h256v320H0z" fill="none" stroke="#e4e2da" stroke-width="44"/><path d="M128 0v320M0 160h256" stroke="#e4e2da" stroke-width="18"/><path d="M22 22h212v276H22zM22 160h212M128 22v276" fill="none" stroke="#a9a79f" stroke-width="3"/>`);
const millstone = fromSvg(384, 384, `<rect width="384" height="384" fill="#a39786"/><circle cx="192" cy="192" r="190" fill="#b0a493"/>${Array.from({ length: 12 }, (_, i) => `<g transform="rotate(${i * 30} 192 192)">${[0, 1, 2, 3, 4].map((j) => `<path d="M${192 + j * 19} ${6 + j * 5}L${192 + j * 19} ${150 - j * 24}" stroke="#8b7f6f" stroke-width="3.4"/>`).join("")}</g>`).join("")}<path d="M116 92q40-34 74-10q-10 34-44 38q-36 4-30-28z" fill="#c3b9aa"/><circle cx="192" cy="192" r="34" fill="#2a2520"/><path d="M178 146h28v92h-28z" fill="#2a2520"/>`);
const PICTURES = [
  bricks({ w: 768, h: 640, across: 12, rows: 32, tones: ["#4a3d38", "#3d3431", "#57463f", "#34302f", "#62493f", "#7b5345"], joint: "#b0a99b", gap: 0.17, k: 71 }), bricks({ w: 512, h: 512, across: 4, rows: 24, tones: ["#6b4538", "#7c4e3f", "#59403a", "#8a5a48"], joint: "#b3aa9a", gap: 0.16, k: 77 }),
  boards({ colors: ["#965522", "#81481c", "#643614"], n: 6, k: 21, groove: 0.05 }), boards({ colors: ["#51423a", "#443731", "#352b27"], n: 4, k: 31, groove: 0.03 }), cross, millstone, pantiles({ tones: ["#c17a5a", "#b87152", "#c98463", "#b16a4d"], k: 15 }),
];
const L = {
  brick: { kind: 12, color: "#ffffff", picture: 0, size: [2.96, 2.46], flat: "#5b463c", under: 2 }, dark: { kind: 12, color: "#c9c0bb", picture: 0, size: [2.96, 2.46], flat: "#4b3b34", under: 2 }, edge: { kind: 12, color: "#ffffff", picture: 1, size: [1.05, 1.85], flat: "#6b483c", under: 2 },
  gate: { kind: 12, color: "#ffffff", picture: 2, size: [1.25, 2.5], flat: "#95551f", under: 7 }, wood: { kind: 12, color: "#ffffff", picture: 3, size: [0.6, 2.4], flat: "#483a33", under: 7 }, gray: { kind: 12, color: "#d8cfc8", picture: 3, size: [0.6, 2.4], flat: "#5d5049", under: 7 },
  pane: { kind: 11, color: "#ffffff", picture: 4, flat: "#8a8f92", under: 8 }, disc: { kind: 12, color: "#ffffff", picture: 5, flat: "#aa9e8d", under: 1 }, tile: { kind: 12, color: "#ffffff", picture: 6, size: [1.8, 1.9], flat: "#bb7556", under: 9 },
  cap: { kind: 3, color: "#35302e" }, ridge: { kind: 3, color: "#45403d" }, iron: { kind: 5, color: "#1f1e1e" }, white: { kind: 4, color: "#e6e4de" }, glass: { kind: 8, color: "#38424b" }, stone: { kind: 1, color: "#cfc8ba" }, rim: { kind: 1, color: "#9c907f" }, zinc: { kind: 5, color: "#7c7f80" },
};
/** The spot `r` meters from the middle toward an angle of the mill's grid. */
const polar = (deg, r) => [r * cos(rad(deg)), r * sin(rad(deg))];
/** The same grid turned, so that x looks toward an angle. */
const toward = (deg) => { const [c, s] = [cos(rad(deg)), sin(rad(deg))]; return ([x, y, z]) => M([x * c - y * s, x * s + y * c, z]); };
/** The round wall as if it were unrolled: u is its length at a radius of `r`, and 0 is over the gate. */
const unrolled = (P, r) => P.wall(([x, y, z]) => M([(wide(z) - y) * cos(x / r), (wide(z) - y) * sin(x / r), z]), [0, 0], [1, 0]);

/** A ring of the wall from `z0` to `z1`, with openings as [u0, u1, z0, z1]. Its shade runs on around the corners. */
function barrel(P, look, r, z0, z1, holes, [du, dz]) {
  const zero = M([0, 0, 0]), half = PI * r, cut = (a, b, by, more) => { const l = [...new Set([a, b, ...more.filter((v) => v > a && v < b)])].sort((p, q) => p - q); return l.flatMap((v, i) => { const next = l[i + 1]; if (next === undefined) return [v]; const n = max(1, ceil((next - v) / by - 0.01)); return Array.from({ length: n }, (_, k) => v + ((next - v) * k) / n); }); };
  const us = cut(-half, half, du, holes.flatMap((h) => h.slice(0, 2))), zs = cut(z0, z1, dz, holes.flatMap((h) => h.slice(2))), lean = (z) => (wide(z - 0.4) - wide(z + 0.4)) / 0.8, N = (u, z) => sub(M([cos(u / r), sin(u / r), lean(z)]), zero), at = (u, z) => M([wide(z) * cos(u / r), wide(z) * sin(u / r), z]);
  for (let j = 0; j + 1 < zs.length; j++) for (let i = 0; i + 1 < us.length; i++) {
    const [u, z] = [(us[i] + us[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2]; if (holes.some((h) => u > h[0] && u < h[1] && z > h[2] && z < h[3])) continue;
    const c = [[us[i], zs[j]], [us[i + 1], zs[j]], [us[i + 1], zs[j + 1]], [us[i], zs[j + 1]]]; P.quad(look, c.map((q) => at(...q)), { normals: c.map((q) => N(...q)), uv: c.map((q) => spotOn(look, ...q)) });
  }
}
/** An opening in the round wall with a flat arch of upright bricks over it, and what fills it. */
function opening(P, f, look, { c, w, z0, zs, zt, deep = 0.18, head = 0.24, fill }) {
  const n = P.phone ? 4 : 8, ring = arched(c, w, z0, zs, zt, n), bow = ring.slice(2);
  f.sheet(look, beside(ring, zt), 0); f.reveal(look, c - w / 2, c + w / 2, z0, zs, 0, deep, { skip: "t" });
  const out = arched(c, w + 2 * head * 0.8, z0, zs + head * 0.45, zt + head, n).slice(2);
  for (let i = 0; i < n; i++) {
    const [p, q, s, t] = [bow[i], bow[i + 1], out[i + 1], out[i]], uv = (v, k) => spotOn(L.edge, (i + v) * 0.35, k * head);
    P.quad(L.edge, [f.at(q[0], 0.02, q[1]), f.at(p[0], 0.02, p[1]), f.at(t[0], 0.02, t[1]), f.at(s[0], 0.02, s[1])], { uv: [uv(1, 0), uv(0, 0), uv(0, 1), uv(1, 1)] });
    P.quad(L.edge, [f.at(p[0], 0.02, p[1]), f.at(q[0], 0.02, q[1]), f.at(q[0], -deep, q[1]), f.at(p[0], -deep, p[1])], { uv: [uv(0, 0), uv(1, 0), uv(1, 1), uv(0, 1)] });
  }
  fill(ring, 0.02 - deep);
}

function tower(P) {
  if (P.light) return P.turned(M, { kind: 2, color: "#55433a" }, [0, 0], [ROUND[0], ROUND[3], ROUND[5], ROUND[7], ROUND.at(-1)].map(([z, r]) => [r, z]), { sides: 12 });
  const [a, b] = [4.95, 3.8], low = unrolled(P, a), high = unrolled(P, b), step = P.phone ? 1.05 : 0.62, turn = (deg, r) => rad(deg) * r, G = GROUND;
  const gate = { c: 0, w: 2.5, z0: G + 0.04, zs: G + 2.2, zt: G + 2.46, head: 0.48, deep: 0.22 };
  const small = (deg, z, w = 0.62, h = 0.8) => ({ c: turn(deg, z < DECK ? a : b), w, z0: z, zs: z + h - 0.05, zt: z + h }), door = (deg) => ({ c: turn(deg, b), w: 0.95, z0: DECK + 0.05, zs: DECK + 1.95, zt: DECK + 2.15 });
  const below = [small(0, G + 4.1, 0.6, 0.75)], doors = [door(0), door(180)], above = [small(0, G + 10.1), small(90, 84.9), small(90, 88.6), small(90, 92.2), small(-90, 84.9), small(-90, 88.4), small(179, 88.6)], hole = (o) => [o.c - o.w / 2, o.c + o.w / 2, o.z0, o.zt];
  barrel(P, L.brick, a, LOW, DECK, [[-1.25, 1.25, LOW, gate.zt], ...below.map(hole)], [step * 1.2, 1.3]); barrel(P, L.dark, b, DECK, CAP - 0.02, [...doors, ...above].map(hole), [step, 1.2]);
  const glass = (f) => (o) => (ring, d) => f.pane(L.pane, o.c - o.w / 2, o.c + o.w / 2, o.z0, o.zt, d, { part: [0, 0, 1, 1] });
  for (const o of below) opening(P, low, L.brick, { ...o, fill: glass(low)(o) }); for (const o of above) { opening(P, high, L.dark, { ...o, fill: glass(high)(o) }); high.box(L.stone, o.c - o.w / 2 - 0.06, o.c + o.w / 2 + 0.06, o.z0 - 0.07, o.z0, -0.1, 0.05); }
  for (const o of doors) opening(P, high, L.dark, { ...o, fill: (ring, d) => high.sheet(L.wood, ring, d) });
  if (!P.phone) high.box(L.white, -0.55, 0.4, DECK + 2.78, DECK + 2.9, -0.02, 0.05);
  // The gate has two wings of boards, each with two long hinges.
  opening(P, low, L.brick, { ...gate, fill: (ring, d) => {
    low.sheet(L.gate, ring, d);
    if (P.phone) return;
    low.box(L.iron, -0.012, 0.012, G + 0.05, G + 2.42, d - 0.01, d + 0.02);
    for (const s of [-1, 1]) for (const z of [G + 0.33, G + 1.38, G + 2.12]) { const [u0, u1] = [s * 1.24, s * 0.5]; low.bar(L.iron, [min(u0, u1), z], [max(u0, u1), z], 0.05, d, d + 0.025); }
  } });
  low.box(L.stone, -1.3, 1.3, LOW, G + 0.04, -0.3, 0.12);
  if (!P.phone) low.boss(L.white, [0, G + 2.73], [[0.09, 0.02], [0.08, 0.05], [0, 0.055]], { sides: 12 });
}

/** A beam that may slope, from [x0, z0] to [x1, z1] in a grid whose x runs along it. */
function beam(P, F, look, [x0, z0], [x1, z1], high, thick) {
  const l = P.wall(F, [0, -thick / 2], [1, -thick / 2]), r = P.wall(F, [0, thick / 2], [-1, thick / 2]); l.bar(look, [x0, z0], [x1, z1], high, -thick, 0);
  const long = sqrt((x1 - x0) ** 2 + (z1 - z0) ** 2), [a, b] = [((z1 - z0) / long) * (high / 2), ((x1 - x0) / long) * (high / 2)]; r.sheet(look, [[-x0 - a, z0 - b], [-x1 - a, z1 - b], [-x1 + a, z1 + b], [-x0 + a, z0 + b]]);
}
/** The gallery: twenty beams on slanting struts, boards on them, and a railing with flat balusters. */
function gallery(P) {
  const n = 20, turn = 360 / n, R = 7.1, inner = 4.48;
  if (P.light) { for (let i = 0; i < 10; i++) { const [a, b] = [polar(i * 36, R), polar(i * 36 + 36, R)], f = P.wall(M, a, b); f.pane({ kind: 7, color: "#5a4b43" }, 0, f.long, DECK - 0.2, DECK + 1.1); } P.plate(M, { kind: 7, color: "#5d5049" }, Array.from({ length: 10 }, (_, i) => polar(i * 36, R)), DECK); return P.plate(M, { kind: 7, color: "#40342e" }, Array.from({ length: 10 }, (_, i) => polar(i * 36, R)), DECK - 0.2, { down: true }); }
  for (let i = 0; i < n; i++) {
    // The strut over the gate ends higher, above the arch.
    const deg = i * turn, H = toward(deg), low = i ? 81.2 : 81.85, foot = wide(low);
    P.block(H, L.wood, inner - 0.2, 7.55, -0.08, 0.08, DECK - 0.27, DECK - 0.07, { under: L.wood }); beam(P, H, L.wood, [foot - 0.05, low - 0.05], [6.85, DECK - 0.3], 0.17, 0.13);
    if (!P.phone) for (const s of [-1, 1]) P.block(H, L.wood, foot - 0.02, foot + 0.05, s * 0.1 - 0.03, s * 0.1 + 0.03, low - 0.2, low + 0.1, { cap: L.wood });
    for (const s of [-1, 1]) P.block(H, L.wood, R - 0.05, R + 0.05, s * 0.15 - 0.045, s * 0.15 + 0.045, DECK - 0.32, DECK + 1.16, { under: L.wood });
    for (const t of P.phone ? [0.5] : [1 / 3, 2 / 3]) P.block(toward(deg + t * turn), L.wood, inner - 0.2, 7.42, -0.045, 0.045, DECK - 0.22, DECK - 0.06, { under: L.wood });
    // Boards lie across the beams, with gaps that let some light through.
    const rows = P.phone ? 1 : 9, [r0, r1] = [inner + 0.12, R - 0.08], long = (r1 - r0) / rows;
    for (let j = 0; j < rows; j++) {
      const [a, b] = [r0 + j * long, r0 + (j + 1) * long - (P.phone ? 0 : 0.05)], c = [polar(deg, a), polar(deg, b), polar(deg + turn, b), polar(deg + turn, a)], uv = [[0, 0], [b - a, 0], [b - a, 2.2], [0, 2.2]].map(([u, v]) => spotOn(L.gray, u + j * 0.15, v + i * 0.7));
      P.quad(L.gray, c.map((p) => M([...p, DECK - 0.02])), { uv }); P.quad(L.wood, [...c].reverse().map((p) => M([...p, DECK - 0.06])), { uv: [...uv].reverse() });
      const e = P.wall(M, polar(deg, b), polar(deg + turn, b)); if (j === rows - 1) e.pane(L.wood, 0, e.long, DECK - 0.06, DECK - 0.02);
    }
    const f = P.wall(M, polar(deg, R), polar(deg + turn, R)), l = f.long, [a, b] = [0.2, l - 0.2];
    f.box(L.wood, 0, l, DECK - 0.3, DECK - 0.1, -0.1, -0.02, { skip: "lr" }); f.box(L.wood, -0.02, l + 0.02, DECK + 1.08, DECK + 1.15, -0.08, 0.07, { skip: "lr" });
    for (const [z0, z1] of [[0.88, 0.98], [0.12, 0.24]]) { f.box(L.wood, a, b, DECK + z0, DECK + z1, -0.03, 0.02, { skip: "lr" }); P.quad(L.wood, [f.at(b, -0.03, DECK + z0), f.at(a, -0.03, DECK + z0), f.at(a, -0.03, DECK + z1), f.at(b, -0.03, DECK + z1)], { uv: [[0, 0], [l, 0], [l, 0.1], [0, 0.1]].map((q) => spotOn(L.wood, ...q)) }); }
    const k = P.phone ? 5 : 8, w = 0.1; for (let j = 0; j < k; j++) { const u = a + ((b - a) * (j + 0.5)) / k - w / 2; if (P.phone) { f.pane(L.wood, u, u + w, DECK + 0.1, DECK + 1.03, -0.045); P.quad(L.wood, [f.at(u + w, -0.047, DECK + 0.1), f.at(u, -0.047, DECK + 0.1), f.at(u, -0.047, DECK + 1.03), f.at(u + w, -0.047, DECK + 1.03)], { uv: [[0, 0], [0.1, 0], [0.1, 1], [0, 1]].map((q) => spotOn(L.wood, ...q)) }); } else P.block((p) => f.at(p[0], p[1], p[2]), L.wood, u, u + w, -0.058, -0.032, DECK + 0.08, DECK + 1.03); }
  }
}

/** The cap: shaped like a boat turned upside down, cut off in front, where a window looks over the land. */
function cap(P) {
  const shape = [[1, 0], [0.95, 0.12], [0.85, 0.28], [0.7, 0.46], [0.52, 0.63], [0.28, 0.84], [0, 1]], last = [[1.85, 0], [1.82, 0.4], [1.72, 1.1], [1.58, 1.8], [1.42, 2.5], [1.25, 3.25], [0, 3.5]], R = 3.64, front = (z) => 3.35 - z * 0.2;
  const parts = [[-3.52, 0.7], [-3.1, 2.1], [-2.2, 3.55], [-1, 4.25], [0.2, 4.4], [1.4, 4.25], [2.4, 3.95]].filter((_, i) => !P.light || i % 2 === 0).map(([t, h]) => shape.map(([w, z]) => [t, w * sqrt(R * R - t * t), CAP + z * h])); parts.push(last.map(([w, z]) => [front(z), w, CAP + z]));
  const other = ([x, y, z]) => [x, -y, z];
  for (let i = 0; i + 1 < parts.length; i++) for (let j = 0; j + 1 < shape.length; j++) { const [p, q] = [parts[i], parts[i + 1]], four = [q[j], p[j], p[j + 1], q[j + 1]]; facet(P, M, L.cap, four, { step: 9 }); facet(P, M, L.cap, four.map(other).reverse(), { step: 9 }); }
  const [first, end] = [parts[0], parts.at(-1)];
  for (let j = 0; j + 1 < shape.length; j++) for (const [e, way] of [[first, 1], [end, -1]]) { const four = [e[j], other(e[j]), other(e[j + 1]), e[j + 1]]; facet(P, M, L.cap, way > 0 ? four : four.reverse(), { step: 9 }); }
  if (P.light) return;
  // The lower edge hangs over the wall, and strips cover the seams between the sheets.
  const rim = [...parts.map((p) => p[0].slice(0, 2)), ...parts.map((p) => other(p[0]).slice(0, 2)).reverse()].reverse(); rim.forEach((a, i) => { const f = P.wall(M, a, rim[(i + 1) % rim.length]); f.box(L.cap, 0, f.long, CAP - 0.22, CAP + 0.02, -0.03, 0.015, { skip: "lr" }); }); P.plate(M, L.cap, rim, CAP - 0.02, { down: true });
  for (const p of parts.slice(1)) for (const s of [(v) => v, other]) P.rod(M, L.ridge, p.map(s), 0.025, { sides: 4, ends: false }); P.rod(M, L.ridge, parts.map((p) => p.at(-1)), 0.05, { sides: 5 });
  const f = P.wall(([x, y, z]) => M([front(z - CAP) + x, y, z]), [0, -1.85], [0, 1.85]), c = 1.85, [z0, z1, a, b] = [CAP + 1.55, CAP + 3.1, 1.32, 1.13], half = (z) => a + ((b - a) * (z - z0)) / (z1 - z0), at = (t, z) => [c + t * half(z), z], e = 0.09, inner = [at(-0.93, z0 + e), at(0.93, z0 + e), at(0.92, z1 - e), at(-0.92, z1 - e)];
  f.sheet(L.glass, [at(-1, z0), at(1, z0), at(1, z1), at(-1, z1)], 0.03); f.solid(L.white, [at(-1, z0), at(1, z0), at(1, z1), at(-1, z1)], 0, 0.08, { holes: [inner] });
  for (const [t, w] of [[-0.64, 0.05], [-0.3, 0.1], [0.3, 0.1], [0.64, 0.05]]) f.bar(L.white, at(t, z0 + 0.05), at(t, z1 - 0.05), w, 0.03, 0.07);
  f.box(L.white, c - 0.28 * a, c + 0.28 * a, z1 - 0.24, z1 - 0.1, 0.03, 0.065);
}

/** An old millstone that leans against the wall beside the gate. */
function stone(P) {
  const deg = 29, H = toward(deg), F = ([x, y, z]) => H([wide(GROUND) + 0.42 - (z - GROUND) * 0.36 + x, y, z]), f = P.wall(F, [0, -1], [0, 1]), r = 0.76, z = GROUND + r * 0.95, n = P.phone ? 14 : 32, ring = Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return [1 + r * cos(a), z + r * sin(a) * 0.95]; });
  f.solid(L.disc, ring, -0.22, 0, { edge: L.rim, uv: (u, v) => [0.5 + (u - 1) / (2.02 * r), 0.5 - (v - z) / (1.92 * r)] });
}

/** The house beside the mill: eight sides, brick between posts, and a roof of red tiles. */
function house(P) {
  const R = 5.1, EAVE = 81.15, TOP = 83.95, O = 5.7, corner = (i, r) => { const a = rad(-22.5 + i * 45); return [r * cos(a), r * sin(a)]; }, own = M.from(V);
  for (let i = 0; i < 8; i++) {
    const f = P.wall(V, corner(i, R), corner(i + 1, R)), l = f.long, [a, b] = [corner(i, O), corner(i + 1, O)]; facet(P, V, L.tile, [[...a, EAVE - 0.12], [...b, EAVE - 0.12], [0, 0, TOP]], { step: 2.4 });
    // What stands inside the mill or right at its wall isn't drawn.
    const [x, y] = own([...corner(i + 0.5, R * 0.92), 0]); if (sqrt(x * x + y * y) < 6) continue;
    if (P.light) { f.field({ kind: 2, color: "#7a5445" }, 0, l, LOW, EAVE); continue; }
    const pane = [0.7, l - 0.7, GROUND + 0.75, GROUND + 2.05]; f.field(L.brick, 0, l, LOW, EAVE, { holes: [pane] }); f.reveal(L.wood, ...pane, 0, 0.12); f.pane(L.glass, ...pane, -0.1); const [u0, u1, z0, z1] = pane; f.ring(L.white, u0, u1, z0, z1, 0.08, -0.1, -0.05); for (const t of [1 / 3, 2 / 3]) { const u = u0 + (u1 - u0) * t; f.box(L.white, u - 0.04, u + 0.04, z0, z1, -0.1, -0.055, { skip: "tb" }); }
    for (const u of [0, l - 0.16]) f.box(L.wood, u, u + 0.16, LOW, EAVE, 0, 0.04, { skip: "tb" }); f.box(L.wood, 0.16, l - 0.16, EAVE - 0.35, EAVE - 0.15, 0, 0.035, { skip: "lr" });
    const g = P.wall(V, a, b); P.quad(L.wood, [g.at(0.25, -0.62, EAVE - 0.13), g.at(g.long - 0.25, -0.62, EAVE - 0.13), g.at(g.long, 0, EAVE - 0.13), g.at(0, 0, EAVE - 0.13)], { uv: [[0, 0], [4, 0], [4, 0.6], [0, 0.6]].map((q) => spotOn(L.wood, ...q)) }); P.rod(([u, d, z]) => g.at(u, d, z), L.zinc, [[-0.03, 0.06, EAVE - 0.17], [g.long + 0.03, 0.06, EAVE - 0.17]], 0.07, { sides: P.phone ? 5 : 8 });
  }
  if (!P.light) P.turned(V, L.tile, [0, 0], [[0.2, TOP - 0.12], [0.16, TOP + 0.02], [0, TOP + 0.08]], { sides: 8 });
}

await putOnMap("windmuehle-lette", {
  name: "Ehemalige Windmühle", building: "w61595211", source: "https://commons.wikimedia.org/wiki/File:Mühle_in_Lette.jpg", spot: M.park([0, 0]), phone: true, open: false,
  draw: (m, light, phone) => { const P = pen(m, { light, phone }); tower(P); gallery(P); cap(P); stone(P); house(P); },
  notes: "Drawn by code after a photo on Wikimedia Commons by Michael Schmalenstroer (CC BY-SA 4.0) and a public 3D mesh of 2019 that were only looked at and measured. No picture of a real wall is used. Estimated: the back of the mill, the windows that only the mesh shows, and the walls of the house beside it, of which only the roof is known.",
}, PICTURES);
