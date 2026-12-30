// Finds pieces of a building or model that hang in the air: that touch neither the ground nor anything that stands on it.
// It measures the real shapes, so it also sees what no picture shows from its side. `site/scripts/compare/README.md` explains it.
//   npm run floating -- places/de/oelde                                  everything that people added to a place
//   npm run floating -- places/de/oelde kita-langstruempfe w115432776    only these
//   npm run floating -- cross.glb                                        a model that isn't on the map yet. The ground is its lowest spot
import { readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parentPort, Worker, workerData } from "node:worker_threads";
import { gunzipSync } from "node:zlib";
import * as THREE from "three";
import { airyOf } from "../../packages/opencities/src/builder/detail.mjs";
import { project } from "../../packages/opencities/src/builder/geo.mjs";
import { readGlb } from "../../packages/opencities/src/builder/glb.mjs";
import { mapOf } from "../../packages/opencities/src/builder/solar.mjs";
import { ROOFS } from "../../packages/opencities/src/engine/data.ts";
import { pairs } from "../../packages/opencities/src/engine/facades.ts";
import { footing, groundOf } from "../../packages/opencities/src/engine/hills.ts";
import { readNear } from "../../packages/opencities/src/engine/near.ts";
import { partGeometry } from "../../packages/opencities/src/engine/parts.ts";

const { floor, max, min, sqrt } = Math;
/** Meters. What is closer than this touches: a sign on its wall, or a post on its ground. Sections are drawn to the centimeter. The corners of a model move a little when it is packed, and more in its version for phones and in a light one, which counts in decimeters. */
const TOUCH = { sections: 0.05, full: 0.1, small: 0.15 };
/** Nobody misses what holds a piece smaller than this, in meters, such as a chip of wood on the ground or a letter on a wall. */
const TINY = 0.3;
/** How far around a piece the nearest thing is looked for, in meters. */
const AROUND = 1.5;
/** No model reaches farther from its own spot than this, in meters. */
const WIDE = 250;

const RAY = new THREE.Ray(), SPOT = new THREE.Vector3(), WAY = new THREE.Vector3(), PLANE = new THREE.Plane(), LINES = [new THREE.Line3(), new THREE.Line3()];
const corners = ({ a, b, c }) => [a, b, c], sides = ({ a, b, c }) => [[a, b], [b, c], [c, a]];
/** Whether the line between two spots goes through a triangle. */
function through([from, to], { a, b, c }) {
  const long = WAY.subVectors(to, from).length();
  return long > 0 && !!RAY.set(from, WAY.divideScalar(long)).intersectTriangle(a, b, c, false, SPOT) && SPOT.distanceTo(from) <= long;
}
/** Meters between two triangles, 0 where one goes through the other. */
export function gapOf(s, t) {
  if (sides(s).some((side) => through(side, t)) || sides(t).some((side) => through(side, s))) return 0;
  let gap = Infinity;
  // A triangle without any width has no nearest spot, and then nothing is closer.
  const tell = (far) => { if (far < gap) gap = far; };
  for (const [one, other] of [[s, t], [t, s]]) for (const v of corners(one)) tell(other.closestPointToPoint(v, SPOT).distanceToSquared(v));
  for (const side of sides(s)) for (const other of sides(t)) tell(LINES[0].set(...side).distanceSqToLine3(LINES[1].set(...other)));
  return sqrt(gap);
}
/** Whether a triangle lies more than `by` meters to one side of another's plane. This is much quicker to say than how far apart they are. */
function aside(t, other, by) {
  other.getPlane(PLANE);
  const far = corners(t).map((v) => PLANE.distanceToPoint(v));
  return far.every((d) => d > by) || far.every((d) => d < -by);
}

