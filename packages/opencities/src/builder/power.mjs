// The power lines of a place: every pylon at its real spot with its real shape, and the wires between them.
// The shapes come from `power-scan.json`, which someone measured in a public laser scan. OpenStreetMap says whose lines they are, where they go and what number each pylon has.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { groundOf } from "../engine/hills.ts";
import { hooksOf, pairsOf } from "../engine/power-shapes.ts";
import { tallOf } from "../engine/tree-shapes.mjs";
import { drawnIn } from "./drawn.mjs";
import { readExtract } from "./extract.mjs";
import { METERS, metersFrom } from "./geo.mjs";
import { overpass, RECENT } from "./net.mjs";

export const QUESTIONS = ['way["power"="line"]', 'node["power"~"^(tower|portal)$"]', 'relation["route"="power"]'];

/** "Enniger - Gütersloh Nord+Süd" is one of several lines between two places, and only the places tell people something. */
const between = (name) => name.replace(/[\s_]+(\(.*\)|(Nord|Süd|Ost|West|\d+)(\+(Nord|Süd|Ost|West|\d+))*)$/, "").replace(/\s+-\s+/g, " – ").trim();
const words = (list) => [...new Set(list.flatMap((v) => (v ?? "").split(";")).map((v) => v.trim()).filter(Boolean))];
/** DB Energie is in the map with and without its legal form. */
const company = (name) => name.replace(/\s+(GmbH|AG)$/, "");

/** What one line of the map is: its voltages in kilovolts, whose it is, and between which places it runs. `routes` are the circuits on it, which know more than the line itself. */
export function lineOf({ id, tags }, routes) {
  const volts = words([tags.voltage]).map((v) => Number(v) / 1000).sort((a, b) => b - a), runs = [];
  for (const { tags: r } of routes) {
    const name = r.from && r.to ? `${r.from} – ${r.to}` : /\s-\s/.test(r.name ?? "") ? between(r.name) : null, kv = Number(r.voltage) / 1000;
    if (name && !runs.some((q) => q.name === name && q.kv === kv)) runs.push({ kv, name });
  }
  if (!runs.length) for (const name of words([tags.name]).map(between)) if (!runs.some((q) => q.name === name)) runs.push({ kv: volts[0], name });
  const by = words((routes.some((r) => r.tags.operator) ? routes : [{ tags }]).map((r) => r.tags.operator)).map(company);
  return { id: `w${id}`, kv: volts, ...(Number(tags.frequency) === 16.7 && { rail: true }), by: [...new Set(by)], runs: runs.sort((a, b) => b.kv - a.kv || a.name.localeCompare(b.name)) };
}

/** The number on a pylon, from the ways that people write it: "62", or "1591 M O4" with the number of the line before it. */
export const numberOf = (ref) => ref?.replace(/^\d+\s+M\s+/, "") || undefined;

/** Lays the map's lines over the measured pylons. `on` says whether a spot is drawn, and `low` how high above the sea the map's zero is. */
export function powerOf({ types, pylons, spans }, elements, { low, on }) {
  const towers = new Map(), ways = [], routes = [];
  for (const e of elements) if (e.type === "node") towers.set(e.id, e); else if (e.type === "way") ways.push(e); else routes.push(e);
  const kept = new Map(pylons.filter((p) => on(p.at)).map((p) => [p.id, p])), node = (id) => Number(id.match(/\d+/)[0]);
  const lines = [], lined = new Map(), out = { types: {}, lines, pylons: [], spans: [] }, places = new Map(), gone = [];
  const joined = spans.flatMap(([a, b, ...rest]) => {
    if (!kept.has(a) || !kept.has(b)) return [];
    const way = ways.find((w) => w.nodes.some((n, i) => (n === node(a) && [w.nodes[i - 1], w.nodes[i + 1]].includes(node(b)))));
    if (!way) { gone.push(`${a} to ${b}`); return []; }
    if (!lined.has(way.id)) { lined.set(way.id, lines.length); lines.push(lineOf(way, routes.filter((r) => r.members.some((m) => m.type === "way" && m.ref === way.id)))); }
    return [[a, b, lined.get(way.id), ...rest]];
  });
  for (const p of kept.values()) {
    const own = [...new Set(joined.filter(([a, b]) => a === p.id || b === p.id).map(([, , l]) => l))];
    // Its line is no longer in the map, or leaves the map with this one pylon on it.
    if (!own.length) continue;
    const { foot, arm, on: host, tall, ...rest } = p, number = numberOf(towers.get(node(p.id))?.tags?.ref);
    places.set(p.id, out.pylons.length);
    out.types[p.type] = types[p.type];
    out.pylons.push({ ...rest, ...(!host && number && { number }), arm: Number((foot + arm - low).toFixed(2)), ...(host ? { on: host } : { tall }), lines: own });
  }
  for (const p of out.pylons) if (p.on) p.on = places.get(p.on);
  out.spans = joined.map(([a, b, ...rest]) => [places.get(a), places.get(b), ...rest]);
  // Whatever nobody measured is left out.
  const known = new Set(pylons.map((p) => node(p.id))), high = new Set(ways.filter((w) => words([w.tags.voltage]).some((v) => Number(v) >= 60000) && w.tags.line !== "busbar").flatMap((w) => w.nodes));
  return { ...out, gone, missing: [...towers.values()].filter((t) => high.has(t.id) && t.tags?.power === "tower" && !known.has(t.id) && on([t.lat, t.lon])).map((t) => `n${t.id}`) };
}

