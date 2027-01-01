// Ways for the people who walk through a place's pedestrian streets and squares: from one shop to another, or in and out at an end. The squares come from
// OpenStreetMap. Who walks there is made up, so the file holds only lines, and `engine/passers.ts` lets people walk along them.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { NEEDS } from "../engine/passers.ts";
import { wholeOf } from "./apart.mjs";
import { readExtract } from "./extract.mjs";
import { HEADS, LINES, NOTHING } from "./extras.mjs";
import { away, boxOf, cheapestFirst, dice, homesIn, insideOf, METERS, metersFrom, simplify, squareMeters } from "./geo.mjs";
import { deltas, together } from "./paving.mjs";

const SOURCE = "OpenStreetMap contributors", QUESTIONS = [['way["highway"="pedestrian"]["area"="yes"]'], ['way["highway"~"^(footway|path|pedestrian|living_street|residential|service|unclassified|tertiary|secondary)$"]']];
/** Meters along a square of the grid that the ways are looked for on, how thick a thing such as a lamp or a tree is, from its middle, and how far around a spot anything matters. */
const CELL = 0.5, THICK = 0.2, FREE = 4;
/** Only squares with this many shops around them have people, and a shop belongs to one that is at most `REACH` meters away. */
const SHOPS = 5, REACH = 14;
/** One way for this many square meters, though never more than `MOST` in a place, and the shortest and the longest way in meters. */
const EACH = 170, MOST = 60, SHORT = 45, LONG = 420;

/** Rounds the corners of a line, whose ends stay where they are. */
const rounded = (line) => [line[0], ...line.slice(1).flatMap((q, i) => { const p = line[i]; return [0.25, 0.75].map((t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }), line[line.length - 1]];

/** Whether a spot is within `by` meters of a box. */
const close = ([x, y], [a, b, c, d], by) => x > a - by && x < c + by && y > b - by && y < d + by;

/** Tells how many meters of free ground there are around a spot, up to `FREE`. `walls` are the outlines of buildings, and `things` are spots that people walk around, with how thick they are. */
export function roomOf({ walls, things }) {
  const homes = walls.map((r) => [r, boxOf(r)]);
  return (p) => {
    let free = FREE;
    for (const [x, y, thick = THICK] of things) free = Math.min(free, Math.hypot(x - p[0], y - p[1]) - thick);
    for (const [r, box] of homes) if (free > 0 && close(p, box, free)) free = Math.min(free, away(p, r));
    return Math.max(0, free);
  };
}
/** The least room along each piece of a line. */
export const roomAlong = (line, free) => line.slice(1).map((q, i) => { const p = line[i], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.2)); return Math.min(...Array.from({ length: n + 1 }, (_, k) => free([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]))); });

/** Ways over one square. `ring` is its outline, `free` the room around a spot, and `doors` where they come from and go to, all in meters. */
export function strollsOf({ ring, free, doors, most = MOST, seed = 1 }) {
  const [x0, y0, x1, y1] = boxOf(ring), wide = Math.ceil((x1 - x0) / CELL) + 1, deep = Math.ceil((y1 - y0) / CELL) + 1, on = insideOf(ring), chance = dice(seed), room = new Float32Array(wide * deep).fill(-1);
  const at = (i) => [x0 + (i % wide) * CELL, y0 + Math.floor(i / wide) * CELL];
  for (let i = 0; i < room.length; i++) { const p = at(i); if (on(p)) room[i] = free(p); }
  const open = (i) => room[i] >= NEEDS, all = [...room.keys()].filter(open);
  const ends = doors.flatMap((d) => { let best = -1, near = REACH; for (const i of all) { const p = at(i), far = Math.hypot(p[0] - d[0], p[1] - d[1]); if (far < near) { near = far; best = i; } } return best < 0 ? [] : [best]; });
  if (new Set(ends).size < 2) return [];
  const steps = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a, b, Math.hypot(a, b) * CELL]);
  /** Everybody has places of their own where they like to walk, so that not all take the same line. */
  const liked = () => { const [a, b, c, d] = Array.from({ length: 4 }, () => chance() * 6.28); return ([x, y]) => 1.35 + 0.35 * Math.sin(x / 5.3 + y / 9.1 + a) * Math.sin(y / 6.1 - x / 13 + b) + 0.35 * Math.sin(x / 2.9 + c) * Math.sin(y / 3.3 + d); };
  const out = [];
  for (let tries = 0; out.length < most && tries < most * 6; tries++) {
    const [from, to] = [0, 0].map(() => ends[Math.floor(chance() * ends.length)]), [a, b] = [at(from), at(to)], straight = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (straight < SHORT || straight > LONG) continue;
    const likes = liked(), cost = new Map([[from, 0]]), before = new Map(), list = cheapestFirst(), done = new Set();
    list.push(straight, from);
    while (list.size) {
      const [, i] = list.pop();
      if (i === to) break;
      if (done.has(i)) continue;
      done.add(i);
      const cx = i % wide, cy = Math.floor(i / wide);
      for (const [dx, dy, l] of steps) {
        const x = cx + dx, y = cy + dy, k = y * wide + x;
        if (x < 0 || y < 0 || x >= wide || y >= deep || !open(k) || done.has(k)) continue;
        const p = at(k), c = cost.get(i) + l * (likes(p) + 1.6 * Math.exp((NEEDS - room[k]) / 0.5));
        if (c < (cost.get(k) ?? Infinity)) { cost.set(k, c); before.set(k, i); list.push(c + Math.hypot(p[0] - b[0], p[1] - b[1]) * 0.65, k); }
      }
    }
    if (!before.has(to)) continue;
    const line = [];
    for (let i = to; i !== undefined; i = before.get(i)) line.unshift(at(i));
    out.push(rounded(rounded(simplify(line, 0.45))));
  }
  return out;
}