/** Loose triangles, nine numbers each: x east, y up, z south, in meters. What is within `touch` meters touches. */
export class Shape {
  constructor(numbers, touch = TOUCH.full) {
    this.numbers = numbers;
    this.touch = touch;
    this.many = numbers.length / 9;
    this.low = [Infinity, Infinity, Infinity];
    this.high = [-Infinity, -Infinity, -Infinity];
    this.boxes = new Float64Array(this.many * 6);
    this.cells = new Map();
    this.asked = 0;
    this.seen = new Int32Array(this.many);
    for (let i = 0; i < this.many; i++) {
      for (let j = 0; j < 3; j++) {
        const k = i * 9 + j, lo = min(numbers[k], numbers[k + 3], numbers[k + 6]), hi = max(numbers[k], numbers[k + 3], numbers[k + 6]);
        this.boxes[i * 6 + j] = lo; this.boxes[i * 6 + 3 + j] = hi;
        this.low[j] = min(this.low[j], lo); this.high[j] = max(this.high[j], hi);
      }
      this.eachCell(this.boxes.subarray(i * 6, i * 6 + 6), 0, (cell) => { const list = this.cells.get(cell); if (list) list.push(i); else this.cells.set(cell, [i]); });
    }
  }
  triangle(i) { return new THREE.Triangle(...[0, 3, 6].map((k) => new THREE.Vector3().fromArray(this.numbers, i * 9 + k))); }
  /** The square meters of ground that a box stands over. */
  eachCell(box, by, tell) { for (let x = floor(box[0] - by); x <= floor(box[3] + by); x++) for (let z = floor(box[2] - by); z <= floor(box[5] + by); z++) tell(x * 100_003 + z); }
  /** The triangles whose own boxes come within `by` meters of a box. */
  near(box, by, tell) {
    const b = this.boxes, seen = this.seen, now = ++this.asked;
    this.eachCell(box, by, (cell) => {
      for (const i of this.cells.get(cell) ?? []) {
        const k = i * 6;
        if (b[k] > box[3] + by || b[k + 3] < box[0] - by || b[k + 1] > box[4] + by || b[k + 4] < box[1] - by || b[k + 2] > box[5] + by || b[k + 5] < box[2] - by || seen[i] === now) continue;
        seen[i] = now;
        if (tell(i)) return;
      }
    });
  }
}

/** The pieces of a shape that hang in the air, each as a list of its triangles. `ground` says how high the ground is at a spot. */
export function loosePieces(shape, ground) {
  const { numbers, many, touch } = shape, lead = Int32Array.from({ length: many }, (_, i) => i), stands = new Uint8Array(many), corners = new Map(), unit = max(0.001, ...[0, 1, 2].map((j) => (shape.high[j] - shape.low[j]) / 200_000));
  const find = (i) => { while (lead[i] !== i) i = lead[i] = lead[lead[i]]; return i; };
  const join = (a, b) => { a = find(a); b = find(b); if (a !== b) { lead[b] = a; stands[a] |= stands[b]; } };
  // Triangles that share a corner belong together. That holds for nearly all, and is quick to find.
  for (let i = 0; i < many; i++) for (let k = i * 9; k < i * 9 + 9; k += 3) {
    const spot = (j) => Math.round((numbers[k + j] - shape.low[j]) / unit), name = (spot(0) * 200_003 + spot(1)) * 200_003 + spot(2), first = corners.get(name);
    if (first === undefined) corners.set(name, i); else join(first, i);
    if (numbers[k + 1] <= ground(numbers[k], numbers[k + 2]) + touch) stands[find(i)] = 1;
  }
  // Only what doesn't stand by itself has to look around, until it finds something that does.
  const inAir = () => [...Map.groupBy(lead.keys().filter((i) => !stands[find(i)]), (i) => find(i)).values()];
  for (const list of inAir()) for (const i of list) {
    if (stands[find(i)]) break;
    const own = shape.triangle(i);
    shape.near(shape.boxes.subarray(i * 6, i * 6 + 6), touch, (j) => {
      if (find(i) === find(j)) return false;
      const other = shape.triangle(j);
      if (!aside(other, own, touch) && !aside(own, other, touch) && gapOf(own, other) <= touch) join(i, j);
      return stands[find(i)];
    });
  }
  return inAir();
}

