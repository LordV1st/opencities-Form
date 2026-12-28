// Reads what the weather was like in Oelde in every year since 1881, from the grids of the weather service, and writes klima.json.
//   node eigene-seite/klima.mjs
// The service works out a value for every square kilometer of Germany from what its stations measured. Each number here is the mean of the squares whose middle lies inside the city's border.
// The grid of a year comes on one of the first days of the next one. `.cache/klima` keeps the numbers of the squares, so a second run asks only for what is new, or goes on where the first one stopped. Behind a proxy, Node needs NODE_USE_ENV_PROXY=1.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import proj4 from "proj4";
import { inside } from "../packages/opencities/src/builder/geo.mjs";
import { AGENT } from "../packages/opencities/src/builder/net.mjs";
import { filesIn } from "../packages/opencities/src/builder/poland.mjs";

const SERVICE = "https://opendata.dwd.de/climate_environment/CDC/grids_germany/annual";
/** What the page tells of a year: our name for it, the service's folder, what one step of its numbers is worth, how many digits a mean keeps, and the first year. */
const KINDS = [["mean", "air_temperature_mean", 0.1, 2, 1881], ["rain", "precipitation", 1, 0, 1881], ["hot", "hot_days", 1, 1, 1951], ["frost", "frost_days", 1, 1, 1951], ["snow", "snowcover_days", 1, 1, 1951]];
/** The grids lie in the old national system, zone 3. */
const GRID = proj4("WGS84", "+proj=tmerc +lat_0=0 +lon_0=9 +k=1 +x_0=3500000 +y_0=0 +ellps=bessel +towgs84=598.1,73.7,418.2,0.202,0.045,-2.455,6.7 +units=m +no_defs");

/** The text of a grid. Some files are zip archives, although all of them are called .gz. */
export const textOf = (bytes) => (bytes[0] === 0x50 ? filesIn(bytes)[0].read() : gunzipSync(bytes)).toString();
/** The numbers of the squares whose middle lies in one of the rings, in the grid's own steps. `rings` are in meters of the grid. */
export function squaresIn(text, rings) {
  const lines = text.trimEnd().split(/\r?\n/), head = {};
  while (/^[A-Za-z]/.test(lines[0].trim())) { const [name, value] = lines.shift().trim().split(/\s+/); head[name.toUpperCase()] = Number(value); }
  const { NROWS: high, NCOLS: wide, CELLSIZE: cell, NODATA_VALUE: nothing } = head, half = "XLLCORNER" in head ? cell / 2 : 0, west = (head.XLLCORNER ?? head.XLLCENTER) + half, south = (head.YLLCORNER ?? head.YLLCENTER) + half, across = rings.flat().map((p) => p[0]), from = Math.min(...across), to = Math.max(...across), out = [];
  if (lines.length !== high || !(cell > 0)) throw new Error("This grid is broken.");
  lines.forEach((line, row) => {
    const y = south + (high - 1 - row) * cell;
    if (!rings.some((ring) => ring.some((p) => p[1] > y) && ring.some((p) => p[1] < y))) return;
    const values = line.trim().split(/\s+/);
    if (values.length !== wide) throw new Error("This grid is broken.");
    values.forEach((value, column) => { const x = west + column * cell; if (x < from || x > to || !rings.some((ring) => inside([x, y], ring))) return; if (Number(value) === nothing) throw new Error("The grid has no value for a part of the city."); out.push(Number(value)); });
  });
  return out;
}
/** The mean of the squares, with as many digits as asked for. */
export const meanOf = (squares, step, digits) => Number(((squares.reduce((sum, v) => sum + v, 0) / squares.length) * step).toFixed(digits));

const run = async () => {
  const here = dirname(fileURLToPath(import.meta.url)), folder = join(here, "../.cache/klima");
  mkdirSync(folder, { recursive: true });
  const border = JSON.parse(readFileSync(join(here, "../places/de/oelde/border.json"), "utf8")), rings = border.rings.map((ring) => ring.map(([lat, lon]) => GRID.forward([lon, lat])));
  const ask = async (url) => { const r = await fetch(url, { headers: { "User-Agent": AGENT }, signal: AbortSignal.timeout(60_000) }); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r; };
  const found = {}, wanted = [];
  for (const [kind, name, , , from] of KINDS) {
    // Such as grids_germany_annual_hot_days_1951_17.asc.gz or grids_germany_annual_precipitation_188117.asc.gz.
    const files = [...(await (await ask(`${SERVICE}/${name}/`)).text()).matchAll(/href="(grids_germany_annual_\w+?_(\d{4})_?17\.asc\.gz)">[^<]*<\/a>\s+(\S+ \S+)/g)].map(([, path, year, made]) => ({ kind, year: Number(year), url: `${SERVICE}/${name}/${path}`, kept: join(folder, `${kind}-${year}-${made.replace(/\W+/g, "-")}-${border.checked}.json`) })).sort((a, b) => a.year - b.year);
    if (files[0]?.year !== from || files.some((f, i) => f.year !== from + i)) throw new Error(`The service lacks a year of ${name}`);
    found[kind] = files;
    wanted.push(...files.filter((f) => !existsSync(f.kept)));
  }
  const all = wanted.length;
  let done = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let next; (next = wanted.pop()); ) {
      writeFileSync(next.kept, JSON.stringify(squaresIn(textOf(Buffer.from(await (await ask(next.url)).arrayBuffer())), rings)));
      if (++done % 50 === 0) console.log(`${done} of ${all} grids read`);
    }
  }));
  const kinds = {};
  let squares = 0;
  for (const [kind, , step, digits, from] of KINDS) {
    const read = found[kind].map((f) => JSON.parse(readFileSync(f.kept, "utf8")));
    squares = read[0].length;
    if (read.some((r) => r.length !== squares)) throw new Error(`The grids of ${kind} differ in size`);
    kinds[kind] = { from, values: read.map((r) => meanOf(r, step, digits)) };
  }
  const { length } = kinds.mean.values, first = kinds.mean.from, last = first + length - 1;
  // The page tells of whole years only, so the days with heat and frost wait for the mean of their year, and the other way round.
  for (const [kind, { from, values }] of Object.entries(kinds)) if (from + values.length - 1 !== last) throw new Error(`${kind} ends with ${from + values.length - 1} and not with ${last}`);
  const about = { source: "Deutscher Wetterdienst, Jahresraster für Deutschland", url: `${SERVICE}/`, license: "CC-BY-4.0", read: new Date().toISOString().slice(0, 10), squares, first, last };
  const lines = (many) => Object.entries(many).map(([name, value]) => ` ${JSON.stringify(name)}: ${JSON.stringify(value)}`).join(",\n");
  writeFileSync(join(here, "klima.json"), `{\n${lines(about)},\n${lines(kinds)}\n}\n`);
  console.log(`${length} years from ${first} to ${last}, from ${squares} squares of one kilometer.`);
};
if (process.argv[1] === fileURLToPath(import.meta.url)) await run();
