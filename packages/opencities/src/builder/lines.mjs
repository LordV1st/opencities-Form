// What stands along a line on the map: fences, walls, guard rails, hedges, and flights of steps. `npm run lines` reads them from OpenStreetMap into
// `lines.json`, as the map has them. What a place draws already, such as a house, a street or a hedge that someone added by hand, takes their room only
// when the site is built, in `mappedOn`. So a new model or a new extra never needs the command again.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { drawnIn } from "./drawn.mjs";
import { readExtract } from "./extract.mjs";
import { away, boxOf, homesIn, inside, METERS, metersFrom, simplify } from "./geo.mjs";
import { halfOf } from "../engine/fences.ts";
import { undo } from "../engine/water-shapes.ts";
import { WALLS } from "./extras.mjs";
import { cornersOf } from "./models.mjs";
import { isBridge, KINDS, together } from "./paving.mjs";
import { gridOf, onLine } from "./street-things.mjs";

/** How each kind of `lines.json` is drawn: the list it goes to, and what an entry of extras/ in that list says. The sizes are usual ones, for lines whose size isn't on the map. */
export const LOOKS = {
  pasture: { list: "fences", kind: "strands", tall: 1.2 },
  fence: { list: "fences", kind: "wires", tall: 1.6 },
  paddock: { list: "fences", kind: "rails", tall: 1.3 },
  boards: { list: "fences", kind: "boards", tall: 1.6 },
  railing: { list: "fences", kind: "bars", tall: 1.1 },
  guard: { list: "fences", kind: "guard", tall: 0.75 },
  noise: { list: "fences", kind: "noise", tall: 3 },
  concrete: { list: "fences", kind: "concrete", tall: 1.2 },
  plaster: { list: "fences", kind: "plaster", tall: 1.4 },
  stone: { list: "fences", kind: "stone", tall: 1.2 },
  brick: { list: "fences", kind: "brick", tall: 1.4 },
  hornbeam: { list: "hedges", kind: "hornbeam", tall: 1.7, wide: 0.8 },
  beech: { list: "hedges", kind: "beech", tall: 1.7, wide: 0.8 },
  /** A hedge in the fields that nobody clips, as the Münsterland has many. */
  thicket: { list: "shrubs", kind: "wild", tall: 2.6, wide: 2.4 },
  steps: { list: "steps", wide: 2 },
};
/** A hedge or a fence this far from every house stands in the fields. */
const FIELDS = 35;
/** A retaining wall shows this much above the ground behind it, which the map's ground holds already. */
const RETAINS = 0.7;
/** Meters between two looks at whether a line has room, and the shortest piece that is worth drawing. */
const LOOK = 0.5, LEAST = 1.5;
/** Hedges are cut into pieces of about this many meters, so that only those near the eye are made. Each reaches a little into the next, because a hedge is rounder at its ends. */
const PIECE = 40, INTO = 0.15;
/** How close a line may come to one that someone added by hand, in meters. Closer than that they are the same one. */
const SAME = 2;
/** How far a guard rail may stand on a motorway. Ours are as wide as most, and where a real one is narrower its rails stand on our shoulder. */
const SHOULDER = 2;

/** What a way of the map is here, or null. `open` says that it stands in the fields. */
export function kindOf({ id, tags: t }, open) {
  if (t.highway === "steps") return t.tunnel || t.indoor === "yes" || t.conveying ? null : "steps";
  const made = `${t.material ?? ""} ${t.wall ?? ""} ${t.fence_type ?? ""}`;
  // The outline of a wall needs more than a line, and the map has only those of a few ruins.
  if (t.area === "yes") return null;
  // A line follows the ground, so on a bridge, even if only in part, it would climb down and up again.
  if (t.layer > 0 || isBridge(t)) return null;
  if (t.barrier === "hedge") return open || t.hedge === "hedge_bank" ? "thicket" : id % 3 ? "hornbeam" : "beech";
  if (t.barrier === "guard_rail") return "guard";
  if (t.barrier === "wall" || t.barrier === "retaining_wall") return /noise/.test(made) ? "noise" : /brick/.test(made) ? "brick" : /stone/.test(made) ? "stone" : /concrete|flood/.test(made) || t.barrier === "retaining_wall" ? "concrete" : "plaster";
  if (t.barrier !== "fence") return null;
  if (t.sport === "equestrian") return "paddock";
  // The type says more than the material: wire is made of metal too.
  return /chain|mesh/.test(made) ? "fence" : /wood|rail\b/.test(made) && open ? "paddock" : /wood/.test(made) ? "boards" : /wire|electric/.test(made) ? "pasture" : /railing|metal|bars/.test(made) ? "railing" : /^(meadow|farmland|animal_keeping|orchard)$/.test(t.landuse ?? "") || (open && !t.landuse && !t.power && !t.man_made) ? "pasture" : "fence";
}
/** How tall the map says it is, or nothing. A retaining wall counts from the foot of its slope. */
const tallOf = (t) => { const h = Number.parseFloat(t.height); return t.barrier === "retaining_wall" ? RETAINS : h >= 0.3 && h <= 6 ? h : 0; };

