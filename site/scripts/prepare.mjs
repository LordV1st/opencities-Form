// Copies the places into the site, gathers contributors' files, and bundles the viewer other sites can load.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { build } from "esbuild";
import sharp from "sharp";
import { drawnIn } from "../../packages/opencities/src/builder/drawn.mjs";
import { area, project } from "../../packages/opencities/src/builder/geo.mjs";
import { placeLandmarks } from "../../packages/opencities/src/builder/tour.mjs";
import { piecesOf } from "../../packages/opencities/src/builder/about.mjs";
import { wholeOf } from "../../packages/opencities/src/builder/apart.mjs";
import { packedLandmarks } from "../../packages/opencities/src/builder/ktx2.mjs";
import { helperBundle } from "../../packages/opencities/src/helper-bundle.mjs";
import { keep } from "../../packages/opencities/src/kept.mjs";
import { zeroOf } from "../../packages/opencities/src/engine/sea.mjs";
import { STREAMED } from "../../packages/opencities/src/streamed.mjs";
import { PHOTO_BANDS } from "../../packages/opencities/src/engine/scenery-format.mjs";
import { shareDecks } from "./shared-decks.mjs";
import { prepareScenery } from "./scenery.mjs";
import { sendMaps } from "./maps.mjs";

const site = join(dirname(fileURLToPath(import.meta.url)), ".."), root = join(site, ".."), from = join(root, "places");
// `node site/scripts/prepare.mjs de/oelde` prepares one place again, after all of them were prepared once.
const only = process.argv.slice(2).find((a) => !a.startsWith("-"));
const preview = process.argv.includes("--bay"), example = join(root, "examples/bay");
const output = preview ? join(root, ".cache/bay-preview") : join(site, "public"), to = join(output, "places");
const json = (f) => JSON.parse(readFileSync(f, "utf8"));

function validOutline(points, center) {
  if (!Array.isArray(points) || points.length < 3 || !points.every((p) =>
    Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) && Math.abs(p[0]) < 90 && Math.abs(p[1] - center[1]) < 180 && Math.abs(p[1]) <= 180)) return false;
  const projection = project(center), ring = points.map(([lat, lon]) => projection.to({ lat, lon }));
  if (!area(ring) || new Set(ring.map(String)).size !== ring.length) return false;
  const side = ([ax, ay], [bx, by], [x, y]) => Math.sign((bx - ax) * (y - ay) - (by - ay) * (x - ax));
  const apart = (a, b, c, d) => Math.max(a, b) < Math.min(c, d) || Math.max(c, d) < Math.min(a, b);
  return ring.every((a, i) => {
    const b = ring[(i + 1) % ring.length];
    return ring.every((c, j) => {
      if (j <= i + 1 || (i === 0 && j === ring.length - 1)) return true;
      const d = ring[(j + 1) % ring.length];
      return apart(a[0], b[0], c[0], d[0]) || apart(a[1], b[1], c[1], d[1])
        || side(a, b, c) * side(a, b, d) > 0 || side(c, d, a) * side(c, d, b) > 0;
    });
  });
}

