// Draws the Schwarze distillery in Oelde with everything around its courtyard, and puts it on the map as detailed models. Run it from the main folder:
//   node site/scripts/art/oelde-brennerei.mjs          all of it
//   node site/scripts/art/oelde-brennerei.mjs halle    only one model, as named in MODELS below
// Outlines, roofs and heights come from the state's 3D mesh. The walls follow photos that were only looked at and measured: every picture on them is drawn by code.
import { fileURLToPath } from "node:url";
import { putOnMap } from "./oelde-park-kit.mjs";
import { brewery } from "./oelde-brennerei-brauhaus.mjs";
import { wings } from "./oelde-brennerei-fluegel.mjs";
import { hall } from "./oelde-brennerei-halle.mjs";
import { corner, DRIVE, villa } from "./oelde-brennerei-herrenstrasse.mjs";
import { yard } from "./oelde-brennerei-hof.mjs";
import { N, S, W } from "./oelde-brennerei-kit.mjs";
import { PICTURES } from "./oelde-brennerei-pictures.mjs";

const SOURCE = "https://www.gis.nrw.de/geobasis/3D_mesh/SceneServer", HOW = "Drawn by code after photos that were only looked at and measured. Outlines, heights and roofs follow the 3D mesh of Geobasis NRW from 2024. No picture of a real wall is used.";
/** The way under the bridge with the sign. Both houses need it: the outline around the hall and its wings also covers the bridge, so without it the hall would stop people there. */
const UNDER_SIGN = [{ width: 9.5, height: 5.6, ends: [S.earth([-3.4, -5.6]), S.earth([3.2, -5.6])] }];
export const MODELS = {
  halle: { id: "brennerei-schwarze", name: "Brennerei Schwarze", building: "w346627684", replaces: ["w346627640"], spot: S.park([12, -12]), open: false, gates: UNDER_SIGN, phone: 640, draw: (...o) => { hall(...o); wings(...o); },
    notes: `${HOW} The shop behind the arched window follows a published floor plan and photos. Estimated: every bottle and its colors, the rooms behind the other windows, the doors, gates and ramps toward the courtyard, and the ground floor of the eastern wing.` },
  brauhaus: { id: "brennerei-brauhaus", name: "Brennerei Schwarze, Brennhaus", building: "w346629287", spot: W.park([6, 12]), open: false, gates: UNDER_SIGN, draw: brewery,
    notes: `${HOW} The house stood in scaffolding in the photos, so it is drawn finished. Estimated: the ground floor of the southern gable, the whole side toward the courtyard, and the back of the bridge. The mark of the firm on the bridge shows a head. The model shows a still in its place, because no people are drawn.` },
  villa: { id: "brennerei-villa", name: "Villa an der Brennerei Schwarze", building: "w346627681", spot: N.park([5, 48]), open: false, draw: villa,
    notes: `${HOW} Estimated: the side toward the garden, the walls around the court of the side wing, and the wording of small signs.` },
  eckhaus: { id: "brennerei-eckhaus", name: "Volkshochschule Oelde-Ennigerloh", building: "w626043030", replaces: ["w307929588", "w626043027"], spot: N.park([33, 40]), open: false, gates: [{ width: DRIVE[1] - DRIVE[0] - 0.6, height: 4.2, ends: [N.earth([(DRIVE[0] + DRIVE[1]) / 2, 38.8]), N.earth([(DRIVE[0] + DRIVE[1]) / 2, 16.8])] }], draw: corner,
    notes: `${HOW} Estimated: the new house toward the courtyard, which was still being built, the rooms behind the windows, the bins and the gate under the bridge, and the parts of the long wing that no photo shows.` },
  hof: { id: "brennerei-hof", name: "Vorgarten und Hof der Brennerei Schwarze", spot: S.park([0, -8]), open: true, draw: yard,
    notes: `${HOW} The old stills, the beds and their stones follow photos. Estimated: each plant and each stone, the fittings of the stills, the text on the board, and the paving and drains of the courtyard, which was a building site then.` },
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const chosen = process.argv.slice(2);
  for (const [name, { id, ...o }] of Object.entries(MODELS)) if (!chosen.length || chosen.includes(name)) await putOnMap(id, { source: SOURCE, phone: true, fine: 0.004, ...o }, PICTURES);
}