/** No tree grows as close as this to the middle of a pylon, or comes as close as this to a wire from below, in meters. */
const FOOT = 5, FREE = 1;
/** How far to the side of a wire its echoes were taken for a treetop, in meters. */
const ASIDE = 4;
/**
 * The trees of `trees.bin` without those that are echoes of a pylon or a wire, and how many went. The builder reads treetops from a laser scan too, where both look like twigs.
 * Each one leaves a gap in the list, because a tree looks the way it does because of its number there. `ground` gives the height of the ground at a spot.
 */
export function withoutEchoes(trees, { types, pylons, spans }, ground, center) {
  const to = metersFrom(center), out = Int16Array.from(trees), stands = pylons.map((p) => { const [x, north] = to(p.at), z = -north, type = types[p.type]; return { x, z, arm: p.arm, wide: Math.max(...type.wires.map(([across]) => Math.abs(across))), hooks: hooksOf(type, [x, p.arm, z], p.turn), type }; });
  const wires = spans.flatMap(([a, b, , sag, topSag, pairs]) => pairsOf(stands[a].type, stands[b].type, pairs).map(([i, j]) => ({ from: stands[a].hooks[i], to: stands[b].hooks[j], sag: i ? sag : topSag })));
  let gone = 0;
  for (let i = 0; i < out.length; i += 3) {
    if (!out[i + 2]) continue;
    const x = out[i] / 2, z = -out[i + 1] / 2, top = ground(x, z) + tallOf(out[i + 2]) / 10;
    const echo = stands.some((s) => { const far = Math.hypot(s.x - x, s.z - z); return far < FOOT || (far < s.wide + 1 && top > s.arm - FREE); }) || wires.some(({ from: a, to: b, sag }) => {
      const [dx, dz] = [b[0] - a[0], b[2] - a[2]], t = ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz);
      return t > 0 && t < 1 && Math.hypot(a[0] + dx * t - x, a[2] + dz * t - z) < ASIDE && top > a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t) - FREE;
    });
    if (echo) { out.fill(0, i, i + 3); gone++; }
  }
  return { trees: out, gone };
}

/** Writes `power.json` for a place that has a `power-scan.json`, and takes the trees out of `trees.bin` that were pylons or wires. */
export async function addPower(folder, say, { extract } = {}) {
  const file = join(folder, "place.json"), read = (name) => JSON.parse(readFileSync(join(folder, name), "utf8")), place = read("place.json"), { center: [lat, lon], reach } = place;
  if (!existsSync(join(folder, "power-scan.json"))) throw new Error('This place needs a power-scan.json first, with its pylons measured in a laser scan. See "Power lines" in BUILDING.md.');
  const scan = read("power-scan.json"), scene = read("scene.json"), low = scene.hills?.low ?? place.elevation ?? 0, drawn = drawnIn(folder, place), high = reach / METERS, wide = high / Math.cos((lat * Math.PI) / 180), box = [lat - high, lon - wide, lat + high, lon + wide];
  const elements = extract ? readExtract(extract, [QUESTIONS], box)[0] : await overpass(`[out:json][timeout:120][bbox:${box.map((v) => v.toFixed(4))}];(${QUESTIONS.join(";")};);out body;`, { maxAge: RECENT });
  const { gone, missing, types, lines, pylons, spans } = powerOf(scan, elements, { low, on: drawn?.at ?? (([a, b]) => Math.abs(a - lat) < high && Math.abs(b - lon) < wide) });
  const rows = (list) => list.map((o) => `  ${JSON.stringify(o)}`).join(",\n");
  writeFileSync(join(folder, "power.json"), `{\n "source": "OpenStreetMap contributors", "license": "ODbL-1.0", "scan": ${JSON.stringify(scan.source)}, "read": "${new Date().toISOString().slice(0, 10)}", "flown": ${JSON.stringify(scan.flown)},\n "types": {\n${Object.entries(types).map(([k, t]) => `  ${JSON.stringify(k)}: ${JSON.stringify(t)}`).join(",\n")}\n },\n "lines": [\n${rows(lines)}\n ],\n "pylons": [\n${rows(pylons)}\n ],\n "spans": [\n${rows(spans)}\n ]\n}\n`);
  if (!place.sources.some((s) => s.url === scan.url)) { place.sources.push({ name: scan.source, license: scan.license, url: scan.url, used: "Shapes and heights of pylons and power lines" }); writeFileSync(file, JSON.stringify(place, null, 2) + "\n"); }
  const forest = join(folder, "trees.bin"), bytes = existsSync(forest) && readFileSync(forest);
  if (bytes) {
    const { trees, gone: echoes } = withoutEchoes(new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)), { types, pylons, spans }, groundOf(scene.hills), place.center);
    if (echoes) { writeFileSync(forest, Buffer.from(trees.buffer)); say(`Took away ${echoes} trees that were echoes of a pylon or a wire.`); }
  }
  say(`Power lines: ${pylons.filter((p) => p.on === undefined).length} pylons and ${spans.length} spans of ${lines.length} lines.`);
  if (gone.length) say(`Left out, because the map no longer has them: ${gone.join(", ")}.`);
  if (missing.length) say(`Not measured yet, so they aren't drawn: ${missing.join(", ")}.`);
}
