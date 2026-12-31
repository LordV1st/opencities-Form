// The buses of a place: its stops, the way every line drives and the times of one ordinary weekday.
// The times come from a GTFS feed that the person running the command has downloaded, and the poles from OpenStreetMap.
import { createReadStream, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import timeZoneAt from "@photostructure/tz-lookup";
import { needed, NO_PICKUP, plainName, wayOf } from "../engine/bus-times.ts";
import { drawnIn } from "./drawn.mjs";
import { readExtract } from "./extract.mjs";
import { METERS } from "./geo.mjs";
import { ROADS } from "./roads.mjs";

/** How far a bus drives from the middle of its road, in meters, by the road's width on the map. Cars keep the same lane: see `lanes` in routes.ts. */
export const laneOf = (width, oneway) => (oneway ? 0 : width >= 9 ? Math.max(1.8, width * 0.235) : width / 4);
/** How wide each kind of road with traffic is drawn. */
const { pedestrian: _, ...STREETS } = ROADS, WIDE = { ...STREETS, service: 5, busway: 5 };
const BUS = 2.55, clamp = (n, a, b) => Math.min(b, Math.max(a, n)), ease = (t) => t * t * (3 - 2 * t);

/** One line of a CSV file. */
export function cells(line) {
  if (!line.includes('"')) return line.split(",");
  const out = [];
  let word = "", quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) { if (c !== '"') word += c; else if (line[i + 1] === '"') { word += '"'; i++; } else quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === ",") { out.push(word); word = ""; } else word += c;
  }
  return [...out, word];
}
/** Reads a table of the feed line by line, because the ones of a whole country don't fit in memory. */
async function table(file, each) {
  let head = null;
  for await (const raw of createInterface({ input: createReadStream(file), crlfDelay: Infinity })) {
    // Some feeds pad their columns with spaces.
    if (!head) { head = cells(raw.replace(/^\uFEFF/, "")).map((name) => name.trim()); continue; }
    if (!raw) continue;
    const row = cells(raw);
    each((name) => row[head.indexOf(name)]?.trim() ?? "");
  }
}
/** Seconds after midnight, null where the feed names no time and NaN where it isn't one. Some feeds leave out the seconds. */
export function seconds(t) {
  if (!t) return null;
  if (!/^\d{1,2}:[0-5]\d(:[0-5]\d)?$/.test(t)) return NaN;
  const [h, m, s = 0] = t.split(":").map(Number);
  return h * 3600 + m * 60 + s;
}

/** GTFS may omit intermediate times. Interpolate between timed stops, excluding their dwell time. A stop with only one of its two times has no dwell time. */
export function fillTimes(calls, id) {
  let prev = -1;
  for (const [i, c] of calls.entries()) {
    c.come ??= c.go; c.go ??= c.come;
    if (c.come === null && i > 0 && i < calls.length - 1) continue;
    if (!Number.isFinite(c.come) || !Number.isFinite(c.go) || c.go < c.come || (prev >= 0 && c.come < calls[prev].go))
      throw new Error(`Check stop_times.txt for trip ${id} at stop ${c.stop}: missing or wrong times`);
    if (i > prev + 1) {
      const a = calls[prev], distance = c.s - a.s;
      for (let j = prev + 1; j < i; j++) {
        const part = distance > 0 ? (calls[j].s - a.s) / distance : (j - prev) / (i - prev);
        calls[j].come = calls[j].go = Math.round(a.go + part * (c.come - a.go));
      }
    }
    prev = i;
  }
}

/** A clipped trip can enter the map after its printed departure. Reserve -1 for no boarding. */
export function entryTime(start, calls) {
  while (calls.some((c) => c.in && !c.last && c.due - start === NO_PICKUP)) start--;
  return start;
}

/** The services that run on a day such as 2027-01-12. */
export function runsOn(day, weeks, exceptions) {
  const date = day.replaceAll("-", ""), name = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"][new Date(`${day}T12:00:00Z`).getUTCDay()], runs = new Set();
  for (const w of weeks) if (w[name] === "1" && w.start_date <= date && date <= w.end_date) runs.add(w.service_id);
  for (const e of exceptions) if (e.date === date) { if (e.exception_type === "1") runs.add(e.service_id); else runs.delete(e.service_id); }
  return runs;
}

/** Timetables name whole minutes, so stops close together often share one. This spreads them out by distance, to know roughly where a bus is. */
export function spread(times, at) {
  const out = [...times];
  for (let turn = 0; turn < 60; turn++) for (let i = 1; i < out.length - 1; i++) out[i] = clamp(out[i - 1] + (out[i + 1] - out[i - 1]) * ((at[i] - at[i - 1]) / (at[i + 1] - at[i - 1] || 1)), times[i], times[i] + 59);
  for (let i = 1; i < out.length; i++) out[i] = Math.max(out[i], out[i - 1] + 1);
  return out;
}
/**
 * When a bus really leaves each stop: never before the minute in the timetable, and up to a minute and a half after it,
 * so that it drives as evenly as it can. `due` and `most` are the earliest and latest second for each stop, `need` the
 * seconds it takes to get there at least, and `lay` how long it is meant to stand there.
 */
export function evenly(due, most, need, lay) {
  const x = due.map((d, i) => (i ? Math.min(most[i], d + 20) : d));
  for (let turn = 0; turn < 300; turn++) for (let i = 0; i < x.length; i++) {
    const before = i ? x[i - 1] : null, after = i < x.length - 1 ? x[i + 1] - lay[i + 1] : null;
    const goal = before === null ? after - need[1] * 1.1 : after === null ? before + lay[i] + need[i] * 1.1 : before + lay[i] + (after - before - lay[i]) * (need[i] / (need[i] + need[i + 1] || 1));
    x[i] = clamp(goal, due[i], most[i]);
  }
  for (let i = 1; i < x.length; i++) x[i] = Math.max(x[i], x[i - 1] + lay[i] + 3, x[i - 1] + lay[i] + need[i] * 0.7);
  return x.map(Math.round);
}

