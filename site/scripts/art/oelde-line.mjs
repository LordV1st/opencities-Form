// The railway through Oelde as a net of points: where its tracks run, and how high. oelde-line-ground.mjs and oelde-rails.mjs both start from it.
// The tracks are OpenStreetMap's, read from the same .osm.pbf extract as the city. Their heights come from the state's open ground model (Geobasis NRW, DGM1, a height every meter), through Mapterhorn.
import { existsSync, readFileSync } from "node:fs";
import sharp from "sharp";
import { readExtract } from "../../../packages/opencities/src/builder/extract.mjs";
import { getBytes } from "../../../packages/opencities/src/builder/net.mjs";
import { groundOf as readerOf } from "../../../packages/opencities/src/builder/portugal.mjs";

const { abs, asinh, ceil, cos, floor, hypot, max, min, PI, tan } = Math;
export { hypot };
export const median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
export const FOLDER = new URL("../../../places/de/oelde/", import.meta.url).pathname, SCENE = `${FOLDER}scene.json`, scene = JSON.parse(readFileSync(SCENE, "utf8"));
export const CENTER = [51.8256, 8.1443], KY = 111320, KX = KY * cos((CENTER[0] * PI) / 180);
const REACH = 6290;
const EXTRACT = new URL("../../../.cache/oelde/oelde.osm.pbf", import.meta.url).pathname, STEP = 10, ZOOM = 16;
export const flat = ({ lat, lon }) => [(lon - CENTER[1]) * KX, (lat - CENTER[0]) * KY];
/** How far a spot is from a straight piece, and how far along that lies, from 0 to 1. */
export const segment = ([x, y], [a, b], [c, d]) => { const t = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1))); return [hypot(x - a - (c - a) * t, y - b - (d - b) * t), t]; };
export const inside = (p, [x, y]) => { let is = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) is = !is; return is; };

// 1. The map.
if (!existsSync(EXTRACT)) throw new Error("This needs .cache/oelde/oelde.osm.pbf, the extract that the city was built from.");
const [elements] = readExtract(EXTRACT, [['way["railway"]', 'node["railway"]', 'way["highway"]', 'relation["railway"]', 'way["building"="roof"]', 'way["man_made"="bridge"]']], [51.768, 8.052, 51.883, 8.237]);
/** Everything from the map, as a list and by ids such as w123. */
export const osm = elements, byId = new Map(elements.map((e) => [`${e.type[0]}${e.id}`, e]));

// 2. The ground, meters above the map's zero.
const tiles = new Map(), tileAt = (x, y) => tiles.get(`${x},${y}`), read = readerOf(tileAt, ZOOM);
const pixel = ([x, y]) => { const n = 2 ** ZOOM, lat = ((CENTER[0] + y / KY) * PI) / 180; return [floor(((CENTER[1] + x / KX + 180) / 360) * n), floor(((1 - asinh(tan(lat)) / PI) / 2) * n)]; };
export async function readTiles(line, wide) {
  const wanted = new Set();
  for (const [x, y] of line) for (const i of [-wide, 0, wide]) for (const j of [-wide, 0, wide]) wanted.add(pixel([x + i, y + j]).join("/"));
  const list = [...wanted];
  await Promise.all(Array.from({ length: 8 }, async () => { for (let t; (t = list.pop()); ) tiles.set(t.replace("/", ","), await sharp(await getBytes(`https://tiles.mapterhorn.com/${ZOOM}/${t}.webp`)).removeAlpha().raw().toBuffer()); }));
}
export const survey = (x, y) => read(CENTER[0] + y / KY, CENTER[1] + x / KX) - scene.hills.low;

