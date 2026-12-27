// The city's new kindergarten Die Langstrümpfe beside the tennis courts on Am Stadtgarten, which opened in September 2026, with its garden.
// The outline is read in the state's aerial photo of March 2026 (Geobasis NRW, 10 cm), which shows the finished shell. The windows, the brick, the words on the wall and the round path in the garden follow the draft by tab Architektur in the newspaper, and the slide follows the city's photo of the opening. Both were only looked at.
// OpenStreetMap doesn't have the house yet, so it is a model without a building. Once it has, give the model its id.
// Run with: node site/scripts/art/oelde-kita-langstruempfe.mjs, again after the ground or the trees change.
import { site } from "./oelde-schule-kit.mjs";
import { clearTrees, disc, LOOK, putYard, rect, turned } from "./oelde-schulhof-kit.mjs";

/** The south-western corner of the house. x runs along it toward the east, and y toward the street in the north. */
const STRUMPF = site(441275.73, 5741096.84, 19.33, 94.3);
const HOUSE = [[0, 0], [29.7, 0], [29.7, 4.8], [33, 4.8], [33, 19.2], [18.4, 19.2], [18.4, 21.5], [0, 21.5]], TOP = 7.5;
const PLASTER = [4, "#e9e7e0"], BRICK = [2, "#665a53"], COPING = [5, "#d9dad7"], FRAME = [5, "#3c4347"], PANE = [8, "#41505a"], dull = (c) => [4, c];

