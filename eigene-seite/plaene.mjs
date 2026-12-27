// Reads the land-use plans of Oelde from the town's open data, and writes plaene.json. The town keeps that service up to date every day, so run this again before a new version of the page.
//   node eigene-seite/plaene.mjs            asks the service itself
//   node eigene-seite/plaene.mjs plans.json reads its answer from a file
// Behind a proxy, Node needs NODE_USE_ENV_PROXY=1.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SERVICE = "https://geodata.o-sp.de/service/oelde.cgi", ASK = { SERVICE: "WFS", VERSION: "1.1.0", REQUEST: "GetFeature", TYPENAME: "LU.SpatialPlan", SRSNAME: "EPSG:4326", OUTPUTFORMAT: "application/json; subtype=geojson" };
const here = dirname(fileURLToPath(import.meta.url)), { center } = JSON.parse(readFileSync(join(here, "../places/de/oelde/place.json"), "utf8"));
/** Corners are whole millionths of a degree from the middle of the map, about a hand's width. */
const FINE = 1e6;
/** A plan this large, in hectares, is a rule for the whole town and not an area on a map. */
const EVERYWHERE = 2000;

/** The town writes names in many ways: "Nr.  98 "östlich des Westrickwegs" _2. vereinfachte Änderung - vorhabenbezogen -". This takes one apart. */
export function named(text) {
  const all = text.replace(/\s+/g, " ").trim(), zoning = all.match(/^(?:(Lette|Stromberg|Sünninghausen) )?Nr\. ?(\d+(?:\+\d+)?[a-z]?) (.+)$/);
  if (!zoning) return { change: all.replace(/^Flächennutzungsplan ?- ?/, "").replace("Vereinfachte", "vereinfachte").replace(/Nr\. 0(?=\d)/, "Nr. ") };
  const [, village, nr, rest] = zoning, [, quoted, tail] = rest.match(/^"([^"]+)"(.*)$/) ?? rest.match(/^"?(.+?)((?: ?- ?| )vorhabenbezogen.*|$)/);
  // An apostrophe got lost in some names.
  const name = quoted.replace(/[´`]/g, "’").replace("Pott s", "Pott’s").replace("Up n", "Up’n").replace(/ ?\/ ?/g, " / ").replace(/ - /g, " – ").replace(/^ö/, "Ö").trim();
  const change = tail.replace(/ ?-? ?vorhabenbezogen ?-?/, " ").replace("der Stadt Oelde", "").replace(/^[\s_-]+|[\s-]+$/g, "").replace("Vereinfachte", "vereinfachte");
  return { ...(village && { village }), nr, name, ...(change && { change }), ...(/vorhabenbezogen/.test(tail) && { own: true }) };
}

/** What a plan is worth today: "valid", "running" while the town still works on it, "repeal" when it only takes back a part of another one, or null when the town gave it up. */
export function stateOf({ name, vschrittaktuell: step, stand, rechtskraft_datum: since }) {
  if (/Aufhebung des Aufstellungsbeschlusses|Einstellung des Verfahrens/.test(step)) return null;
  if (/Teilaufhebung/.test(name) && !/Änderung/.test(name)) return "repeal";
  return since || stand === "4000" || /^(Rechtskraft|Bekanntmachung der Genehmigung|Berichtigung)/.test(step) ? "valid" : "running";
}

/** The size of an outline in hectares. */
const hectares = (ring) => { const wide = Math.cos((center[0] * Math.PI) / 180); return Math.abs(ring.reduce((sum, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return sum + x * v - u * y; }, 0)) * 0.5 * 111320 ** 2 * wide / 1e4; };
/** One outline as steps from corner to corner, north and east in turn. */
const steps = (ring) => {
  const out = [];
  let [a, b] = [0, 0];
  for (const [lon, lat] of ring.slice(0, -1)) { const n = Math.round((lat - center[0]) * FINE), e = Math.round((lon - center[1]) * FINE); if (out.length && n === a && e === b) continue; out.push(n - a, e - b); [a, b] = [n, e]; }
  return out;
};

const holds = (ring, x, y) => { let inside = false; ring.forEach(([ax, ay], i) => { const [bx, by] = ring[(i + 1) % ring.length]; if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) inside = !inside; }); return inside; };
const boxOf = (rings) => { const [x, y] = [0, 1].map((k) => rings.flat().map((p) => p[k])); return { w: Math.min(...x), e: Math.max(...x), s: Math.min(...y), n: Math.max(...y) }; };
/** Which share of the ground of two plans belongs to both, from 0 to 1, by looking at a grid of spots. */
function alike(a, b) {
  const [p, q] = [a, b].map(boxOf), N = 60;
  if (p.w > q.e || q.w > p.e || p.s > q.n || q.s > p.n) return 0;
  const { w, e, s, n } = boxOf([...a, ...b]);
  let both = 0, either = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = w + ((i + 0.5) / N) * (e - w), y = s + ((j + 0.5) / N) * (n - s), [p, q] = [a, b].map((rings) => rings.some((r) => holds(r, x, y))); both += p && q; either += p || q; }
  return either ? both / either : 0;
}
/** Changes of the land-use plan only have a number. Most were made together with a zoning plan for the same ground, whose name tells where that is. */
const SAME = 0.8;

/** Turns the answer of the service into the list of the page. The names of the people at the town hall stay out of it. */
export function read({ features }) {
  const plans = features.flatMap(({ properties: p, geometry }) => {
    const state = stateOf(p), rings = geometry.coordinates.map((parts) => { if (parts.length > 1) throw new Error(`${p.name} has a hole, which the map can't draw yet.`); return parts[0]; });
    if (!state) return [];
    const size = rings.reduce((sum, r) => sum + hectares(r), 0), step = p.vschrittaktuell.replace(/ (gem\.|gemäß) .*$/, "").replace("Mitteilung an Behörden", "").trim();
    return [{
      id: Number(p.planid.match(/\d+$/)[0]), kind: p.gruppeplanart === "BP_Plan" ? "b" : "f", ...named(p.name), state,
      ...(p.rechtskraft_datum && { since: p.rechtskraft_datum }), ...(state === "running" && { step, ...(p.aufstellung_datum && { begun: p.aufstellung_datum }) }),
      hectares: Number(size.toPrecision(2)), ...(size > EVERYWHERE ? { everywhere: true } : { rings: rings.map(steps), corners: rings }),
    }];
  }).sort((a, b) => a.kind.localeCompare(b.kind) || a.id - b.id);
  for (const f of plans) if (f.kind === "f" && f.corners) { const [share, twin] = plans.filter((b) => b.kind === "b" && b.state !== "repeal").map((b) => [alike(f.corners, b.corners), b]).sort((a, b) => b[0] - a[0] || b[1].id - a[1].id)[0]; if (share >= SAME) f.twin = twin.id; }
  return plans.map(({ corners: _, ...p }) => p);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.argv[2], answer = file ? readFileSync(file, "utf8") : await fetch(`${SERVICE}?${new URLSearchParams(ASK)}`).then((r) => (r.ok ? r.text() : Promise.reject(new Error(`${r.status} from ${SERVICE}`))));
  const plans = read(JSON.parse(answer)), count = (kind, state) => plans.filter((p) => p.kind === kind && p.state === state).length;
  if (count("b", "valid") < 150) throw new Error(`Only ${plans.length} plans. The service may have changed.`);
  const head = { source: "Stadt Oelde, Bebauungsplanübersicht", license: "dl-de/by-2-0", url: "https://www.o-sp.de/oelde/opendata.php", read: new Date().toISOString().slice(0, 10), plans: "PLANS" };
  writeFileSync(join(here, "plaene.json"), JSON.stringify(head, null, 1).replace('"PLANS"', `[\n${plans.map((p) => JSON.stringify(p)).join(",\n")}\n]`) + "\n");
  console.log(`${count("b", "valid")} zoning plans in force and ${count("b", "running")} in the making, ${count("f", "valid")} changes of the land-use plan in force and ${count("f", "running")} in the making.`);
}
