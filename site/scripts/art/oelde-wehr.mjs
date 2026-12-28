// Draws the weir with its level sensor on the Küttelbecke in Oelde, just east of Von-Büren-Allee, and puts it on the map as a detailed model. Run it from the main folder:
//   node site/scripts/art/oelde-wehr.mjs
// The spot and the way it is turned come from the state's 10 cm aerial photos. Sizes and heights are measured in a photo by LordV1st, in which the staff gauge on the wall gives the scale. Every picture on the model is drawn by the code below.
// The bed of the stream and the ground beside the wall are in places/de/oelde/extras/wehr-kuettelbecke.json.
import { chances, cloud, fromSvg, hash, mix, painted, putOnMap, rgb } from "./oelde-park-kit.mjs";
import { arc, frame, grid, pen, rad, relief, smooth, tone } from "./oelde-rathaus-kit.mjs";
import { cross, sub, unit } from "./tools.mjs";

const { abs, cos, floor, hypot, max, min, sin, tan } = Math;

// ---- Where it stands ----

/** From the wall's staff gauge, at 51.8137956, 8.1198990. x runs along the wall to the right, seen from the water, and y through the wall toward the land behind it. This far from the town hall, the grid of the kit is almost a meter off the state's, so its numbers are worked out backward from that spot. */
const F = frame(-1568.8, -1505.81, -66.62);
/** Where the staff gauge reads 0, in meters above the sea. */
const ZERO = 97.9;
/** A spot `u` meters along the wall, `v` in front of it, and at the height `z` on the staff gauge. */
const at = (u, v, z) => F([u, -v, z + ZERO]);
/** The same grid for the parts of the kit that count y toward the land. */
const G = ([x, y, z]) => at(x, -y, z);

/** The front of the wall: its corners, its top, and the two wings that come forward from them, `LONG` meters each and lower by `FALL` meters on every meter. */
const LEFT = -0.55, RIGHT = 1.92, TOP = 2.465, DEEP = -0.3, TURN = rad(48), LONG = 2.5, FALL = 0.53, THICK = 0.25;
/** The two wings. `on` gives the spot `d` meters along one and `out` in front of it. */
const WINGS = [[LEFT, -1], [RIGHT, 1]].map(([u, side]) => ({ side, on: (d, out = 0) => [u + side * (d * cos(TURN) - out * sin(TURN)), d * sin(TURN) + out * cos(TURN)] }));
const topOf = (d) => TOP - FALL * max(0, d);
/** The middle of the pipe behind the gate, and its radius. */
const PIPE = [0.67, 0.27], WIDE = 0.32;

// ---- Pictures ----

