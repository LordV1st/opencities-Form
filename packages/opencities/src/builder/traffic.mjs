// How many vehicles use each main street, from public counts. Someone collects them in `traffic-counts.json`, with the
// line each one was counted for and the page it comes from. This lays them on the streets of the map and writes
// `traffic.json`, which the viewer needs to let cars drive as densely as they really do.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { project, simplify } from "./geo.mjs";

/** The kinds of vehicles that are counted, and the hours each average holds for. Vans are light, buses are in none, because they drive by their timetable. */
export const CLASSES = ["light", "lorry", "tractor"], PERIODS = [["day", 6, 18], ["evening", 18, 22], ["night", 22, 6]];
const HOURS = PERIODS.map(([, from, to]) => (to - from + 24) % 24);
/** The narrowest street that cars drive on, as `busy` in engine/build.ts has it. */
const LEAST = 9;
/** How far a count's line may be from the street it is about, in half meters, and how much both have to point the same way. */
const REACH = 50, ALONG = 0.8, STEP = 40, SHORT = 60;

const perDay = (flow) => flow.reduce((sum, f) => sum + f.reduce((s, v, i) => s + v * HOURS[i], 0), 0);
/** What is usual at the counts that say more: of all vehicles of a class in a day, how many come in an hour of the day, the evening and the night, how many are heavy, and how many of those pull a trailer. */
export function usual(counts) {
  const full = counts.filter((c) => c.hours && !/^A /.test(c.road ?? "")), sum = CLASSES.map((k) => HOURS.map((_, i) => full.reduce((s, c) => s + c.hours[k][i], 0))), days = sum.map((f) => perDay([f])), all = days.reduce((a, b) => a + b, 0);
  return { shape: sum.map((f, k) => f.map((v) => v / (days[k] || 1))), heavy: (days[1] + days[2]) / (all || 1), pulls: days[2] / (days[1] + days[2] || 1) };
}
/** Vehicles in an hour, both ways together, for each class and each part of the day. A count without them gets what is usual here. */
export function flowOf(c, { shape, heavy, pulls }) {
  if (c.hours) return CLASSES.map((k) => c.hours[k]);
  const many = c.heavy ?? c.day * heavy;
  return [c.day - many, many * (1 - pulls), many * pulls].map((day, k) => shape[k].map((v) => Math.round(day * v * 10) / 10));
}

/** Finds the count for a spot on a street and its direction, or -1. */
function finder(lines) {
  const cells = new Map(), CELL = 200;
  lines.forEach(({ count, line }) => {
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1], [bx, by] = line[i], long = Math.hypot(bx - ax, by - ay);
      if (!long) continue;
      const piece = { count, ax, ay, ux: (bx - ax) / long, uy: (by - ay) / long, long };
      for (let x = Math.floor((Math.min(ax, bx) - REACH) / CELL); x <= Math.floor((Math.max(ax, bx) + REACH) / CELL); x++) for (let y = Math.floor((Math.min(ay, by) - REACH) / CELL); y <= Math.floor((Math.max(ay, by) + REACH) / CELL); y++) { const k = `${x},${y}`, l = cells.get(k); if (l) l.push(piece); else cells.set(k, [piece]); }
    }
  });
  return (x, y, ux, uy) => {
    let best = -1, far = REACH;
    for (const p of cells.get(`${Math.floor(x / CELL)},${Math.floor(y / CELL)}`) ?? []) {
      if (Math.abs(p.ux * ux + p.uy * uy) < ALONG) continue;
      const t = Math.max(0, Math.min(p.long, (x - p.ax) * p.ux + (y - p.ay) * p.uy)), d = Math.hypot(x - p.ax - p.ux * t, y - p.ay - p.uy * t);
      if (d < far) { far = d; best = p.count; }
    }
    return best;
  };
}

/** The main streets of a map, cut where another count begins. `rest` is the number of the count for streets that have none. */
export function streetsOf(scene, facts, lines, rest) {
  const find = finder(lines), out = [];
  const lay = (road, n, name, kmh) => {
    const runs = [];
    for (let i = 1 + n; i < road.length; i += n) {
      const ax = road[i - n], ay = road[i - n + 1], dx = road[i] - ax, dy = road[i + 1] - ay, long = Math.hypot(dx, dy), k = Math.max(1, Math.ceil(long / STEP));
      if (!long) continue;
      for (let j = 0; j < k; j++) {
        const count = find(ax + (dx * (j + 0.5)) / k, ay + (dy * (j + 0.5)) / k, dx / long, dy / long), last = runs.at(-1), to = [Math.round(ax + (dx * (j + 1)) / k), Math.round(ay + (dy * (j + 1)) / k)];
        if (last?.count === count) { last.line.push(to); last.long += long / k; } else runs.push({ count, long: long / k, line: [last?.line.at(-1) ?? [Math.round(ax), Math.round(ay)], to] });
      }
    }
    // A bend or a crossing can hide a count for a few meters. Such a piece belongs to the longer one beside it.
    for (let i = 0; i < runs.length && runs.length > 1; i++) if (runs[i].long < SHORT) {
      const [a, b] = [runs[i - 1], runs[i + 1]], to = !b || (a && a.long >= b.long) ? a : b;
      to.line = to === a ? [...a.line, ...runs[i].line.slice(1)] : [...runs[i].line, ...b.line.slice(1)]; to.long += runs[i].long;
      runs.splice(i, 1); i = -1;
    }
    for (const r of runs) out.push({ count: r.count < 0 ? rest : r.count, name, kmh, line: simplify(r.line, 1) });
  };
  const list = (roads, column, n) => roads.forEach((r, i) => { if (r[0] >= LEAST) lay(r, n, column?.name[i] ?? 0, facts?.kinds[column?.kind[i]]?.kmh ?? Math.round((facts?.kinds[column?.kind[i]]?.mph ?? 0) * 1.609)); });
  list(scene.roads, facts?.roads, 2);
  list(scene.decks ?? [], facts?.decks, 3);
  return joinSame(out);
}
/** Joins pieces that touch and say the same, so the file stays small. */
function joinSame(pieces) {
  const groups = new Map(), out = [];
  for (const p of pieces) { const k = `${p.count} ${p.name} ${p.kmh}`, l = groups.get(k); if (l) l.push(p); else groups.set(k, [p]); }
  for (const list of groups.values()) {
    const ends = new Map(), used = new Set(), key = (p) => p.join();
    for (const p of list) for (const e of [p.line[0], p.line.at(-1)]) { const l = ends.get(key(e)); if (l) l.push(p); else ends.set(key(e), [p]); }
    const grow = (line) => { for (;;) { const at = key(line.at(-1)), near = ends.get(at), next = near.length === 2 && near.find((p) => !used.has(p)); if (!next) return line; used.add(next); line.push(...(key(next.line[0]) === at ? next.line : [...next.line].reverse()).slice(1)); } };
    for (const p of list) { if (used.has(p)) continue; used.add(p); out.push({ ...p, line: grow(grow([...p.line]).reverse()) }); }
  }
  return out;
}