/** The compass direction, in degrees, of a way that goes `dx` east and `dy` north. */
const compass = (dx, dy) => ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360;
/** How far along a line each of its points is, in meters. */
export const along = (line) => { const at = [0]; for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); return at; };
/** The spot this many meters along a line, and which way the line goes there. */
export function spotOn(line, at, s) {
  let i = 1;
  while (i < line.length - 1 && at[i] < s) i++;
  const [a, b] = [line[i - 1], line[i]], long = at[i] - at[i - 1] || 1, t = clamp((s - at[i - 1]) / long, 0, 1);
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, dx: (b[0] - a[0]) / long, dy: (b[1] - a[1]) / long };
}
/** Where a line passes closest to a spot, and how far the spot is to its right. */
export function passing(line, at, [x, y], from = 0, to = Infinity) {
  let best = null;
  for (let i = 1; i < line.length; i++) {
    if (at[i] < from || at[i - 1] > to) continue;
    const [a, b] = [line[i - 1], line[i]], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    if (!l) continue;
    const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (l * l), 0, 1), far = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t);
    if (!best || far < best.far) best = { far, s: at[i - 1] + l * t, right: ((x - a[0]) * dy - (y - a[1]) * dx) / l };
  }
  return best;
}
/** Where along a line its stops are, when all of them have to come in order. The best places are chosen for all stops together, because a loop or a road driven twice passes a stop more than once. */
function inOrder(line, at, spots) {
  // For every piece of the line: the least it costs to have the last stop so far on it, and where that stop is then.
  let cost = new Float64Array(line.length), where = new Float64Array(line.length);
  const back = [];
  for (const [x, y] of spots) {
    const costs = new Float64Array(line.length).fill(Infinity), places = new Float64Array(line.length), from = new Int32Array(line.length);
    for (let i = 1, best = 0; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]], dx = b[0] - a[0], dy = b[1] - a[1], l = at[i] - at[i - 1] || 1, s = at[i - 1] + ((x - a[0]) * dx + (y - a[1]) * dy) / l;
      // The stop before is on an earlier piece, or on this one and not past this stop.
      for (const k of [best, i]) {
        const here = clamp(s, Math.max(at[i - 1], where[k]), at[i]), u = (here - at[i - 1]) / l, c = cost[k] + (x - a[0] - dx * u) ** 2 + (y - a[1] - dy * u) ** 2;
        if (c < costs[i]) { costs[i] = c; places[i] = here; from[i] = k; }
      }
      if (cost[i] < cost[best]) best = i;
    }
    back.push({ places, from }); cost = costs; where = places;
  }
  const out = [];
  let i = cost.reduce((best, c, k) => (c < cost[best] ? k : best), 0);
  for (const { places, from } of back.reverse()) { out.unshift(places[i]); i = from[i]; }
  return out;
}
/** Sets how far along the line each stop is. The feed says it best, but distances are optional there and can have any unit. `long` is how long the feed says the line is. */
export function locateCalls(calls, line, at, poles, long) {
  const total = at.at(-1), last = calls.at(-1).s, rising = last > 0 && calls.every((c, i) => Number.isFinite(c.s) && c.s >= (calls[i - 1]?.s ?? 0));
  // The feed measures along its own line, a little differently from here. A trip can also end before its line does.
  const whole = Math.abs(total - last) / last < 0.05 ? last : long >= last ? long : 0;
  const places = rising && whole ? calls.map((c) => (c.s * total) / whole) : inOrder(line, at, calls.map((c) => poles.get(c.stop).at));
  calls.forEach((c, i) => { c.s = places[i]; });
}

/** Leaves out the points that a straight line comes within `near` meters of. */
export function simple(line, near) {
  const keep = new Set([0, line.length - 1]), todo = [[0, line.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop(), [p, q] = [line[a], line[b]], dx = q[0] - p[0], dy = q[1] - p[1], l = dx * dx + dy * dy;
    let far = near, at = -1;
    for (let i = a + 1; i < b; i++) {
      const t = l ? clamp(((line[i][0] - p[0]) * dx + (line[i][1] - p[1]) * dy) / l, 0, 1) : 0, d = Math.hypot(line[i][0] - p[0] - dx * t, line[i][1] - p[1] - dy * t);
      if (d > far) { far = d; at = i; }
    }
    if (at > 0) { keep.add(at); todo.push([a, at], [at, b]); }
  }
  return [...keep].sort((a, b) => a - b).map((i) => line[i]);
}

/** The road under a spot that goes the same way, from a grid of every road. */
function roadFinder(roads) {
  const cell = 40, grid = new Map();
  for (const r of roads) for (let i = 1; i < r.line.length; i++) {
    const [a, b] = [r.line[i - 1], r.line[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (cell / 2)));
    for (let k = 0, last = ""; k <= n; k++) { const key = `${Math.floor((a[0] + (b[0] - a[0]) * k / n) / cell)},${Math.floor((a[1] + (b[1] - a[1]) * k / n) / cell)}`; if (key === last) continue; last = key; const l = grid.get(key); if (l) l.push([a, b, r]); else grid.set(key, [[a, b, r]]); }
  }
  return (x, y, dx, dy) => {
    let best = null, near = 6;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [a, b, r] of grid.get(`${Math.floor(x / cell) + i},${Math.floor(y / cell) + j}`) ?? []) {
      const ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey);
      if (!l || Math.abs(ex * dx + ey * dy) / l < 0.8) continue;
      const t = clamp(((x - a[0]) * ex + (y - a[1]) * ey) / (l * l), 0, 1), d = Math.hypot(x - a[0] - ex * t, y - a[1] - ey * t);
      if (d < near) { near = d; best = r; }
    }
    return best;
  };
}

const STEP = 2;
/**
 * The line a bus really drives: in its lane instead of the middle of the road, around corners instead of over them, and
 * beside the curb where it stops. `calls` are the spots where its front stops, with how far to pull over in meters.
 * `zones` are stretches with a lane of their own, such as a bus station, where buses pass the ones that wait.
 */
