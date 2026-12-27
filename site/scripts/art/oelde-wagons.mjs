// The cars of the two trains that stop in Oelde, drawn for the moments when someone stands beside them.
// The lengths, widths, wheels, doors and windows are measured from the makers' own data sheets: Siemens AG 2016, "Desiro HC RRX", and Stadler Pankow, "Elektrischer Niederflurtriebzug FLIRT, Typ 428". The shape of the fronts, the colors and the lettering follow open photos of an RE 6 in Hamm and a eurobahn in Bielefeld. The seats and what hangs under the floor are estimates.
// In every car x runs toward the front from its middle, y to the left and z up from the top of the rails, in meters.
const { abs, cos, max, min, PI, sin, sign } = Math;
const mix = (a, b, t) => a + (b - a) * t, uniq = (list) => [...new Set(list.map((v) => Math.round(v * 1000) / 1000))].sort((a, b) => a - b);
/** Reads a list of [height, value] at any height in between. */
const along = (list) => (z) => { if (z <= list[0][0]) return list[0][1]; for (let i = 1; i < list.length; i++) if (z <= list[i][0]) return mix(list[i - 1][1], list[i][1], (z - list[i - 1][0]) / (list[i][0] - list[i - 1][0])); return list.at(-1)[1]; };
const RUBBER = "#1b1d1f", PANE = ["#20272b", "tinted"], IRON = "#4b4744", DARK = "#26282a", WHEEL = "#6d6a67", LED = "#ff9a2e";

