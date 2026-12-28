// The courtyard of Oelde's town hall with its fountain, its paving in arcs and its plants, and the steps and the ramp in front of the council hall.
// Where things stand was measured in the state's 3D mesh and seen in photos. The grids A, B and C are those of the buildings, in oelde-rathaus-neu.mjs.
import { arcs, chances, pavers, pen, relief, rgb } from "./oelde-rathaus-kit.mjs";
import { fromSvg } from "./oelde-park-kit.mjs";
import { disc, rect } from "./oelde-schulhof-kit.mjs";
import { both, join, noise, outline, step } from "./sculpt.mjs";
import { A, B, C, PICTURES } from "./oelde-rathaus-neu.mjs";
import { around, bicycle, boulder, discLamp, evergreen, hoop, lantern, rough, shrub, signpost, signs, stone, twigs } from "./oelde-rathaus-things.mjs";

const { PI, abs, atan2, cos, hypot, max, min, sin } = Math;
const plain = (kind, color) => ({ kind, color });
/** A flag in white with bows in the colors of the town. */
const FLAG = fromSvg(256, 768, `<rect width="256" height="768" fill="#f1f3f2"/><g fill="none" stroke-width="62"><path d="M40 470A120 120 0 0 1 205 350" stroke="#2f7fb8"/><path d="M212 372A120 120 0 0 1 172 560" stroke="#7fb23c"/><path d="M150 575A120 120 0 0 1 38 492" stroke="#e8b52c"/></g><rect x="52" y="636" width="152" height="16" fill="#5d666b"/><rect x="52" y="664" width="98" height="12" fill="#9aa2a6"/>`);
/** The pictures of the ground, the plants and the stones. */
export const OUTSIDE = [
  arcs({ colors: ["#a59682", "#92877a", "#b0a08a", "#837d73", "#9b897b", "#b8a994"], joint: "#7d705a", moss: "#767544" }),
  pavers({ colors: ["#9c6654", "#8e5a4b", "#a56f5b", "#85564a", "#95604c"], joint: "#5f4a3f", across: 4, rows: 8 }),
  pavers({ colors: ["#8c8b88", "#807f7d", "#969592", "#7a7977"], joint: "#565451", across: 4, rows: 8, k: 9 }),
  relief(256, 256, (u, v) => { const rib = sin(v * 8 * PI) > -0.2 ? 1 : 0, dirt = ((u * 97 + v * 57) % 1) * 6; return [...rgb(rib ? "#e2e0d9" : "#c3c0b7").map((c) => c - dirt), rib ? 0.9 : 0.3]; }),
  rough({ base: "#a39885", light: "#d5cfc1", dark: "#7a7060" }),
  twigs({ tones: ["#7d9c3f", "#6a8a35", "#8fae52", "#58752d"], dark: "#4a6327" }),
  twigs({ tones: ["#4a6733", "#587a3c", "#3c552d", "#6d8f49"], dark: "#30451f", count: 420, long: 26, thin: 0.16, k: 8 }),
  signs(["Volkshochschule", "Marktplatz", "Stadtbücherei", "Marienhospital", "Vier-Jahreszeiten-Park", "Bahnhof"]),
  PICTURES[0],
  FLAG,
];
/** Every surface, with the number of its picture. */
const L = {
  arcs: { kind: 12, color: "#ffffff", picture: 0, size: [2.7, 2.7], flat: "#8d8172", under: 1 }, red: { kind: 12, color: "#ffffff", picture: 1, size: [0.84, 0.84], flat: "#94604f", under: 1 }, gray: { kind: 12, color: "#ffffff", picture: 2, size: [0.84, 0.84], flat: "#85868a", under: 1 },
  guide: { kind: 12, color: "#ffffff", picture: 3, size: [0.3, 0.3], flat: "#d8d6cf", under: 1 }, rock: { kind: 12, color: "#ffffff", picture: 4, size: [1.5, 1.5], flat: "#8d8270", under: 1 }, granite: { kind: 12, color: "#d5d2cc", picture: 4, size: [1.5, 1.5], flat: "#a39c90", under: 1 },
  leaves: { kind: 11, color: "#ffffff", picture: 5, flat: "#5d7a34", under: 7 }, needles: { kind: 11, color: "#ffffff", picture: 6, flat: "#33462a", under: 7 }, signs: { kind: 11, color: "#ffffff", picture: 7, flat: "#1d3f70", under: 4 }, brick: { kind: 12, color: "#ffffff", picture: 8, size: [3.12, 2.16], flat: "#b46850", under: 2 }, flag: { kind: 11, color: "#ffffff", picture: 9, flat: "#e8ebea", under: 7 },
  soil: plain(7, "#5a4a3a"), rust: plain(7, "#7a4a34"), rusty: plain(7, "#94634a"), water: plain(8, "#46575a"), foam: plain(4, "#eef3f4"), iron: plain(5, "#5b5148"), pale: plain(1, "#dedad0"), curb: plain(1, "#a8a59d"), palisade: plain(7, "#9a6f58"), steel: plain(5, "#b6babc"), dark: plain(4, "#33363a"), blue: plain(4, "#1f4f9c"), rail: plain(4, "#7d3b2c"),
};