// 3. The net. Tracks meet at the points they share on the map.
export const nodes = [], links = [];
/** Pieces of track by squares, so that `tracksBy` finds those close to a spot. */
const near = new Map(), CELL = 40;
const mark = (l) => { const [A, B] = [nodes[l.a], nodes[l.b]], k = `${floor((A.x + B.x) / 2 / CELL)},${floor((A.y + B.y) / 2 / CELL)}`; if (!near.has(k)) near.set(k, []); near.get(k).push(l); };
const known = new Map(), nodeAt = (p, id) => { if (id !== undefined && known.has(id)) return known.get(id); const n = nodes.push({ x: p[0], y: p[1], links: [], id }) - 1; if (id !== undefined) known.set(id, n); return n; };
/** Adds a track of the map to the net, in pieces of about 10 m. `mine` says for the two ends of each stretch whether it belongs here. */
export function lay(w, mine) {
  const line = w.geometry.map(flat), used = w.tags.railway === "rail";
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]];
    if (!mine(a, b)) continue;
    const n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / STEP));
    for (let k = 0, last = nodeAt(a, w.nodes[i]); k < n; k++) {
      const u = (k + 1) / n, next = k + 1 === n ? nodeAt(b, w.nodes[i + 1]) : nodeAt([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
      const l = { a: last, b: next, long: hypot(nodes[next].x - nodes[last].x, nodes[next].y - nodes[last].y), bridge: Boolean(w.tags.bridge), main: w.tags.usage === "main", wired: w.tags.electrified === "contact_line", used, way: w.id, ref: w.tags.ref, track: w.tags["railway:track_ref"], dir: w.tags["railway:preferred_direction"], service: w.tags.service };
      nodes[last].links.push(links.length); nodes[next].links.push(links.length); links.push(l); mark(l); last = next;
    }
  }
}
export const within = (reach) => (...spots) => spots.every(([x, y]) => max(abs(x), abs(y)) <= reach);
/** Whether all of these spots lie in the part of the map whose ground was made for the tracks. */
export const inCore = within(REACH);
for (const w of osm.filter((e) => e.type === "way" && ["rail", "disused"].includes(e.tags.railway))) lay(w, inCore);
await readTiles(nodes.map((n) => [n.x, n.y]), 150);
/** The top of the rails stands this much above the survey, which sees the stones between them. */
const RAIL = 0.18;
/** How high the rails are at a spot, by the survey. */
export const railBy = (x, y) => median([[0, 0], [0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]].map(([i, j]) => survey(x + i, y + j))) + RAIL;
for (const n of nodes) {
  n.goal = railBy(n.x, n.y); n.bridge = n.links.some((l) => links[l].bridge); n.weight = n.bridge ? 0 : 1; n.up = n.goal;
}
const other = (n, l) => nodes[links[l].a] === n ? nodes[links[l].b] : nodes[links[l].a];
/** Evens out the heights of some points, each held to its `goal` by its `weight` and never below its `least`. */
export const smooth = (times, stiff, list = nodes) => { for (let k = 0; k < times; k++) for (let i = 0; i < list.length; i++) { const n = list[k % 2 ? list.length - 1 - i : i]; let sum = n.goal * n.weight, all = n.weight; for (const l of n.links) { const w = (stiff * STEP) / max(links[l].long, 1); sum += other(n, l).up * w; all += w; } n.up = max(n.least ?? -Infinity, sum / all); } };
smooth(300, 4);
// The survey also shows the ground under bridges that the map doesn't tag. Such a dip doesn't count, and neither does the smear beside a bridge.
for (let round = 0; round < 3; round++) { for (const n of nodes) n.weight = n.bridge || abs(n.goal - n.up) > 0.45 ? 0 : 1; smooth(300, 4); }

