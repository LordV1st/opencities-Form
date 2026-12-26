// Haus Vornholz, a castle in a moat at Ostenfelde near Oelde, and the two long buildings around its yard.
// 0 m is the courtyard. The water outside lies about a meter lower, so the state's surface model shows the outer eaves a meter higher than the inner ones.
import { building } from "./oelde-tools.mjs";

const { abs, cos, max, min, PI, sin } = Math;
const PLASTER = "#f6dfa0", WHITE = "#efece2", TILE = "#b45a42", RIDGE = "#8f4634", STONE = "#b9ae99", GRAY = "#908b80", SHUTTER = "#2a3b41", SLATS = "#3a4e55", SASH = "#f3f2ec", PANE = "#48535c", IRON = "#23272a", RED = "#a8323a", BRICK = "#925343", BOARD = "#5b4334", OCHRE = "#c0985c";
const commons = (name) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(name.replaceAll(" ", "_"))}`;
const MODEL = "https://www.wcs.nrw.de/geobasis/wcs_nw_ndom?SERVICE=WCS&REQUEST=GetCapabilities";

/** What both buildings are made of. */
function parts(b) {
  const { add, ring } = b;
  /** A window in a stone frame, with its shutters closed or folded back. */
  const window = (f, u, z0, z1, w, open, d = 0) => {
    f.box(u - w / 2 - 0.19, u + w / 2 + 0.19, z0 - 0.22, z1 + 0.2, d + 0.04, STONE);
    const leaf = (x) => { const h = w / 4 - 0.02; f.box(x - h, x + h, z0, z1, d + 0.1, SHUTTER); const m = (z0 + z1) / 2; for (const [a, c] of [[z0 + 0.12, m - 0.06], [m + 0.06, z1 - 0.12]]) f.box(x - h + 0.08, x + h - 0.08, a, c, d + 0.12, SLATS); };
    if (!open) { leaf(u - w / 4); leaf(u + w / 4); return; }
    panes(f, u, z0, z1, w, d); if (open !== "bare") for (const s of [-1, 1]) leaf(u + s * w * 0.76);
  };
  /** White wood and glass, in two leaves with bars. */
  const panes = (f, u, z0, z1, w, d = 0, rows = 3) => { f.box(u - w / 2, u + w / 2, z0, z1, d + 0.06, SASH); for (const s of [-1, 1]) for (let i = 0; i < rows; i++) { const h = (z1 - z0 - 0.08) / rows; f.box(u + (s < 0 ? -w / 2 + 0.08 : 0.04), u + (s < 0 ? -0.04 : w / 2 - 0.08), z0 + 0.08 + h * i, z0 + h * (i + 1), d + 0.085, PANE, { windows: "glass" }); } };
  /** A shutter painted in red and white, with an hourglass on it. */
  const hourglass = (f, u, z0, z1, w, d = 0) => { const m = (z0 + z1) / 2; f.box(u - w / 2 - 0.13, u + w / 2 + 0.13, z0 - 0.13, z1 + 0.13, d + 0.03, STONE); f.box(u - w / 2, u + w / 2, z0, z1, d + 0.06, "#f1ede6"); f.lean(u - w / 2, u, z0, z1, m, d + 0.08, RED); f.lean(u, u + w / 2, z0, m, z1, d + 0.08, RED); f.triangle(u - w / 2, u + w / 2, z0, m, d + 0.1, "#f1ede6"); };
  /** A door leaf with a red and white zigzag. Each stripe lies a hair in front of the one above it. */
  const zigzag = (f, u0, u1, z0, z1, d) => { const rise = (u1 - u0) * 0.55, step = 0.155; f.box(u0, u1, z0, z1, d, RED); let i = 0; for (let z = z1 - 0.02; z > z0 + rise + 0.05; z -= step, i++) f.triangle(u0, u1, max(z0, z - rise), z, d + 0.01 + i * 0.006, i % 2 ? RED : "#f1ede6"); };
  const urn = (x, y, z) => { add(ring(x, y, 0.2), z, z + 0.14, GRAY); add(ring(x, y, 0.13), z + 0.12, z + 0.26, GRAY); add(ring(x, y, 0.27), z + 0.24, z + 0.72, "#a19a8b"); add(ring(x, y, 0.33), z + 0.7, z + 0.82, GRAY); add(ring(x, y, 0.17), z + 0.8, z + 1.15, GRAY, { roof: "pointed", rise: 0.3 }); };
  const lantern = (x, y, z, k = 1) => { const part = (r, z0, z1, color, more) => add(ring(x, y, r * k, 6), z + z0 * k, z + z1 * k, color, more); part(0.17, 0, 0.1, IRON); part(0.06, 0.08, 0.4, IRON); [0.15, 0.19, 0.23].forEach((r, i) => { part(r, 0.36 + i * 0.2, 0.56 + i * 0.2, "#a9b4b2", { windows: "glass" }); part(r + 0.035, 0.35 + i * 0.2, 0.38 + i * 0.2, IRON); }); part(0.34, 0.95, 1.2, IRON, { roof: "pointed", rise: 0.24 }); part(0.1, 1.1, 1.3, IRON); part(0.05, 1.28, 1.5, IRON, { roof: "pointed", rise: 0.15 }); };
  const vane = (x, y, z) => { add(ring(x, y, 0.12), z - 0.3, z + 0.12, IRON, { roof: "pointed", rise: 0.2 }); const f = b.wall([x, y + 1], [x, y - 1]); f.box(0.93, 1.07, z, z + 1.75, 0.073, IRON, { back: -0.073 }); f.box(0.75, 1.25, z + 0.55, z + 0.6, 0.03, IRON, { back: -0.03 }); f.box(1.05, 1.5, z + 1.15, z + 1.42, 0.03, IRON, { back: -0.03 }); };
  return { window, panes, hourglass, zigzag, urn, lantern, vane };
}

function castle() {
  // x runs from the garden to the courtyard and the bridge, y to the north.
  const b = building(437029.64, 5746811.84, -4.45), { block, plane, add, ring, wall } = b, { window, panes, hourglass, zigzag, urn, lantern, vane } = parts(b);
  const LOW = [2.97, 6.05], HIGH = [7.98, 10.5], EAVES = 11.3;
  const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  /** Two floors of windows at these places, with the ones named in `open` folded back. */
  const rows = (f, us, open = "", w = 1.42) => us.forEach((u, i) => { window(f, u, ...HIGH, w, open.includes(`h${i} `)); window(f, u, ...LOW, w, open.includes(`l${i} `)); });
  /** The foot of a wall, and the board and gutter under the roof. */
  const trim = (f, top = EAVES, foot = 0.5) => { f.box(0, f.long, 0, foot, 0.07, GRAY); f.box(0, f.long, top - 0.32, top - 0.02, 0.3, BOARD); f.box(-0.2, f.long + 0.2, top - 0.1, top + 0.03, 0.56, "#56514b", { back: 0.44 }); };

  // Main house
  const [X0, X1, Y0, Y1] = [-25, -8.9, -17.6, 18], TOP = 22.9, SLOPE = (TOP - EAVES) / 8.55;
  block(X0, X1, Y0, Y1, 0, EAVES - 0.02, PLASTER);
  add(rect(X0 - 0.5, X1 + 0.5, Y0 - 0.5, Y1 + 0.5), EAVES, TOP, TILE, { roof: "pointed", rise: TOP - EAVES, roofColor: TILE });
  block(-17.1, -16.8, -9.2, 9.6, TOP - 0.12, TOP + 0.06, RIDGE);
  const onRoof = (x) => EAVES + (X1 + 0.5 - x) * SLOPE;
  for (const y of [9.4, -8.9]) { block(-17.95, -16.05, y - 0.9, y + 0.9, 19, 24.3, "#e6dcc4", { roofColor: "#4a4744" }); block(-18.05, -15.95, y - 1, y + 1, 24.0, 24.2, STONE); }

  // The front to the courtyard, from the south wing to the north wing
  {
    const f = wall([X1, Y0], [X1, Y1]), at = (y) => y - Y0;
    f.box(at(-11), at(10), 0, 0.12, 0.05, GRAY); f.box(at(-11), f.long, EAVES - 0.32, EAVES - 0.02, 0.3, BOARD); f.box(at(-10.4), f.long + 0.3, EAVES - 0.1, EAVES + 0.03, 0.56, "#56514b", { back: 0.44 });
    for (const [y, open] of [[-10.15, 0], [-7.7, 1], [-4.2, 1], [-1.33, 1], [1.45, 1], [4.7, 1], [8.1, 1], [11.75, 0]]) window(f, at(y), ...HIGH, 1.3, open);
    for (const [y, open] of [[-10.1, 1], [-7.7, 0], [-4.2, 1], [1.45, 0], [4.7, 0], [8.1, 0]]) window(f, at(y), ...LOW, 1.42, open);
    for (const y of [-7.7, 1.75, 5.6, 8.6]) { f.box(at(y) - 0.62, at(y) + 0.62, 0.12, 1.5, 0.04, STONE); panes(f, at(y), 0.28, 1.3, 0.85, 0, 2); }
    // Portal with the coat of arms
    const p = at(-1.33);
    f.box(p - 1.15, p + 1.15, 2.3, 5.35, 0.14, STONE); f.box(p - 0.98, p + 0.98, 2.3, 5.1, 0.18, "#a89d88"); for (const s of [-1, 1]) { f.box(p + s * 1.24 - 0.12, p + s * 1.24 + 0.12, 3.3, 4.9, 0.1, GRAY); f.box(p + s * 1.28 - 0.18, p + s * 1.28 + 0.18, 3.5, 4.1, 0.14, STONE); }
    for (const s of [-1, 1]) zigzag(f, s < 0 ? p - 0.8 : p + 0.02, s < 0 ? p - 0.02 : p + 0.8, 2.34, 4.82, 0.2);
    f.box(p - 0.03, p + 0.03, 2.34, 4.82, 0.36, "#7f252c");
    f.box(p - 1.2, p + 1.2, 5.3, 5.55, 0.24, "#a89d88"); f.box(p - 1.36, p + 1.36, 5.55, 5.7, 0.42, STONE); f.triangle(p - 1.4, p + 1.4, 5.68, 6.28, 0.44, STONE); f.triangle(p - 1.0, p + 1.0, 5.74, 6.1, 0.47, "#8f8674"); add(ring(...f.at(p, 0.45), 0.13), 5.78, 6.05, STONE);
    f.under(p - 1.12, p + 1.12, 5.9, (x) => 6.35 + 1.15 * cos(((x - p) / 1.12) * 1.25), 8, 0.16, STONE);
    f.circles(p, 6.75, [[0.46, "#c9bfaa"], [0.32, "#a08c76"]], STONE, 0.17, { n: 8 });
    for (const s of [-1, 1]) { f.box(p + s * 0.82 - 0.17, p + s * 0.82 + 0.17, 6.05, 7.0, 0.26, GRAY); add(ring(...f.at(p + s * 0.72, 0.2), 0.17), 6.95, 7.3, GRAY); f.box(p + s * 0.6 - 0.12, p + s * 0.6 + 0.12, 6.55, 6.72, 0.28, STONE); }
    f.box(p - 0.36, p + 0.36, 7.3, 7.5, 0.24, GRAY); for (const x of [-0.3, 0, 0.3]) f.triangle(p + x - 0.17, p + x + 0.17, 7.48, 7.85 - abs(x) * 0.4, 0.24, STONE);
    // Double stairs
    const wide = 1.55, far = 5.15, D = 2.1;
    f.box(p - wide, p + wide, 0, 2.3, D, PLASTER, { back: 0 }); f.box(p - wide - 0.05, p + wide + 0.05, 2.12, 2.34, D + 0.06, GRAY, { back: 0 });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 12; i++) { const a = p + s * (wide + (i * (far - wide)) / 12), c = p + s * (wide + ((i + 1) * (far - wide)) / 12), z = 2.3 - ((i + 1) * 2.3) / 13; f.box(min(a, c), max(a, c), 0, z, D - 0.25, GRAY, { back: 0 }); }
      const [u0, u1, zl, zr] = s < 0 ? [p - far, p - wide, 0.12, 2.3] : [p + wide, p + far, 2.3, 0.12];
      f.lean(u0, u1, 0, zl, zr, D, PLASTER, { back: D - 0.27 }); f.lean(u0, u1, 0, zl + 0.1, zr + 0.1, D + 0.05, GRAY, { back: D - 0.02 }); f.lean(u0 + 0.05, u1, 0, max(0.03, zl - 0.14), zr - (s < 0 ? 0.14 : 0.09), D + 0.07, PLASTER, { back: D });
      f.bar(p + s * wide, 3.3, p + s * far, 1.12, 0.05, D - 0.08, "#4a5a50", { step: 0.22, back: D - 0.13 }); f.bar(p + s * wide, 2.75, p + s * far, 0.57, 0.035, D - 0.09, "#4a5a50", { step: 0.3, back: D - 0.12 });
      for (let i = 0; i <= 5; i++) { const u = wide + ((far - wide) * i) / 5, z = 2.3 - (i * 2.18) / 5; f.box(p + s * u - 0.022, p + s * u + 0.022, z, z + 1, D - 0.08, "#4a5a50", { back: D - 0.13 }); }
      add(ring(...f.at(p + s * 1.25, D - 0.35), 0.28), 2.34, 2.8, "#b0674e"); add(ring(...f.at(p + s * 1.25, D - 0.35), 0.05, 5), 2.8, 3.5, BOARD); add(ring(...f.at(p + s * 1.25, D - 0.35), 0.42), 3.4, 4.1, "#40583a", { roof: "dome", rise: 0.4 });
      lantern(...f.at(p + s * 5.3, D + 0.1), 1.8); add(ring(...f.at(p + s * 5.3, D + 0.1), 0.05, 5), 0, 1.9, IRON);
      f.box(p + s * 0.95 - 0.14, p + s * 0.95 + 0.14, 0, 2.15, D + 0.04, GRAY);
    }
    f.box(p - wide, p + wide, 3.27, 3.32, D - 0.08, "#4a5a50", { back: D - 0.13 }); f.box(p - wide, p + wide, 2.72, 2.755, D - 0.09, "#4a5a50", { back: D - 0.12 });
    for (const x of [-0.75, 0, 0.75]) f.box(p + x - 0.022, p + x + 0.022, 2.3, 3.3, D - 0.08, "#4a5a50", { back: D - 0.13 });
    for (const s of [-1, 1]) zigzag(f, s < 0 ? p - 0.8 : p + 0.02, s < 0 ? p - 0.02 : p + 0.8, 0.05, 2.08, D + 0.02);
    // The hatch over the gutter, with its small stone gable
    const h = at(2.9), g = EAVES - 0.35, SAND = "#d3c596";
    add([f.at(h - 0.72, 0.1), f.at(h + 0.72, 0.1), f.at(h + 0.72, -3), f.at(h - 0.72, -3)], g, 14.65, SAND, { roof: "gable", rise: 0.5, roofColor: TILE });
    for (const s of [-1, 1]) f.box(h + s * 0.61 - 0.16, h + s * 0.61 + 0.16, g, 13.4, 0.6, SAND, { back: 0 });
    f.box(h - 0.77, h + 0.77, 13.35, 13.7, 0.6, SAND, { back: 0 }); f.box(h - 0.77, h + 0.77, 13.7, 14.12, 0.58, "#cbbd90", { back: 0 }); f.box(h - 0.1, h + 0.1, 13.78, 14.04, 0.6, "#3a3a34");
    f.box(h - 0.84, h + 0.84, 14.1, 14.2, 0.68, "#b9ab80", { back: 0 }); f.triangle(h - 0.84, h + 0.84, 14.18, 14.78, 0.66, SAND, { back: 0 }); f.triangle(h - 0.6, h + 0.6, 14.24, 14.64, 0.68, "#bfb084"); f.box(h - 0.5, h + 0.5, g, 11.42, 0.57, "#d8ccab", { back: 0 }); f.box(h - 0.5, h + 0.5, 11.4, 11.56, 0.66, SAND, { back: 0 });
    hourglass(f, h, 11.58, 13.33, 0.9, 0.5);
    // Clock turret
    const [cx, cy, s] = [-12.8, -0.55, 0.67], foot = onRoof(cx + s) - 0.3, DOME = "#74b3a6", sides = [wall([cx + s, cy - s], [cx + s, cy + s]), wall([cx - s, cy - s], [cx + s, cy - s]), wall([cx + s, cy + s], [cx - s, cy + s])];
    block(cx - s, cx + s, cy - s, cy + s, foot, 18.62, "#eceae3"); block(cx - s - 0.08, cx + s + 0.08, cy - s - 0.08, cy + s + 0.08, 18.58, 18.7, "#d9d6cc"); block(cx - 0.52, cx + 0.52, cy - 0.52, cy + 0.52, 18.6, 19.5, "#2c3437");
    for (const c of sides) { for (const u of [0.1, s, 2 * s - 0.1]) c.box(u - 0.055, u + 0.055, 18.68, 19.5, -0.08, "#eceae3"); c.box(0.17, 2 * s - 0.17, 17.5, 18.46, 0.03, "#23292c"); c.hoop(s, 17.98, 0.4, 0.07, 0.05, "#c8b27a", 8); c.bar(s, 17.98, s, 18.32, 0.05, 0.06, "#e6d9a8"); c.bar(s, 17.98, s + 0.22, 18.1, 0.05, 0.06, "#e6d9a8"); for (const u of [s - 0.24, s + 0.24]) c.box(u - 0.21, u + 0.21, 17.08, 17.42, 0.03, PANE, { windows: "glass" }); }
    block(cx - s - 0.12, cx + s + 0.12, cy - s - 0.12, cy + s + 0.12, 19.48, 19.62, "#cfe0da"); add(ring(cx, cy, 0.8, 10), 19.6, 20.45, DOME, { roof: "dome", rise: 0.8 }); add(ring(cx, cy, 0.14), 20.4, 20.75, DOME, { roof: "pointed", rise: 0.3 }); add(ring(cx, cy, 0.04, 6), 20.6, 21.9, IRON); add(ring(cx, cy, 0.12), 21.0, 21.2, OCHRE); add(ring(cx, cy, 0.07), 21.8, 22, OCHRE);
    // Small windows in the tiles
    for (const [x, y] of [[-10.4, -7.1], [-10.4, -0.6], [-10.4, 5.9], [-10.4, 12.3], [-15.9, -6.3], [-15.9, 7.3]]) plane(rect(x - 0.28, x + 0.28, y - 0.3, y + 0.3), onRoof(x) - 0.6, ([q]) => onRoof(q) + 0.09, "#4b4f52", "#394046");
  }
  // Roof windows toward the garden and the water
  for (const y of [12.1, 5, -3.1, -10.9]) { const f = wall([-24.1, y + 0.45], [-24.1, y - 0.45]), z = EAVES + 1.4 * SLOPE; add([f.at(0, 0), f.at(0.9, 0), f.at(0.9, -1.2), f.at(0, -1.2)], z - 0.2, z + 1.15, "#667a74", { roof: "gable", rise: 0.35, roofColor: "#77938a" }); f.box(0.14, 0.76, z + 0.12, z + 0.72, 0.04, PANE, { windows: "glass" }); }
  for (const x of [-20.2, -13.9]) { const f = wall([x - 0.45, -16.9], [x + 0.45, -16.9]), z = EAVES + 1.2 * SLOPE; add([f.at(0, 0), f.at(0.9, 0), f.at(0.9, -1.2), f.at(0, -1.2)], z - 0.2, z + 1.15, "#667a74", { roof: "gable", rise: 0.35, roofColor: "#77938a" }); f.box(0.14, 0.76, z + 0.12, z + 0.72, 0.04, PANE, { windows: "glass" }); }

  // The other sides of the main house
  {
    const s = wall([X0, Y0], [X1, Y0]); trim(s, EAVES, 0.4);
    window(s, 3.5, ...HIGH, 1.42, 0); window(s, 8, ...HIGH, 1.42, 0); window(s, 3.5, ...LOW, 1.42, 0);
    // The bay over the water, with a balcony on it
    const u = 11.9, D = 0.95;
    f0(s, u, D);
    window(s, u + 0.4, 6.75, 9.9, 1.25, "bare"); for (const k of [2, 7.6, 10.4, 13.2]) { s.box(k - 0.5, k + 0.5, 0.5, 1.6, 0.04, STONE); s.box(k - 0.35, k + 0.35, 0.65, 1.45, 0.07, PANE, { windows: "glass" }); }
    add(ring(...s.at(s.long - 0.15, 0.2), 0.07, 6), 0, EAVES, "#4d4a46");
    const n = wall([X1, Y1], [X0, Y1]); trim(n, EAVES, 0.4); rows(n, [2.2, 6, 10, 13.9], "h1 l2 ");
    const w = wall([X0, Y1], [X0, Y0]); trim(w, EAVES, 0.4); rows(w, [2.4, 6.3, 10.2, 14.1, 21.9, 25.8, 29.6, 33.2], "h2 h3 h4 l3 l4 "); window(w, 18, ...HIGH, 1.42, 1);
    w.box(17, 19, 2.4, 5.75, 0.1, STONE); panes(w, 18, 2.45, 5.5, 1.5, 0.08, 4);
  }
  function f0(s, u, D) {
    s.box(u - 1.5, u + 1.5, 2.3, 6.25, D, "#ddd3bd", { back: 0 }); s.box(u - 1.6, u + 1.6, 6.2, 6.45, D + 0.12, STONE, { back: 0 }); s.box(u - 1.55, u + 1.55, 2.2, 2.4, D + 0.06, STONE, { back: 0 });
    for (const k of [-1, 0, 1]) { s.box(u + k * 1.1 - 0.17, u + k * 1.1 + 0.17, 1.75, 2.22, 0.75, STONE, { back: 0 }); s.box(u + k * 1.1 - 0.17, u + k * 1.1 + 0.17, 1.35, 1.8, 0.4, STONE, { back: 0 }); }
    for (const k of [-0.93, 0, 0.93]) for (const [a, c] of [[2.75, 4.5], [4.7, 5.95]]) { s.box(u + k - 0.36, u + k + 0.36, a, c, D + 0.03, SASH); s.box(u + k - 0.28, u + k + 0.28, a + 0.08, c - 0.08, D + 0.05, PANE, { windows: "glass" }); }
    for (const q of [wall(s.at(u - 1.5, 0), s.at(u - 1.5, D)), wall(s.at(u + 1.5, D), s.at(u + 1.5, 0))]) for (const [a, c] of [[2.75, 4.5], [4.7, 5.95]]) { q.box(0.22, 0.75, a, c, 0.03, SASH); q.box(0.3, 0.67, a + 0.08, c - 0.08, 0.05, PANE, { windows: "glass" }); }
    s.box(u - 1.5, u + 1.5, 7.35, 7.4, D, IRON, { back: D - 0.05 }); for (const k of [-1.48, 1.48]) s.box(u + k - 0.02, u + k + 0.02, 7.35, 7.4, D, IRON, { back: 0 });
    for (let i = 0; i <= 8; i++) s.box(u - 1.48 + i * 0.37 - 0.02, u - 1.48 + i * 0.37 + 0.02, 6.45, 7.38, D, IRON, { back: D - 0.05 });
  }

  // South wing, with a square corner tower
  {
    const [x0, x1, y0, y1] = [-9.2, 15.4, -18.1, -11];
    block(x0, x1, y0, y1, 0, EAVES - 0.02, PLASTER);
    add(rect(-15.5, x1 + 0.45, y0 - 0.45, y1 + 0.45), EAVES, 15.35, TILE, { roof: "pointed", rise: 4.05, roofColor: TILE }); block(-11.2, 11.9, -14.68, -14.42, 15.25, 15.4, RIDGE);
    const s = wall([-8.9, y0], [x1, y0]), n = wall([x1, y1], [-8.4, y1]), e = wall([x1, y0], [x1, y1]);
    trim(s, EAVES, 0.4); trim(n, EAVES, 0.12); trim(e, EAVES, 0.4);
    rows(s, [1.85, 4.3, 8.45, 13.5, 17.9], "l0 l1 "); for (const [a, c] of [HIGH, LOW]) window(s, 20.2, a, c, 0.7, "bare");
    rows(n, [4.6, 9.05, 13.45, 17.9, 22.4], "h2 h3 h4 ", 1.3); for (const u of [6.8, 11.3, 15.7]) { n.box(u - 0.55, u + 0.55, 0.12, 1.4, 0.04, STONE); panes(n, u, 0.28, 1.2, 0.8, 0, 2); }
    add(ring(...n.at(n.long - 0.3, 0.2), 0.07, 6), 0, EAVES, "#4d4a46");
    block(5.7, 6.6, -14.95, -14.05, 14.6, 16.5, "#e6dcc4", { roofColor: "#4a4744" }); block(5.62, 6.68, -15.03, -13.97, 16.25, 16.4, STONE);
    corner(14.87, -16.45, 3.05, 2.95, EAVES + 0.45, 16.9, true);
    // A small terrace over the water
    block(-8.7, -3.8, -20.6, y0, 2.1, 2.4, GRAY); for (const x of [-8.4, -4.1]) block(x - 0.2, x + 0.2, -20.5, -20.1, 0, 2.1, GRAY);
    for (const f of [wall([-8.7, -20.6], [-3.8, -20.6]), wall([-3.8, -20.6], [-3.8, y0]), wall([-8.7, y0], [-8.7, -20.6])]) { f.box(0, f.long, 3.3, 3.35, 0, IRON, { back: -0.05 }); for (let u = 0.05; u < f.long; u += 0.35) f.box(u - 0.02, u + 0.02, 2.4, 3.32, 0, IRON, { back: -0.05 }); }
  }
  /** One of the two square corner towers, which stand at a slight angle to the wings. */
  function corner(x, y, w, d, eaves, top, high) {
    const a = 5.65 * (PI / 180), t = ([p, q]) => [x + p * cos(a) - q * sin(a), y + p * sin(a) + q * cos(a)], q = (k) => [[-w - k, -d - k], [w + k, -d - k], [w + k, d + k], [-w - k, d + k]].map(t), c = q(0);
    add(c, 0, eaves - 0.02, PLASTER); add(q(0.4), eaves, top, TILE, { roof: "pointed", rise: top - eaves, roofColor: TILE }); vane(x, y, top);
    [0, 1, 2, 3].forEach((i) => {
      const f = wall(c[i], c[(i + 1) % 4]), m = f.long / 2;
      f.box(-0.05, f.long + 0.05, 0, 0.4, 0.07, GRAY); f.box(-0.25, f.long + 0.25, eaves - 0.28, eaves - 0.02, 0.24, BOARD); f.box(-0.4, f.long + 0.4, eaves - 0.08, eaves + 0.04, 0.46, "#56514b", { back: 0.34 });
      if (high) { if (i === 3) return; if (i !== 2) { window(f, m, 8.2, 10.8, 1.5, 0); window(f, m, 3.1, 6.1, 1.5, 0); f.box(m + 0.5, m + 1.3, 0.75, 1.75, 0.04, STONE); panes(f, m + 0.9, 0.9, 1.6, 0.5, 0, 2); } }
      else if (i < 3) { window(f, m, 4.9, 6.5, 1.15, i === 1); if (i) panes(f, m, 1.6, 3.2, 1, 0, 3); }
    });
    if (high) { const [p, r] = t([w - 0.55, -d + 0.55]); block(p - 0.32, p + 0.32, r - 0.32, r + 0.32, eaves, eaves + 2.7, "#e6dcc4", { roofColor: "#4a4744" }); }
  }

  // North wing, lower, with the chapel window
  {
    const [x0, x1, y0, y1] = [-9.2, 13.5, 10, 17.5], eaves = 6.15, top = 10.35;
    block(x0, x1, y0, y1, 0, eaves + 0.1, PLASTER);
    add(rect(-12, x1 + 0.12, y0 - 0.45, y1 + 0.45), eaves, top, PLASTER, { roof: "gable", rise: top - eaves, roofColor: TILE }); block(-10.5, x1 + 0.12, 13.62, 13.88, top - 0.1, top + 0.05, RIDGE);
    const s = wall([-8.9, y0], [x1, y0]), n = wall([x1, y1], [-8.9, y1]), e = wall([x1 + 0.12, y0 - 0.45], [x1 + 0.12, y1 + 0.45]);
    trim(s, eaves, 0.12); trim(n, eaves, 0.4); for (const k of [-1, 1]) e.bar(4.2 + k * 4.25, eaves - 0.08, 4.2, top - 0.02, 0.13, 0.07, BOARD, { step: 0.25 });
    for (const [w, z0, z1, d, color] of [[1.6, 1.1, 4.95, 0.04, STONE], [1.2, 1.3, 4.7, 0.07, "#39424b"]]) s.arch(7.6, w, z0, 3.5, z1, d, color, { n: 6 });
    for (const u of [7.3, 7.6, 7.9]) s.box(u - 0.03, u + 0.03, 1.3, 4.1, 0.09, STONE); for (const z of [2.2, 3.1]) s.box(7.0, 8.2, z, z + 0.05, 0.09, STONE);
    s.box(1.05, 2.45, 0.5, 5.1, 0.04, STONE); s.box(1.22, 2.28, 0.6, 2.4, 0.09, SHUTTER); panes(s, 1.75, 2.6, 4.95, 1.06, 0, 4);
    for (const u of [13.5, 16.3, 18.9]) window(s, u, 4.05, 5.35, 1.1, 0);
    for (const [u, w] of [[13.7, 1], [16.2, 1], [18.5, 1.5]]) { s.box(u - w / 2 - 0.22, u + w / 2 + 0.22, 0, 2.75, 0.05, STONE); s.box(u - w / 2, u + w / 2, 0.1, 2.5, 0.08, SHUTTER); s.box(u - w / 2 + 0.12, u + w / 2 - 0.12, 1.25, 2.38, 0.1, PANE, { windows: "glass" }); s.box(u - 0.03, u + 0.03, 1.25, 2.38, 0.11, SASH); }
    // Lanterns on the wall, and clipped balls in pots
    for (const u of [6.6, 17.35]) { s.box(u - 0.03, u + 0.03, 2.85, 2.91, 0.75, IRON); const [x, y] = s.at(u, 0.7); lantern(x, y, 2.9, 0.75); }
    for (const [u, d, k] of [[4.2, 1.2, 0.45], [5.6, 1.7, 0.6], [8.9, 1.6, 0.5], [10.6, 1.4, 0.55], [12.1, 1.6, 0.42]]) { const [x, y] = s.at(u, d); add(ring(x, y, k * 0.6), 0, 0.4, "#b0674e"); add(ring(x, y, k), 0.36, 0.4 + k * 1.7, "#43593a", { roof: "dome", rise: k * 1.1 }); }
    rows2(n, [2.4 + 4.4, 10.2, 13.7, 17.2, 20.7]);
    corner(12.03, 16.89, 2.95, 2.85, 8.15, 12.3, false);
  }
  function rows2(f, us) { for (const u of us) { window(f, u, 4.05, 5.3, 1.05, 0); window(f, u, 1.3, 2.9, 1.05, 0); } }

  // Wall and gate between the wings, and the brick sides of the bridge
  {
    const f = wall([14, -10.6], [14, 9.6]), at = (y) => y + 10.6;
    for (const [a, c] of [[0, at(-2.85)], [at(1.45), f.long]]) { f.box(a, c, 0, 1.05, 0.2, BRICK, { back: -0.2 }); f.box(a, c, 1.05, 1.2, 0.27, GRAY, { back: -0.27 }); }
    for (const y of [-2.6, 1.2]) { const u = at(y); for (let i = 0; i < 4; i++) f.box(u - 0.46 + (i % 2) * 0.015, u + 0.46 - (i % 2) * 0.015, i * 0.48, i * 0.48 + 0.48, 0.46 - (i % 2) * 0.015, i % 2 ? "#8f8778" : "#9c9382", { back: -0.46 }); f.box(u - 0.5, u + 0.5, 0, 0.35, 0.5, GRAY, { back: -0.5 }); f.box(u - 0.56, u + 0.56, 1.9, 2.05, 0.56, GRAY, { back: -0.56 }); f.box(u - 0.5, u + 0.5, 2.03, 2.3, 0.5, "#7f786a", { back: -0.5, roof: "pointed", rise: 0.27 }); urn(14, y, 2.2); }
    // Boxes with red flowers on the wall
    for (const y of [-6.4, -5.1, -3.9, 3, 4.25, 5.8, 7.05, 8.35]) { const u = at(y); f.box(u - 0.42, u + 0.42, 1.2, 1.38, 0.13, "#9a5a42", { back: -0.13 }); f.box(u - 0.44, u + 0.44, 1.36, 1.5, 0.17, "#4d6a3b", { back: -0.17 }); f.box(u - 0.38, u + 0.38, 1.48, 1.62, 0.13, "#c8362f", { back: -0.13 }); }
    for (let y = -2.1; y <= 0.72; y += 0.235) f.box(at(y) - 0.018, at(y) + 0.018, 0.1, 1.75 + 0.25 * sin(((y + 2.18) / 2.96) * PI), 0.025, IRON, { back: -0.025 });
    for (const z of [0.22, 0.75, 1.65]) f.box(at(-2.18), at(0.78), z, z + 0.05, 0.03, IRON, { back: -0.03 }); f.box(at(-2.18), at(0.78), 0.1, 0.7, 0.012, "#2e3336", { back: -0.012 });
    for (const [a, c] of [[[14.4, -3.0], [24.2, -4.4]], [[24.2, 2.6], [14.4, 1.6]]]) { const g = wall(a, c), left = a[0] < c[0]; g.box(0, g.long, 0, 0.95, 0.22, BRICK, { back: -0.22 }); g.box(0, g.long, 0.95, 1.1, 0.29, GRAY, { back: -0.29 }); for (let u = 0.7; u < g.long; u += 1.4) g.box(u - 0.16, u + 0.16, 0, 0.95, 0.3, BRICK, { back: -0.3 }); lantern(...(left ? c : a), 1.1); }
  }
  // Terrace and bridge toward the garden
  {
    block(-29.7, X0, -6.8, 6.55, 0, 2.3, GRAY);
    for (const [x0, x1, y0, y1] of [[-29.7, -29.3, -6.8, -1.7], [-29.7, -29.3, 1.5, 6.55], [-29.7, X0, -6.8, -6.4], [-29.7, X0, 6.15, 6.55]]) { block(x0, x1, y0, y1, 2.3, 3.15, BRICK); block(x0 - 0.06, x1 + 0.06, y0 - 0.06, y1 + 0.06, 3.13, 3.27, STONE); }
    plane(rect(-38, -29.7, -1.6, 1.4), 0.05, ([x]) => 2.3 + (x + 29.7) * 0.2, GRAY, "#8d8478");
    for (const y of [-1.75, 1.55]) { plane(rect(-38, -29.7, y - 0.2, y + 0.2), 0.02, ([x]) => 3.1 + (x + 29.7) * 0.2, BRICK, STONE); }
  }
  // The western half of the outer gate, on the way in from the south
  gate(b, ([e, n]) => spot(e, n), -1);
  function spot(e, n) { const a = -4.45 * (PI / 180); return [e * cos(a) + n * sin(a), -e * sin(a) + n * cos(a)]; }

  return {
    id: "w38000528", name: "Haus Vornholz",
    shapeSources: [commons("Haus Vornholz vom Innenhof.jpg"), commons("Haus Vornholz Portal.jpg"), commons("Ostenfelde - Schloss Vornholz - 1.jpg"), commons("Ostenfelde - Schloss Vornholz - 3.jpg"), commons("Ostenfelde - Schloss Vornholz - Portal.jpg"), commons("Ostenfelde - Schloss Vornholz - Tor.jpg"), commons("Schloss Vornholz - panoramio.jpg"), "https://www.openstreetmap.org/way/38000528", MODEL],
    notes: "No published height was found, so none is given as a fact. Heights count from the courtyard. The roofs, chimneys and roof windows are measured in the state's 0.5 m surface model and photo from the air (Geobasis NRW). The courtyard, the portal, the south side and the gate follow the photos. The sides toward the garden and the north can't be seen in them, so their windows are estimated.",
    sections: b.out,
  };
}

/** The outer gate south of the farm building. Each half belongs to the building it is closer to, because a shape may reach only 15 m past its walls. */
function gate(b, spot, side) {
  const { add, ring, wall } = b, { urn } = parts(b), M = [30.2, -23.2], a = (k) => spot([M[0] + k, M[1] + k * 0.02]);
  const f = side < 0 ? wall(a(-5.6), a(0)) : wall(a(0), a(5.6)), at = (k) => (side < 0 ? 5.6 - k : k), box = (k0, k1, ...rest) => f.box(min(at(k0), at(k1)), max(at(k0), at(k1)), ...rest), c = f.at(at(3.35), 0);
  for (let i = 0; i < 9; i++) box(2.87, 3.83, 0.1 + i * 0.36, 0.44 + i * 0.36, 0.48, i % 3 === 1 ? "#ad8a55" : OCHRE, { back: -0.48 });
  box(2.8, 3.9, 0, 0.3, 0.55, GRAY, { back: -0.55 }); box(2.9, 3.8, 0.1, 3.3, 0.45, "#8f764c", { back: -0.45 }); box(2.78, 3.92, 3.3, 3.42, 0.57, "#8d7b5a", { back: -0.57 }); box(2.65, 4.05, 3.42, 3.62, 0.7, "#6d6454", { back: -0.7 }); urn(c[0], c[1], 3.62);
  box(3.83, 5.55, 0, 3.05, 0.22, BRICK, { back: -0.22 }); box(3.83, 5.6, 3.05, 3.15, 0.27, "#7b6f60", { back: -0.27 });
  // One leaf of the iron gate, higher toward the pillar
  box(0.03, 2.8, 0.1, 1.15, 0.03, "#30353a", { back: -0.03 });
  for (let k = 0.05; k < 2.8; k += 0.25) { const z = 2.25 + 0.42 * (k / 2.8) ** 2; box(k - 0.02, k + 0.02, 1.1, z, 0.025, IRON, { back: -0.025 }); const [x, y] = f.at(at(k), 0); add(ring(x, y, 0.09, 4), z, z + 0.2, IRON, { roof: "pointed", rise: 0.18 }); }
  for (const z of [1.13, 1.75, 2.15]) box(0.03, 2.8, z, z + 0.05, 0.035, IRON, { back: -0.035 }); box(0, 0.09, 0.08, 2.35, 0.05, IRON, { back: -0.05 });
  f.hoop(at(1.45), 0.64, 0.36, 0.05, 0.05, "#4a5056", 10); box(1.3, 1.6, 0.48, 0.82, 0.045, "#4a5056");
}

/** The long white farm building at the entrance: a tall hall behind a gable, a lower middle part, a wing toward the yard and a corner tower. */
function farm() {
  // x runs from the gable along the water, y toward the yard.
  const b = building(437071.04, 5746797.04, 22.7), { block, plane, add, wall } = b, { panes, hourglass, vane } = parts(b);
  const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], roof = (x0, x1, y0, y1, eaves, top, side = TILE) => add(rect(x0, x1, y0, y1), eaves, top, side, { roof: "gable", rise: top - eaves, roofColor: TILE });
  const small = (f, u, z0, z1, w) => { f.box(u - w / 2 - 0.1, u + w / 2 + 0.1, z0 - 0.12, z1 + 0.08, 0.04, "#d8d3c8"); panes(f, u, z0, z1, w); };

  // Hall. Its roof gets flatter toward the eaves.
  const X0 = 0.4, X1 = 34;
  block(X0, X1, -0.2, 13.45, 0, 4.6, WHITE);
  roof(X0 + 0.3, X1 + 0.25, -0.65, 14.45, 4.35, 11.6); roof(X0 + 0.3, X1 + 0.25, 1.6, 12.2, 6.43, 13.3); block(X0 + 0.8, X1 + 0.25, 6.77, 7.03, 13.2, 13.36, RIDGE);
  {
    // The gable, with stepped shoulders, a chimney and painted shutters
    const g = wall([X0, 13.8], [X0, -0.4]), L = g.long, mid = 6.9;
    g.box(0.2, L - 0.2, 0, 5, 0.02, WHITE, { back: -0.42 }); for (const [a, c] of [[0, 1.45], [L - 1.45, L]]) { g.box(a, c, 4.75, 6.2, 0.02, WHITE, { back: -0.42 }); g.box(a - 0.05, c + 0.05, 6.18, 6.3, 0.07, "#6d6a65", { back: -0.47 }); g.box(a - 0.05, c + 0.05, 4.68, 4.82, 0.07, "#c9c4b8", { back: -0.47 }); }
    g.lean(1.3, mid, 4.9, 6.2, 13.72, 0.02, WHITE, { back: -0.42 }); g.lean(mid, L - 1.3, 4.9, 13.72, 6.2, 0.02, WHITE, { back: -0.42 });
    for (const [a, c, zl, zr] of [[1.25, mid, 6.2, 13.78], [mid, L - 1.25, 13.78, 6.2]]) { g.lean(a, c, 5, zl + 0.08, zr + 0.08, -0.02, "#6d6a65", { back: -0.38 }); }
    g.box(mid - 0.75, mid + 0.75, 12.2, 15.2, 0.03, WHITE, { back: -1 }); g.box(mid - 0.82, mid + 0.82, 15.05, 15.22, 0.1, "#cfcabf", { back: -1.07 }); g.box(mid - 0.45, mid + 0.45, 15.15, 15.28, -0.3, "#3b3936", { back: -0.7 });
    g.box(2.1, L - 1.9, 6.75, 6.84, 0.1, "#a7a196"); const at = (y) => 13.8 - y;
    hourglass(g, at(9.2), 8.9, 9.7, 0.6, 0.03); hourglass(g, at(5.9), 8.9, 9.75, 0.6, 0.03); hourglass(g, at(10.3), 5.5, 6.4, 0.95, 0.03); hourglass(g, at(5.3), 5.5, 6.4, 0.95, 0.03);
    // A shell niche with two small windows beside it
    g.arch(at(8.2), 2.1, 0.3, 1.75, 2.8, 0.09, "#e4dfd3", { n: 8 }); g.arch(at(8.2), 1.55, 0.3, 1.75, 2.5, 0.11, "#c3bcae", { n: 8 }); g.arch(at(8.2), 1.15, 0.5, 1.65, 2.2, 0.125, "#a9a294", { n: 6 }); add(b.ring(...g.at(at(8.2), 0.05), 0.42), 0.3, 0.6, "#b9b1a1"); add(b.ring(...g.at(at(8.2), 0.05), 0.2), 0.6, 1.1, "#b9b1a1", { roof: "dome", rise: 0.3 });
    for (const y of [10.4, 5.5]) { g.box(at(y) - 0.52, at(y) + 0.52, 0.5, 1.7, 0.05, "#cfc8ba"); g.box(at(y) - 0.4, at(y) + 0.4, 0.6, 1.6, 0.07, "#f1ede6"); for (let i = 0; i < 3; i++) g.bar(at(y) - 0.38, 0.62 + i * 0.32, at(y) + 0.38, 0.9 + i * 0.32, 0.12, 0.09, RED, { step: 0.13 }); }
    // The wall along the water, with a hedge behind it
    const w = wall([-8.8, 0.45], [X0, -0.3]); w.box(0, w.long, 0, 0.95, 0.2, "#8d8478", { back: -0.2 }); w.box(0, w.long, 0.95, 1.08, 0.26, GRAY, { back: -0.26 }); w.box(0.3, w.long - 0.3, 0, 1.55, -0.45, "#4b6638", { back: -1.35 });
  }
  // The side to the water
  {
    const f = wall([0, -0.2], [74, -0.2]); f.box(X0, 68.6, 0, 0.8, 0.07, "#8f8a80"); f.box(X0 + 0.2, 34, 4.2, 4.33, 0.36, BOARD); f.box(34.2, 68, 5.1, 5.23, 0.36, BOARD);
    f.box(1.35, 2.95, 0.2, 3.1, 0.05, "#cfc8ba"); f.box(1.5, 2.8, 0.25, 2.95, 0.07, SASH); f.box(1.58, 2.72, 0.32, 1.05, 0.09, "#8e979a"); for (const u of [1.84, 2.46]) for (let i = 0; i < 4; i++) f.box(u - 0.24, u + 0.24, 1.15 + i * 0.43, 1.53 + i * 0.43, 0.09, PANE, { windows: "glass" });
    f.box(3.42, 4.58, 1.0, 3.8, 0.05, "#d8d3c8"); panes(f, 4, 1.15, 2.85, 0.8, 0, 4); panes(f, 4, 2.95, 3.65, 0.8, 0, 2);
    // The roof reaches out over the water on two struts
    const [a, c] = [5, 9.6], top = (y) => 4.37 + (y + 0.62) * 1.05; plane(rect(a, c, -2.75, -0.62), null, ([, y]) => top(y), BOARD, TILE);
    for (const u of [a + 0.06, c - 0.06]) { for (let i = 0; i < 6; i++) { const y1 = -0.2 - i * 0.4; block(u - 0.05, u + 0.05, y1 - 0.4, y1, 2.0, max(2.05, top(y1 - 0.4) - 0.14), BOARD); } for (let i = 0; i < 6; i++) block(u - 0.09, u + 0.09, -0.2 - (i + 1) * 0.4, -0.2 - i * 0.4, 0.45 + i * 0.27, 0.8 + i * 0.27, BOARD); }
    for (let i = 0; i < 10; i++) small(f, 10.6 + i * 2.21, 2.85, 4.0, 0.72);
    for (let i = 0; i < 10; i++) small(f, 36.3 + i * 3.1, 3.7, 4.85, 0.72);
    for (const u of [11.7, 22.75, 33.6, 44.05, 56.45]) f.box(u - 0.05, u + 0.05, 0.2, 4.4, 0.12, "#77736c");
  }
  // Middle part
  block(X1 - 0.3, 62, -0.2, 9.1, 0, 5.3, WHITE); roof(X1 - 0.5, 67.1, -0.65, 9.55, 5.23, 11.4); block(X1, 66.8, 4.32, 4.58, 11.3, 11.46, RIDGE);
  // Wing toward the yard, whose north gable is cut back at the top
  block(61.2, 71.65, -0.2, 19.45, 0, 5.2, WHITE);
  {
    const [m, h, y0, y1, z0, top] = [66.8, 5.65, -0.65, 19.9, 5.0, 11.15], k = (top - z0) / h, cut = 7.4, q = (top - cut) / k, y = 16.7;
    add(rect(m - h, m + h, y0, y1), z0, top, TILE, { roof: "pointed", rise: top - z0, roofColor: TILE }); roof(m - h, m + h, 5.1, y + 0.02, z0, top); block(m - 0.13, m + 0.13, 5, y, top - 0.1, top + 0.06, RIDGE);
    plane([[m - h, y], [m, y], [m - q, y1], [m - h, y1]], z0, ([x]) => top - (m - x) * k, TILE, TILE); plane([[m, y], [m + h, y], [m + h, y1], [m + q, y1]], z0, ([x]) => top - (x - m) * k, TILE, TILE); plane([[m, y], [m + q, y1], [m - q, y1]], z0, ([, t]) => cut + ((y1 - t) / (y1 - y)) * (top - cut), TILE, TILE);
    const n = wall([71.65, 19.45], [61.2, 19.45]), g = 71.65 - m; n.lean(0, g - q, 4.9, 5, cut - 0.05, 0.02, WHITE, { back: -0.3 }); n.box(g - q, g + q, 4.9, cut + 0.3, 0.02, WHITE, { back: -0.3 }); n.lean(g + q, n.long, 4.9, cut - 0.05, 5, 0.02, WHITE, { back: -0.3 });
    for (const [u, z] of [[2.6, 1.2], [5.2, 1.2], [7.8, 1.2], [3.7, 5.2], [6.7, 5.2]]) small(n, u, z, z + 1.2, 0.8);
    const w = wall([61.2, 19.45], [61.2, 9.1]); for (const u of [1.8, 4.6, 8.6]) small(w, u, 2.6, 3.9, 0.9); w.box(5.9, 7.5, 0, 2.7, 0.05, "#d8d3c8"); w.box(6.05, 7.35, 0, 2.55, 0.08, SHUTTER);
    const e = wall([71.65, 3.7], [71.65, 19.45]); for (let i = 0; i < 5; i++) small(e, 1.9 + i * 3, 2.6, 3.9, 0.9);
    for (const [f, d] of [[w, 0.36], [e, 0.36]]) f.box(0, f.long, 4.75, 4.98, d, BOARD);
  }
  // Corner tower
  {
    const [x, y, h] = [71.1, 0.95, 2.6]; block(x - h, x + h, y - h, y + h, 0, 6.35, WHITE); add(rect(x - 3.05, x + 3.05, y - 3.05, y + 3.05), 6.25, 12.5, TILE, { roof: "pointed", rise: 6.25, roofColor: TILE }); vane(x, y, 12.5);
    for (const f of [wall([x - h, y - h], [x + h, y - h]), wall([x + h, y - h], [x + h, y + h])]) { f.box(0, f.long, 0, 0.8, 0.07, "#8f8a80"); f.box(0, f.long, 6.02, 6.24, 0.36, BOARD); small(f, h, 3.9, 5.2, 0.9); small(f, h, 1.3, 2.8, 0.9); }
  }
  // The side to the yard. No photo shows it, so it stays simple.
  {
    const n = wall([X1, 13.45], [X0, 13.45]), m = wall([61.2, 9.1], [X1, 9.1]);
    n.box(0, n.long, 4.1, 4.32, 0.5, BOARD); m.box(0, m.long, 4.95, 5.2, 0.36, BOARD);
    for (const [f, u] of [[n, 9], [n, 24], [m, 8], [m, 20]]) { f.box(u - 1.75, u + 1.75, 0, 3.35, 0.05, "#d8d3c8"); f.box(u - 1.55, u + 1.55, 0, 3.15, 0.08, SHUTTER); f.box(u - 0.03, u + 0.03, 0, 3.15, 0.1, "#1d2a2f"); }
    for (const [f, us, z] of [[n, [2.5, 5.5, 13, 16.5, 20, 28, 31], 2.4], [m, [3, 13, 16, 24.5], 2.9]]) for (const u of us) small(f, u, z, z + 1.2, 0.85);
  }
  // The eastern half of the outer gate
  gate(b, ([e, n]) => { const t = 22.7 * (PI / 180), [x, y] = [e - 41.4, n + 14.8]; return [x * cos(t) + y * sin(t), -x * sin(t) + y * cos(t)]; }, 1);

  return {
    id: "w159109237", name: "Haus Vornholz, Wirtschaftsgebäude",
    shapeSources: [commons("Ostenfelde - Schloss Vornholz - Wirtschaftsgebäude.jpg"), commons("Ostenfelde - Schloss Vornholz - Tor.jpg"), "https://www.openstreetmap.org/way/159109237", MODEL],
    notes: "No published height was found, so none is given as a fact. The roofs are measured in the state's 0.5 m surface model (Geobasis NRW). The gable, the long side to the water and the gate follow the photos. The side to the yard, the wing and the walls of the corner tower can't be seen in them, so their doors and windows are estimated.",
    sections: b.out,
  };
}

/** The low range on the north side of the yard, in two parts, with a square tower at its far corner. */
function range() {
  // x runs away from the castle, y to the water in the north.
  const b = building(437057.58, 5746841.03, 14.75), { block, plane, add, wall } = b, { panes, vane, lantern } = parts(b);
  const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], small = (f, u, z0, z1, w, rows = 3) => { f.box(u - w / 2 - 0.12, u + w / 2 + 0.12, z0 - 0.14, z1 + 0.1, 0.04, "#d8d3c8"); panes(f, u, z0, z1, w, 0, rows); };
  /** A long roof whose ends slope too, as far as `left` and `right` say. */
  const hipped = (x0, x1, y0, y1, eaves, top, left, right) => {
    const m = (y0 + y1) / 2, k = (top - eaves) / (m - y0), [a, c] = [x0 + left, x1 - right];
    add(rect(a, c, y0, y1), eaves, top, WHITE, { roof: "gable", rise: top - eaves, roofColor: TILE }); block(a, c, m - 0.13, m + 0.13, top - 0.1, top + 0.05, RIDGE);
    for (const [e, i, run] of [[x0, a, left], [x1, c, right]]) if (run) {
      const flip = e < i ? (q) => q : (q) => [...q].reverse();
      plane(flip([[e, y0], [i, m], [e, y1]].reverse()), eaves, ([x]) => top - (abs(x - i) * (top - eaves)) / run, TILE, TILE); plane(flip([[e, y0], [i, y0], [i, m]]), eaves, ([, y]) => eaves + (y - y0) * k, TILE, TILE); plane(flip([[i, m], [i, y1], [e, y1]]), eaves, ([, y]) => eaves + (y1 - y) * k, TILE, TILE);
    }
  };
  /** A dormer under the roof's own tiles, laid flatter. */
  const dormer = (x, y, w, z0, z1, k) => { const f = wall([x - w / 2, y], [x + w / 2, y]), run = 1.9; plane(rect(x - w / 2 - 0.12, x + w / 2 + 0.12, y - 0.18, y + run), z0 - 0.4, ([, q]) => z1 + (q - y) * k, "#ddd8cd", TILE); panes(f, w / 2, z0 + 0.1, z1 - 0.18, w - 0.35, 0.2, 2); };

  block(0, 30.5, 0.55, 12.2, 0, 4.5, WHITE); hipped(-0.4, 30.75, 0.1, 12.6, 4.3, 12.1, 3.8, 0);
  block(30.3, 65.9, 2.55, 12.15, 0, 4.9, WHITE); hipped(30.5, 66.3, 2.1, 12.6, 4.7, 11, 0, 6.1);
  dormer(7.2, 0.75, 1.5, 5.2, 6.65, 0.45); dormer(11.3, 0.75, 1.5, 5.2, 6.65, 0.45); dormer(22, 0.75, 1.7, 5.2, 6.65, 0.45); dormer(44.3, 2.75, 1.5, 5.5, 6.95, 0.45); for (const x of [34.7, 38.8, 50.2, 53.7]) dormer(x, 4.4, 0.8, 7.35, 8.05, 0.5);
  block(11, 12.2, 5.85, 6.85, 11, 13.6, "#94765f", { roofColor: "#6d6459" }); block(10.95, 12.25, 5.8, 6.9, 13.75, 13.82, "#4a4f52"); for (const [x, y] of [[11.1, 5.95], [12.1, 6.75]]) block(x - 0.08, x + 0.08, y - 0.08, y + 0.08, 13.55, 13.78, "#4a4f52");
  // The side to the yard
  const f = wall([0, 0.55], [30.5, 0.55]), g = wall([30.5, 2.55], [65.9, 2.55]), w = wall([0, 12.2], [0, 0.55]);
  for (const [q, z] of [[f, 4.08], [g, 4.48]]) { q.box(0, q.long, 0, 0.35, 0.05, "#a39d92"); q.box(0, q.long, z, z + 0.2, 0.4, BOARD); }
  for (const u of [2.4, 5.6, 8.8, 15.2, 18.4, 24.6, 27.8]) small(f, u, 1.35, 3.1, 1.15); for (const u of [12, 21.6]) { f.box(u - 0.75, u + 0.75, 0, 2.75, 0.05, "#d8d3c8"); f.box(u - 0.6, u + 0.6, 0.1, 2.6, 0.08, SHUTTER); f.box(u - 0.42, u + 0.42, 1.6, 2.4, 0.1, PANE, { windows: "glass" }); }
  for (const u of [2.6, 5.8, 16.4, 19.6, 27.6, 31, 33.8]) small(g, u, 1.4, 3, 1.05); for (const u of [10.2, 23.8]) { g.box(u - 1.7, u + 1.7, 0, 3.2, 0.05, "#d8d3c8"); g.box(u - 1.5, u + 1.5, 0, 3, 0.08, SHUTTER); g.box(u - 0.03, u + 0.03, 0, 3, 0.1, "#1d2a2f"); }
  for (const u of [3, 6, 9]) small(w, u, 1.35, 3.1, 1.15); w.box(0, w.long, 4.08, 4.28, 0.4, BOARD);
  const [x, y] = f.at(9.9, 0.75); f.box(9.87, 9.93, 3.3, 3.36, 0.8, IRON); lantern(x, y, 2.3, 0.7);
  // The side to the water
  const n = wall([56, 12.15], [0, 12.2]); n.box(0, n.long, 0, 0.8, 0.07, "#8f8a80"); n.box(0, n.long, 4.1, 4.3, 0.4, BOARD); for (let i = 0; i < 13; i++) small(n, 3 + i * 4.1, 2.2, 3.4, 0.85);
  // Corner tower
  const [cx, cy, h] = [63.2, 10.75, 3.45]; block(cx - h, cx + h, cy - h, cy + h, 0, 6, WHITE); add(rect(cx - 3.85, cx + 3.85, cy - 3.85, cy + 3.85), 5.9, 12.4, TILE, { roof: "pointed", rise: 6.5, roofColor: TILE }); vane(cx, cy, 12.4);
  for (const q of [wall([cx + h, cy - h], [cx + h, cy + h]), wall([cx + h, cy + h], [cx - h, cy + h]), wall([cx - h, cy + h], [cx - h, cy - h])]) { q.box(0, q.long, 5.68, 5.88, 0.36, BOARD); for (const u of [1.9, 5]) { small(q, u, 3.6, 5, 0.95); small(q, u, 1.1, 2.6, 0.95); } }

  return {
    id: "w46677593", name: "Haus Vornholz, Nebengebäude",
    shapeSources: [commons("Ostenfelde - Schloss Vornholz - Wirtschaftsgebäude.jpg"), "https://www.openstreetmap.org/way/46677593", MODEL],
    notes: "No published height was found, so none is given as a fact. The roofs, dormers and the corner tower are measured in the state's 0.5 m surface model and photo from the air (Geobasis NRW). One photo shows a short piece of the side to the yard, with white walls, a dormer and the chimney. The other doors and windows are estimated.",
    sections: b.out,
  };
}

export const vornholz = () => [castle(), farm(), range()].flat();