/** A line in millionths of a degree, each spot as the change from the one before it, and back. */
export const packed = (line) => { let [a, b] = [0, 0]; return line.flatMap((p) => { const [u, v] = p.map((x) => Math.round(x * 1e6)), d = [u - a, v - b]; [a, b] = [u, v]; return d; }); };
export const unpacked = (list) => undo(list, [1e6, 1e6]);

/** Whether a spot is free of what the map draws already: houses, models, streets and paths, and the lines that someone added by hand. */
export function roomIn({ scene, paving, extras, center }) {
  const to = metersFrom(center), homes = gridOf(homesIn(scene), boxOf), grow = ([w, s, e, n], by) => [w - by, s - by, e + by, n + by];
  const faces = gridOf((scene.models ?? []).flatMap((m) => { const spots = cornersOf(m).map(([x, , y]) => [x / 10, y / 10]); return m.faces.flatMap(([, , ...at]) => Array.from({ length: at.length / 3 }, (_, i) => [0, 1, 2].map((k) => spots[at[i * 3 + k]]))); }), (f) => grow(boxOf(f), 1));
  const ways = gridOf((paving?.lines ?? []).flatMap(([kind, wide, ...d]) => { const line = undo(d, [10, 10]); return line.slice(1).map((p, i) => ({ motorway: KINDS[kind] === "motorway", half: wide / 20, line: [line[i], p] })); }), (w) => grow(boxOf(w.line), w.half));
  const linesOf = (names) => gridOf(extras.flatMap((x) => names.flatMap((k) => x[k] ?? [])).map((t) => t.line.map(to)), (l) => grow(boxOf(l), SAME)), own = linesOf(WALLS), flights = linesOf(["steps"]);
  const cleared = extras.flatMap((x) => x.clear?.things ?? []).map((ring) => ring.map(to));
  const near = (p, line) => onLine(p, line)?.off ?? Infinity;
  return (p, kind) => {
    const { list, kind: made, wide } = LOOKS[kind], half = list === "fences" ? halfOf(made) : list === "steps" ? 0 : wide / 2;
    if ([...homes(p, half)].some((r) => inside(p, r)) || [...faces(p, half)].some((f) => away(p, f) < half + 0.3)) return false;
    if (cleared.some((r) => inside(p, r))) return false;
    // Steps are a path themselves.
    if (list === "steps") return ![...flights(p, SAME)].some((l) => near(p, l) < SAME);
    return ![...ways(p, half)].some((w) => near(p, w.line) < (kind === "guard" && w.motorway ? w.half - SHOULDER : w.half + half)) && ![...own(p, SAME)].some((l) => near(p, l) < SAME);
  };
}
/** The stretches of a line that have room. */
export function* freeOf(line, free) {
  let run = [];
  const long = () => run.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - run[i - 1][0], p[1] - run[i - 1][1]) : 0), 0);
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / LOOK)), on = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (let k = 0; k < n; k++) {
      if (!free(on((k + 0.5) / n))) { if (long() >= LEAST) yield run; run = []; continue; }
      if (!run.length) run.push(on(k / n));
      // Only the end of a stretch and the corners of the line stay.
      if (k && run.length > 1 && run.at(-1) !== a) run.pop();
      run.push(k === n - 1 ? b : on((k + 1) / n));
    }
  }
  if (long() >= LEAST) yield run;
}
/** The stretches of a line that are drawn. Half a flight of steps leads nowhere, so it needs all of its line. */
const drawnOf = (line, kind, free) => (LOOKS[kind].list !== "steps" ? [...freeOf(line, free)] : line.every((p, i) => { const [a, b] = [line[Math.max(0, i - 1)], p], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / LOOK); return Array.from({ length: n + 1 }, (_, k) => (n ? k / n : 1)).every((t) => free([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])); }) ? [line] : []);
/** Cuts a line into pieces of at most `most` meters, which reach `into` each other on both sides. */
export function cutOf(line, most = PIECE, into = INTO) {
  const out = [], on = ([a, b], [c, d], t) => [a + (c - a) * t, b + (d - b) * t];
  let now = [line[0]], left = most;
  for (let i = 1; i < line.length; i++) {
    let from = line[i - 1];
    for (let long; (long = Math.hypot(line[i][0] - from[0], line[i][1] - from[1])) > left + into * 2; left = most) { now.push(on(from, line[i], (left + into) / long)); out.push(now); now = [on(from, line[i], (left - into) / long)]; from = on(from, line[i], left / long); }
    now.push(line[i]); left = Math.max(into * 3, left - Math.hypot(line[i][0] - from[0], line[i][1] - from[1]));
  }
  return [...out, now];
}
/** The lines of `lines.json` that have room, in the form of an entry in extras/. */
export function mappedOn(file, { center, ...around }) {
  const to = metersFrom(center), kx = METERS * Math.cos((center[0] * Math.PI) / 180), back = ([x, y]) => [center[0] + y / METERS, center[1] + x / kx], room = roomIn({ center, ...around }), out = { fences: [], hedges: [], shrubs: [], steps: [] };
  for (const [id, kind, tall, ...list] of file.lines) {
    if (file.skip?.[id]) continue;
    const { list: into, ...look } = LOOKS[kind], line = unpacked(list).map(to);
    for (const run of drawnOf(line, kind, (p) => room(p, kind))) for (const piece of into === "hedges" ? cutOf(run) : into === "shrubs" ? cutOf(run, PIECE, look.wide / 2) : [run]) out[into].push({ ...look, ...(tall && { tall: tall / 10 }), line: piece.map(back) });
  }
  return out;
}

