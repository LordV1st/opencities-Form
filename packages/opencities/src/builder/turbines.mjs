// The wind turbines of a place, as their owners report them to Germany's register of power plants, the Marktstammdatenregister.
// It gives the spot, the type, the height of the hub, the rotor, the power and the day each one started, also for turbines that aren't built yet.
// Names in the register can be those of private people, so none is read. Only Germany so far.
// `turbine-permits.json` says which of the planned ones have a permit, and names more that somebody applied for. turbine-permits.js makes it for North Rhine-Westphalia.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { sizesOf } from "../engine/turbine-shapes.ts";
import { drawnIn } from "./drawn.mjs";
import { METERS, metersFrom } from "./geo.mjs";
import { fromGrid } from "./nrw.mjs";
import { ask, dayOf } from "./register.mjs";

const WIND = "Energieträger~eq~'2497'";
export const TURBINE_SOURCE = { name: "Marktstammdatenregister, Bundesnetzagentur", license: "Datenlizenz Deutschland Namensnennung 2.0", url: "https://www.marktstammdatenregister.de/MaStR/Einheit/Einheiten/OeffentlicheEinheitenuebersicht", used: "Wind turbines, built and planned" };

/** Makers as people know them. The register has their full company names, some of a later owner. */
const MAKERS = [[/enercon/i, "Enercon"], [/vestas/i, "Vestas"], [/tacke/i, "Tacke"], [/^ge |general electric/i, "GE"], [/neg micon/i, "NEG Micon"], [/siemens gamesa/i, "Siemens Gamesa"], [/siemens/i, "Siemens"], [/senvion|repower/i, "Senvion"], [/^an wind/i, "AN"], [/hsw|husumer/i, "HSW"], [/nordex/i, "Nordex"]];
/** The everyday name of a type, such as "Enercon E-115" or "Nordex N163", without the maker twice, the power or the height of the tower. An entry without either has null there. */
export function modelOf(maker, type) {
  const own = (type ?? "").replace(/\s*\/?\s*(TCS\s?\d+|NH\s?\d+|[\d.,]+\s?kW)\b/gi, "").replace(/ (6\.X|EP\d( E\d)?( R\d)?)$/i, "").replace(/^enercon-/i, "E-").replace(/^n[- ]?(\d)/i, "N$1").replace(/^nordex\s+/i, "").replace(/^n (\d)/i, "N$1").replace(/^HSW(\d)/i, "HSW $1").replace(/(\d)\/(\d\.X|\d(\.\d)?(-\d\.\d)?)$/i, "$1").trim();
  const by = MAKERS.find(([look]) => look.test(maker))?.[1] ?? (maker ?? "").split(" ")[0];
  // Two makers were bought by the one that the register names today.
  if (/^südwind/i.test(own)) return own;
  if (/^TW /.test(own)) return `Tacke ${own}`;
  return own.toLowerCase().startsWith(by.toLowerCase()) ? own : `${by} ${own}`.trim();
}

/** The register's turbines as `turbines.json` holds them, the oldest first. `moved` gives the right spot, hub or rotor of a turbine that the register has wrong. */
export function turbinesOf(units, moved, [lat0, lon0], reach) {
  const wide = METERS * Math.cos((lat0 * Math.PI) / 180), out = [];
  for (const u of units) {
    const built = u.BetriebsStatusName === "In Betrieb", { at = [u.Breitengrad, u.Laengengrad], hub = u.NabenhoeheWindenergieanlage, rotor = u.RotordurchmesserWindenergieanlage } = moved[u.MaStRNummer] ?? {};
    // A toy on a roof, or an entry without its size, can't be drawn.
    if ((!built && u.BetriebsStatusName !== "In Planung") || !(at[0] && at[1]) || !(hub >= 20) || !(rotor >= 10)) continue;
    if (Math.max(Math.abs(at[0] - lat0) * METERS, Math.abs(at[1] - lon0) * wide) > reach) continue;
    const model = modelOf(u.HerstellerWindenergieanlageBezeichnung, u.Typenbezeichnung);
    out.push({ id: u.MaStRNummer, at: at.map((v) => Number(v.toFixed(6))), hub, rotor, ...(model && { model }), kw: u.Nettonennleistung, ...(built ? { since: dayOf(u.InbetriebnahmeDatum) } : { planned: dayOf(u.GeplantesInbetriebsnahmeDatum) ?? true }) });
  }
  return inOrder(out);
}
const inOrder = (list) => list.sort((a, b) => (a.since ?? "9").localeCompare(b.since ?? "9") || String(a.planned).localeCompare(String(b.planned)) || a.id.localeCompare(b.id));

