// Works out when the squares, outdoor tables and playgrounds of Oelde have sun, and writes sonnenplaetze.json. Run it again after a change to houses, models, trees or the ground beside one of them. It takes about half a minute.
//   node eigene-seite/sonnenplaetze.mjs               the same spots as before, with the houses and trees of today
//   node eigene-seite/sonnenplaetze.mjs <answer.json>  reads the spots again too, from the answer of an Overpass server to this question:
//     [out:json][timeout:60];area["boundary"="administrative"]["name"="Oelde"]["admin_level"="8"]->.a;(nwr(area.a)["outdoor_seating"="yes"];nwr(area.a)["place"="square"];way(area.a)["highway"="pedestrian"]["area"="yes"];nwr(area.a)["leisure"="playground"];nwr(area.a)["amenity"="marketplace"];);out tags geom;
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { wholeOf } from "../packages/opencities/src/builder/apart.mjs";
import { away, boxOf, inside, METERS, metersFrom, middle, squareMeters } from "../packages/opencities/src/builder/geo.mjs";
import { clipBox } from "../packages/opencities/src/builder/shapes.mjs";
import { drawnRoofs } from "../packages/opencities/src/builder/solar.mjs";
import { crownAt, spanIn } from "../packages/opencities/src/engine/closer.ts";
import { groundOf } from "../packages/opencities/src/engine/hills.ts";
import { cornersOf } from "../packages/opencities/src/engine/pick.ts";
import { nameOf } from "../packages/opencities/src/engine/trees.ts";
import { shapeIn, tallOf } from "../packages/opencities/src/engine/tree-shapes.mjs";
import { corrected } from "./korrigieren.mjs";
import { pack } from "./seite/raster.js";
import { BANDS, EACH, HIGHEST, PARTS, WAYS } from "./seite/sonnenplaetze.js";

const here = dirname(fileURLToPath(import.meta.url)), FILE = join(here, "sonnenplaetze.json"), FOLDER = join(here, "../places/de/oelde");
const json = (file) => JSON.parse(readFileSync(file, "utf8")), RAD = Math.PI / 180;

/** How high above the ground the sun is looked for, in meters: about the face of someone who sits. */
const EYE = 1.2;
/** How many points of a spot are looked at, and how far apart they are at least, in meters. */
const MANY = 12, APART = 2;
/** How far away houses and trees still count, in meters. From farther away, they only hide a sun that is too low to count, see `LOW` in seite/sonnenplaetze.js. */
const FAR = 320, WOODS = 160;
/** The map only knows where the door of a place to eat is. So the spot is this wide and lies before the house, toward the street. */
const TABLES = 5;

/** The squares by their number on OpenStreetMap, which has no names for some of them. `only` keeps the part of a larger area within these edges: south, west, north, east. */
const SQUARES = {
  116966762: [
    { id: "marktplatz", name: "Marktplatz", only: [51.82543, 8.14, 51.82596, 8.14371] },
    { id: "lange-strasse", name: "Fußgängerzone Lange Straße", only: [51.823, 8.14, 51.82535, 8.15] },
  ],
  37421699: [{ id: "johenning", name: "Hermann-Johenning-Platz" }],
  85446885: [{ id: "bahnhof", name: "Platz am Bahnhof" }],
  984733064: [{ id: "markt-stromberg", name: "Marktplatz Stromberg" }],
  42772663: [{ id: "burgplatz", name: "Burgplatz Stromberg" }],
  615649225: [{ id: "suenninghausen", name: "Dorfplatz Sünninghausen" }],
};

/** The spots that the map names: squares from the list above, places to eat with tables outside, and the playgrounds that the search knows too. */
function spotsIn({ elements }, { orte }, center) {
  const to = metersFrom(center), ringOf = (e) => e.geometry?.slice(0, -1).map((p) => [p.lat, p.lon]);
  /** A relation has no outline of its own here, only the box around it. */
  const spotOf = (e) => (e.geometry ? middle(ringOf(e)) : e.bounds ? [(e.bounds.minlat + e.bounds.maxlat) / 2, (e.bounds.minlon + e.bounds.maxlon) / 2] : [e.lat, e.lon]), grounds = orte.filter(([, kind]) => kind === "Spielplatz");
  /** The playground of the search within 25 m. */
  const known = (at) => { const [x, y] = to(at), [far, ground] = grounds.reduce((best, o) => { const [a, b] = to([o[2], o[3]]), d = Math.hypot(a - x, b - y); return d < best[0] ? [d, o] : best; }, [Infinity]); return far < 25 ? ground : null; };
  const squares = Object.entries(SQUARES).flatMap(([id, parts]) => { const e = elements.find((x) => x.type === "way" && x.id === Number(id)); if (!e) throw new Error(`OpenStreetMap has no square ${id} any more.`); return parts.map(({ only, ...s }) => ({ ...s, kind: "platz", ring: only ? clipBox(ringOf(e), only) : ringOf(e) })); });
  const tables = elements.filter((e) => e.tags.outdoor_seating === "yes" && e.tags.name).map((e) => ({ id: `t${e.id}`, name: e.tags.name, kind: "tische", door: spotOf(e) }));
  const play = elements.filter((e) => e.tags.leisure === "playground").flatMap((e) => { const at = spotOf(e), ort = known(at); return ort ? [{ id: `s${e.id}`, name: ort[0], kind: "spiel", ...(ort[5]?.info && { info: ort[5].info }), ...(e.geometry ? { ring: ringOf(e) } : { door: at }) }] : []; });
  // One place may be drawn twice, such as a roundabout on a playground. The largest outline is the whole of it.
  const size = ({ ring }) => (ring ? Math.abs(squareMeters(ring.map(to))) : 0), largest = play.toSorted((a, b) => size(b) - size(a));
  return [...squares, ...tables, ...play.filter((s) => largest.find((o) => o.name === s.name) === s)];
}

