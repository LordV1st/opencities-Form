// Places that are kept in parts. With "apart" in place.json, scene.json holds only what commands make, and the contributed models and extras
// wait in files of their own. They are put together here, whenever the site is built or something needs the whole map. So two people who work on
// two spots never change the same file, and a model never has to be made again because of another one.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { groundFrom } from "./bridges.mjs";
import { without } from "../engine/data.ts";
import { groundOf } from "../engine/hills.ts";
import { zeroOf } from "../engine/sea.mjs";
import { fieldsWith, groundWith, LINES, NOTHING, THINGS, thingsWith, treesWith, waterWith } from "./extras.mjs";
import { inside } from "./geo.mjs";
import { mappedOn } from "./lines.mjs";
import { placeModel, replacedBy } from "./models.mjs";
import { withoutEchoes } from "./power.mjs";
import { hillsIn } from "./relief.mjs";
import { towersOf } from "./turbines.mjs";

/** Reads a file of a place. A slip in one that someone wrote by hand is easier to find with its name. */
const read = (folder, name) => { const text = readFileSync(join(folder, name), "utf8"); try { return JSON.parse(text); } catch (e) { throw new Error(`${name} can't be read: ${e.message}`); } };
const all = (folder, kind) => (existsSync(join(folder, kind)) ? readdirSync(join(folder, kind)).filter((f) => f.endsWith(".json")).sort().map((f) => read(folder, `${kind}/${f}`)) : []);
/** Everything that someone added to single spots of a place. */
export const extrasIn = (folder) => all(folder, "extras");

/** Puts a model into a finished scene, in place of its plain blocks. Everything else stays as it is, so this works for every place. `hills` is the ground it stands on, from `hillsIn`, where the place has finer heights. A new model of a building takes the place of its old one, unless `beside` says that both have files of their own. */
export function addToScene(scene, model, center, hills = scene.hills, beside = false) {
  const placed = placeModel(model, center, groundFrom(hills)), rest = without(scene, replacedBy([model]));
  // An open stadium is drawn as a plain bowl without a map id, so it is found by where the model stands.
  const [east, north] = [(model.at[1] - center[1]) * 222640 * Math.cos((center[0] * Math.PI) / 180), (model.at[0] - center[0]) * 222640], under = ([, ...r]) => inside([east, north], Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2], r[i * 2 + 1]]));
  const models = [...(scene.models ?? [])], same = models.findIndex((m) => m.name === model.id || (!beside && model.building && m.id === model.building && !model.partly));
  if (same < 0) models.push(placed); else models[same] = placed;
  return { ...rest, ...(scene.stadiums && !model.partly && !model.road && { stadiums: scene.stadiums.filter((b) => !under(b)) }), models };
}