export function driven(line, roadAt, calls, zones = []) {
  const at = along(line), total = at[at.length - 1], n = Math.max(2, Math.ceil(total / STEP)), points = Array.from({ length: n + 1 }, (_, i) => spotOn(line, at, (total * i) / n));
  const smooth = (v, r) => v.map((_, i) => { let sum = 0, all = 0; for (let k = -r; k <= r; k++) if (v[i + k] !== undefined) { const w = r + 1 - Math.abs(k); sum += v[i + k] * w; all += w; } return sum / all; });
  const lane = smooth(points.map((p, i) => { const s = (total * i) / n, z = zones.find((z) => s >= z.from && s <= z.to); if (z) return z.side; const r = roadAt(p.x, p.y, p.dx, p.dy); return r ? laneOf(r.width, r.oneway) : 0; }), 4);
  // The ends stay where they are, so buses enter and leave right at the edge of the map.
  const xs = smooth(points.map((p) => p.x), 2), ys = smooth(points.map((p) => p.y), 2);
  xs[0] = points[0].x; ys[0] = points[0].y; xs[n] = points[n].x; ys[n] = points[n].y;
  const way = points.map((_, i) => {
    const a = Math.max(0, i - 1), b = Math.min(n, i + 1), dx = xs[b] - xs[a], dy = ys[b] - ys[a], l = Math.hypot(dx, dy) || 1, s = (total * i) / n;
    let side = lane[i];
    // The whole bus stands beside the curb, not just its front.
    for (const c of calls) { const d = s - c.s, k = d < -11 ? 1 + (d + 11) / 14 : d > 1 ? 1 - (d - 1) / 12 : 1; if (k > 0 && c.side !== undefined) side += (c.side - side) * ease(k); }
    return [xs[i] + (dy / l) * side, ys[i] - (dx / l) * side];
  });
  // A lane bends in a wider curve than the middle of the road.
  const [ends, east, north] = [[way[0], way[n]], smooth(way.map((p) => p[0]), 2), smooth(way.map((p) => p[1]), 2)];
  return way.map((_, i) => (i === 0 ? ends[0] : i === n ? ends[1] : [east[i], north[i]]));
}

/** Where buses stand along a platform, the front one first. */
const BAY = 14, WAIT = 240, REST = 60;
/**
 * Gives every visit to a platform a bay of its own for as long as it stands there. A bus that starts here waits a few
 * minutes if nobody else needs the bay, and one that ends here soon leaves. Each visit has `come`, `go`, `first` and `last`.
 */
export function standIn(visits, bays) {
  const all = visits.map((v) => ({ v, from: v.first ? v.go - 45 : v.come - 6, to: v.last ? v.come + 25 : v.go + 10 })).sort((a, b) => a.from - b.from), held = Array.from({ length: bays }, () => []);
  let full = 0;
  for (const x of all) {
    const order = held.map((_, i) => i), free = (x.v.last ? order.reverse() : order).find((i) => held[i].every((o) => o.to <= x.from || o.from >= x.to));
    if (free === undefined) full++;
    x.v.bay = free ?? 0;
    held[x.v.bay].push(x);
  }
  for (const list of held) {
    list.sort((a, b) => a.from - b.from);
    list.forEach((x, i) => {
      if (x.v.last) x.to = Math.max(x.to, Math.min(x.v.come + REST, (list[i + 1]?.from ?? Infinity) - 10));
      if (x.v.first) x.from = Math.min(x.from, Math.max(x.v.go - WAIT, (list[i - 1]?.to ?? -Infinity) + 10));
      if (x.v.first) x.v.come = x.from;
      if (x.v.last) x.v.go = x.to;
    });
  }
  return full;
}

/** Follows the one-way lanes beside a platform back to the street they leave and on to the one they join. */
export function laneBeside(ring, ways, lineOf) {
  const mid = ring.reduce((m, q) => [m[0] + q[0] / ring.length, m[1] + q[1] / ring.length], [0, 0]), side = ways.filter((w) => w.tags.highway === "service" && w.tags.oneway === "yes").map((w) => ({ nodes: w.nodes, line: lineOf(w) })).filter((w) => w.line.length > 1 && w.line.some((p) => Math.hypot(p[0] - mid[0], p[1] - mid[1]) < 120));
  let best = null;
  for (const w of side) { const p = passing(w.line, along(w.line), mid); if (p.right > 0.5 && p.far < 9 && (!best || p.far < best.far)) best = { far: p.far, w }; }
  if (!best) return null;
  const chain = [best.w], outside = new Set(ways.filter((w) => w.tags.highway !== "service").flatMap((w) => w.nodes));
  for (let k = 0; k < 8; k++) { const n = chain[0].nodes[0], more = !outside.has(n) && side.find((w) => w.nodes[w.nodes.length - 1] === n && !chain.includes(w)); if (!more) break; chain.unshift(more); }
  for (let k = 0; k < 8; k++) { const n = chain[chain.length - 1].nodes.at(-1), more = !outside.has(n) && side.find((w) => w.nodes[0] === n && !chain.includes(w)); if (!more) break; chain.push(more); }
  return chain.flatMap((w, i) => (i ? w.line.slice(1) : w.line));
}

/** The tightest shape without a dent around some points. */
const hull = (points) => {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (list) => list.reduce((h, p) => { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 0) h.pop(); return [...h, p]; }, []);
  return [...half(sorted).slice(0, -1), ...half(sorted.reverse()).slice(0, -1)];
};
/** Whether only buses may drive here. */
const busesOnly = (t) => t.highway === "busway" || (t.highway === "service" && [t.bus, t.psv].some((v) => v === "yes" || v === "designated") && [t.motor_vehicle, t.vehicle, t.access].includes("no"));

/**
 * The asphalt of a bus station: its bus lanes, the ground between lanes that part and meet again, and the cycle paths
 * across them. `signs` are the posts on both sides where a lane leaves the street, with the way it drives.
 */