/** The whole wall laid flat, so that every stain is at its own spot: the left wing, the middle and the right wing, 7.5 m wide and 2.8 m high. */
const SHEET = [7.5, 2.8], MIDDLE = LONG - LEFT, WING = MIDDLE + RIGHT;
/** White plugs in the holes that held the formwork, and the joints between its boards. */
const PLUGS = [[MIDDLE - 1.75, 1.42], [MIDDLE - 0.8, 1.45], [MIDDLE + 0.18, 0.66], [MIDDLE + 1.18, 1.73], [MIDDLE + 1.86, 1.45], [WING + 1.15, 1.41]], JOINTS = [MIDDLE - 1.62, MIDDLE - 0.98, MIDDLE - 0.36, MIDDLE + 0.12, MIDDLE + 1.2, MIDDLE + 1.6, WING, WING + 0.62, WING + 1.4];
const concrete = () => {
  const fine = grid(512, (u, v) => cloud(u, v, 100, 3, 2)), wide = grid(256, (u, v) => cloud(u, v, 7, 8, 4)), run = grid(512, (u, v) => cloud(u + cloud(u, v, 9, 71, 2) * 0.01, v * 0.12, 46, 14, 4)), broad = grid(256, (u, v) => cloud(u, v * 0.08, 16, 22, 3));
  const [pale, gray, black, green] = ["#8f887b", "#675f54", "#2c2824", "#5a5d3c"].map(rgb);
  return relief(1920, 717, (u, v) => {
    const x = u * SHEET[0], z = (1 - v) * SHEET[1], d = x < LONG ? LONG - x : max(0, x - WING), below = topOf(d) - z, own = x - MIDDLE, grain = fine((u * 3) % 1, v) - 0.5, cloudy = wide(u, v);
    // Rain runs down from the upper edge and leaves dark streaks, most of them right of the sensor.
    const wet = below < 0 ? 0 : (0.75 + 0.5 * smooth(1.3, 1.45, own) * smooth(2, 1.85, own)) * (1 - smooth(0.5 + broad(u, 0.5) * 1.6, 2.4, below)), streak = max(0, min(1, wet * (0.62 + (run(u, v) - 0.45) * 1.1 + (broad(u, v) - 0.45) * 1.8 + (cloudy - 0.5) * 0.9)));
    const joint = min(...JOINTS.map((q) => abs(x - q))), seam = smooth(0.012, 0.003, joint) * 0.6 + smooth(0.05, 0, joint) * 0.2, strip = smooth(0.006, 0.018, own - 1.21) * smooth(0.006, 0.018, 1.33 - own) * smooth(0.86, 0.88, z);
    let c = mix(mix(gray, pale, (cloudy - 0.4) * 1.5 + strip * 0.7), black, streak * (1 - strip * 0.55));
    c = mix(c, green, smooth(0.8, 0.2, z) * (cloudy - 0.25) * 0.9 + smooth(0.12, 0, below) * 0.4).map((q) => (q + grain * (34 + strip * 30)) * (1 - seam * 0.6));
    const plug = min(...PLUGS.map(([a, b]) => hypot(x - a, z - b)));
    return [...mix(c, [196, 192, 180], smooth(0.024, 0.017, plug)), 0.6 + grain * (0.4 + strip * 0.8) - seam * 0.5];
  });
};
/** The upper edge of the wall, gray with lichen and moss. */
const lichen = () => { const fine = grid(256, (u, v) => cloud(u, v, 50, 31, 3)), wide = grid(256, (u, v) => cloud(u, v, 9, 37, 4)); return painted(512, 128, (u, v) => { const m = wide(u, v), f = fine(u, v) - 0.5; return mix(mix(rgb("#928c80"), rgb("#67614f"), (m - 0.45) * 2.6), rgb("#8b9238"), (wide((u + 0.4) % 1, (v + 0.3) % 1) - 0.58) * 4).map((c) => c + f * 60); }); };
/** Steel that has stood in the rain: soft patches, drips and a fine grain. White, so that each part's own color shows. */
const steel = () => { const fine = grid(256, (u, v) => cloud(u, v * 0.4, 80, 41, 2)), wide = grid(256, (u, v) => cloud(u, v, 5, 43, 4)), run = grid(256, (u, v) => cloud(u, v * 0.06, 40, 47, 3)); return painted(512, 512, (u, v) => { const k = 0.9 + (wide(u, v) - 0.5) * 0.36 + (fine(u, v) - 0.5) * 0.16 - max(0, run(u, v) - 0.62) * 0.8; return [255 * k, 253 * k, 249 * k]; }); };
/** Old wood that is nearly black, with pale lichen. The grain runs down the picture. */
const post = () => { const grain = grid(256, (u, v) => cloud(u, v * 0.08, 40, 51, 3)), wide = grid(256, (u, v) => cloud(u, v, 6, 53, 4)), spot = grid(256, (u, v) => cloud(u, v, 44, 57, 2)); return painted(128, 512, (u, v) => { const g = grain(u, v) - 0.5; return mix(mix(rgb("#54402f"), rgb("#33281f"), (wide(u, v) - 0.4) * 2), rgb("#8d917f"), smooth(0.66, 0.8, spot(u, v)) * smooth(0.45, 0.62, wide(v, u)) * 0.8).map((c) => c + g * 46); }); };