/** Writes `traffic.json` for a place that has a `traffic-counts.json`. */
export function addTraffic(folder, say) {
  const json = (name) => JSON.parse(readFileSync(join(folder, name), "utf8")), own = "traffic-counts.json";
  if (!existsSync(join(folder, own))) throw new Error(`This place has no ${own} yet. "How many cars drive where" in BUILDING.md says what goes in it.`);
  const { read, timeZone, sources, counts, else: other } = json(own), place = json("place.json"), { to } = project(place.center), facts = existsSync(join(folder, "road-facts.json")) ? json("road-facts.json") : null, typical = usual(counts);
  const main = Object.values(sources).find((s) => s.license), byId = new Map(counts.filter((c) => c.id).map((c) => [c.id, c]));
  const out = counts.map((c) => {
    const o = c.like ? byId.get(c.like) : c;
    if (!o || (c.like && o.like)) throw new Error(`${own} has a street like ${c.like}, which it doesn't count.`);
    const { road, year, day, week, sunday, heavy, by } = o, flow = flowOf(o, typical);
    // What is only a guess says no more than how many cars to draw.
    if (c.like) return { guess: true, day, flow };
    const { url } = sources[by] ?? {};
    if (!url) throw new Error(`${own} counts ${c.id} by "${by}", which isn't in its "sources".`);
    return { ...(road && { road }), day, ...(week && { week }), ...(sunday && { sunday }), ...(heavy !== undefined && { heavy }), year, ...(url !== main.url && { url }), flow };
  });
  out.push({ guess: true, day: other.day, flow: flowOf({ day: other.day }, typical) });
  const lines = counts.flatMap((c, count) => c.lines.map((l) => ({ count, line: Array.from({ length: l.length / 2 }, (_, i) => to({ lat: l[i * 2], lon: l[i * 2 + 1] })) })));
  const laid = streetsOf(json("scene.json"), facts, lines, out.length - 1);
  // Only the counts and the names that a street here uses. The last count is for all others, also for streets that come later.
  const used = [...new Set([...laid.map((s) => s.count), out.length - 1])].sort((a, b) => a - b), names = [...new Set(laid.map((s) => s.name))].sort((a, b) => a - b), missing = counts.filter((c, i) => c.id && !used.includes(i));
  const row = (o) => `    ${JSON.stringify(o)}`;
  writeFileSync(join(folder, "traffic.json"), `{\n  "source": ${JSON.stringify(main.name)},\n  "license": ${JSON.stringify(main.license)},\n  "url": ${JSON.stringify(main.url)},\n  "read": "${read}",\n  "timeZone": ${JSON.stringify(timeZone)},\n  "counts": [\n${used.map((i) => row(out[i])).join(",\n")}\n  ],\n  "names": ${JSON.stringify(names.map((n) => facts?.names[n] ?? ""))},\n  "streets": [\n${laid.map((s) => row([used.indexOf(s.count), names.indexOf(s.name), s.kmh, ...s.line.flat()])).join(",\n")}\n  ]\n}\n`);
  if (!place.sources.some((s) => s.name === main.name)) { place.sources.push({ ...main, used: "How many vehicles drive on the main streets" }); writeFileSync(join(folder, "place.json"), JSON.stringify(place, null, 2) + "\n"); }
  const long = (test) => Math.round(laid.filter((s) => test(out[s.count])).reduce((sum, s) => sum + s.line.slice(1).reduce((l, p, i) => l + Math.hypot(p[0] - s.line[i][0], p[1] - s.line[i][1]), 0), 0) / 200) / 10;
  say(`Traffic: ${used.filter((i) => !out[i].guess).length} counts on ${long((c) => !c.guess)} km of streets. ${long((c) => c.guess)} km are estimated.`);
  if (missing.length) say(`These counts lie on no street of this map: ${missing.map((c) => c.id).join(", ")}.`);
}
