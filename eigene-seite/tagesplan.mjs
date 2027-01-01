// Writes the timetable of each of the next days for Oelde, one small file for each day, out of the feeds of gtfs.de for all of
// Germany (CC BY 4.0 and CC BY-SA 4.0, from DELFI e. V.). `live/gtfs.js` reads them at Cloudflare and adds the delays, which name a trip only by its id.
// These ids change with every new timetable, so `.github/workflows/tagesplan.yml` runs this every night.
//   node eigene-seite/tagesplan.mjs [folder]     writes to .cache/tagesplan, and does nothing if the timetable there is the newest one
import { createWriteStream, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { once } from "node:events";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import { metersFrom } from "../packages/opencities/src/builder/geo.mjs";
import { cells, runsOn, seconds } from "../packages/opencities/src/builder/tables.mjs";
import { dayOf } from "./live/gtfs.js";
import { points } from "./seite/fahrplan.js";

const root = join(dirname(fileURLToPath(import.meta.url)), ".."), FEEDS = ["fv", "rv", "nv"], DAYS = 28;
/** The stations of the trains, by their names in the timetable. A train that passes through Oelde stops in Hamm and then in Gütersloh or Bielefeld, or the other way around. */
const RAIL = { Oelde: /^Oelde(, Bahnhof)?$/, Clarholz: /^(HC-)?Clarholz(, Bahnhof)?$/, Hamm: /^Hamm ?\(W/, Gütersloh: /^Gütersloh,? (Hbf|Hauptbahnhof)/, Bielefeld: /^Bielefeld,? (Hbf|Hauptbahnhof)/ };

/** The calls that the page needs: of a train, those at all of its stations, and of a bus, those at the first station of `order` that it comes to. The last stop has no departure. */
export function callsOf(rows, order) {
  const last = Math.max(...rows.map((r) => r.seq)), found = rows.filter((r) => r.station).sort((a, b) => a.seq - b.seq);
  const first = order && found.reduce((best, r) => (order.indexOf(r.station) < order.indexOf(best) ? r.station : best), found[0]?.station);
  return found.filter((r) => !order || r.station === first).map((r) => [r.station, r.seq, r.seq ? r.come : null, r.seq === last ? null : r.go]);
}

async function* rowsOf(zip, table) {
  const child = spawn("unzip", ["-p", zip, table], { stdio: ["ignore", "pipe", "inherit"] }), ended = once(child, "close");
  let head = null;
  for await (const line of createInterface({ input: child.stdout, crlfDelay: Infinity })) {
    if (!head) { head = line.replace(/^\uFEFF/, "").split(","); yield head; } else if (line) yield line;
  }
  const [code] = await ended;
  if (code || !head) throw new Error(`${table} in ${zip} can't be read`);
}
/** A whole table as objects. */
async function table(zip, name) {
  const all = [];
  let head = null;
  for await (const line of rowsOf(zip, name)) { if (!head) head = line; else { const c = cells(line); all.push(Object.fromEntries(head.map((k, i) => [k, c[i]]))); } }
  return all;
}

async function main(out) {
  const buses = JSON.parse(readFileSync(join(root, "places/de/oelde/buses.json"), "utf8")), { center } = JSON.parse(readFileSync(join(root, "places/de/oelde/place.json"), "utf8"));
  const flat = metersFrom(center), lines = new Set(buses.lines.map((l) => l.ref)), order = Object.keys(points);
  const kept = join(root, ".cache/gtfs"), days = new Map(Array.from({ length: DAYS + 1 }, (_, i) => [dayOf(Date.now() + (i - 1) * 86_400_000), []]));
  mkdirSync(kept, { recursive: true });
  const addressOf = (feed) => `https://download.gtfs.de/germany/${feed}_free/latest.zip`;
  const stands = await Promise.all(FEEDS.map(async (feed) => { const r = await fetch(addressOf(feed), { method: "HEAD" }); if (!r.ok) throw new Error(`${r.status} for ${addressOf(feed)}`); return r.headers.get("last-modified"); })), stand = stands.join(" | ");
  const note = join(out, "stand.json"), before = existsSync(note) ? JSON.parse(readFileSync(note, "utf8")) : {}, today = [...days.keys()][1];
  // The files also run out, so they are written again every week even if the timetable stays.
  if (before.stand === stand && before.until > [...days.keys()][DAYS - 7]) return console.log(`The timetable of ${stand} is there already.`);
  for (const [i, feed] of FEEDS.entries()) {
    const zip = join(kept, `${feed}.zip`), mark = `${zip}.txt`;
    if (!existsSync(zip) || !existsSync(mark) || readFileSync(mark, "utf8") !== stands[i]) {
      const r = await fetch(addressOf(feed));
      if (!r.ok) throw new Error(`${r.status} for ${addressOf(feed)}`);
      await pipeline(Readable.fromWeb(r.body), createWriteStream(zip));
      writeFileSync(mark, stands[i]);
    }
    const stops = new Map((await table(zip, "stops.txt")).map((s) => [s.stop_id, s])), station = new Map();
    if (feed === "nv") {
      const near = Object.entries(points).flatMap(([name, all]) => all.map((n) => ({ name, x: buses.stops[n].at[0] / 10, y: buses.stops[n].at[1] / 10 })));
      for (const s of stops.values()) {
        const [x, y] = flat([s.stop_lat, s.stop_lon]), at = near.find((p) => Math.hypot(p.x - x, p.y - y) < 40);
        if (at) station.set(s.stop_id, at.name); else if (s.stop_name === "Oelde, Bahnhof") station.set(s.stop_id, "Oelde");
      }
    } else for (const s of stops.values()) { const name = Object.keys(RAIL).find((k) => RAIL[k].test(s.stop_name)); if (name) station.set(s.stop_id, name); }
    const route = new Map((await table(zip, "routes.txt")).map((r) => [r.route_id, r.route_short_name.replace(/^(RE|RB) /, "$1")])), trips = new Map();
    for (const t of await table(zip, "trips.txt")) { const line = route.get(t.route_id); if (feed === "fv" ? /^(ICE|IC|EC|FLX|RJ|NJ)/.test(line) : feed === "rv" ? /^(RE6|RB69|RB67)$/.test(line) : lines.has(line)) trips.set(t.trip_id, { line, service: t.service_id, rows: [] }); }
    // The table of all stops has millions of lines, which aren't in order.
    let at = null;
    for await (const line of rowsOf(zip, "stop_times.txt")) {
      if (!at) { at = ["trip_id", "stop_id", "stop_sequence", "arrival_time", "departure_time"].map((k) => line.indexOf(k)); continue; }
      const c = line.split(",");
      trips.get(c[at[0]])?.rows.push({ stop: c[at[1]], station: station.get(c[at[1]]), seq: Number(c[at[2]]), come: seconds(c[at[3]]), go: seconds(c[at[4]]) });
    }
    const weeks = await table(zip, "calendar.txt"), exceptions = await table(zip, "calendar_dates.txt");
    const running = [...days].map(([day, all]) => [all, runsOn(`${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6)}`, weeks, exceptions)]);
    let count = 0;
    for (const [id, { line, service, rows }] of trips) {
      if (!rows.some((r) => r.station)) continue;
      const calls = callsOf(rows, feed === "nv" && order), has = (name) => calls.some(([s]) => s === name);
      // A train that doesn't stop in Oelde passes through if it comes from one side and goes to the other.
      if (feed !== "nv" && !(has("Oelde") || (line === "RB67" ? has("Clarholz") : has("Hamm") && (has("Gütersloh") || has("Bielefeld"))))) continue;
      count++;
      const last = stops.get(rows.reduce((a, b) => (b.seq > a.seq ? b : a)).stop).stop_name;
      for (const [all, services] of running) if (services.has(service)) all.push([id, line, last, calls]);
    }
    if (!count) throw new Error(`There is no trip for Oelde in ${zip}, so the timetable must have changed its form`);
    console.log(`${feed}: ${count} trips`);
  }
  if (!days.get(today).length) throw new Error("There is no trip today, so the timetable must have changed its form");
  mkdirSync(out, { recursive: true });
  for (const f of readdirSync(out)) if (/^\d{8}\.json$/.test(f)) rmSync(join(out, f));
  const filled = [...days].filter(([, all]) => all.length);
  for (const [day, all] of filled) writeFileSync(join(out, `${day}.json`), JSON.stringify(all));
  writeFileSync(note, `${JSON.stringify({ stand, until: filled.at(-1)[0], source: "DELFI e. V., gtfs.de", license: "CC BY-SA 4.0" }, null, 2)}\n`);
  console.log(filled.map(([day, all]) => `${day}: ${all.length}`).join("\n"));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main(process.argv[2] ?? join(root, ".cache/tagesplan"));