/** Whether a place is kept in parts. Then "apart" lists the models that were on its map before, in their old order. */
export const isApart = (folder) => Array.isArray(read(folder, "place.json").apart);
/** The number of a model, which picks the shade of its walls and names it in the squares. It comes from its name, so it never changes when another model is added, and it stays below those of contributed buildings. */
export const numberOf = (name) => { let n = 0; for (const c of name) n = (Math.imul(n, 31) + c.codePointAt(0)) >>> 0; return 1000 + (n % 900_000); };
/** What `scene.json` of a place that is kept in parts leaves out. Two versions of a place are easy to merge this way: take either `scene.json`, and all models. */
export const bareOf = ({ models: _, ...scene }) => scene;
/** The ground of a place with what its extras change: `hills` as the map holds it, and `drawn` with its finer heights, for whatever is put on it. */
export function groundIn(folder, { hills } = read(folder, "scene.json"), extras = isApart(folder) ? extrasIn(folder) : []) {
  const drawn = hillsIn(folder, { hills }), changed = hills && groundWith(hills, extras, read(folder, "place.json").center, drawn);
  return changed === hills ? { hills, drawn } : { hills: changed, drawn: hillsIn(folder, { hills: changed }, hills) };
}
/** The whole map of a place, with all its models and the ground that its extras change. For a place that isn't kept in parts it is what `scene.json` says. Whoever has the `ground` from `groundIn` already can save working it out again. */
export const sceneIn = (folder, extras, ground) => putTogether(folder, (scene, own) => ground ?? groundIn(folder, scene, own), extras);
/** The map with its models where they stand, on the plain ground of `scene.json`. It is for commands that only ask what is where, and it also works while relief.json waits to be made again. */
export const plainSceneIn = (folder) => putTogether(folder, ({ hills }) => ({ hills, drawn: hills }));
function putTogether(folder, groundFor, extras) {
  const scene = read(folder, "scene.json");
  if (!isApart(folder)) return scene;
  // Buildings that were torn down, while the map still has them.
  const own = extras ?? extrasIn(folder), torn = new Set(own.flatMap((x) => x.clear?.buildings ?? []));
  const { center, apart } = read(folder, "place.json"), { hills, drawn } = groundFor(scene, own), known = (name) => (apart.includes(name) ? apart.indexOf(name) : numberOf(name));
  const models = all(folder, "models").sort((a, b) => known(a.id) - known(b.id)), whole = models.reduce((made, model) => addToScene(made, model, center, drawn, true), { ...without(bareOf(scene), torn), ...(hills && { hills }) });
  return { ...whole, ...(models.length && { models: whole.models.map((m, i) => (known(m.name) === i ? m : { ...m, number: known(m.name) })) }) };
}
/** The walls of a place whose real windows are known, by map id. See `Front` in engine/parts.ts. */
export const frontsIn = (folder) => (existsSync(join(folder, "fronts.json")) ? read(folder, "fronts.json").walls : undefined);
/** The trees of a place without those that were pylons, wires or the towers of wind turbines, and with what the extras change. Null if that leaves `trees.bin` as it is. */
function treesIn(folder, { hills }, extras, place) {
  const lines = existsSync(join(folder, "power.json")), towers = existsSync(join(folder, "turbines.json")) ? towersOf(read(folder, "turbines.json").turbines) : [];
  const changes = [...extras, ...(towers.length ? [{ clear: { trees: towers } }] : [])], own = changes.some((x) => x.clear?.trees || x.trees);
  if (!existsSync(join(folder, "trees.bin")) || !(lines || own)) return null;
  const { buffer, byteOffset, length } = readFileSync(join(folder, "trees.bin")), scanned = new Int16Array(buffer.slice(byteOffset, byteOffset + length));
  const ground = groundOf(hills), zero = zeroOf(hills, place), trees = lines ? withoutEchoes(scanned, read(folder, "power.json"), (x, z) => ground(x, z) + zero, place.center) : scanned;
  return Buffer.from((own ? treesWith(trees, changes, place.center) : trees).buffer);
}
/** Where the ground of a place is cut open, by `place.json` and by its extras. */
export const pitsOf = (place, extras) => [...(place.pits ?? []), ...extras.flatMap((x) => x.pits ?? [])];
/** Everything that the site needs from a place and that extras add to: `place.json` and the map, and other files that change, by name. */
export function wholeOf(folder) {
  const { apart, ...place } = read(folder, "place.json"), extras = apart ? extrasIn(folder) : [], scene = { ...sceneIn(folder, extras), fronts: frontsIn(folder) }, trees = treesIn(folder, scene, extras, place), files = { ...(trees && { "trees.bin": trees }) };
  if (!apart) return { place, scene, files, apart: false };
  const credits = extras.flatMap((x) => x.credit ?? []).map(({ german: _, ...s }) => s);
  if (credits.length) place.sources = [...place.sources, ...credits];
  if (extras.some((x) => x.pits)) place.pits = pitsOf(place, extras);
  const beside = [...extras, ...(existsSync(join(folder, "lines.json")) ? [mappedOn(read(folder, "lines.json"), { scene, paving: existsSync(join(folder, "paving.json")) ? read(folder, "paving.json") : null, extras, center: place.center })] : [])];
  if (beside.some((x) => x.clear?.things || [...THINGS, ...LINES].some((k) => x[k]))) files["street-things.json"] = JSON.stringify(thingsWith(existsSync(join(folder, "street-things.json")) ? read(folder, "street-things.json") : NOTHING, beside, place.center));
  if (extras.some((x) => x.clear?.crops)) files["fields.json"] = JSON.stringify(fieldsWith(read(folder, "fields.json"), extras, place.center));
  const drawn = all(folder, "models").filter((m) => m.deck);
  if (drawn.length || extras.some((x) => x.mouths)) files["water.json"] = JSON.stringify(waterWith(read(folder, "water.json"), extras, place.center, drawn));
  return { place, scene, files, apart: true };
}
/** Changes a place to one that is kept in parts, or tidies one after a merge brought its models back into `scene.json`. */
export function takeApart(folder, say) {
  const file = join(folder, "place.json"), place = read(folder, "place.json"), scene = read(folder, "scene.json");
  // The first places have models that were never written to files, so scene.json is the only place they are in.
  const lost = place.apart ? [] : (scene.models ?? []).filter((m) => !existsSync(join(folder, "models", `${m.name}.json`))).map((m) => m.name ?? m.id);
  if (lost.length) throw new Error(`${place.name} can't be kept in parts, because ${lost.length} of its models have no file in models/, and they would be lost: ${lost.slice(0, 5).join(", ")}${lost.length > 5 ? " and more" : ""}.`);
  if (!place.apart) writeFileSync(file, `${JSON.stringify({ ...place, apart: (scene.models ?? []).map((m) => m.name) }, null, 2)}\n`);
  if (scene.models) writeFileSync(join(folder, "scene.json"), JSON.stringify(bareOf(scene)));
  say(`${place.name} is kept in parts: ${all(folder, "models").length} models and ${extrasIn(folder).length} files of extras go on its map whenever it is built.`);
}