/** Where streets and paths leave a square. */
export const waysOut = (ring, lines) => { const on = insideOf(ring); return lines.flatMap((line) => line.slice(1).flatMap((q, i) => { const p = line[i], [a, b] = [on(p), on(q)]; if (a === b) return []; let [t0, t1] = [0, 1]; for (let k = 0; k < 20; k++) { const t = (t0 + t1) / 2; if (on([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]) === a) t0 = t; else t1 = t; } return [[p[0] + (q[0] - p[0]) * t0, p[1] + (q[1] - p[1]) * t0]]; })); };

/** Writes `strolls.json`. */
export function addStrolls(folder, say, { extract }) {
  if (!extract) throw new Error("Say where the map is: --extract map.osm.pbf");
  // The map with everything that is kept in parts, as the site shows it.
  const { place, scene, files } = wholeOf(folder), raw = (name) => files[name] ?? (existsSync(join(folder, name)) ? readFileSync(join(folder, name)) : null), read = (name) => JSON.parse(raw(name) ?? "null"), to = metersFrom(place.center);
  const [lat, lon] = place.center, high = (place.reach + 100) / METERS, box = [lat - high, lon - high * 2, lat + high, lon + high * 2];
  const [squares, streets] = ((maps) => QUESTIONS.map((_, i) => together(maps.map((m) => m[i])).map((w) => w.geometry.filter(Boolean).map((p) => to([p.lat, p.lon])))))(extract.split(",").map((file) => readExtract(file, QUESTIONS, box)));
  const stands = read("street-things.json") ?? NOTHING, forest = raw("trees.bin") ?? Buffer.alloc(0), trees = new Int16Array(forest.buffer.slice(forest.byteOffset, forest.byteOffset + forest.length)), walls = homesIn(scene);
  const things = Object.keys(NOTHING).flatMap((k) => stands[k] ?? []).map(([x, y]) => [x / 10, y / 10]);
  for (let i = 0; i < trees.length; i += 3) if (trees[i + 2]) things.push([trees[i] / 2, trees[i + 1] / 2]);
  // Fences and hedges are spots close together, and steps are no obstacle. A hedge says how wide it is.
  for (const k of LINES) if (k !== "steps") for (const row of stands[k] ?? []) {
    const line = row.slice(HEADS[k]).map((v) => v / 10), thick = k === "hedges" ? row[2] / 20 : THICK / 2;
    for (let i = 2; i < line.length; i += 2) { const [ax, ay, bx, by] = line.slice(i - 2, i + 2), n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 0.2)); for (let j = 0; j <= n; j++) things.push([ax + ((bx - ax) * j) / n, ay + ((by - ay) * j) / n, thick]); }
  }
  const shops = (read("street.json")?.shops ?? []).map((s) => to(s.at));
  const busy = squares.map((ring) => ({ ring, box: boxOf(ring) })).map((s) => ({ ...s, doors: shops.filter((p) => close(p, s.box, REACH) && away(p, s.ring) < REACH) })).filter((s) => s.doors.length >= SHOPS);
  let left = MOST;
  const ways = busy.flatMap(({ ring, box, doors }, i) => {
    const [x0, y0, x1, y1] = box, free = roomOf({ walls: walls.filter((r) => { const [a, b, c, d] = boxOf(r); return a < x1 + FREE && c > x0 - FREE && b < y1 + FREE && d > y0 - FREE; }), things: things.filter((t) => close(t, box, FREE + 1)) });
    const most = Math.min(left, Math.round(Math.abs(squareMeters(ring)) / EACH)), got = strollsOf({ ring, free, doors: [...doors, ...waysOut(ring, streets)], most, seed: 7 + i });
    left -= got.length;
    return got.map((l) => { const line = simplify(l, 0.06).map((p) => p.map((v) => Math.round(v * 10) / 10)); return { line: deltas(line), room: roomAlong(line, free).map((v) => Math.floor(v * 10)) }; });
  });
  if (!ways.length) return say(`${place.name} has no pedestrian street or square with ${SHOPS} shops or more, so nobody walks there.`);
  const rows = (lists) => lists.map((l) => `  ${JSON.stringify(l)}`).join(",\n");
  writeFileSync(join(folder, "strolls.json"), `{\n "source": ${JSON.stringify(SOURCE)}, "license": "ODbL-1.0", "read": "${new Date().toISOString().slice(0, 10)}",\n "ways": [\n${rows(ways.map((w) => w.line))}\n ],\n "room": [\n${rows(ways.map((w) => w.room))}\n ]\n}\n`);
  say(`${place.name}: ${ways.length} ways over ${busy.length} pedestrian ${busy.length === 1 ? "square" : "squares"}.`);
}