/** A place to eat as korrekturen.json has it: under its right name and with its last day, or null when it is gone. Its `id` leaves out which kind of thing it is on OpenStreetMap. */
export const rightOf = ({ until: _, ...s }) => (s.kind === "tische" ? ["n", "w", "r"].reduce((now, type) => { const right = now && corrected(type + s.id.slice(1), now.name); return right && { ...now, name: right.name, ...(right.until && { until: right.until }) }; }, s) : s);

/** How high things stand over the map's zero, looked up once for each square meter: the ground with the houses and 3D models on it. The few domes of the map are knobs on larger roofs, and are left out. */
function surfaceOf() {
  const { scene, hills, roof, center } = drawnRoofs(FOLDER), ground = groundOf(hills), known = new Map();
  const key = (x, y) => Math.floor(x) * 65536 + Math.floor(y), models = new Map();
  // People walk in under what is open, such as a bridge or a climbing frame, and so does the sun.
  for (const m of scene.models ?? []) if (!m.open) {
    const { points, ups } = cornersOf(m);
    for (const [, , ...c] of m.faces) for (let i = 0; i < c.length; i += 3) {
      const [a, b, d] = [0, 1, 2].map((k) => points[c[i + k]]), [ha, hb, hd] = [0, 1, 2].map((k) => ups[c[i + k]]), area = (b.x - a.x) * (d.y - a.y) - (d.x - a.x) * (b.y - a.y);
      if (Math.abs(area) < 1e-6) continue;
      const [x0, y0, x1, y1] = boxOf([a, b, d].map((p) => [p.x, p.y])).map(Math.floor);
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
        const px = x + 0.5, py = y + 0.5, v = ((px - a.x) * (d.y - a.y) - (d.x - a.x) * (py - a.y)) / area, w = ((b.x - a.x) * (py - a.y) - (px - a.x) * (b.y - a.y)) / area;
        if (v < 0 || w < 0 || v + w > 1) continue;
        const up = ha + (hb - ha) * v + (hd - ha) * w, k = key(x, y);
        if (up > (models.get(k) ?? -Infinity)) models.set(k, up);
      }
    }
  }
  const over = (x, y) => {
    const k = key(x, y), old = known.get(k);
    if (old !== undefined) return old;
    const px = Math.floor(x) + 0.5, py = Math.floor(y) + 0.5, face = roof(px, py);
    const up = Math.max(ground(px, -py), face ? face.up + face.east * px + face.north * py : -Infinity, models.get(k) ?? -Infinity);
    known.set(k, up);
    return up;
  };
  return { over, ground, center };
}

/** The crowns of the trees within `WOODS` of a spot. `bare` ones let the sun through in winter. */
function crownsOf(ground) {
  const own = wholeOf(FOLDER).files["trees.bin"] ?? readFileSync(join(FOLDER, "trees.bin")), trees = new Int16Array(own.buffer.slice(own.byteOffset, own.byteOffset + own.length));
  return ([x, y], within) => { const found = []; for (let i = 0; i < trees.length; i += 3) if (trees[i + 2] && Math.abs(trees[i] / 2 - x) < within && Math.abs(trees[i + 1] / 2 - y) < within) found.push({ ...crownAt(trees, i, ground), bare: nameOf(shapeIn(trees[i + 2]), tallOf(trees[i + 2])) !== null }); return found; };
}

/** What hides the sun from one point, in `WAYS` directions of the compass from the north on: up to how many degrees houses, hills and evergreens reach, and in which bands above the horizon the leaves of other trees are, as bits. */
function viewFrom([x, y], { over, ground }, crowns) {
  const up = ground(x, -y) + EYE, near = crowns.map((c) => ({ c, far: Math.hypot(c.x - x, c.z + y), at: Math.atan2(c.x - x, -c.z - y) }));
  return Array.from({ length: WAYS }, (_, i) => {
    const way = (i * 2 * Math.PI) / WAYS, [east, north] = [Math.sin(way), Math.cos(way)];
    let steep = 0;
    for (let d = 1; d < FAR; d += d < 60 ? 1 : 2) steep = Math.max(steep, (over(x + east * d, y + north * d) - up) / d);
    let wall = Math.ceil(Math.atan(steep) / RAD);
    const leaves = Array(PARTS - 1).fill(0);
    const met = near.filter(({ c, far, at }) => far < c.wide || (Math.cos(at - way) > 0 && Math.abs(Math.sin(at - way)) * far < c.wide));
    for (let band = 0; met.length && band < BANDS; band++) {
      const degrees = ((band + 0.5) * HIGHEST) / BANDS, flat = Math.cos(degrees * RAD), ray = { x: east * flat, y: Math.sin(degrees * RAD), z: -north * flat };
      for (const { c } of met) if ((spanIn({ x, y: up, z: -y }, ray, c)?.[1] ?? 0) > 0) { if (c.bare) leaves[Math.floor(band / EACH)] |= 1 << band % EACH; else wall = Math.max(wall, Math.round(degrees)); }
    }
    return [Math.min(HIGHEST - 1, wall), ...leaves];
  }).flat();
}