/** An entry of a permit within this many meters of a turbine in the register means the same one. */
const SAME = 80;
/** Two rotors are of different types from here on, in meters. */
const OTHER = 3;
/** The same list with what the authorities know: `permit` is the day a planned turbine was first permitted, and `asked` the day somebody applied for it, as long as there is no permit. It `replaces` older ones when the application says so. Their spot and size count more than the register's, but not more than `moved`. */
export function withPermits(turbines, permits, moved) {
  const out = turbines.map((t) => ({ ...t })), told = new Set();
  // One spot can have several entries. A permit counts more than an application for something else there, and a newer entry more than an older one.
  for (const { id, asked, permit, replaces, utm, kw, hub, rotor, type } of [...permits].sort((a, b) => Number(!a.permit) - Number(!b.permit) || String(b.asked).localeCompare(String(a.asked)))) {
    const [lon, lat] = fromGrid(...utm), at = [lat, lon].map((v) => Number(v.toFixed(6))), from = metersFrom(at), far = (t) => Math.hypot(...from(t.at)), other = (t) => rotor && Math.abs(t.rotor - rotor) >= OTHER;
    const known = out.filter((t) => far(t) < SAME && !(t.since && other(t))).sort((a, b) => far(a) - far(b))[0], model = type && modelOf(...type.split(/,? (.*)/s)), kind = { ...(model && { model }), ...(kw && { kw }) }, size = { at, ...(hub && { hub }), ...(rotor && { rotor }) }, state = { ...(permit ? { permit } : { asked }), ...(replaces && { replaces }) };
    // One that runs by now had its permit too.
    if (known?.since || told.has(known)) continue;
    if (known) told.add(Object.assign(known, size, other(known) && kind, state));
    // Without its size nobody can draw it.
    else if (hub && rotor && kw) { const t = { id, ...size, ...kind, planned: true, ...state }; out.push(t); told.add(t); }
  }
  for (const t of out) for (const key of ["at", "hub", "rotor"]) t[key] = moved[t.id]?.[key] ?? t[key];
  return inOrder(out);
}

/** An outline around the tower of each turbine that was built, a meter beyond its foot. */
export const towersOf = (turbines) => turbines.filter((t) => t.since).map((t) => {
  const { at: [lat, lon] } = t, r = (sizesOf(t).foot + 1) / METERS;
  return Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4).map((a) => [lat + r * Math.cos(a), lon + (r * Math.sin(a)) / Math.cos((lat * Math.PI) / 180)]);
});

/** Writes `turbines.json` for a place in Germany. Corrections in `moved` stay when it runs again, and `turbine-permits.json` is read when it is there. */
export async function addTurbines(folder, say) {
  const file = join(folder, "place.json"), out = join(folder, "turbines.json"), place = JSON.parse(readFileSync(file, "utf8")), { center: [lat, lon], reach } = place;
  if (place.country !== "Germany") throw new Error("This command reads the German register of power plants, so it only works for places there.");
  const { moved = {} } = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : {}, edge = reach * 1.05, high = edge / METERS, long = high / Math.cos((lat * Math.PI) / 180);
  const between = (name, v, by) => `Koordinate: ${name} (WGS84)~gt~${(v - by).toFixed(4)}~and~Koordinate: ${name} (WGS84)~lt~${(v + by).toFixed(4)}`;
  const units = await ask([WIND, between("Breitengrad", lat, high), between("Längengrad", lon, long)].join("~and~"));
  for (const id of Object.keys(moved)) if (!units.some((u) => u.MaStRNummer === id)) units.push(...await ask(`MaStR-Nr. der Einheit~eq~'${id}'`));
  const list = join(folder, "turbine-permits.json"), { permits = [], ...said } = existsSync(list) ? JSON.parse(readFileSync(list, "utf8")) : {}, drawn = drawnIn(folder, place), from = metersFrom(place.center), onMap = (at) => from(at).every((m) => Math.abs(m) <= edge) && (!drawn || drawn.at(at));
  const turbines = withPermits(turbinesOf(units, moved, place.center, edge), permits, moved).filter((t) => onMap(t.at)), built = turbines.filter((t) => t.since).length, asked = turbines.filter((t) => t.asked).length;
  const row = (o) => `    ${JSON.stringify(o)}`;
  writeFileSync(out, `{\n  "source": ${JSON.stringify(TURBINE_SOURCE.name)},\n  "license": ${JSON.stringify(TURBINE_SOURCE.license)},\n  "read": "${new Date().toISOString().slice(0, 10)}",\n  "moved": {\n${Object.entries(moved).map(([id, m]) => `    "${id}": ${JSON.stringify(m)}`).join(",\n")}\n  },\n  "turbines": [\n${turbines.map(row).join(",\n")}\n  ]\n}\n`);
  const missing = [TURBINE_SOURCE, ...(permits.length ? [{ name: said.source, license: said.license, url: said.url, used: "Which planned wind turbines have a permit, where they will stand and how high" }] : [])].filter((s) => !place.sources.some((o) => o.name === s.name));
  if (missing.length) { place.sources.push(...missing); writeFileSync(file, JSON.stringify(place, null, 2) + "\n"); }
  say(`Wind turbines: ${built} at work and ${turbines.length - built} planned${asked ? `, ${asked} of them without a permit so far` : ""}.`);
}
