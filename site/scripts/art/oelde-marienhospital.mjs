// Draws the Marienhospital in Oelde with everything around it, and puts it on the map as detailed models. Run it from the main folder:
//   node site/scripts/art/oelde-marienhospital.mjs          all of it
//   node site/scripts/art/oelde-marienhospital.mjs haus     only one model, as named in MODELS below
import { fileURLToPath } from "node:url";
import { putOnMap } from "./oelde-park-kit.mjs";
import { hospital } from "./oelde-marienhospital-haus.mjs";
import { H, PICTURES } from "./oelde-marienhospital-kit.mjs";
import { OUTSIDE, outside } from "./oelde-marienhospital-platz.mjs";

const SOURCE = "https://www.bezreg-koeln.nrw.de/geobasis-nrw/produkte-und-dienste/luftbild-und-satellitenbildinformationen/aktuelle-luftbild-und-0";
export const MODELS = {
  haus: { id: "marienhospital-oelde", name: "Marienhospital Oelde", building: "w120235510", replaces: ["w346627848"], spot: H.park([4, 48]), open: false, pictures: PICTURES, draw: hospital, notes: "Heights of the roofs and walls come from the state's LoD2 model and from photos whose cameras were worked out. Plans and roofs follow the state's aerial photo of March 2026. The photos were only looked at and measured, and every picture is drawn by code. Estimated: the northern side of the eastern block, the eastern side behind the tower, the doors under the entrance roof, the rooms, how far the shutters are down, and the antennas." },
  platz: { id: "marienhospital-platz", name: "Marienhospital Oelde, square and garden", spot: H.park([4, 20]), open: true, pictures: OUTSIDE, draw: outside, notes: "Spots come from the state's aerial photo of March 2026 and from photos whose cameras were worked out. Estimated: the terrace and the bicycle shelter in front of the eastern block, how tall single shrubs are, and the small print on the signs." },
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const chosen = process.argv.slice(2);
  for (const [name, { id, pictures, ...o }] of Object.entries(MODELS)) if (!chosen.length || chosen.includes(name)) await putOnMap(id, { source: SOURCE, phone: true, ...o }, pictures);
}
