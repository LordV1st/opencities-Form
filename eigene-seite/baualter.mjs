// Reads how old the homes around Oelde are, from the census of 2022, and writes baualter.json. The statistical offices publish it for squares of 100 by 100 meters.
//   node eigene-seite/baualter.mjs <folder with Zensus2022_Baujahr_JZ_100m-Gitter.csv>
// The folder comes from Gebaeude_nach_Baujahr_Jahrzehnte.zip at https://www.destatis.de/DE/Themen/Gesellschaft-Umwelt/Bevoelkerung/Zensus2022/_inhalt.html
import { createReadStream, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { cornersOf } from "./seite/alter.js";

const here = dirname(fileURLToPath(import.meta.url)), folder = process.argv[2];
if (!folder) { console.error("Name the folder that holds Zensus2022_Baujahr_JZ_100m-Gitter.csv."); process.exit(1); }
const place = (name) => JSON.parse(readFileSync(join(here, "../places/de/oelde", name), "utf8")), { center } = place("place.json"), { rings } = place("border.json");
// The map draws everything this near its middle, and farther out only what lies in the city or this close to its border. The page leaves out what its map doesn't reach yet.
const FULL = 6000, REACH = 9000, BESIDE = 500;

// The squares lie on the map of Europe for statistics, ETRS89-LAEA (EPSG:3035), which is turned by about 1.5 degrees here.
const RAD = Math.PI / 180, A = 6378137, F = 1 / 298.257222101, E2 = F * (2 - F), E = Math.sqrt(E2);
const q = (lat) => { const s = Math.sin(lat); return (1 - E2) * (s / (1 - E2 * s * s) - Math.log((1 - E * s) / (1 + E * s)) / (2 * E)); };
const LAT0 = 52 * RAD, LON0 = 10 * RAD, QP = q(Math.PI / 2), RQ = A * Math.sqrt(QP / 2), B0 = Math.asin(q(LAT0) / QP), D = (A * Math.cos(LAT0)) / Math.sqrt(1 - E2 * Math.sin(LAT0) ** 2) / (RQ * Math.cos(B0));
/** Meters east and north on that map. */
const toEurope = ([lat, lon]) => {
  const b = Math.asin(q(lat * RAD) / QP), l = lon * RAD - LON0, k = RQ * Math.sqrt(2 / (1 + Math.sin(B0) * Math.sin(b) + Math.cos(B0) * Math.cos(b) * Math.cos(l)));
  return [4321000 + k * D * Math.cos(b) * Math.sin(l), 3210000 + (k / D) * (Math.cos(B0) * Math.sin(b) - Math.sin(B0) * Math.cos(b) * Math.cos(l))];
};
const flat = rings.map((ring) => ring.map(toEurope));
/** Whether a spot on that map is in the city or beside its border. */
const inCity = (x, y) => {
  let inside = false, near = Infinity;
  for (const ring of flat) ring.forEach(([ax, ay], i) => {
    const [bx, by] = ring[(i + 1) % ring.length], t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
    near = Math.min(near, Math.hypot(ax + (bx - ax) * t - x, ay + (by - ay) * t - y));
    if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) inside = !inside;
  });
  return inside || near <= BESIDE;
};
/** Latitude and longitude of a spot on that map, by closing in on it. */
const fromEurope = ([x, y]) => {
  let at = [...center];
  for (let i = 0; i < 8; i++) {
    const [ex, ny] = toEurope(at), h = 1e-5, [ax, ay] = toEurope([at[0] + h, at[1]]), [ox, oy] = toEurope([at[0], at[1] + h]), a = (ax - ex) / h, b = (ox - ex) / h, c = (ay - ny) / h, d = (oy - ny) / h, det = a * d - b * c, dx = x - ex, dy = y - ny;
    at = [at[0] + (d * dx - b * dy) / det, at[1] + (a * dy - c * dx) / det];
  }
  return at;
};

const CLASSES = ["Vor1919", "a1919bis1949", "a1950bis1959", "a1960bis1969", "a1970bis1979", "a1980bis1989", "a1990bis1999", "a2000bis2009", "a2010bis2015", "a2016undspaeter"];
const lines = createInterface({ input: createReadStream(join(folder, "Zensus2022_Baujahr_JZ_100m-Gitter.csv"), "utf8") }), wide = 111320 * Math.cos(center[0] * RAD), [midX, midY] = toEurope(center);
// Corners count from a corner of the grid near the middle of the map.
const origin = [Math.floor(midX / 100) * 100, Math.floor(midY / 100) * 100], cells = [];
let head = null;
for await (const line of lines) {
  const parts = line.replace(/^﻿/, "").trim().split(";");
  if (!head) { head = parts; if (CLASSES.some((c, i) => head[i + 4] !== c)) throw new Error(`The columns changed: ${head.join(", ")}`); continue; }
  const x = Number(parts[1]), y = Number(parts[2]);
  if (Math.abs(x - midX) > REACH * 1.1 || Math.abs(y - midY) > REACH * 1.1) continue;
  const [lat, lon] = fromEurope([x, y]), far = Math.max(Math.abs(lat - center[0]) * 111320, Math.abs(lon - center[1]) * wide);
  if (far > REACH || (far > FULL && !inCity(x, y))) continue;
  const counts = parts.slice(3).map((c) => (c === "–" ? 0 : Number(c)));
  if (!counts.every(Number.isInteger)) throw new Error(`Not a number: ${line}`);
  cells.push([(x - 50 - origin[0]) / 100, (y - 50 - origin[1]) / 100, ...counts]);
}
cells.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
// Over a map this small the grid bends only a little, so a corner, two steps and three bends place every corner. `alter.js` turns them back.
const spot = (i, j) => fromEurope([origin[0] + i * 100, origin[1] + j * 100]), N = 50, [o, e, w, n, s, ne, sw] = [[0, 0], [N, 0], [-N, 0], [0, N], [0, -N], [N, N], [-N, -N]].map(([i, j]) => spot(i, j));
const of = (value) => [0, 1].map((k) => Number(value(k).toPrecision(10)));
const grid = { at: of((k) => o[k]), east: of((k) => (e[k] - w[k]) / (2 * N)), north: of((k) => (n[k] - s[k]) / (2 * N)), bend: [of((k) => (e[k] + w[k] - 2 * o[k]) / (2 * N * N)), of((k) => (ne[k] + sw[k] - e[k] - w[k] - n[k] - s[k] + 2 * o[k]) / (2 * N * N)), of((k) => (n[k] + s[k] - 2 * o[k]) / (2 * N * N))] };
const corner = cornersOf(grid), worst = Math.max(...cells.map(([i, j]) => { const a = spot(i, j), b = corner(i, j); return Math.hypot((a[0] - b[0]) * 111320, (a[1] - b[1]) * wide); }));
if (worst > 0.5) throw new Error(`The grid is ${worst.toFixed(1)} m off.`);
const file = { source: "Statistische Ämter des Bundes und der Länder, Zensus 2022, Gebäude nach Baujahr (Jahrzehnte) in Gitterzellen", license: "dl-de/by-2-0", counted: "2022-05-15", grid, cells: "CELLS" };
writeFileSync(join(here, "baualter.json"), JSON.stringify(file, null, 1).replace('"CELLS"', `[\n${cells.map((c) => JSON.stringify(c)).join(",\n")}\n]`) + "\n");
console.log(`${cells.length} squares with ${cells.reduce((sum, c) => sum + c[2], 0)} buildings, at most ${worst.toFixed(2)} m off.`);
