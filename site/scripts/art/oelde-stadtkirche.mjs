// The Protestant Stadtkirche in Oelde: a brick church with a tower over the door, a nave of three bays and a choir with five sides.
import { archUp, building } from "./oelde-tools.mjs";

const { abs, cos, max, min, PI, sin, sqrt } = Math;
const BRICK = "#80473b", LIGHT = "#985947", DARK = "#63372f", STONE = "#b9ae99", GRAY = "#8d8778", SLATE = "#4f5864", LEAD = "#3b3f44", GLASS = "#39424d", DOOR = "#4f2f20", IRON = "#2c2e31";

export function stadtkirche() {
  // x runs from the tower to the choir, and 0, 0 is the middle of the tower.
  const b = building(441028.4, 5741885.67, 8), { block, plane, add, ring, wall } = b;

  /** A round disc: slopes over its middle and small steps under it. */
  const disc = (f, u, z, r, d, color, n = 8) => { f.under(u - r, u + r, z, (x) => z + sqrt(max(0, r * r - (x - u) ** 2)), n, d, color); for (let i = 0; i < n; i++) { const x = -r + ((i + 0.5) * 2 * r) / n; f.box(u - r + (i * 2 * r) / n, u - r + ((i + 1) * 2 * r) / n, z - sqrt(r * r - x * x), z, d, color); } };
  /** A pointed window: a brick edge, a stone frame, two panes with pointed tops and a round or four-leaved eye over them. */
  const tracery = (f, u, w, z0, spring, apex, { eye = "round", frame = 0.12, d = 0.05, sill = true, bars = 3 } = {}) => {
    f.arch(u, w + frame * 2 + 0.3, z0, spring, apex + frame + 0.2, d - 0.02, LIGHT, { n: 5 });
    f.arch(u, w + frame * 2, z0 - 0.05, spring, apex + frame, d, STONE, { n: 8 });
    const each = w / 2, foot = eye ? spring - w * 0.12 : spring, high = eye ? foot + each * 0.95 : foot + archUp(each / 2, each, apex - spring) - 0.03;
    for (const s of [-1, 1]) f.arch(u + (s * each) / 2, each - 0.08, z0 + 0.04, foot, high, d + 0.03, GLASS, { n: 4 });
    const r = w * 0.19, z = spring + (apex - spring) * 0.5;
    if (eye === "round") disc(f, u, z, r, d + 0.03, GLASS, 6);
    if (eye === "leaves") for (const [x, y] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) disc(f, u + x * r * 0.62, z + y * r * 0.62, r * 0.52, d + 0.03, GLASS, 4);
    for (let i = 1; i <= bars; i++) { const y = z0 + ((foot - z0) * i) / (bars + 0.6); f.box(u - w / 2, u + w / 2, y - 0.015, y + 0.015, d + 0.045, "#22272d"); }
    if (sill) f.cap(u - w / 2 - 0.3, u + w / 2 + 0.3, z0 - 0.28, z0 - 0.02, d + 0.14, GRAY);
  };
  /** A leafy stone knob, wide in the middle. */
  const knob = (x, y, r, z0, z1) => { const m = z0 + (z1 - z0) * 0.45; add(ring(x, y, r * 0.6), z0, m, GRAY); add(ring(x, y, r), m - (z1 - z0) * 0.2, z1, GRAY, { roof: "pointed", rise: z1 - m }); };

  // Tower
  const W = 2.07, S = 2.27, FEET = 18.2, APEX = 21.2;
  block(-W, W, -S, S, 0, FEET, BRICK);
  block(-W - 0.08, W + 0.05, -S - 0.08, S + 0.08, 0, 0.7, DARK);
  const faces = [wall([-W, S], [-W, -S]), wall([-W, -S], [W, -S]), wall([W, -S], [W, S]), wall([W, S], [-W, S])];
  add([[-W, -S], [W, -S], [W, S], [-W, S]], FEET - 0.1, APEX, BRICK, { roof: "gable", rise: APEX - FEET, roofColor: SLATE });
  add([[-W, -S], [W, -S], [W, S], [-W, S]], FEET - 0.1, APEX, BRICK, { roof: "gable", rise: APEX - FEET, ridge: "short", roofColor: SLATE });
  faces.forEach((f, i) => {
    const m = f.long / 2;
    // The ledge above the door stands out over the lower part of the tower.
    if (i !== 2) { f.box(-0.14, f.long + 0.14, 9.05, 9.3, 0.14, GRAY); f.cap(-0.14, f.long + 0.14, 9.3, 9.52, 0.14, GRAY); }
    // Raised corners frame the upper part, as the windows sit in a shallow niche.
    if (i !== 2) for (const u of [0, f.long - 0.62]) f.box(u, u + 0.62, 9.5, 17.2, 0.07, BRICK);
    for (const s of [-1, 1]) {
      f.bar(m + s * (m + 0.32), FEET - 0.42, m, APEX + 0.05, 0.18, 0.32, LEAD, { step: 0.13 });
    }
    f.triangle(0, f.long, FEET - 0.02, APEX - 0.02, 0.1, LIGHT); f.triangle(0.3, f.long - 0.3, FEET - 0.02, APEX - 0.42, 0.13, BRICK); f.box(0, f.long, FEET - 0.32, FEET - 0.02, 0.1, LIGHT); f.box(0.3, f.long - 0.3, 17.2, FEET, 0.13, BRICK);
    // Louvres behind the belfry openings.
    const w = 2.36, z0 = 15.3, spring = 16.75, top = 18.15;
    if (i === 2) return;
    f.arch(m, w + 0.5, z0, spring, top + 0.3, 0.15, LIGHT, { n: 8 });
    f.arch(m, w + 0.16, z0, spring, top + 0.1, 0.17, GRAY, { n: 8 });
    for (const [x, wide, foot, high] of [[-0.8, 0.68, 16.4, 17.08], [0, 0.78, 17, 17.85], [0.8, 0.68, 16.4, 17.08]]) {
      f.arch(m + x, wide, z0 + 0.04, foot, high, 0.2, "#2f2b28", { n: 4 });
      for (let z = z0 + 0.12; z < foot + 0.15; z += 0.3) f.cap(m + x - wide / 2, m + x + wide / 2, z, z + 0.14, 0.27, "#6f675d");
    }
    f.cap(m - w / 2 - 0.25, m + w / 2 + 0.25, z0 - 0.24, z0, 0.3, GRAY);
    // Cross in the gable
    f.box(m - 0.06, m + 0.06, 18.95, 19.95, 0.17, "#4a2a24"); f.box(m - 0.32, m + 0.32, 19.5, 19.64, 0.17, "#4a2a24");
    disc(f, m, 14.3, 0.62, 0.05, LIGHT); disc(f, m, 14.3, 0.4, 0.08, GLASS);
    tracery(f, m, 1.42, 9.75, 12.3, 13.35, { bars: 4, eye: "leaves" });
    if (i !== 0) { f.arch(m, 1.1, 5.9, 7.2, 8.05, 0.03, LIGHT); f.arch(m, 0.72, 5.95, 7.2, 7.85, 0.06, GLASS); f.cap(m - 0.6, m + 0.6, 5.68, 5.92, 0.16, GRAY); }
  });
  // Spire with its ball and cross
  add(ring(0, 0, 1.78 / cos(PI / 8)), 18.9, 28.1, SLATE, { roof: "pointed", rise: 8.7, roofColor: SLATE });
  add(ring(0, 0, 0.13), 27.2, 28.35, LEAD);
  add(ring(0, 0, 0.12), 28.2, 28.36, LEAD); add(ring(0, 0, 0.24), 28.34, 28.6, LEAD); add(ring(0, 0, 0.13), 28.58, 28.7, LEAD);
  const top = wall([0, 1], [0, -1]);
  top.box(0.93, 1.07, 28.6, 30.35, 0.07, IRON, { back: -0.07 }); top.box(0.42, 1.58, 29.55, 29.68, 0.06, IRON, { back: -0.06 });
  for (let i = 0; i < 8; i++) { const [p, q] = [(i * PI) / 4, ((i + 1) * PI) / 4], r = 0.32; top.bar(1 + r * cos(p), 29.61 + r * sin(p), 1 + r * cos(q), 29.61 + r * sin(q), 0.09, 0.055, IRON, { step: 0.2, back: -0.055 }); }

  // The sandstone door on the street, with its gable, pinnacles and crockets
  {
    const f = faces[0], m = f.long / 2;
    f.box(m - 1.93, m + 1.93, 0, 5.25, 0.42, STONE, { back: 0 });
    f.triangle(m - 1.93, m + 1.93, 5.2, 7.45, 0.42, STONE, { back: 0 });
    f.box(m - 2.02, m + 2.02, 0, 0.42, 0.52, GRAY);
    for (const s of [-1, 1]) {
      f.bar(m + s * 2.08, 5.1, m, 7.52, 0.15, 0.56, GRAY, { step: 0.17 });
      f.box(m + s * 1.95 - 0.24, m + s * 1.95 + 0.24, 5.0, 5.28, 0.6, GRAY);
      // Pinnacle
      f.box(m + s * 1.95 - 0.16, m + s * 1.95 + 0.16, 5.28, 6.5, 0.5, GRAY, { back: 0.14 });
      f.triangle(m + s * 1.95 - 0.2, m + s * 1.95 + 0.2, 6.4, 6.85, 0.52, STONE, { back: 0.12 });
      add([[-0.13, 0.19], [0.13, 0.19], [0.13, 0.45], [-0.13, 0.45]].map(([u, d]) => f.at(m + s * 1.95 + u, d)), 6.6, 8.05, GRAY, { roof: "pointed", rise: 1.3 }); knob(...f.at(m + s * 1.95, 0.32), 0.17, 7.72, 8.12); for (const z of [6.95, 7.3]) add(ring(...f.at(m + s * 1.95, 0.32), 0.15, 4), z, z + 0.1, GRAY);
      for (let k = 1; k < 5; k++) { const u = m + s * (2.08 - k * 0.43), z = 5.1 + k * 0.5; knob(...f.at(u, 0.42), 0.13, z + 0.1, z + 0.42); }
      // Stepped sides of the door
      f.box(m + s * 1.2 - 0.12, m + s * 1.2 + 0.12, 0, 4.55, 0.47, "#cbc1ae");
      f.bar(m + s * 0.98, 3.42, m + s * 0.66, 3.42, 0.24, 0.53, "#cbc1ae");
    }
    add(ring(...f.at(m, 0.36), 0.16), 7.35, 8.15, GRAY); add(ring(...f.at(m, 0.36), 0.22), 7.75, 7.87, GRAY); knob(...f.at(m, 0.36), 0.36, 8.0, 8.6); knob(...f.at(m, 0.36), 0.2, 8.4, 8.82);
    f.arch(m, 2.66, 3.4, 4.2, 6.05, 0.45, GRAY, { n: 12 });
    f.arch(m, 2.4, 3.4, 4.2, 5.85, 0.48, "#cbc1ae", { n: 12 });
    f.box(m - 1.24, m + 1.24, 3.45, 3.86, 0.52, "#cbc1ae"); f.box(m - 1.3, m + 1.3, 3.84, 3.94, 0.56, GRAY);
    f.box(m - 0.5, m + 0.5, 3.58, 3.7, 0.535, "#a99f8c");
    for (let k = 0; k < 5; k++) { const x = -0.97 + ((k + 0.5) * 1.94) / 5, z = 4.0 + archUp(abs(x) + 0.1, 0.97, 1.23) * 0.88; f.arch(m + x, 0.31, 3.98, z - 0.02, z + 0.25, 0.52, GLASS, { n: 4 }); }
    disc(f, m, 6.42, 0.36, 0.45, GRAY); disc(f, m, 6.42, 0.28, 0.47, "#cbc1ae"); for (const [x, z] of [[0, 0.1], [-0.1, -0.07], [0.1, -0.07]]) disc(f, m + x, 6.42 + z, 0.075, 0.49, "#6f6a5e", 6);
    // Two doors with carved panels
    f.box(m - 0.9, m + 0.9, 0.05, 3.42, 0.46, "#3a2419"); f.box(m - 0.86, m + 0.86, 0.1, 3.36, 0.48, DOOR); f.box(m - 0.05, m + 0.05, 0.1, 3.4, 0.54, "#3a2419");
    for (const s of [-1, 1]) {
      for (const x of [0.27, 0.63]) f.arch(m + s * x, 0.24, 1.95, 2.95, 3.2, 0.5, "#6a422e", { n: 4 });
      for (const x of [0.27, 0.63]) for (const z of [1.42, 0.98]) f.box(m + s * x - 0.14, m + s * x + 0.14, z, z + 0.32, 0.5, "#6a422e");
      f.box(m + s * 0.45 - 0.34, m + s * 0.45 + 0.34, 0.28, 0.8, 0.5, "#6a422e"); f.box(m + s * 0.45 - 0.12, m + s * 0.45 + 0.12, 0.44, 0.66, 0.52, "#3a2419");
    }
    f.box(m - 1.35, m + 1.35, 0, 0.1, 0.9, "#8d8a84");
  }

  // Nave
  const MID = -0.15, HALF = 4.3, X0 = 1.04, X1 = 15.2, EAVES = 10.15, RIDGE = 14.4, slope = (RIDGE - EAVES) / HALF, up = ([, y]) => RIDGE - abs(y - MID) * slope;
  block(X0, X1, MID - HALF, MID + HALF, 0, EAVES, BRICK);
  const EDGE = HALF + 0.38, FOOT = up([0, MID + EDGE]);
  add([[X0, MID - EDGE], [X1, MID - EDGE], [X1, MID + EDGE], [X0, MID + EDGE]], FOOT - 0.02, RIDGE, BRICK, { roof: "gable", rise: RIDGE - FOOT, roofColor: SLATE });
  const long = { south: wall([X0, MID - HALF], [X1, MID - HALF]), north: wall([X1, MID + HALF], [X0, MID + HALF]) };
  for (const [side, f] of Object.entries(long)) {
    const flip = (u) => (side === "south" ? u : f.long - u);
    f.box(0, f.long, 0, 0.55, 0.06, GRAY); f.box(0, f.long, EAVES - 0.75, EAVES - 0.5, 0.1, LIGHT); f.box(0, f.long, EAVES - 0.5, EAVES - 0.24, 0.2, DARK); f.box(0, f.long, FOOT - 0.16, FOOT + 0.02, 0.46, LEAD, { back: 0.3 });
    for (const x of [0.42, 5.05, 9.6, 13.72]) {
      const u = flip(x), h = 0.4;
      f.box(u - h - 0.05, u + h + 0.05, 0, 0.6, 1.02, GRAY); f.box(u - h, u + h, 0, 4.1, 0.95, BRICK); f.cap(u - h - 0.06, u + h + 0.06, 4.1, 4.5, 1.02, GRAY);
      f.box(u - h, u + h, 4, 8.45, 0.78, BRICK); f.cap(u - h - 0.06, u + h + 0.06, 8.45, 9.3, 0.88, GRAY);
    }
    for (const x of [2.73, 7.32, 11.66]) tracery(f, flip(x), 1.25, 4.3, 7.1, 8.05, { bars: 5 });
  }
  // The west end beside the tower, with a stepped row of small arches under the roof
  for (const [a, z] of [[[X0, MID + HALF], [X0, S]], [[X0, -S], [X0, MID - HALF]]].map((w, i) => [w, i])) {
    const f = wall(...a), at = (u) => up([0, z ? -S - u : MID + HALF - u]);
    f.box(0, f.long, 0, 0.6, 0.08, GRAY); f.box(0, f.long, 4.12, 4.32, 0.12, GRAY); f.cap(0, f.long, 4.32, 4.5, 0.12, GRAY);
    f.bar(-(z ? 0 : 0.38), at(-(z ? 0 : 0.38)) - 0.05, f.long + (z ? 0.38 : 0), at(f.long + (z ? 0.38 : 0)) - 0.05, 0.2, 0.3, LEAD);
    f.bar(0, at(0) - 0.35, f.long, at(f.long) - 0.35, 0.22, 0.14, LIGHT);
    for (let k = 0; k < 4; k++) { const u = 0.35 + k * 0.42, h = at(u) - 1.15; if (u < f.long - 0.15) f.arch(u, 0.26, h, h + 0.35, h + 0.52, 0.03, "#5a322b", { n: 4 }); }
  }
  // The gable toward the choir
  {
    const f = wall([X1, MID - HALF], [X1, MID + HALF]), m = f.long / 2;
    for (const s of [-1, 1]) {
      f.bar(m + s * (HALF + 0.38), up([0, MID + HALF + 0.38]) - 0.02, m, RIDGE + 0.02, 0.18, 0.28, LEAD, { step: 0.15 }); 
      f.box(m + s * (HALF - 0.32) - 0.32, m + s * (HALF - 0.32) + 0.32, EAVES - 0.4, EAVES + 0.02, 0.14, STONE);
      const lift = 0.6 * slope; f.lean(...(s < 0 ? [0, 0.64, EAVES, EAVES - 0.03, EAVES - 0.03 + lift] : [f.long - 0.64, f.long, EAVES, EAVES - 0.03 + lift, EAVES - 0.03]), 0.14, STONE);
    }
    f.triangle(0, f.long, EAVES - 0.02, RIDGE - 0.02, 0.08, LIGHT); f.triangle(0.4, f.long - 0.4, EAVES - 0.02, RIDGE - 0.42, 0.11, BRICK); f.box(0, f.long, EAVES - 0.4, EAVES, 0.05, BRICK);
    f.triangle(m - 0.42, m + 0.42, RIDGE - 0.62, RIDGE - 0.18, 0.15, STONE);
  }
  // Roof windows, one on each side
  for (const s of [-1, 1]) {
    const f = s < 0 ? wall([8.1, MID - 3], [9.2, MID - 3]) : wall([9.2, MID + 3], [8.1, MID + 3]), foot = up([0, MID + 3]);
    add([f.at(0, 0), f.at(1.1, 0), f.at(1.1, -1.9), f.at(0, -1.9)], foot - 0.3, foot + 1.55, SLATE, { roof: "gable", rise: 0.5, roofColor: SLATE });
    f.box(0.12, 0.98, foot + 0.18, foot + 1.0, 0.05, "#c9c6bd"); f.box(0.22, 0.88, foot + 0.28, foot + 0.92, 0.08, "#3a3f45");
    f.triangle(-0.12, 1.22, foot + 0.98, foot + 1.66, 0.1, LEAD); f.triangle(0.1, 1.0, foot + 1.0, foot + 1.5, 0.13, SLATE);
  }

  // Choir: straight walls, then three sides of an octagon
  const C = 2.65, D = 17.6, E = 19.15, F = 1.1, TOP = 9.35, HIGH = 12.5;
  const choir = [[X1 - 0.05, MID - C], [D, MID - C], [E, MID - F], [E, MID + F], [D, MID + C], [X1 - 0.05, MID + C]];
  add(choir, 0, TOP, BRICK);
  // Its roof meets in one point over the middle of the octagon, and a ridge runs from there to the gable.
  const wide = (k) => { const g = k * 0.414; return [[X1, MID - C - k], [D + g, MID - C - k], [E + k, MID - F - g], [E + k, MID + F + g], [D + g, MID + C + k], [X1, MID + C + k]]; };
  const tip = [E - C, MID], o = wide(0.42), low = TOP - 0.05, k = (HIGH - low) / (C + 0.42);
  const sides = [[[0, -1], [o[0], o[1], tip, [X1, MID]]], [[Math.SQRT1_2, -Math.SQRT1_2], [o[1], o[2], tip]], [[1, 0], [o[2], o[3], tip]], [[Math.SQRT1_2, Math.SQRT1_2], [o[3], o[4], tip]], [[0, 1], [o[4], o[5], [X1, MID], tip]]];
  for (const [n, piece] of sides) plane(piece, low - 0.16, ([x, y]) => HIGH - ((x - tip[0]) * n[0] + (y - MID) * n[1]) * k, LEAD, SLATE);
  const facets = [wall(choir[1], choir[2]), wall(choir[2], choir[3]), wall(choir[3], choir[4])];
  for (const f of [wall(choir[0], choir[1]), ...facets, wall(choir[4], choir[5])]) { f.box(0, f.long, 0, 0.66, 0.08, STONE); f.box(0, f.long, 0.62, 0.74, 0.1, GRAY); f.box(0, f.long, TOP - 0.55, TOP - 0.22, 0.07, LIGHT); f.box(0, f.long, TOP - 0.22, TOP - 0.04, 0.16, DARK); }
  for (const f of facets) tracery(f, f.long / 2, 1.16, 2.95, 7.15, 8.2, { bars: 8, eye: "leaves" });
  // Slim buttresses on the corners
  for (const [i, [cx, cy]] of [choir[1], choir[2], choir[3], choir[4]].entries()) {
    const a = [-67.5, -22.5, 22.5, 67.5][i] * (PI / 180), n = [cos(a), sin(a)], t = [-n[1], n[0]], f = wall([cx - t[0] * 0.5, cy - t[1] * 0.5], [cx + t[0] * 0.5, cy + t[1] * 0.5]), u = 0.5;
    f.box(u - 0.27, u + 0.27, 0, 0.68, 0.72, STONE, { back: -0.3 }); f.box(u - 0.22, u + 0.22, 0, 4.0, 0.62, BRICK, { back: -0.3 }); f.cap(u - 0.26, u + 0.26, 4.0, 4.3, 0.68, STONE);
    f.box(u - 0.22, u + 0.22, 3.9, 8.25, 0.46, BRICK, { back: -0.3 }); f.cap(u - 0.26, u + 0.26, 8.25, 8.75, 0.54, STONE);
  }

  // Two low rooms beside the choir
  for (const s of [-1, 1]) {
    const y0 = MID + s * (C - 0.1), y1 = MID + s * (C + 2.2), x0 = X1 - 0.05, x1 = 18, eaves = 5.15;
    block(x0, x1, min(y0, y1), max(y0, y1), 0, eaves, BRICK);
    const out = y1 + s * 0.28, f = s < 0 ? wall([x1, y1], [x1, y0]) : wall([x1, y0], [x1, y1]), flat = s < 0 ? wall([x0, y1], [x1, y1]) : wall([x1, y1], [x0, y1]);
    // A lean-to roof with a sloping end
    const h = 6.15, fall = (h - eaves) / abs(out - y0), corner = [x1 + 0.28 - abs(out - y0) * 0.5, y0];
    plane([[x0, y0], corner, [x1 + 0.28, out], [x0, out]], eaves - 0.12, ([, y]) => h - abs(y - y0) * fall, LEAD, SLATE);
    plane([corner, [x1 + 0.28, y0], [x1 + 0.28, out]], eaves - 0.12, ([x]) => h - (x - corner[0]) * (h - eaves) / (x1 + 0.28 - corner[0]), LEAD, SLATE);
    for (const g of [f, flat]) { g.box(0, g.long, 0, 0.35, 0.06, GRAY); g.box(0, g.long, eaves - 0.35, eaves - 0.12, 0.08, DARK); }
    if (s < 0) {
      const u = 1.28;
      f.box(u - 0.62, u + 0.62, 0, 0.14, 0.95, GRAY); f.box(u - 0.52, u + 0.52, 0, 0.28, 0.6, GRAY);
      f.box(u - 0.42, u + 0.42, 0.28, 2.3, 0.05, "#2a1a13"); f.box(u - 0.37, u + 0.37, 0.28, 2.25, 0.08, DOOR); for (const x of [-0.18, 0.18]) { f.box(u + x - 0.12, u + x + 0.12, 1.25, 2.1, 0.1, "#6a422e"); f.box(u + x - 0.12, u + x + 0.12, 0.4, 1.1, 0.1, "#6a422e"); }
      f.box(u - 0.55, u + 0.55, 2.3, 2.42, 0.14, GRAY); tracery(f, u, 0.72, 2.45, 2.95, 3.5, { eye: "", sill: false, bars: 1, frame: 0.08 });
      tracery(flat, 1.4, 0.72, 1.4, 2.5, 3.1, { eye: "", bars: 2, frame: 0.08 });
    } else { tracery(f, 1.25, 0.8, 1.35, 2.5, 3.15, { bars: 3, frame: 0.09 }); tracery(flat, 1.4, 0.8, 1.35, 2.5, 3.15, { bars: 3, frame: 0.09 }); }
  }
  // Rain pipes beside the choir
  for (const s of [-1, 1]) add(ring(D - 0.35, MID + s * (C + 0.12), 0.09, 6), 0, TOP - 0.2, LEAD);

  const commons = (n) => `https://commons.wikimedia.org/wiki/File:Oelde_-_Evangelische_Kirche_-_${n}.jpg`;
  return {
    id: "w85446206", name: "Evangelische Stadtkirche",
    shapeSources: [commons(1), commons(2), commons(3), "https://www.openstreetmap.org/way/85446206", "https://www.wcs.nrw.de/geobasis/wcs_nw_ndom?SERVICE=WCS&REQUEST=GetCapabilities"],
    notes: "No published height was found, so none is given as a fact. Eaves and ridges are measured in the state's 0.5 m surface model (Geobasis NRW). The tip of the spire and the cross (30 m) are estimated from the photos, because the model misses thin points. Doors, windows, buttresses and colors follow the photos of the west and east ends. The windows on the north and south sides are partly estimated.",
    sections: b.out,
  };
}
