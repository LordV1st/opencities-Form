// Draws a house with a carport on Otfried-Preußler-Straße in Oelde together with its garden, and puts both on the map as detailed models. Run it from the main folder:
//   node site/scripts/art/oelde-carporthaus.mjs            both
//   node site/scripts/art/oelde-carporthaus.mjs haus       only one of them, as named in MODELS below
import { GARDEN, garden } from "./oelde-carporthaus-garten.mjs";
import { GATES, house } from "./oelde-carporthaus-haus.mjs";
import { H, PICTURES } from "./oelde-carporthaus-kit.mjs";
import { putOnMap } from "./oelde-park-kit.mjs";

const SOURCE = "https://www.bezreg-koeln.nrw.de/geobasis-nrw/produkte-und-dienste/luftbild-und-satellitenbildinformationen/aktuelle-luftbild-und-0";
const MODELS = {
  haus: { id: "haus-mit-carport", name: "Haus", building: "w557292384", replaces: ["w912698635"], spot: H.park([8, 5]), open: false, gates: GATES, pictures: PICTURES, draw: house, notes: "Plan, ridge and eaves follow the state's LoD2 model and its aerial photo of March 2026 (Geobasis NRW). Walls, windows and small parts were measured in photos that aren't published, after working out where each was taken. Every picture is drawn by code. Estimated: the store behind its door, the back of the carport, the roof light and the tubes on the flat roof. The four panels that the photo shows beside them are left out on purpose." },
  garten: { id: "garten-mit-carport", phone: 768, name: "Garten und Einfahrt", spot: H.park([3, 0]), pictures: GARDEN, draw: garden, notes: "Paving, beds, hedges, fences and trees follow the state's aerial photo of March 2026 (Geobasis NRW). What they look like was measured in photos that aren't published, after working out where each was taken. It is drawn as in winter. Loose things, and plants that are wrapped against the frost, are left out. Every picture is drawn by code. Estimated: single branches, leaves and shrubs, and the fences behind the north hedge." },
};

const chosen = process.argv.slice(2);
for (const [name, { id, pictures, ...o }] of Object.entries(MODELS)) if (!chosen.length || chosen.includes(name)) await putOnMap(id, { source: SOURCE, phone: true, ...o }, pictures);