/** One side of a car, from its section below the roof. `holes` are [x0, x1, z0, z1], and `paint` says the color at a spot. */
function side(s, y, { section, x0, x1, holes = [], xs = [], zs = [], paint }) {
  const wide = along(section), X = uniq([x0, x1, ...xs, ...holes.flatMap((h) => [h[0], h[1]])]).filter((x) => x > x0 - 0.002 && x < x1 + 0.002), low = section[0][0], high = section.at(-1)[0], Z = uniq([...section.map((p) => p[0]), ...zs, ...holes.flatMap((h) => [h[2], h[3]])]).filter((z) => z > low - 0.002 && z < high + 0.002);
  for (let j = 0; j + 1 < Z.length; j++) {
    const [a, b] = [Z[j], Z[j + 1]], m = (a + b) / 2;
    let from = null, color = null;
    for (let i = 0; i < X.length; i++) {
      const x = i + 1 < X.length ? (X[i] + X[i + 1]) / 2 : null, own = x === null || holes.some((h) => x > h[0] && x < h[1] && m > h[2] && m < h[3]) ? null : paint(x, m);
      if (JSON.stringify(own) === JSON.stringify(color)) continue;
      if (color) s.face(color, [from, y * wide(a), a], [X[i], y * wide(a), a], [X[i], y * wide(b), b], [from, y * wide(b), b]);
      from = X[i]; color = own;
    }
  }
}
/** A window in a hole of the side: a pane that lies a little behind the wall, a dark edge, and perhaps a part at the top that opens. */
function glaze(s, y, wide, [x0, x1, z0, z1], { edge = 0.045, tilt = false, out = 0.012 } = {}) {
  const at = (x, z, d) => [x, y * (wide(z) + d), z], piece = (p, a, b, c, d, by) => s.face(p, at(a, c, by), at(b, c, by), at(b, d, by), at(a, d, by));
  piece(PANE, x0, x1, z0, z1, -0.02);
  for (const q of [[x0, x1, z0, z0 + edge], [x0, x1, z1 - edge, z1], [x0, x0 + edge, z0 + edge, z1 - edge], [x1 - edge, x1, z0 + edge, z1 - edge]]) piece([RUBBER, "gloss"], ...q, out);
  if (tilt) { const z = z1 - (z1 - z0) * 0.22; piece([RUBBER, "gloss"], x0 + edge, x1 - edge, z - 0.018, z + 0.018, out); }
}
/** Both leaves of every door on both sides, as four shapes that slide apart. A leaf is 1 cm outside the wall, so it can go past it. */
function doors(k, name, list, wide, { paint, window: [low, high], out = 0.07 }) {
  const leaves = {};
  for (const y of [1, -1]) for (const way of [1, -1]) {
    const s = k.shape(`${name}-door-${y > 0 ? "l" : "r"}${way > 0 ? "f" : "b"}`), span = (list[0][1] - list[0][0]) / 2;
    for (const [x0, x1, z0, z1] of list) {
      const m = (x0 + x1) / 2, [a, b] = way > 0 ? [m + 0.006, x1] : [x0, m - 0.006], w = (b - a) * 0.27, pane = [a + w, b - w, z0 + low, z0 + high], own = (z) => wide(z) + 0.01;
      side(s, y, { section: [[z0, own(z0)], [z1, own(z1)]], x0: a, x1: b, holes: [pane], paint: () => [paint, "gloss"] });
      glaze(s, y, own, pane);
      // The rubber where the two leaves meet, and the button beside it.
      const e = way > 0 ? a : b; s.box([RUBBER, "plain"], min(e, e + way * 0.03), max(e, e + way * 0.03), min(y * own(z0), y * (own(z0) + 0.012)), max(y * own(z0), y * (own(z0) + 0.012)), z0 + 0.02, z1 - 0.02);
      if (way > 0) s.tube(["#dfe3e2", "gloss"], [a + 0.13, y * own(z0 + 1), z0 + 0.95], [a + 0.13, y * (own(z0 + 1) + 0.03), z0 + 0.95], 0.045, 0.045, 10);
    }
    leaves[`${name}-door-${y > 0 ? "l" : "r"}${way > 0 ? "f" : "b"}`] = [way * (span - 0.03), y * out];
  }
  return leaves;
}
/** What is around a doorway: its dark edge, a step, and a light over the way in. */
function doorway(s, [x0, x1, z0, z1], wide, step = "#8d9092") {
  for (const y of [1, -1]) {
    const w = wide(z0);
    for (const x of [x0, x1 - 0.05]) s.box(DARK, x, x + 0.05, min(y * (w - 0.16), y * (w - 0.005)), max(y * (w - 0.16), y * (w - 0.005)), z0, z1);
    s.box(DARK, x0, x1, min(y * (w - 0.16), y * (w - 0.005)), max(y * (w - 0.16), y * (w - 0.005)), z1 - 0.06, z1);
    s.box(step, x0 + 0.05, x1 - 0.05, min(y * (w - 0.2), y * (w + 0.09)), max(y * (w - 0.2), y * (w + 0.09)), z0 - 0.05, z0);
    s.box(["#f7c11e", "indoor"], x0 + 0.05, x1 - 0.05, min(y * (w - 0.2), y * (w - 0.1)), max(y * (w - 0.2), y * (w - 0.1)), z0, z0 + 0.004);
  }
}
/** Rows of seats for two on both sides of the way through. They face each other in turn. */
function seats(s, x0, x1, floor, { cloth, wide = 1.32, pitch = 0.88 }) {
  const n = Math.floor((x1 - x0) / pitch), step = (x1 - x0) / max(1, n);
  for (let i = 0; i < n; i++) { const x = x0 + step * (i + 0.5), way = i % 2 ? 1 : -1; for (const y of [1, -1]) { const [a, b] = y > 0 ? [wide - 0.98, wide - 0.06] : [0.06 - wide, 0.98 - wide]; s.box([cloth, "indoor"], x - 0.24, x + 0.24, a, b, floor + 0.32, floor + 0.46); const q = x + way * 0.27; s.box([cloth, "indoor"], q - 0.05, q + 0.05, a, b, floor + 0.4, floor + 1.16); } }
}
/** A room: its floor, its ceiling with two rows of lamps, and light walls below and above the windows, with a gap for each of its `doors`. */
function room(s, x0, x1, floor, ceiling, wide, [low, high], doors = []) {
  s.face(["#5d6063", "indoor"], [x0, -wide, floor], [x1, -wide, floor], [x1, wide, floor], [x0, wide, floor]).face(["#dcdcd6", "indoor"], [x0, -wide, ceiling], [x1, -wide, ceiling], [x1, wide, ceiling], [x0, wide, ceiling]);
  for (const y of [0.55, -0.55]) s.box(["#fff6e2", "lamp"], x0 + 0.2, x1 - 0.2, y - 0.07, y + 0.07, ceiling - 0.03, ceiling - 0.01);
  const ends = [x0, ...[...doors].sort((a, b) => a[0] - b[0]).flatMap((d) => [d[0], d[1]]), x1];
  for (let i = 0; i < ends.length; i += 2) for (const y of [1, -1]) for (const [a, b] of [[floor, low], [high, ceiling]]) if (b > a && ends[i + 1] > ends[i]) s.face(["#cfcfc9", "indoor"], [ends[i], y * (wide - 0.01), a], [ends[i + 1], y * (wide - 0.01), a], [ends[i + 1], y * (wide - 0.01), b], [ends[i], y * (wide - 0.01), b]);
}
/** One axle with its wheels, and the boxes at its ends. */
function axle(s, x, r) {
  s.tube(IRON, [x, -0.7, r], [x, 0.7, r], 0.085, 0.085, 8);
  for (const y of [1, -1]) s.tube(WHEEL, [x, y * 0.7, r], [x, y * 0.835, r], r, r, 20).tube("#8f8b86", [x, y * 0.836, r], [x, y * 0.842, r], r * 0.86, r * 0.86, 20).tube(IRON, [x, y * 0.83, r], [x, y * 1.12, r], 0.14, 0.12, 10).box(IRON, x - 0.17, x + 0.17, min(y * 0.9, y * 1.1), max(y * 0.9, y * 1.1), r - 0.13, r + 0.2);
}
/** A bogie with two axles. `half` leaves out one end, for a bogie that carries two cars. */
function bogie(s, x, base, r, half = 0) {
  const ends = [-base / 2, base / 2].filter((d) => !half || Math.sign(d) !== half);
  for (const d of ends) axle(s, x + d, r);
  const [a, b] = half ? [half > 0 ? x - base / 2 - 0.35 : x, half > 0 ? x : x + base / 2 + 0.35] : [x - base / 2 - 0.45, x + base / 2 + 0.45];
  for (const y of [1, -1]) {
    s.bar(IRON, [a, y * 1.02, r + 0.26], [b, y * 1.02, r + 0.26], 0.16, 0.2);
    for (const d of ends) for (const e of [-0.24, 0.24]) s.tube("#7b7671", [x + d + e, y * 1.02, r + 0.02], [x + d + e, y * 1.02, r + 0.2], 0.07, 0.07, 8);
    if (!half) s.bar(IRON, [x - 0.55, y * 1.02, r + 0.1], [x + 0.55, y * 1.02, r + 0.1], 0.14, 0.3).tube("#2f3132", [x, y * 1.0, r + 0.3], [x, y * 1.0, r + 0.62], 0.24, 0.2, 12).tube("#8d8880", [x + 0.35, y * 1.1, r + 0.18], [x + 1.05, y * 1.12, r + 0.05], 0.045, 0.045, 8);
  }
  if (!half) { s.box("#393634", x - 0.35, x + 0.35, -1.0, 1.0, r + 0.02, r + 0.3); for (const d of ends) s.box("#3f3c39", x + d * 0.45 - 0.32, x + d * 0.45 + 0.32, -0.62, 0.62, r - 0.22, r + 0.24); }
}
/** The bow that takes the current from the wire, with its hinge toward the front (1) or the back (-1). */
function bow(s, x, base, way, top = 5.4) {
  const p = "#3f4447", knee = [x + way * 1.25, base + (top - base) * 0.5], head = [x - way * 0.25, top];
  for (const y of [0.42, -0.42]) { s.bar(p, [x - 0.8, y, base + 0.12], [x + 0.8, y, base + 0.12], 0.07); for (const e of [-0.7, 0.7]) s.tube("#a5532f", [x + e, y, base - 0.12], [x + e, y, base + 0.1], 0.07, 0.05, 8); }
  for (const e of [-0.8, 0.8]) s.bar(p, [x + e, -0.45, base + 0.12], [x + e, 0.45, base + 0.12], 0.07);
  s.tube(p, [x - way * 0.55, 0, base + 0.15], [knee[0], 0, knee[1]], 0.06, 0.05, 8).tube(p, [x - way * 0.25, 0.1, base + 0.12], [knee[0] - way * 0.1, 0.1, knee[1] - 0.05], 0.022, 0.022, 6);
  for (const y of [1, -1]) s.tube(p, [knee[0], 0, knee[1]], [head[0], y * 0.42, head[1] - 0.1], 0.035, 0.028, 6);
  for (const e of [-0.17, 0.17]) { s.bar("#2a2c2d", [head[0] + e, -0.52, top], [head[0] + e, 0.52, top], 0.05, 0.035); for (const y of [1, -1]) s.bar(p, [head[0] + e, y * 0.52, top], [head[0] + e, y * 0.8, top - 0.1], 0.04, 0.03).bar(p, [head[0] + e, y * 0.8, top - 0.1], [head[0] + e, y * 0.9, top - 0.26], 0.035, 0.03); }
  for (const y of [0.42, -0.42]) s.bar(p, [head[0] - 0.17, y, top - 0.05], [head[0] + 0.17, y, top - 0.05], 0.03);
}
/** The bellows at one end of a car, up to the middle of the gap to the next one. */
function bellows(s, x, way, gap, w, low, high) {
  const n = 4, d = gap / n;
  s.box("#131415", min(x, x + way * gap), max(x, x + way * gap), -w + 0.09, w - 0.09, low + 0.09, high - 0.09);
  for (let i = 0; i < n; i++) { const a = x + way * d * (i + 0.2), b = x + way * d * (i + 0.8); s.box("#2b2d2f", min(a, b), max(a, b), -w, w, low, high); }
}
/** The far wall of a car, over its whole section. */
const wallAt = (s, p, x, section) => s.face(p, ...section.map(([z, w]) => [x, w, z]), ...[...section].reverse().filter(([, w]) => w > 0.001).map(([z, w]) => [x, -w, z]));