/** The figures of the staff gauge, as lines on a grid 4 wide and 7 high. */
const FIGURES = {
  0: "M0.5,-2 V-5 A1.5,1.5 0 0 1 3.5,-5 V-2 A1.5,1.5 0 0 1 0.5,-2 Z", 1: "M0.9,-5.3 L2.3,-6.6 V0", 2: "M0.5,-5.1 A1.5,1.45 0 0 1 3.5,-5 C3.5,-3.6 1.4,-2 0.5,-0.45 H3.7", 3: "M0.6,-5.4 A1.45,1.35 0 1 1 1.8,-3.8 A1.6,1.7 0 1 1 0.4,-1.7",
  4: "M2.4,-6.6 L0.4,-2 H3.8 M2.9,-3.6 V0", 5: "M3.4,-6.1 H1 L0.8,-3.7 A1.55,1.8 0 1 1 0.5,-1.6", 6: "M2.7,-6.6 L0.8,-3.2 M0.5,-2.1 A1.5,1.65 0 1 1 3.5,-2.1 A1.5,1.65 0 1 1 0.5,-2.1", 7: "M0.4,-6.1 H3.5 L1.4,0",
  8: "M0.75,-5.15 A1.25,1.35 0 1 1 3.25,-5.15 A1.25,1.35 0 1 1 0.75,-5.15 M0.5,-2 A1.5,1.55 0 1 1 3.5,-2 A1.5,1.55 0 1 1 0.5,-2", 9: "M1.3,0 L3.2,-3.4 M0.5,-4.5 A1.5,1.65 0 1 1 3.5,-4.5 A1.5,1.65 0 1 1 0.5,-4.5",
};
/** The staff gauge: a white board from 0.3 to 2.4 m. Every tenth of a meter has its figure on one side and its centimeters on the other, and the next one the other way around. Its picture is in millimeters, with the part above `SPLIT` beside the lower one. */
const GAUGE = [0.3, 2.4], SPLIT = 1.4, BOARD = 102, STEP = BOARD + 10, HIGH = 1100;
const gauge = () => {
  const tenth = (n) => {
    const upper = n >= 14, y = HIGH - (n - (upper ? 14 : 3)) * 100, left = n % 2 === 1, meter = n % 10 === 0, text = `${meter ? n / 10 : (n % 10) * 10}`, black = (x, from, w, h) => `<rect x="${x}" y="${-from - h}" width="${w}" height="${h}" fill="#191919"/>`;
    const figures = [...text].map((c, i) => `<path transform="translate(${(left ? 3 : 54) + (meter ? 12 : i * 23)} -6) scale(5.6 6.1)" d="${FIGURES[c]}" fill="none" stroke="${meter ? "#b3282d" : "#1d1d1d"}" stroke-width="0.95"/>`);
    return `<g transform="translate(${upper ? STEP : 0} ${y})"><path d="M0 0h${BOARD}" stroke="#7d7d78" stroke-width="1.4"/>${[0, 20, 40, 60, 80].map((q) => black(left ? 51 : 27, q, 24, 9)).join("")}${black(left ? 75 : 0, 0, 27, 49)}${figures.join("")}</g>`;
  };
  return fromSvg(STEP + BOARD, HIGH, `<rect width="${STEP + BOARD}" height="${HIGH}" fill="#e6e5de"/>${Array.from({ length: 21 }, (_, i) => tenth(i + 3)).join("")}`);
};
const PICTURES = [concrete(), lichen(), steel(), post(), gauge()];
const metal = (color) => ({ kind: 11, color, picture: 2, size: [1.1, 1.1], flat: tone(color, 0.9), under: 5 });
const L = {
  wall: { kind: 12, color: "#ffffff", picture: 0, size: SHEET, flat: "#4b4740", under: 1 }, edge: { kind: 11, color: "#ffffff", picture: 1, size: [2.4, 0.6], flat: "#86806f", under: 1 }, back: { kind: 1, color: "#7a756a" }, rim: { kind: 1, color: "#8f897c" },
  gate: metal("#8d8a88"), guide: metal("#a9adb0"), box: metal("#c3c0ba"), side: metal("#cddbe2"), arm: metal("#c6c6c1"), plate: metal("#a7a49d"), post: { kind: 11, color: "#ffffff", picture: 3, size: [0.3, 1.2], flat: "#46382c", under: 7 },
  gauge: { kind: 11, color: "#ffffff", picture: 4, size: [1, 1], flat: "#8d8c88", under: 4 }, board: { kind: 4, color: "#dddcd5" },
  zinc: { kind: 5, color: "#aeb2b2" }, bright: { kind: 5, color: "#d3d5d2" }, tube: { kind: 5, color: "#b3b3ae" }, dark: { kind: 4, color: "#25272a" }, shade: { kind: 7, color: "#2a2723" }, night: { kind: 7, color: "#070706" }, sensor: { kind: 4, color: "#b9c0c2" },
};

