// Draws the church of St. Johannes in Oelde, and puts it on the map as two detailed models. Run it from the main folder:
//   node site/scripts/art/oelde-johannes.mjs          both
//   node site/scripts/art/oelde-johannes.mjs turm     only one of them, as named in MODELS below
// Plans and roofs come from OpenStreetMap and the state's 3D mesh. The walls follow photos that were only looked at and measured: every picture on them is drawn by code.
import { fileURLToPath } from "node:url";
import { J } from "./oelde-gotik-kit.mjs";
import { nave } from "./oelde-johannes-schiff.mjs";
import { PICTURES } from "./oelde-johannes-steine.mjs";
import { tower } from "./oelde-johannes-turm.mjs";
import { putOnMap } from "./oelde-park-kit.mjs";

const SOURCE = "https://www.gis.nrw.de/geobasis/3D_mesh/SceneServer", CHURCH = "w37421696";
const HOW = "Drawn by code after photos that were only looked at and measured. The plan follows OpenStreetMap, and the roofs the 3D mesh of Geobasis NRW. No picture of a real wall is used.";
export const MODELS = {
  turm: { id: "johannes-turm", name: "St. Johannes, Turm", building: CHURCH, spot: J.park([-15.5, 2.75]), draw: tower,
    notes: `${HOW} Estimated: the tracery and the crockets that no photo shows close up, the figure at the main door, which is simplified, the patterns of its glass, and the eastern side of the tower above the roof.` },
  schiff: { id: "johannes-schiff", name: "St. Johannes, Kirchenschiff", building: CHURCH, partly: true, spot: J.park([12, 1]), draw: nave,
    notes: `${HOW} Estimated: the patterns and colors of the stained glass, which stay dark from outside, the single stones, the southern side of the nave and of its wing, where trees hide much of the photos, and the backs of the buttresses.` },
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const chosen = process.argv.slice(2);
  for (const [name, { id, ...o }] of Object.entries(MODELS)) if (!chosen.length || chosen.includes(name)) await putOnMap(id, { source: SOURCE, phone: true, open: false, ...o }, PICTURES);
}