/** A front that is round from side to side. At every height it is part of an ellipse with square shoulders, `power` 2 for a true one. */
function front({ seam, tip, power, half, profile }) {
  const wide = along(half), reach = along(profile), deep = (z) => max(0.012, tip - reach(z) - seam);
  const xAt = (y, z) => seam + deep(z) * (max(0, 1 - min(1, abs(y) / wide(z)) ** power)) ** (1 / power);
  const yAt = (x, z) => (x <= seam ? wide(z) : wide(z) * (max(0, 1 - min(1, (x - seam) / deep(z)) ** power)) ** (1 / power));
  return {
    xAt, yAt, wide,
    /** Draws it. `edges` say how far out each region ends, from the middle, and `paint` its color at a height. The last region goes on to the side of the car. */
    draw(s, rows, edges, steps, paint) {
      const end = PI / 2;
      const cross = (r, z) => { const inner = r ? min(edges[r - 1](z), wide(z) * 0.999) : 0, last = r === edges.length, turn = (y) => Math.asin(min(1, (y / wide(z)) ** (power / 2))), a = turn(inner), b = last ? end : turn(min(edges[r](z), wide(z) * 0.999)); return Array.from({ length: steps[r] + 1 }, (_, i) => { const t = mix(a, b, i / steps[r]), y = wide(z) * sin(t) ** (2 / power); return [seam + deep(z) * max(0, cos(t)) ** (2 / power), y, z]; }); };
      for (let r = 0; r <= edges.length; r++) for (const y of r ? [1, -1] : [0]) for (let i = 0; i + 1 < rows.length; ) {
        const color = paint(r, (rows[i] + rows[i + 1]) / 2); let j = i + 1;
        while (j + 1 < rows.length && JSON.stringify(paint(r, (rows[j] + rows[j + 1]) / 2)) === JSON.stringify(color)) j++;
        if (color) s.skin(color, rows.slice(i, j + 1).map((z) => { const line = cross(r, z); return y ? line.map(([a, b, c]) => [a, b * y, c]) : [...line.slice(1).reverse().map(([a, b, c]) => [a, -b, c]), ...line]; }));
        i = j;
      }
    },
    /** A patch that lies on its side, between two x at each height. */
    patch(s, p, y, rows, lift = 0.014, n = 6) { s.skin(p, rows.map(([z, a, b]) => Array.from({ length: n + 1 }, (_, i) => { const x = mix(a, b, i / n); return [x + lift * 0.5, y * (yAt(x, z) + lift), z]; }))); },
    /** A patch that lies on its face, between two y at each height. */
    face(s, p, rows, lift = 0.014, n = 6) { s.skin(p, rows.map(([z, a, b]) => Array.from({ length: n + 1 }, (_, i) => { const y = mix(a, b, i / n); return [xAt(y, z) + lift, y * (1 + lift * 0.5), z]; }))); },
    /** Letters on its face. Where it is round, they lie flat in front of it. */
    sign(s, w, y0, y1, z0, z1, lift = 0.02) { const x = (z) => max(xAt(y0, z), xAt(y1, z), xAt((y0 + y1) / 2, z)) + lift; s.sign(w, [y1 - y0, z1 - z0], [x(z0), y0, z0], [x(z0), y1, z0], [x(z1), y1, z1], [x(z1), y0, z1]); },
  };
}
/** A roof over stations along the car: [x, how the section changes there]. `parts` are colors, each up to a corner of the section. */
function roof(s, stations, parts) {
  let from = 0;
  for (const [to, paint] of parts) { for (const y of [1, -1]) s.skin(paint, stations.map(([x, section]) => section.slice(from, to + 1).map(([z, w]) => [x, y * w, z]))); from = to; }
}
/** Letters on the side of a car, read from outside. */
const letter = (s, w, y, wide, x0, x1, z0, z1, out = 0.018) => { const at = (x, z) => [x, y * (wide(z) + out), z]; s.sign(w, [x1 - x0, z1 - z0], ...(y > 0 ? [at(x1, z0), at(x0, z0), at(x0, z1), at(x1, z1)] : [at(x0, z0), at(x1, z0), at(x1, z1), at(x0, z1)])); };
const led = (text) => ({ text, paint: LED, back: "#0b0c0d" });