// ---- The parts ----

/** A square bar between two spots of the map, `wide` across and `tall` high. */
function beam(P, look, a, b, wide, tall = wide, { up = [0, 0, 1], ends = true } = {}) {
  const t = unit(sub(b, a)), s = unit(cross(t, up)), n = cross(s, t), long = hypot(...sub(b, a)), c = (p, i, k) => p.map((v, j) => v + s[j] * i * wide * 0.5 + n[j] * k * tall * 0.5), ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]], uv = (w) => [[0, 0], [w, 0], [w, long], [0, long]].map(([x, y]) => [x / 1.1, y / 1.1]);
  ring.forEach((p, i) => { const q = ring[(i + 1) % 4]; P.quad(look, [c(a, ...q), c(a, ...p), c(b, ...p), c(b, ...q)], { uv: uv(i % 2 ? tall : wide) }); });
  if (ends) { P.quad(look, ring.map((p) => c(a, ...p)), { uv: uv(wide) }); P.quad(look, [...ring].reverse().map((p) => c(b, ...p)), { uv: uv(wide) }); }
}
/** A shape seen from the side, as a list of [v, z] counterclockwise with v to the right, that reaches along the wall from `u0` to `u1`. `ends` is the look of its two sides. */
function profile(P, look, list, u0, u1, ends = look) {
  let far = 0;
  list.forEach((a, i) => { const b = list[(i + 1) % list.length], l = hypot(b[0] - a[0], b[1] - a[1]); P.quad(look, [at(u0, ...b), at(u0, ...a), at(u1, ...a), at(u1, ...b)], { uv: [[0, far + l], [0, far], [u1 - u0, far], [u1 - u0, far + l]].map((q) => q.map((v) => v / 1.1)) }); far += l; });
  for (let i = 1; i + 1 < list.length; i++) for (const [u, order] of [[u0, [0, i, i + 1]], [u1, [0, i + 1, i]]]) P.tri(ends, order.map((k) => at(u, ...list[k])), { uv: order.map((k) => list[k].map((v) => v / 1.1)) });
}
const rod = (P, look, list, r, o) => P.rod((p) => p, look, list.map((p) => at(...p)), r, o);

