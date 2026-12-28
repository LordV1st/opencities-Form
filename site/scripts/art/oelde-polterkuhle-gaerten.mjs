// The hedges, fences and beds in front of the houses of oelde-polterkuhle.mjs, and the small islands with young trees in the roadway of Otfried-Preußler-Straße.
// Where they stand is read in the state's aerial photo of March 2026 (Geobasis NRW, 10 cm). How they look follows a private recording from the street, which was only looked at. Cars, things that people left outside and lights for Christmas are left out.
// The trees and the street lamps are in places/de/oelde/extras/polterkuhle-oelde.json. The islands stand where the trees without a shape of their own do.
// Run with: node site/scripts/art/oelde-polterkuhle-gaerten.mjs, or with sued or nord for one of the two models, again after the ground changes.
import { readFileSync } from "node:fs";
import { toGrid } from "../../../packages/opencities/src/builder/nrw.mjs";
import { BARE, BEECH, FRESH, garden, GREEN } from "./oelde-garten-kit.mjs";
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
  const { bed, clump, hedge } = garden(Y, light);
  { const q = at(1); hedge(q, [[12.6, 0.4], [12.9, 3.4]], 1.6, 2.3); bed(q, [[0.2, -0.7], [5, -0.9], [5.4, -3.9], [0.2, -2.9]], 0.7, LOOK.twigs, 8); bed(q, [[5.6, -0.8], [13, -0.8], [13.4, -5.2], [5.6, -4]], 1.1, LOOK.twigs, 16, 2); }
  { // A beech hedge along the street, a column of yew beside the collectors, and in front a bush that is clipped like a mushroom
    const q = at(2); hedge(q, [[-10, -2.5], [-1.4, -3.9]], 0.8, 1.75, BEECH);
    if (!light) { clump(GREEN, q([9.7, -1]), 0.55, -0.1, 2.6, { even: 3 }); Y.pole(LOOK.dark, ...q([11.9, 2.6]), 1, 0.09); clump(GREEN, q([11.9, 2.6]), 1.3, 0.8, 1.45, { even: 5 }); clump(GREEN, q([11.6, 5.1]), 0.6, -0.2, 1.3); for (const y of [5.4, 10.9]) Y.tuft(q([14.2, y]), 2.3, 1.1); Y.box([LOOK.concrete[0], "#c3c5bb"], turned(...q([14.6, 3.6]), 90), [-0.4, -0.18, -0.1], [0.4, 0.18, 1.15]); }
  }
  { // The tall hedge around the garden, and lower ones toward the way in
    const q = at(3); hedge(q, [[-9.5, -11], [0, -9], [12, -6], [11.8, 0.6]], 0.8, 2); hedge(q, [[4.5, -9.1], [12.6, -7.2]], 0.9, 0.8); hedge(q, [[13, -5.6], [13, 0.4]], 0.7, 0.55);
    if (!light) clump(GREEN, q([13.1, 1.5]), 0.8, -0.25, 1.6);
  }
}