/** The box around some triangles of a shape. */
const boxOf = ({ boxes }, list) => list.reduce((b, i) => b.map((v, j) => (j < 3 ? min : max)(v, boxes[i * 6 + j])), [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
/** Meters from a piece to the nearest triangle of all shapes around it, its own among them, or Infinity if there is none. */
function gapTo(shape, piece, all) {
  const own = new Set(piece);
  let gap = Infinity;
  for (const other of all) for (const i of piece) {
    const from = shape.triangle(i);
    other.near(shape.boxes.subarray(i * 6, i * 6 + 6), min(gap, AROUND), (j) => { if (other !== shape || !own.has(j)) gap = min(gap, gapOf(from, other.triangle(j))); return gap <= shape.touch; });
  }
  return gap;
}
/** Whether something lies between a piece and everybody who could look at it, such as a roof around it. Each look goes to the corner that reaches out farthest that way, so a gutter around a house isn't taken for something inside. */
function hidden(shape, piece, all) {
  const own = new Set(piece), spots = piece.flatMap((i) => corners(shape.triangle(i))), ways = [[0, 1, 0]];
  for (let k = 0; k < 16; k++) for (const up of [0.1, 0.8]) ways.push([Math.cos((k * Math.PI) / 8), up, Math.sin((k * Math.PI) / 8)]);
  return ways.every((way) => {
    const to = new THREE.Vector3(...way).normalize(), ray = new THREE.Ray(spots.reduce((far, v) => (v.dot(to) > far.dot(to) ? v : far)), to);
    return all.some((other) => { for (let i = 0; i < other.many; i++) { if (other === shape && own.has(i)) continue; const { a, b, c } = other.triangle(i); if (ray.intersectTriangle(a, b, c, false, SPOT)) return true; } return false; });
  });
}

/** Buildings made of sections, as they are drawn. They also get their undersides, which nobody draws, or a wall wouldn't touch the ledge that it stands on. */
function blocks(parts, ground) {
  const low = parts.filter((p) => !p[1]), { foot, rise } = footing(ground, (low.length ? low : parts).flatMap((p) => pairs(p.slice(10))));
  const each = parts.map((p) => {
    const drawn = partGeometry([p], () => 0, ground, undefined, parts).toNonIndexed().getAttribute("position").array, ring = pairs(p.slice(10)), base = p[1] ? foot + rise + p[1] / 2 : foot;
    return [...drawn, ...(p[2] === ROOFS.board || p[2] === ROOFS.arcade ? [] : THREE.ShapeUtils.triangulateShape(ring, []).flat().flatMap((i) => [ring[i].x, base, -ring[i].y]))];
  }), shape = new Shape(each.flat(), TOUCH.sections);
  shape.section = each.flatMap((numbers, i) => Array(numbers.length / 9).fill(i));
  return shape;
}
/** A model as it is drawn up close, or a phone's version of it. */
function nearShape(file, at) {
  const { buffer, byteOffset, length } = gunzipSync(readFileSync(file)), { head, index, place, image } = readNear(buffer.slice(byteOffset, byteOffset + length)), out = new Float64Array(index.length * 3);
  index.forEach((v, i) => { for (let j = 0; j < 3; j++) out[i * 3 + j] = at[j] + head.low[j] + place[v * 4 + j] * head.step; });
  const shape = new Shape(out, file.endsWith("-small.bin") ? TOUCH.small : TOUCH.full), pictured = (kind) => (kind & 15) >= 10 && (kind & 15) < 15;
  let airy;
  // Leaves, grass and wire mesh are pictures with holes. A leaf that touches no twig looks like any other.
  shape.airy = async (piece) => { const kinds = piece.map((i) => place[index[i * 3] * 4 + 3]); if (!image || !kinds.every(pictured)) return false; airy ??= airyOf(Buffer.from(image), head.spots); const holes = await airy; return kinds.every((k) => holes.has(k >> 4)); };
  return shape;
}

/** The triangles of a model that has only its light version. Each corner is written as the difference from the one before it, in decimeters. */
function lightOf({ corners, faces }) {
  const at = corners.map((v) => v / 10);
  for (let i = 3; i < at.length; i++) at[i] += at[i - 3];
  return faces.flatMap(([, , ...list]) => list.flatMap((i) => [at[i * 3], at[i * 3 + 1], -at[i * 3 + 2]]));
}

/** What people added to a place, by name: where it is, and how to get its shapes where they stand. For a model, "-small" gives the version for phones. `beside` gives the shapes of all buildings and models around a box. */
function placed(folder) {
  const { center, scene, hills, buildings } = mapOf(folder), ground = groundOf(hills), all = new Map(), plain = [];
  // A simple building is one block from its lowest ground up.
  for (const [id, height, ...ring] of scene.buildings) plain.push({ parts: [[height, 0, 0, 0, 0, 0, "", "", 0, id, ...ring]] });
  for (const [id, parts] of Map.groupBy(scene.parts ?? [], (p) => p[9] || p[8])) if (buildings[id]?.sections?.length) all.set(id, { title: buildings[id].name, parts }); else plain.push({ parts });
  for (const m of scene.models ?? []) all.set(m.name, m.near ? { at: [m.near[0] / 10, m.foot / 10, -m.near[1] / 10], file: join(folder, "near", m.name) } : { shape: new Shape(lightOf(m), TOUCH.small) });
  const things = [...all.values(), ...plain], around = (t, [x0, , z0], [x1, , z1]) => { t.box = [x0 - AROUND, z0 - AROUND, x1 + AROUND, z1 + AROUND]; };
  for (const t of things) {
    if (t.parts) { const { min: a, max: b } = new THREE.Box2().setFromPoints(t.parts.flatMap((p) => pairs(p.slice(10)))); around(t, [a.x, 0, -b.y], [b.x, 0, -a.y]); }
    else if (t.shape) around(t, t.shape.low, t.shape.high);
    else around(t, t.at.map((v) => v - WIDE), t.at.map((v) => v + WIDE));
  }
  const shapeOf = (t, end) => {
    if (t.parts) return blocks(t.parts, ground);
    if (t.shape) return t.shape;
    const shape = nearShape(`${t.file}${end}.bin`, t.at);
    // Now it is known how far it really reaches. The version for phones may be a little wider.
    around(t, shape.low.map((v) => v - 1), shape.high.map((v) => v + 1));
    return shape;
  };
  const beside = (own, box, end, kept) => things.filter((t) => t !== own && t.box[0] < box[3] && t.box[2] > box[0] && t.box[1] < box[5] && t.box[3] > box[2]).map((t) => { if (!kept.has(t)) kept.set(t, shapeOf(t, end)); return kept.get(t); });
  return { all, ground, center, shapeOf, beside };
}

/** The pieces of one thing that hang in the air and can be seen, with their boxes and how far the nearest thing is. */
async function hanging(shape, ground, beside = () => []) {
  const found = [], large = (box) => max(...[0, 1, 2].map((j) => box[j + 3] - box[j])) >= TINY;
  if (!large([...shape.low, ...shape.high])) return found;
  for (const piece of loosePieces(shape, ground)) {
    const box = boxOf(shape, piece);
    if (!large(box) || (await shape.airy?.(piece))) continue;
    const all = [shape, ...beside(box)], gap = gapTo(shape, piece, all);
    if (gap <= shape.touch || hidden(shape, piece, all)) continue;
    found.push({ box, gap, sections: shape.section && [...new Set(piece.map((i) => shape.section[i]))].sort((a, b) => a - b) });
  }
  return found;
}

const m2 = (v) => v.toFixed(2), cm = (v) => (v > AROUND ? `more than ${AROUND} m` : `${Math.round(v * 100)} cm`);
/** One line about a piece: how large it is, how far from everything, and where, in the thing's own meters or, for a building, on the map. */
function say({ name, title, box, gap, sections, at, ground, center }) {
  const [x, y, z] = [0, 1, 2].map((j) => (box[j] + box[j + 3]) / 2), size = [0, 1, 2].map((j) => m2(box[j + 3] - box[j])).join(" by "), { lat, lon } = center ? project(center).from([x * 2, -z * 2]) : {};
  return `${name}${title ? ` (${title})` : ""}: a piece of ${size} m is ${cm(gap)} away from everything${ground ? `, ${m2(box[1] - ground(x, z))} m above the ground` : ""}${center ? `, at ${lat.toFixed(6)}, ${lon.toFixed(6)}` : ""}${sections ? `, number ${sections.join(", ")} in sections` : ""}${at ? `, in the model at x ${m2(x - at[0])}, y ${m2(y - at[1])}, z ${m2(z - at[2])}` : ""}`;
}
/** Looks at a .glb file, or at a place and only at what `names` lists, and gives a line about each piece that hangs in the air. Threads that share a list also share `next`, which says what nobody has looked at yet. */
export async function floating(target, names = [], next = new Int32Array(1)) {
  if (target.endsWith(".glb")) {
    const { soup } = await readGlb(readFileSync(target)), shape = new Shape(Float64Array.from(soup.position));
    return (await hanging(shape, () => shape.low[1])).map((h) => say({ name: basename(target), ...h, at: [0, 0, 0] }));
  }
  const found = [], { all, ground, center, shapeOf, beside } = placed(target), list = names.length ? names : [...all.keys()];
  for (const n of list) if (!all.has(n)) throw new Error(`${n} is neither a building with sections nor a model in ${target}`);
  for (let i; (i = Atomics.add(next, 0, 1)) < list.length;) {
    const name = list[i], t = all.get(name);
    for (const end of t.file ? ["", "-small"] : [""]) {
      const kept = new Map();
      for (const h of await hanging(shapeOf(t, end), ground, (box) => beside(t, box, end, kept))) found.push(say({ name: `${name}${end}`, title: t.title, ...h, at: t.at, ground, center }));
    }
  }
  return found;
}
/** The same for a whole place, with a thread for each processor. */
async function byAll(target, names) {
  const threads = target.endsWith(".glb") || (names.length && names.length < 8) ? 1 : min(4, availableParallelism()), next = new Int32Array(new SharedArrayBuffer(4));
  if (threads === 1) return floating(target, names);
  return (await Promise.all(Array.from({ length: threads }, () => new Promise((done, fail) => new Worker(new URL(import.meta.url), { workerData: [target, names, next] }).once("message", done).once("error", fail))))).flat().sort();
}

if (workerData) parentPort.postMessage(await floating(...workerData));
else if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [target, ...names] = process.argv.slice(2);
  if (!target) throw new Error("Name a place, such as places/de/oelde, or a .glb file");
  const lines = await byAll(target, names.map((n) => basename(n).replace(/(-small)?\.(json|bin)$/, "")));
  for (const line of lines) console.log(line);
  console.log(lines.length ? `${lines.length} ${lines.length === 1 ? "piece hangs" : "pieces hang"} in the air` : "Nothing hangs in the air");
  process.exitCode = lines.length ? 1 : 0;
}