/** The concrete: the wall with its opening, both wings, and the pipe through the dam. */
function wall(P) {
  const W = P.wall(G, [0, 0], [1, 0]), [cu, cz] = PIPE, box = [cu - 0.4, cu + 0.4, DEEP, 0.66], hole = arc(cu, cz, WIDE, 0, 360, P.plain ? 14 : 40).slice(1);
  W.field(L.wall, LEFT, RIGHT, DEEP, TOP, { holes: [box], step: 0.6, shift: MIDDLE });
  W.sheet(L.wall, [[box[0], box[2]], [box[1], box[2]], [box[1], box[3]], [box[0], box[3]]], 0, { holes: [hole], shift: MIDDLE });
  // The end of the pipe shows as a pale ring with a broken edge. Behind it the pipe is dark.
  if (!P.light) W.solid(L.rim, hole.map(([u, z], i) => { const k = 1.07 + 0.035 * sin(i * 1.7) + 0.02 * sin(i * 4.1); return [cu + (u - cu) * k, cz + (z - cz) * k]; }), 0, 0.006, { holes: [hole] });
  W.solid(L.shade, hole, -0.9, 0, { front: false }); W.sheet(L.night, hole, -0.9);
  // The top follows the front, and its corners are cut at the same angle on both sides.
  const back = -THICK, bend = THICK * tan(TURN / 2), plan = ([u, v]) => [u, -v], edge = [[LEFT, 0], [RIGHT, 0], [RIGHT + bend, back], [LEFT - bend, back]];
  P.plate(G, L.edge, edge.map(plan), TOP, { step: 0.7 });
  const B = P.wall(G, ...[edge[2], edge[3]].map(plan)); B.field(L.back, 0, B.long, TOP - 0.5, TOP);
  for (const { side, on } of WINGS) {
    const flip = (list) => (side < 0 ? list : [...list].reverse()), front = flip([on(LONG), on(0)]), f = P.wall(G, ...front.map(plan)), n = P.plain ? 2 : 4;
    for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((k) => (k / n) * LONG), [d0, d1] = side < 0 ? [LONG - a, LONG - b] : [a, b]; f.sheet(L.wall, [[a, DEEP], [b, DEEP], [b, topOf(d1)], [a, topOf(d0)]], 0, { shift: side < 0 ? 0 : WING }); }
    const [a, b, c, d] = [on(0), on(LONG), on(LONG, back), [side < 0 ? LEFT - bend : RIGHT + bend, back]], z = [0, LONG, LONG, 0].map(topOf), spots = [a, b, c, d].map(([u, v], i) => at(u, v, z[i])), uv = [[0, 0], [LONG, 0], [LONG, THICK], [0, THICK]].map(([x, y]) => [x / 2.4, y / 0.6]), way = side < 0 ? [0, 3, 2, 1] : [0, 1, 2, 3];
    P.quad(L.edge, way.map((i) => spots[i]), { uv: way.map((i) => uv[i]) });
    const foot = (p) => at(...p, DEEP), end = [foot(b), foot(c), spots[2], spots[1]], rear = [foot(c), foot(d), spots[3], spots[2]];
    for (const q of [end, rear]) P.quad(L.back, side < 0 ? [q[1], q[0], q[3], q[2]] : q);
  }
}

/** The staff gauge, in two pieces that touch. */
function staff(P) {
  const W = P.wall(G, [0, 0], [1, 0]), [u0, u1] = [-0.05, 0.052], width = STEP + BOARD;
  W.box(L.board, u0, u1, ...GAUGE, 0, 0.03, { skip: "f" });
  W.pane(L.gauge, u0, u1, GAUGE[0], SPLIT, 0.03, { part: [0, 0, BOARD / width, 1] });
  W.pane(L.gauge, u0, u1, SPLIT, GAUGE[1], 0.03, { part: [STEP / width, 1 - ((GAUGE[1] - SPLIT) * 1000) / HIGH, 1, 1] });
}

/** Railings of round tubes on bolted feet: one above the middle, and one on each wing that slopes with it. */
function railings(P) {
  const R = 0.03, tall = 1.01, back = -0.13, foot = (p, along) => { if (P.plain) return; const z = 0.008; beam(P, L.zinc, ...[-1, 1].map((k) => at(p[0] + along[0] * k * 0.07, p[1] + along[1] * k * 0.07, p[2] + along[2] * k * 0.07 + z)), 0.11, 0.014); for (const k of [-1, 1]) rod(P, L.zinc, [0, 0.035].map((h) => [p[0] + along[0] * k * 0.052, p[1] + along[1] * k * 0.052, p[2] + along[2] * k * 0.052 + h]), 0.009, { sides: 6 }); };
  const [l, r] = [-0.505, 1.887], up = (p, h) => [p[0], p[1], p[2] + h], frameOf = (posts, along) => {
    const [first, last] = [posts[0], posts.at(-1)];
    rod(P, L.zinc, [first, up(first, tall), up(last, tall), last], R);
    for (const p of posts.slice(1, -1)) rod(P, L.zinc, [p, up(p, tall)], R);
    rod(P, L.zinc, [up(first, tall / 2), up(last, tall / 2)], R * 0.9);
    for (const p of posts) foot(p, along);
  };
  frameOf([[l, back, TOP], [r, back, TOP]], [1, 0, 0]);
  for (const { on } of WINGS) { const [a, b] = [on(0), on(1)]; frameOf([0.11, 1.19, 2.23].map((d) => [...on(d, back), topOf(d)]), unit([b[0] - a[0], b[1] - a[1], -FALL])); }
}

