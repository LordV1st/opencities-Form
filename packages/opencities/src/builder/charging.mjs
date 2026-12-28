// The public charging stations of a place, from the register of Germany's Bundesnetzagentur and from MobiData BW, which passes on what the
// networks report about each charging point. Only stations in `charging-spots.json` are drawn. That file is made by hand, because the
// register often has the spot of the address, and because its operators can be private people. Their names are never written, and never printed.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { drawnIn } from "./drawn.mjs";
import { FEEDS, numberOf } from "./charging-feeds.mjs";
import { METERS } from "./geo.mjs";
import { getBytes, getJson, RECENT } from "./net.mjs";

const PAGE = "https://www.bundesnetzagentur.de/DE/Fachthemen/ElektrizitaetundGas/E-Mobilitaet/start.html";
const LIVE = "https://api.mobidata-bw.de/ocpdb/api/ocpi/3.0/locations";
/** How many places to ask it for. It answers questions for 500 or more only once in a while. */
const MOST = 400;
export const CHARGING_SOURCES = [
  { name: "Ladesäulenregister, Bundesnetzagentur", license: "CC-BY-4.0", url: PAGE, used: "Charging stations: power, plugs and the day they started" },
  { name: "MobiData BW, OCPDB, with data from Eco-Movement and EnBW", license: "CC-BY-4.0", url: "https://mobidata-bw.de/dataset/e-ladesaulen", used: "Charging stations: numbers of the charging points, and stations that are missing in the register" },
];

/** Plugs by their everyday names. The Netherlands and Germany call the first one Typ 2, and so do the signs on the stations. */
const PLUGS = [[/Typ 2|^IEC_62196_T2$/, "Typ 2"], [/Combo 2|CCS|_T2_COMBO$/, "CCS"], [/CHAdeMO/i, "CHAdeMO"], [/Schuko|DOMESTIC_F/, "Schuko"]];
const plugOf = (name) => PLUGS.find(([look]) => look.test(name))?.[1];
const number = (v) => { const n = Number(String(v).replace(",", ".")); return v && Number.isFinite(n) ? n : null; };

/** The rows of a table whose fields are parted by semicolons, some of them in quotes and over several lines. */
export function* rowsOf(csv) {
  let row = [], from = 0, i = 0;
  const field = (end) => { const s = csv.slice(from, end); row.push(s[0] === '"' ? s.slice(1, s.lastIndexOf('"')).replaceAll('""', '"') : s); };
  while (i <= csv.length) {
    const c = csv[i];
    if (c === '"' && i === from) { do { i = csv.indexOf('"', i + 1); if (i < 0) return; if (csv[i + 1] !== '"') break; i++; } while (true); i++; continue; }
    if (c === ";") { field(i); from = i + 1; }
    else if (c === "\n" || c === undefined) { field(csv[i - 1] === "\r" ? i - 1 : i); yield row; row = []; from = i + 1; }
    i++;
  }
}

/** The register's stations near a place by their number, and the day of the register. Operators that are no company are only marked, because their names can be those of private people. */
export function registerOf(csv, near) {
  const devices = new Map();
  let head = null, edition = null;
  for (const row of rowsOf(csv)) {
    if (!head) {
      const day = /Aktualisierung vom: (\d\d)\.(\d\d)\.(\d{4})/.exec(row[0]);
      if (day) edition = `${day[3]}-${day[2]}-${day[1]}`;
      if (row[0] === "Ladeeinrichtungs-ID") head = new Map(row.map((name, i) => [name, i]));
      continue;
    }
    const v = (name) => row[head.get(name)]?.trim() ?? "", at = [number(v("Breitengrad")), number(v("Längengrad"))];
    if (!at[0] || !at[1] || !near(at)) continue;
    const points = [1, 2, 3, 4, 5, 6].filter((n) => v(`Steckertypen${n}`)).map((n) => {
      const plugs = v(`Steckertypen${n}`);
      return { kw: Math.max(...v(`Nennleistung Stecker${n}`).split(";").map((s) => number(s.trim()) ?? 0)), plugs: [...new Set(plugs.split(";").map((s) => plugOf(s.trim())).filter(Boolean))], ...(/Steckdose/.test(plugs) && !/Fahrzeugkupplung|CHAdeMO/.test(plugs) && { socket: true }) };
    });
    const day = /(\d\d)\.(\d\d)\.(\d{4})/.exec(v("Inbetriebnahmedatum"));
    devices.set(v("Ladeeinrichtungs-ID"), { runs: v("Status") === "In Betrieb", kw: number(v("Nennleistung Ladeeinrichtung [kW]")), since: day ? `${day[3]}-${day[2]}-${day[1]}` : null, always: v("Öffnungszeiten") === "247", points, company: /\b(GmbH|AG|KG|OHG|SE|eG|e\. ?V\.|mbH|GbR|Stadt|Gemeinde|Kreis|Stadtwerke|Hotel)\b/.test(v("Betreiber")) });
  }
  if (!head || !edition) throw new Error("The register looks different than before, so nothing was changed.");
  return { edition, devices };
}

