// Draws the town hall of Oelde with everything around it, and puts it on the map as detailed models. Run it from the main folder:
//   node site/scripts/art/oelde-rathaus.mjs           all of it
//   node site/scripts/art/oelde-rathaus.mjs neubau    only one model, as named in MODELS below
// The heights come from the state's laser scan and 3D mesh. The walls follow photos that were only looked at and measured: every picture on them is drawn by code.
import { fileURLToPath } from "node:url";
import { putOnMap } from "./oelde-park-kit.mjs";
import { OLD, oldBuilding } from "./oelde-rathaus-alt.mjs";
import { courtyard, forecourt, OUTSIDE } from "./oelde-rathaus-hof.mjs";
import { B, brickBuilding, copperBuilding, PICTURES, WAYS } from "./oelde-rathaus-neu.mjs";

const SOURCE = "https://www.gis.nrw.de/geobasis/3D_mesh/SceneServer";
/** Parts that share their pictures are one model, because every model that is open takes room on a phone for its own copy. */
const both = (...parts) => (...o) => parts.forEach((draw) => draw(...o));
export const MODELS = {
  neubau: { id: "rathaus-neubau", name: "Rathaus Oelde", building: "w323958644", replaces: ["w685816276", "w685644484"], spot: B.park([10, 0]), open: false, gates: WAYS, pictures: PICTURES, draw: both(brickBuilding, copperBuilding),
    notes: "Drawn by code after photos that were only looked at and measured. Heights and roofs follow the laser scan and the 3D mesh of Geobasis NRW, and the walls the outline on OpenStreetMap. No picture of a real wall is used. Estimated: rooms, blinds and plants behind the windows, posters and small signs, single seams of the copper and its color, which turns greener every year, the lamps in the gateway's ceiling, and the parts of the northern wing and of the council hall that no photo shows close up." },
  altbau: { id: "rathaus-altbau", name: "Rathaus Oelde, Altbau", building: "w346630533", replaces: ["w350177283"], spot: B.park([36, -12]), open: false, pictures: OLD, draw: oldBuilding,
    notes: "Drawn by code after photos that were only looked at and measured. Heights and roofs follow the laser scan and the 3D mesh of Geobasis NRW. No picture of a real wall is used. Estimated: the back and the sides that trees or the newer wings hide, the windows of the glass building that no photo shows, and the finest carving of the balcony and the middle gable, which is simplified." },
  hof: { id: "rathaus-hof", name: "Hof und Vorplatz am Rathaus Oelde", spot: B.park([14, -14]), open: true, room: 560 * 1024, pictures: OUTSIDE, draw: both(courtyard, forecourt),
    notes: "Drawn by code after photos that were only looked at and measured, on the ground of Geobasis NRW. Nothing is copied from a photo. Estimated: the shape of each stone of the fountain, each shrub, the bicycles, the exact spots of the racks and drains, the wording of the signpost apart from the places it can point to, the plain pattern on the board with the town plan, and the colors on the flags, which stand for the town's sign and don't copy it." },
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const chosen = process.argv.slice(2);
  for (const [name, { id, pictures, ...o }] of Object.entries(MODELS)) if (!chosen.length || chosen.includes(name)) await putOnMap(id, { source: SOURCE, phone: true, ...o }, pictures);
}