/** The gate of steel in its guides, half open above the pipe, with the spindle that lifts it and the housing of its drive. */
function gate(P) {
  const W = P.wall(G, [0, 0], [1, 0]), box = (look, u0, u1, z0, z1, d0, d1, o) => W.box(look, u0, u1, z0, z1, d0, d1, o);
  for (const [u0, u1] of [[0.246, 0.29], [1.015, 1.059]]) { box(L.guide, u0, u1, DEEP, 1.375, 0, 0.085, { skip: "b" }); if (!P.plain) box(L.shade, u0 + 0.017, u1 - 0.015, DEEP, 1.377, 0.08, 0.087, { skip: "b" }); }
  box(L.gate, 0.29, 1.015, 0.668, 1.385, 0, 0.05); box(L.gate, 0.29, 1.015, 0.614, 0.668, 0, 0.075);
  if (P.light) return box(L.box, 0.6, 0.935, 3.5, 3.88, 0, 0.32);
  for (const z of [0.845, 1.028, 1.204, 1.378]) box(L.gate, 0.29, 1.015, z, z + 0.009, 0.05, 0.115, { tint: "#d8d6d2" });
  for (const u of [0.292, 1.003]) box(L.gate, u, u + 0.01, 0.845, 1.385, 0.05, 0.115, { tint: "#e6e4e0" });
  for (const u of [0.628, 0.692]) box(L.gate, u, u + 0.007, 1.31, 1.38, 0.05, 0.11);
  // The foot of the spindle: a plate with two cheeks.
  box(L.plate, 0.565, 0.747, 1.387, 1.4, 0.05, 0.19); for (const s of [-1, 1]) W.solid(L.plate, [[0.656, 1.4], [0.656 + s * 0.08, 1.4], [0.656 + s * 0.072, 1.425], [0.656 + s * 0.035, 1.465], [0.656, 1.465]], 0.112, 0.124);
  const lift = (u) => [u, 0.12];
  rod(P, L.tube, [[...lift(0.656), 1.4], [...lift(0.658), 2.25]], 0.0275, { sides: P.phone ? 7 : 14 }); rod(P, L.tube, [[...lift(0.658), 2.245], [...lift(0.662), 3.37]], 0.0425, { sides: P.phone ? 8 : 18 }); rod(P, L.dark, [[...lift(0.662), 3.36], [...lift(0.662), 3.5]], 0.05, { sides: P.phone ? 8 : 18 });
  for (const [u0, u1, z0, z1, d] of [[0.547, 0.774, 2.38, 2.43, 0.09], [0.547, 0.774, 2.205, 2.26, 0.09], [0.56, 0.755, 1.74, 1.8, 0.02]]) box(L.plate, u0, u1, z0, z1, 0, d);
  box(L.dark, 0.61, 0.706, 1.745, 1.795, 0.02, 0.157);
  // The cables run down in a thin pipe behind it, and through a bright one to the left wing.
  rod(P, L.plate, [[0.747, 0.05, 2.31], [0.747, 0.05, 3.5]], 0.013, { sides: 6 }); rod(P, L.dark, [[0.747, 0.05, 2.36], [0.747, 0.05, 2.22], [0.735, 0.04, 2.18], [0.6, 0.03, 2.18]], 0.011, { sides: 6 });
  const wing = WINGS[0], [e, g] = [wing.on(0.02, 0.03), wing.on(0.76, 0.03)];
  rod(P, L.bright, [[0.61, 0.03, 2.18], [-0.456, 0.03, 2.18], [...e, 2.15], [...g, 1.71]], 0.012, { sides: 7 }); rod(P, L.dark, [[...g, 1.712], [...wing.on(0.79, 0.03), 1.69]], 0.016, { sides: 7 });
  // The housing. Its upper edge is bent toward the front.
  profile(P, L.box, [[0, 3.52], [0.35, 3.52], ...arc(0.17, 3.72, 0.18, 0, 90, P.phone ? 3 : 8), [0, 3.9]], 0.605, 0.935, L.side); box(L.guide, 0.6, 0.94, 3.645, 3.652, 0.3, 0.353); box(L.dark, 0.63, 0.92, 3.49, 3.522, 0.02, 0.33, { skip: "t" });
}

