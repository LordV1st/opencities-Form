// Puts someone's own 3D model on the map: a light shape in the scene, and a detailed one that waits until someone comes close.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { checkModel, lowestOf, outlinesOf } from "../check.mjs";
import { addToScene, isApart, plainSceneIn } from "./apart.mjs";
import { lightShape, packNear } from "./detail.mjs";
import { project } from "./geo.mjs";
import { readGlb } from "./glb.mjs";
import { hillsIn } from "./relief.mjs";

export { addToScene };

/** Turns, scales and moves loose triangles. Turning is clockwise, in degrees. */
export function moved(s, { scale = 1, turn = 0, by = [0, 0, 0] }) {
  const a = (turn * Math.PI) / 180, c = Math.cos(a), d = Math.sin(a), spin = (list, k, plus) => { const out = new Array(list.length); for (let i = 0; i < list.length; i += 3) { const [x, y, z] = [list[i], list[i + 1], list[i + 2]]; out[i] = (x * c - z * d) * k + plus[0]; out[i + 1] = y * k + plus[1]; out[i + 2] = (x * d + z * c) * k + plus[2]; } return out; };
  return { ...s, position: spin(s.position, scale, by), normal: spin(s.normal, 1, [0, 0, 0]) };
}
const boxOf = (p) => { const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]; p.forEach((v, i) => { low[i % 3] = Math.min(low[i % 3], v); high[i % 3] = Math.max(high[i % 3], v); }); return { low, high }; };

export async function addLandmark(folder, file, o, say = () => {}) {
  for (const k of ["building", "name", "by", "source", "license"]) if (!o[k]) throw new Error(`Add --${k}. See "Add a 3D model of a landmark" in AGENTS.md.`);
  const json = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), place = json("place.json"), scene = plainSceneIn(folder), outlines = outlinesOf(scene), facts = existsSync(join(folder, "facts.json")) ? json("facts.json") : {};
  // The map draws some towers and monuments without calling them buildings. Those need a spot of their own.
  if (!outlines.has(o.building) && o.at) outlines.set(o.building, []);
  if (!outlines.has(o.building)) throw new Error(`${o.building} isn't on this map. Click the building on the site to find its id, or add --at "lat, lon" if the map doesn't count it as a building.`);
  if (existsSync(join(folder, "buildings", `${o.building}.json`)) && json(`buildings/${o.building}.json`).sections?.length) throw new Error(`Someone already shaped this building in buildings/${o.building}.json, and its sections would hide the model. Take out its sections first, and say so in the pull request.`);
  const id = o.id ?? o.name.toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const { soup, ...pictures } = await readGlb(readFileSync(file)), turned = moved(soup, { scale: o.scale, turn: o.turn }), first = boxOf(turned.position), p = project(place.center);
  let at = o.at, by = [0, 0, 0];
  if (!at) {
    // Without a spot, the model's middle goes on the building's middle, and its lowest corner on the street.
    const corners = outlines.get(o.building).flat(), xs = corners.map((q) => q[0]), ys = corners.map((q) => q[1]), spot = p.from([(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]);
    at = [spot.lat, spot.lon];
    by = [-(first.low[0] + first.high[0]) / 2, -first.low[1], -(first.low[2] + first.high[2]) / 2];
  }
  const s = moved(turned, { by }), box = boxOf(s.position), size = [0, 1, 2].map((j) => box.high[j] - box.low[j]);
  const { corners, faces } = await lightShape(s), model = { id, name: o.name, building: o.building, by: o.by, at: at.map((n) => Math.round(n * 1e6) / 1e6), source: o.source, license: o.license, near: true, ...(o.partly && { partly: true }), ...(o.hollow && { hollow: true }), replaces: o.replaces ?? [], ...(o.road && { road: o.road }), ...(o.gates && { gates: o.gates }), notes: o.notes ?? "Shape from the author's own 3D model, simplified for this map.", corners, faces };
  const bad = checkModel(model, `${id}.json`, { center: place.center, reach: scene.reach, outlines, low: lowestOf(scene.hills) });
  if (bad.length) throw new Error(bad.join("\n"));
  const { full, small, faces: count } = await packNear(s, pictures);
  putModel(folder, scene, model, { full, small }, place.center, hillsIn(folder, scene));
  // The map often names only one part of a landmark, or gives the height of its lowest roof.
  const known = (facts[o.building] = { ...facts[o.building], name: o.name }), height = known.height;
  if (height && Math.abs(height - box.high[1]) > box.high[1] * 0.1) delete known.height;
  writeFileSync(join(folder, "facts.json"), `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
  if (!place.sources.some((q) => o.source.startsWith(q.url))) { place.sources.push({ name: o.credit ?? o.by, license: o.license, url: o.source, used: `Shape of ${o.name}` }); writeFileSync(join(folder, "place.json"), `${JSON.stringify(place, null, 2)}\n`); }
  say(`${o.name} is on the map: ${Math.round(size[0])} by ${Math.round(size[2])} meters, and ${Math.round(box.high[1])} meters tall.`);
  if (height && Math.abs(height - box.high[1]) > height * 0.1) say(`The map says it is ${height} meters tall. Check which is right, and use --scale if the model isn't in meters.`);
  say(`The detailed version has ${count.toLocaleString("en")} triangles and downloads ${Math.round(full.length / 1024)} KB up close, or ${Math.round(small.length / 1024)} KB on a phone.`);
  return model;
}
/** Writes a finished model: its light shape, what loads up close, and its place in the scene. Returns the new scene. `hills` is the ground it stands on, from `hillsIn`. */
export function putModel(folder, scene, model, { full, small }, center, hills) {
  for (const f of ["models", "near"]) mkdirSync(join(folder, f), { recursive: true });
  writeFileSync(join(folder, "near", `${model.id}.bin`), full);
  writeFileSync(join(folder, "near", `${model.id}-small.bin`), small);
  saveModel(folder, model);
  // A place that is kept in parts puts its models on the map when it is built.
  if (isApart(folder)) return scene;
  const out = addToScene(scene, model, center, hills);
  writeFileSync(join(folder, "scene.json"), JSON.stringify(out));
  return out;
}
export function saveModel(folder, { corners, faces, ...rest }) { writeFileSync(join(folder, "models", `${rest.id}.json`), `${JSON.stringify(rest, null, 2).slice(0, -2)},\n  "corners": ${JSON.stringify(corners)},\n  "faces": ${JSON.stringify(faces)}\n}\n`); }