/** RE 6: a Siemens Desiro HC in the colors of the Rhein-Ruhr-Express. The cars at both ends have one floor, the two in the middle have two. */
export function rrx(k) {
  const GREY = ["#5a595b", "gloss"], WHITE = ["#e8ebec", "gloss"], BLACK = ["#24262c", "gloss"], GLASS = ["#1c2228", "dark"], SILVER = ["#a3a5a6", "gloss"], ORANGE = "#ec6a26", BAR = "#d9dbda", CLOTH = "#3d5a74";
  const logo = (s, y, wide, x, z, high, dark) => { const w = high * 0.8; for (const [t, i, p] of [["R", 0, dark ? "#2b2d31" : "#f2f3f3"], ["R", 1, dark ? "#2b2d31" : "#f2f3f3"], ["X", 2, ORANGE]]) { const a = x - y * (i - 1) * w; letter(s, { text: t, paint: p, back: "#000000", painted: true }, y, wide, a - w * 0.75, a + w * 0.75, z - high * 0.32, z + high * 1.32); }
    // The dots in front of the letters.
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - (r % 2); i++) { const a = x + y * (w * 1.6 + i * 0.13), h = z + high * (0.16 + r * 0.22); s.face(dark ? "#2b2d31" : "#f2f3f3", ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [a + u * (0.045 - i * 0.005), y * (wide(h) + 0.016), h + v * (0.03 - i * 0.003)])); } };
  /** Light bars around the joint of two cars, in four rows that thin out. */
  const bars = (s, x, way, wide, rows) => { for (const y of [1, -1]) for (const [z0, z1, n] of rows) for (let i = 0; i < n; i++) { const a = x - way * (0.12 + i * 0.25), t = i / n, m = (z0 + z1) / 2, h = ((z1 - z0) / 2) * (1 - 0.72 * t), at = (u, z) => [a + u, y * (wide(z) + 0.013), z]; s.face(BAR, at(-0.085, m - h), at(0.085, m - h), at(0.085, m + h), at(-0.085, m + h)); } };

  // The car with the cab. Its length counts from the tip of the coupling to a tenth of a meter before the gap.
  const HALF = 13.163, tip = 12.593, back = -13.063, X = (d) => tip - d, seam = X(2.07);
  const flat = [[0.62, 1.38], [0.85, 1.41], [3.35, 1.41]], arch = [[3.35, 1.41], [3.62, 1.37], [3.88, 1.24], [4.06, 1.02], [4.16, 0.6], [4.2, 0]], hood = [[3.35, 1.41], [3.66, 1.37], [3.98, 1.22], [4.26, 0.9], [4.42, 0.5], [4.48, 0]], cap = hood.map(([z, w]) => [min(z, 4.4), w]);
  const wide = along(flat), s = k.shape("rrx-end");
  const nose = front({ seam, tip, power: 2.7, half: [[0.4, 1.3], [0.62, 1.38], [0.85, 1.41], ...hood.slice(0, 4), [4.4, 0.55]], profile: [[0.4, 0.5], [0.7, 0.16], [1.2, 0.03], [1.78, 0], [2.2, 0.04], [2.48, 0.09], [2.98, 0.28], [3.47, 0.63], [3.96, 1.13], [4.25, 1.62], [4.4, 2.06]] });
  const mask = along([[1.5, 1.0], [2.0, 0.98], [3.0, 1.0], [3.6, 0.95], [4.0, 0.85], [4.4, 0.55]]), glass = along([[2.35, 0.86], [3.5, 0.84], [3.92, 0.74], [4.4, 0.4]]);
  nose.draw(s, [0.4, 0.62, 0.85, 1.1, 1.3, 1.5, 1.7, 2.0, 2.2, 2.38, 2.6, 2.8, 3.0, 3.2, 3.35, 3.5, 3.66, 3.8, 3.98, 4.12, 4.26, 4.33, 4.4], [glass, mask], [4, 1, 9], (r, z) => (r === 2 ? WHITE : z < 1.5 ? null : r === 0 && z > 2.38 && z < 3.5 ? GLASS : BLACK));
  // Below the lamps the front is open: the coupling, two ribbed buffers that take a crash, and a plow.
  s.box("#101112", seam - 0.1, tip - 0.75, -1.0, 1.0, 0.45, 1.52);
  for (const y of [1, -1]) { const [a, b] = y > 0 ? [0.72, 1.2] : [-1.2, -0.72]; s.box("#1d1f21", tip - 0.9, tip + 0.1, a, b, 0.82, 1.38).box(["#d6d8d7", "gloss"], tip - 0.9, tip - 0.02, y > 0 ? 1.2 : -1.27, y > 0 ? 1.27 : -1.2, 0.8, 1.4); for (let i = 0; i < 4; i++) s.box("#34373a", tip + 0.1, tip + 0.15, a + 0.02, b - 0.02, 0.86 + i * 0.13, 0.91 + i * 0.13); }
  s.block("#2a2b2c", 0.16, 0.44, [[seam + 0.2, -1.28], [tip - 0.5, -1.05], [tip - 0.18, -0.5], [tip - 0.18, 0.5], [tip - 0.5, 1.05], [seam + 0.2, 1.28]]);
  s.box("#4a4d50", tip - 0.7, tip + 0.3, -0.3, 0.3, 1.26, 1.36).tube("#8c9093", [tip - 0.7, 0, 1.03], [tip + 0.25, 0, 1.03], 0.13, 0.13, 10).box("#8c9093", tip + 0.2, HALF - 0.16, -0.28, 0.28, 0.84, 1.22).tube("#b6babb", [HALF - 0.18, 0.13, 1.03], [HALF, 0.13, 1.03], 0.12, 0.05, 10).tube("#17181a", [HALF - 0.17, -0.13, 1.03], [HALF - 0.15, -0.13, 1.03], 0.12, 0.12, 12).bar("#7c8083", [tip + 0.25, 0.05, 0.86], [tip + 0.42, 0.05, 0.5], 0.07);
  // The strip with the lamps, the plate between them and the number.
  nose.face(s, BLACK, [[1.7, -1.2, 1.2], [1.86, -1.31, 1.31], [2.0, -1.12, 1.12]], 0.012, 12); nose.face(s, WHITE, [[1.73, -0.6, 0.6], [1.98, -0.66, 0.66]], 0.024);
  for (const [t, a, b, p] of [["RR", -0.1, 0.24, "#2b2d31"], ["X", 0.21, 0.39, ORANGE]]) nose.sign(s, { text: t, paint: p, back: "#000000", painted: true }, a, b, 1.71, 2.0, 0.04);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) nose.face(s, "#2b2d31", [[1.8 + r * 0.045, -0.16 - i * 0.055, -0.125 - i * 0.055], [1.82 + r * 0.045, -0.16 - i * 0.055, -0.125 - i * 0.055]], 0.036, 1);
  nose.sign(s, { text: "462 013", paint: "#eef0f0", back: "#000000", painted: true }, -0.3, 0.3, 1.53, 1.68);
  // The wipers, and the seams between the panels of the front.
  for (const [y0, z0, y1, z1] of [[-0.12, 2.14, 0.44, 2.96], [-0.02, 2.14, 0.5, 2.9]]) s.bar("#0d0e0f", [nose.xAt(y0, z0) + 0.05, y0, z0], [nose.xAt(y1, z1) + 0.05, y1, z1], 0.024); s.bar("#0d0e0f", [nose.xAt(0.42, 2.42) + 0.05, 0.42, 2.42], [nose.xAt(0.6, 3.36) + 0.05, 0.6, 3.36], 0.03);
  for (const y of [1, -1]) { let last = null; for (const [z, d] of [[2.02, 1.0], [2.2, 1.5], [2.3, 2.0], [2.6, 1.95], [2.9, 1.8], [3.2, 1.55], [3.45, 1.4]].slice(2)) { const p = [X(d), y * (nose.yAt(X(d), z) + 0.006), z]; if (last) s.bar("#3c3f43", last, p, 0.022); last = p; } last = null; for (const [z, d] of [[1.86, 0.62], [2.0, 1.1], [2.14, 1.6], [2.28, 2.05]]) { const p = [X(d), y * (nose.yAt(X(d), z) + 0.006), z]; if (last) s.bar("#3c3f43", last, p, 0.022); last = p; } s.bar("#3c3f43", [seam, y * 1.412, 0.64], [seam, y * 1.412, 3.36], 0.016); }

  const doorsAt = [[X(8.74), X(7.04), 0.8, 3.22], [X(19.65), X(17.94), 0.8, 3.22]], panes = [[4.12, 6.28, 2.0, 2.95], [9.34, 10.65, 1.58, 2.56], [10.97, 13.19, 1.58, 2.56], [13.5, 15.7, 1.58, 2.56], [16.05, 17.4, 1.58, 2.56], [20.4, 22.6, 2.0, 2.95], [22.95, 25.15, 2.0, 2.95]].map(([a, b, c, d]) => [X(b), X(a), c, d]);
  const wheels = [[X(5.85), X(2.2), 0.6, 1.08], [X(25.2), X(20.0), 0.6, 1.08]], white = X(3.72);
  for (const y of [1, -1]) {
    side(s, y, { section: flat, x0: back, x1: seam, holes: [...doorsAt, ...panes, ...wheels], xs: [white], paint: (x) => (x > white ? WHITE : GREY) });
    for (const p of panes) glaze(s, y, wide, p, { tilt: p[2] > 1.9 });
    // The window of the cab, with a small part that opens.
    s.face(["#1f262b", "dark"], ...[[3.42, 2.5], [2.28, 2.5], [2.45, 2.85], [2.72, 3.12], [2.98, 3.24], [3.28, 3.2]].map(([d, z]) => [X(d), y * (wide(z) + 0.012), z])); for (const [a, b, c, d] of [[2.72, 2.54, 2.72, 3.1], [3.2, 2.54, 3.12, 3.18], [2.72, 2.54, 3.2, 2.54], [2.72, 3.1, 3.12, 3.18]]) s.bar("#0f1113", [X(a), y * 1.424, b], [X(c), y * 1.424, d], 0.025);
    s.bar("#b9bcbd", [X(3.3), y * 1.45, 3.33], [X(2.6), y * 1.45, 3.33], 0.05); for (const d of doorsAt) s.bar("#2f3133", [d[0] - 0.2, y * 1.45, 3.31], [d[1] + 0.2, y * 1.45, 3.31], 0.05);
    s.bar("#2f3133", [back, y * 1.412, 3.36], [seam, y * 1.412, 3.36], 0.03);
    logo(s, y, wide, X(2.95), 1.72, 0.34, true); letter(s, { text: "462 013", paint: "#2b2d31", back: "#000000", painted: true }, y, wide, X(3.0), X(2.3), 1.12, 1.3); logo(s, y, wide, X(14.6), 2.72, 0.36, false);
    letter(s, { text: "2", paint: "#f2f3f3", back: "#000000", painted: true }, y, wide, X(9.1), X(8.85), 2.55, 2.9); letter(s, { text: "2", paint: "#f2f3f3", back: "#000000", painted: true }, y, wide, X(17.85), X(17.6), 2.6, 2.95);
    s.box("#c4362b", X(9.05), X(8.9), min(y * 1.41, y * 1.42), max(y * 1.41, y * 1.42), 1.25, 1.42);
  }
  bars(s, back, -1, wide, [[3.0, 3.3, 9], [1.55, 1.92, 9], [1.13, 1.45, 8]]);
  roof(s, [[seam, cap], [X(2.6), hood], [X(4.4), hood], [X(6), arch.map(([z, w], i) => [mix(z, hood[i][0], 0.35), w])], [X(8), arch], [back, arch]].map(([x, l]) => [x, l]), [[5, SILVER]]);
  // White reaches over the roof, up to the first window. The hood behind the cab has louvres.
  roof(s, [[seam, cap], [X(2.6), hood], [white, hood]].map(([x, l]) => [x, l.map(([z, w]) => [z + 0.008, w + 0.008 * (w > 0)])]), [[4, WHITE], [5, BLACK]]);
  for (const y of [1, -1]) { for (let i = 0; i < 7; i++) s.bar("#2f3234", [X(2.45 + i * 0.09), y * 1.345, 3.78], [X(2.45 + i * 0.09), y * 1.2, 4.05], 0.045); }
  wallAt(s, GREY, back, [...flat, ...arch.slice(1)]);
  const body = (x0, x1, w, z0, z1, p = SILVER) => { const e = 0.16; s.box(p, X(x1), X(x0), -w, w, z0, z1 - e).block(p, z1 - e, z1, [[X(x1) + e, e - w], [X(x0) - e, e - w], [X(x0) - e, w - e], [X(x1) + e, w - e]]); };
  body(6.6, 9.0, 0.9, 4.0, 4.4); body(9.3, 14.9, 1.0, 4.0, 4.5); body(15.2, 17.4, 0.95, 4.0, 4.64); body(17.8, 20.2, 0.95, 4.0, 4.56); for (const y of [1, -1]) for (const [a, b] of [[9.6, 11.8], [12.4, 14.6], [15.4, 17.2]]) s.wall(["#6e7274", "grooves"], 0, 0, 0.26, [[X(b), y * 1.006, 4.1], [X(a), y * 1.006, 4.1]]);
  bow(s, X(23.5), 4.34, -1); for (const y of [0.75, -0.75]) s.tube("#a5532f", [X(21.2), y, 4.1], [X(21.2), y, 4.42], 0.08, 0.05, 8); s.tube("#6a6e70", [X(21.2), 0.75, 4.44], [X(21.2), -0.75, 4.44], 0.03, 0.03, 6);
  const gear = (a, b, z0, w = 1.25, p = "#3a3c3e") => s.box(p, X(b), X(a), -w, w, z0, 0.62); gear(6.2, 7.0, 0.36); gear(7.4, 8.4, 0.4, 1.1, "#4a4c4e"); gear(8.9, 12.6, 0.28); gear(12.9, 13.7, 0.34, 1.2, "#4a4c4e"); gear(14.0, 17.2, 0.3); gear(17.7, 19.6, 0.42, 1.15);
  bogie(s, X(3.99), 2.6, 0.46); bogie(s, X(22.58), 2.6, 0.46); bellows(s, back, -1, 0.4, 1.12, 0.72, 3.62);
  for (const d of doorsAt) doorway(s, d, wide);
  room(s, X(6.8), seam - 0.6, 1.22, 3.2, 1.33, [1.95, 2.98]); room(s, X(19.9), X(6.8), 0.8, 3.24, 1.34, [1.52, 2.6], doorsAt); room(s, back + 0.1, X(19.9), 1.22, 3.2, 1.33, [1.95, 2.98]);
  for (const [a, b, f] of [[4.0, 6.6, 1.22], [9.2, 17.5, 0.8], [20.2, 25.3, 1.22]]) seats(s, X(b), X(a), f, { cloth: CLOTH });
  for (const x of [X(6.85), X(19.9)]) for (const y of [1, -1]) s.box(["#c9cac5", "indoor"], x - 0.04, x + 0.04, y > 0 ? 0.42 : -1.32, y > 0 ? 1.32 : -0.42, 0.8, 3.2);
  const white2 = k.shape("rrx-white"), red = k.shape("rrx-red");
  for (const y of [1, -1]) { for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) for (const [q, p] of [[white2, ["#fff6dc", "lamp"]], [red, ["#ff2a1c", "red"]]]) { const a = y * (0.76 + i * 0.062), z = 1.78 + r * 0.062; q.tube(p, [nose.xAt(a, z), a, z], [nose.xAt(a, z) + 0.035, a, z], 0.022, 0.022, 6); } nose.face(white2, ["#f4f7f8", "lamp"], [[1.77, y * 1.03, y * 1.16], [1.93, y * 1.05, y * 1.2]], 0.03, 3); nose.face(red, ["#8f979b", "dark"], [[1.77, y * 1.03, y * 1.16], [1.93, y * 1.05, y * 1.2]], 0.03, 3); }
  nose.face(white2, ["#fff6dc", "lamp"], [[4.06, -0.12, 0.12], [4.13, -0.1, 0.1]], 0.02, 2);
  const leaves = doors(k, "rrx-end", doorsAt, wide, { paint: ORANGE, window: [0.85, 2.1] });

  // The car with two floors.
  const L = 12.6, low = [[0.62, 1.38], [0.85, 1.41], [3.12, 1.41], [4.2, 1.18]], top = [[4.2, 1.18], [4.4, 1.0], [4.55, 0.7], [4.62, 0.35], [4.64, 0]], over = along(low), m = k.shape("rrx-middle");
  const gates = [[-6.88, -4.65, 0.75, 3.1], [4.6, 6.84, 0.75, 3.1]], ports = [[-4.08, -2.2], [-2.02, -0.14], [0.08, 1.96], [2.14, 4.02]].flatMap(([a, b]) => [[a, b, 1.28, 2.2], [a, b, 3.36, 4.1]]), more = [[-9.62, -8.24, 2.0, 2.9], [9.84, 12.05, 2.0, 2.9], [-6.72, -4.7, 3.74, 4.08], [4.66, 6.68, 3.74, 4.08]], arches = [[-11.7, -7.3, 0.6, 1.08], [7.3, 11.7, 0.6, 1.08]];
  for (const y of [1, -1]) {
    side(m, y, { section: low, x0: -L, x1: L, holes: [...gates, ...ports, ...more, ...arches], paint: () => GREY });
    for (const p of [...ports, ...more]) glaze(m, y, over, p, { tilt: p[2] > 1.9 && p[2] < 2.5 });
    m.face(["#4c4b4d", "gloss"], [-7.2, y * 1.38, 0.62], [7.2, y * 1.38, 0.62], [7.05, y * 1.3, 0.38], [-7.05, y * 1.3, 0.38]);
    for (const g of gates) m.bar("#2f3133", [g[0] - 0.2, y * 1.45, 3.19], [g[1] + 0.2, y * 1.45, 3.19], 0.05);
    logo(m, y, over, 0, 2.5, 0.38, false); for (const [x, t] of [[-4.35, "2"], [4.3, "2"]]) letter(m, { text: t, paint: "#f2f3f3", back: "#000000", painted: true }, y, over, x - 0.12, x + 0.12, 2.45, 2.8);
  }
  for (const w of [1, -1]) bars(m, w * L, w, over, [[3.78, 4.1, 7], [3.2, 3.6, 9], [1.55, 1.92, 9], [1.13, 1.45, 8]]);
  m.face("#2c2d2f", [-7.05, -1.3, 0.38], [7.05, -1.3, 0.38], [7.05, 1.3, 0.38], [-7.05, 1.3, 0.38]); roof(m, [[-L, top], [L, top]], [[4, SILVER]]);
  for (const x of [-L, L]) wallAt(m, GREY, x, [...low, ...top.slice(1)]);
  for (const w of [1, -1]) { m.box(["#6e7274", "grooves"], w > 0 ? 9.6 : -12.0, w > 0 ? 12.0 : -9.6, -0.95, 0.95, 4.4, 4.7); bogie(m, w * 9.5, 2.5, 0.46); bellows(m, w * L, w, 0.4, 1.12, 0.72, 3.62); room(m, w > 0 ? 7.1 : -L + 0.1, w > 0 ? L - 0.1 : -7.1, 1.2, 3.15, 1.33, [1.95, 2.95]); seats(m, w > 0 ? 7.6 : -12.3, w > 0 ? 12.3 : -7.6, 1.2, { cloth: CLOTH }); }
  room(m, -4.45, 4.4, 0.74, 2.34, 1.34, [1.2, 2.24]); for (const [a, b] of [[-7.1, -4.45], [4.4, 7.1]]) room(m, a, b, 0.75, 3.2, 1.34, [1.2, 3.2], gates.filter((g) => g[0] > a - 0.1 && g[1] < b + 0.1)); for (const x of [-4.45, 4.4]) for (const y of [1, -1]) m.box(["#c9cac5", "indoor"], x - 0.04, x + 0.04, y > 0 ? 0.4 : -1.32, y > 0 ? 1.32 : -0.4, 0.75, 2.4); room(m, -4.45, 4.4, 2.46, 4.32, 1.12, [3.3, 4.14]); seats(m, -4.3, 4.3, 0.74, { cloth: CLOTH }); seats(m, -4.3, 4.3, 2.5, { cloth: CLOTH, wide: 1.24 });
  for (const g of gates) doorway(m, g, over);
  const others = doors(k, "rrx-middle", gates, over, { paint: ORANGE, window: [0.85, 2.1] });
  /** Where a train goes, over its front and beside its doors. */
  const to = (goal, short) => { const a = k.shape(`rrx-to-${goal}`), b = k.shape(`rrx-by-${goal}`), w = led(`RE 6  ${short}`); nose.sign(a, w, -0.72, 0.72, 3.56, 3.78, 0.03); for (const y of [1, -1]) { letter(a, w, y, wide, X(12.8), X(11.3), 2.64, 2.84); letter(b, w, y, over, -1.8, -0.35, 2.28, 2.48); } return [`rrx-to-${goal}`, `rrx-by-${goal}`]; };
  const plain = { paint: ["#5a595b", "#5a595b", "#5a595b", "#a3a5a6"], doors: ORANGE };
  return { to, end: { ...plain, long: 2 * HALF, front: "#e8ebec", nose: 2.6, bow: true, leaves }, middle: { ...plain, long: 25.4, decks: 2, leaves: others }, near: { end: "rrx-end", middle: ["rrx-middle", "rrx-middle"], white: "rrx-white", red: "rrx-red" }, line: "RE 6" };
}