/** The rack in front of the pipe: eight bent bars that hang from a hinge, with more bars at both sides. */
function rack(P) {
  const W = P.wall(G, [0, 0], [1, 0]), thin = { sides: P.phone ? 4 : 7 }, bars = [0.233, 0.364, 0.488, 0.591, 0.696, 0.805, 0.932, 1.052], r = 0.0085, bend = (u) => [u + 0.05, 0.4, 0.735], foot = (u) => [u + 0.075, 0.52, 0.05];
  rod(P, L.bright, [[0.142, 0.12, 0.833], [1.138, 0.12, 0.833]], 0.014, { sides: P.phone ? 5 : 9 });
  for (const u of bars) rod(P, L.bright, [[u, 0.12, 0.825], bend(u), foot(u)], r, thin);
  rod(P, L.bright, [bend(bars[0]), bend(bars.at(-1))].map((p) => [p[0], p[1] + 0.008, 0.71]), 0.005, { sides: 4 });
  for (const [u, to] of [[0.225, bars[0]], [1.085, bars.at(-1)]]) {
    rod(P, L.tube, [[u, 0.1, 0.83], [u, 0.1, 0]], r, thin);
    for (const z of [0.7, 0.55, 0.4, 0.25]) { const k = (0.735 - (z - 0.12)) / 0.685, [a, b] = [bend(to), foot(to)]; rod(P, L.tube, [[u, 0.1, z], a.map((v, i) => v + (b[i] - v) * k)], r, thin); }
  }
  for (const [u0, u1, s] of [[0.094, 0.194, 1], [1.112, 1.21, -1]]) { W.box(L.plate, u0, u1, 0.778, 0.878, 0, 0.03); const u = s > 0 ? u1 - 0.012 : u0; W.box(L.plate, u, u + 0.012, 0.785, 0.878, 0.03, 0.16); for (const z of [0.8, 0.856]) W.boss(L.tube, [s > 0 ? u0 + 0.03 : u1 - 0.03, z], [[0.011, 0.03], [0.011, 0.045], [0, 0.045]], { sides: 6 }); }
  for (const [u0, u1, z0, z1] of [[0.112, 0.24, 0.4, 0.557], [1.062, 1.165, 0.39, 0.546]]) { const c = 0.03; W.solid(L.plate, [[u0 + c, z0], [u1, z0], [u1, z1], [u0 + c, z1], [u0, z1 - c], [u0, z0 + c]], 0, 0.04); for (const z of [0.47, 0.51]) W.boss(L.tube, [(u0 + u1) / 2, z], [[0.01, 0.04], [0.01, 0.052], [0, 0.052]], { sides: 6 }); }
}

/** The level sensor: a square tube on the wall that leans out over the water, and at its end the probe, which looks down. */
function sensor(P) {
  const foot = [1.011, 0.115, 1.436], knee = [1.011, 0.115, 2.87], end = [0.885, 1.8, 3.56], [a, b, c] = [foot, knee, end].map((p) => at(...p)), wide = 0.062;
  beam(P, L.arm, a, b, wide, 0.06, { up: sub(at(0, 1, 0), at(0, 0, 0)) }); beam(P, L.arm, b, c, wide, 0.07);
  if (P.light) return;
  const W = P.wall(G, [0, 0], [1, 0]);
  for (const z of [2.08, 1.785, 1.48]) { W.box(L.arm, 0.888, 1.149, z, z + 0.058, 0, 0.012); W.box(L.plate, 0.96, 1.062, z + 0.004, z + 0.054, 0.012, 0.085); for (const u of [0.915, 1.12]) W.boss(L.tube, [u, z + 0.029], [[0.012, 0.012], [0.012, 0.026], [0, 0.026]], { sides: 6 }); }
  // The probe hangs below a short piece across the end of the arm.
  beam(P, L.arm, at(0.86, 1.8, 3.578), at(1.03, 1.8, 3.578), 0.06, 0.06); W.box(L.dark, 0.955, 1.006, 3.553, 3.603, 1.829, 1.8315, { skip: "lrtb" }); W.boss(L.tube, [0.98, 3.578], [[0.014, 1.831], [0.014, 1.842], [0, 1.842]], { sides: 6 });
  W.box(L.sensor, 0.93, 1.022, 3.462, 3.546, 1.76, 1.845); rod(P, L.dark, [[0.976, 1.802, 3.463], [0.976, 1.802, 3.425]], [0.03, 0.036], { sides: 12 });
}