const SOURCE = "OpenStreetMap contributors", LISTS = [[`way["barrier"~"^(fence|wall|retaining_wall|guard_rail|hedge)$"]`, `way["highway"="steps"]`]];
/** Writes `lines.json`. `extract` is a downloaded map, or several with a comma between them. `skip` in the file keeps a line out that is drawn elsewhere, and stays when this runs again. */
export function addLines(folder, say, { extract }) {
  if (!extract) throw new Error("Say where the map is: --extract map.osm.pbf");
  const file = join(folder, "lines.json"), read = (name) => JSON.parse(readFileSync(join(folder, name), "utf8")), place = read("place.json"), { center: [lat0, lon0], reach } = place, kx = METERS * Math.cos((lat0 * Math.PI) / 180), drawn = drawnIn(folder, place);
  const xy = (p) => [(p.lon - lon0) * kx, (p.lat - lat0) * METERS], on = ([x, y]) => Math.max(Math.abs(x), Math.abs(y)) < reach - 5 && (!drawn || drawn.on([x, y])), box = [lat0 - reach / METERS, lon0 - reach / kx, lat0 + reach / METERS, lon0 + reach / kx];
  const ways = together(extract.split(",").map((f) => readExtract(f, LISTS, box)[0])), homes = gridOf(homesIn(read("scene.json")), boxOf), skip = existsSync(file) ? (read("lines.json").skip ?? {}) : {};
  const open = (line) => { const spots = line.slice(1).map((p, i) => [(p[0] + line[i][0]) / 2, (p[1] + line[i][1]) / 2]); return spots.filter((p) => [...homes(p, FIELDS)].some((r) => onLine(p, [...r, r[0]]).off < FIELDS)).length * 2 < spots.length; };
  const lines = ways.flatMap((w) => {
    // A building or a pitch with a fence around it is drawn as what it is.
    const spots = (w.geometry ?? []).filter(Boolean).map(xy);
    if (spots.length < 2 || w.tags.building) return [];
    const kind = kindOf(w, open(spots)), rounded = simplify(spots.map((p) => p.map((v) => v * 2)), 0.2).map((p) => p.map((v) => v / 2));
    return kind ? drawnOf(rounded, kind, on).map((run) => [`w${w.id}`, kind, Math.round(tallOf(w.tags) * 10), ...packed(run.map(([x, y]) => [lat0 + y / METERS, lon0 + x / kx]))]) : [];
  }).sort((a, b) => Number(a[0].slice(1)) - Number(b[0].slice(1)));
  writeFileSync(file, `{\n "source": ${JSON.stringify(SOURCE)}, "license": "ODbL-1.0", "read": "${new Date().toISOString().slice(0, 10)}",\n "skip": ${JSON.stringify(skip)},\n "lines": [${lines.map((l) => JSON.stringify(l)).join(",\n  ")}]\n}\n`);
  say(`${place.name}: ${Object.keys(LOOKS).map((k) => [k, lines.filter((l) => l[1] === k).length]).filter(([, n]) => n).map(([k, n]) => `${n} of ${k}`).join(", ")}.`);
}
