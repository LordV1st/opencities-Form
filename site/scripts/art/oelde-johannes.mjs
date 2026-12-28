// Draws the church of St. Johannes in Oelde, and puts it on the map as a detailed model. Run it from the main folder:
//   node site/scripts/art/oelde-johannes.mjs
// Plans and roofs come from OpenStreetMap and the state's 3D mesh. The walls follow photos that were only looked at and measured: every picture on them is drawn by code.
import { nave } from "./oelde-johannes-schiff.mjs";
import { J, PICTURES } from "./oelde-johannes-steine.mjs";
import { tower } from "./oelde-johannes-turm.mjs";
import { putOnMap } from "./oelde-park-kit.mjs";

await putOnMap("st-johannes", {
  name: "St. Johannes", building: "w37421696", source: "https://www.gis.nrw.de/geobasis/3D_mesh/SceneServer", spot: J.park([3, 1]), phone: true, open: false,
  draw: (...o) => { tower(...o); nave(...o); },
  notes: "Drawn by code after photos that were only looked at and measured. The plan follows OpenStreetMap, and the roofs the 3D mesh of Geobasis NRW. No picture of a real wall is used. Estimated: the tracery and the crockets that no photo shows close up, the figure at the main door, which is simplified, the patterns and colors of the glass, the single stones, the eastern side of the tower above the roof, the southern side of the nave and of its wing, where trees hide much of the photos, and the backs of the buttresses.",
}, PICTURES);