/** The tracks close to a spot. */
export function* tracksBy(x, y) { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) yield* near.get(`${floor(x / CELL) + i},${floor(y / CELL) + j}`) ?? []; }
/** The nearest track: how far it is, how high its rails are there, and which piece it is. */
export function nearest(x, y, which = () => true) {
  let best = { d: Infinity };
  for (const l of tracksBy(x, y)) { if (!which(l)) continue; const A = nodes[l.a], B = nodes[l.b], [d, t] = segment([x, y], [A.x, A.y], [B.x, B.y]); if (d < best.d) best = { d, up: A.up + (B.up - A.up) * t, link: l, t }; }
  return best;
}
/** The platforms, by their ids on the map, with the holes for stairs and lifts. Meters from the city's middle. */
export const PLATFORMS = { "2/4": 7093114, "5": 7093115 };
export const ringOf = (g) => { const r = g.map(flat); return hypot(r[0][0] - r.at(-1)[0], r[0][1] - r.at(-1)[1]) < 0.01 ? r.slice(0, -1) : r; };
/** The outlines or the holes of a relation on the map, put together from its ways. */
export const ringsOf = (e, role) => { const parts = e.members.filter((m) => m.geometry && (m.role === role)).map((m) => [...m.geometry]), done = []; while (parts.length) { let r = parts.pop(); const same = (a, b) => abs(a.lat - b.lat) + abs(a.lon - b.lon) < 1e-7; for (let more = true; more && !same(r[0], r.at(-1)); ) { more = false; for (let i = 0; i < parts.length; i++) { const p = same(parts[i][0], r.at(-1)) ? parts[i] : same(parts[i].at(-1), r.at(-1)) ? parts[i].reverse() : null; if (p) { r = r.concat(p.slice(1)); parts.splice(i, 1); more = true; break; } } } done.push(ringOf(r)); } return done; };
export const platforms = Object.entries(PLATFORMS).map(([name, id]) => { const e = byId.get(`r${id}`); return { name, outer: ringsOf(e, "outer")[0], holes: ringsOf(e, "inner") }; });
/** The platform for trains that only an emergency would stop at now. */
export const OLD_PLATFORM = ringOf(byId.get("w1067671349").geometry);

// 4. The station's passage under the tracks: straight from the station building to the northern exit, with a flight of stairs up to each platform.
/** `at` turns meters along the passage from its southern end, and meters to the right of it, into a spot. */
const [PA, PB] = [[-83.3, 369.6], [-97.3, 424.2]], LONG = hypot(PB[0] - PA[0], PB[1] - PA[1]), along = [(PB[0] - PA[0]) / LONG, (PB[1] - PA[1]) / LONG];
export const PASSAGE = { long: LONG, half: 2.25, floor: 25.9, at: (t, right = 0) => [PA[0] + along[0] * t + along[1] * right, PA[1] + along[1] * t - along[0] * right], to: ([x, y]) => [(x - PA[0]) * along[0] + (y - PA[1]) * along[1], (x - PA[0]) * along[1] - (y - PA[1]) * along[0]] };
/** The hall of the station building, where the passage ends: how far along the passage it begins and ends, how far it reaches to the right, and how high its floor is at the entrance. */
export const HALL = { from: -9.9, to: -15.35, right: 8.95, floor: 26.2 };
/** Each flight: how far along the passage it starts, how long it is, and half its width. They go up to the left, seen from the south. */
const flight = (name, foot, top) => { const t = (foot[0] - PA[0]) * along[0] + (foot[1] - PA[1]) * along[1], left = (p) => -((p[0] - PA[0]) * along[1] - (p[1] - PA[1]) * along[0]); return { name, t, from: PASSAGE.half, to: left(top), half: 1.2 }; };
export const FLIGHTS = [flight("2/4", [-94.6, 396.1], [-103.5, 393.9]), flight("5", [-98.6, 411.5], [-107.6, 409.15])];
/** How far the edge of a platform stands over the rails. */
export const PLATFORM = 0.76;
export const platformUp = (x, y) => nearest(x, y, (l) => l.main).up + PLATFORM;

/** Bridges that carry a road over the tracks, by their way on the map: how wide the bridge is. The widths are OpenStreetMap's or read from the aerial photo. */
export const OVER = { 28172624: 5.5, 241925457: 5.5, 174170277: 6, 64591077: 10.5 };