function house(Y, light) {
  const { m, flat, zero } = Y, H = (z) => z + zero;
  // The walls: brick around the north-eastern part, plaster on the rest, with a raised edge around the roof.
  m.box(PLASTER, HOUSE.map(flat), H(-1.6), H(TOP - 0.45), { top: [4, "#8b9a62"] });
  const face = (a, b) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], at = (u, d) => flat([a[0] + t[0] * u + t[1] * d, a[1] + t[1] * u - t[0] * d]);
    /** A flat box on the wall, from u0 to u1 along it and z0 to z1 above the floor, `d` thick. */
    const box = (look, u0, u1, z0, z1, d, back = 0.1) => m.box(look, [at(u0, d), at(u1, d), at(u1, -back), at(u0, -back)], H(z0), H(z1), { base: true });
    return {
      l, at, box,
      /** A window with `n` panes in a dark frame. */
      win: (u0, u1, z0, z1, n = 1, sill = true) => { box(FRAME, u0, u1, z0, z1, 0.03); const w = (u1 - u0 - 0.07) / n; for (let i = 0; i < n; i++) box(PANE, u0 + 0.07 + i * w, u0 + (i + 1) * w, z0 + 0.07, z1 - 0.07, 0.045); if (sill && !light) box(COPING, u0 - 0.05, u1 + 0.05, z0 - 0.05, z0, 0.1); },
      wall: (look, u0, u1, z0, z1, d = 0.02) => box(look, u0, u1, z0, z1, d),
    };
  };
  const sides = HOUSE.map((p, i) => face(p, HOUSE[(i + 1) % HOUSE.length])), [south, notch, notchSouth, east, north, porch, white, west] = sides;
  for (const f of sides) { f.box(COPING, -0.08, f.l + 0.08, TOP - 0.06, TOP, 0.08, 0.5); f.box(f === east || f === north ? BRICK : PLASTER, 0, f.l, TOP - 0.5, TOP - 0.06, 0.02, 0.42); }
  for (const f of [east, north]) f.wall(BRICK, 0, f.l, -1.6, TOP - 0.45);
  // The front: two narrow windows, a wide one and a small one over the band of glass on the ground, then the glazed way in and the white part with its tall window.
  north.win(1.3, 3, 5, 5.7); north.win(4.1, 5.7, 5, 5.7); north.win(7.4, 10.9, 4.1, 6.2, 3); north.win(12, 13.3, 4.2, 6.1); north.win(7.4, 10.9, 0.15, 2.7, 3, false); north.win(12, 13.3, -0.34, 2.6, 1, false);
  porch.win(0.1, porch.l - 0.15, -0.42, 2.7, 2, false); porch.win(0.1, porch.l - 0.15, 3.9, 6.3, 2); m.box(COPING, [[18.4, 19.2], [20.6, 19.2], [20.6, 21.5], [18.4, 21.5]].map(flat), H(2.85), H(3.02), { base: true });
  white.win(0.8, 2.9, 4.2, 6.2, 2); white.win(3.8, 5.9, 4.2, 6.2, 2); white.win(7.1, 8.4, 0.3, 6.2); white.win(12.3, 14.5, 4.2, 6.2, 2); white.win(15.1, 17.2, 4.2, 6.2, 2); white.win(4.8, 6.6, 1, 2.6, 2); white.win(13.1, 14.8, 1.6, 2.6); white.win(15.7, 17.2, 1.6, 2.6);
  // The sides that no picture shows are estimates: wide windows and doors toward the garden, and an outer staircase in the west.
  for (const [a, b, n] of [[1.4, 6.4, 4], [8, 13, 4], [15.4, 20.4, 4], [22.6, 27.6, 4]]) { south.win(a, b, 1.15, 3.05, n, false); south.win(a, b, 4.1, 6.2, n); }
  for (const [a, b] of [[2, 4.6], [7, 9.6], [11, 13.2]]) { east.win(a, b, 1, 2.8, 2); east.win(a, b, 4.1, 6.2, 2); } notchSouth.win(0.8, 2.6, 4.1, 6.2, 2); notch.win(1.4, 3.6, 4.1, 6.2, 2); west.win(3, 5.6, 4.1, 6.2, 2); west.win(9, 11.6, 4.1, 6.2, 2); west.win(3, 5.6, 1, 2.8, 2); west.win(15, 16.1, 3.7, 5.8, 1, false);
  // On the roof: grass between gravel, a lid to climb out of and eight rows of solar panels.
  const up = (p, z) => [...flat(p), H(z)], deck = (look, x0, y0, x1, y1, z) => m.box(look, rect(x0, y0, x1, y1).map(flat), H(z - 0.1), H(z)); m.box([1, "#b5b1a6"], HOUSE.map(([x, y]) => flat([x + (x > 16 ? -0.45 : 0.45), y + (y > 10 ? -0.45 : 0.45)])), H(TOP - 0.5), H(TOP - 0.42));
  for (const r of [[1.2, 1.2, 28.6, 6], [1.2, 6, 31.8, 18], [1.2, 18, 17.2, 20.3]]) deck(LOOK.grass[0] ? [7, "#7f9152"] : LOOK.grass, ...r, TOP - 0.38); deck(COPING, 7.2, 13, 8.8, 14.6, TOP + 0.05);
  for (const y of [16.2, 14, 11.8, 9.6]) for (const x of [23.6, 15.2]) { const long = 7.7, q = [[x, y - 1.6], [x + long, y - 1.6], [x + long, y], [x, y]], low = TOP - 0.3, high = TOP + 0.35; m.quad([8, "#1d2738"], [up(q[0], low), up(q[1], low), up(q[2], high), up(q[3], high)]); m.quad(LOOK.steel, [up(q[0], low - 0.02), up(q[1], low - 0.02), up(q[2], high - 0.02), up(q[3], high - 0.02)], { out: up([x + 3, y - 1], 90) }); if (!light) { for (let i = 0; i <= 7; i++) { const e = x + i * 1.1, w = 0.02; m.quad(LOOK.steel, [up([e - w, y - 1.6], low + 0.012), up([e + w, y - 1.6], low + 0.012), up([e + w, y], high + 0.012), up([e - w, y], high + 0.012)]); } for (const e of [x + 0.4, x + long / 2, x + long - 0.4]) m.bar(LOOK.steel, flat([e, y - 0.06]), flat([e, y - 0.02]), 0.04, H(TOP - 0.4), H(high - 0.04)); } }
  if (light) return;
  { // The name on the brick, between the two floors.
    const a = [...north.at(0.9, 0.05)], b = [...north.at(6.7, 0.05)]; m.board(LOOK.strumpf, a, b, H(3.35), H(4.26));
  }
  for (const u of [0.3, 0.7]) m.bar(LOOK.steel, west.at(12.3 + u, 0.18), west.at(12.34 + u, 0.18), 0.05, H(0.6), H(TOP + 1)); for (let z = 0.8; z < TOP + 0.9; z += 0.3) m.bar(LOOK.steel, west.at(12.6, 0.18), west.at(13.04, 0.18), 0.03, H(z), H(z + 0.03));
}

