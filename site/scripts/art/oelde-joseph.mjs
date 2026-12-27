// St. Joseph in Oelde: a brick church with a rose window over the street, a square tower beside it, and a round choir.
import { building, MODEL } from "./oelde-tools.mjs";

const { abs, cos, max, min, PI, sin } = Math;
const BRICK = "#7c4b44", RING = "#93625a", GREEN = "#a5a893", PALE = "#b9b7a2", OCHRE = "#bf9a58", TILE = "#6e665f", SLATE = "#77736e", DARK = "#33322f", GLASS = "#434a50", COPPER = "#5fa39a", DOOR = "#5a3c2b";

export function st_joseph() {
  // x runs from the street to the choir, and the ridge lies at y = 0.1.
  const b = building(441234.209, 5742968.916, 15.93), { block, plane, add, ring, wall } = b;
  const MID = 0.1, RIDGE = 16, FALL = 0.62, up = ([, y]) => RIDGE - abs(y - MID) * FALL;
  // Every stone gets the same color each time.
  let seed = 7;
  const roll = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, stone = () => { const r = roll(); return r < 0.3 ? OCHRE : r < 0.62 ? PALE : GREEN; };
  /** A gable roof along the ridge, with nothing under it. */
  const over = (x0, x1, half) => block(x0, x1, MID - half, MID + half, RIDGE - half * FALL - 0.12, RIDGE, BRICK, { roof: "gable", rise: half * FALL, roofColor: TILE, ...(x1 - x0 < half * 2 && { ridge: "short" }) });

  // The front: a wide gable with the rose window
  const X = -36.3, BACK = -34.8, H = 6.8;
  block(X, BACK, MID - H, MID + H, 0, up([0, MID + H]) - 0.02, BRICK);
  block(X, BACK, MID - H, MID + H, up([0, MID + H]) - 0.02, RIDGE - 0.06, BRICK, { roof: "gable", rise: H * FALL, ridge: "short", roofColor: TILE });
  over(X + 0.02, BACK, 7.45);
  {
    const f = wall([X, MID + H], [X, MID - H]), m = H;
    for (const s of [-1, 1]) { f.bar(m + s * 7.5, up([0, MID + 7.5]) - 0.08, m, RIDGE - 0.04, 0.2, 0.48, DARK, { step: 0.15, back: 0 }); }
    f.box(m - 0.09, m + 0.09, RIDGE - 0.1, RIDGE + 0.12, 0.4, GREEN);
    f.box(m - 0.1, m + 0.1, 13.25, 14.1, 0.05, PALE); f.box(m - 0.33, m + 0.33, 13.72, 13.92, 0.05, PALE);
    // Rose window: an outer ring of forty panes around twenty long ones
    const z = 8.2;
    f.circles(m, z, [[3.42, RING], [2.77, GREEN], [2.63, GLASS]], BRICK, 0.02, { n: 20 });
    f.hoop(m, z, 2.07, 0.13, 0.17, GREEN, 40); f.hoop(m, z, 0.31, 0.14, 0.18, GREEN, 12);
    for (let i = 0; i < 40; i++) { const a = ((i + 0.5) * PI) / 20; f.bar(m + 2.1 * cos(a), z + 2.1 * sin(a), m + 2.66 * cos(a), z + 2.66 * sin(a), 0.1, 0.155, i % 3 ? GREEN : OCHRE, { step: 0.15 }); if (i % 2) continue; const q = (i * PI) / 20; f.bar(m + 0.36 * cos(q), z + 0.36 * sin(q), m + 2.04 * cos(q), z + 2.04 * sin(q), 0.1, 0.16, i % 6 ? GREEN : OCHRE, { step: 0.12 }); }
    // Half-round window at the foot
    f.arch(m, 4.5, 0.35, 1.12, 3.4, 0.03, RING, { n: 14 }); f.arch(m, 2.84, 0.3, 1.12, 2.54, 0.06, GREEN, { n: 12 }); f.arch(m, 2.6, 0.42, 1.12, 2.42, 0.08, GLASS, { n: 12 });
    for (const x of [-0.8, -0.27, 0.27, 0.8]) f.box(m + x - 0.04, m + x + 0.04, 0.42, 1.12 + Math.sqrt(1.69 - x * x), 0.12, GREEN);
    for (let y = 0.7; y < 2.3; y += 0.32) { const q = y < 1.12 ? 1.3 : Math.sqrt(1.69 - (y - 1.12) ** 2); f.box(m - q, m + q, y, y + 0.025, 0.1, "#5d646a"); }
    // Stone piers on both corners, wider toward the ground
    for (const s of [-1, 1]) for (let i = 0; i < 15; i++) {
      const z0 = 0.33 + i * 0.312, out = 6.86 + 0.34 * (1 - i / 14), inner = 4.5, joints = [inner, inner + 0.45 + 0.5 * roll(), inner + 1.25 + 0.45 * roll(), out];
      for (let k = 0; k < 3; k++) { const [p, q] = [m + s * joints[k], m + s * joints[k + 1]]; f.box(min(p, q) + (k ? 0.01 : 0), max(p, q), z0, z0 + 0.3, 0.09 + 0.12 * (1 - i / 14), stone(), { back: k === 2 ? -1.45 : -0.1 }); }
    }
    f.box(-0.4, f.long + 0.4, 0, 0.33, 0.24, GREEN, { back: -1.45 });
    for (const x of [-3.72, 3.92]) f.box(m + x - 0.11, m + x + 0.11, 1.4, 1.75, 0.05, "#5d6b74");
  }

  // Nave, with a wider part behind the front
  const S = -10.35, N = 9.7, P = -11.05, END = 1.3, T = -28;
  block(BACK, T, P, 7, 0, up([0, P]) - 0.12, BRICK);
  block(T, END, S, N, 0, up([0, S]) - 0.12, BRICK);
  plane([[BACK, P], [T, P], [T, S + 0.2], [BACK, S + 0.2]], 5, (p) => up(p) - 0.06, BRICK, TILE);
  for (const [x0, x1, y0, y1] of [[BACK, BACK + 0.3, P, MID], [T - 0.3, T, P, S], [T, T + 0.3, 7, N]]) plane([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 8, (p) => up(p) - 0.05, BRICK, TILE);
  over(BACK + 0.2, T + 0.45, 11.7); over(T + 0.45, END, 10.75);
  for (const [a, c, y] of [[BACK, T + 0.45, 11.7], [T + 0.45, -5.3, 10.75]]) block(a, c, MID - y - 0.12, MID - y + 0.04, RIDGE - y * FALL - 0.14, RIDGE - y * FALL + 0.02, DARK);
  block(T + 0.45, -5.3, MID + 10.71, MID + 10.87, RIDGE - 10.75 * FALL - 0.14, RIDGE - 10.75 * FALL + 0.02, DARK);
  const slits = (f, us, w, z0, z1) => { for (const u of us) { f.arch(u, w + 0.24, z0 - 0.1, z1 - w / 2, z1 + 0.12, 0.05, GREEN, { n: 5 }); f.arch(u, w, z0, z1 - w / 2, z1, 0.08, GLASS, { n: 5 }); f.cap(u - w / 2 - 0.2, u + w / 2 + 0.2, z0 - 0.25, z0 - 0.08, 0.14, GREEN); for (let z = z0 + 0.7; z < z1 - 0.4; z += 0.7) f.box(u - w / 2, u + w / 2, z, z + 0.03, 0.1, "#5d646a"); } };
  /** Four windows on each side stand high in the wall, each in a deep pale frame with a sloping sill. */
  const WINDOWS = [-25.35, -19.8, -14.2, -8.6], south = wall([T, S], [-4.8, S]), north = wall([-4.8, N], [T, N]);
  const tall = (f, u, w, z0, z1) => {
    f.arch(u, w + 0.5, z0 - 0.05, z1 - w / 2, z1 + 0.25, 0.05, PALE, { n: 8 }); f.arch(u, w, z0 + 0.12, z1 - w / 2, z1, 0.08, GLASS, { n: 8 }); f.cap(u - w / 2 - 0.25, u + w / 2 + 0.25, z0 - 0.2, z0 + 0.14, 0.2, PALE);
    f.box(u - 0.025, u + 0.025, z0 + 0.12, z1 - 0.08, 0.1, "#5d646a"); for (let z = z0 + 0.6; z < z1 - 0.3; z += 0.5) f.box(u - w / 2, u + w / 2, z, z + 0.03, 0.1, "#5d646a");
  };
  for (const f of [south, north]) f.box(0, f.long, 0, 0.4, 0.06, GREEN);
  for (const x of WINDOWS) { tall(south, x - T, 1, 5.5, 8.95); tall(north, -4.8 - x, 1, 5.5, 8.95); }
  // Way in from the square
  {
    const f = wall([BACK, P], [T, P]), m = -30.95 - BACK;
    f.box(0, f.long, 0, 0.4, 0.06, GREEN);
    // The doors stand in a wide opening under a flat arch, with red brown wood above them
    f.arch(m, 3.3, 0, 4.35, 5.05, 0.07, PALE, { n: 10 }); f.arch(m, 2.5, 0.3, 4.2, 4.72, 0.1, "#6b4238", { n: 10 });
    for (const s of [-1, 1]) { const u = m + s * 0.61; f.box(u - 0.58, u + 0.58, 0.32, 2.75, 0.14, DOOR); f.box(u - 0.36, u + 0.36, 1.15, 2.5, 0.17, GLASS); }
    f.box(m - 1.25, m + 1.25, 2.78, 2.92, 0.17, "#3c281d"); for (const x of [-0.63, 0, 0.63]) f.box(m + x - 0.03, m + x + 0.03, 2.92, 4.5, 0.14, "#4a2e26");
    f.box(m - 2, m + 2, 0, 0.3, 0.9, "#8f8f88"); f.box(m - 2.2, m + 2.2, 0, 0.15, 1.4, "#8f8f88");
    slits(f, [-32.5 - BACK, -30.3 - BACK], 0.34, 5.6, 6.45);
    const w = wall([BACK, MID - H], [BACK, P]); w.box(0, w.long, 0, 0.4, 0.06, GREEN); w.box(2.2, 3.0, 6.3, 7.4, 0.08, GREEN); w.box(2.32, 2.88, 6.42, 7.28, 0.11, GLASS);
  }

  // Tower
  {
    const [x0, x1, y0, y1] = [-34.7, -28.15, 7, 12.95], TOP = 20.35, PEAK = 25.2;
    block(x0, x1, y0, y1, 0, TOP, BRICK); block(x0 - 0.05, x1 + 0.05, y0 - 0.05, y1 + 0.05, 0, 0.4, GREEN);
    const faces = [wall([x0, y1], [x0, y0]), wall([x0, y0], [x1, y0]), wall([x1, y0], [x1, y1]), wall([x1, y1], [x0, y1])];
    for (const [i, f] of faces.entries()) {
      f.box(-0.04, f.long + 0.04, 18.15, TOP, 0.04, GREEN); f.box(-0.07, f.long + 0.07, 18.15, 18.38, 0.07, PALE);
      const n = 5, gap = (f.long - 1.75) / (n - 1);
      for (let k = 0; k < n; k++) {
        const u = 0.875 + k * gap;
        if (k) f.box(u - gap / 2 - 0.2, u - gap / 2 + 0.2, 18.5 + 0.25 * (k % 2), 19.1 + 0.4 * (k % 2), 0.055, k % 2 ? OCHRE : PALE);
        f.arch(u, 0.56, 18.52, 19.28, 19.56, 0.07, DARK, { n: 4 }); f.box(u - 0.34, u + 0.34, 18.42, 18.52, 0.12, PALE);
        for (let z = 18.58; z < 19.3; z += 0.17) f.cap(u - 0.28, u + 0.28, z, z + 0.08, 0.13, "#6a5648");
      }
      if (i === 0 || i === 3) f.box(f.long / 2 - 0.2, f.long / 2 + 0.2, 12.2, 13.3, 0.05, GLASS);
    }
    // Stones on the corners, long and short in turn
    for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x1, y1, -1, -1], [x0, y1, 1, -1]]) for (let z = 0.4, i = 0; z < 17.9; i++) {
      const h = 0.46 + 0.16 * roll(), a = i % 2 ? 0.62 : 0.34, c = i % 2 ? 0.34 : 0.62, xs = [cx - sx * 0.035, cx + sx * a], ys = [cy - sy * 0.035, cy + sy * c];
      block(min(...xs), max(...xs), min(...ys), max(...ys), z, min(18.15, z + h - 0.015), stone()); z += h;
    }
    const o = 0.62, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    block(x0 - o, x1 + o, y0 - o, y1 + o, TOP - 0.32, TOP - 0.1, "#3f4a46"); block(x0 - o - 0.08, x1 + o + 0.08, y0 - o - 0.08, y1 + o + 0.08, TOP - 0.12, TOP + 0.05, "#2f3a37");
    block(x0 - o, x1 + o, y0 - o, y1 + o, TOP - 0.1, PEAK, "#2f3a37", { roof: "pointed", rise: PEAK - TOP, roofColor: SLATE });
    // Copper balls and the cross
    add(ring(cx, cy, 0.17), PEAK - 0.35, PEAK + 0.5, "#6b655c", { roof: "pointed", rise: 0.5 });
    const ball = (z, r) => { add(ring(cx, cy, r * 0.75), z - r, z - r * 0.5, COPPER); add(ring(cx, cy, r), z - r * 0.55, z + r, COPPER, { roof: "dome", rise: r }); };
    add(ring(cx, cy, 0.09, 6), PEAK, 28.85, "#79b0a8"); ball(PEAK + 0.75, 0.27); ball(PEAK + 1.5, 0.15);
    const f = wall([cx, cy + 1], [cx, cy - 1]); f.box(0.42, 1.58, 28.13, 28.27, 0.05, "#79b0a8", { back: -0.05 }); f.hoop(1, 28.2, 0.27, 0.07, 0.045, "#79b0a8", 8);
    // The small roof that leads the rain around the tower
    const g = 13.85, low = 12.35;
    for (const s of [-1, 1]) plane([[cx, y0], [cx, MID + (RIDGE - g) / FALL], [cx + s * 1.7, y0]], low - 0.2, ([x]) => g - abs(x - cx) * ((g - low) / 1.7), TILE, TILE);
  }

  // Arms on both sides of the choir
  const TX0 = -4.8, TX1 = 1.45, TM = (TX0 + TX1) / 2, TT = 14.05, TF = 0.6, TY = 11.65, te = TT - 3.12 * TF, reach = 3.7;
  block(TX0, TX1, -TY, TY, 0, te, BRICK);
  block(TX0, TX1, -TY, TY, te - 0.02, TT - 0.05, BRICK, { roof: "gable", rise: TT - 0.05 - te, roofColor: TILE });
  block(TM - reach, TM + reach, -TY + 0.05, TY - 0.05, TT - reach * TF - 0.12, TT, BRICK, { roof: "gable", rise: reach * TF, roofColor: TILE });
  for (const f of [wall([TX0, -TY], [TX1, -TY]), wall([TX1, TY], [TX0, TY])]) { const m = f.long / 2; f.box(0, f.long, 0, 0.4, 0.06, GREEN); for (const s of [-1, 1]) f.bar(m + s * reach, TT - reach * TF - 0.05, m, TT - 0.01, 0.16, 0.3, DARK, { step: 0.2 }); }
  // Five windows side by side in one pale frame, high in both gables
  for (const [f, m] of [[wall([TX0, -TY], [TX1, -TY]), -1.55 - TX0], [wall([TX1, TY], [TX0, TY]), TX1 + 1.55]]) {
    f.box(m - 2.15, m + 2.15, 9.45, 11.7, 0.06, PALE); f.cap(m - 2.25, m + 2.25, 9.3, 9.5, 0.16, PALE);
    for (let i = -2; i <= 2; i++) { const u = m + i * 0.82; f.box(u - 0.29, u + 0.29, 9.85, 11.35, 0.09, GLASS); f.box(u - 0.29, u + 0.29, 10.58, 10.62, 0.11, "#5d646a"); }
  }
  block(-3.65, -2.75, -6.05, -5.15, 12, 15.1, BRICK); block(-3.72, -2.68, -6.12, -5.08, 14.85, 15, GREEN);

  // Round choir under half a cone
  add(ring(1.55, MID, 6.2, 32), 0, 11.95, BRICK); add(ring(1.55, MID, 6.25, 32), 0, 0.4, GREEN); add(ring(1.55, MID, 6.27, 32), 11.6, 11.9, GREEN);
  add(ring(1.55, MID, 6.72, 32), 11.7, 11.86, DARK); add(ring(1.55, MID, 6.64, 32), 11.78, RIDGE - 0.01, DARK, { roof: "pointed", rise: 4.13, roofColor: TILE });

  // Small round windows in pairs, under the choir's roof
  for (const a of [-37, -27, 27, 37].map((d) => (d * PI) / 180)) {
    const spot = [1.55 + 6.2 * cos(a), MID + 6.2 * sin(a)], along = [-sin(a), cos(a)], f = wall([spot[0] - along[0], spot[1] - along[1]], [spot[0] + along[0], spot[1] + along[1]]);
    f.arch(1, 0.84, 8, 9.75, 10.2, 0.06, PALE, { n: 6 }); f.arch(1, 0.56, 8.15, 9.75, 10.05, 0.09, GLASS, { n: 6 }); f.cap(0.52, 1.48, 7.75, 8.12, 0.16, PALE);
  }

  // The first part of the parish wing
  {
    const E0 = -20.55, W0 = -5.3, R = -1.7, HIGH = 8.75, east = (x) => HIGH - (x - R) * 0.76, west = (x) => HIGH - (R - x) * 1.27;
    block(W0, TX1, E0, -TY, 0, 4.15, BRICK); block(R - 1, TX1, E0, -TY, 0, east(TX1), BRICK);
    plane([[R, E0], [TX1 + 0.5, E0], [TX1 + 0.5, -TY], [R, -TY]], east(TX1 + 0.5) - 0.14, ([x]) => east(x), BRICK, TILE);
    plane([[R, -TY], [-6.15, -TY], [-6.15, E0], [R, E0]], west(-6.15) - 0.14, ([x]) => west(x), BRICK, TILE);
    for (const y of [-14.7, -18.9]) { const f = wall([-5.1, y + 0.45], [-5.1, y - 0.45]); add([f.at(0, 0), f.at(0.9, 0), f.at(0.9, -1.3), f.at(0, -1.3)], 3.8, 5.75, "#6b6f72", { roof: "gable", rise: 0.35, roofColor: TILE }); f.box(0.12, 0.78, 4.55, 5.3, 0.04, "#e4e4df"); f.box(0.2, 0.7, 4.63, 5.22, 0.06, GLASS, { windows: "glass" }); }
    const w = wall([W0, -TY], [W0, E0]), e = wall([TX1, E0], [TX1, -TY]);
    for (const f of [w, e]) for (const u of [1.6, 4.45, 7.3]) { f.box(u - 0.75, u + 0.75, 0.95, 2.35, 0.04, "#e4e4df"); for (const k of [-0.68, 0.03]) f.box(u + k, u + k + 0.65, 1.02, 2.28, 0.07, GLASS, { windows: "glass" }); f.box(u - 0.85, u + 0.85, 0.83, 0.95, 0.1, GREEN); }
  }

  return {
    id: "w115432776", name: "St. Joseph",
    shapeSources: ["https://www.katholischinoelde.de/st-joseph", "https://www.openstreetmap.org/way/115432776", MODEL, "https://www.wms.nrw.de/geobasis/wms_nw_dop?SERVICE=WMS&REQUEST=GetCapabilities", "https://www.gis.nrw.de/geobasis/3D_mesh/SceneServer"],
    notes: "No published height was found, so none is given as a fact. All roofs are measured in the state's 0.5 m surface model and photo from the air (Geobasis NRW). The front and the tower follow the photo on the parish's page, and the cross (28.9 m) is estimated from it. The windows of the long side, the south gable and the choir, and the side door, are placed after the state's 3D mesh of June 2024 (Geobasis NRW). Trees hide the north side there, so it repeats the south side. The doors themselves are estimated.",
    sections: b.out,
  };
}