/** Lays a surface over the map's own ground, or over the heights that `up` gives above the sea. */
export function pave(P, F, look, ring, lift, { turn = 0, up, holes = [] } = {}) {
  const [o, e] = [F.park([0, 0]), F.park([1, 0])], base = (atan2(e[1] - o[1], e[0] - o[0]) * 180) / PI, back = up && backOf(F);
  P.m.lay([look.kind, look.color, look.picture, look.flat, look.under], ring.map(F.park), lift, { size: look.size, turn: base + turn, smooth: true, holes: holes.map((h) => h.map(F.park)), ...(up && { up: (x, y) => up(back([x, y])) - P.zero }) });
}
/** From the park's meters back into a grid. */
const backOf = (F) => { const [o, a, b] = [[0, 0], [1, 0], [0, 1]].map(F.park), e = [a[0] - o[0], a[1] - o[1]], n = [b[0] - o[0], b[1] - o[1]], d = e[0] * n[1] - e[1] * n[0]; return ([x, y]) => { const [u, v] = [x - o[0], y - o[1]]; return [(u * n[1] - v * n[0]) / d, (e[0] * v - e[1] * u) / d]; }; };
/** A strip along a line of points, `wide` meters across. */
const strip = (P, F, look, list, wide, lift) => list.slice(1).forEach((b, i) => { const a = list[i], l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e = wide / 2; pave(P, F, look, [[a[0] + t[1] * e, a[1] - t[0] * e], [b[0] + t[1] * e, b[1] - t[0] * e], [b[0] - t[1] * e, b[1] + t[0] * e], [a[0] - t[1] * e, a[1] + t[0] * e]], lift, { turn: (atan2(t[1], t[0]) * -180) / PI }); });
/** A low edge along a line of points that follows the ground. */
export const edge = (P, F, look, list, wide, high) => list.slice(1).forEach((b, i) => { const a = list[i], n = max(1, Math.round(hypot(b[0] - a[0], b[1] - a[1]) / 2)), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (let k = 0; k < n; k++) { const [p, q] = [at(k / n), at((k + 1) / n)], f = P.wall(F, p, q), z = (F.ground(p) + F.ground(q)) / 2; f.box(look, 0, f.long, z - 0.15, z + high, -wide / 2, wide / 2, { skip: "b" }); } });
/** Shrubs that fill an outline. Those named in `list` as [x, y, radius, height] come first. */
function bed(P, F, ring, list, { many = 0, tall = [0.8, 1.4], k = 1, soil = true } = {}) {
  if (soil && ring && !P.light) pave(P, F, L.soil, ring, 0.068);
  const c = chances(k * 613 + 11), spots = list.map((s) => [...s]), inside = ring && outline(ring), xs = ring?.map((p) => p[0]), ys = ring?.map((p) => p[1]);
  for (let i = 0; i < 4000 && spots.length < many; i++) { const p = [min(...xs) + c() * (max(...xs) - min(...xs)), min(...ys) + c() * (max(...ys) - min(...ys))], r = 0.5 + c() * 0.35; if (inside(...p) < -r * 0.6 && spots.every((s) => hypot(s[0] - p[0], s[1] - p[1]) > (s[2] + r) * 0.72)) spots.push([...p, r, tall[0] + c() * (tall[1] - tall[0])]); }
  spots.forEach(([x, y, r, h], i) => shrub(P, F, [x, y], r, h, L.leaves, { k: k * 10 + i }));
}

