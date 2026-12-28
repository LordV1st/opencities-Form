// The railways in the land around Oelde, where the map has only ground and a photo: the main line on to Neubeckum and Rheda, the line from Rheda to Münster past Lette, and the lines around Beckum. Import it to add them to the net of oelde-line.mjs.
// The ground there stays as it is, with a height every 16 m. So rails keep a little above whatever it draws, and no way is opened under a bridge.
import { existsSync } from "node:fs";
import { readExtract } from "../../../packages/opencities/src/builder/extract.mjs";
import { groundIn } from "../../../packages/opencities/src/builder/apart.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { CENTER, flat, FOLDER, hypot, KX, KY, lay, links, mark, nodes, osm, railBy, REACH, readTiles, within } from "./oelde-line.mjs";

const { cos, max, PI, sin } = Math;
/** How far out the lines go, a little short of where the ground ends. */
const LAND = 9400;
const FILES = ["munster", "detmold"].map((f) => new URL(`../../../.cache/${f}.osm.pbf`, import.meta.url).pathname), BOX = [CENTER[0] - LAND / KY, CENTER[1] - LAND / KX, CENTER[0] + LAND / KY, CENTER[1] + LAND / KX];
if (!FILES.every(existsSync)) throw new Error("This needs .cache/munster.osm.pbf and .cache/detmold.osm.pbf from https://download.openstreetmap.fr/extracts/europe/germany/nordrhein_westfalen/.");
const wide = new Map(), streets = new Map();
for (const f of FILES) { const [rails, roads] = readExtract(f, [['way["railway"]', 'node["railway"]'], ['way["highway"]']], BOX); for (const e of rails) wide.set(`${e.type}${e.id}`, e); for (const w of roads) streets.set(w.id, w); }

// 1. The tracks beyond the old square, without those that only serve a works. The net joins them where both know the same point.
const first = nodes.length, start = links.length, here = within(REACH), there = within(LAND);
for (const w of wide.values()) if (w.type === "way" && w.tags.railway === "rail" && w.tags.service !== "spur" && !w.tags.tunnel) lay(w, (a, b) => there(a, b) && !here(a, b));
links.slice(start).forEach(mark);
export const land = nodes.slice(first);
const has = new Set(osm.map((e) => `${e.type}${e.id}`));
for (const [id, e] of wide) if (!has.has(id)) osm.push(e);

// 2. Their heights. The survey says how high they are, and the ground that the map draws there how low they may be.
await readTiles(land.map((n) => [n.x, n.y]), 8);
/** The ground of the map at a spot, meters above its zero. */
export const drawn = ((ground) => (x, y) => ground(x, -y))(groundOf(groundIn(FOLDER).drawn));
/** The stones reach 1.9 m to each side of a track, 0.2 m below its rails. */
const LIFT = 0.45, ROUND = Array.from({ length: 8 }, (_, i) => [2 * cos((i * PI) / 4), 2 * sin((i * PI) / 4)]);
for (const n of land) { n.least = max(drawn(n.x, n.y), ...ROUND.map(([i, j]) => drawn(n.x + i, n.y + j))) + LIFT; n.goal = max(railBy(n.x, n.y), n.least); n.up = n.goal; }
const other = (n, { a, b }) => (nodes[a] === n ? nodes[b] : nodes[a]);
for (let k = 0; k < 1500; k++) for (const n of k % 2 ? [...land].reverse() : land) {
  let sum = n.goal * 0.03, all = 0.03;
  for (const l of n.links) { const w = 10 / max(links[l].long, 1); sum += other(n, links[l]).up * w; all += w; }
  n.up = max(n.least, sum / all);
}

// 3. The level crossings of the line past Lette, each with its street.
export const crossed = [];
for (const n of nodes) {
  const at = wide.get(`node${n.id}`);
  if (at?.tags.railway !== "level_crossing" || !n.links.some((l) => links[l].ref === "2013")) continue;
  const road = [...streets.values()].find((w) => w.nodes.includes(n.id));
  if (!road) continue;
  const i = road.nodes.indexOf(n.id), [a, b] = [road.geometry[max(0, i - 1)], road.geometry[Math.min(road.geometry.length - 1, i + 1)]].map(flat), long = hypot(b[0] - a[0], b[1] - a[1]);
  crossed.push({ ...at, x: n.x, y: n.y, up: n.up, node: n, way: [(b[0] - a[0]) / long, (b[1] - a[1]) / long], road: road.tags });
}
/** The platforms at a line, by their names on the map: their corners. */
export const stops = Object.fromEntries([...wide.values()].filter((e) => e.type === "way" && e.tags.railway === "platform" && ["Herzebrock", "Clarholz"].includes(e.tags.name)).map((e) => [e.tags.name, e.geometry.slice(0, -1).map(flat)]));
