// The fences, walls and beds in front of the houses of oelde-polterkuhle.mjs, and the small islands with young trees in the roadway of Otfried-Preußler-Straße.
// Where they stand is read in the state's aerial photo of March 2026 (Geobasis NRW, 10 cm). How they look follows a private recording from the street, which was only looked at. Cars, things that people left outside and lights for Christmas are left out.
// The hedges are in places/de/oelde/extras/hecken-*.json, and the trees, the street lamps and the beacons in polterkuhle-oelde.json there. The islands stand where the trees without a shape of their own do.
// Run with: node site/scripts/art/oelde-polterkuhle-gaerten.mjs, or with sued or nord for one of the two models, again after the ground changes.
import { readFileSync } from "node:fs";
import { toGrid } from "../../../packages/opencities/src/builder/nrw.mjs";
import { garden, SANDSTONE, SLATE } from "./oelde-garten-kit.mjs";
import { PLAN } from "./oelde-polterkuhle-plan.mjs";
import { site } from "./oelde-schule-kit.mjs";
import { LOOK, putYard, rect, turned } from "./oelde-schulhof-kit.mjs";

const EAST = 439880, NORTH = 5741000, STREETS = site(EAST, NORTH, 0, 98);
/** The grid of a house, by its number in oelde-polterkuhle.mjs, as spots on the site. */
const at = (n) => { const [east, north, turn] = PLAN[n]; return turned(east - EAST, north - NORTH, turn); };
/** The trees of the extras, so that nothing around them has to be placed twice. */
const TREES = JSON.parse(readFileSync(new URL("../../../places/de/oelde/extras/polterkuhle-oelde.json", import.meta.url))).trees.map(({ at: [lat, lon], shape }) => { const [e, n] = toGrid([lon, lat]); return { p: [e - EAST, n - NORTH], shape }; });

/** Along Zur Polterkuhle and Beethovenstraße. */
function south(Y, light) {
  const { bed, stack } = garden(Y, light);
  { const q = at(1); bed(q, [[0.2, -0.7], [5, -0.9], [5.4, -3.9], [0.2, -2.9]], 0.7, LOOK.twigs, 8); bed(q, [[5.6, -0.8], [13, -0.8], [13.4, -5.2], [5.6, -4]], 1.1, LOOK.twigs, 16, 2); }
  { // A dry wall between the hedges along the street, tufts on the lawn, and a gray cabinet beside the lamp
    const q = at(2); stack(q, [[-13.7, -1.9], [-10.4, -2.4]], 1.5, SANDSTONE);
    if (!light) { for (const y of [5.4, 10.9]) Y.tuft(q([14.2, y]), 2.3, 1.1); Y.box([LOOK.concrete[0], "#c3c5bb"], turned(...q([15.7, -2.1]), 90), [-0.4, -0.18, -0.1], [0.4, 0.18, 1.15]); }
  }
}