/** RB 69: a Stadler FLIRT of four cars, white and yellow for eurobahn. Every two cars share a bogie. */
export function flirt(k) {
  const BODY = ["#dfe2e2", "gloss"], YELLOW = ["#f3a41b", "gloss"], BLACK = ["#1f2225", "gloss"], GLASS = ["#1b2126", "dark"], SLATE = ["#5f656b", "gloss"], HOOD = ["#3a404a", "gloss"], SKIRT = ["#b9bdbf", "gloss"], CLOTH = "#2c6f86", BLUE = "#20407c", TEAL = "#2aa198";
  const HALF = 10.365, tip = 9.665, back = -10.395, X = (d) => tip - d, seam = X(2.44);
  const flat = [[0.53, 1.38], [0.68, 1.44], [3.2, 1.44]], arch = [[3.2, 1.44], [3.34, 1.42], [3.5, 1.37], [3.68, 1.24], [3.8, 1.02], [3.85, 0.7], [3.87, 0]], hood = [[3.2, 1.44], [3.34, 1.42], [3.52, 1.36], [3.8, 1.16], [3.98, 0.98], [4.07, 0.7], [4.09, 0]];
  const wide = along(flat), s = k.shape("flirt-end");
  const nose = front({ seam, tip, power: 2.25, half: [[0.36, 1.2], [0.53, 1.38], [0.68, 1.44], ...hood.slice(0, 5), [4.05, 0.76]], profile: [[0.36, 0.55], [0.53, 0.42], [0.63, 0.33], [0.85, 0.12], [1.13, 0.06], [1.57, 0], [1.84, 0.09], [2.39, 0.27], [2.88, 0.55], [3.43, 0.99], [3.76, 1.42], [3.99, 1.92], [4.05, 2.42]] });
  const shield = along([[2.12, 0.62], [3.32, 0.95], [3.5, 0.9], [4.05, 0.6]]), band = along([[1.35, 0.42], [1.62, 0.5], [2.12, 0.84], [2.5, 0.98], [2.75, 1.09], [3.2, 1.438], [4.05, 1.5]]), sweep = along([[2.75, 1.04], [2.88, 1.28], [3.0, 1.57], [3.1, 1.88], [3.17, 2.2], [3.2, 2.44]]), open = along([[0.36, 0.5], [1.33, 0.5], [1.36, 0.4]]), inner = (z) => (z < 1.35 ? open(z) : z < 2.12 ? band(z) * 0.5 : shield(z));
  nose.draw(s, [0.36, 0.53, 0.68, 0.85, 1.05, 1.33, 1.62, 1.85, 2.12, 2.35, 2.5, 2.6, 2.75, 2.82, 2.88, 2.94, 3.0, 3.05, 3.1, 3.14, 3.17, 3.2, 3.34, 3.52, 3.66, 3.8, 3.98, 4.05], [inner, (z) => max(inner(z) + 0.02, z > 2.75 && z < 3.2 ? nose.yAt(X(sweep(z)), z) : band(z))], [4, 8, 9], (r, z) => {
    if (z < 1.33) return r === 0 ? null : z < 0.53 ? HOOD : SKIRT;
    if (r === 0 && z > 2.12) return z < 3.34 ? GLASS : HOOD;
    if (z > 3.52) return HOOD; if (z > 3.2) return YELLOW;
    return z < 1.62 ? BODY : r < 2 ? YELLOW : BODY;
  });
  s.box("#121314", seam - 0.2, tip - 0.8, -0.52, 0.52, 0.5, 1.36).block("#2a2b2c", 0.17, 0.46, [[seam, -1.24], [tip - 0.75, -1.02], [tip - 0.35, -0.55], [tip - 0.35, 0.55], [tip - 0.75, 1.02], [seam, 1.24]]);
  s.tube("#8c9093", [tip - 0.8, 0, 1.0], [tip + 0.3, 0, 1.0], 0.13, 0.13, 10).box("#5e6265", tip + 0.05, tip + 0.4, -0.36, 0.36, 1.22, 1.33).box("#75797c", tip + 0.25, HALF - 0.17, -0.3, 0.3, 0.8, 1.2).tube("#b6babb", [HALF - 0.18, 0.13, 1.0], [HALF, 0.13, 1.0], 0.12, 0.05, 10).tube("#17181a", [HALF - 0.17, -0.14, 1.0], [HALF - 0.15, -0.14, 1.0], 0.12, 0.12, 12);
  for (const y of [1, -1]) { s.box("#232527", tip + 0.02, tip + 0.36, y > 0 ? 0.36 : -0.5, y > 0 ? 0.5 : -0.36, 0.72, 1.24).face("#f2c21c", ...[[-0.05, 0.98], [0.05, 0.98], [0, 1.08]].map(([u, z]) => [tip + 0.37, y * 0.43 + u, z])); }
  // Lamps in dark cases that run round the corner, the screen that names the goal, letters and wipers.
  for (const y of [1, -1]) {
    nose.face(s, ["#16191c", "dark"], [[1.6, y * 0.52, y * 0.92], [1.68, y * 0.52, y * 0.99], [1.82, y * 0.6, y * 1.04], [1.94, y * 0.68, y * 0.96], [2.02, y * 0.74, y * 0.84]], 0.018, 8);
    // The big side window of the cab, pointed toward the front.
    nose.patch(s, ["#1a1f24", "dark"], y, [[1.7, X(1.25), X(2.2)], [1.76, X(1.06), X(2.3)], [1.86, X(0.98), X(2.32)], [2.1, X(1.02), X(2.32)], [2.4, X(1.12), X(2.32)], [2.68, X(1.27), X(2.32)], [2.86, X(1.42), X(2.32)], [2.95, X(1.72), X(2.26)]], 0.014, 7);
    for (const [a, b, c, d] of [[1.66, 1.8, 1.66, 2.88], [2.27, 1.8, 2.27, 2.88], [1.66, 1.8, 2.27, 1.8], [1.66, 2.88, 2.27, 2.88]]) s.bar("#3a3f44", [X(a), y * (nose.yAt(X(a), b) + 0.02), b], [X(c), y * (nose.yAt(X(c), d) + 0.02), d], 0.025);
    // A mirror on its arm.
    const q = [X(1.05), y * (nose.yAt(X(1.05), 2.95) + 0.02), 2.95]; s.tube(["#b4b8ba", "gloss"], q, [q[0] + 0.05, q[1] + y * 0.18, 2.98], 0.07, 0.06, 8).bar("#b4b8ba", [q[0] + 0.05, q[1] + y * 0.18, 2.96], [q[0] - 0.02, q[1] + y * 0.3, 2.74], 0.035).box(RUBBER, q[0] - 0.12, q[0] - 0.02, min(q[1] + y * 0.2, q[1] + y * 0.42), max(q[1] + y * 0.2, q[1] + y * 0.42), 2.34, 2.76);
    let last = null; for (const d of [0.12, 0.4, 0.8, 1.3, 1.9, 2.44]) { const p = [X(d), y * (nose.yAt(X(d), 1.33) + 0.006), 1.33]; if (last) s.bar("#6a6e71", last, p, 0.028); last = p; }
    s.bar("#6a6e71", [seam, y * 1.442, 0.55], [seam, y * 1.442, 3.2], 0.018);
  }
  nose.sign(s, { text: "eurobahn", paint: BLUE, back: "#000000", painted: true }, -0.36, 0.36, 1.8, 2.05); for (const z of [1.77, 1.735]) nose.face(s, TEAL, [[z - 0.011, -0.34, 0.34], [z + 0.011, -0.34, 0.34]], 0.02, 4);
  nose.sign(s, { text: "ET 5.15", paint: "#24272a", back: "#000000", painted: true }, -0.24, 0.24, 1.38, 1.54);
  for (const [y0, z0, y1, z1] of [[0.06, 2.06, -0.38, 2.86], [0.14, 2.06, -0.3, 2.8]]) s.bar("#0d0e0f", [nose.xAt(y0, z0) + 0.05, y0, z0], [nose.xAt(y1, z1) + 0.05, y1, z1], 0.024); s.bar("#0d0e0f", [nose.xAt(-0.2, 2.4) + 0.05, -0.2, 2.4], [nose.xAt(-0.5, 3.18) + 0.05, -0.5, 3.18], 0.03);

  const doorsAt = [[X(10.32), X(8.8), 0.6, 2.94]], tall = [1.37, 2.73], short = [1.73, 2.73], panes = [[5.15, 6.64, ...short], [6.93, 8.42, ...tall], [10.7, 12.19, ...tall], [12.5, 13.98, ...tall], [14.28, 15.77, ...tall], [16.07, 17.56, ...tall], [17.86, 19.34, ...short]].map(([a, b, c, d]) => [X(b), X(a), c, d]);
  const letters = (q, y, x, z) => { letter(q, { text: "eurobahn", paint: BLUE, back: "#000000", painted: true }, y, wide, x - 0.62, x + 0.62, z, z + 0.4); for (const d of [0.05, 0.12]) q.face(TEAL, ...[[-0.55, -d - 0.017], [0.55, -d - 0.017], [0.55, -d + 0.017], [-0.55, -d + 0.017]].map(([u, v]) => [x + u, y * 1.455, z + v])); };
  /** Between its windows a car is black, so that they look like one long band. */
  const dress = (q, x0, x1, holes, glazed, dark, gates) => { for (const y of [1, -1]) {
    side(q, y, { section: flat, x0, x1, holes: [...holes, ...glazed, ...gates], xs: dark.flat(), zs: [1.3, 2.8], paint: (x, z) => (z > 1.3 && z < 2.8 && dark.some(([a, b]) => x > a && x < b) ? BLACK : BODY) });
    for (const p of glazed) glaze(q, y, wide, p, { tilt: p[3] - p[2] > 1.2 && glazed.indexOf(p) % 2 === 1 });
    q.bar("#3f4447", [x0, y * 1.4, 0.55], [x1, y * 1.4, 0.55], 0.05, 0.08);
    for (const g of gates) for (const x of [g[0] - 0.17, g[1] + 0.17]) letter(q, { text: "2", paint: "#f2f3f3", back: "#000000", painted: true }, y, wide, x - 0.13, x + 0.13, 2.36, 2.7);
  } };
  dress(s, back, seam, [[X(6.35), X(2.65), 0.5, 0.98]], panes, [[X(8.77), X(4.85)], [X(19.6), X(10.35)]], doorsAt);
  for (const y of [1, -1]) {
    letters(s, y, X(3.75), 2.42); letter(s, { text: "ET 5.15a", paint: "#24272a", back: "#000000", painted: true }, y, wide, X(4.85), X(4.35), 1.05, 1.22);
    // The flap with its two louvres behind the cab.
    for (const [a, b, c, d] of [[3.55, 1.34, 4.45, 1.34], [3.55, 2.22, 4.45, 2.22], [3.55, 1.34, 3.55, 2.22], [4.45, 1.34, 4.45, 2.22]]) s.bar("#7d8285", [X(a), y * 1.442, b], [X(c), y * 1.442, d], 0.022); for (const [a, b] of [[1.95, 2.08], [1.46, 1.78]]) s.wall(["#8d9294", "grooves"], 0, a, b, [[X(4.28), y * 1.452, 0], [X(3.74), y * 1.452, 0]]);
    s.tube("#c9b26a", [X(1.6), y * nose.yAt(X(1.6), 1.18), 1.18], [X(1.6), y * (nose.yAt(X(1.6), 1.18) + 0.03), 1.18], 0.05, 0.05, 8);
  }
  const stripe = [[2, YELLOW], [6, SLATE]], half = hood.map(([z, w], i) => [mix(z, arch[i][0], 0.5), mix(w, arch[i][1], 0.5)]), first = hood.map(([z, w]) => [min(z, 4.05), w]);
  roof(s, [[seam, first], [X(3), hood], [X(10.8), hood], [X(12.4), half], [X(14.1), arch], [back, arch]], stripe);
  const vents = (q, list, z0 = 3.5, z1 = 3.76) => { for (const y of [1, -1]) for (const [a, b] of list) q.face(["#2c3033", "grooves"], [a, y * 1.385, z0], [b, y * 1.385, z0], [b, y * 1.245, z1], [a, y * 1.245, z1]); };
  vents(s, [[X(8.65), X(7.09)], [X(10.44), X(8.87)], [X(13.99), X(12.5)]]); const box = (q, a, b, w, z0, z1, p = SLATE) => q.box(p, a, b, -w, w, z0, z1);
  box(s, X(3.94), X(2.68), 0.62, 4.0, 4.17); box(s, X(7.55), X(5.5), 0.72, 4.0, 4.16); box(s, X(9.1), X(8.6), 0.3, 4.0, 4.18, ["#c9cccd", "gloss"]); s.tube("#2b2d2f", [X(4.55), 0.25, 4.05], [X(4.55), 0.25, 4.32], 0.03, 0.012, 6); box(s, X(13.99), X(12.8), 0.8, 3.8, 3.97, ["#7b8084", "grooves"]);
  bogie(s, X(4.445), 2.7, 0.43); bogie(s, back - 0.27, 2.7, 0.375, -1); for (const [a, b, z] of [[7.2, 9.6, 0.3], [10.6, 14.6, 0.34], [15.2, 17.6, 0.3]]) box(s, X(b), X(a), 1.2, z, 0.54, "#3a3c3e");
  wallAt(s, BODY, back, [...flat, ...arch.slice(1)]); bellows(s, back, -1, 0.3, 1.2, 0.62, 3.3);
  room(s, X(6.75), seam - 0.5, 1.12, 3.05, 1.36, [1.7, 2.75]); room(s, X(17.7), X(6.75), 0.6, 3.05, 1.37, [1.32, 2.75], doorsAt); room(s, back + 0.1, X(17.7), 0.98, 3.05, 1.36, [1.7, 2.75]);
  seats(s, X(6.7), X(5.0), 1.12, { cloth: CLOTH, wide: 1.35 }); seats(s, X(17.6), X(10.9), 0.6, { cloth: CLOTH, wide: 1.35 }); seats(s, X(19.6), X(17.8), 0.98, { cloth: CLOTH, wide: 1.35 }); doorway(s, doorsAt[0], wide);
  const white = k.shape("flirt-white"), red = k.shape("flirt-red");
  for (const y of [1, -1]) for (const [q, list] of [[white, [[0.68, 1.79, 0.085, ["#fff6dc", "lamp"]], [0.9, 1.79, 0.06, ["#e9eef0", "lamp"]]]], [red, [[0.68, 1.79, 0.085, ["#ff2a1c", "red"]], [0.9, 1.79, 0.06, ["#59626a", "dark"]]]]]) for (const [a, z, r, p] of list) q.tube(p, [nose.xAt(a, z) - 0.02, y * a, z], [nose.xAt(a, z) + 0.035, y * a, z], r, r, 14);
  nose.face(white, ["#fff6dc", "lamp"], [[3.86, -0.12, 0.12], [3.93, -0.11, 0.11]], 0.03, 2);
  const leaves = doors(k, "flirt-end", doorsAt, wide, { paint: "#f3a41b", window: [0.75, 2.12] });

  // The cars in the middle. One of them carries the bow.
  const L = 7.75, gates = [[-3.47, -1.94, 0.6, 2.94]], ports = [[-7.12, -5.63, ...short], [-5.32, -3.84, ...tall], [0.25, 1.74, ...tall], [2.03, 3.53, ...tall], [3.81, 5.32, ...tall], [5.62, 7.12, ...short]], others = doors(k, "flirt-middle", gates, wide, { paint: "#f3a41b", window: [0.75, 2.12] });
  const m = k.shape("flirt-middle"); dress(m, -L, L, [], ports, [[-7.4, -3.5], [-1.91, 7.4]], gates); roof(m, [[-L, arch], [L, arch]], stripe); vents(m, [[0.03, 1.53]]); box(m, -1.35, 0.03, 0.7, 3.8, 3.98); box(m, 0.03, 1.53, 0.8, 3.8, 3.98, ["#7b8084", "grooves"]);
  for (const w of [1, -1]) { bogie(m, w * (L + 0.3), 2.7, 0.375, w); wallAt(m, BODY, w * L, [...flat, ...arch.slice(1)]); bellows(m, w * L, w, 0.3, 1.2, 0.62, 3.3); room(m, w > 0 ? 5.5 : -L + 0.1, w > 0 ? L - 0.1 : -5.5, 0.98, 3.05, 1.36, [1.7, 2.75]); seats(m, w > 0 ? 5.6 : -7.4, w > 0 ? 7.4 : -5.6, 0.98, { cloth: CLOTH, wide: 1.35 }); }
  room(m, -5.5, 5.5, 0.6, 3.05, 1.37, [1.32, 2.75], gates); seats(m, -5.4, -3.7, 0.6, { cloth: CLOTH, wide: 1.35 }); seats(m, 0.1, 5.4, 0.6, { cloth: CLOTH, wide: 1.35 }); doorway(m, gates[0], wide); box(m, -5.6, 5.6, 1.2, 0.32, 0.54, "#3a3c3e");
  const up = k.shape("flirt-bow"); bow(up, -6.2, 4.0, -1); box(up, -4.9, -4.4, 0.35, 3.85, 4.05, ["#7b8084", "plain"]); for (const y of [0.6, -0.6]) up.tube("#a5532f", [-4.0, y, 3.84], [-4.0, y, 4.12], 0.07, 0.045, 8);
  /** The screen over the windshield, in a dark case that stands out of the round front. */
  const screen = (a, w) => {
    const [h, z0, z1, lift] = [0.6, 3.4, 3.61, 0.05], x = (z) => nose.xAt(0, z) + lift - 0.004;
    for (const y of [h, -h]) a.face("#16181a", [x(z0), y, z0], [nose.xAt(y, z0) - 0.03, y, z0], [nose.xAt(y, z1) - 0.03, y, z1], [x(z1), y, z1]);
    for (const z of [z0, z1]) a.face("#16181a", [x(z), -h, z], [x(z), h, z], [nose.xAt(h, z) - 0.03, h, z], [nose.xAt(h, z) - 0.03, -h, z]);
    nose.sign(a, w, -h, h, z0, z1, lift);
  };
  const to = (goal, short2) => { const a = k.shape(`flirt-to-${goal}`), b = k.shape(`flirt-by-${goal}`), w = led(`RB 69  ${short2}`); screen(a, w); for (const y of [1, -1]) { letter(a, w, y, wide, X(13.95), X(12.55), 2.5, 2.7, 0.02); letter(b, w, y, wide, 2.06, 3.5, 2.5, 2.7, 0.02); } return [`flirt-to-${goal}`, `flirt-by-${goal}`]; };
  const plain = { paint: ["#dfe2e2", "#dfe2e2", "#c9ccce", "#5f656b"], low: "#dfe2e2", doors: "#f3a41b" };
  return { to, end: { ...plain, long: 2 * HALF, front: "#f3a41b", nose: 2.4, leaves }, middle: { ...plain, long: 2 * L, leaves: others }, near: { end: "flirt-end", middle: ["flirt-middle", "flirt-middle"], extra: ["flirt-bow"], white: "flirt-white", red: "flirt-red" }, line: "RB 69" };
}
