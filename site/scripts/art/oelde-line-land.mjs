// The railways in the land around Oelde, where the map has only ground and a photo: the main line on to Neubeckum and Rheda, the line from Rheda to Münster past Lette, and the lines around Beckum. Import it to add them to the net of oelde-line.mjs.
// The ground there stays as it is, with a height every 16 m. So rails keep a little above whatever it draws, and no way is opened under a bridge.
import { existsSync } from "node:fs";
import { groundIn } from "../../../packages/opencities/src/builder/apart.mjs";
import { readExtract } from "../../../packages/opencities/src/builder/extract.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { byId, CENTER, flat, FOLDER, inCore, KX, KY, lay, links, nearest, nodes, osm, railBy, readTiles, ringOf, ringsOf, scene, smooth, within } from "./oelde-line.mjs";

const { cos, hypot, max, min, PI, sin } = Math;
/** How far out the lines go, a little short of where the ground ends. */
const LAND = 9400;
const FILES = ["munster", "detmold"].map((f) => new URL(`../../../.cache/${f}.osm.pbf`, import.meta.url).pathname), BOX = [CENTER[0] - LAND / KY, CENTER[1] - LAND / KX, CENTER[0] + LAND / KY, CENTER[1] + LAND / KX];
if (!FILES.every(existsSync)) throw new Error("This needs .cache/munster.osm.pbf and .cache/detmold.osm.pbf from https://download.openstreetmap.fr/extracts/europe/germany/nordrhein_westfalen/.");
const streets = new Map();
for (const f of FILES) {
  const [rails, roads] = readExtract(f, [['way["railway"]', 'node["railway"]', 'relation["railway"="platform"]'], ['way["highway"]']], BOX);
  for (const e of rails) { const id = `${e.type[0]}${e.id}`; if (!byId.has(id)) { byId.set(id, e); osm.push(e); } }
  for (const w of roads) streets.set(w.id, w);
}

// 1. The tracks beyond the old square, without those that only serve a works. The net joins them where both know the same point.
const first = nodes.length, there = within(LAND);
for (const w of osm) if (w.type === "way" && w.tags.railway === "rail" && w.tags.service !== "spur" && !w.tags.tunnel) lay(w, (...ends) => there(...ends) && !inCore(...ends));
const land = nodes.slice(first);

// 2. Their heights. The survey says how high they are, and the ground that the map draws there how low they may be.
await readTiles(land.map((n) => [n.x, n.y]), 8);
const ground = groundOf(groundIn(FOLDER, scene).drawn);
/** The ground of the map at a spot, meters above its zero. */
export const drawn = (x, y) => ground(x, -y);
/** The stones reach 1.9 m to each side of a track, 0.2 m below its rails. */
const LIFT = 0.45, ROUND = Array.from({ length: 8 }, (_, i) => [2 * cos((i * PI) / 4), 2 * sin((i * PI) / 4)]);
for (const n of land) {
  n.least = max(drawn(n.x, n.y), ...ROUND.map(([i, j]) => drawn(n.x + i, n.y + j))) + LIFT;
  n.up = n.goal = max(railBy(n.x, n.y), n.least); n.weight = n.links.some((l) => links[l].bridge) ? 0 : 0.03;
}
smooth(1500, 1, land);

// 3. The level crossings, each with its street. In the old square only a works' own track has some.
export const crossed = [];
nodes.forEach((n, i) => {
  const at = byId.get(`n${n.id}`);
  if (at?.tags.railway !== "level_crossing" || !n.links.some((l) => links[l].used && links[l].service !== "spur")) return;
  const road = [...streets.values()].find((w) => w.nodes.includes(n.id));
  if (!road) return;
  const k = road.nodes.indexOf(n.id), [a, b] = [road.geometry[max(0, k - 1)], road.geometry[min(road.geometry.length - 1, k + 1)]].map(flat), long = hypot(b[0] - a[0], b[1] - a[1]);
  crossed.push({ ...n, node: i, tags: at.tags, road, way: [(b[0] - a[0]) / long, (b[1] - a[1]) / long] });
});

/** The line past Lette, which RB 67 runs on. */
export const pastLette = (l) => l.ref === "2013";
/** Where a station of the land around is. */
export const stationAt = (name) => flat(osm.find((e) => e.type === "node" && e.tags.name === name && ["station", "halt"].includes(e.tags.railway)));
/** How far the edge of a platform stays from the middle of a track. A train reaches 1.43 m to each side, and the map draws some platforms closer. */
const CLEAR = 1.7;
const clear = ([x, y]) => { const { d, link, t } = nearest(x, y, (l) => l.used); if (!(d > 0.01 && d < CLEAR)) return [x, y]; const [a, b] = [nodes[link.a], nodes[link.b]], [i, j] = [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t]; return [i + ((x - i) * CLEAR) / d, j + ((y - j) * CLEAR) / d]; };
/** The outlines of the platforms there. Some are ways on the map, and those with stairs are relations. */
export const landPlatforms = osm.filter((e) => e.tags.railway === "platform" && e.type !== "node").flatMap((e) => (e.type === "way" ? [ringOf(e.geometry)] : ringsOf(e, "outer"))).filter((ring) => !inCore(...ring)).map((ring) => ring.map(clear));