/** Along Astrid-Lindgren-Straße and Otfried-Preußler-Straße. */
function north(Y, light) {
  const { ball, bed, boards, bushes, hedge, island, stakes } = garden(Y, light);
  { const q = at(4); bed(q, [[4.6, -0.5], [8.4, -0.5], [8.4, -3], [4.6, -3]], 1, LOOK.twigs, 5); bed(q, [[-1.8, -0.4], [2.6, -0.5], [2.6, -1.6], [-1.8, -1.6]], 0.45, LOOK.straw, 6, 2); hedge(q, [[-2.8, 0.5], [-2.8, 9.5]], 0.6, 1.2, BARE); }
  { // Low shrubs behind a fence of wire, and bushes toward the south
    const q = at(5); hedge(q, [[-0.4, -1.7], [13.6, -1.7]], 0.9, 0.55, BARE); if (!light) Y.fence([[-4.2, -2.75], [13.9, -2.75]].map(q), { high: 1.2, color: "#4a4f52" }); hedge(q, [[15, -2.4], [15, 0.9]], 1, 1.1); bed(q, [[-6.4, -2], [-1.2, -2], [-1.2, 8], [-5.4, 8]], 1.5, LOOK.twigs, 16, 3);
  }
  { const q = at(6); hedge(q, [[-9, 6], [-9, -2.4], [7, -2.4]], 0.9, 2); bed(q, [[8.4, -2.6], [13.6, -2.6], [12.8, -0.4], [10.6, -0.4]], 0.6, LOOK.twigs, 6, 4); }
  { // A hedge along the street, then boards with grasses in front of them behind a low edge of stone
    const q = at(7), WPC = "#a3978a"; hedge(q, [[-3.8, -9.9], [9.4, -9.9]], 1.1, 1.8, BARE); boards(q, [[9.5, -9.1], [17.7, -9.1], [17.7, 1.7]], 1.8, WPC); boards(q, [[22.7, -7.5], [24.4, -7.5]], 1.8, WPC); bed(q, [[9.6, -9.4], [17.6, -9.4], [17.6, -10.5], [9.6, -10.5]], 0.95, LOOK.straw, 12, 5);
    if (!light) Y.row(LOOK.gray, [[9.4, -10.7], [21, -10.7]].map(q), 0.12, 0.3); bushes(q, [[18.4, -9.6, 0.6], [19.3, -10, 0.5], [20.1, -9.5, 0.55]], FRESH);
  }
  { const q = at(8); if (!light) Y.area([LOOK.pale[0], "#d8d0ba"], rect(-14.8, -2.5, -8.4, -0.4).map(q), 0.03); for (const x of [-10.9, -12.4, -13.9]) ball(q([x, -1.4]), 0.72, 0.5); bushes(q, [[1, -0.7, 0.6], [2.1, -0.9, 0.5], [3.4, -1.3, 0.45]]); bed(q, [[8.4, -0.5], [10.8, -0.5], [10.8, -2.4], [8.4, -2.4]], 0.7, LOOK.twigs, 4, 8); }
  { const q = at(9); boards(q, [[-10, -0.6], [-1.1, -0.6]], 1.85, "#52585d", { every: 2.2, high: 0.22 }); bed(q, [[-3.8, -1.7], [-0.2, -1], [4.6, -1], [4.6, -3.8], [-3.8, -3.8]], 1.15, LOOK.twigs, 11, 9); bed(q, [[6.8, -1.6], [9.6, -1.6], [9.6, -3.8], [6.8, -3.8]], 0.6, LOOK.straw, 5, 10); }
  { const q = at(10); boards(q, [[-8.9, -2.6], [-8.9, 2]], 1.9, ["#c9c8c2", "#e3bd1f", "#e3bd1f", "#c9c8c2"], { every: 1.15, high: 0 }); hedge(q, [[-8.2, -2], [6.4, -2]], 1, 1.95); bed(q, [[7, -2.7], [14, -2.7], [12.2, -0.6], [7, -0.6]], 0.6, LOOK.twigs, 9, 11); }
  { // Beds beside the way to the door, pale grass on the corner, and a beech hedge
    const q = at(11); bed(q, [[0.1, -0.5], [7.4, -0.3], [5, -2.8], [0.1, -2.8]], 0.55, LOOK.twigs, 9, 12); bed(q, [[-7.6, -0.5], [-1.9, -0.5], [-1.9, -2.8], [-7.4, -3.4]], 0.5, LOOK.twigs, 8, 13); hedge(q, [[7.2, 2.2], [7.2, 13.2]], 1.1, 1.25, BEECH); if (!light) for (const p of [[6.1, 0.6], [6.6, 1.1], [7.1, 1.5]]) Y.tuft(q(p), 1.8, 1.7, { look: LOOK.straw, turn: p[0] * 50 });
  }
  { // A hornbeam hedge and a bed beside the driveway, and across it rough stones under a round maple
    const q = at(12); hedge(q, [[10.9, -11.5], [10.9, -1.2]], 0.9, 2); hedge(q, [[-7, -2.6], [1.6, -2.9]], 1.4, 1.5, BARE); bed(q, [[11.7, -1.6], [12.7, -1.6], [12.7, -6.6], [11.7, -6.6]], 0.6, LOOK.twigs, 5, 14); hedge(q, [[17.9, -13], [17.9, -1.5]], 0.8, 2.9);
    if (!light) for (const [i, [x, y, r]] of [[16.6, -6.2, 0.45], [17, -5.6, 0.35], [17, -7.6, 0.5]].entries()) Y.boulder([LOOK.pale[0], "#c9b48c"], ...q([x, y]), r, 0.5, i);
  }
  stakes(turned(...TREES.find((t) => t.shape === "round").p), [[-0.4, -0.3], [0.4, -0.3], [0, 0.4]], 1.8);
  for (const { p, shape } of TREES) if (!shape) island(p);
}

const notes = (what) => `Where the hedges, fences and beds stand is read in the state's aerial photo of March 2026 (Geobasis NRW). Their heights and colors follow a private recording from the street in December 2026, which isn't published, and are right to about 30 cm. Estimated: ${what}.`;
const MODELS = {
  sued: ["gaerten-zur-polterkuhle", { spot: [130, -30], draw: south, notes: notes("every single shrub, and the hedges behind the houses, which are left out") }],
  nord: ["gaerten-otfried-preussler-strasse", { spot: [0, 95], draw: north, notes: notes("every single shrub, how the fence between two gardens goes on behind the houses, and the stakes and plants on the islands that the recording doesn't show up close") }],
};
const wanted = process.argv.slice(2);
for (const [key, [id, o]] of Object.entries(MODELS)) if (!wanted.length || wanted.includes(key)) await putYard(id, { site: STREETS, name: "Hecken und Zäune", ...o });