/** Along Astrid-Lindgren-Straße and Otfried-Preußler-Straße. */
function north(Y, light) {
  const { bed, boards, island, stack, stakes } = garden(Y, light);
  { const q = at(4); bed(q, [[4.6, -0.5], [8.4, -0.5], [8.4, -3], [4.6, -3]], 1, LOOK.twigs, 5); bed(q, [[-1.8, -0.4], [2.6, -0.5], [2.6, -1.6], [-1.8, -1.6]], 0.45, LOOK.straw, 6, 2); }
  { // Low shrubs behind a fence of wire, and bushes toward the south
    const q = at(5); if (!light) Y.fence([[-4.2, -2.75], [13.9, -2.75]].map(q), { high: 1.2, color: "#4a4f52" }); bed(q, [[-6.4, -2], [-1.2, -2], [-1.2, 8], [-5.4, 8]], 1.5, LOOK.twigs, 16, 3);
  }
  { const q = at(6); bed(q, [[8.4, -2.6], [13.6, -2.6], [12.8, -0.4], [10.6, -0.4]], 0.6, LOOK.twigs, 6, 4); }
  { // Boards with grasses in front of them behind a low edge of stone
    const q = at(7), WPC = "#a3978a"; boards(q, [[9.5, -9.1], [17.7, -9.1], [17.7, 1.7]], 1.8, WPC); boards(q, [[22.7, -7.5], [24.4, -7.5]], 1.8, WPC); bed(q, [[9.6, -9.4], [17.6, -9.4], [17.6, -10.5], [9.6, -10.5]], 0.95, LOOK.straw, 12, 5);
    if (!light) Y.row(LOOK.gray, [[9.4, -10.7], [21, -10.7]].map(q), 0.12, 0.3);
  }
  { const q = at(8); if (!light) Y.area([LOOK.pale[0], "#d8d0ba"], rect(-14.8, -2.5, -8.4, -0.4).map(q), 0.03); bed(q, [[8.4, -0.5], [10.8, -0.5], [10.8, -2.4], [8.4, -2.4]], 0.7, LOOK.twigs, 4, 8); }
  { const q = at(9); boards(q, [[-10, -0.6], [-1.1, -0.6]], 1.85, "#52585d", { every: 2.2, high: 0.22 }); bed(q, [[-3.8, -1.7], [-0.2, -1], [4.6, -1], [4.6, -3.8], [-3.8, -3.8]], 1.15, LOOK.twigs, 11, 9); bed(q, [[6.8, -1.6], [9.6, -1.6], [9.6, -3.8], [6.8, -3.8]], 0.6, LOOK.straw, 5, 10); }
  { // Boards in two colors, and the low dark edge under the ivy
    const q = at(10); boards(q, [[-8.9, -2.6], [-8.9, 2]], 1.9, ["#c9c8c2", "#e3bd1f", "#e3bd1f", "#c9c8c2"], { every: 1.15, high: 0 }); if (!light) Y.row(SLATE, [[-8.2, -2.45], [6.4, -2.45]].map(q), 0.15, 0.25); bed(q, [[7, -2.7], [14, -2.7], [12.2, -0.6], [7, -0.6]], 0.6, LOOK.twigs, 9, 11);
  }
  { // Beds beside the way to the door, and pale grass on the corner
    const q = at(11); bed(q, [[0.1, -0.5], [7.4, -0.3], [5, -2.8], [0.1, -2.8]], 0.55, LOOK.twigs, 9, 12); bed(q, [[-7.6, -0.5], [-1.9, -0.5], [-1.9, -2.8], [-7.4, -3.4]], 0.5, LOOK.twigs, 8, 13); if (!light) for (const p of [[6.1, 0.6], [6.6, 1.1], [7.1, 1.5]]) Y.tuft(q(p), 1.8, 1.7, { look: LOOK.straw, turn: p[0] * 50 });
  }
  { // A bed beside the driveway, and across it rough stones under a round maple
    const q = at(12); bed(q, [[11.7, -1.6], [12.7, -1.6], [12.7, -6.6], [11.7, -6.6]], 0.6, LOOK.twigs, 5, 14);
    if (!light) for (const [i, [x, y, r]] of [[16.6, -6.2, 0.45], [17, -5.6, 0.35], [17, -7.6, 0.5]].entries()) Y.boulder([LOOK.pale[0], "#c9b48c"], ...q([x, y]), r, 0.5, i);
  }
  { // Across the street: cages full of slate between pieces of a hedge, pale gravel under clipped balls, and red boards behind the driveway
    const q = ([e, n]) => [e + 439000 - EAST, n + 5740000 - NORTH]; for (const list of [[[889, 1057.7], [892, 1057.7]], [[895.4, 1057.75], [898.2, 1057.8]], [[886.6, 1059], [885.1, 1060.8], [885.1, 1062.2]]]) stack(q, list, 1.65, SLATE, { cage: true });
    if (!light) Y.area([LOOK.pale[0], "#cfcdc4"], rect(884.8, 1066.8, 885.7, 1077).map(q), 0.03); boards(q, [[889.4, 1082.7], [893.4, 1082.7]], 1.8, "#94503c", { every: 2, high: 0.1 });
  }
  stakes(turned(...TREES.find((t) => t.shape === "round").p), [[-0.4, -0.3], [0.4, -0.3], [0, 0.4]], 1.8);
  for (const { p, shape } of TREES) if (!shape) island(p);
}

const notes = (what) => `Where the fences, walls and beds stand is read in the state's aerial photo of March 2026 (Geobasis NRW). Their heights and colors follow a private recording from the street in December 2026, which isn't published, and are right to about 30 cm. Estimated: ${what}.`;
const MODELS = {
  sued: ["gaerten-zur-polterkuhle", { spot: [130, -30], draw: south, notes: notes("every single shrub") }],
  nord: ["gaerten-otfried-preussler-strasse", { spot: [0, 95], draw: north, notes: notes("every single shrub, how the fence between two gardens goes on behind the houses, the stakes on the islands that the recording doesn't show up close, and where one cage of stones ends and the hedge begins") }],
};
const wanted = process.argv.slice(2);
for (const [key, [id, o]] of Object.entries(MODELS)) if (!wanted.length || wanted.includes(key)) await putYard(id, { site: STREETS, name: "Zäune und Mauern", ...o });
