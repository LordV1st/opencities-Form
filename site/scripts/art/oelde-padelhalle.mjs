// Draws the padel hall of the Motions Racket Club in Oelde with its yard, and puts it on the map as detailed models. Run it from the main folder:
//   node site/scripts/art/oelde-padelhalle.mjs           all of it
//   node site/scripts/art/oelde-padelhalle.mjs halle     only one model, as named in MODELS below
// After a change to the roof, `npm run solar -- places/de/oelde` lays its solar panels again.
import { putOnMap } from "./oelde-park-kit.mjs";
import { hall } from "./oelde-padelhalle-halle.mjs";
import { DOORS, GROUND, SOLID, solid, yard } from "./oelde-padelhalle-hof.mjs";
import { DEEP, LONG, PICTURES, S } from "./oelde-padelhalle-kit.mjs";

const SOURCE = "https://www.bezreg-koeln.nrw.de/geobasis-nrw/produkte-und-dienste/luftbild-und-satellitenbildinformationen/aktuelle-luftbild-und-0";
/** Where people walk through a model that stops them otherwise, from one spot to another. */
const way = (from, to, width, height) => ({ width, height, ends: [from, to].map((p) => S.earth(p)) });
const MODELS = {
  halle: { id: "padelhalle-oelde", name: "Motions Racket Club", building: "w1110220707", spot: S.park([LONG / 2, -DEEP / 2]), open: false, gates: [way([-1.5, 2], [LONG + 1.5, 2], 4, 10)], pictures: PICTURES, draw: hall, notes: "The plan and the roof follow the state's aerial photo of March 2026 and its heights. The north and west side, the signs and small parts come from photos of December 2026 whose cameras were worked out. The photos were only looked at and measured, and every picture is drawn by code. The signs say what the place is, in neutral words instead of the real names and logos. The square code on the sign leads nowhere. Estimated: the south and east side, which follow the state's 3D mesh of 2024, how deep the porch is, and what shows through the windows." },
  hof: { id: "padelhalle-hof", name: "Motions Racket Club, yard", spot: S.park([8, 2]), open: true, pictures: GROUND, draw: yard, notes: "Spots come from the state's aerial photo of March 2026 and from photos of December 2026 whose cameras were worked out. Estimated: how far the gravel and the grit reach, and the lamps on the masts." },
  // Its spot is on the lower lot. The viewer sinks what lies less than 0.3 m above a model's spot into the ground, and from afar that would hide the courts.
  mauer: { id: "padelhalle-plaetze", name: "Motions Racket Club, wall and courts", spot: S.park([0.4, 13.9]), open: false, gates: DOORS.map((d) => way(...d, 2, 2.6)), pictures: SOLID, draw: solid, notes: "The retaining wall, its fence, the containers and the two courts in the open. The wall lies where the aerial photo of March 2026 shows it. The courts were built later: their place was worked out from their masts and frames in two photos, so it can be off by a meter, and what the photos don't show follows the usual measures of a padel court. Estimated: the fence on the short piece of the wall." },
};

const chosen = process.argv.slice(2);
for (const [name, { id, pictures, ...o }] of Object.entries(MODELS)) if (!chosen.length || chosen.includes(name)) await putOnMap(id, { source: SOURCE, phone: true, ...o }, pictures);
