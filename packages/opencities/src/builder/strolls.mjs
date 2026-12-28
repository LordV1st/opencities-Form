// Ways for the people who walk through a place's pedestrian streets and squares: from one shop to another, or in and out at an end. The squares come from
// OpenStreetMap. Who walks there is made up, so the file holds only lines, and `engine/passers.ts` lets people walk along them.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { thingsWith } from "./extras.mjs";
import { extrasIn, sceneIn } from "./apart.mjs";
import { readExtract } from "./extract.mjs";
import { boxOf, insideOf, metersFrom, simplify, squareMeters } from "./geo.mjs";
import { deltas, together } from "./paving.mjs";
import { treesWith } from "./extras.mjs";

const SOURCE = "OpenStreetMap contributors", QUESTIONS = [['way["highway"="pedestrian"]["area"="yes"]'], ['way["highway"~"^(footway|path|pedestrian|living_street|residential|service|unclassified|tertiary|secondary)$"]']];
/** Meters along a square of the grid that the ways are looked for on, and how far people keep from walls and from things such as lamps. */
const CELL = 0.5, WALL = 0.7, THING = 0.75;
/** Only squares with this many shops around them have people, and a shop belongs to one that is at most `REACH` meters away. */
const SHOPS = 5, REACH = 14;
/** One way for this many square meters, though never more than `MOST` in a place, and the shortest and the longest way in meters. */
const EACH = 170, MOST = 60, SHORT = 45, LONG = 420;