/** The charging points of MobiData BW by their number. */
export function pointsOf(items) {
  const out = new Map();
  for (const l of items) for (const pool of l.charging_pool ?? []) for (const e of pool.evses ?? []) {
    const plugs = [...new Set(e.connectors.map((c) => plugOf(c.standard)).filter(Boolean))];
    out.set(numberOf(e.evse_id), { kw: Math.round(Math.max(...e.connectors.map((c) => c.max_electric_power ?? 0)) / 1000), plugs, always: l.opening_times?.twentyfourseven === true });
  }
  return out;
}

/** The stations as `charging.json` holds them. The register comes first where both know a charging point, because it is the official one. */
export function stationsOf(spots, devices, points) {
  const lost = [], out = [];
  for (const { posts, loose = [], model: allModel, look: allLook, device: allDevice, ...s } of spots) {
    const used = new Set(), always = [];
    const point = ({ register, live }) => {
      const [id, n] = register?.split(".") ?? [], device = devices.get(id), said = points.get(live), p = device?.points[n - 1] ?? said;
      if (register && !device?.points[n - 1]) lost.push(register);
      if (live && !said) lost.push(live);
      if (device) { used.add(id); always.push(device.always); } else if (said) always.push(said.always);
      return p ? { kw: p.kw, plugs: p.plugs, ...(p.socket && { socket: true }), ...(live && said && { live }) } : null;
    };
    // All posts of a station are of one make, unless one of them says something else.
    const drawn = posts.map(({ at, facing, guess, model = allModel, look = allLook, device = allDevice, register = [], points: own }) => {
      if (device && !((/^https:\/\//.test(device.source ?? "") || device.seen) && /^\d{4}-\d\d-\d\d$/.test(device.checked ?? ""))) throw new Error(`${s.id} in charging-spots.json needs the "source" of its "device", or in "seen" the photo or visit that shows it, and the day it was "checked".`);
      const list = own.map(point).filter(Boolean), ids = [...new Set([...own.flatMap((p) => p.register?.split(".")[0] ?? []), ...register])];
      for (const id of register) { if (devices.has(id)) used.add(id); else lost.push(id); }
      const kw = ids.reduce((sum, id) => sum + (devices.get(id)?.kw ?? 0), 0);
      return { at, facing, ...(guess && { guess: true }), ...(model && { model }), ...(look && { look }), ...(device && { device: { name: device.name, ...(device.likely && { likely: true }) } }), ...(kw > 0 && { kw }), points: list };
    }).filter((p) => p.points.length), more = loose.map(point).filter(Boolean);
    if (!drawn.length) { lost.push(s.id); continue; }
    const since = [...used].map((id) => devices.get(id).since).filter(Boolean).sort()[0];
    out.push({ ...s, ...(since && { since }), ...(always.length && always.every(Boolean) && { always: true }), posts: drawn, ...(more.length && { loose: more }) });
  }
  return { stations: out, lost };
}

/** Writes `charging.json` for a place in Germany out of its `charging-spots.json`. */
export async function addCharging(folder, say) {
  const file = join(folder, "place.json"), own = join(folder, "charging-spots.json"), place = JSON.parse(readFileSync(file, "utf8")), { center: [lat, lon], reach } = place;
  if (place.country !== "Germany") throw new Error("This command reads the German register of charging stations, so it only works for places there.");
  if (!existsSync(own)) throw new Error(`Write ${own} first. "Charging stations" in BUILDING.md says how.`);
  const { stations: spots } = JSON.parse(readFileSync(own, "utf8")), drawn = drawnIn(folder, place), [west, south, east, north] = (drawn?.box ?? [-reach, -reach, reach, reach]).map((v, i) => (i % 2 ? lat + v / METERS : lon + v / METERS / Math.cos((lat * Math.PI) / 180)));
  const near = drawn?.at ?? (([y, x]) => y > south && y < north && x > west && x < east);
  const link = /href="([^"]*Ladesaeulenregister_BNetzA_[^"]*\.csv[^"]*)"/.exec((await getBytes(PAGE, { maxAge: RECENT })).toString("utf8"))?.[1];
  if (!link) throw new Error("The page of the register has no table to download any more.");
  const box = new URLSearchParams({ lat_min: south.toFixed(4), lat_max: north.toFixed(4), lon_min: west.toFixed(4), lon_max: east.toFixed(4), limit: MOST, source_uids: FEEDS.join(",") });
  const [csv, { items }] = await Promise.all([getBytes(new URL(link.replaceAll("&amp;", "&"), PAGE).href, { maxAge: RECENT }), getJson(`${LIVE}?${box}`, { maxAge: 0 })]);
  if (items.length >= MOST) throw new Error(`MobiData BW has more than ${MOST} places here and gives only the first ones, so some would be missing. Ask for the map in parts first.`);
  const { edition, devices } = registerOf(csv.toString("utf8").replace(/^\uFEFF/, ""), near), points = pointsOf(items), [there, beyond] = [true, false].map((on) => spots.filter((s) => s.posts.every((p) => near(p.at)) === on)), { stations, lost } = stationsOf(there, devices, points);
  if (beyond.length) say(`Outside the map, so left out until it is wider: ${beyond.map((s) => s.id).join(", ")}.`);
  if (lost.length) say(`Neither source has these any more, so check them in charging-spots.json: ${lost.join(", ")}.`);
  const known = new Set(spots.flatMap((s) => [...s.posts, { points: s.loose ?? [] }].flatMap((p) => [...(p.register ?? []), ...p.points.flatMap((q) => [q.register?.split(".")[0], q.live])])));
  const fresh = [...devices].filter(([id, d]) => d.runs && !known.has(id)), more = [...points.keys()].filter((id) => !known.has(id));
  if (fresh.length) say(`Not in charging-spots.json: ${fresh.filter(([, d]) => d.company).map(([id]) => id).join(", ") || "none that belongs to a company"}, and ${fresh.filter(([, d]) => !d.company).length} whose operator can be a private person. Leave those out.`);
  if (more.length) say(`Only MobiData BW has these: ${more.join(", ")}.`);
  const row = (o) => `    ${JSON.stringify(o)}`, [official, live] = CHARGING_SOURCES;
  writeFileSync(join(folder, "charging.json"), `{\n  "source": ${JSON.stringify(official.name)},\n  "license": ${JSON.stringify(official.license)},\n  "edition": "${edition}",\n  "live": ${JSON.stringify(live.name)},\n  "read": "${new Date().toISOString().slice(0, 10)}",\n  "stations": [\n${stations.map(row).join(",\n")}\n  ]\n}\n`);
  const missing = CHARGING_SOURCES.filter((c) => !place.sources.some((s) => s.name === c.name));
  if (missing.length) { place.sources.push(...missing); writeFileSync(file, JSON.stringify(place, null, 2) + "\n"); }
  const all = stations.flatMap((s) => [...s.posts.flatMap((p) => p.points), ...(s.loose ?? [])]);
  say(`Charging stations: ${stations.length} with ${all.length} charging points, ${all.filter((p) => p.live).length} of them with live data.`);
}