/** Points all over a spot where someone can stand, spread evenly. */
function pointsIn(ring, { over, ground }) {
  const [x0, y0, x1, y1] = boxOf(ring), step = Math.max(APART, Math.sqrt(Math.abs(squareMeters(ring)) / (MANY * 4))), all = [];
  for (let x = x0 + step / 2; x < x1; x += step) for (let y = y0 + step / 2; y < y1; y += step) if (inside([x, y], ring) && over(x, y) < ground(x, -y) + 0.8) all.push([x, y]);
  if (all.length <= MANY) return all;
  // Each next one is the one that is farthest from those before.
  const chosen = [all[0]];
  while (chosen.length < MANY) chosen.push(all.reduce((best, p) => { const far = Math.min(...chosen.map((c) => Math.hypot(c[0] - p[0], c[1] - p[1]))); return far > best[0] ? [far, p] : best; }, [-1, null])[1]);
  return chosen;
}

/** A small circle before the house of a door, on the side of the nearest street, or null when nothing around it is free. */
function before(door, streets, { over, ground }) {
  const free = (x, y) => Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4).every((a) => over(x + Math.sin(a) * TABLES * 0.6, y + Math.cos(a) * TABLES * 0.6) < ground(x, -y) + 1);
  const near = streets.filter((part) => away(door, part) < 120), toStreet = (at) => near.reduce((least, part) => Math.min(least, away(at, part)), Infinity);
  let best = null, cost = Infinity;
  for (let x = -40; x <= 40; x++) for (let y = -40; y <= 40; y++) { const at = [door[0] + x, door[1] + y], far = Math.hypot(x, y); if (far >= cost || !free(...at)) continue; const c = far + toStreet(at) * 0.5; if (c < cost) { cost = c; best = at; } }
  return best && Array.from({ length: 10 }, (_, i) => [best[0] + Math.sin((i * Math.PI) / 5) * TABLES, best[1] + Math.cos((i * Math.PI) / 5) * TABLES]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const surface = surfaceOf(), { ground, center } = surface, to = metersFrom(center), wide = METERS * Math.cos(center[0] * RAD), crowns = crownsOf(ground), answer = process.argv[2] && json(process.argv[2]);
  if (!answer && !existsSync(FILE)) throw new Error("There are no spots yet. Name the file with the answer of an Overpass server.");
  const back = (ring) => ring.map(([x, y]) => [center[0] + y / METERS, center[1] + x / wide].map((v) => Number(v.toFixed(6))));
  const old = answer ? null : json(FILE), spots = (old?.spots ?? spotsIn(answer, json(join(here, "orte.json")), center)).flatMap((s) => rightOf(s) ?? []);
  const streets = json(join(FOLDER, "scene.json")).roads.flatMap((r) => { const flat = r.slice(-((r.length >> 1) * 2)).map((v) => v / 2), out = []; for (let i = 2; i < flat.length; i += 2) out.push([flat.slice(i - 2, i), flat.slice(i, i + 2)]); return out; });
  const done = spots.flatMap(({ sky: _, door, ring, ...s }) => {
    // The same corners as in the file, so that another run finds the same points.
    const gone = () => { console.log(`${s.name} has no room under the open sky, so it is left out.`); return []; }, circle = ring ? null : before(to(door), streets, surface);
    if (!ring && !circle) return gone();
    const own = ring ?? back(circle), flat = own.map(to), points = pointsIn(flat, surface), trees = crowns(flat[0], WOODS + Math.max(...flat.map(([x, y]) => Math.hypot(x - flat[0][0], y - flat[0][1]))));
    if (!points.length) return gone();
    return [{ ...s, ring: own, sky: pack(points.flatMap((p) => viewFrom(p, surface, trees))) }];
  });
  const head = { source: "OpenStreetMap contributors", license: "ODbL", read: old?.read ?? answer.osm3s.timestamp_osm_base.slice(0, 10), spots: "SPOTS" };
  writeFileSync(FILE, JSON.stringify(head, null, 1).replace('"SPOTS"', () => `[\n${done.map((s) => JSON.stringify(s)).join(",\n")}\n]`) + "\n");
  console.log(`${done.length} spots, ${done.reduce((n, s) => n + s.sky.length / WAYS / PARTS, 0)} points.`);
}