/** Five wooden posts in the stream that hold back branches, and what has gathered there and in front of the rack. */
function drift(P) {
  for (const [i, u] of [-0.66, -0.47, -0.3, -0.155, -0.007].entries()) { const lean = (hash(i, 2) - 0.5) * 0.03; beam(P, L.post, at(u + 0.037, 9.54, -0.2), at(u + 0.037 + lean, 9.54, 1.05 + (hash(i, 5) - 0.5) * 0.02), 0.075, 0.075, { up: sub(at(0, 1, 0), at(0, 0, 0)) }); }
  if (P.light) return;
  const c = chances(97), looks = ["#5b412c", "#3d2b1e", "#7d5f42", "#2e2219", "#6d3b22"].map((color) => ({ kind: 7, color }));
  const heap = (n, spot, long, thick) => { for (let i = 0; i < n; i++) { const [u, v, z] = spot(c(), c(), c()), a = (c() - 0.5) * 1.5 + (c() < 0.2 ? 1.2 : 0), l = long * (0.35 + c()), rise = (c() - 0.5) * 0.12, d = [cos(a) * l * 0.5, sin(a) * l * 0.35]; rod(P, looks[floor(c() * looks.length)], [[u - d[0], v - d[1], z - rise], [u, v + (c() - 0.5) * 0.05, z + c() * 0.02], [u + d[0], v + d[1], z + rise]], thick * (0.5 + c()), { sides: 4, ends: false }); } };
  heap(P.phone ? 16 : 70, (a, b, h) => [-0.75 + a * 0.95, 9.63 + b * 0.12, 0.49 + h * 0.1], 0.5, 0.007);
  heap(P.phone ? 14 : 60, (a, b, h) => [0.72 + a * 0.55, 0.5 + b * 0.16, 0.22 + h * 0.11 * (1 - abs(a - 0.5))], 0.3, 0.006);
  heap(P.phone ? 6 : 26, (a, b, h) => [0.2 + a * 0.45, 0.48 + b * 0.12, 0.21 + h * 0.06], 0.26, 0.005);
}

/** The frame of square tubes across the outlet behind the dam. */
function outlet(P) {
  const [l, r] = [[-2.15, -29], [1.13, -29.75]], w = 0.09, high = 3.3, foot = (p) => F.ground([p[0], -p[1]]) - ZERO - 0.1, on = (k, z) => at(l[0] + (r[0] - l[0]) * k, l[1] + (r[1] - l[1]) * k, z);
  for (const p of [l, r]) beam(P, L.guide, at(...p, foot(p)), at(...p, high - w / 2), w, w, { up: sub(at(...r, 0), at(...l, 0)) });
  beam(P, L.guide, on(-0.014, high), on(1.014, high), w); beam(P, L.guide, on(0.43, high - w), on(0.985, 1.75), w * 0.8);
}

const draw = (m, light, phone) => { const P = pen(m, { light, phone }); wall(P); railings(P); gate(P); sensor(P); drift(P); outlet(P); if (!light) { staff(P); rack(P); } else staff(P); };

await putOnMap("wehr-kuettelbecke", {
  name: "Wehr Küttelbecke mit Pegelmesser", spot: F.park([0.68, 0]), source: "https://www.bezreg-koeln.nrw.de/geobasis-nrw/produkte-und-dienste/luftbild-und-satellitenbildinformationen/aktuelle-luftbild-und-0", open: false, phone: true, fine: 0.003, draw,
  notes: "Drawn by code. Spot and direction from the state's aerial photos of 2020 to 2026. Sizes and heights measured in a photo by LordV1st of December 2026, with the staff gauge as the scale. Estimated: how thick the wall is and its back, how deep the housing of the drive is, the make and the shape of the probe, small bolts, each branch, and the brace and posts of the frame behind the dam. The gate is drawn as open as in the photo. No live data.",
}, PICTURES);