/** Numbers between 0 and 1 that are the same every time. */
const chances = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
/** A row of open spots, the cheapest first. */
function queue() {
  const heap = [];
  return {
    get size() { return heap.length; },
    add(cost, what) { let i = heap.push([cost, what]) - 1; while (i) { const up = (i - 1) >> 1; if (heap[up][0] <= heap[i][0]) break; [heap[up], heap[i]] = [heap[i], heap[up]]; i = up; } },
    take() { const [first] = heap, last = heap.pop(); if (heap.length) { heap[0] = last; for (let i = 0; ;) { let k = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[k][0]) k = c; if (k === i) break; [heap[k], heap[i]] = [heap[i], heap[k]]; i = k; } } return first; },
  };
}
/** Rounds the corners of a line, whose ends stay where they are. */
const rounded = (line) => [line[0], ...line.slice(1).flatMap((q, i) => { const p = line[i]; return [0.25, 0.75].map((t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }), line[line.length - 1]];

/** Ways over one square. `ring` is its outline, `walls` are the outlines of buildings, `things` spots that people walk around, and `doors` where they come from and go to, all in meters. */
export function strollsOf({ ring, walls, things, doors, most = MOST, seed = 1 }) {
  const [x0, y0, x1, y1] = boxOf(ring), wide = Math.ceil((x1 - x0) / CELL) + 1, deep = Math.ceil((y1 - y0) / CELL) + 1, on = insideOf(ring), chance = chances(seed), room = new Float32Array(wide * deep).fill(-1);
  const at = (i) => [x0 + (i % wide) * CELL, y0 + Math.floor(i / wide) * CELL], homes = walls.map((r) => [r, boxOf(r)]).filter(([, [a, b, c, d]]) => a < x1 + 2 && c > x0 - 2 && b < y1 + 2 && d > y0 - 2);
  const beside = ([x, y], r) => { let near = 9; for (let i = 0; i < r.length; i++) { const [ax, ay] = r[i], [bx, by] = r[(i + 1) % r.length], ux = bx - ax, uy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1))); near = Math.min(near, Math.hypot(ax + ux * t - x, ay + uy * t - y)); } return near; };
  const insides = homes.map(([r, box]) => [r, box, insideOf(r)]);
  // How much room there is around each spot.
  for (let i = 0; i < room.length; i++) {
    const p = at(i);
    if (!on(p)) continue;
    let free = Math.min(4, ...things.map((t) => Math.hypot(t[0] - p[0], t[1] - p[1]) - THING + WALL));
    for (const [r, [a, b, c, d], covers] of insides) if (free > WALL && p[0] > a - 4 && p[0] < c + 4 && p[1] > b - 4 && p[1] < d + 4) free = covers(p) ? 0 : Math.min(free, beside(p, r));
    room[i] = free;
  }
  const open = (i) => room[i] >= WALL, all = [...room.keys()].filter(open);
  const ends = doors.flatMap((d) => { let best = -1, near = REACH; for (const i of all) { const p = at(i), far = Math.hypot(p[0] - d[0], p[1] - d[1]); if (far < near) { near = far; best = i; } } return best < 0 ? [] : [best]; });
  if (new Set(ends).size < 2) return [];
  const steps = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a, b, Math.hypot(a, b) * CELL]);
  /** Everybody has places of their own where they like to walk, so that not all take the same line. */
  const liked = () => { const [a, b, c, d] = Array.from({ length: 4 }, () => chance() * 6.28); return ([x, y]) => 1.35 + 0.35 * Math.sin(x / 5.3 + y / 9.1 + a) * Math.sin(y / 6.1 - x / 13 + b) + 0.35 * Math.sin(x / 2.9 + c) * Math.sin(y / 3.3 + d); };
  const out = [];
  for (let tries = 0; out.length < most && tries < most * 6; tries++) {
    const [from, to] = [0, 0].map(() => ends[Math.floor(chance() * ends.length)]), [a, b] = [at(from), at(to)], straight = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (straight < SHORT || straight > LONG) continue;
    const likes = liked(), cost = new Map([[from, 0]]), before = new Map(), list = queue(), done = new Set();
    list.add(straight, from);
    while (list.size) {
      const [, i] = list.take();
      if (i === to) break;
      if (done.has(i)) continue;
      done.add(i);
      const cx = i % wide, cy = Math.floor(i / wide);
      for (const [dx, dy, l] of steps) {
        const x = cx + dx, y = cy + dy, k = y * wide + x;
        if (x < 0 || y < 0 || x >= wide || y >= deep || !open(k) || done.has(k)) continue;
        const p = at(k), c = cost.get(i) + l * (likes(p) + 1.6 * Math.exp((WALL - room[k]) / 0.5));
        if (c < (cost.get(k) ?? Infinity)) { cost.set(k, c); before.set(k, i); list.add(c + Math.hypot(p[0] - b[0], p[1] - b[1]) * 0.65, k); }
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
  const read = (name) => (existsSync(join(folder, name)) ? JSON.parse(readFileSync(join(folder, name), "utf8")) : null), place = read("place.json"), to = metersFrom(place.center), scene = sceneIn(folder), extras = place.apart ? extrasIn(folder) : [];
  const corners = (d) => { const l = []; for (let i = 0; i + 1 < d.length; i += 2) l.push([d[i] / 2, d[i + 1] / 2]); return l; }, [lat, lon] = place.center, high = (place.reach + 100) / 111_320, box = [lat - high, lon - high * 2, lat + high, lon + high * 2];
  const [squares, streets] = ((maps) => QUESTIONS.map((_, i) => together(maps.map((m) => m[i])).map((w) => w.geometry.filter(Boolean).map((p) => to([p.lat, p.lon])))))(extract.split(",").map((file) => readExtract(file, QUESTIONS, box)));
  const walls = [...scene.parts.map((p) => [p, p.findIndex((v) => typeof v === "string" && /^[wr]\d/.test(v))]).filter(([, i]) => i > 0).map(([p, i]) => corners(p.slice(i + 1))), ...scene.buildings.map((b) => corners(b.slice(2)))];
  const stands = read("street-things.json"), things = stands ? Object.values(thingsWith(stands, extras, place.center)).filter(Array.isArray).flat().map(([x, y]) => [x / 10, y / 10]) : [], forest = existsSync(join(folder, "trees.bin")) ? readFileSync(join(folder, "trees.bin")) : Buffer.alloc(0);
  const trees = treesWith(new Int16Array(forest.buffer.slice(forest.byteOffset, forest.byteOffset + forest.length)), extras, place.center);
  for (let i = 0; i < trees.length; i += 3) if (trees[i + 2]) things.push([trees[i] / 2, trees[i + 1] / 2]);
  const shops = (read("street.json")?.shops ?? []).map((s) => to(s.at)), beside = ([x, y], [a, b, c, d], by) => x > a - by && x < c + by && y > b - by && y < d + by;
  const busy = squares.map((ring) => ({ ring, box: boxOf(ring) })).map((s) => ({ ...s, doors: shops.filter((p) => beside(p, s.box, REACH) && (insideOf(s.ring)(p) || s.ring.some((a, i) => { const b = s.ring[(i + 1) % s.ring.length], ux = b[0] - a[0], uy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / (ux * ux + uy * uy || 1))); return Math.hypot(a[0] + ux * t - p[0], a[1] + uy * t - p[1]) < REACH; }))) })).filter((s) => s.doors.length >= SHOPS);
  let left = MOST;
  const ways = busy.flatMap(({ ring, box, doors }, i) => {
    const most = Math.min(left, Math.round(Math.abs(squareMeters(ring.map(([x, y]) => [x, y]))) / EACH)), got = strollsOf({ ring, walls, things: things.filter((t) => beside(t, box, 2)), doors: [...doors, ...waysOut(ring, streets)], most, seed: 7 + i });
    left -= got.length;
    return got;
  });
  if (!ways.length) return say(`${place.name} has no pedestrian street or square with ${SHOPS} shops or more, so nobody walks there.`);
  writeFileSync(join(folder, "strolls.json"), `{\n "source": ${JSON.stringify(SOURCE)}, "license": "ODbL-1.0", "read": "${new Date().toISOString().slice(0, 10)}",\n "ways": [\n${ways.map((l) => `  ${JSON.stringify(deltas(simplify(l, 0.06)))}`).join(",\n")}\n ]\n}\n`);
  say(`${place.name}: ${ways.length} ways over ${busy.length} pedestrian ${busy.length === 1 ? "square" : "squares"}.`);
}
