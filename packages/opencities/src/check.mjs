// Checks every place, building and business before a pull request. The same checks run on GitHub.
import { wayOf } from "./engine/bus-times.ts";
import { trianglesOf } from "./engine/heavy.ts";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { extrasIn, pitsOf, sceneIn } from "./builder/apart.mjs";
import { LOOKS as STANDS, unpacked } from "./builder/lines.mjs";
import { fieldsWith, HEADS, LINES, THINGS, thingsWith, waterWith } from "./builder/extras.mjs";
import { area, away, inside, metersFrom, project } from "./builder/geo.mjs";
import { KINDS as CROP_KINDS } from "./builder/fields.mjs";
import { stampFor } from "./builder/flood.mjs";
import { packedLandmarks } from "./builder/ktx2.mjs";
import { MAPS } from "./builder/past.mjs";
import { MIN_PEOPLE } from "./builder/places.mjs";
import { standing } from "./builder/wikidata.mjs";
import { BUSY } from "./builder/roads.mjs";
import { LANGUAGES } from "./builder/languages.mjs";
import { NORTHMOST } from "./engine/grid.ts";
import { PARKED } from "./engine/parked-cars.ts";
import { isDoor, sideOf } from "./engine/parts.ts";
import { EDGES } from "./engine/pit.ts";
import { LOOKS as POST_LOOKS, MAKES } from "./engine/charging-models.ts";
import { ROOF, WINDOWS } from "./engine/data.ts";
import { COLUMNS as HOME, LIVES } from "./engine/fauna-life.ts";
import { FENCES } from "./engine/fences.ts";
import { HEDGES } from "./engine/hedge-kinds.ts";
import { LAMPS } from "./engine/lamp-kinds.ts";
import { FIGURES as ATHLETES } from "./engine/people/athletes.ts";
import { MOVES as SPORTS } from "./engine/people/sports.ts";
import { numbersOf } from "./engine/heights.ts";
import { FLOOD_SIZE, FLOOD_TILE } from "./engine/flood-format.mjs";
import { DEEPEST, middlesIn, stampOf } from "./engine/relief.ts";
import { fingerprint } from "./engine/road-facts.ts";
import { faceOf, SIGNS } from "./engine/street-signs.ts";
import { filesOf, SCANS } from "./engine/inside/bore.ts";
import { HALF } from "./engine/shaft-shapes.ts";
import { SHAPES } from "./engine/tree-shapes.mjs";
import { beside, mended, undo, UNITS } from "./engine/water-shapes.ts";
import { CLOSED } from "./sources.mjs";
import { adviseOn, allChangedSince, baseOf, before, changedSince, checkContribution, citesWiki, OWNERS, placesTouched } from "./changed.mjs";

const MB = 1024 * 1024, HEX = /^#[0-9a-f]{6}$/i, DAY = /^\d{4}-\d{2}-\d{2}$/, ID = /^[nwr]\d+$/, NAME = /^[a-z0-9-]+$/;
const FACTS = ["height", "floors", "year", "architect", "style", "use", "address", "material", "renovated"];
const BUSINESS = ["id", "name", "category", "at", "building", "address", "website", "hours", "source", "checked", "by"];
const FILES = /^(place\.json|scene\.json|facts\.json|street\.json|road-facts\.json|about\.json|border\.json|sights\.json|christmas\.json|rails\.json|buses\.json|fields\.json|turbine(s|-permits)\.json|power(-scan)?\.json|trails\.json|paving\.json|water\.json|relief\.json|walls\.json|solar(-areas)?\.json|traffic(-counts)?\.json|street-things\.json|lines\.json|parking\.json|parked-cars\.json|fronts\.json|strolls\.json|bumps\.json|sports\.json|fauna\.json|lamp-heights\.json|charging(-spots)?\.json|past-years\.json|flood\.json|bore\.json|trees\.bin|(near|mid|far|beyond)(-small)?\.webp|preview\.jpg|preview-small\.webp)$/;

// A place's page is the last part of its id, so /boston for us/boston. These belong to the site's own pages. `site/src/lib/language.ts` has the same names, and the tests compare them.
export const TAKEN = ["about", "api", "avatars", "badges", "brand", "certificates", "contribute", "contributors", "drive", "explore", "music", "passport", "places", "privacy", "share", "shared-map", "tours", "use", "viewer"];
/** Whether a place's address is its own, and it names no country as its region. */
export function checkAddress(place, others) {
  const said = [], slug = `${place.id}`.split("/").at(-1), twin = others.find((o) => o !== place.id && o.split("/").at(-1) === slug);
  // Two letters would look like a language, such as /fr.
  if (!/^[a-z][a-z0-9-]{2,}$/.test(slug)) said.push(`its address /${slug} needs at least three characters, starting with a letter. Use a longer name with "--name"`);
  if (TAKEN.includes(slug)) said.push(`its address /${slug} is a page of the site. Add the state or province to its folder's name`);
  if (twin) said.push(`its address /${slug} belongs to ${twin}. Add the state or province to this folder's name, such as portland-maine`);
  if (place.region && place.region === place.country) said.push("\"region\" must be a state or province, or null. The site never shows a country");
  return said;
}

const link = (v, what) => {
  let u;
  try { u = new URL(v); } catch { return `${what} must be a full web address`; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return `${what} must be a web address`;
  return CLOSED.test(u.hostname) ? `${what} can't be ${u.hostname}. Use the official website or an open source instead` : null;
};
const day = (v) => (isDay(v) && Date.parse(v) <= Date.now() + 864e5 ? null : "needs a \"checked\" date such as 2026-12-23, not in the future");
/** Whether this is a real day, such as 2026-12-23. */
const isDay = (v) => DAY.test(v ?? "") && !Number.isNaN(Date.parse(v));
const spot = (v) => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite) && Math.abs(v[0]) <= 90 && Math.abs(v[1]) <= 180;
const text = (v, most) => typeof v === "string" && v.trim().length > 0 && v.length <= most;

export function checkBuilding(b, file, { center, outlines }) {
  const bad = [], say = (m) => m && bad.push(m);
  if (!ID.test(b.id ?? "")) return ["\"id\" must be the building's map id, such as w123456"];
  if (file !== `${b.id}.json`) say(`the file must be named ${b.id}.json`);
  if (!text(b.name, 120)) say("needs a \"name\"");
  if (!text(b.by, 60)) say("needs \"by\", your GitHub username");
  for (const k of Object.keys(b)) if (!["id", "name", "by", "facts", "sections", "shapeSources", "notes"].includes(k)) say(`"${k}" isn't a field we use`);
  for (const [k, f] of Object.entries(b.facts ?? {})) {
    if (!FACTS.includes(k)) say(`"${k}" isn't a fact we keep. Use ${FACTS.join(", ")}`);
    if (typeof f?.value !== "number" && !text(f?.value, 200)) say(`${k} needs a "value"`);
    say(link(f?.source, `${k}'s source`));
    if (day(f?.checked)) say(`${k} ${day(f?.checked)}`);
  }
  if (!b.sections?.length && !Object.keys(b.facts ?? {}).length) say("needs at least one fact or one section");
  const home = outlines.get(b.id);
  if (!home) say(`${b.id} isn't a building on this map`);
  if (b.sections && (!Array.isArray(b.sections) || b.sections.length > 2000)) return [...bad, "\"sections\" must be a list of at most 2,000"];
  if (b.notes !== undefined && !text(b.notes, 600)) say("\"notes\" must be text of at most 600 characters");
  if (b.sections?.length && !b.shapeSources?.length) say("needs \"shapeSources\", a list of the pages its shape and colors came from");
  if (b.shapeSources !== undefined && !Array.isArray(b.shapeSources)) say("\"shapeSources\" must be a list");
  else for (const s of b.shapeSources ?? []) say(link(s, "each shape source"));
  // Half meters from the center, like the map, but not rounded.
  const kx = 111320 * Math.cos((center[0] * Math.PI) / 180) * 2;
  (b.sections ?? []).forEach((s, i) => {
    const at = `section ${i + 1}`;
    if (!Array.isArray(s.outline) || s.outline.length < 3 || s.outline.length > 200 || !s.outline.every(spot)) return say(`${at} needs an "outline" of 3 to 200 [latitude, longitude] corners`);
    const ring = s.outline.map(([lat, lon]) => [(lon - center[1]) * kx, (lat - center[0]) * 111320 * 2]);
    if (Math.abs(area(ring)) < 0.02) say(`${at} is smaller than 0.02 square meters`);
    if (home && !ring.every((p) => home.some((h) => away(p, h) <= 30))) say(`${at} sits more than 15 m outside the real building`);
    if (!(s.top > 0 && s.top <= 850)) say(`${at} needs a "top" in meters, up to 850`);
    if (s.base !== undefined && !(s.base >= 0 && s.base < s.top)) say(`${at}'s "base" must be below its top`);
    if (s.roofHeight !== undefined && !(s.roofHeight >= 0 && s.roofHeight <= s.top - (s.base ?? 0))) say(`${at}'s "roofHeight" must fit inside the section`);
    if (s.roof && !Object.hasOwn(ROOF, s.roof)) say(`${at}'s roof must be one of these: ${Object.keys(ROOF).join(", ")}`);
    if (s.roof === "board" && !(s.top - (s.roofHeight ?? 0) - (s.base ?? 0) > 0.01)) say(`${at} is a board without a thickness: its "base" must lie below its lower end`);
    if (s.windows && !Object.hasOwn(WINDOWS, s.windows)) say(`${at}'s windows must be one of these: ${Object.keys(WINDOWS).join(", ")}`);
    if (s.ridge !== undefined && !["long", "short"].includes(s.ridge)) say(`${at}'s ridge must be long or short`);
    for (const c of ["wall", "roofColor"]) if (s[c] !== undefined && !HEX.test(s[c])) say(`${at}'s "${c}" must be a color such as #cdc3b1`);
  });
  // Up close every section is drawn, on phones too.
  const triangles = bad.length ? 0 : (b.sections ?? []).reduce((n, s) => n + trianglesOf([0, 0, ROOF[s.roof] ?? 0, 0, 0, 0, "", "", 0, 0, ...s.outline.flat()]), 0);
  if (triangles > 45_000) say(`has about ${Math.round(triangles / 1000)},000 triangles, over the limit of 45,000. Use a 3D model instead, which can hold more: see "Add a 3D model of a landmark" in AGENTS.md`);
  const said = b.facts?.height?.value, tallest = Math.max(0, ...(b.sections ?? []).map((s) => s.top));
  if (typeof said === "number" && tallest && Math.abs(said - tallest) > Math.max(3, said * 0.05)) say(`the shape is ${tallest} m tall, but the height fact says ${said} m`);
  return bad;
}

export function checkBusiness(b, file, { center, reach, outlines }) {
  const bad = [], say = (m) => m && bad.push(m);
  if (!NAME.test(b.id ?? "") || file !== `${b.id}.json`) say("\"id\" must be simple, such as blue-bottle-ferry-building, and match the file name");
  for (const k of Object.keys(b)) if (!BUSINESS.includes(k)) say(`"${k}" isn't a field we use. Phone numbers, reviews and ads stay out`);
  for (const [k, n] of [["name", 100], ["category", 40], ["by", 60]]) if (!text(b[k], n)) say(`needs "${k}"`);
  if (!spot(b.at)) say("needs \"at\", as [latitude, longitude]");
  else { const { to } = project(center), p = to({ lat: b.at[0], lon: b.at[1] }); if (Math.max(...p.map(Math.abs)) > reach * 2) say("is outside this map"); }
  if (b.building !== undefined && !outlines.has(b.building)) say(`"building" ${b.building} isn't on this map`);
  say(link(b.website, "website"));
  say(link(b.source, "source"));
  if (day(b.checked)) say(day(b.checked));
  return bad;
}

const BRIDGE = ["id", "name", "by", "type", "facts", "deck", "width", "color", "towerColor", "legs", "legThickness", "towerWidth", "crossbars", "braced", "cables", "lowest", "stays", "backStays", "arch", "mast", "towers", "ends", "shapeSources", "notes"];
export function checkBridge(b, file) {
  const bad = [], say = (m) => m && bad.push(m), size = (v, most) => typeof v === "number" && v > 0 && v <= most;
  if (!NAME.test(b.id ?? "") || file !== `${b.id}.json`) say("\"id\" must be simple, such as brooklyn-bridge, and match the file name");
  for (const k of Object.keys(b)) if (!BRIDGE.includes(k)) say(`"${k}" isn't a field we use`);
  for (const [k, n] of [["name", 120], ["by", 60]]) if (!text(b[k], n)) say(`needs "${k}"`);
  if (!["suspension", "truss", "stayed", "arch"].includes(b.type)) say("\"type\" must be suspension, truss, stayed or arch");
  const a = b.arch;
  if (b.type === "arch" && !(size(a?.top, 400) && size(a.thick, 100) && size(a.endThick, 150) && size(a.apart, 100) && a.foot >= 0 && a.top > b.deck && a.top - a.thick > a.foot && a.foot + a.endThick < a.top && (a.panels === undefined || (Number.isInteger(a.panels) && a.panels >= 4 && a.panels <= 60)))) say("needs \"arch\", with its \"top\", \"foot\", \"thick\", \"endThick\" and \"apart\" in meters");
  if (b.type !== "arch" && a !== undefined) say("\"arch\" is only for bridges of that type");
  if (!size(b.deck, 200)) say("needs \"deck\", the road's height over the water in meters");
  if (!size(b.width, 100)) say("needs \"width\" in meters");
  if (b.legs !== undefined && !(Number.isInteger(b.legs) && b.legs >= 2 && b.legs <= 6)) say("\"legs\" must be from 2 to 6");
  if (b.stays !== undefined && !(Number.isInteger(b.stays) && b.stays >= 2 && b.stays <= 40)) say("\"stays\" must be from 2 to 40");
  if (b.backStays !== undefined && !["middle", "sides"].includes(b.backStays)) say("\"backStays\" must be middle or sides");
  if (b.mast !== undefined && !(b.type === "stayed" && size(b.mast?.base, 30) && size(b.mast?.tip, 30) && (b.mast.metalFrom === undefined || size(b.mast.metalFrom, 400)) && (b.mast.metal === undefined || HEX.test(b.mast.metal)))) say("\"mast\" is for stayed bridges, and needs \"base\" and \"tip\", half its thickness in meters at the foot and the top");
  for (const c of ["color", "towerColor"]) if ((c === "color" || b[c] !== undefined) && !HEX.test(b[c] ?? "")) say(`"${c}" must be a color such as #a89b88`);
  if (!Array.isArray(b.towers) || b.towers.length < 2 || b.towers.length > 12 || !b.towers.every((t) => spot(t?.at) && t.top > b.deck && t.top <= 400)) say("needs \"towers\", at least two, each with \"at\" and a \"top\" above the road");
  if (!Array.isArray(b.ends) || b.ends.length !== 2 || !b.ends.every(spot)) say("needs \"ends\", the two spots where its cables or trusses meet the ground");
  if (!b.shapeSources?.length) say("needs \"shapeSources\"");
  else for (const s of b.shapeSources) say(link(s, "each shape source"));
  for (const [k, f] of Object.entries(b.facts ?? {})) { if (!FACTS.includes(k)) say(`"${k}" isn't a fact we keep`); say(link(f?.source, `${k}'s source`)); if (day(f?.checked)) say(`${k} ${day(f?.checked)}`); }
  if (b.notes !== undefined && !text(b.notes, 600)) say("\"notes\" must be text of at most 600 characters");
  return bad;
}