/**
 * The slabs of the fountain, which lie around the spring like the leaves of a bud. Each rises to a crest on its inner side and falls outward.
 * [where it lies in degrees, how far it is turned from there, the distances of its crest and its rim from the spring, half its width, and the heights of crest and rim]
 */
const SLABS = [
  [252, 14, 0.86, 1.52, 1.0, 0.63, 0.36], [322, 18, 0.9, 1.64, 0.62, 0.55, 0.42], [18, 16, 0.84, 1.62, 0.7, 0.66, 0.34], [92, 17, 0.88, 1.44, 0.8, 0.57, 0.4], [163, 20, 0.92, 1.68, 0.7, 0.62, 0.36],
  [296, 24, 0.34, 0.7, 0.44, 0.76, 0.6], [34, 22, 0.32, 0.72, 0.5, 0.83, 0.58], [130, 26, 0.36, 0.7, 0.46, 0.72, 0.6], [214, 20, 0.34, 0.7, 0.44, 0.8, 0.56],
];
const SPRING = [13.1, -11.45], TRAY = [[-2.05, -1.1], [-1.05, -1.95], [0.85, -1.85], [2.15, -0.75], [2.3, 0.7], [0.95, 1.85], [-0.95, 1.8], [-2.1, 0.75]];
function fountain(P, F, spot) {
  // The highest ground below it, so none of the ground shows in the tray.
  const z = max(...TRAY.map(([x, y]) => F.ground([spot[0] + x, spot[1] + y]))), rise = z - F.ground(spot), G = around(F, spot);
  const slabs = SLABS.map(([at, turn, r0, r1, wide, crest, rim]) => {
    const [c, s] = [cos(((at + turn) * PI) / 180), sin(((at + turn) * PI) / 180)], side = r0 * sin((turn * PI) / 180), fall = (crest - rim) / (r1 - r0), flat = 1 / hypot(1, fall);
    return (x, y, h) => {
      const p = x * c + y * s, q = y * c - x * s + side, top = (h - crest + fall * (p - r0)) * flat, out = (p - r1 + (rim - h) * 0.42) * 0.92, inside = (r0 - p - (crest - h) * 0.3) * 0.96;
      return both(both(both(top, out, 0.1), inside, 0.05), abs(q) - wide + 0.16 * (p - r0) + (rim - h) * 0.12, 0.06);
    };
  });
  const body = (x, y, h) => {
    let d = both(hypot(x, y) - 1.16 + (0.3 - h) * 0.5, h - 0.3, 0.05);
    for (const f of slabs) d = join(d, f(x, y, h), 0.018);
    d = both(d, 0.31 - hypot(x, y, (h - 0.84) * 0.95), 0.05);
    return d + noise(x * 2.3, y * 2.3, h * 2.3) * 0.014 + noise(x * 9, y * 9, h * 9) * 0.006;
  };
  const wet = (x, y, h) => (0.5 + 0.5 * step(0.06, 0.3, h)) * (hypot(x, y) < 0.42 && h < 0.62 ? 0.6 : 1) * (slabs.slice(5).some((f) => f(x, y, h) < 0.12) ? 1 : 0.7 + 0.3 * step(0.2, 0.5, h));
  stone(P, F, spot, L.rock, (x, y, h) => body(x, y, h - rise), [-1.95, -1.9, rise + 0.01, 1.95, 1.85, rise + 0.95], P.light ? 0.4 : P.phone ? 0.2 : 0.045, { paint: (x, y, h) => wet(x, y, h - rise) });
  for (const [x, y, r, h, k] of [[-0.17, 0.1, 0.14, 0.73, 1], [0.17, 0.15, 0.12, 0.7, 2]]) stone(P, F, [spot[0] + x, spot[1] + y], L.rock, (a, b, c) => (hypot(a / r, b / (r * 0.8), (c - h + 0.12) / 0.16) - 1) * 0.12 + noise(a * 6 + k, b * 6, c * 6) * 0.02, [-0.3, -0.3, 0.3, 0.3, 0.3, 0.9], P.light ? 0.25 : P.phone ? 0.12 : 0.045, {});
  if (P.light) return;
  const flat = (look, ring, h) => ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; P.tri(look, [G([0, 0, z + h]), G([...p, z + h]), G([...q, z + h])]); }), at = (list, k) => list.map(([x, y]) => [x * k, y * k]);
  // The tray of steel below, red with rust, with a little water in it.
  TRAY.forEach((p, i) => { const q = TRAY[(i + 1) % TRAY.length], v = ([x, y], k, h) => G([x * k, y * k, z + h]); P.quad(L.rusty, [v(p, 1.02, 0.07), v(q, 1.02, 0.07), v(q, 0.94, 0.075), v(p, 0.94, 0.075)]); P.quad(L.rust, [v(p, 0.94, 0.075), v(q, 0.94, 0.075), v(q, 0.9, 0.02), v(p, 0.9, 0.02)]); P.quad(L.rusty, [v(p, 1.03, -0.05), v(q, 1.03, -0.05), v(q, 1.02, 0.07), v(p, 1.02, 0.07)]); });
  flat(L.rust, at(TRAY, 0.9), 0.02); flat({ ...L.rust, color: "#4f3a2d" }, [[-1.95, -0.2], [-1.75, -0.95], [-0.9, -1.6], [0.7, -1.5], [0.2, 0.4], [-1.7, 0.6]], 0.03);
  flat(L.water, disc(0, 0, 0.33, P.phone ? 12 : 28), 0.57);
  P.turned(F, L.foam, [spot[0] + 0.02, spot[1] - 0.02], [[0.13, z + 0.56], [0.075, z + 0.62], [0.05, z + 0.74], [0.034, z + 0.86], [0, z + 0.91]], { sides: P.phone ? 6 : 10 }); if (!P.phone) for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.07 + (i % 5) * 0.022; P.turned(F, L.foam, [spot[0] + r * cos(a), spot[1] + r * sin(a)], [[0, z + 0.57 + (i % 4) * 0.03], [0.012, z + 0.585 + (i % 4) * 0.03], [0, z + 0.6 + (i % 4) * 0.03]], { sides: 5 }); }
}
/** A cover of cast iron with slots, for the rain. */
const gully = (P, F, [x, y]) => { const z = F.ground([x, y]) + 0.06; P.block(F, L.iron, x - 0.22, x + 0.22, y - 0.22, y + 0.22, z - 0.1, z); if (!P.plain) for (let i = 0; i < 6; i++) P.block(F, L.dark, x - 0.17, x + 0.17, y - 0.165 + i * 0.06, y - 0.135 + i * 0.06, z - 0.01, z + 0.012, { sides: false }); };
/** Railings of round steel along a line of [x, y, height of the floor]: a handrail, a second one below it, and posts. */
const railing = (P, F, list, { look = L.steel, high = 0.92, second = 0.55, every = 1.5 } = {}) => {
  const r = P.phone ? 5 : 8, up = (h) => list.map(([x, y, z]) => [x, y, z + h]); for (const [h, t] of [[high, 0.021], ...(second ? [[second, 0.015]] : [])]) P.rod(F, look, up(h), t, { sides: r });
  list.forEach((a, i) => { const b = list[i + 1], n = b ? max(1, Math.round(hypot(b[0] - a[0], b[1] - a[1]) / every)) : 1; for (let k = 0; k < n; k++) { const p = b ? a.map((v, j) => v + ((b[j] - v) * k) / n) : a; P.rod(F, look, [[p[0], p[1], p[2] - 0.15], [p[0], p[1], p[2] + high]], 0.019, { sides: r, ends: false }); } });
};

