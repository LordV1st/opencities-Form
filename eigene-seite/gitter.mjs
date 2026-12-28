// What the commands share that read numbers for squares of 100 by 100 meters: baualter.mjs and gehzeit.mjs. The page draws the squares with seite/gitter.js.
import { createReadStream, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { europe } from "../packages/opencities/src/builder/copernicus.mjs";
import { away, metersFrom } from "../packages/opencities/src/builder/geo.mjs";
import { cornersOf } from "./seite/gitter.js";

const here = dirname(fileURLToPath(import.meta.url)), place = (name) => JSON.parse(readFileSync(join(here, "../places/de/oelde", name), "utf8")), { rings } = place("border.json"), { center } = place("place.json"), meters = metersFrom(center);
// The map draws everything this near its middle, and farther out only what lies in the city or this close to its border. The page leaves out what its map doesn't reach yet.
const FULL = 6000, REACH = 9000, BESIDE = 500;

// The squares lie on the map of Europe for statistics, ETRS89-LAEA (EPSG:3035), which is turned by about 1.5 degrees here.
const toEurope = ([lat, lon]) => europe(lat, lon);
const flat = rings.map((ring) => ring.map(toEurope));
/** How many meters a spot on that map lies outside the city, or 0 in it. */
const outside = (spot) => Math.min(...flat.map((ring) => away(spot, ring)));
/** Latitude and longitude of a spot on that map, by closing in on it. */
const fromEurope = ([x, y]) => {
  let at = [...center];
  for (let i = 0; i < 8; i++) {
    const [ex, ny] = toEurope(at), h = 1e-5, [ax, ay] = toEurope([at[0] + h, at[1]]), [ox, oy] = toEurope([at[0], at[1] + h]), a = (ax - ex) / h, b = (ox - ex) / h, c = (ay - ny) / h, d = (oy - ny) / h, det = a * d - b * c, dx = x - ex, dy = y - ny;
    at = [at[0] + (d * dx - b * dy) / det, at[1] + (a * dy - c * dx) / det];
  }
  return at;
};

// Corners count from a corner of the grid near the middle of the map.
const [midX, midY] = toEurope(center), origin = [midX, midY].map((v) => Math.floor(v / 100) * 100);
const spot = (i, j) => fromEurope([origin[0] + i * 100, origin[1] + j * 100]);
// Over a map this small the grid bends only a little, so a corner, two steps and three bends place every corner. `cornersOf` turns them back.
const N = 50, [o, e, w, n, s, ne, sw] = [[0, 0], [N, 0], [-N, 0], [0, N], [0, -N], [N, N], [-N, -N]].map(([i, j]) => spot(i, j)), of = (value) => [0, 1].map((k) => Number(value(k).toPrecision(10)));
const grid = { at: of((k) => o[k]), east: of((k) => (e[k] - w[k]) / (2 * N)), north: of((k) => (n[k] - s[k]) / (2 * N)), bend: [of((k) => (e[k] + w[k] - 2 * o[k]) / (2 * N * N)), of((k) => (ne[k] + sw[k] - e[k] - w[k] - n[k] - s[k] + 2 * o[k]) / (2 * N * N)), of((k) => (n[k] + s[k] - 2 * o[k]) / (2 * N * N))] };
/** Where a corner of the grid lies, as the page works it out. */
export const corner = cornersOf(grid);

/** Reads the squares of a census table that the map can show, from north to south: the lines `i` and `j` to the west and south of each, its `counts`, and whether its middle is `inCity`. `columns` are the names that must stand over the counts. */
export async function census(folder, name, columns) {
  const lines = createInterface({ input: createReadStream(join(folder, name), "utf8") }), squares = [];
  let head = null;
  for await (const line of lines) {
    const parts = line.replace(/^\uFEFF/, "").trim().split(";");
    if (!head) { head = parts; if (columns.some((c, i) => head[i + 3] !== c)) throw new Error(`The columns changed: ${head.join(", ")}`); continue; }
    const x = Number(parts[1]), y = Number(parts[2]);
    if (Math.abs(x - midX) > REACH * 1.1 || Math.abs(y - midY) > REACH * 1.1) continue;
    const far = Math.max(...meters(fromEurope([x, y])).map(Math.abs)), out = outside([x, y]);
    if (far > REACH || (far > FULL && out > BESIDE)) continue;
    const counts = parts.slice(3, 3 + columns.length).map((c) => (c === "–" ? 0 : Number(c)));
    if (!counts.every(Number.isInteger)) throw new Error(`Not a number: ${line}`);
    squares.push({ i: (x - 50 - origin[0]) / 100, j: (y - 50 - origin[1]) / 100, inCity: !out, counts });
  }
  return squares.sort((a, b) => b.j - a.j || a.i - b.i);
}

/** Writes a file of squares for the page, one square on each line, and says how far off the worst corner is. */
export function save(name, about, cells) {
  const worst = Math.max(...cells.map(([i, j]) => { const [a, b] = [spot(i, j), corner(i, j)].map(meters); return Math.hypot(a[0] - b[0], a[1] - b[1]); }));
  if (worst > 0.5) throw new Error(`The grid is ${worst.toFixed(1)} m off.`);
  writeFileSync(join(here, name), JSON.stringify({ ...about, grid, cells: "CELLS" }, null, 1).replace('"CELLS"', `[\n${cells.map((c) => JSON.stringify(c)).join(",\n")}\n]`) + "\n");
  return worst;
}