const MODEL = ["id", "name", "building", "by", "at", "source", "license", "partly", "hollow", "near", "replaces", "open", "road", "deck", "notes", "corners", "faces"];
const OPEN = ["MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "CC0-1.0", "CC-BY-4.0", "ODbL-1.0"], KINDS = ["plain", "windows", "glass", "stone", "bands", "lit"];
const EXTRAS = ["id", "name", "by", "checked", "sources", "notes", "credit", "find", "clear", "trees", "ground", "pits", "mouths", ...LINES, ...THINGS];
/** What is wrong with a file of extras, in words that say how to put it right. */
export function checkExtras(x, file, { center, reach }) {
  const bad = [], to = metersFrom(center);
  const on = (at) => Array.isArray(at) && at.length === 2 && at.every(Number.isFinite) && to(at).every((v) => Math.abs(v) < reach), between = (v, a, b) => typeof v === "number" && v >= a && v <= b, ring = (r) => Array.isArray(r) && r.length > 2 && r.every(on);
  const each = (name, list, wrong) => { if (list === undefined) return; if (!Array.isArray(list)) return void bad.push(`"${name}" must be a list`); list.forEach((t, i) => { const m = wrong(t ?? {}); if (m) bad.push(`"${name}" ${i + 1} ${m}`); }); };
  if (`${x.id}.json` !== file) bad.push('"id" must match the name of the file');
  for (const k of Object.keys(x)) if (!EXTRAS.includes(k)) bad.push(`"${k}" isn't something extras can have. They have ${EXTRAS.join(", ")}`);
  if (!text(x.name, 80)) bad.push('needs a "name", so people know which spot it is');
  if (!text(x.by, 39)) bad.push('needs "by", the GitHub username of whoever added it');
  if (day(x.checked)) bad.push(day(x.checked));
  if (x.sources !== undefined && !Array.isArray(x.sources)) bad.push('"sources" must be a list of links');
  else for (const s of x.sources ?? []) if (link(s, "a source")) bad.push(link(s, "a source"));
  if (!x.sources?.length && !text(x.notes, 1000)) bad.push('needs "sources" with links to pages that say so, or "notes" about the own photo or visit that shows it');
  for (const k of THINGS) each(k, x[k], (t) => k === "lamps" && t.in ? (ring(t.in) && t.kind ? "" : 'needs "in", an outline of three or more spots on the map, and the "kind" of the lamps inside it') : !on(t.at) ? 'needs "at" with a latitude and longitude on the map' : ["bins", "bollards", "bushes"].includes(k) || between(t.facing, 0, 359) ? "" : 'needs "facing", the compass direction it looks at, from 0 to 359');
  const kindOf = (kinds, kind) => (kind === undefined || Object.hasOwn(kinds, kind) ? "" : `can be of these kinds: ${Object.keys(kinds).join(", ")}`), sized = (t, sizes) => { const k = Object.keys(sizes).find((k) => t[k] !== undefined && !between(t[k], ...sizes[k])); return k ? `can be ${sizes[k].join(" to ")} meters "${k}"` : ""; };
  each("lamps", x.lamps, (t) => kindOf(LAMPS, t.kind) || sized(t, { tall: [2.5, 16], near: [0, 30] }) || (t.drawn === undefined || (t.drawn === true && !t.in) ? "" : 'can only have "drawn": true, and only with "at"'));
  each("bushes", x.bushes, (t) => kindOf(HEDGES, t.kind) || sized(t, { tall: [0.2, 8], wide: [0.2, 8], foot: [0, 4] }));
  each("signs", x.signs, (t) => (!Array.isArray(t.plates) || !t.plates.length ? 'needs its "plates" from top to bottom, such as ["274-30"]' : t.plates.filter((p) => !text(p, 120) || !SIGNS[faceOf(p)[0]]).map((p) => `has the plate ${JSON.stringify(p)}, which can't be drawn yet. Add it to engine/street-signs.ts`).join(", ")));
  for (const [k, kinds, sizes] of [["fences", FENCES, { tall: [0.3, 6] }], ["hedges", HEDGES, { tall: [0.2, 8], wide: [0.2, 4] }], ["shrubs", HEDGES, { tall: [0.2, 8], wide: [0.2, 4] }], ["barriers", {}, { tall: [0.3, 10] }], ["steps", {}, { wide: [0.5, 30] }]]) each(k, x[k], (t) => (!Array.isArray(t.line) || t.line.length < 2 || !t.line.every(on) ? 'needs a "line" of two or more spots on the map' : kindOf(kinds, t.kind) || sized(t, sizes)));
  each("trees", x.trees, (t) => (!on(t.at) ? 'needs "at" with a latitude and longitude on the map' : !between(t.tall, 1, 60) ? 'needs to be 1 to 60 meters "tall"' : t.shape !== undefined && !SHAPES.includes(t.shape) ? `can have these shapes: ${SHAPES.join(", ")}` : t.near !== undefined && !between(t.near, 0, 10) ? 'can be 0 to 10 meters "near" the tree that stands there already' : ""));
  each("ground", x.ground, (t) => (!ring(t.outline) ? 'needs an "outline" of three or more spots on the map' : !t.level && t.level !== 0 && !t.by ? 'needs "by", how many meters it goes up, or "level" to make it flat' : t.level !== undefined && t.level !== true && !between(t.level, -500, 9000) ? 'can have "level": true, or how many meters above the map\'s zero it is' : (t.by !== undefined && !between(t.by, -10, 10)) || (t.over !== undefined && !between(t.over, 0.5, 30)) ? 'can go up or down 10 meters "by", "over" 0.5 to 30 meters' : ""));
  const pair = (v, a, b) => Array.isArray(v) && v.length === 2 && v.every((n) => between(n, a, b));
  each("mouths", x.mouths, (t) => (!Array.isArray(t.cuts) || t.cuts.length < 2 || !t.cuts.every((c) => on(c?.at)) ? 'needs two or more "cuts" down to the pipe, each "at" a latitude and longitude on the map' : !t.cuts.every((c) => between(c.level, -500, 9000) && pair(c.feet, -500, 9000)) ? 'needs the "level" of the water in each cut, and its "feet", how high the ground at the foot of the left and the right wall is, in meters above the map\'s zero' : !t.cuts.every((c) => pair(c.water, 0.1, 100) && pair(c.banks, 0.1, 100) && c.banks.every((b, i) => b >= c.water[i])) ? 'needs in each cut how far the "water" and the "banks" reach to the left and right, and the banks can\'t be narrower than the water' : ""));
  for (const [k, list] of Object.entries(x.clear ?? {})) if (["trees", "things", "crops"].includes(k)) each(`clear.${k}`, list, (r) => (ring(r) ? "" : "needs an outline of three or more spots on the map")); else if (k === "buildings") each("clear.buildings", list, (id) => (/^[wr]\d+$/.test(id) ? "" : 'needs the map id of a building that was torn down, such as "w123456"')); else bad.push(`"clear" can only hold "trees", "things", "crops" and "buildings"`);
  each("credit", x.credit, (s) => (text(s.name, 200) && !link(s.url, "its url") && text(s.license, 100) && text(s.used, 400) && (s.german === undefined || (Array.isArray(s.german) && s.german.length === 2 && s.german.every((v) => text(v, 400)))) ? "" : 'needs "name", "url", "license" and "used", as in "sources" of place.json. "german" can add the name and the use in German'));
  if (x.find && !(text(x.find.kind, 40) && on(x.find.at) && (x.find.far === undefined || between(x.find.far, 50, 2000)))) bad.push('"find" needs the "kind" of place, such as "Spielplatz", and "at". "far" can say from how many meters people look at it, 50 to 2000');
  return bad;
}

/** The height of a map's lowest ground above its zero. A measured map counts from the sea, so an inland city's is far above it. */
export function lowestOf(hills) {
  let at = 0, low = Infinity;
  for (const v of hills?.steps ?? []) { at += v; if (at < low) low = at; }
  return Number.isFinite(low) ? low / 10 : 0;
}

export function checkModel(m, file, { center, reach, outlines, low = 0 }) {
  const bad = [], say = (x) => x && bad.push(x);
  if (!NAME.test(m.id ?? "") || file !== `${m.id}.json`) say("\"id\" must be simple, such as tower-bridge, and match the file name");
  for (const k of Object.keys(m)) if (![...MODEL, "gates"].includes(k)) say(`"${k}" isn't a field we use`);
  for (const [k, n] of [["name", 120], ["by", 60]]) if (!text(m[k], n)) say(`needs "${k}"`);
  // A building that OpenStreetMap doesn't have yet leaves it out. Then nothing opens when someone clicks the model.
  if (m.building !== undefined && (!ID.test(m.building) || !outlines.has(m.building))) say("\"building\" must be a map id on this map, or left out if the map doesn't have the building");
  if (m.replaces !== undefined && !(Array.isArray(m.replaces) && m.replaces.every((id) => ID.test(id)))) say("\"replaces\" must be a list of map ids");
  for (const k of ["partly", "hollow", "near"]) if (m[k] !== undefined && typeof m[k] !== "boolean") say(`"${k}" must be true or false`);
  if (!spot(m.at)) say("needs \"at\", as [latitude, longitude]");
  else if (Math.max(...project(center).to({ lat: m.at[0], lon: m.at[1] }).map(Math.abs)) > reach * 2) say("is outside this map");
  say(link(m.source, "source"));
  if (!OPEN.includes(m.license)) say(`"license" must be one of ${OPEN.join(", ")}`);
  if (!text(m.notes, 600)) say("needs \"notes\" of at most 600 characters, saying how the shape was made");
  if (m.gates !== undefined && !(Array.isArray(m.gates) && m.gates.length && m.gates.length <= 20 && m.gates.every((g) => g?.width >= 1 && g.width <= 30 && g.height >= 2 && g.height <= 30 && Array.isArray(g.ends) && g.ends.length === 2 && g.ends.every(spot)))) say('"gates" needs a width from 1 to 30 m, a height from 2 to 30 m and two ends for each');
  // A road stands over the lowest ground, by 200 m at most.
  const high = (h) => h > low && h <= low + 200;
  if (m.open !== undefined && m.open !== true) bad.push('"open" must be true, or left out');
  if (m.open && m.gates) bad.push('"open" lets people walk through every wall, so its "gates" do nothing. Leave one of them out');
  if (m.road !== undefined && !(high(m.road?.height) && m.road.width > 0 && m.road.width <= 100 && Array.isArray(m.road.ends) && m.road.ends.length === 2 && m.road.ends.every(spot))) say(`"road" needs a height from ${low} to ${low + 200} m, a width and two ends`);
  if (m.deck !== undefined && !(m.deck?.width > 0 && m.deck.width <= 40 && Array.isArray(m.deck.ends) && m.deck.ends.length === 2 && m.deck.ends.every(spot))) say('"deck" needs a width of at most 40 m and two ends');
  if (m.road?.along !== undefined && !(Array.isArray(m.road.along) && m.road.along.length > 1 && m.road.along.length <= 200 && m.road.along.every((q) => Array.isArray(q) && q.length === 3 && spot(q.slice(0, 2)) && high(q[2])))) say(`"road" needs "along" as a list of [latitude, longitude, height], with heights from ${low} to ${low + 200} m`);
  if (!Array.isArray(m.corners) || m.corners.length < 9 || m.corners.length % 3 || !m.corners.every(Number.isInteger)) return [...bad, "\"corners\" must be whole decimeters, three for each corner"];
  if (!Array.isArray(m.faces) || !m.faces.length) return [...bad, "needs \"faces\""];
  const count = m.corners.length / 3, at = [0, 0, 0];
  let wide = 0, top = 0;
  m.corners.forEach((d, i) => { at[i % 3] += d; if (i % 3 === 1) top = Math.max(top, at[1]); else wide = Math.max(wide, Math.abs(at[i % 3])); });
  if (wide > 5000) say("reaches more than 500 m from its own spot");
  if (top > 8500) say("is taller than 850 m");
  m.faces.forEach(([color, kind, ...f], i) => {
    if (!HEX.test(color ?? "")) say(`face group ${i + 1} needs a color such as #cdc3b1`);
    if (!KINDS.includes(kind)) say(`face group ${i + 1} must be ${KINDS.join(", ")}`);
    if (!f.length || f.length % 3 || !f.every((n) => Number.isInteger(n) && n >= 0 && n < count)) say(`face group ${i + 1} must list its corners in threes`);
  });
  if (JSON.stringify(m).length > 600 * 1024) say("is over the 600 KB limit for one model. Simplify it");
  return bad;
}

const SHOP = ["id", "name", "kind", "at", "cuisine", "address", "website", "hours", "level", "checked"];
/** `street.json` is made by a command, so only its shape is checked. */
export function checkStreet({ source, read, shops, timeZone, raised, buried }, { center, reach }) {
  if (!/OpenStreetMap/.test(source ?? "") || !DAY.test(read ?? "") || !Array.isArray(shops)) return ["must be made with npm run street"];
  const bad = [], ids = new Set(), { to } = project(center);
  try { new Intl.DateTimeFormat("en", { timeZone }); } catch { bad.push(`"${timeZone}" isn't a time zone`); }
  if (![...Object.keys(raised ?? {}), ...(buried ?? [])].every((id) => ID.test(id)) || !Object.values(raised ?? {}).every((v) => v === "bridge" || v >= 0)) bad.push("raised and buried buildings need map ids");
  for (const s of shops) {
    const say = (m) => m && bad.push(`${s.id}: ${m}`);
    if (!/^[nwr]\d+$/.test(s.id ?? "") || ids.has(s.id)) say("needs its own map id");
    ids.add(s.id);
    for (const k of Object.keys(s)) if (!SHOP.includes(k)) say(`"${k}" isn't a field we use`);
    if (!text(s.name, 200) || !text(s.kind, 100)) say("needs a name and a kind");
    if (!spot(s.at) || Math.max(...to({ lat: s.at[0], lon: s.at[1] }).map(Math.abs)) > reach * 2 + 200) say("is outside this map");
    if (s.website !== undefined) say(link(s.website, "website"));
  }
  return bad;
}
const whole = (v, least, most) => Number.isInteger(v) && v >= least && v <= most, sides = (v) => Array.isArray(v) && v.length === 2 && v.every((s) => s === 1 || s === 0 || s === null);
/** What the file can say about a street, and which values make sense. */
const STREET = {
  way: (v) => [1, -1, 0, "varies"].includes(v), lanes: (v) => whole(v, 1, 99) || (Array.isArray(v) && (v.length === 2 || v.length === 3) && v.every((n) => whole(n, 0, 99)) && v.some(Boolean)),
  mph: (v, kind) => whole(v, 1, 160) && kind.kmh === undefined, kmh: (v) => whole(v, 1, 160), sidewalk: sides, bikeLane: sides, drives: (v) => v === "left" || v === "right",
};
/** `road-facts.json` is made by a command for one list of streets. With any other list, every fact would be about the wrong street. */
export function checkRoadFacts({ source, license, read, drives, fits, names, kinds, roads, decks }, scene) {
  if (!/OpenStreetMap/.test(source ?? "") || license !== "ODbL" || !DAY.test(read ?? "") || !STREET.drives(drives) || !Array.isArray(names) || !Array.isArray(kinds)) return ["must be made with npm run road-facts"];
  if (fits !== fingerprint(scene)) return ["was made for other roads than the ones in scene.json. Run \"npm run road-facts\" for this place"];
  const bad = [];
  if (names[0] !== "" || !names.slice(1).every((n) => text(n, 300))) bad.push("each name must be words, after an empty one for streets without a name");
  kinds.forEach((kind, i) => { for (const [k, v] of Object.entries(kind)) if (!STREET[k]) bad.push(`"${k}" isn't a field we use`); else if (!i || !STREET[k](v, kind)) bad.push(`"${k}" can't be ${JSON.stringify(v)} in kind ${i}`); });
  for (const [what, column, lines] of [["roads", roads, scene.roads], ["decks", decks, scene.decks ?? []]]) for (const [k, list] of [["name", names], ["kind", kinds]]) {
    if (column?.[k]?.length !== lines.length) bad.push(`"${what}" needs a ${k} for each road in scene.json`);
    else if (!column[k].every((n) => whole(n, 0, list.length - 1))) bad.push(`"${what}" has a ${k} that isn't in the list`);
  }
  return bad;
}
const ABOUT = ["address", "hours", "entry", "record", "material", "website", "year", "architect", "style", "heritage", "named", "doubt"];
export function checkAbout({ license, read, names, buildings, areas, stories }) {
  if (license !== "ODbL" || !DAY.test(read ?? "") || !buildings || stories) return ["must be made with npm run about"];
  const bad = Object.entries(names ?? {}).filter(([q, n]) => !/^Q\d+$/.test(q) || !text(n.en, 300)).map(([q]) => `${q} needs a name in English`);
  for (const a of areas ?? []) if (!text(a.name, 100) || !Array.isArray(a.in) || !a.in.every((id) => ID.test(id))) bad.push("a neighborhood needs a name and its buildings");
  for (const [id, b] of Object.entries(buildings)) {
    const say = (m) => m && bad.push(`${id}: ${m}`);
    if (!ID.test(id)) say("isn't a map id");
    for (const k of Object.keys(b)) if (!ABOUT.includes(k)) say(`"${k}" isn't a field we use`);
    for (const k of ["website", "record"]) if (b[k] !== undefined) say(link(b[k], k));
    if (b.entry !== undefined && !["free", "ticket"].includes(b.entry)) say("\"entry\" must be free or ticket");
  }
  return bad;
}
/** What a park's named spot can be. */
const SPOTS = ["camp", "icefall"];
/** `named` in `place.json` lists more spots to name in a park, most important first. */
export const checkNamed = (named) => (Array.isArray(named) ? named : [{}]).filter((n) => !/^n\d+$/.test(n.id ?? "") || !SPOTS.includes(n.kind) || !text(n.name, 60)).map((n) => `"named" ${n.id ?? ""} needs an OpenStreetMap node as "id", a "name", and a "kind": ${SPOTS.join(" or ")}`);
const LANDMARK = ["id", "name", "names", "also", "wikidata", "shape"], BLOCK = ["ends", "width", "low", "high"];
/** The blocks that make a landmark clickable when the map has no building for it, such as a bridge. */
const checkBlocks = (shape) => (Array.isArray(shape) && shape.length > 0 && shape.length <= 20 && shape.every((b) => b && Object.keys(b).every((k) => BLOCK.includes(k)) && Array.isArray(b.ends) && b.ends.length === 2 && b.ends.every(spot) && String(b.ends[0]) !== String(b.ends[1]) && b.width > 0 && b.width <= 300 && b.low >= -20 && b.high > b.low && b.high <= 900) ? null : "needs a \"shape\" of 1 to 20 blocks, each with two \"ends\", a \"width\", and \"low\" and \"high\" in meters above the map's zero");
/** Private homes keep their building and nothing that says who lives there. */
export function checkPrivate(ids, { facts, about, shops, landmarks } = {}) {
  if (!Array.isArray(ids) || !ids.length || !ids.every((id) => /^[nwr]\d+$/.test(id))) return ['"private" must list the map ids of private homes, such as ["w123456"]'];
  const homes = new Set(ids), bad = [], shown = (id, what, file) => bad.push(`${id} is a private home, so take its ${what} out of ${file}`), listed = (l) => (Array.isArray(l) ? l : []).filter((x) => homes.has(x?.id));
  if (homes.size < ids.length) bad.push('"private" lists the same home twice');
  for (const id of homes) {
    for (const k of ["name", "website", "wikidata"]) if (facts?.[id]?.[k]) shown(id, k, "facts.json");
    for (const k of ["address", "website"]) if (about?.[id]?.[k]) shown(id, k, "about.json");
  }
  for (const s of listed(shops)) shown(s.id, "entry", "street.json");
  for (const l of listed(landmarks)) bad.push(`${l.id} is a landmark, so it can't be in "private" too`);
  return bad;
}

/** `landmarks` in `place.json` is the place's tour: its five best-known landmarks. `known` holds every id people can click. */
export function checkLandmarks(landmarks, known) {
  if (!Array.isArray(landmarks) || landmarks.length !== 5) return ["\"landmarks\" must list the place's top five landmarks for its tour. See \"List its five landmarks\" in AGENTS.md"];
  const bad = [], seen = new Set();
  landmarks.forEach((l, i) => {
    const say = (m) => bad.push(`landmark ${i + 1} (${l?.name ?? l?.id ?? "empty"}) ${m}`), ids = [l?.id, ...(Array.isArray(l?.also) ? l.also : [])];
    if (!text(l?.name, 60)) say("needs a \"name\" of at most 60 letters");
    for (const k of Object.keys(l ?? {})) if (!LANDMARK.includes(k)) say(`has "${k}", which isn't a field we use`);
    if (l?.also !== undefined && !Array.isArray(l.also)) say("needs a list of map ids in \"also\"");
    if (l?.shape !== undefined && checkBlocks(l.shape)) say(checkBlocks(l.shape));
    if (l?.wikidata !== undefined && !/^Q\d+$/.test(l.wikidata)) say("needs a \"wikidata\" such as Q243");
    for (const [k, n] of Object.entries(l?.names ?? {})) if (!LANGUAGES.includes(k) || !text(n, 80)) say(`has a name in "${k}" that can't be used`);
    for (const id of ids) {
      if (!known.has(id)) say(`can't be clicked, because ${id ?? "it"} isn't a building or a named sight on this map`);
      if (seen.has(id)) say(`repeats ${id}`);
      seen.add(id);
    }
  });
  return bad;
}
/** `sights.json` holds the pages of a park's peaks, waterfalls and other named spots. */
export function checkSights({ license, read, sights }) {
  if (license !== "ODbL" || !DAY.test(read ?? "") || !sights || Object.values(sights).some((s) => s.story)) return ["must be made with npm run sights"];
  return Object.entries(sights).filter(([id, s]) => !/^n\d+$/.test(id) || !text(s.name, 120) || !["peak", "fall", ...SPOTS].includes(s.kind) || s.at?.length !== 2 || !s.at.every(Number.isFinite) || (s.website && !/^https?:\/\//.test(s.website))).map(([id]) => `${id} needs a name, a kind and a spot`);
}

/** Every building's outline by map id, in half meters. */
export function outlinesOf(scene) {
  const out = new Map(), pairs = (f) => { const r = []; for (let i = 0; i < f.length; i += 2) r.push([f[i], f[i + 1]]); return r; };
  const add = (id, ring) => { if (id) out.set(id, [...(out.get(id) ?? []), ring]); };
  for (const [id, , ...f] of scene.buildings) add(id, pairs(f));
  for (const p of scene.parts ?? []) add(p[9], pairs(p.slice(10)));
  for (const m of scene.models ?? []) {
    const s = [0, 0, 0], xs = [], ys = [];
    for (let i = 0; i < m.corners.length; i += 3) { for (const j of [0, 1, 2]) s[j] += m.corners[i + j]; xs.push(s[0] / 5); ys.push(s[2] / 5); }
    const [a, b, c, d] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    add(m.id, [[a, b], [c, b], [c, d], [a, d]]);
  }
  return out;
}

export const placeFolders = (root = "places") => readdirSync(root).filter((c) => statSync(join(root, c)).isDirectory()).flatMap((c) => readdirSync(join(root, c)).filter((p) => statSync(join(root, c, p)).isDirectory()).map((p) => join(root, c, p)));

/** Waterfalls, and the country beyond the edge of a mountain map. */
export function checkWild({ hills, beyond, falls, reach }) {
  const bad = [];
  if (beyond) {
    const { half, across, ring, steps } = beyond, inner = across - 1 - 2 * ring;
    if (!hills) bad.push("\"beyond\" needs \"hills\" in the middle");
    else if (!(Number.isInteger(across) && ring > 0 && inner > 0) || steps?.length !== across * across || !steps.every(Number.isInteger)) bad.push("\"beyond\" isn't a full square of heights. Run \"npm run new\" again");
    else if (Math.abs((half * inner) / (across - 1) - hills.half) > 0.5) bad.push("\"beyond\" doesn't meet the edge of \"hills\". Run \"npm run new\" again");
  }
  for (const [name, tall, fame, ...path] of falls ?? []) if (!text(name, 120) || !(fame >= 0) || !(tall > 0 && tall < 1000) || path.length < 4 || path.length % 2 || !path.every((v) => Number.isInteger(v) && Math.abs(v) <= reach * 2.2)) bad.push(`the waterfall ${name} needs a name, a height and a path on this map`);
  return bad;
}

/** The most a visitor downloads to open a place. */
const DOWNLOAD = 10 * MB;
/** How much of a file a visitor downloads. Data travels compressed, a phone gets the small photos instead of the full ones, and preview pictures aren't part of the map. */
export const downloadOf = (name, bytes) => (/-small\.webp$|^preview\./.test(name) ? 0 : /\.webp$/.test(name) ? bytes.length : gzipSync(bytes).length);

/** Landmarks' detailed versions, which load only when someone comes close. Each needs a full file and a smaller one for phones. Its picture for phones may be there packed too. */
export function checkNear(ids, files, read) {
  const bad = [], wanted = ids.flatMap((id) => [`${id}.bin`, `${id}-small.bin`]), packed = ids.map((id) => `${id}-small.ktx2`);
  for (const f of files) if (!wanted.includes(f) && !packed.includes(f)) bad.push(`${f} belongs to no model with "near": true`);
  for (const f of wanted) {
    if (!files.includes(f)) { bad.push(`${f} is missing`); continue; }
    const file = read(f), size = file.length;
    // A phone gets the small file, so only the other one may be twice as heavy.
    const more = f.endsWith("-small.bin") ? 1 : 2;
    if (size > more * 600 * 1024) bad.push(`${f} downloads ${Math.round(size / 1024)} KB, over the ${more * 600} KB limit. Simplify it`);
    try {
      const bytes = gunzipSync(file, { maxOutputLength: 40 * MB }), long = bytes.readUInt32LE(0), h = JSON.parse(bytes.subarray(4, 4 + long).toString());
      if (h.faces > more * 130_000) bad.push(`${f} has ${h.faces} triangles, over the limit of ${(more * 130_000).toLocaleString("en")}`);
      if (4 + long + h.faces * 9 + h.corners * 15 + h.drawn * 4 + h.picture !== bytes.length) bad.push(`${f} is cut short`);
      else if (h.corners > more * 260_000) bad.push(`${f} has ${h.corners} corners, over the limit of ${(more * 260_000).toLocaleString("en")}`);
    } catch { bad.push(`${f} can't be read`); }
  }
  return bad;
}

/** `buses.json` holds the stops, the ways and the times of the buses, all from open data. */
export function checkBuses(b, { reach, sources = [] }) {
  const bad = [], again = 'Run "npm run buses" again', whole = Number.isSafeInteger;
  const pair = (p) => Array.isArray(p) && p.length === 2 && p.every(whole), on = (p) => pair(p) && p.every((v) => Math.abs(v) <= reach * 10 + 200);
  const text = (value) => typeof value === "string" && value.trim().length > 0;
  const date = (d) => text(d) && DAY.test(d) && new Date(d).toJSON()?.slice(0, 10) === d;
  const index = (list, i) => whole(i) && i >= 0 && i < list.length;
  for (const k of ["lines", "stops", "shelters", "paths", "routes"]) if (!Array.isArray(b?.[k])) return [`needs a list of "${k}". ${again}`];
  if (!b.routes.length) bad.push(`needs at least one route. ${again}`);
  if (!date(b.day) || !date(b.read)) bad.push(`needs the "day" of the timetable and the day it was "read". ${again}`);
  try { new Intl.DateTimeFormat("en", { timeZone: b.timeZone ?? "" }); } catch { bad.push("needs a real \"timeZone\", such as Europe/Berlin"); }
  // Timetables are free to use, but nearly always ask for credit.
  if (!Array.isArray(b.source) || !b.source.length || !b.source.every((s) => text(s) && text(s.split(",")[0]))) bad.push('needs a nonempty "source" list');
  else for (const s of b.source) {
    const name = s.split(",")[0].trim();
    if (!sources.some((x) => x.name?.includes(name))) bad.push(`uses data from ${name}, so credit it in "sources" in place.json`);
  }
  if (!text(b.license)) bad.push('needs a "license" for the timetable');
  b.lines.forEach((l, i) => { if (!text(l?.ref) || !["bus", "small", "van"].includes(l.kind) || (l.by !== undefined && !text(l.by))) bad.push(`line ${i + 1} needs a "ref" and a "kind": bus, small or van`); });
  const shape = (points, min) => Array.isArray(points) && points.every(pair) && new Set(points.map(String)).size >= min;
  b.shelters.forEach((ring, i) => {
    if (!shape(ring, 3)) bad.push(`shelter ${i + 1} needs an outline with at least three distinct points. ${again}`);
  });
  b.stops.forEach((s, i) => {
    if (!text(s?.name) || !on(s.at) || !Number.isFinite(s.turn) || s.turn < 0 || s.turn > 360 || !Array.isArray(s.lines) || !s.lines.every((l) => index(b.lines, l)))
      bad.push(`stop ${s?.name ?? i + 1} needs a name, a spot on the map, the way buses drive past and its lines. ${again}`);
    if ((s?.platform !== undefined && !shape(s.platform, 3)) || (s?.lane !== undefined && !shape(s.lane, 2)))
      bad.push(`stop ${i + 1} has an invalid platform or lane. ${again}`);
  });
  const long = b.paths.map((p, i) => {
    if (!Array.isArray(p) || p.length < 4 || p.length % 2 || !p.every(whole)) {
      bad.push(`path ${i + 1} must be pairs of whole decimeters. ${again}`);
      return 0;
    }
    const n = wayOf(p).long;
    if (!n) bad.push(`path ${i + 1} has no length. ${again}`);
    return n;
  });
  b.routes.forEach((r, i) => {
    const calls = r?.calls, name = `route ${i + 1} (${b.lines[r?.line]?.ref ?? "?"} to ${r?.to})`;
    if (!index(b.lines, r?.line) || !index(b.paths, r?.path) || !Array.isArray(calls) || !calls.length || !calls.every((c) => Array.isArray(c) && c.length === 5 && index(b.stops, c[0])))
      return bad.push(`${name} names a line, path or stop that isn't there. ${again}`);
    if (!text(r.to) || !whole(r.long) || r.long <= 0 || !Array.isArray(r.ends) || r.ends.length !== 2 || !r.ends.every((v) => v === 0 || v === 1))
      bad.push(`${name} needs a destination, positive duration and two end flags. ${again}`);
    if (calls.some(([, at, come, go, due], k) => !Number.isFinite(at) || ![come, go, due].every(whole) || come < 0 || go > r.long || due > go || at < 0 || at > long[r.path] + 1 || go < come || (k && (at < calls[k - 1][1] || come < calls[k - 1][3])))) bad.push(`${name} goes back in time or leaves its path. ${again}`);
    else if (calls.some(([, at, come], k) => k && (at - calls[k - 1][1]) / Math.max(1, come - calls[k - 1][3]) > 36)) bad.push(`${name} drives faster than 130 km/h between two stops. ${again}`);
    if (!Array.isArray(r.starts) || !r.starts.length || r.starts.some((s, k) => !whole(s) || s < 0 || s > 2 * 86400 || (k && s < r.starts[k - 1]))) bad.push(`${name} needs its "starts" in order, in seconds after midnight. ${again}`);
  });
  return bad;
}

/** `walls.json` holds the color of each building's walls, by its map id. The colors must be the ones on the map. */
export function checkWalls({ source, read, measured, guessed }, { sources = [] }, scene) {
  const bad = [], all = { ...guessed, ...measured }, again = "Run \"npm run walls\" again";
  if (!measured || !guessed) return ["needs \"measured\" and \"guessed\", each with colors by map id"];
  if (!text(source?.name, 200) || !text(source?.license, 80) || !DAY.test(read ?? "")) bad.push("needs its \"source\", with a name and a license, and the day it was \"read\"");
  else if (!sources.some((s) => s.url === source.url)) bad.push(`uses data from ${source.name}, so credit it in "sources" in place.json. ${again}`);
  const wrong = Object.entries(all).find(([id, c]) => !/^[wrn]\d+$/.test(id) || !/^#[0-9a-f]{6}$/.test(c)), twice = Object.keys(measured).find((id) => guessed[id]);
  if (wrong) bad.push(`${wrong[0]} needs a map id and a color such as #cdc3b1`);
  if (twice) bad.push(`${twice} is both measured and guessed`);
  const other = scene?.parts?.find((p) => all[p[9]] && p[6] !== all[p[9]]);
  if (other) bad.push(`${other[9]} has another color on the map. ${again}`);
  return bad;
}

/** `water.json` holds the beds of streams and the shores of lakes, which fit only the ground they were made for. */
export function checkWater(w, { reach, across }) {
  const bad = [], again = 'Run "npm run water" again', far = reach * 10 + 4000, name = (o, i) => o?.name ?? i + 1;
  for (const k of ["fill", "streams", "lakes", "bridges"]) if (!Array.isArray(w[k])) return [`needs a list of "${k}". ${again}`];
  if (!across) return ["needs a map with ground heights, because water lies below its banks"];
  if (w.across !== across) return [`was made for other ground heights. ${again}`];
  /** Rows of whole numbers, each the change from the one before it. */
  const rows = (flat, n) => { if (!Array.isArray(flat) || !flat.length || flat.length % n || !flat.every(Number.isInteger)) return null; const at = Array(n).fill(0), out = []; for (let i = 0; i < flat.length; i += n) out.push(at.map((_, k) => (at[k] += flat[i + k]))); return out; };
  const off = (l) => l.some(([x, y]) => Math.abs(x) > far || Math.abs(y) > far);
  const fill = w.fill.length ? rows(w.fill.filter((_, i) => i % 2 === 0), 1) : [];
  if (!fill || w.fill.length % 2 || fill.some(([k], i) => k < 0 || k >= across ** 2 || (i && k <= fill[i - 1][0]))) bad.push(`"fill" must name corners of the ground in order. ${again}`);
  w.streams.forEach((s, i) => {
    const l = rows(s?.cuts, 7);
    if (!l || l.length < 2 || off(l) || ![0, 1, 2].includes(s.kind) || s.ends?.length !== 2) bad.push(`stream ${name(s, i)} needs a kind, two ends and cross sections on the map. ${again}`);
    else if (l.some((c, k) => k && c[2] > l[k - 1][2])) bad.push(`stream ${name(s, i)} flows uphill. ${again}`);
    else if (l.some(([, , , a, b, c, d]) => a <= 0 || b <= 0 || c < a || d < b)) bad.push(`stream ${name(s, i)} is wider than its banks. ${again}`);
  });
  w.lakes.forEach((l, i) => { const ring = rows(l?.shore, 4); if (!ring || ring.length < 3 || off(ring) || !Number.isInteger(l.level) || !/^[wr]\d+$/.test(l.id ?? "") || l.islands?.some((r) => !rows(r, 2))) bad.push(`lake ${name(l, i)} needs its map id, a level and a shore on the map. ${again}`); });
  w.bridges.forEach((b, i) => { if (b?.length !== 7 || !b.every(Number.isInteger) || off([b]) || !(b[3] > 0) || ![0, 1, 2, 3, 4].includes(b[6])) bad.push(`bridge ${i + 1} needs a spot on the map, a size and a kind. ${again}`); });
  return bad;
}

/** Names each stream of `water.json` with two parts that run against each other: both end at the same spot, and neither a lake nor another stream takes their water. */
export function headOn({ streams, lakes }) {
  const lines = streams.map((s) => undo(s.cuts, UNITS)), shores = lakes.map((l) => undo(l.shore, [10, 10, 10, 10])), found = new Set();
  const taken = ([x, y], ...own) => [...lines.filter((l) => !own.includes(l)), ...shores].some((l) => beside(l, x, y) < 6);
  streams.forEach(({ name }, i) => { if (name) for (let j = 0; j < i; j++) { const a = lines[i], b = lines[j]; if (streams[j].name === name && Math.hypot(a.at(-1)[0] - b.at(-1)[0], a.at(-1)[1] - b.at(-1)[1]) < 3 && !taken(a.at(-1), a, b)) found.add(name); } });
  return [...found];
}

const credited = (b, sources) => (sources.some((x) => x.name === b.source && x.license === b.license) ? [] : [`uses data from ${b.source ?? "a source it doesn't name"}, so credit it with the same name and license in "sources" in place.json`]);

/** `lines.json` holds the fences, walls, hedges and steps of the map, each with its id, its kind and how tall it is in tenths of a meter, or 0 where nobody wrote it down. */
export function checkLines(file, { center, reach }) {
  const again = 'Run "npm run lines" again', bad = [], to = metersFrom(center);
  if (day(file.read)) bad.push(`needs the day the map was "read". ${again}`);
  if (!text(file.source, 200) || file.license !== "ODbL-1.0") bad.push(`needs its "source" and "license". ${again}`);
  if (Object.entries(file.skip ?? {}).some(([id, why]) => !ID.test(id) || !text(why, 200))) bad.push('"skip" needs map ids such as "w123456", each with the reason in a few words');
  const wrong = (Array.isArray(file.lines) ? file.lines : [null]).find((l) => !Array.isArray(l) || !ID.test(l[0]) || !Object.hasOwn(STANDS, l[1]) || !(l[2] >= 0 && l[2] <= 100) || l.length < 7 || l.length % 2 === 0 || !l.slice(3).every(Number.isInteger) || unpacked(l.slice(3)).map(to).some((p) => p.some((v) => Math.abs(v) > reach + 200)));
  if (wrong !== undefined) bad.push(`has the line ${JSON.stringify(wrong).slice(0, 60)}, which is off the map or of a kind that can't be drawn. ${again}`);
  return bad;
}
/** `street-things.json` holds the lamps, benches and signs beside the streets, in tenths of a meter from the center. */
export function checkStreetThings(b, { reach, sources = [] }) {
  const again = 'Run "npm run things" again', bad = credited(b, sources), far = reach * 10 + 1500, near = (v) => Number.isInteger(v) && Math.abs(v) <= far, turn = (v) => Number.isInteger(v) && v >= 0 && v < 360;
  const lists = { lamps: 4, usual: 4, benches: 4, tables: 3, bins: 2, letters: 3, bollards: 3, guides: 4, boards: 4, signs: 4, signals: 2 };
  if (day(b.read)) bad.push(`needs the day the map was "read". ${again}`);
  if (Object.keys(lists).some((k) => !Array.isArray(b[k]))) return [...bad, `needs its lists of ${Object.keys(lists).join(", ")}. ${again}`];
  if (Object.entries(b.skip ?? {}).some(([id, why]) => !ID.test(id) || !text(why, 200))) bad.push('"skip" needs map ids such as "n123456", each with the reason in a few words');
  for (const [k, n] of Object.entries(lists)) {
    const wrong = b[k].find((t) => !Array.isArray(t) || t.length < n || !near(t[0]) || !near(t[1]) || (["lamps", "usual", "benches", "tables", "letters", "boards", "signs"].includes(k) && !turn(t[2])));
    if (wrong) bad.push(`"${k}" has ${JSON.stringify(wrong).slice(0, 60)}, which is off the map or has no direction. ${again}`);
  }
  for (const [, , , tall] of [...b.lamps, ...b.usual]) if (!(tall >= 2.5 && tall <= 16)) { bad.push(`has a lamp of ${tall} m. ${again}`); break; }
  // What stands along a line, and bushes, come only from the extras.
  const known = (kinds, n) => Object.values(kinds)[n] !== undefined;
  for (const [k, kinds] of [["fences", FENCES], ["hedges", HEDGES], ["shrubs", HEDGES], ["barriers"], ["steps"]]) if (b[k]?.some((t) => (kinds && !known(kinds, t[0])) || t.length < HEADS[k] + 4 || (t.length - HEADS[k]) % 2 || !t.slice(HEADS[k]).every(near))) bad.push(`"${k}" has one of a kind that can't be drawn, or off the map`);
  if (b.bushes?.some(([e, n, kind]) => !near(e) || !near(n) || !known(HEDGES, kind))) bad.push('"bushes" has one of a kind that can\'t be drawn, or off the map');
  if ([...b.lamps, ...b.usual].some(([, , , , kind]) => kind !== undefined && !known(LAMPS, kind))) bad.push("has a lamp of a kind that can't be drawn");
  const plate = b.signs.flatMap((s) => s.slice(3)).find((p) => typeof p !== "string" || !SIGNS[faceOf(p)[0]] || p.length > 120);
  if (plate !== undefined) bad.push(`has the sign ${JSON.stringify(plate)}, which can't be drawn yet. Add it to engine/street-signs.ts`);
  return bad;
}

/** Whether a line of whole numbers, each point as the change from the one before, stays within so much of the center. */
const staysIn = (d, far) => { let x = 0, y = 0; for (let i = 0; i < d.length; i += 2) { x += d[i]; y += d[i + 1]; if (!(Math.abs(x) <= far && Math.abs(y) <= far)) return false; } return d.every(Number.isInteger); };
/** `parking.json` holds the places to park, and the lines between cars. */
export function checkParking(b, { reach, sources = [] }) {
  const again = 'Run "npm run things" again', bad = credited(b, sources), far = reach * 10 + 5000;
  if (day(b.read)) bad.push(`needs the day the map was "read". ${again}`);
  if (!Array.isArray(b.lots) || !Array.isArray(b.rows)) return [...bad, `needs its "lots" and "rows". ${again}`];
  if (b.lots.some(([paved, ...d]) => ![0, 1, 2, 3, 4].includes(paved) || d.length < 6 || d.length % 2 || !staysIn(d, far))) bad.push(`has a lot in "lots" that is off the map or has no paving from 0 to 4. ${again}`);
  for (const k of ["rows", "whole"]) if ((b[k] ?? []).some(([wide, ...d]) => !(wide >= 5 && wide <= 60) || d.length < 8 || d.length % 4 || !staysIn(d, far))) bad.push(`has a row in "${k}" without a width from 5 to 60 centimeters, or with fewer than two lines`);
  return bad;
}

/** `relief.json` holds heights between the corners of the map's own ground, which count from the heights it was made for. */
export function checkRelief(r, hills) {
  const again = 'Run "npm run relief" again', read = (t) => (typeof t === "string" ? numbersOf(t) : []), count = (t) => read(t).length, cuts = read(r.cuts);
  if (!hills) return ["needs a map with ground heights, because it makes them finer"];
  if (r.across !== hills.across || r.stamp !== stampOf(hills)) return [`was made for other ground heights. ${again}`];
  if (!(Number.isInteger(r.unit) && r.unit > 0 && r.unit <= 100)) return [`needs its "unit" in centimeters. ${again}`];
  if (cuts.length !== r.across ** 2 || !cuts.every((c) => c >= 0 && c <= DEEPEST)) return [`needs a number from 0 to ${DEEPEST} in "cuts" for each square. ${again}`];
  const wanted = middlesIn(r.across, cuts);
  return count(r.corners) !== r.across ** 2 || r.middles?.length !== DEEPEST || !wanted.every((n, i) => count(r.middles[i]) === n) ? [`is cut short. ${again}`] : [];
}

/** `parked-cars.json` holds the cars that an aerial photo shows on parking lots, one after the other. */
export function checkParkedCars(b, { reach, sources = [] }) {
  const bad = credited(b, sources), far = reach * 10;
  if (day(b.read)) bad.push('needs the day the photo was "read"');
  if (![b.paints, b.grounds].every((l) => Array.isArray(l) && l.length && l.every((c) => HEX.test(c))) || !Array.isArray(b.cars)) return [...bad, 'needs its "paints" and "grounds" as colors such as "#e9eae8", and its "cars"'];
  let x = 0, y = 0;
  b.cars.forEach((c, i) => {
    const [kind, east, north, turn, size, paint, ground, shade, coarse = 1] = c;
    x += east; y += north;
    const ok = c.length <= 9 && whole(kind, 0, PARKED.length - 1) && whole(turn, 0, 359) && whole(size, 80, 120) && whole(paint, 0, b.paints.length - 1) && whole(ground, 0, b.grounds.length - 1) && whole(shade, 0, 60) && coarse === 1;
    if (!ok) bad.push(`car ${i + 1} needs its kind, spot, direction, size from 80 to 120 percent, paint, ground, and the length of its shadow in tenths of a meter`);
    else if (!(Math.abs(x) <= far && Math.abs(y) <= far)) bad.push(`car ${i + 1} is off the map`);
  });
  return bad;
}

/** What stands on the ground and can have real windows: sections and plain blocks, each with its map id, its height in half meters and its outline. */
export const standingOn = ({ parts = [], buildings = [] }) => [...parts.filter((p) => !p[1]).map((p) => ({ id: p[9], top: p[0], ring: p.slice(10) })), ...buildings.map(([id, top, ...ring]) => ({ id, top, ring, plain: true }))];
/** `fronts.json` holds walls with their windows as they really are, in the form of `Front` in engine/parts.ts. A wall is found by its two corners, so it no longer counts once its building changes. */
export function checkFronts(b, { sources = [] }, standing = []) {
  const bad = credited(b, sources);
  if (day(b.read)) bad.push('needs the day the photos were "read"');
  if (!b.walls || !Object.keys(b.walls).length) return [...bad, 'needs "walls" by map id'];
  const cornersOf = (ring) => Array.from({ length: ring.length / 2 }, (_, i) => ring.slice(2 * i, 2 * i + 2)), of = Map.groupBy(standing, (s) => s.id);
  for (const [id, walls] of Object.entries(b.walls)) walls.forEach((front, i) => {
    const [ax, ay, bx, by, made, color, ...holes] = front, wall = `wall ${i + 1} of ${id}`, own = of.get(id) ?? [], long = Math.hypot(bx - ax, by - ay) * 5;
    if (!own.some(({ ring }) => sideOf(ring, front) >= 0)) bad.push(`${wall} isn't on the map, so read it again or take it out`);
    if (!whole(made, 1, 3) || (color !== "" && !HEX.test(color))) bad.push(`${wall} needs what it is made of, from 1 to 3, and a color such as #cdc3b1, or ""`);
    if (color && own.some((s) => s.plain)) bad.push(`${wall} belongs to a plain block, which takes its colors from its number, so its color has to be ""`);
    if (holes.length % 5) bad.push(`${wall} needs five numbers for each window or door`);
    else for (let k = 0; k < holes.length; k += 5) {
      const [left, low, wide, high, kind] = holes.slice(k, k + 5), at = `window ${k / 5 + 1} on ${wall}`, far = (left + wide / 2) / long;
      if (!(whole(left, 0, Infinity) && whole(low, 0, 400) && whole(wide, 3, 400) && left + wide <= long + 1 && whole(high, 3, 99) && whole(kind, 0, 6))) bad.push(`${at} doesn't fit on it`);
      // Five centimeters in front of it, there may be no other section of its building.
      else if (own.some(({ top, ring }) => top * 5 > low + high / 2 && inside([ax + (bx - ax) * far + ((by - ay) / long) * 0.5, ay + (by - ay) * far - ((bx - ax) / long) * 0.5], cornersOf(ring)))) bad.push(`${at} is hidden behind another section, so put it on that one`);
      if (isDoor(kind) && low > 9) bad.push(`${at} is a front door above the ground. Make a door to a balcony a window, so 0`);
      for (let j = 0; j < k; j += 5) if (left < holes[j] + holes[j + 2] && holes[j] < left + wide && low < holes[j + 1] + holes[j + 3] && holes[j + 1] < low + high) bad.push(`${at} lies over window ${j / 5 + 1}, and both would flicker`);
    }
  });
  return bad;
}

/** `strolls.json` holds the lines that people walk along in pedestrian streets. */
export function checkStrolls(b, { reach, sources = [] }) {
  const again = 'Run "npm run strolls" again', bad = credited(b, sources);
  if (day(b.read)) bad.push(`needs the day the map was "read". ${again}`);
  if (!Array.isArray(b.ways) || !b.ways.length || b.ways.length > 200) return [...bad, `needs 1 to 200 "ways". ${again}`];
  b.ways.forEach((d, i) => { if (!Array.isArray(d) || d.length < 4 || d.length % 2 || !staysIn(d, reach * 10)) bad.push(`way ${i + 1} is off the map, or isn't a line of whole tenths of a meter. ${again}`); });
  if (b.room?.length !== b.ways.length || b.ways.some((d, i) => b.room[i]?.length !== d?.length / 2 - 1 || !b.room[i].every((v) => Number.isInteger(v) && v >= 0))) bad.push(`needs the "room" beside every piece of its ways, in whole tenths of a meter. ${again}`);
  return bad;
}

/** `sports.json` holds the made-up people who play and train on sports grounds, and what each of them does at every second. */
export function checkSports(b, { sources = [] }) {
  const bad = credited(b, sources), number = Number.isFinite, spots = (list) => Array.isArray(list) && list.length > 1 && list.every((p) => p.length === 2 && p.every(number));
  if (day(b.read)) bad.push('needs the day the movements were "read"');
  if (!text(b.notes, 400)) bad.push('needs "notes" that say what is made up');
  if (!Array.isArray(b.places) || !b.places.length) return [...bad, 'needs "places"'];
  for (const place of b.places) {
    if (!(number(place.at?.[0]) && number(place.at?.[1]) && number(place.facing) && number(place.high))) bad.push(`${place.id} needs the spot it is "at", the direction it is "facing", and how "high" its floor lies`);
    for (const { id, takes, rank, people, balls = [] } of place.sessions ?? []) {
      const of = `${place.id}, ${id}`;
      if (!(takes > 0 && rank >= 0 && rank <= 1 && people?.length)) { bad.push(`${of} needs how long it "takes", its "rank" from 0 to 1, and "people"`); continue; }
      people.forEach(({ who, size, seed, top, legs, hair, does }, i) => {
        const one = `${of}, person ${i + 1}`;
        if (!ATHLETES.some((f) => f.name === who)) bad.push(`${one} is a figure that doesn't exist: ${who}`);
        if (!(size > 0.8 && size < 1.2 && number(seed) && [top, legs, hair].every((c) => HEX.test(c)))) bad.push(`${one} needs a size from 0.8 to 1.2, a seed, and the colors of top, trousers and hair`);
        if (!does?.length || does.some((d, k) => !(d.from >= (k ? does[k - 1].from + 0.1 : 0) && d.from < does[0].from + takes))) return bad.push(`${one} needs steps in the order in which they happen, all of them within one round of ${takes} seconds`);
        // Someone with a single way goes round and round.
        if (does.length === 1 && does[0].way && (does[0].move === "walk" || !spots(does[0].way) || String(does[0].way[0]) !== String(does[0].way.at(-1)))) bad.push(`${one} needs a way that ends where it starts, and a movement that repeats, to go round and round`);
        for (const { move, at, way } of does) {
          const go = SPORTS[move]?.speed > 0 || move === "walk";
          if (!SPORTS[move] && move !== "stand" && move !== "walk") bad.push(`${one} does a movement that doesn't exist: ${move}`);
          else if (go ? !spots(way) : !(at?.length === 3 && at.every(number))) bad.push(`${one} needs ${go ? `a "way" for` : `the spot and the direction "at" which there is`} the movement ${move}`);
        }
      });
      balls.forEach((list, i) => { if (!(list.length > 1 && list[0][0] === 0 && list.at(-1)[0] === takes && list.every((m, k) => m.length === 4 && m.every(number) && m[3] >= 0 && (!k || m[0] > list[k - 1][0])) && [1, 2, 3].every((k) => Math.abs(list[0][k] - list.at(-1)[k]) < 0.05))) bad.push(`${of}, ball ${i + 1} needs moments from second 0 to ${takes}, in their order, and ends where it starts`); });
    }
  }
  return bad;
}

/** `bumps.json` holds how high the ground is drawn where small wheels feel it. */
export function checkBumps(b, { reach, sources = [] }) {
  const bad = credited(b, sources);
  if (!(b.step >= 0.1 && b.step <= 1)) return [...bad, 'needs the "step" from one spot to the next, from 0.1 to 1 meter'];
  if (!Array.isArray(b.rows) || !b.rows.length) return [...bad, 'needs "rows" of heights'];
  const far = reach / b.step, taken = new Set();
  b.rows.forEach((row, i) => {
    const [east, south, first, ...changes] = Array.isArray(row) ? row : [], where = `row ${i + 1}`;
    if (first === undefined || !row.every(Number.isInteger)) return bad.push(`${where} needs whole numbers: where it starts, its height and the changes after it`);
    if (Math.abs(south) > far || east < -far || east + changes.length > far) bad.push(`${where} is off the map`);
    // Twice the centimeters, so this is a step of 1.5 meters.
    if (changes.some((by) => Math.abs(by) > 300)) bad.push(`${where} has a step that nothing could drive over. Run its script again`);
    for (let k = 0; k <= changes.length; k++) { const key = `${east + k},${south}`; if (taken.has(key)) return bad.push(`${where} has a spot that another row has too`); taken.add(key); }
  });
  return bad;
}

/** `fauna.json` holds the made-up homes of animals, by kind. */
export function checkFauna(b, { reach, sources = [] }) {
  const again = 'Run "npm run fauna" again', bad = credited(b, sources), least = [-Infinity, -Infinity, 0, 1, 0, 0, 0, 0], most = [Infinity, Infinity, 500, 40, 100, 359, 2000, 100];
  if (day(b.read)) bad.push(`needs the day the map was "read". ${again}`);
  if (!b.homes || !Object.keys(b.homes).length) return [...bad, `needs "homes". ${again}`];
  for (const [kind, rows] of Object.entries(b.homes)) {
    if (!LIVES[kind]) { bad.push(`${kind} isn't an animal that the viewer can draw`); continue; }
    if (!Array.isArray(rows) || !rows.length || rows.length % HOME.length) { bad.push(`the homes of ${kind} need ${HOME.length} numbers each. ${again}`); continue; }
    let x = 0, y = 0;
    for (let i = 0; i < rows.length; i += HOME.length) {
      const row = rows.slice(i, i + HOME.length);
      x += row[0]; y += row[1];
      if (!row.every((v, k) => Number.isInteger(v) && v >= least[k] && v <= most[k])) bad.push(`home ${i / HOME.length + 1} of ${kind} has a number that doesn't fit: ${HOME.join(", ")}. ${again}`);
      else if (Math.abs(x) > reach * 10 || Math.abs(y) > reach * 10) bad.push(`home ${i / HOME.length + 1} of ${kind} is off the map. ${again}`);
    }
  }
  return bad;
}

/** `fields.json` holds the fields around a place and what farmers say they grow on them. */
export function checkFields(b, { reach, sources = [] }) {
  const again = 'Run "npm run fields" again', whole = (n) => Number.isInteger(n), most = (reach + 400) / b.step, bad = credited(b, sources);
  if (!(b.step > 0) || !Array.isArray(b.crops) || !Array.isArray(b.fields)) return [...bad, `needs its "step", "crops" and "fields". ${again}`];
  if (!whole(b.year) || b.year < 2000 || b.year > new Date().getUTCFullYear() + 1) bad.push(`needs the "year" of the report. ${again}`);
  b.crops.forEach((c, i) => { if (!text(c?.[0], 80) || !(whole(c[1]) && c[1] >= 0 && c[1] < CROP_KINDS.length) || ![undefined, 1].includes(c[2])) bad.push(`crop ${i + 1} needs a name and the number of its kind. ${again}`); });
  b.fields.forEach(([crop, area, rings, way = 0] = [], i) => {
    const ok = b.crops[crop] && area > 0 && rings?.length && rings.every((r) => r.length >= 6 && r.length % 2 === 0 && r.every(whole)) && whole(way) && way >= 0 && way < 180;
    if (!ok) return bad.push(`field ${i + 1} needs a crop from the list, its area, rings of whole steps, and a way from 0 to 179 if it has one. ${again}`);
    // A field may start on the map and end beyond it.
    let x = 0, y = 0, on = false;
    for (let k = 0; k < rings[0].length; k += 2) { x += rings[0][k]; y += rings[0][k + 1]; on ||= Math.abs(x) <= most && Math.abs(y) <= most; }
    if (!on) bad.push(`field ${i + 1} is off the map. ${again}`);
  });
  return bad;
}

/** `past-years.json` lists the old maps and photos of a place, the oldest first, for `npm run past`. */
export function checkPastYears({ years }) {
  if (!Array.isArray(years) || !years.length) return ['needs a list of "years"'];
  const real = (v) => /^\d{4}$/.test(v) && Number(v) <= new Date().getFullYear();
  return years.flatMap(({ id, map, fill } = {}, i) => [
    ...(typeof id === "string" && real(id) && (!i || Number(id) > Number(years[i - 1].id)) ? [] : [`needs its years as text such as "1962", from the oldest on, but has ${JSON.stringify(id)}`]),
    ...(map === undefined || MAPS[map] ? [] : [`${id} can only be one of the maps ${Object.keys(MAPS).join(" and ")}`]),
    ...(fill === undefined || (!map && Number.isInteger(fill) && real(fill)) ? [] : [`${id} needs the year of another flight in "fill", as a number`]),
  ]);
}
/** `flood.json` says which pictures of deep water the folder `flood` holds. `names` are the files there, and `now` is what `stampFor` says about the ground today. */
export function checkFlood({ reach, tiles, read, ground }, { reach: own, sources = [] }, names, now) {
  const again = 'Run "npm run flood" again', wide = FLOOD_TILE * FLOOD_SIZE;
  if (!Number.isInteger(tiles) || tiles < 1 || !(reach >= tiles * wide)) return [`needs how far it reaches, and how many "tiles" there are each way. ${again}`];
  const all = new Set(["whole.webp", "whole-small.webp", "lift.webp", ...Array.from({ length: (2 * tiles) ** 2 }, (_, i) => `${(i % (2 * tiles)) - tiles}_${Math.floor(i / (2 * tiles)) - tiles}.webp`)]), here = new Set(names.filter((n) => n !== ".DS_Store")), missing = [...all].filter((n) => !here.has(n)), odd = [...here].filter((n) => !all.has(n));
  return [
    ...(ground !== now ? [`was made for other ground, other streams or an older form of the pictures, so the water would be wrong. ${again}`] : []), ...(tiles * wide < own ? [`ends before the map does. ${again}`] : []), ...(day(read) ? [`needs the day it was "read". ${again}`] : []),
    ...(missing.length ? [`${missing.length} pictures are missing in flood/, such as ${missing[0]}. ${again}`] : []), ...(odd.length ? [`flood/ holds files that nothing uses, such as ${odd[0]}`] : []),
    ...(sources.some((s) => /BKG/.test(s.name)) ? [] : ['"sources" in place.json must credit the BKG, whose maps these are']),
  ];
}
/** `bore.json` is the record of one deep public borehole. The shaft needs room in the place, and its scans of rock and finds in `shaft/`, whose names are in `names`. */
export function checkBore({ at, year, deep, heat, gap, dips, toward, layers, finds }, { center, reach }, names) {
  const deeper = (list, least) => Array.isArray(list) && list.length >= least && list.every((v, i) => Array.isArray(v) && Number.isFinite(v[0]) && v[0] >= 0 && (!i || v[0] >= list[i - 1][0]));
  if (!spot(at) || !(deep > 0) || !deeper(layers, 1)) return ['needs where the borehole is, how "deep" it goes, and its "layers" from the top down'];
  const [x, y] = metersFrom(center)(at), kinds = [...Object.keys(SCANS), "lost"], turns = dips?.filter?.(([d]) => d === gap).length, real = Number.isFinite;
  const stands = Array.isArray(finds) && finds.every((s, i) => s?.at >= (finds[i - 1]?.at ?? 0) && s.at <= deep && (s.facing === undefined || real(s.facing)) && Array.isArray(s.items) && s.items.every((f) => NAME.test(f?.model ?? "") && f.wide > 0 && f.wide <= 2 && (f.x === undefined || real(f.x)) && (f.turn === undefined || (f.turn?.length === 3 && f.turn.every(real)))));
  const needed = stands && layers.every(([, kind]) => kinds.includes(kind)) ? filesOf({ layers, finds }) : null, lost = needed?.filter((f) => !names.includes(f)) ?? [], odd = needed && !lost.length ? names.filter((f) => f !== ".DS_Store" && !needed.includes(f)) : [];
  return [
    ...(Math.max(Math.abs(x), Math.abs(y)) + 2 * HALF > reach ? ["is off the map"] : []), ...(Number.isInteger(year) && year > 1800 && year <= new Date().getFullYear() ? [] : ['needs the "year" when it was drilled']),
    ...layers.flatMap(([to, kind, color, words], i) => (kinds.includes(kind) && HEX.test(color ?? "") && text(words, 300) && to > (layers[i - 1]?.[0] ?? 0) ? [] : [`layer ${i + 1} needs its end, one of the kinds ${kinds.join(", ")}, a color, and what the record says`])),
    ...(layers.at(-1)[0] === deep ? [] : ["its last layer must end where the borehole does"]), ...(layers.some(([to]) => to === gap) ? [] : ['"gap" must be the end of a layer']),
    ...(deeper(heat, 2) && heat[0][0] === 0 && heat.at(-1)[0] >= deep && heat.every(([, v]) => Number.isFinite(v)) ? [] : ['"heat" needs the temperature from the top to the bottom']),
    ...(deeper(dips, 2) && turns === 2 && dips.every(([, v]) => v >= 0 && v < 60) ? [] : ['"dips" needs how steeply the strata lie, with "gap" twice']),
    ...(real(toward) ? [] : ['"toward" needs the direction in which the strata go down']),
    ...(stands ? [] : ['"finds" needs a list of stops from the top down, each with "at" and its "items", and each of those with the name of its "model" and how "wide" it is shown']),
    ...(lost.length ? [`${lost.length} files are missing in shaft/, such as ${lost[0]}`] : []), ...(odd.length ? [`shaft/ holds files that nothing uses, such as ${odd[0]}`] : []),
  ];
}
/** `turbines.json` holds the wind turbines of a place, built and planned, from an official register. */
export function checkTurbines(b, { center, reach, sources = [] }) {
  const again = 'Run "npm run turbines" again', { to } = project(center), bad = credited(b, sources), seen = new Set(), real = isDay;
  if (!Array.isArray(b.turbines) || !b.turbines.length) return [...bad, `needs a list of "turbines". ${again}`];
  if (day(b.read)) bad.push(`needs the day it was "read". ${again}`);
  for (const [id, m] of Object.entries(b.moved ?? {})) {
    if (!b.turbines.some((t) => t.id === id)) bad.push(`"moved" names ${id}, which isn't in the list. ${again}`);
    const sizes = [m?.hub, m?.rotor].filter((v) => v !== undefined), right = (m?.at === undefined ? sizes.length > 0 : spot(m.at)) && sizes.every((v) => typeof v === "number" && v > 0);
    if (!right || !text(m.why, 300) || link(m.source, "source") || day(m.checked)) bad.push(`"moved" needs the right spot of ${id}, or its "hub" and "rotor", with "why", a "source" and the day it was "checked"`);
  }
  for (const t of b.turbines) {
    const name = `turbine ${t?.id}`;
    if (!text(t?.id, 40) || seen.has(t.id)) bad.push(`${name} needs a number of its own. ${again}`);
    seen.add(t?.id);
    if (!spot(t?.at) || to({ lat: t.at[0], lon: t.at[1] }).some((v) => Math.abs(v) / 2 > reach * 1.06)) bad.push(`${name} is off the map. ${again}`);
    // The tallest in the world reaches less than 400 meters. A rotor never touches the ground.
    if (!(t?.hub >= 20 && t.rotor >= 10 && t.hub + t.rotor / 2 < 400 && t.rotor / 2 < t.hub)) bad.push(`${name} can't have a hub at ${t?.hub} m and a rotor of ${t?.rotor} m. ${again}`);
    if (!(t?.kw > 0) || (t.model !== undefined && !text(t.model, 60))) bad.push(`${name} needs its power, "kw", and a "model" that is a short text if it has one. ${again}`);
    if (t?.since ? !real(t.since) || t.planned : t?.planned !== true && !real(t?.planned)) bad.push(`${name} needs either the day it started, "since", or "planned". ${again}`);
    if ([t?.permit, t?.asked].some((v) => v !== undefined && (!real(v) || t.since)) || (t?.permit && t.asked)) bad.push(`${name} can only have the day of its "permit" or, without one, the day somebody "asked" for it, and only while it isn't built. ${again}`);
  }
  return bad;
}
/** `turbine-permits.json` holds what the authorities know about new wind turbines: who has a permit and who only applied for one. */
export function checkPermits(b, { sources = [] }) {
  const again = "Make it again as turbine-permits.js explains", bad = credited(b, sources), real = isDay;
  if (day(b.read) || !real(b.state)) bad.push(`needs the day it was "read" and the day of its "state". ${again}`);
  if (!Array.isArray(b.permits) || !b.permits.length) return [...bad, `needs a list of "permits". ${again}`];
  const wrong = b.permits.find((p) => !text(p?.id, 40) || (p.type !== null && !text(p.type, 60)) || !(Array.isArray(p.utm) && p.utm.length === 2 && p.utm.every(Number.isFinite)) || ![p.kw, p.hub, p.rotor].every((v) => v === null || v > 0) || !(p.permit === null ? real(p.asked) : real(p.permit)));
  if (wrong) bad.push(`${wrong?.id ?? "an entry"} needs its spot in "utm", its type, power, hub and rotor, or null where the list has none, and the day of its "permit" or of the application. ${again}`);
  return bad;
}

/** `power.json` holds the power lines of a place: kinds of pylons, lines, where each pylon stands, and the wires between two of them. */
export function checkPower(b, { center, reach, sources = [] }) {
  const again = 'Run "npm run power" again', { to } = project(center), bad = credited(b, sources), real = Number.isFinite, seen = new Set(), rows = (list, n) => Array.isArray(list) && list.every((r) => Array.isArray(r) && r.length === n && r.slice(0, 3).every(real));
  if (!text(b.scan, 120) || !sources.some((s) => s.name?.startsWith(b.scan))) bad.push(`has shapes from ${b.scan ?? "a scan it doesn't name"}, so credit that in "sources" in place.json too`);
  if (day(b.read)) bad.push(`needs the day the map was "read". ${again}`);
  if (!Array.isArray(b.flown) || !b.flown.length || !b.flown.every(({ on, where } = {}, i) => /^\d{4}-\d\d(-\d\d)?$/.test(on) && (i ? text(where, 20) : where === undefined))) bad.push(`needs the day or the month the scan was "flown", first for most of the map and then for each part with another one: [{ "on": "2024-03-16" }, { "on": "2022-12", "where": "northeast" }]. ${again}`);
  if (![b.lines, b.pylons, b.spans].every((l) => Array.isArray(l) && l.length)) return [...bad, `needs lists of "lines", "pylons" and "spans". ${again}`];
  for (const [name, t] of Object.entries(b.types ?? {})) {
    // The arms on another pylon's shaft have none of their own.
    if (!Array.isArray(t.shaft) || t.shaft.length === 1 || !t.shaft.every((r, i) => r.length === 2 && r.every(real) && r[1] > 0 && (!i || r[0] > t.shaft[i - 1][0])) || !rows(t.arms, 3) || !t.arms.length) bad.push(`the kind "${name}" needs a "shaft" from the bottom up, and "arms"`);
    if (!rows(t.wires, 4) || !t.wires.length || t.wires.some(([, , kv, hold]) => kv < 0 || !(["fixed", "pull"].includes(hold) || hold >= 0)) || t.wires.some(([, high, , hold]) => hold >= 0 && !t.arms.some(([h]) => h >= high))) bad.push(`the kind "${name}" needs "wires", each with its spot, its kilovolts and how it is held. One that hangs needs an arm above it`);
  }
  for (const l of b.lines) if (!ID.test(l?.id ?? "") || !l.kv?.length || !l.kv.every((v) => v > 0) || !Array.isArray(l.by) || !l.by.every((o) => text(o, 60)) || !Array.isArray(l.runs) || !l.runs.every((r) => r.kv > 0 && text(r.name, 80))) bad.push(`line ${l?.id} needs a map id, its kilovolts, whose it is and where it goes. ${again}`);
  for (const p of b.pylons) {
    const name = `pylon ${p?.id}`;
    if (!text(p?.id, 40) || seen.has(p.id)) bad.push(`${name} needs an id of its own. ${again}`);
    seen.add(p?.id);
    if (!spot(p?.at) || to({ lat: p.at[0], lon: p.at[1] }).some((v) => Math.abs(v) / 2 > reach * 1.06)) bad.push(`${name} is off the map. ${again}`);
    if (!Object.hasOwn(b.types ?? {}, p?.type)) bad.push(`${name} is of a kind that isn't in "types". ${again}`);
    // The tallest pylon in the world is 385 meters tall.
    if (p?.on === undefined ? !(p?.tall >= 5 && p.tall < 400) : b.pylons[p.on]?.tall === undefined) bad.push(`${name} needs to be so many meters "tall", or to say which pylon it is "on". ${again}`);
    if (!(p?.turn >= 0 && p.turn < 360) || !real(p.arm) || (p.number !== undefined && !text(p.number, 12)) || !p.lines?.length || !p.lines.every((l) => b.lines[l])) bad.push(`${name} needs its "turn", the height of its lowest "arm" and its "lines". ${again}`);
  }
  for (const s of b.spans) {
    const [a, c, line, sag, top, pairs] = Array.isArray(s) ? s : [], ends = [a, c].map((i) => b.pylons[i]), wires = ends.map((p) => b.types?.[p?.type]?.wires);
    if (!ends.every(Boolean) || a === c || !b.lines[line] || ![sag, top].every((v) => v >= 0 && v < 60) || (pairs && !pairs.every((pair) => pair.length === 2 && pair.every((i, k) => wires[k]?.[i])))) bad.push(`the wires from ${ends[0]?.id} to ${ends[1]?.id} need two pylons, their line and how far they hang through. ${again}`);
  }
  return bad;
}

/** `traffic.json` holds how many vehicles were counted on the main streets of a place, and which streets those are. */
export function checkTraffic(b, { reach, sources = [] }) {
  const again = 'Run "npm run traffic" again', bad = credited(b, sources), whole = Number.isInteger, last = b.counts?.length - 1;
  if (![b.counts, b.names, b.streets].every((l) => Array.isArray(l) && l.length)) return [...bad, `needs lists of "counts", "names" and "streets". ${again}`];
  if (day(b.read)) bad.push(`needs the day it was "read". ${again}`);
  if (link(b.url, "url")) bad.push(`needs the "url" of its counts. ${again}`);
  try { new Intl.DateTimeFormat("en", { timeZone: b.timeZone || "-" }); } catch { bad.push(`needs a "timeZone" such as Europe/Berlin. ${again}`); }
  if (!b.counts[last].guess) bad.push(`needs an estimate as its last count, for streets that nobody counted. ${again}`);
  b.counts.forEach((c, i) => {
    const name = `count ${i + 1}`, hours = c.flow?.length === 3 && c.flow.every((f) => f.length === 3 && f.every((v) => v >= 0));
    if (!(c.day > 0 && c.day < 400_000) || !hours) return bad.push(`${name} needs its vehicles in a "day", and in an hour of the day, the evening and the night for each of three classes. ${again}`);
    // Buses are only in the number for the whole day, so the hours add up to a little less.
    const sum = c.flow.reduce((s, [d, e, n]) => s + d * 12 + e * 4 + n * 8, 0);
    if (sum > c.day * 1.03 || sum < c.day * 0.9) bad.push(`${name} says ${c.day} vehicles a day, but its hours add up to ${Math.round(sum)}. ${again}`);
    if (!c.guess && !(whole(c.year) && c.year > 1990 && c.year <= new Date().getUTCFullYear())) bad.push(`${name} needs the "year" it was counted. ${again}`);
    if ((c.heavy ?? 0) > c.day || (c.url !== undefined && link(c.url, "url")) || (c.road !== undefined && !text(c.road, 20))) bad.push(`${name} has more trucks than vehicles, a wrong "url" or a wrong "road". ${again}`);
  });
  b.streets.forEach(([count, name, kmh, ...line], i) => {
    if (!b.counts[count] || b.names[name] === undefined || !(whole(kmh) && kmh >= 0 && kmh <= 200) || line.length < 4 || line.length % 2 || !line.every((v) => whole(v) && Math.abs(v) <= (reach * 1.05 + 100) * 2)) bad.push(`street ${i + 1} needs a count and a name from the lists, a speed limit or 0, and a line on this map. ${again}`);
  });
  return bad;
}

/** `trails.json` holds the signposted routes for cycling and walking, and the numbered junctions between them. */
export function checkTrails(b, { center, reach, sources = [] }) {
  const again = 'Run "npm run trails" again', { to } = project(center), bad = [], ids = new Set(), refs = new Set(), known = new Set(sources.map((s) => s.name)), whole = Number.isInteger;
  if (![b.routes, b.nodes, b.ways].every(Array.isArray) || !b.routes.length) return [`needs its "routes", "nodes" and "ways". ${again}`];
  if (day(b.read)) bad.push(`needs the day it was "read". ${again}`);
  for (const name of new Set([...b.routes, ...b.nodes].map((r) => r?.source))) if (!known.has(name)) bad.push(`uses data from ${name ?? "a source it doesn't name"}, so credit it with the same name in "sources" in place.json`);
  b.routes.forEach((r, i) => {
    // A junction is chosen by its number, so the id of a route can't be one.
    if (!/^[a-z][a-z\d-]{0,39}$/.test(r?.id ?? "") || ids.has(r.id)) bad.push(`route ${i + 1} needs an "id" of its own that starts with a letter. ${again}`);
    ids.add(r?.id);
    if (!text(r?.name, 80) || !["bike", "foot", "net"].includes(r.kind) || (r.ref !== undefined && !text(r.ref, 8))) bad.push(`route ${r?.id} needs a "name", a "kind" that is bike, foot or net, and a short "ref" if it has one. ${again}`);
    if (!(r?.km > 0 && r.km < 1000)) bad.push(`route ${r?.id} can't be ${r?.km} km long. ${again}`);
    if (!b.ways.some((w) => w?.of?.includes(i))) bad.push(`route ${r?.id} has no way. ${again}`);
  });
  for (const n of b.nodes) {
    if (!/^\d{1,3}$/.test(n?.ref ?? "") || refs.has(n.ref)) bad.push(`junction ${n?.ref} needs a number of its own. ${again}`);
    refs.add(n?.ref);
    if (!spot(n?.at) || to({ lat: n.at[0], lon: n.at[1] }).some((v) => Math.abs(v) / 2 > reach)) bad.push(`junction ${n?.ref} is off the map. ${again}`);
    if (!Array.isArray(n?.next) || !n.next.every((t) => /^\d{1,3}$/.test(t?.[0]) && t[1] > 0 && text(t[2], 60))) bad.push(`junction ${n?.ref} needs the "next" ones, each with its number, kilometers and town. ${again}`);
  }
  b.ways.forEach((w, i) => {
    if (!Array.isArray(w?.of) || !w.of.length || !w.of.every((r) => whole(r) && b.routes[r]) || !Array.isArray(w.line) || w.line.length < 4 || w.line.length % 2 || !w.line.every(whole)) return void bad.push(`way ${i + 1} needs the routes on it, "of", and a "line" of whole decimeters. ${again}`);
    let x = 0, y = 0;
    for (let k = 0; k < w.line.length; k += 2) { x += w.line[k]; y += w.line[k + 1]; if (Math.max(Math.abs(x), Math.abs(y)) > reach * 10 + 5) return void bad.push(`way ${i + 1} leaves the map. ${again}`); }
  });
  return bad;
}

/** `charging.json` holds the public charging stations of a place. The register it comes from can name private people, so every operator was looked at by hand in `charging-spots.json`. */
export function checkCharging(b, { center, reach, sources = [] }) {
  const again = 'Run "npm run charging" again', { to } = project(center), bad = credited(b, sources), seen = new Set(), numbers = new Set(), real = isDay;
  if (!sources.some((s) => s.name === b.live)) bad.push(`needs the source of its live numbers, "live", credited in "sources" in place.json. ${again}`);
  if (day(b.read) || !real(b.edition)) bad.push(`needs the day it was "read" and the day of the register, "edition". ${again}`);
  if (!Array.isArray(b.stations) || !b.stations.length) return [...bad, `needs a list of "stations". ${again}`];
  for (const s of b.stations) {
    const name = `charging station ${s?.id}`;
    if (!NAME.test(s?.id ?? "") || seen.has(s.id)) bad.push(`${name} needs an "id" of its own, in small letters`);
    seen.add(s?.id);
    if (!text(s?.name, 80) || !text(s.street, 80) || ["town", "operator"].some((k) => s[k] !== undefined && !text(s[k], 80))) bad.push(`${name} needs a "name" and a "street", and a "town" and an "operator" that are short texts if it has them`);
    if (s?.view !== undefined && !(s.view >= 0 && s.view < 360)) bad.push(`${name} needs a compass direction in "view", or none`);
    if (s?.since !== undefined && !real(s.since)) bad.push(`${name} needs a day in "since", or none. ${again}`);
    if (!s?.posts?.length) { bad.push(`${name} needs at least one of "posts"`); continue; }
    for (const p of s.posts) if (!spot(p.at) || to({ lat: p.at[0], lon: p.at[1] }).some((v) => Math.abs(v) / 2 > reach) || !(p.facing >= 0 && p.facing < 360) || !p.points?.length) bad.push(`${name} needs posts on the map, each with a compass direction in "facing" and its "points"`);
    for (const p of s.posts) if ((p.model !== undefined && !Object.hasOwn(MAKES, p.model)) || (p.look !== undefined && !POST_LOOKS.includes(p.look)) || (p.device !== undefined && !text(p.device?.name, 60)) || (p.model && !p.device)) bad.push(`${name} needs a "model" and a "look" that the viewer can draw, and the name of the "device", or none of them. Correct charging-spots.json. ${again}`);
    for (const p of [...s.posts.flatMap((q) => q.points ?? []), ...(s.loose ?? [])]) {
      if (!(p.kw > 0 && p.kw <= 1500) || !p.plugs?.length || !p.plugs.every((g) => ["Typ 2", "CCS", "CHAdeMO", "Schuko"].includes(g))) bad.push(`${name} needs the power, "kw", and the "plugs" of each point. ${again}`);
      if (p.live !== undefined && (!/^[A-Z0-9-]{5,40}$/.test(p.live) || numbers.has(p.live))) bad.push(`${name} has the number ${p.live} twice, or in another form. ${again}`);
      if (p.live) numbers.add(p.live);
    }
  }
  return bad;
}

/** `solar.json` holds the solar plants of a place from an official register, and where their modules lie. Its names can be those of private people, so it has none. */
export function checkSolar(b, { center, reach, sources = [] }) {
  const again = 'Run "npm run solar" again', { to } = project(center), bad = credited(b, sources), seen = new Set(), drawn = new Set(), whole = Number.isInteger, real = isDay, near = (at) => spot(at) && to({ lat: at[0], lon: at[1] }).every((v) => Math.abs(v) / 2 <= reach * 1.06);
  if (!sources.some((s) => s.name === b.photo?.source && s.license === b.photo?.license)) bad.push(`needs the photo its areas were read from, credited in "sources" in place.json`);
  if (day(b.read)) bad.push(`needs the day it was "read". ${again}`);
  if (!Array.isArray(b.plants) || !b.plants.length || !Array.isArray(b.areas) || !Array.isArray(b.halls)) return [...bad, `needs lists of "plants", "areas" and "halls". ${again}`];
  b.areas.forEach((a, i) => {
    const name = `area ${i + 1}`;
    if (!a.plants?.length || !a.plants.every((p) => b.plants[p])) bad.push(`${name} needs plants from the list. ${again}`);
    for (const p of a.plants ?? []) drawn.add(p);
    if (!near(a.at) || !Number.isFinite(a.turn)) bad.push(`${name} is off the map. ${again}`);
    if (!["flush", "tent", "row", "table", "carport"].includes(a.mount)) bad.push(`${name} needs a "mount" that the viewer knows. ${again}`);
    if (!(a.module?.length === 2 && a.module.every((v) => v > 0.3 && v < 4))) bad.push(`${name} needs the size of a "module" in meters. ${again}`);
    if (!a.pieces?.length || !a.pieces.every((p) => p.length === 7 && p.every(whole) && p[2] > p[0] && p[3] > p[1])) bad.push(`${name} needs pieces of seven whole numbers, each with some width. ${again}`);
  });
  b.plants.forEach((p, i) => {
    const name = `plant ${p?.id}`;
    if (!text(p?.id, 40) || seen.has(p.id)) bad.push(`${name} needs a number of its own. ${again}`);
    seen.add(p?.id);
    if (!near(p?.at)) bad.push(`${name} is off the map. ${again}`);
    if (!(p?.kw > 0) || (p.modules !== undefined && !(whole(p.modules) && p.modules > 0))) bad.push(`${name} needs its power, "kw", and "modules" as a whole number. ${again}`);
    if (p?.since ? !real(p.since) || p.planned : p?.planned !== true && !real(p?.planned)) bad.push(`${name} needs either the day it started, "since", or "planned". ${again}`);
    if (Object.keys(p ?? {}).some((k) => !["id", "at", "kw", "modules", "since", "planned", "ground", "guess"].includes(k))) bad.push(`${name} says more than its spot, power, modules and dates. The map never names who runs a plant`);
    if (!drawn.has(i)) bad.push(`${name} has no area. ${again}`);
  });
  b.halls.forEach((h, i) => { if (!(h?.length >= 16 && h.length % 2 === 0 && h[0] > 0 && h[0] < 400 && [0, 3, 4].includes(h[2]) && h.slice(10).every(Number.isFinite))) bad.push(`hall ${i + 1} needs a height, a roof and an outline. ${again}`); });
  return bad;
}

/** `draws` in place.json keeps a wide map to one city, and `borderLine` lets people see where it ends. Both need its border. */
export function checkDraws({ draws, borderLine, reach }, border) {
  const bad = [];
  if (draws !== undefined && !(draws?.core >= 1000 && draws.core <= reach && draws.past >= 0 && draws.past <= 2000)) bad.push(`"draws" needs "core", from 1000 to the map's reach of ${reach} meters, and "past", from 0 to 2000 meters beyond the city's border`);
  if (borderLine !== undefined && borderLine !== true) bad.push('"borderLine" can only be true');
  if ((draws || borderLine) && !border) bad.push(`${draws ? '"draws"' : '"borderLine"'} needs the city's border in border.json. Run "npm run border" for this place`);
  return bad;
}
/** `currents` in place.json says which way the water of a stream runs where neither the map nor the laser scan gets it right. `npm run water` reads it. */
export function checkCurrents(currents) {
  if (!Array.isArray(currents)) return ['"currents" must be a list'];
  return currents.flatMap((c) => {
    const wrong = [
      /^w\d+$/.test(c?.id ?? "") ? null : 'needs the "id" of a stream on OpenStreetMap, such as w123456',
      c?.toward >= 0 && c.toward < 360 ? null : 'needs "toward", the compass direction in which the water runs, from 0 to 359',
      text(c?.why, 300) ? null : 'needs "why", in at most 300 letters',
      link(c?.source, "source"),
      day(c?.checked),
    ];
    return wrong.filter(Boolean).map((m) => `the stream ${c?.id} in "currents": ${m}`);
  });
}
/** `border.json` holds the city's real border, where roaming changes to the next city. */
export function checkBorder({ source, checked, rings }, { center, reach }) {
  const bad = [];
  if (!/^https:\/\/www\.openstreetmap\.org\/(relation|way)\/\d+$/.test(source ?? "") || !/^\d{4}-\d\d-\d\d$/.test(checked ?? "")) bad.push("needs its OpenStreetMap \"source\" and the day it was \"checked\"");
  if (!Array.isArray(rings) || !rings.length || !rings.every((r) => Array.isArray(r) && r.length > 2 && r.every(spot))) return [...bad, "\"rings\" must be lists of [latitude, longitude]"];
  if (rings.reduce((n, r) => n + r.length, 0) > 4000) bad.push("has more than 4,000 points. Run \"npm run border\" again");
  // The middle of a map can be a little outside a city with ragged edges.
  const wide = Math.cos((center[0] * Math.PI) / 180) * 111320, to = ([lat, lon]) => [(lon - center[1]) * wide, (lat - center[0]) * 111320];
  let is = false, near = Infinity;
  for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, ay] = to(r[j]), [bx, by] = to(r[i]), dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    if (ay > 0 !== by > 0 && ax - (ay * dx) / dy > 0) is = !is;
    near = Math.min(near, Math.hypot(ax + t * dx, ay + t * dy));
  }
  if (!is && !(near < reach / 4)) bad.push("is far from the middle of the map, so it may be another city's");
  return bad;
}

/** Maps can only join when it is known how high each one's zero is, and where it is on the world grid. */
export function checkJoins(place, scene) {
  const bad = [], low = scene.hills?.low, { elevation } = place, real = (v) => Number.isFinite(v) && v > -430 && v < 9000;
  if (low === undefined && elevation === undefined) bad.push("doesn't say how high above the sea its zero is. Run \"npm run elevation\" for this place");
  else if (low !== undefined && elevation !== undefined) bad.push("\"elevation\" is only for a map whose heights don't have their own \"low\". Take it out");
  else if (!real(low ?? elevation)) bad.push(`its zero can't be ${low ?? elevation} m above the sea`);
  if (spot(place.center) && Math.abs(place.center[0]) + scene.reach / 111320 > NORTHMOST) bad.push("is too close to a pole for the world map grid, which ends at 85 degrees");
  return bad;
}

/** How the surface of something beside a railway can look, as in engine/rail-parts.ts. */
const LOOKS = ["plain", "lamp", "slabs", "ribs", "hatch", "grooves", "stones", "railing", "word", "brick", "plants", "mesh", "blocks", "red", "indoor", "gloss", "dark", "pane", "tinted"];
/** The tracks, platforms and trains of a place. Lines are lists of changes in decimeters, so each has three numbers for every point. */
export function checkRails(rails) {
  const out = [], say = (m) => out.push(m), whole = (v) => Array.isArray(v) && v.every(Number.isInteger), line = (v, least) => whole(v) && v.length % 3 === 0 && v.length >= least * 3, color = (v) => /^#[0-9a-f]{6}$/i.test(v);
  const { period, cars, trains, tracks, platforms = [], roofs = [], masts = [], routes = [], trips = [] } = rails ?? {};
  if (!Array.isArray(tracks) || !tracks.every((t) => whole(t) && [0, 1, 2, 3, 4, 5].includes(t[0]) && line(t.slice(1), 2))) return ["tracks must be lists of whole numbers: what kind it is, then east, north and up for each point"];
  if (![platforms, roofs].every((list) => Array.isArray(list) && list.every((r) => line(r, 3)))) say("platforms and roofs need at least three points each, as whole numbers");
  if (!whole(masts) || masts.length % 4) say("masts need four whole numbers each");
  const { wires = [], floors = [], paints = [], shapes = {}, things = {}, words = [], timeZone, service } = rails;
  if (!Array.isArray(wires) || !wires.every((w) => line(w, 2))) say("wires need at least two points each, as whole numbers");
  if (!Array.isArray(floors) || !floors.every((f) => Array.isArray(f) && f.length && f.every((r) => line(r, 3)))) say("floors need an outline of three or more points, and then their holes");
  if (!Array.isArray(paints) || !paints.every((p) => typeof p === "string" && color(p.split(" ")[0]) && LOOKS.includes(p.split(" ")[1] ?? "plain"))) say("paints are colors, each with how the surface looks, such as \"#cdc3b1 slabs\"");
  if (!Array.isArray(words) || !words.every((w) => typeof w?.text === "string" && w.text.length <= 40 && w.size?.length === 2 && w.size.every((v) => v > 0) && [w.paint, w.back, w.line ?? w.back].every(color))) say("words need a text up to 40 letters, a size and colors");
  // How many numbers each kind of part has after its paint and its kind, or how few when it can go on.
  const NEEDS = { 0: (n) => n === 8, 1: (n) => n >= 8 && n % 2 === 0, 2: (n) => n >= 9 && n % 3 === 0, 3: (n) => n === 9, 4: (n) => n >= 9 && n % 3 === 0, 5: (n) => n >= 9 && n % 3 === 0, 6: (n) => n === 13, 7: (n) => n > 12 && n % 3 === 1 };
  for (const [name, s] of Object.entries(shapes)) if (!Array.isArray(s?.parts) || !s.parts.every((p) => whole(p) && paints[p[0]] && NEEDS[p[1]]?.(p.length - 2) && (p[1] !== 6 || words[p[2]]) && (p[1] !== 7 || (p[2] > 1 && (p.length - 3) % (p[2] * 3) === 0 && p.length > p[2] * 6))) || !(s.from === undefined || s.from >= 0) || !(s.to === undefined || s.to > (s.from ?? 0))) say(`shape ${name} has a part that isn't in the form that engine/rail-parts.ts describes`);
  for (const [name, list] of Object.entries(things)) if (!shapes[name] || !whole(list) || !list.length || list.length % 4) say(`things of ${name} need a shape from the list, and four whole numbers each`);
  if (timeZone !== undefined) { try { new Intl.DateTimeFormat("en", { timeZone }); } catch { say("timeZone must be a name such as \"Europe/Berlin\""); } if (period !== 86400) say("trains that follow a clock need a period of 86400 seconds"); }
  if (service !== undefined && !(timeZone && service.length === 2 && service[0] >= 0 && service[1] > service[0] && service[1] <= service[0] + 86400)) say("service needs the first and last second that trains run, and a timeZone");
  if (!trips.length) return out;
  if (!(period >= 60 && (period <= 3600 || timeZone))) say("period must be 60 to 3600 seconds, or a day with a timeZone");
  for (const [name, c] of Object.entries(cars ?? {})) if (!(c.long >= 5 && c.long <= 40) || !(Array.isArray(c.paint) && c.paint.length === 4 && [...c.paint, ...[c.low, c.doors, c.front].filter(Boolean)].every(color)) || (c.look && !["loco", "wagon"].includes(c.look)) || !((c.nose ?? 0) >= 0 && (c.nose ?? 0) <= c.long / 2) || ![undefined, 2].includes(c.decks) || ![undefined, true, false].includes(c.bow) || !Array.isArray(c.near ?? []) || ![...(c.near ?? []), ...Object.keys(c.leaves ?? {})].every((n) => shapes[n]) || !Object.values(c.leaves ?? {}).every((l) => l?.length === 2 && l.every((v) => Math.abs(v) <= 2) && l[1])) say(`car ${name} needs a length of 5 to 40 meters and colors such as #1f4f9e. "decks" can be 2, and "bow" true or false. "near" and "leaves" name shapes from the list, and each leaf says how far it slides along and out`);
  for (const [name, t] of Object.entries(trains ?? {})) if (!t.cars?.length || !t.cars.every((c) => cars?.[c.replace(/^-/, "")]) || !(t.speed > 0 && t.speed <= 90)) say(`train ${name} needs cars from the list, and a speed up to 90 meters a second`);
  routes.forEach(({ name, long, speed, stops, line: path }) => { if (!line(path, 2) || !(long > 0) || (speed !== undefined && !(speed > 0)) || !Array.isArray(stops) || !stops.every(([at, wait, side], i) => [undefined, 1, -1].includes(side) && at >= 0 && at <= long + 1 && wait >= 0 && (!i || at >= stops[i - 1][0]))) say(`route ${name} needs a line, a length, a speed and its stops in order`); });
  for (const [route, train, start] of trips) if (!routes[route] || !trains?.[train] || !(start >= 0)) say(`a trip needs a route and a train from the lists, not ${route} and ${train}`);
  return out;
}

/** Squares and stairs below the street, in place.json. */
export function checkPits(pits, { center, reach }) {
  if (!Array.isArray(pits)) return ["\"pits\" must be a list"];
  const bad = [], { to } = project(center), near = (p) => spot(p) && to({ lat: p[0], lon: p[1] }).every((v) => Math.abs(v) / 2 < reach);
  pits.forEach((p, i) => {
    const say = (m) => bad.push(`pit ${p?.name ?? i + 1} ${m}`);
    if (!text(p?.name, 80)) say("needs a \"name\"");
    if (!Array.isArray(p?.edge) || p.edge.length < 3 || !p.edge.every((c) => c?.length === 2 && near(c))) say("needs an \"edge\" of three or more [latitude, longitude] corners on the map");
    if (!p?.floor?.length || !p.floor.every((f) => f?.length > 2 && f.every((c) => c?.length === 3 && near(c.slice(0, 2)) && Number.isFinite(c[2])))) say("needs a \"floor\" of flat pieces, each with three or more [latitude, longitude, meters above the sea] corners");
  });
  const corners = pits.reduce((n, p) => n + (p?.edge?.length ?? 0), 0);
  if (corners > EDGES) bad.push(`the edges of all pits have ${corners} corners, over the limit of ${EDGES}`);
  return bad;
}

const STRINGS = ["warm", "gold", "white", "blue", "red", "green", "purple", "ice", "candy", "holly", "multi"];
/** `christmas.json` holds the lights that someone hung by hand for snowy nights. The rest of the city is lit without it knowing which home has which. */
export function checkChristmas(plan, { center, reach }) {
  const bad = [], { to } = project(center), here = (p) => spot(p?.slice(0, 2)) && to({ lat: p[0], lon: p[1] }).every((v) => Math.abs(v) / 2 < reach * 1.05);
  if (!text(plan.by, 40)) bad.push("needs \"by\", the GitHub username of whoever made it");
  if (!plan.sources?.length || !plan.sources.every((s) => /^https:\/\//.test(s))) bad.push("needs \"sources\", the pages its lights came from");
  if (!text(plan.notes, 2000)) bad.push("needs \"notes\" that say what is made up");
  if (plan.center && !(here(plan.center.at) && plan.center.within > 0 && plan.center.within <= 2000)) bad.push("center needs a spot on this map, and \"within\" up to 2,000 meters");
  (plan.trees ?? []).forEach((t, i) => { if (!(here(t.at) && t.high >= 2 && t.high <= 60 && STRINGS.includes(t.kind))) bad.push(`tree ${i + 1} needs its spot, a height from 2 to 60 meters and a kind of light`); });
  (plan.strings ?? []).forEach((s, i) => { if (!(s.line?.length > 1 && s.line.every((p) => here(p) && Number.isFinite(p[2]) && p[2] >= 0 && p[2] < 150) && STRINGS.includes(s.kind) && (s.every === undefined || (s.every >= 0.1 && s.every <= 5)))) bad.push(`string ${i + 1} is missing something, or isn't on this map`); });
  const points = (plan.strings ?? []).reduce((n, s) => n + (s.line?.length ?? 0), 0);
  if (points > 40_000) bad.push(`has ${points} points, over the limit of 40,000`);
  return bad;
}

/** Credits under other terms, and what was learned while building the place. */
const NOTES = /^(SOURCES|LESSONS)\.md$/;
export function checkPlace(folder) {
  const bad = [], look = [], say = (where, m) => bad.push(`${where}: ${m}`), read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8"));
  let place, scene, size = 0;
  for (const f of readdirSync(folder)) {
    if (f === "buildings" || f === "businesses" || f === "bridges" || f === "models" || f === "near" || f === "extras" || f === "flood" || f === "shaft" || f === ".DS_Store") continue;
    // Written for people, and never downloaded by the site.
    if (NOTES.test(f)) { if (statSync(join(folder, f)).size > 40_000) say(f, "is over 40 KB. Keep only what the next person needs"); continue; }
    if (!FILES.test(f)) say(f, "isn't a file we use. Places hold data only, never code");
    // These load later: the shops when someone walks the streets, what the map says about a street when something asks for it, and the rest in small pieces, one building at a time.
    else if (f === "street.json" || f === "road-facts.json" || f === "about.json" || f === "sights.json" || ["border.json", "christmas.json", "rails.json", "buses.json", "fields.json", "turbines.json", "turbine-permits.json", "power.json", "power-scan.json", "trails.json", "paving.json", "walls.json", "solar.json", "solar-areas.json", "traffic-counts.json", "street-things.json", "lines.json", "parking.json", "parked-cars.json", "fronts.json", "strolls.json", "bumps.json", "sports.json", "fauna.json", "lamp-heights.json", "charging.json", "charging-spots.json", "past-years.json", "flood.json", "bore.json"].includes(f)) { const { size: big } = statSync(join(folder, f)); if (big > 6 * MB) say("size", `${f} is ${(big / MB).toFixed(1)} MB, over its 6 MB limit`); }
    // The map is counted below, because visitors get it with all its models.
    else if (f !== "scene.json") size += downloadOf(f, readFileSync(join(folder, f)));
  }
  try { place = read("place.json"); scene = sceneIn(folder); if (existsSync(join(folder, "facts.json"))) read("facts.json"); } catch (e) { return { bad: [`${folder}: ${e.message}`], look, edits: 0 }; }
  size += downloadOf("scene.json", place.apart ? JSON.stringify(scene) : readFileSync(join(folder, "scene.json")));
  if (size > DOWNLOAD) say("size", `opening this place downloads ${(size / MB).toFixed(1)} MB, over the ${DOWNLOAD / MB} MB limit`);
  const models = existsSync(join(folder, "models")) ? readdirSync(join(folder, "models")).filter((f) => f.endsWith(".json")).map((f) => read(`models/${f}`)) : [], detailed = models.filter((m) => m.near).map((m) => m.id), files = existsSync(join(folder, "near")) ? readdirSync(join(folder, "near")).filter((f) => f !== ".DS_Store") : [];
  for (const m of checkNear(detailed, files, (f) => readFileSync(join(folder, "near", f)))) say("near", m);
  try {
    const { files: packed, old } = packedLandmarks(folder);
    for (const [name, { length }] of packed) if (length > 900 * 1024) say("near", `${name} downloads ${Math.round(length / 1024)} KB on a phone with its packed picture, over the 900 KB limit. Use a smaller picture`);
    if (old.length) look.push(`the packed picture of ${old.join(", ")} is damaged or older than the landmark, so phones get the ordinary one, which takes nine times the memory. Run "npm run pack -- ${folder}", which needs ARM's astcenc`);
  } catch (e) { say("near", `the files with pictures for phones can't be read (${e.message})`); }
  if (place.id !== relative("places", folder).replaceAll("\\", "/") && !folder.endsWith(place.id)) say("place.json", "\"id\" must match its folder");
  for (const m of checkAddress(place, placeFolders().map((f) => relative("places", f).replaceAll("\\", "/")))) say("place.json", m);
  if (!place.maintainers?.length || !place.maintainers.every((m) => /^[a-z\d](?:[a-z\d-]{0,38})$/i.test(m))) say("place.json", "\"maintainers\" must list the GitHub username of whoever added the place, for the contributors page");
  for (const k of ["name", "country", "style"]) if (!text(place[k], 100)) say("place.json", `needs "${k}"`);
  if (!["city", "park"].includes(place.kind)) say("place.json", "\"kind\" must be city or park");
  if (place.named) for (const m of checkNamed(place.named)) say("place.json", m);
  if (!spot(place.center)) say("place.json", "\"center\" must be [latitude, longitude]");
  if (place.kind === "city" && !(place.population >= MIN_PEOPLE) && !/college town|^Approved in /.test(place.qualifies ?? "")) say("place.json", `needs ${MIN_PEOPLE.toLocaleString("en-US")} people or more, a college, or a maintainer's approval`);
  if (!place.sources?.some((s) => /OpenStreetMap/.test(s.name))) say("place.json", "must credit OpenStreetMap in \"sources\"");
  for (const s of place.sources ?? []) { const m = link(s?.url, `the link of the source "${s?.name}"`); if (m) say("place.json", m); }
  if (!scene.buildings?.length && place.kind === "city") say("scene.json", "has no buildings");
  if (scene.banks?.some((i) => !Number.isInteger(i) || !(scene.decks?.[i]?.[0] >= 2))) say("scene.json", "\"banks\" must be places in the list of \"decks\". Run \"npm run roads\" again");
  if (scene.posts?.some((p) => p.length !== 5 || !p.every(Number.isFinite))) say("scene.json", "each of \"posts\" needs five numbers. Run \"npm run roads\" again");
  if (scene.floors?.some((f) => !(f[0] >= 2) || f.length < 7 || f.length % 3 !== 1 || !f.every(Number.isFinite))) say("scene.json", "each of \"floors\" needs a width of at least 2, then two or more spots with heights, like \"decks\"");
  const fine = scene.hills?.fine, cells = (scene.hills?.across ?? 1) ** 2;
  if (fine && !(Number.isInteger(fine.across) && fine.across > 1 && fine.steps?.length === fine.squares?.length * fine.across ** 2 && fine.squares.every((q, i) => Number.isInteger(q) && (q > 0 || (!i && q >= 0))) && fine.squares.reduce((a, b) => a + b, 0) < cells)) say("scene.json", "\"hills.fine\" needs \"across\", its squares in order, and across × across heights for each of them");
  if (scene.oneWay && !["roads", "decks"].every((k) => scene.oneWay[k]?.every((i) => scene[k]?.[i]?.[0] >= BUSY))) say("scene.json", "\"oneWay\" must be places in the lists of \"roads\" and \"decks\". Run \"npm run roads\" again");
  for (const m of checkJoins(place, scene)) say("place.json", m);
  if (place.pits) { if (!scene.hills) say("place.json", "has \"pits\", which need a map with hills"); else for (const m of checkPits(place.pits, { center: place.center, reach: scene.reach })) say("place.json", m); }
  for (const m of checkWild(scene)) say("scene.json", m);
  for (const m of checkDraws(place, existsSync(join(folder, "border.json")))) say("place.json", m);
  if (place.currents) for (const m of checkCurrents(place.currents)) say("place.json", m);
  const about = { center: place.center, reach: scene.reach, sources: place.sources, outlines: outlinesOf(scene), low: lowestOf(scene.hills) }, drawn = new Set(about.outlines.keys()), shapes = (Array.isArray(place.landmarks) ? place.landmarks : []).filter((l) => l?.shape && !checkBlocks(l.shape));
  // The finer heights count from the ground before extras changed it.
  const kept = place.apart ? read("scene.json") : scene, made = kept.hills;
  // A bridge isn't a building, but its facts are kept like one's.
  for (const l of shapes) { if (drawn.has(l.id)) say("place.json", `landmark ${l.name} is already a building on this map, so it needs no "shape"`); else about.outlines.set(l.id, []); if (!read("facts.json")[l.id]?.name) say("facts.json", `needs an entry with the "name" of ${l.name}, ${l.id}, because it has a "shape"`); }
  const shaped = existsSync(join(folder, "buildings")) ? readdirSync(join(folder, "buildings")).filter((f) => f.endsWith(".json")).flatMap((f) => { try { const b = read(`buildings/${f}`); return b.sections?.length ? [b.id] : []; } catch { return []; } }) : [];
  for (const [f, test] of [["street.json", checkStreet], ["road-facts.json", (file) => checkRoadFacts(file, scene)], ["about.json", checkAbout], ["sights.json", checkSights], ["border.json", checkBorder], ["christmas.json", checkChristmas], ["rails.json", checkRails], ["buses.json", checkBuses], ["fields.json", checkFields], ["turbines.json", checkTurbines], ["turbine-permits.json", checkPermits], ["power.json", checkPower], ["traffic.json", checkTraffic], ["trails.json", checkTrails], ["water.json", (w) => checkWater(w, { reach: scene.reach, across: scene.hills?.across })], ["relief.json", (r) => checkRelief(r, made && existsSync(join(folder, "water.json")) ? mended(made, read("water.json")) : made)], ["walls.json", checkWalls], ["solar.json", checkSolar], ["lines.json", (b) => [...checkLines(b, { center: place.center, reach: scene.reach }), ...(place.apart ? [] : ["is only drawn in a place kept in parts. Run \"npm run apart\" first"])]], ["street-things.json", (b) => checkStreetThings(place.apart ? thingsWith(b, extrasIn(folder), place.center) : b, about)], ["parking.json", checkParking], ["charging.json", checkCharging], ["parked-cars.json", checkParkedCars], ["fronts.json", (b) => checkFronts(b, about, standingOn(scene).filter((s) => !shaped.includes(s.id)))], ["strolls.json", checkStrolls], ["sports.json", checkSports], ["bumps.json", checkBumps], ["fauna.json", checkFauna], ["past-years.json", checkPastYears], ["flood.json", (f) => checkFlood(f, about, existsSync(join(folder, "flood")) ? readdirSync(join(folder, "flood")) : [], stampFor(folder, made))], ["bore.json", (b) => checkBore(b, about, existsSync(join(folder, "shaft")) ? readdirSync(join(folder, "shaft")) : [])]]) if (existsSync(join(folder, f))) try { for (const m of test(read(f), about, scene).slice(0, 20)) say(f, m); } catch (e) { say(f, `can't be read: ${e.message}`); }
  let sights = [];
  try { sights = Object.keys(read("sights.json").sights); } catch { /* a city has none */ }
  const known = new Set([...(scene.buildings ?? []).map((b) => b[0]), ...(scene.parts ?? []).map((p) => p[9]), ...(scene.models ?? []).map((m) => m.id), ...shaped, ...sights, ...shapes.map((l) => l.id)].filter(Boolean));
  for (const m of checkLandmarks(place.landmarks, known)) say("place.json", m);
  const names = existsSync(join(folder, "facts.json")) ? read("facts.json") : {};
  if (place.private !== undefined) {
    const from = (f, k) => { try { return read(f)[k]; } catch { return undefined; } };
    for (const m of checkPrivate(place.private, { facts: names, about: from("about.json", "buildings"), shops: from("street.json", "shops"), landmarks: place.landmarks })) say("place.json", m);
  }
  // The site looks a building up by its name.
  for (const l of Array.isArray(place.landmarks) ? place.landmarks : []) if (known.has(l?.id) && !sights.includes(l.id) && !l.shape && !names[l.id]?.name) say("facts.json", `${l.name} (${l.id}) has no "name", so the site can't look it up. "npm run ready" adds it, or add "name" to that entry yourself`);
  let edits = 0;
  const extras = place.apart ? extrasIn(folder) : [], credits = extras.flatMap((x) => x.credit ?? []);
  for (const [kind, test] of [["buildings", checkBuilding], ["businesses", checkBusiness], ["bridges", checkBridge], ["models", checkModel]]) {
    if (!existsSync(join(folder, kind))) continue;
    for (const f of readdirSync(join(folder, kind))) {
      if (f === ".DS_Store") continue;
      edits++;
      if (!f.endsWith(".json")) { say(`${kind}/${f}`, "must be a .json file"); continue; }
      try {
        const x = read(`${kind}/${f}`);
        for (const m of test(x, f, about)) say(`${kind}/${f}`, m);
        if (kind === "models" && ![...(place.sources ?? []), ...credits].some((s) => s.url && x.source?.startsWith(s.url))) say(`${kind}/${f}`, "comes from a project that \"sources\" in place.json doesn't credit");
      } catch (e) { say(`${kind}/${f}`, `can't be read: ${e.message}`); }
    }
  }
  if (place.apart !== undefined && !(Array.isArray(place.apart) && place.apart.every((n) => text(n, 100)))) say("place.json", '"apart" must list the models that were on the map before. Run "npm run apart" for a new place');
  if (place.apart && kept.models) say("scene.json", `has "models", but this place is kept in parts. Run "npm run apart -- ${folder}"`);
  if (existsSync(join(folder, "extras"))) {
    if (!place.apart) say("extras", `only work in a place that is kept in parts. Run "npm run apart -- ${folder}"`);
    for (const f of readdirSync(join(folder, "extras")).filter((f) => f !== ".DS_Store")) {
      edits++;
      if (!f.endsWith(".json")) { say(`extras/${f}`, "must be a .json file"); continue; }
      try { for (const m of checkExtras(read(`extras/${f}`), f, about)) say(`extras/${f}`, m); } catch (e) { say(`extras/${f}`, `can't be read: ${e.message}`); }
    }
    // They share the limit of corners with those of place.json.
    if (extras.some((x) => x.pits)) for (const m of scene.hills ? checkPits(pitsOf(place, extras), about) : ['have "pits", which need a map with hills']) say("extras", m);
  }
  const bridges = models.filter((m) => m.deck);
  if (place.apart && (bridges.length || extras.some((x) => x.mouths))) try { waterWith(read("water.json"), extras, place.center, bridges); } catch (e) { say("water.json", e.message); }
  if (extras.some((x) => x.clear?.buildings)) { const known = standing(read("scene.json")); for (const x of extras) for (const id of x.clear?.buildings ?? []) if (!known.has(id)) look.push(`extras/${x.id}.json takes away ${id}, which the map doesn't have. Correct the id, or take it out`); }
  if (extras.some((x) => x.clear?.crops)) try { fieldsWith(read("fields.json"), extras, place.center); } catch (e) { say("fields.json", e.message); }
  return { bad, look, edits };
}

/** The stricter checks for the files a pull request changes in one place, and what is worth a look. */
export function checkChanges(folder, base, files, author) {
  const bad = [], path = folder.replaceAll("\\", "/"), json = (f) => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };
  const place = json(join(folder, "place.json")), mine = files.filter((f) => f.startsWith(`${path}/`));
  if (!place || !mine.length) return { bad, look: [], ideas: [] };
  const wiki = [];
  const old = before(base, `${path}/place.json`);
  if (author && !old && ![author, ...OWNERS].some((n) => place.maintainers?.some((m) => m.toLowerCase() === n.toLowerCase()))) bad.push(`place.json: "maintainers" must list ${author}, who opened the pull request, so the contributors page credits them`);
  for (const f of mine) if (/\/(buildings|bridges|businesses|models|extras)\/[^/]+\.json$/.test(f)) { const x = json(f); if (!x) continue; const was = before(base, f); if (citesWiki(x, was)) wiki.push(x.name ?? f); for (const m of checkContribution(x, was, { author, maintainers: place.maintainers })) bad.push(`${f.slice(path.length + 1)}: ${m}`); }
  const cited = wiki.length ? [`Wikipedia or Wikidata is a source for ${wiki.slice(0, 5).join(", ")}${wiki.length > 5 ? ` and ${wiki.length - 5} more` : ""}. That is fine, but if you know a better page, such as the building's own site, link that instead`] : [];
  // A named ditch can really drain into a pipe from both sides, so this is only worth a look.
  if (mine.includes(`${path}/water.json`)) for (const name of headOn(json(join(folder, "water.json")) ?? { streams: [], lakes: [] })) cited.push(`two parts of ${name} run against each other in water.json. If that is wrong, say with "currents" in place.json which way it runs there, and run "npm run water" again`);
  if (!mine.some((f) => /\/(place|scene|facts)\.json$/.test(f))) return { bad, look: cited, ideas: [] };
  const list = (kind) => (existsSync(join(folder, kind)) ? readdirSync(join(folder, kind)).filter((f) => f.endsWith(".json")).map((f) => json(join(folder, kind, f))).filter(Boolean) : []);
  const shaped = new Set([...list("buildings").map((b) => b.id), ...list("models").flatMap((m) => [...(m.building ? [m.building] : []), ...(m.replaces ?? [])])]);
  try { const scene = sceneIn(folder), { look, ideas } = adviseOn(place, scene, { facts: json(join(folder, "facts.json")) ?? {}, sights: json(join(folder, "sights.json"))?.sights ?? {}, outlines: outlinesOf(scene), shaped }); return { bad, look: [...cited, ...look], ideas }; } catch (e) { return { bad: [...bad, `can't be compared: ${e.message}`], look: cited, ideas: [] }; }
}

/** On GitHub, each line also shows on the pull request. */
const note = (kind, m) => { if (process.env.GITHUB_ACTIONS) console.log(`::${kind}::${m.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A")}`); };

export async function check(target) {
  const { MOST, weightOfPlace } = await import("./weight.mjs");
  let ok = true, base = null, files = [];
  try { base = baseOf(); if (base) files = changedSince(base); } catch (e) { if (process.env.BASE) throw e; }
  // On a pull request, places it can't have changed were checked when they reached main.
  const touched = !target && base && process.env.ONLY === "changed" ? placesTouched(allChangedSince(base)) : null, folders = target ? [target.replace(/\/$/, "")] : touched ? touched.filter((f) => existsSync(f)) : placeFolders();
  if (touched) console.log(`This change can only alter ${folders.length} of ${placeFolders().length} places, so only those are checked.`);
  for (const folder of folders) {
    const { bad, look, edits } = checkPlace(folder), { bad: newer, look: advice, ideas } = base ? checkChanges(folder, base, files, process.env.AUTHOR) : { bad: [], look: [], ideas: [] };
    if (!bad.length) { const size = weightOfPlace(folder); if (size > MOST) bad.push(`size: its shapes take ${Math.round(size / 1e6)} MB of graphics memory, over the ${MOST / 1e6} MB limit. Draw fewer buildings, or simplify the heaviest. See "Speed" in BUILDING.md`); }
    bad.push(...newer); look.push(...advice);
    console.log(`${bad.length ? "✗" : "✓"} ${folder}${edits ? ` (${edits} contributed)` : ""}`);
    for (const m of bad) { console.log(`    ${m}`); note("error", `${folder}: ${m}`); }
    for (const m of look) { console.log(`    ! ${m}`); note("warning", `${folder}: ${m}`); }
    if (ideas.length) console.log(`    An idea for later, never required: give ${ideas.join(", ")} a shape of their own`);
    if (bad.length) ok = false;
  }
  console.log(ok ? "\nEverything passes. Next, look at it on the running site and run npm test." : "\nFix the lines above, then run it again.");
  return ok;
}