export function courtyard(m, light, phone) {
  const P = pen(m, { phone, light });
  if (!light) {
    // The paving, whose layers are at least a centimeter apart, or they would flicker: arcs of small stones, a band of red pavers beside the white guide for blind people, and pavers where the bicycles stand.
    pave(P, B, L.arcs, [[0.4, 2.7], [0.4, -0.3], [2.6, -0.4], [3.0, -6], [2.2, -9.2], [3.6, -9.7], [10.4, -18.8], [9.2, -20.6], [12.2, -22.6], [16.4, -22.8], [17.3, -21.8], [19.2, -20.3], [17.6, -17.4], [16.4, -14.9], [18, -12.8], [23.2, -12.8], [23.2, -17.7], [23.9, -17.7], [23.9, -9], [26.2, -9], [26.2, 0.2], [28.9, 0.2], [28.9, 4.7], [25.4, 4.7], [25.4, 2.7]], 0.044, { holes: [TRAY.map(([x, y]) => [SPRING[0] + x, SPRING[1] + y])] });
    pave(P, B, L.arcs, [[20.5, 2.7], [25.4, 2.7], [25.4, 4.7], [41.9, 4.7], [41.9, 13.3], [20.5, 13.3]], 0.044);
    pave(P, A, L.arcs, rect(0.1, -1.2, 16.6, 17), 0.032, { turn: 90 }); pave(P, C, L.arcs, [[0, -2.8], [10.26, -2.8], [15.95, -2.84], [18.1, -2.1], [18.15, 9.41], [17.35, 10.66], [17.2, 14.2], [0, 14.2]], 0.02, { turn: 45 });
    pave(P, B, L.gray, rect(23.9, -17.6, 26.2, -9), 0.056); pave(P, B, L.red, rect(26.2, -17.6, 28.95, 0.2), 0.056, { turn: 90 });
    const south = [[6.95, -1.95], [7.5, -14.8]]; pave(P, B, L.red, [[5.4, 0.9], [5.35, -1.5], [5.75, -12.4], [7.42, -14.7], [6.85, -1.4], [6.75, 0.9]], 0.056, { turn: 90 }); pave(P, B, L.red, rect(7.3, -1.35, 22.3, 0.1), 0.056);
    strip(P, B, L.guide, south, 0.3, 0.068); strip(P, B, L.guide, [[7.35, -1.45], [21.1, -1.5], [22.55, -0.2]], 0.3, 0.068); strip(P, B, L.guide, [[6.72, 0.9], [6.88, -1.0]], 0.3, 0.068); pave(P, B, { ...L.guide, size: [0.15, 0.3] }, rect(6.45, -1.9, 7.35, -1.0), 0.08);
    edge(P, B, L.curb, [[2.6, -0.4], [3.0, -6], [2.2, -9.2]], 0.1, 0.09); edge(P, B, L.curb, [[4.7, -24.0], [9.2, -20.6], [12.2, -22.6], [16.4, -22.8]], 0.1, 0.1); edge(P, B, L.brick, [[23.2, -12.8], [18, -12.8], [16.4, -14.9], [17.6, -17.4], [19.2, -20.2]], 0.24, 0.14);
    for (const p of [[9.3, -10.1], [13.6, -16.2], [17.4, -5.2]]) gully(P, B, p);
  }
  fountain(P, B, SPRING);
  lantern(P, B, [18.9, -10.3]);
  // The bench of pale stone on two feet.
  { const s = [18.25, -20.85], G = around(B, s, 36), z = B.ground(s); for (const u of [-0.62, 0.62]) P.block(G, L.pale, u - 0.14, u + 0.14, -0.19, 0.19, z - 0.1, z + 0.36, { cap: null }); P.block(G, L.pale, -0.98, 0.98, -0.25, 0.25, z + 0.36, z + 0.47, { under: L.pale }); }
  // Racks beside the old building, in front of the glass, and under the council hall.
  for (let i = 0; i < 6; i++) hoop(P, B, [27.55, -8.3 - i * 1.65]); for (let i = 0; i < 4; i++) hoop(P, B, [22.7, -13.7 - i * 1.3], 0); hoop(P, B, [25.7, -16.7]);
  for (let i = 0; i < 8; i++) hoop(P, C, [14.25, 5.5 + i]); for (let i = 0; i < 4; i++) hoop(P, A, [2.6, 7.9 + i * 1.1]);
  bicycle(P, C, [14.3, 7.6], 184, "#23282c"); bicycle(P, C, [14.25, 10.42], 2, "#7c1f2a", { basket: true }); bicycle(P, B, [27.5, -9.82], 183, "#1f4b6e"); bicycle(P, B, [27.6, -13.12], 4, "#d9dbd6", { basket: true, lean: -6 }); bicycle(P, A, [2.65, 9.12], 2, "#2f5a3c");
  // Planting: the bed at the west side, the corner with the low wall, the hedge toward the park, and the strip at the glass.
  bed(P, B, [[0.1, -0.3], [2.5, -0.4], [2.95, -3], [2.9, -6], [2.1, -9.2], [1.2, -9], [-0.5, -6.8]], [[1.0, -1.3, 1.05, 1.5], [1.55, -3.1, 1.2, 1.75], [0.6, -4.3, 1.0, 1.9], [1.75, -5.3, 1.1, 1.55], [0.7, -6.6, 1.0, 1.7], [1.6, -7.7, 0.85, 1.25], [2.2, -1.9, 0.65, 0.9], [2.3, -4.2, 0.6, 0.8]], { many: 11, k: 1 });
  bed(P, B, [[18.2, -13], [23, -13], [23, -17.5], [23.3, -24], [21.8, -24.4], [21, -20.8], [19.4, -20], [17.8, -17.3], [16.7, -15]], [[19.4, -14.2, 0.95, 1.3], [21.4, -14.4, 1.0, 1.5], [22.2, -16.4, 0.95, 1.8], [20.3, -19.2, 1.0, 1.4], [18.3, -15.6, 0.85, 1.0]], { many: 17, tall: [0.6, 1.5], k: 2 });
  bed(P, B, [[9.0, -20.9], [12.1, -22.9], [16.4, -23.1], [16.2, -25.6], [11, -26], [7.5, -23.6], [5.2, -25.2], [4.6, -24.2]], [[10.2, -22.6, 0.95, 1.5], [12.6, -24, 1.1, 1.7], [14.9, -24.2, 1.1, 1.6], [8, -22.7, 0.9, 1.3]], { many: 18, tall: [0.9, 1.7], k: 3 });
  bed(P, B, rect(23.6, -17.62, 28.3, -17.15), [], { many: 9, tall: [0.25, 0.45], k: 4 });
  boulder(P, B, [11.6, -21.6], [0.48, 0.3], 1.15, L.rock, { k: 4, turn: 30 });
  // The gateway's corners: a broad yew at the old building, and a lamp and a signpost before a planter of palisades.
[[40.0, 2.8, 1.5, 7.0], [41.5, 2.4, 1.4, 5.4], [40.7, 1.3, 1.25, 6.2], [38.7, 2.8, 1.2, 4.8], [42.5, 3.1, 0.95, 3.1]].forEach(([x, y, r, h], i) => evergreen(P, B, [x, y], r, h, L.needles, { k: i + 1 }));
  bed(P, B, undefined, [[38.0, 3.7, 0.75, 1.2], [43.4, 2.0, 0.6, 0.7], [43.2, 3.9, 0.6, 0.55], [42.2, 4.0, 0.6, 0.65], [43.5, 3.0, 0.55, 0.5], [41.2, 4.0, 0.55, 0.7]], { k: 5 });
  P.rod(B, L.dark, [[43.35, 5.3, B.ground([43.35, 5.3])], [43.35, 5.3, B.ground([43.35, 5.3]) + 0.92]], 0.2, { sides: phone || light ? 7 : 14 });
  discLamp(P, B, [45.2, 18.3]);
  signpost(P, B, [43.35, 14.5], 90, L.signs, [[0, -1, 2.74], [1, -1, 2.565], [2, -1, 2.39], [3, -1, 2.215], [4, -1, 2.04], [5, 1, 2.6]]);
  const wall = [[42.4, 15.6], [43.3, 16.2], [43.5, 17.2], [43.5, 21.6]], zp = B.ground([43.5, 18]); if (light) edge(P, B, L.palisade, wall, 0.16, 0.6); else wall.slice(1).forEach((b, i) => { const a = wall[i], l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, Math.round(l / 0.17)); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; P.rod(B, L.palisade, [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, zp - 0.3], [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, zp + 0.6 + 0.012 * sin(k * 7 + i)]], 0.086, { sides: phone ? 5 : 9 }); } });
  bed(P, B, [[37, 14.2], [42.2, 14.2], [43.2, 16.6], [43.3, 21.4], [37, 21.4]], [[42.6, 14.6, 0.75, 1.0], [41.4, 14.7, 0.9, 1.3], [42.3, 17.4, 0.85, 1.4], [42.4, 19.4, 0.9, 1.5]], { many: 16, tall: [0.8, 1.6], k: 6, soil: false });
  // Low shrubs at the foot of the northern wing.
  bed(P, B, rect(15.3, 21.2, 16.7, 34.6), [], { many: 12, tall: [0.6, 1.0], k: 7 }); bed(P, B, rect(16.8, 20.9, 22.2, 22.0), [], { many: 6, tall: [0.6, 1.1], k: 8 });
}

