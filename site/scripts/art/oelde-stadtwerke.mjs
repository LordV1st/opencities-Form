// Draws the house of the Stadtwerke Ostmünsterland in Oelde with its yard, and puts it on the map as detailed models. Run it from the main folder:
//   node site/scripts/art/oelde-stadtwerke.mjs          all of it
//   node site/scripts/art/oelde-stadtwerke.mjs haus     only one model, as named in MODELS below
import { putOnMap } from "./oelde-park-kit.mjs";
import { house } from "./oelde-stadtwerke-haus.mjs";
import { OUTSIDE, yard } from "./oelde-stadtwerke-hof.mjs";
import { DEEP, PICTURES, S, WIDE } from "./oelde-stadtwerke-kit.mjs";

const SOURCE = "https://www.bezreg-koeln.nrw.de/geobasis-nrw/produkte-und-dienste/luftbild-und-satellitenbildinformationen/aktuelle-luftbild-und-0";
const MODELS = {
  haus: { id: "stadtwerke-oelde", name: "Stadtwerke Ostmünsterland", building: "w1110220701", replaces: ["w1347762759"], spot: S.park([WIDE / 2, DEEP / 2]), open: false, pictures: PICTURES, draw: house, notes: "The plan and the roof follow the state's aerial photo of March 2026. Heights, windows and small parts come from photos of December 2026 whose cameras were worked out. The photos were only looked at and measured, and every picture is drawn by code. Estimated: the side toward the garden, whose windows follow the state's 3D mesh, the rooms, the lightning rods and the small print on signs." },
  hof: { id: "stadtwerke-hof", name: "Stadtwerke Ostmünsterland, yard and parking lot", spot: S.park([12, -10]), open: true, pictures: OUTSIDE, draw: yard, notes: "Spots come from the state's aerial photo of March 2026, and heights and details from photos of December 2026 whose cameras were worked out. The dogwood is red as in winter. Estimated: what is under the roof of the shelter, the back of the sign, and how tall the shrubs in the garden are." },
};

const chosen = process.argv.slice(2);
for (const [name, { id, pictures, ...o }] of Object.entries(MODELS)) if (!chosen.length || chosen.includes(name)) await putOnMap(id, { source: SOURCE, phone: true, ...o }, pictures);