const bay = [
  ["us/san-francisco", join(from, "us/san-francisco")],
  ["connector/bay-bridge", join(example, "bridge")],
  ["us/oakland", join(from, "us/oakland")],
];
const dirs = (path) => readdirSync(path, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
/** Areas that join two places, so people can roam from one to the other. They load like a place, but nobody can open or search for them. */
const LINKS = Object.entries(json(join(root, "examples/links.json"))).map(([id, folder]) => [id, join(root, folder)]), isLink = (id) => LINKS.some(([link]) => link === id);
const source = preview ? bay : [...dirs(from).flatMap((country) => dirs(join(from, country)).map((name) => [`${country}/${name}`, join(from, country, name)])), ...LINKS];
const route = preview ? json(join(example, "route.json")) : null, areas = [];
if (preview) for (const file of [join(example, "index.html"), join(example, "trip.mjs"), join(example, "drive.html"), join(example, "drive.mjs"), ...bay.map(([, folder]) => join(folder, "place.json"))]) {
  if (!existsSync(file)) throw new Error(`Missing Bay preview input: ${file}`);
}
// Checked before anything is deleted, so a slip such as "de" or ".." never takes other files along.
if (only && !source.some(([id]) => id === only)) throw new Error(`There is no place called ${only}. Name one like this: de/oelde`);
rmSync(preview ? output : only ? join(to, only) : to, { recursive: true, force: true });
mkdirSync(to, { recursive: true });
// The viewer's own code divides a map into squares, so the site and the viewer always agree.
const { outputFiles: [engine] } = await build({ stdin: { contents: 'export { cut } from "./squares.ts"; export { smallOnes } from "./heavy.ts"; export { pack, packRows } from "./pack.ts"; export { applyEdits, howKnown, flatten } from "./data.ts"; export { STYLES } from "./styles.ts";', resolveDir: join(site, "../packages/opencities/src/engine"), loader: "ts" }, bundle: true, format: "esm", platform: "node", write: false });
const { cut, smallOnes, pack, packRows, applyEdits, howKnown, flatten, STYLES } = await import(`data:text/javascript;base64,${Buffer.from(engine.contents).toString("base64")}`);
const integrity = (data) => `sha256-${createHash("sha256").update(data).digest("base64")}`;
const list = [], credits = {}, works = {};
// GitHub usernames ignore capitals, so the same person always lands on one line.
const credit = (user, place, kind) => { const u = (credits[user.toLowerCase()] ??= { user, places: {} }), p = (u.places[place] ??= {}); p[kind] = (p[kind] ?? 0) + 1; return p; };
/** Every contributed building and where its map is. A building on two maps, such as a bridge tower, looks the same on both. */
const shaped = source.filter(([, folder]) => existsSync(join(folder, "place.json"))).map(([id, folder]) => {
  const { center, reach } = json(join(folder, "place.json")), dir = join(folder, "buildings");
  return { id, center, reach, buildings: existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => json(join(dir, f))) : [] };
});
const spans = json(join(root, "examples/shared-decks.json"));
for (const { places } of spans) {
  if (!Array.isArray(places) || places.length !== 2 || places[0] === places[1] || (!preview && places.some((id) => !shaped.some((s) => s.id === id)))) throw new Error(`Invalid shared deck pair: ${places}`);
}
const touch = (a, b) => { const both = (a.reach + b.reach) / 111320; return Math.abs(a.center[0] - b.center[0]) < both && Math.abs(a.center[1] - b.center[1]) * Math.cos(a.center[0] * Math.PI / 180) < both; };
/** What other maps need to know about a place that lies beside them. A border is sent only where another map is close enough to matter. */
const infoOf = (id, { name, center, reach, preferred }) => ({ id, name, center, reach, ...(isLink(id) && { link: true, preferred }) });
const borderOf = (id, folder, place) => (shaped.some((s) => s.id !== id && !isLink(s.id) && touch(s, place)) && existsSync(join(folder, "border.json")) ? json(join(folder, "border.json")).rings : undefined);
const small = ({ id, name, center, reach, border, link, preferred }) => ({ id, name, center, reach, border, link, preferred });
for (const [id, folder] of source) {
  // A place that is still being built has no place.json yet.
  if (!existsSync(join(folder, "place.json")) || (only && id !== only)) continue;
  const { place, scene: data, files: changed, apart } = wholeOf(folder), target = join(to, id);
  if (place.preferred !== undefined && (!isLink(id) || !validOutline(place.preferred, place.center))) throw new Error(`${id} can only use preferred on a link with a simple outline of [latitude, longitude] points`);
  if (preview && place.id !== id) throw new Error(`Expected Bay preview place ${id}, found ${place.id}`);
  cpSync(folder, target, { recursive: true, filter: (f) => (place.borderLine && f === join(folder, "border.json")) || !/\/(buildings|businesses|bridges|models|extras|[^/]+\.ktx2|about\.json|border\.json|walls\.json|solar-areas\.json|power-scan\.json|turbine-permits\.json|traffic-counts\.json|lamp-heights\.json|charging-spots\.json|past-years\.json|fronts\.json|flood|flood\.json|SOURCES\.md|LESSONS\.md)$/.test(f) });
  const read = (kind) => (existsSync(join(folder, kind)) ? readdirSync(join(folder, kind)).filter((f) => f.endsWith(".json")).map((f) => json(join(folder, kind, f))) : []);
  // What each contributed file is called, so a pull request's certificate can name what it changed.
  for (const kind of ["buildings", "bridges", "businesses", "models"]) if (existsSync(join(folder, kind))) for (const f of readdirSync(join(folder, kind)).filter((f) => f.endsWith(".json"))) { const x = json(join(folder, kind, f)); works[`${place.id}/${kind}/${f.slice(0, -5)}`] = { name: x.name, id: kind === "models" ? x.building : x.id ?? f, size: x.faces?.reduce((n, q) => n + q.length, 0) ?? x.sections?.length ?? 0 }; }
  const edits = { buildings: Object.fromEntries(read("buildings").map((b) => [b.id, b])), businesses: read("businesses") };
  const own = Object.keys(edits.buildings).length;
  for (const [name, made] of Object.entries(changed)) writeFileSync(join(target, name), made);
  // Draw and drive on the same road in both the squares and the whole-map fallback.
  const other = shareDecks(id, data, flatten(place.center), spans, zeroOf(data.hills, place)) || apart || Boolean(data.fronts), scene = other ? JSON.stringify(data) : readFileSync(join(folder, "scene.json"));
  if (other) writeFileSync(join(target, "scene.json"), scene);
  const near = shaped.filter((s) => s.id !== id && s.buildings.length && touch(s, place)).flatMap((s) => s.buildings);
  if (near.length) {
    const here = new Set([...data.buildings.map((b) => b[0]), ...(data.parts ?? []).map((p) => p[9])]);
    for (const b of near) if (here.has(b.id)) edits.buildings[b.id] ??= b;
  }
  writeFileSync(join(target, "edits.json"), JSON.stringify(edits));
  // The map already has their shapes in its squares, so it loads the facts alone.
  writeFileSync(join(target, "edits-light.json"), JSON.stringify({ ...edits, buildings: Object.fromEntries(Object.entries(edits.buildings).map(([k, { sections, ...b }]) => [k, b])) }));
  // A road through a hill, or a square below the street: latitude, longitude and meters above the sea at each corner.
  if ((place.tunnels || place.pits) && !preview) {
    const [lat, lon] = place.center, low = zeroOf(data.hills, place), spot = ([a, b, up]) => [(b - lon) * 111320 * Math.cos(lat * Math.PI / 180), (lat - a) * 111320, ...(up === undefined ? [] : [up - low])].map((v) => Math.round(v * 1000) / 1000);
    if (place.pits) data.hills.pits = place.pits.map(({ edge, floor }) => ({ edge: edge.map(spot), floor: floor.map((f) => f.map(spot)) }));
    // The map's own file has them now, so the first file stays small.
    delete place.pits;
    if (place.tunnels) data.hills.tunnels = place.tunnels.map(({ from, to, ...rest }) => ({ from: spot(from), to: spot(to), ...rest }));
  }
  // The map in squares, so the first view opens before the rest arrives.
  const facts = existsSync(join(folder, "facts.json")) ? json(join(folder, "facts.json")) : {};
  const stream = preview || STREAMED.has(place.id);
  const drawn = applyEdits(data, edits, place.center);
  const { base, spots, rows, details } = cut(drawn, place.center, STYLES[place.style]?.tiles, (id) => howKnown(id, facts, edits), stream, keep);
  // The smallest pieces of detailed houses wait until the first view is up.
  const later = [];
  if (!stream) for (const [key, own] of rows) {
    // Real windows wait until someone comes close.
    if (own.f) { later.push([`${key}-windows`, JSON.stringify(own.f)]); own.w = true; own.f = undefined; }
    const { big, small } = smallOnes(own.p, new Set((own.x ?? []).map(([group]) => group)));
    if (small.length) { Object.assign(own, { p: big, s: true }); later.push([`${key}-small`, JSON.stringify({ b: [], p: small, t: [] })]); }
  }
  const baseText = JSON.stringify(base), hash = createHash("sha256");
  // Pages still open from before a new version read `base`. Everyone else reads the smaller copy.
  const files = [["base", baseText], ...(stream ? [] : [["base-packed", JSON.stringify(pack(base, Boolean(place.draws)))]]), ...spots.flatMap((spot) => {
    const text = JSON.stringify(rows.get(spot.key));
    if (stream) { spot.integrity = integrity(text); return [[spot.key, text]]; }
    // Pages still open from before a new version read the first file. The second is kept only where it is clearly smaller.
    const less = JSON.stringify(packRows(rows.get(spot.key)));
    if (less.length > text.length - 4000) return [[spot.key, text]];
    spot.tight = true;
    return [[spot.key, text], [`${spot.key}-tight`, less]];
  // Every section of a very detailed building, for people who come close.
  }), ...[...details].map(([id, parts]) => [id, JSON.stringify(parts)]), ...later];
  for (const [name, text] of files) hash.update(name).update(text);
  // The folder is named after what is in it, so browsers can keep the files for good.
  const made = hash.digest("hex").slice(0, 12), into = join(target, "squares", made);
  mkdirSync(into, { recursive: true });
  for (const [name, text] of files) writeFileSync(join(into, `${name}.json`), text);
  // Tiny photos to look at while the real ones load.
  if (place.photos) await Promise.all(["near", "mid", "far"].map((n) => sharp(join(folder, `${n}-small.webp`)).resize(512).webp({ quality: 60 }).toFile(join(target, `${n}-first.webp`))));
  // The map needs only the names and heights of a park's sights.
  if (existsSync(join(folder, "sights.json"))) writeFileSync(join(target, "sights.json"), JSON.stringify({ sights: Object.fromEntries(Object.entries(json(join(folder, "sights.json")).sights).map(([k, { kind, name, at, height, elevation, names }]) => [k, { kind, name, at, height, elevation, names }])) }));
  // On the site, trees and photos still load whole. By tiles, Philadelphia lost its distant woods and sharp ground.
  const scenery = preview ? await prepareScenery(target, existsSync(join(target, "trees.bin")) ? readFileSync(join(target, "trees.bin")) : null,
    place.photos ? PHOTO_BANDS.map((n) => join(folder, `${n}.webp`)) : null) : undefined;
  const squares = { made, spots, ...(!stream && { packed: true }), ...(stream && { stream, baseIntegrity: integrity(baseText), sceneIntegrity: integrity(scene), scenery }) };
  // The sharp ground and the old maps and photos are too large for the repository. `npm run ground` and `npm run past` make them, and without them the place keeps its ordinary photos.
  const unpack = (kind) => {
    const from = join(process.env.OPENCITIES_CACHE ?? join(root, ".cache"), kind, id), made = existsSync(from) ? readdirSync(from).find((n) => existsSync(join(from, n, "index.json"))) : undefined;
    if (!made) return undefined;
    cpSync(join(from, made), join(target, kind, made), { recursive: true });
    return { made, ...json(join(from, made, "index.json")) };
  };
  const tiles = unpack("ground"), ground = tiles && { made: tiles.made, levels: tiles.levels }, past = ground && unpack("past");
  // The maps of heavy rain get a folder named after their content too.
  const floodIn = () => {
    const { reach, tiles } = json(join(folder, "flood.json")), names = readdirSync(join(folder, "flood")).filter((n) => n.endsWith(".webp")).sort(), hash = createHash("sha256");
    for (const n of names) hash.update(n).update(readFileSync(join(folder, "flood", n)));
    const made = hash.digest("hex").slice(0, 12);
    for (const n of names) cpSync(join(folder, "flood", n), join(target, "flood", made, n));
    return { made, reach, tiles };
  };
  // Pictures of landmarks that a phone leaves packed on its graphics chip. `npm run pack` makes them, and their landmark's file carries them.
  const { files: packed, old } = packedLandmarks(folder);
  for (const [name, bytes] of packed) writeFileSync(join(target, "near", `${name}-astc.bin`), bytes);
  if (old.length) console.log(`${id}: phones get the ordinary picture of ${old.join(", ")}, because the packed one is damaged or older. Run "npm run pack -- places/${id}"`);
  writeFileSync(join(target, "place.json"), JSON.stringify({ ...place, private: undefined, currents: undefined, ...(packed.length && { astc: packed.map(([name]) => name) }), ...(place.draws && { bounds: drawnIn(folder, place).view }), ...(existsSync(join(folder, "christmas.json")) && { merry: true }), landmarks: placeLandmarks(place, drawn, existsSync(join(folder, "sights.json")) ? json(join(folder, "sights.json")).sights : {}), squares, ...(existsSync(join(folder, "rails.json")) && { rails: true }), ...(existsSync(join(folder, "buses.json")) && { buses: true }), ...(existsSync(join(folder, "fields.json")) && { fields: true }), ...(existsSync(join(folder, "turbines.json")) && { turbines: true }), ...(existsSync(join(folder, "power.json")) && { power: true }), ...(existsSync(join(target, "street-things.json")) && { things: true }), ...(existsSync(join(folder, "water.json")) && { water: true }), ...(existsSync(join(folder, "relief.json")) && { finer: true }), ...(existsSync(join(folder, "solar.json")) && { solar: true }), ...(existsSync(join(folder, "flood.json")) && { flood: floodIn() }), ...(existsSync(join(folder, "bore.json")) && { bore: true }), ...(existsSync(join(folder, "traffic.json")) && { traffic: true }), ...(existsSync(join(folder, "trails.json")) && { trails: true }), ...(existsSync(join(folder, "charging.json")) && { charging: true }), ...(ground && existsSync(join(folder, "paving.json")) && { paving: true, ...(existsSync(join(folder, "parking.json")) && { parking: true }) }), ...(existsSync(join(folder, "parked-cars.json")) && { cars: true }), ...(existsSync(join(folder, "strolls.json")) && { strolls: true }), ...(existsSync(join(folder, "bumps.json")) && { bumps: true }), ...(existsSync(join(folder, "sports.json")) && { sports: true }), ...(existsSync(join(folder, "fauna.json")) && { fauna: true }), ...(ground && { ground }), ...(past && { past }) }));
  // The building panel downloads one small piece of what is known, and never the whole file.
  mkdirSync(join(target, "about"), { recursive: true });
  piecesOf(folder).forEach((p, i) => writeFileSync(join(target, "about", `${i}.json`), JSON.stringify(p)));
  const areaInfo = infoOf(id, place);
  if (preview) { areas.push({ ...areaInfo, spots: spots.length }); continue; }
  const border = borderOf(id, folder, place);
  areas.push({ ...areaInfo, names: place.names, ...(place.walk && { start: place.walk.at }), ...(border && { border }) });
  if (isLink(id)) continue;
  for (const who of place.maintainers ?? []) credit(who, place.id, "added");
  for (const kind of ["buildings", "bridges", "businesses"]) for (const x of read(kind)) {
    const p = credit(x.by, place.id, kind), sections = x.sections?.length ?? 0;
    // The building they shaped in the most detail is named on their certificate.
    if (kind === "buildings" && sections > (p.best?.sections ?? 0)) p.best = { id: x.id, name: x.name, sections };
  }
  // A landmark's 3D model counts as a building someone shaped. The most detailed one is named on their certificate.
  for (const m of read("models")) { const p = credit(m.by, place.id, "buildings"), sections = m.faces.reduce((n, f) => n + f.length, 0); if (sections > (p.best?.sections ?? 0)) p.best = { id: m.building, name: m.name, sections }; }
  list.push({ id: place.id, name: place.name, region: place.region, country: place.country, names: place.names, kind: place.kind, picture: existsSync(join(folder, "preview-small.webp")), center: place.center, added: place.added, buildings: place.counts?.drawn ?? null, edits: own + edits.businesses.length });
}
const first = ["us/new-york", "us/chicago", "us/san-francisco", "us/washington", "us/scottsdale"], rank = (p) => { const i = first.indexOf(p.id); return i < 0 ? 99 : i; };
if (only) {
  // The places beside this one are read here, so one place needs none of the others to be prepared first.
  const beside = source.filter(([id, folder]) => id !== only && existsSync(join(folder, "place.json"))).map(([id, folder]) => [id, folder, json(join(folder, "place.json"))]).filter(([, , place]) => touch(place, areas[0])), file = join(to, only, "place.json");
  if (beside.length) writeFileSync(file, JSON.stringify({ ...json(file), beside: beside.map(([id, folder, place]) => small({ ...infoOf(id, place), border: borderOf(id, folder, place) })), border: areas[0].border, link: areas[0].link }));
} else if (!preview) {
  list.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  writeFileSync(join(to, "index.json"), JSON.stringify(list));
  // Where every map is and how far it reaches, so roaming can go on into the next one.
  writeFileSync(join(to, "regions.json"), JSON.stringify(areas));
  // Each map also knows the ones right next to it, so the view goes on into them.
  for (const own of areas) {
    const beside = areas.filter((a) => a !== own && touch(a, own));
    if (!beside.length) continue;
    const file = join(to, own.id, "place.json");
    writeFileSync(file, JSON.stringify({ ...json(file), beside: beside.map(small), border: own.border, link: own.link }));
  }
  writeFileSync(join(to, "credits.json"), JSON.stringify(Object.values(credits)));
  writeFileSync(join(to, "works.json"), JSON.stringify(works));
  await sendMaps(to, source.map(([id]) => id).filter((id) => existsSync(join(to, id, "place.json"))));
}
// Walking is in files of its own, so a site that only shows a map never downloads it.
if (!preview) rmSync(join(output, "viewer"), { recursive: true, force: true });
// Every built file carries the license notice, so it stays with copies.
const banner = { js: `/*! OpenCities, https://opencities.dev | MIT License, (c) 2026 William Zhu and OpenCities contributors: https://github.com/william-wei-zhu/opencities/blob/main/LICENSE | City data: ODbL, visible credit required: https://github.com/william-wei-zhu/opencities/blob/main/ATTRIBUTION.md */` };
const entryPoints = { opencities: join(root, "packages/opencities/src/engine/index.ts"), ...(preview && { trip: join(example, "trip.mjs") }) };
await build({ entryPoints, bundle: true, splitting: true, minify: true, format: "esm", target: "es2022", outdir: output, chunkNames: "viewer/[name]-[hash]", assetNames: "viewer/[name]-[hash]", plugins: [helperBundle], banner, logLevel: "warning" });
if (preview) {
  // A 502 on a static dependency otherwise strands the car before Retry exists.
  // Bundle the driving example independently. Its map squares still stream.
  await build({ entryPoints: { drive: join(example, "drive.mjs") }, bundle: true, minify: true,
    format: "esm", target: "es2022", outdir: output, banner, logLevel: "warning" });
  for (const file of ["index.html", "drive.html"]) cpSync(join(example, file), join(output, file));
  cpSync(join(site, "public/drive/car.bin"), join(output, "car.bin"));
  const { writeProfile } = await import("../../examples/bay/profile.mjs");
  await writeProfile(output);
  writeFileSync(join(output, "region.json"), JSON.stringify({ areas, route }));
  console.log(`${areas.length} Bay preview areas ready in ${output}`);
} else console.log(`${list.length} places ready`);