export function yardAt(lanes, crossings, lineOf, street) {
  const next = new Map(), roads = lanes.map((w) => ({ nodes: w.nodes, line: lineOf(w) })), fills = [], signs = [];
  for (const r of roads) next.set(r.nodes[0], [...(next.get(r.nodes[0]) ?? []), r]);
  const follow = (r) => { const chain = [r]; for (let k = 0; k < 12; k++) { const more = next.get(chain.at(-1).nodes.at(-1))?.find((n) => !chain.includes(n)); if (!more) break; chain.push(more); } return chain; };
  for (const parting of next.values()) for (let i = 1; i < parting.length; i++) {
    const one = follow(parting[0]), two = follow(parting[i]), meet = one.findIndex((r) => two.some((q) => q.nodes.at(-1) === r.nodes.at(-1)));
    if (meet < 0) continue;
    const end = one[meet].nodes.at(-1), other = two.slice(0, two.findIndex((q) => q.nodes.at(-1) === end) + 1), join = (l) => l.flatMap((r, k) => (k ? r.line.slice(1) : r.line));
    fills.push([...join(one.slice(0, meet + 1)), ...join(other).reverse().slice(1, -1)]);
  }
  const lines = roads.map(({ nodes, line }) => {
    // Where a lane meets the street, it ends at the edge of the street.
    const at = along(line), long = at.at(-1), a = street(nodes[0]), b = street(nodes.at(-1)), from = a ? Math.min(a / 2, long / 2) : 0, to = b ? long - Math.min(b / 2, long / 2) : long, cut = (s) => { const p = spotOn(line, at, s); return [p.x, p.y]; };
    if (a) { const p = spotOn(line, at, Math.min(long, a / 2 + 3)); signs.push({ node: nodes.at(-1), x: p.x, y: p.y, dx: p.dx, dy: p.dy, left: 3.7, right: 3.7 }); }
    return [cut(from), ...line.filter((_, i) => at[i] > from + 0.1 && at[i] < to - 0.1), cut(to)];
  });
  const on = new Set(roads.flatMap((r) => r.nodes)), across = crossings.filter((w) => w.nodes.some((n) => on.has(n)));
  // A lane widens where it leaves the street. The crossing there says how wide it is.
  for (const node of new Set(across.flatMap((w) => w.nodes.filter((n) => on.has(n))))) {
    const ends = across.filter((w) => w.nodes.includes(node)).flatMap(lineOf), wide = Math.max(...ends.flatMap((p) => ends.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1])))), lane = lanes.find((w) => w.nodes.includes(node)), mid = lineOf(lane)[lane.nodes.indexOf(node)];
    const beside = lines.flatMap((l) => { const at = along(l); return Array.from({ length: Math.ceil(at.at(-1)) }, (_, s) => spotOn(l, at, s)).filter((p) => Math.hypot(p.x - mid[0], p.y - mid[1]) < wide * 0.9).flatMap((p) => [-3, 3].map((o) => [p.x + p.dy * o, p.y - p.dx * o])); });
    fills.push(hull([...ends, ...beside]));
    // The signs stand at both ends of the crossing, a step farther in.
    for (const g of signs) if (g.node === node) { const off = ends.map((p) => (p[0] - mid[0]) * g.dy - (p[1] - mid[1]) * g.dx); Object.assign(g, { x: mid[0] + g.dx * 1.8, y: mid[1] + g.dy * 1.8, left: 0.6 - Math.min(...off), right: 0.6 + Math.max(...off) }); }
  }
  return { lines, fills, signs: signs.flatMap((g) => [-g.left, g.right].map((o) => ({ at: [g.x + g.dy * o, g.y - g.dx * o], turn: compass(g.dx, g.dy) }))), crossings: across.map((w) => ({ id: `w${w.id}`, dashed: w.tags["crossing:markings"] === "dashes", line: lineOf(w) })) };
}

const memo = (f) => { const known = new Map(); return (x) => { if (!known.has(x)) known.set(x, f(x)); return known.get(x); }; };
/** Rail replacement and taxis that come only when called aren't lines with a timetable of their own. */
const LINE = (ref, type) => (type === "3" || /^7\d\d$/.test(type)) && !/^(SEV|AST|ALT)\b/i.test(ref);

/**
 * Writes `buses.json`. `feed` is a folder with the unzipped GTFS files, with shapes, and `extract` a downloaded map. `credit` and `license` belong
 * to the timetable. `small` and `van` are patterns for the numbers of the lines that small buses and vans drive, because no feed says that.
 */