/** The grounds, in a model of their own: a tap on the house then means the house, and people can walk among these things but not through the walls. */
function garden(Y, light) {
  const { m } = Y;
  // The sail and the shed can be seen from afar.
  Y.sail([[23, -2, 2.6], [27.6, -2, 2.8], [27.6, -6.2, 2.6], [23, -6.2, 2.8]], "#ddd6c4", { sag: 0.2 }); Y.hut(31.6, 2.4, 90, 3, 1.9, { tall: 2, top: 2.25, roof: [1, "#8f928f"], wall: LOOK.wood });
  if (light) return;
  // In front: paving in two tones, hedges, bicycles and the bins behind their wall.
  Y.area(LOOK.setts, [[0, 21.4], [18.4, 21.4], [18.4, 19], [33, 19], [35.4, 19], [35.4, 25.2], [0, 24.4]], 0.03); Y.area(LOOK.pale, rect(17.2, 21.4, 21.4, 25), 0.045); Y.hedge([[1.6, 24.8], [16.4, 25.2]], { wide: 1.2, tall: 0.9 }); Y.hedge([[22.4, 25.4], [26.2, 25.5]], { wide: 1.2, tall: 0.9 }); Y.racks(31.4, 21.6, 0, 5); Y.racks(-1.4, 18.6, 0, 3);
  for (const l of [[[27.2, 23.4], [27.2, 26]], [[30, 23.4], [30, 26]], [[27.2, 23.4], [30, 23.4]]]) Y.row(PLASTER, l, 0.2, 1.4); for (const [i, c] of ["#3a3f42", "#3a3f42", "#2c5f9e"].entries()) Y.box(dull(c), turned(27.9 + i * 0.75, 24.4, 0), [-0.3, -0.4, 0], [0.3, 0.4, 1.1]);
  // The garden: lawn with a round path, sand with the climbing frame and its slide, a terrace, benches and the fence.
  const edge = [[-1.8, 19], [-1.8, -23], [17, -23], [29.4, -14], [34.8, 4], [35, 18.8]]; Y.area(LOOK.grass, [[-1.6, 21], [-1.6, -22.8], [17, -22.8], [29.2, -13.9], [34.6, 4], [34.8, 18.8], [33, 18.8], [33, 4.8], [29.7, 4.8], [29.7, 0], [0, 0], [0, 21]], 0.02);
  Y.area(LOOK.slabs, rect(0.6, -3.4, 29.4, 0), 0.035); const path = (k, n) => disc(0, 0, 1, n).map(([x, y]) => [11.6 + x * (8 + k), -13 + y * (6 + k)]); Y.area([1, "#c9c6bd"], path(0.7, 36), 0.04, { holes: [path(-0.7, 36)] }); Y.area([1, "#c9c6bd"], rect(10.9, -7, 12.5, -3.2), 0.04);
  Y.pit(LOOK.sand, [[6.6, -16.6], [6.2, -12], [8.2, -9.2], [13, -9], [16.4, -11], [16.8, -15], [14.4, -17], [10, -17.4]], { edge: LOOK.timber });
  Y.tower(9.4, -14, 0, { w: 1.5, d: 1.5, floor: 1.5, tall: 3.2, rail: [4, "#2c5442"], solid: false, open: [0, 1] }); Y.slide(10.1, -14, 0, { tall: 1.5, long: 3.2, side: [4, "#2c5442"] }); Y.tower(9.4, -11, 0, { w: 1.3, d: 1.3, floor: 0.9, rail: LOOK.steel, open: [3, 1], ladder: 1 }); Y.planks([9.4, -13.2, 1.5], [9.4, -11.6, 0.9]);
  for (const [x, y, z] of [[10.12, -13.28, 2.5], [10.12, -14.72, 2.5]]) for (const k of [0.25, 0.05]) Y.rod(LOOK.yellow, [[x + 0.06, y, z - k], [x + 0.1, y, z - k]], 0.04, { sides: 6 });
  Y.nets(14.4, -11.8, { r: 1.3, tall: 1.8, inner: false }); Y.hut(17.6, -8.2, -30, 1.8, 1.6, { tall: 1.3, top: 1.9 }); for (const [x, y] of [[4.6, -9], [5.4, -8.2], [6.4, -7.8]]) Y.stump(LOOK.timber, x, y, 0.2, 0.35);
  for (const [x, y, t] of [[4.8, -14.6, 90], [18.4, -13.6, 270], [5.2, -4, 0], [16, -4, 0]]) Y.bench(x, y, t, { legs: [4, "#2c5442"] }); Y.picnic(25.4, -4.1, 0, { long: 1.5 }); Y.fence(edge, { high: 1.4, color: "#3a4644" }); Y.hedge([[-1, -21.8], [16.4, -21.8]], { wide: 1, tall: 1.2 }); Y.hedge([[-1, 1], [-1, 17]], { wide: 0.7, tall: 1.1 });
}

// The laser scan of 2024 saw trees where the house now stands.
clearTrees(STRUMPF, [[-1.5, -1.5], [34.5, -1.5], [34.5, 21], [19.5, 23], [-1.5, 23]], "the kindergarten stands there now");
await putYard("kita-langstruempfe", { site: STRUMPF, spot: [16, 4], name: "Kindertagesstätte Die Langstrümpfe", open: false, draw: house, notes: "OpenStreetMap doesn't have the house yet. Its outline is read in the state's aerial photo of March 2026 (Geobasis NRW), and the height of 7.5 m is estimated from its shadow and its two floors. The front and the roof follow the architects' published draft, so the finished house may differ. The other sides are estimates." });
await putYard("garten-kita-langstruempfe", { site: STRUMPF, spot: [16, -6], name: "Garten der Kita Die Langstrümpfe", draw: garden, notes: "The round path follows the architects' published draft, and the slide a photo of the opening. The paving in front, the fence and the places of the other things in the garden are estimates. The house has a model of its own." });