/** The way up to the council hall from the south: broad steps, a ramp with railings, flags, and signs for the reserved parking spaces. */
export function forecourt(m, light, phone) {
  const P = pen(m, { phone, light }), high = 93.05, back = -6.2, foot = 92.6, ramp = [[9.95, -7.85], [12.25, -2.75], [13.95, -0.1]], wide = 1.5;
  const side = (k) => ramp.map((p, i) => { const [a, b] = [ramp[max(0, i - 1)], ramp[min(2, i + 1)]], l = hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - ((b[1] - a[1]) / l) * k, p[1] + ((b[0] - a[0]) / l) * k]; }), [left, right] = [side(wide / 2), side(-wide / 2)], rise = [foot + 0.05, high, high + 0.05];
  const level = ([x, y]) => max(A.ground([x, y]) + 0.044, high), terrace = [[4.7, 0.1], [4.7, back], [left[0][0] + 0.72, back], left[1], left[2]];
  if (!light) pave(P, A, L.arcs, terrace, 0, { turn: 90, up: level });
  P.wall(A, [4.7, 0.1], [4.7, back]).field(L.brick, 0, 0.1 - back, 92.3, high);
  // Three steps of granite, each a row of long blocks.
  for (let i = 0; i < 3; i++) { const y0 = back - (i + 1) * 0.4, z1 = high - i * 0.15, c = chances(5 + i); let x = 4.7; const end = 9.55 - i * 0.16; while (x < end - 0.05) { const w = min(end - x, light ? 9 : 1.1 + c() * 0.5), q = end - x - w < 0.4 ? end - x : w; P.block(A, L.granite, x + 0.004, x + q - 0.004, y0, y0 + 0.42, 92.2, z1); x += q; } }
  // The ramp between low walls of brick with stone on top.
  for (let i = 0; i < 2; i++) { const [a, b, c, d] = [right[i], right[i + 1], left[i + 1], left[i]], h = [rise[i], rise[i + 1], rise[i + 1], rise[i]], w = L.gray.size[0]; P.quad(L.gray, [a, b, c, d].map((p, j) => A([...p, h[j]])), { uv: [a, b, c, d].map(([x, y]) => [x / w + 40, y / w + 40]) }); }
  for (const [line, t, a, b] of [[left, 0.06, 0, 1], [right, 0.22, 1, 0]]) for (let i = 0; i < 2; i++) {
    const f = P.wall(A, line[i + a], line[i + b]), [zp, zq] = [rise[i + a], rise[i + b]], ring = [[0, 92.2], [f.long, 92.2], [f.long, zq + t], [0, zp + t]];
    f.solid(L.brick, ring, -0.24, 0); f.solid(L.granite, [[0, zp + t], [f.long, zq + t], [f.long, zq + t + 0.06], [0, zp + t + 0.06]], -0.26, 0.02);
  }
  if (!light) { pave(P, A, { ...L.guide, size: [0.6, 0.6] }, rect(9.0, -8.25, 10.9, -7.9), 0.035); const rails = (list, t) => list.map((p, i) => [...p, rise[i] + t]); railing(P, A, [[left[0][0] - 0.35, left[0][1] - 0.5, foot], ...rails(side(wide / 2 + 0.12), 0.08)]); railing(P, A, [[right[0][0] - 0.3, right[0][1] - 0.55, foot], ...rails(side(-wide / 2 - 0.12), 0.24)]); railing(P, A, [[4.95, -7.55, foot], [4.95, back, high], [4.95, back + 0.5, high]], { look: L.rail, second: 0, every: 2 }); }
  discLamp(P, A, [14.75, -3.7]);
  // Three flags on white poles.
  [[13.5, -7.75], [17.4, -7.75], [21.3, -7.75]].forEach(([x, y], k) => {
    const z = A.ground([x, y]); P.rod(A, plain(4, "#eceeec"), [[x, y, z - 0.1], [x, y, z + 7.8]], [0.055, 0.035], { sides: phone || light ? 5 : 10 }); if (light) return; P.turned(A, L.steel, [x, y], [[0.05, z + 7.78], [0.06, z + 7.84], [0, z + 7.9]], { sides: 8 });
    P.rod(A, plain(4, "#eceeec"), [[x, y, z + 7.55], [x + 1.15, y + 0.12, z + 7.55]], 0.014, { sides: 5 });
    const [nu, nv] = phone ? [3, 6] : [8, 20], S = (i, j) => { const u = i / nu, v = j / nv, w = sin(u * 5 + v * 3 + k * 2) * 0.1 * v + sin(v * 7 + k) * 0.05 * v; return A([x + 0.05 + u * 1.08 * (1 - 0.06 * v), y + 0.12 * u + w * (0.4 + u), z + 7.52 - v * 3.3]); };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) P.quad(L.flag, [S(i, j + 1), S(i + 1, j + 1), S(i + 1, j), S(i, j)], { uv: [[i, j + 1], [i + 1, j + 1], [i + 1, j], [i, j]].map(([a, b]) => [0.004 + (a / nu) * 0.992, 0.004 + (b / nv) * 0.992]) });
  });
  if (!light) for (const x of [13.0, 17.1]) { const z = A.ground([x, -8.35]); P.rod(A, L.steel, [[x, -8.35, z - 0.1], [x, -8.35, z + 2.2]], 0.03, { sides: 6 }); const f = P.wall(A, [x - 0.21, -8.39], [x + 0.21, -8.39]); f.box(L.steel, 0, 0.42, z + 1.7, z + 2.12, -0.02, 0); f.pane(L.blue, 0.015, 0.405, z + 1.715, z + 2.105, 0.016); const at = (list) => list.map(([u, h]) => [u, z + 1.7 + h]); f.sheet(plain(4, "#f3f4f2"), at([[0.13, 0.08], [0.175, 0.08], [0.175, 0.18], [0.26, 0.18], [0.3, 0.22], [0.3, 0.3], [0.26, 0.34], [0.13, 0.34]]), 0.032, { holes: [at([[0.175, 0.22], [0.175, 0.3], [0.255, 0.3], [0.255, 0.22]])] }); }
  // The stele with the plan of the town, on a foot red with rust.
  { const s = [3.0, -10.6], G = around(A, s, 20), z = A.ground(s); P.block(G, L.rust, -0.32, 0.32, -0.09, 0.09, z - 0.1, z + 0.32); P.block(G, L.dark, -0.28, 0.28, -0.06, 0.06, z + 0.32, z + 2.05); if (!light) { const f = P.wall(G, [-0.28, -0.06], [0.28, -0.06]); f.pane(plain(4, "#dfe3e0"), 0.04, 0.52, z + 1.0, z + 1.7, 0.016); f.pane(plain(4, "#7fa35a"), 0.08, 0.3, z + 1.1, z + 1.4, 0.032); f.pane(plain(4, "#8fb3c9"), 0.33, 0.47, z + 1.25, z + 1.62, 0.032); f.pane(plain(4, "#f0f1ee"), 0.04, 0.3, z + 1.8, z + 1.9, 0.016); } }
  bed(P, A, [[1.2, -0.4], [4.5, -0.4], [4.5, -7.4], [2.4, -8.4], [0.2, -6.6], [-0.2, -3]], [[3.7, -6.4, 0.75, 1.0], [3.6, -4.4, 0.8, 1.2], [2.0, -6.9, 0.8, 1.1]], { many: 10, tall: [0.7, 1.2], k: 11 });
  bed(P, A, [[14.6, -7.2], [13.4, -5.4], [15.4, -2.6], [16.8, -1], [19, -1.2], [24, -4.5], [27, -6.9], [22, -7.2]], [[15.6, -5.4, 0.9, 1.3], [17.2, -3.4, 1.1, 1.8], [18.6, -5.6, 0.95, 1.5], [20.8, -4.4, 1.1, 1.9], [22.8, -5.8, 1.0, 1.5]], { many: 19, tall: [0.9, 1.8], k: 12 });
  if (!light) for (const [x, y, r, h, k] of [[14.4, -6.9, 0.4, 0.5, 1], [15.5, -7.1, 0.32, 0.38, 2], [2.2, -8.7, 0.38, 0.42, 3]]) boulder(P, A, [x, y], [r, r * 0.75], h, L.rock, { k, turn: k * 50 });
}