export async function addBuses(folder, say, { feed, day, extract, credit, license, small, van }) {
  if (!feed || !extract || !/^\d{4}-\d{2}-\d{2}$/.test(day ?? "")) throw new Error('Say where the timetable and the map are, and which day to show: --gtfs folder --extract map.osm.pbf --day 2027-01-12');
  if (!credit || !license) throw new Error('Say who made the timetable and what its license is: --credit "DELFI e.V., gtfs.de" --license CC-BY-4.0');
  const isOne = (pattern) => { const p = pattern && new RegExp(pattern); return (ref) => Boolean(p?.test(ref)); }, isVan = isOne(van), isSmall = isOne(small), kindOf = (ref) => (isVan(ref) ? "van" : isSmall(ref) ? "small" : "bus");
  const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), { center: [lat0, lon0], reach } = place, scene = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8"));
  const kx = METERS * Math.cos((lat0 * Math.PI) / 180), xy = (lat, lon) => [(lon - lon0) * kx, (lat - lat0) * METERS], inside = drawnIn(folder, place)?.on ?? (([x, y]) => Math.abs(x) <= reach && Math.abs(y) <= reach);
  const file = (name) => join(feed, `${name}.txt`), rows = async (name, keys, only = () => true) => { const out = []; if (existsSync(file(name))) await table(file(name), (get) => { const r = Object.fromEntries(keys.map((k) => [k, get(k)])); if (only(r)) out.push(r); }); return out; };

  // The timetable of the day, for every trip that calls inside the map.
  const runs = runsOn(day, await rows("calendar", ["service_id", "start_date", "end_date", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]), await rows("calendar_dates", ["service_id", "date", "exception_type"]));
  const routes = new Map((await rows("routes", ["route_id", "route_short_name", "route_type"], (r) => LINE(r.route_short_name, r.route_type))).map((r) => [r.route_id, r]));
  const poles = new Map((await rows("stops", ["stop_id", "stop_name", "stop_lat", "stop_lon"])).map((s) => [s.stop_id, { name: s.stop_name.trim(), at: xy(Number(s.stop_lat), Number(s.stop_lon)) }]));
  const trips = new Map((await rows("trips", ["trip_id", "route_id", "service_id", "shape_id"], (t) => runs.has(t.service_id) && routes.has(t.route_id))).map((t) => [t.trip_id, { ...t, calls: [] }])), here = new Set();
  await table(file("stop_times"), (get) => { const id = get("trip_id"); if (trips.has(id) && inside(poles.get(get("stop_id"))?.at ?? [Infinity, 0])) here.add(id); });
  await table(file("stop_times"), (get) => { const id = get("trip_id"); if (here.has(id)) trips.get(id).calls.push({ stop: get("stop_id"), order: Number(get("stop_sequence")), come: seconds(get("arrival_time")), go: seconds(get("departure_time")), s: get("shape_dist_traveled") ? Number(get("shape_dist_traveled")) : null, out: get("drop_off_type") !== "1", in: get("pickup_type") !== "1" }); });
  const shapes = new Map(), longs = new Map(), wanted = new Set([...here].map((id) => trips.get(id).shape_id));
  await table(file("shapes"), (get) => { const id = get("shape_id"); if (!wanted.has(id)) return; const l = shapes.get(id) ?? shapes.set(id, []).get(id); longs.set(id, Math.max(longs.get(id) ?? 0, Number(get("shape_dist_traveled")))); l.push([Number(get("shape_pt_sequence")), Number(get("shape_pt_lat")), Number(get("shape_pt_lon"))]); });
  for (const [id, l] of shapes) shapes.set(id, l.sort((a, b) => a[0] - b[0]).map(([, lat, lon]) => xy(lat, lon)).filter((p, i, all) => !i || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 0.05));

  // The poles, shelters, platforms and one-way roads on the map.
  const dLat = (reach + 200) / METERS, dLon = (reach + 200) / kx, box = [lat0 - dLat, lon0 - dLon, lat0 + dLat, lon0 + dLon];
  const [marks, areas, roofs, cycles, plots, ways, relations] = readExtract(extract, [
    ['node["highway"="bus_stop"]', 'node["public_transport"="platform"]["bus"="yes"]'], ['way["highway"="platform"]', 'way["public_transport"="platform"]["bus"="yes"]'], ['way["amenity"="shelter"]'], ['way["highway"="cycleway"]'], ['way["landuse"~"^(village_green|grass|flowerbed)$"]', 'way["amenity"="parking"]["parking"="street_side"]'], ['way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|busway|pedestrian|track|primary_link|secondary_link|trunk_link|motorway_link|tertiary_link)$"]'],
    ['relation["route"="bus"]', 'relation["route"="share_taxi"]'],
  ], box);
  // The feed names the association that sells the tickets. Who drives a line is on the map.
  const drivenBy = new Map(relations.filter((r) => r.tags.ref && r.tags.operator).map((r) => [r.tags.ref.replace(/ /g, ""), r.tags.operator]));
  const lineOf = (w) => w.geometry.filter(Boolean).map((p) => xy(p.lat, p.lon));
  // How wide each road is drawn comes from the map itself.
  const drawn = new Map(scene.roads.map(([width, x, y, x2, y2]) => [`${x},${y},${x2},${y2}`, width]));
  const roadAt = roadFinder(ways.map((w) => { const line = lineOf(w), k = line.slice(0, 2).flat().map((n) => Math.round(n * 2)).join(","); return { line, width: drawn.get(k) ?? WIDE[w.tags.highway] ?? 5, oneway: w.tags.oneway === "yes" || w.tags.junction === "roundabout" }; }).filter((r) => r.line.length > 1));
  /** How wide the road is that a line runs on. */
  const widthOf = ([a, b]) => roadAt(...a, b[0] - a[0], b[1] - a[1])?.width;
  const yes = (v) => v !== undefined && v !== "no", ring = (w) => { const l = lineOf(w); return l.length > 3 && w.nodes[0] === w.nodes[w.nodes.length - 1] ? l.slice(0, -1) : null; };
  const platforms = areas.map((w) => ({ id: `w${w.id}`, name: w.tags.name, tags: w.tags, ring: ring(w) })).filter((p) => p.ring && !yes(p.tags.train) && inside(p.ring[0]));
  const shelters = roofs.filter((w) => w.tags.shelter_type === "public_transport" || !w.tags.shelter_type).map((w) => ({ id: `w${w.id}`, ring: ring(w) })).filter((r) => r.ring && inside(r.ring[0]));
  const stops = [], known = new Map();
  for (const n of marks) {
    const at = xy(n.lat, n.lon), t = n.tags;
    if (!inside(at) || t.public_transport === "stop_position") continue;
    stops.push({ id: `n${n.id}`, name: t.name?.trim(), at, tags: t, lines: new Set(), ways: [] });
  }
  for (const p of platforms) stops.push({ id: p.id, name: p.name?.trim(), at: p.ring.reduce((m, q) => [m[0] + q[0] / p.ring.length, m[1] + q[1] / p.ring.length], [0, 0]), tags: p.tags, ring: p.ring, lines: new Set(), ways: [] });
  // At a platform with bus lanes, each bus gets a bay. The letter of the platform is on the spot where buses stop.
  for (const o of stops) {
    o.lane = o.ring && laneBeside(o.ring, ways, lineOf);
    if (!o.lane) continue;
    const at = along(o.lane), s = o.ring.map((q) => passing(o.lane, at, q).s), from = Math.min(...s), to = Math.max(...s);
    o.bays = Array.from({ length: Math.max(1, Math.round((to - from) / BAY)) }, (_, k) => to - 1.5 - k * BAY);
    o.letter = marks.filter((n) => n.tags.public_transport === "stop_position").map((n) => ({ ref: n.tags.local_ref ?? n.tags.ref, p: passing(o.lane, at, xy(n.lat, n.lon)) })).filter(({ ref, p }) => ref && p.far < 0.5 && p.s > from && p.s < to + 12).sort((a, b) => b.p.s - a.p.s)[0]?.ref;
  }

  // Which pole a call belongs to: the nearest one on the right of the way the bus drives. The feed often gives one point for both sides of a road.
  const poleFor = (id, line, at, s) => {
    const p = poles.get(id), here = spotOn(line, at, s);
    let best = null;
    for (const o of stops) {
      if (Math.hypot(o.at[0] - here.x, o.at[1] - here.y) > (o.ring ? 60 : 110)) continue;
      const w = passing(line, at, o.at, s - 110, s + 110), same = o.name && (plainName(o.name) === plainName(p.name) || plainName(p.name).includes(plainName(o.name)) || plainName(o.name).includes(plainName(p.name)));
      if (o.lane || !w || w.right < 0.5 || w.far > (o.ring ? 16 : 14)) continue;
      const far = Math.hypot(o.at[0] - p.at[0], o.at[1] - p.at[1]), off = Math.abs(w.s - s) * 0.5 + far + (same ? 0 : 45);
      if (off < 90 && (!best || off < best.off)) best = { off, stop: o, s: w.s, right: w.right };
    }
    if (best) return best;
    // Out in the country one pole often serves both ways, so the bus stops across the road from it.
    for (const o of stops) {
      const w = o.name && !o.ring && plainName(o.name) === plainName(p.name) && Math.hypot(o.at[0] - here.x, o.at[1] - here.y) < 60 ? passing(line, at, o.at, s - 60, s + 60) : null;
      if (w && w.far < 14 && (!best || Math.abs(w.s - s) < best.off)) best = { off: Math.abs(w.s - s), stop: o, s: w.s, across: true };
    }
    return best;
  };
  const nameOf = (id) => poles.get(id).name.replace(`${place.name}, `, "");
  /** The nearest platform of the bus station with the same name. */
  const platformFor = memo((p) => stops.filter((o) => o.lane && plainName(o.name ?? "") === plainName(p.name)).map((o) => ({ o, far: Math.min(...o.ring.map((q, i) => { const n = [q, o.ring[(i + 1) % o.ring.length]]; return passing(n, along(n), p.at).far; })) })).filter((x) => x.far < 9).sort((a, b) => a.far - b.far)[0]?.o);
  const lines = [], lineAt = new Map(), paths = [], pathAt = new Map(), timed = new Map(), all = [];
  let made = 0, cut = 0, full = 0, lost = 0;
  const faulty = [];
  for (const id of here) {
    const trip = trips.get(id), line = shapes.get(trip.shape_id);
    if (!line || line.length < 2) { lost++; continue; }
    const calls = trip.calls.sort((a, b) => a.order - b.order), at = along(line);
    // One bad trip leaves out only itself.
    try {
      if (calls.length < 2 || calls.some((c) => !poles.has(c.stop))) throw new Error(`Check stop_times.txt for trip ${id}: need at least two known stops`);
      locateCalls(calls, line, at, poles, longs.get(trip.shape_id));
      fillTimes(calls, id);
    } catch (e) { faulty.push(e.message); continue; }
    const even = spread(calls.map((c) => c.come), calls.map((c) => c.s));
    calls.forEach((c, i) => { Object.assign(c, { due: c.go, lay: c.go - c.come, first: i === 0, last: i === calls.length - 1 }); c.go = Math.max(even[i], c.lay ? c.go : 0); c.come = even[i]; });
    for (const c of calls) c.ring = platformFor(poles.get(c.stop));
    // The feed's own line cuts across the bus station, so there the bus takes the lane beside its platform.
    all.push({ route: routes.get(trip.route_id), line, calls, to: poles.get(calls[calls.length - 1].stop).name });
  }
  if (here.size && lost === here.size) throw new Error("This timetable doesn't say where its buses drive. It needs shapes.txt.");
  for (const o of stops.filter((o) => o.lane)) full += standIn(all.flatMap((t) => t.calls.filter((c) => c.ring === o)), o.bays.length);
  for (const t of all) {
    const { calls } = t;
    let { line } = t;
    const zones = [];
    for (const [i, c] of calls.entries()) {
      // Away from a bus station a bus that starts its trip waits a minute, and one that ends it leaves its passengers out.
      if (!c.ring) { if (c.first) c.come = c.go - 60; if (c.last) c.go = c.come + 40; continue; }
      const { lane, bays } = c.ring, at = along(line), long = along(lane).at(-1), near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 4;
      let j = -1, k = -1;
      for (let n = 0; n < line.length; n++) { if (!c.first && at[n] <= c.s + 5 && near(line[n], lane[0])) j = n; if (!c.last && k < 0 && at[n] >= c.s - 5 && near(line[n], lane.at(-1))) k = n; }
      if ((!c.first && j < 0) || (!c.last && k < 0)) { c.ring = undefined; continue; }
      const head = c.first ? [] : line.slice(0, j), tail = c.last ? [] : line.slice(k + 1), before = c.first ? 0 : at[j], shift = c.last ? 0 : before + long - at[k];
      line = [...head, ...lane, ...tail];
      c.s = before + bays[c.bay];
      for (const later of calls.slice(i + 1)) later.s += shift;
      zones.push({ from: before + 8, to: before + long - 8, side: -1.2 });
      c.stand = true;
    }
    const at = along(line);
    // The part of the trip inside the map.
    const inMap = line.map(inside), first = inMap.indexOf(true), end = inMap.lastIndexOf(true);
    if (first < 0 || end - first < 1) { cut++; continue; }
    const from = at[first], to = at[end], timeAt = (s) => { let i = 1; while (i < calls.length - 1 && calls[i].s < s) i++; const [a, b] = [calls[i - 1], calls[i]]; return a.go + (b.come - a.go) * clamp((s - a.s) / (b.s - a.s || 1), 0, 1); };
    const road = line.slice(first, end + 1), mine = along(road), shown = calls.filter((c) => c.s >= from - 1 && c.s <= to + 1 && inside(poles.get(c.stop).at));
    if (!shown.length) { cut++; continue; }
    for (const z of zones) { z.from -= from; z.to -= from; }
    const met = shown.map((c) => {
      const s = clamp(c.s - from, 0, to - from);
      if (c.stand) { const edge = c.ring.ring.flatMap((q, i, all) => { const n = all[(i + 1) % all.length]; return Array.from({ length: 9 }, (_, k) => [q[0] + (n[0] - q[0]) * k / 8, q[1] + (n[1] - q[1]) * k / 8]); }).map((q) => passing(road, mine, q, s - 14, s + 2)).filter((p) => p && p.s > s - 13 && p.s < s + 1 && p.right > 0).map((p) => p.right); return { ...c, s, pole: c.ring, side: Math.min(...edge) - BUS / 2 - 0.25 }; }
      const found = poleFor(c.stop, road, mine, s);
      // A pole without a name on the map gets the one in the timetable.
      if (found) found.stop.name ||= nameOf(c.stop);
      if (found) return { ...c, s: found.s, pole: found.stop, right: found.across ? 0 : found.right, across: found.across };
      // No pole on the map, so one stands where the feed puts the stop, at the edge of the road.
      const p = spotOn(road, mine, s), r = roadAt(p.x, p.y, p.dx, p.dy), right = (r ? r.width / 2 : 3) + 1.2, key = `${c.stop} ${p.dx > 0} ${p.dy > 0}`;
      let own = known.get(key);
      if (!own) { own = { id: `g${known.size + 1}`, name: nameOf(c.stop), at: [p.x + p.dy * right, p.y - p.dx * right], tags: {}, lines: new Set(), ways: [], guessed: true }; known.set(key, own); stops.push(own); }
      return { ...c, s, pole: own, right };
    });
    // Poles found by halves can end up in the wrong order where a road is driven twice.
    met.forEach((c, i) => { if (i && c.s <= met[i - 1].s) c.s = Math.min(to - from, met[i - 1].s + 1); });
    for (const c of met) if (!c.stand) { const p = spotOn(road, mine, c.s), r = roadAt(p.x, p.y, p.dx, p.dy), lane = r ? laneOf(r.width, r.oneway) : 0; c.side = clamp(c.right - BUS / 2 - 0.9, lane - 0.4, Math.max(lane, (r ? r.width / 2 : 2.5) - BUS / 2 + 0.3)); }
    const way = driven(road, roadAt, met, zones), now = along(way), longer = now.at(-1) / (mine.at(-1) || 1);
    const thin = simple(way, 0.12).map((p) => p.map((n) => Math.round(n * 10))), real = thin.map((q) => q.map((n) => n / 10)), measured = along(real), flat = thin.flatMap(([x, y], i) => (i ? [x - thin[i - 1][0], y - thin[i - 1][1]] : [x, y])), key = flat.join(",");
    let path = pathAt.get(key);
    if (path === undefined) { path = paths.push(flat) - 1; pathAt.set(key, path); }
    const ref = t.route.route_short_name;
    let l = lineAt.get(ref);
    if (l === undefined) { l = lines.push({ ref, kind: kindOf(ref), by: drivenBy.get(ref.replace(/ /g, "")) }) - 1; lineAt.set(ref, l); }
    // An empty bus drives into the station before its trip, and out again after it.
    const slow = (m) => Math.round(m / 5) + 6, starts = first === 0 && shown[0] === calls[0], stopsHere = end === line.length - 1 && shown.at(-1) === calls.at(-1), track = wayOf(flat);
    const spots = met.map((c) => { const w = spotOn(way, now, c.s * longer); c.pole.lines.add(l); if (!c.across) c.pole.ways.push([w.dx, w.dy]); return Math.min(Math.floor(track.long * 10) / 10, Math.round(passing(real, measured, [w.x, w.y], c.s * longer - 60, c.s * longer + 60).s * 10) / 10); });
    // The stops inside the map, and the edge of the map where the trip goes on past it.
    const legs = met.map((c, i) => ({ at: spots[i], due: c.due, most: c.first || c.lay ? c.due : c.due + 100, lay: c.lay }));
    if (!starts) { const t = timeAt(from); legs.unshift({ at: 0, due: t - 90, most: t + 90, lay: 0 }); }
    if (!stopsHere) { const t = timeAt(to); legs.push({ at: track.long, due: t - 90, most: t + 120, lay: 0 }); }
    const edge = (i) => (i === 0 && !starts) || (i === legs.length - 1 && !stopsHere), need = legs.map((g, i) => (i ? needed(track, legs[i - 1].at, g.at, !edge(i - 1), !edge(i)) + (edge(i) ? 0 : 8) : 0));
    const leaves = legs.length > 1 ? evenly(legs.map((g) => g.due), legs.map((g) => g.most), need, legs.map((g) => g.lay)) : legs.map((g) => g.due), skip = starts ? 0 : 1, own = leaves.slice(skip);
    const wait = met.map((c, i) => { const k = i + skip, gap = Math.min(k ? leaves[k] - leaves[k - 1] : 99, k + 1 < leaves.length ? leaves[k + 1] - leaves[k] : 99); return c.lay || Math.round(clamp(gap * 0.2, 3, 14)); });
    // Where the line goes on past the edge of the map, even the first or last stop of a trip is one like any other.
    const times = met.map((c, i) => { const end = c.last && stopsHere; return [c.first && starts ? c.come : end ? own[i] : own[i] - wait[i], end ? own[i] + (c.go - c.come) : own[i]]; });
    const start = entryTime(Math.round(starts ? times[0][0] - (met[0].stand ? slow(spots[0]) : 0) : leaves[0]), met), finish = Math.round(stopsHere ? times.at(-1)[1] + (met.at(-1).stand ? slow(track.long - spots.at(-1)) : 0) : leaves.at(-1));
    const list = met.map((c, i) => [c.pole, spots[i], Math.round(times[i][0]) - start, Math.round(times[i][1]) - start, c.in && !c.last ? c.due - start : NO_PICKUP]);
    const pattern = JSON.stringify([l, t.to, path, finish - start, list.map(([p, ...r]) => [p.id, ...r])]), old = timed.get(pattern);
    if (old) old.starts.push(start); else timed.set(pattern, { line: l, to: t.to, path, long: finish - start, ends: [starts, stopsHere], calls: list, starts: [start] });
    made++;
  }
  if (!made) throw new Error(faulty[0] ?? `No bus trips on this map for ${day}. Check the feed, shapes and service day.`);
  const turned = new Map(lines.map((l, i) => [l, i]).sort(([a], [b]) => a.ref.localeCompare(b.ref, "en", { numeric: true })).map(([, i], n) => [i, n]));
  const kept = stops.filter((s) => s.name).sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true })), index = new Map(kept.map((s, i) => [s, i])), dm = ([x, y]) => [Math.round(x * 10), Math.round(y * 10)];
  const facing = (s) => {
    if (s.ways.length) { const [x, y] = s.ways.reduce((m, w) => [m[0] + w[0], m[1] + w[1]], [0, 0]); return Math.round(compass(x, y)); }
    // Nobody drives here on this day, so the pole looks at the nearest road, which passes on its left.
    let best = null;
    for (const w of ways) { const line = lineOf(w); if (line.length < 2 || !WIDE[w.tags.highway]) continue; const p = passing(line, along(line), s.at); if (p && (!best || p.far < best.far)) { const q = spotOn(line, along(line), p.s), k = p.right > 0 ? 1 : -1; best = { far: p.far, turn: compass(q.dx * k, q.dy * k) }; } }
    return best ? Math.round(best.turn) : 0;
  };
  // Around a platform with lanes of its own, the ground is drawn too. A photo from the air is too blurry for someone who stands there.
  const width = new Map(ways.filter((w) => !busesOnly(w.tags) && w.tags.highway !== "service").flatMap((w) => { const l = lineOf(w); return w.nodes.map((n) => [n, l.length > 1 ? (widthOf(l) ?? 6) : 6]); }));
  const lanesNear = ways.filter((w) => busesOnly(w.tags) && lineOf(w).some((p) => stops.some((o) => o.lane && Math.hypot(o.at[0] - p[0], o.at[1] - p[1]) < 60))), red = new Set((place.busStation?.red ?? []).map((r) => r.id));
  const yard = lanesNear.length ? yardAt(lanesNear, cycles.filter((w) => w.tags.cycleway === "crossing"), lineOf, (n) => width.get(n)) : null;
  // What lies around it, up to 40 meters from the lanes: streets, squares, cycle paths, parking and planted ground.
  const beside = [], spots = yard?.lines.flat() ?? [], [west, east, south, north] = [Math.min(...spots.map((p) => p[0])) - 40, Math.max(...spots.map((p) => p[0])) + 40, Math.min(...spots.map((p) => p[1])) - 40, Math.max(...spots.map((p) => p[1])) + 40], close = (l) => l.some(([x, y]) => x > west && x < east && y > south && y < north);
  /** The pieces of a line inside that box, with a corner every two meters where it is cut. */
  const inBox = (l) => { const at = along(l), out = [[]]; for (let s = 0; s <= at.at(-1); s += 2) { const p = spotOn(l, at, s); if (close([[p.x, p.y]])) out.at(-1).push([p.x, p.y]); else if (out.at(-1).length) out.push([]); } if (close([l.at(-1)])) out.at(-1).push(l.at(-1)); return out.filter((o) => o.length > 1).map((o) => simple(o, 0.05)); };
  if (yard) for (const w of [...plots, ...ways, ...cycles]) {
    const l = lineOf(w), t = w.tags, closed = ring(w);
    if (l.length < 2 || busesOnly(t) || t.cycleway === "crossing" || t.tunnel || t.bridge) continue;
    if (closed && (t.landuse || t.amenity || (t.highway === "pedestrian" && t.area === "yes"))) { if (close(closed)) beside.push({ kind: t.landuse ? "green" : t.amenity ? "parking" : "square", line: closed }); }
    else if (t.highway === "cycleway" || (!closed && t.highway !== "track" && t.highway !== "pedestrian")) for (const line of inBox(l)) beside.push({ kind: t.highway === "cycleway" ? "path" : "street", line, wide: t.highway === "cycleway" ? 2 : widthOf(l) ?? 5, ...(red.has(`w${w.id}`) && { red: true }) });
  }
  const out = {
    source: ["OpenStreetMap contributors", credit], license: `ODbL-1.0 and ${license}`, read: new Date().toISOString().slice(0, 10), day, timeZone: timeZoneAt(lat0, lon0),
    lines: [...turned].sort((a, b) => a[1] - b[1]).map(([i]) => lines[i]),
  };
  const stopRow = (s) => ({ id: s.id, name: s.name, at: dm(s.at), turn: facing(s), ...(yes(s.tags.shelter) && !shelters.some((r) => Math.hypot(r.ring[0][0] - s.at[0], r.ring[0][1] - s.at[1]) < 30) && { shelter: true }), ...(yes(s.tags.bench) && { bench: true }), ...(yes(s.tags.bin) && { bin: true }), ...(yes(s.tags.tactile_paving) && { tactile: true }), ...(s.guessed && { guessed: true }), ...(s.letter && { letter: s.letter }), ...(s.ring && { platform: s.ring.map(dm) }), ...(s.lane && { lane: simple(s.lane, 0.1).map(dm) }), lines: [...s.lines].map((l) => turned.get(l)).sort((a, b) => a - b) });
  const near = shelters.filter((r) => kept.some((s) => Math.hypot(r.ring[0][0] - s.at[0], r.ring[0][1] - s.at[1]) < 45));
  const patterns = [...timed.values()].sort((a, b) => turned.get(a.line) - turned.get(b.line) || a.starts[0] - b.starts[0]).map((r) => ({ line: turned.get(r.line), to: r.to, path: r.path, long: r.long, ends: r.ends.map(Number), calls: r.calls.filter(([p]) => index.has(p)).map(([p, ...rest]) => [index.get(p), ...rest]), starts: r.starts.sort((a, b) => a - b) }));
  const listOf = (l) => `[\n${l.map((x) => JSON.stringify(x)).join(",\n")}\n]`;
  writeFileSync(join(folder, "buses.json"), `${JSON.stringify(out).slice(0, -1)},"stops":${listOf(kept.map(stopRow))},"shelters":${listOf(near.map((r) => r.ring.map(dm)))},${yard ? `"yard":${JSON.stringify({ lanes: yard.lines.map((l) => l.map(dm)), fills: yard.fills.map((l) => l.map(dm)), crossings: yard.crossings.map((c) => ({ line: c.line.map(dm), ...(c.dashed && { dashed: true }), ...(red.has(c.id) && { red: true }) })), signs: yard.signs.map((g) => [...dm(g.at), Math.round(g.turn)]), beside: beside.map((b) => ({ ...b, line: b.line.map(dm) })) })},` : ""}"paths":${listOf(paths)},"routes":${listOf(patterns)}}\n`);
  say(`Buses: ${lines.length} lines with ${made} trips on ${day}, and ${kept.length} stops, ${kept.filter((s) => s.guessed).length} of them without a pole on the map.${cut ? ` ${cut} trips never really enter the map.` : ""}${lost ? ` ${lost} trips are left out, because the timetable doesn't say where they drive.` : ""}${faulty.length ? ` ${faulty.length} trips are left out, because their stops or times are wrong. ${faulty[0]}.` : ""}${full ? ` ${full} times a platform had no free bay.` : ""}`);
}
