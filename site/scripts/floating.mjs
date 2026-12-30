// Finds pieces of a building or model that hang in the air: that touch neither the ground nor anything that stands on it.
// It measures the real shapes, so it also sees what no picture shows from its side. `site/scripts/compare/README.md` explains it.
//   npm run floating -- places/de/oelde                                  everything that people added to a place
//   npm run floating -- places/de/oelde kita-langstruempfe w115432776    only these
//   npm run floating -- cross.glb                                        a model that isn't on the map yet. The ground is its lowest spot
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { availableParallelism } from "node:os";
import { pathToFileURL } from "node:url";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { gunzipSync } from "node:zlib";
import * as THREE from "three";
import { groundIn, sceneIn } from "../../packages/opencities/src/builder/apart.mjs";
import { airyOf } from "../../packages/opencities/src/builder/detail.mjs";
import { readGlb } from "../../packages/opencities/src/builder/glb.mjs";
import { applyEdits, flatten } from "../../packages/opencities/src/engine/data.ts";
import { footing, groundOf } from "../../packages/opencities/src/engine/hills.ts";
import { readNear } from "../../packages/opencities/src/engine/near.ts";

const { abs, floor, hypot, max, min } = Math;
/** Meters. What is closer than this touches: a sign on its wall, or a post on its ground. Sections are drawn to the centimeter. The corners of a model move a little when it is packed, and more in its version for phones. */
export const TOUCH = { sections: 0.05, full: 0.1, small: 0.15 };
/** Nobody misses what holds a piece smaller than this, in meters, such as a chip of wood on the ground or a letter on a wall. */
const TINY = 0.3;
/** How far around a piece the nearest thing is looked for, in meters. */
const AROUND = 1.5;
/** No model reaches farther from its own spot than this, in meters. */
const WIDE = 250;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const along = (a, d, t) => [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t], apart = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), within = (t) => min(1, max(0, t));
/** How far apart two lines are, each from a corner along its side. */
function between(p, d, q, e) {
  const r = sub(p, q), a = dot(d, d), b = dot(d, e), c = dot(e, e), f = dot(e, r), g = dot(d, r), flat = a * c - b * b;
  let s = flat > 1e-12 ? within((b * f - g * c) / flat) : 0, t = c > 1e-12 ? (b * s + f) / c : 0;
  if (t < 0 || t > 1 || c <= 1e-12) { t = within(t); s = a > 1e-12 ? within((b * t - g) / a) : 0; }
  return apart(along(p, d, s), along(q, e, t));
}
/** Where a line from `p` along `d` meets a triangle, as a share of `d`, or null. */
function meets(p, d, [a, b, c]) {
  const u = sub(b, a), v = sub(c, a), h = cross(d, v), det = dot(u, h);
  if (abs(det) < 1e-12) return null;
  const s = sub(p, a), x = dot(s, h) / det, q = cross(s, u), y = dot(d, q) / det;
  return x < 0 || y < 0 || x + y > 1 ? null : dot(v, q) / det;
}
/** How far a spot is from the inside of a triangle, or Infinity where one of its sides is closer. */
function above(p, [a, b, c]) {
  const n = cross(sub(b, a), sub(c, a)), long = hypot(...n);
  if (long < 1e-12) return Infinity;
  for (const [u, v] of [[a, b], [b, c], [c, a]]) if (dot(cross(sub(v, u), sub(p, u)), n) < 0) return Infinity;
  return abs(dot(sub(p, a), n)) / long;
}
/** Meters between two triangles, 0 where one goes through the other. */
export function gapOf(s, t) {
  const sides = [s, t].map((k) => k.map((p, i) => [p, sub(k[(i + 1) % 3], p)]));
  for (const [i, other] of [[0, t], [1, s]]) for (const [p, d] of sides[i]) { const at = meets(p, d, other); if (at !== null && at >= 0 && at <= 1) return 0; }
  let gap = Infinity;
  for (const p of s) gap = min(gap, above(p, t));
  for (const p of t) gap = min(gap, above(p, s));
  for (const [p, d] of sides[0]) for (const [q, e] of sides[1]) gap = min(gap, between(p, d, q, e));
  return gap;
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
  triangle(i) { const n = this.numbers, k = i * 9; return [[n[k], n[k + 1], n[k + 2]], [n[k + 3], n[k + 4], n[k + 5]], [n[k + 6], n[k + 7], n[k + 8]]]; }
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
  const members = new Map();
  for (let i = 0; i < many; i++) { const a = find(i); if (!stands[a]) { const list = members.get(a); if (list) list.push(i); else members.set(a, [i]); } }
  for (const list of members.values()) for (const i of list) {
    if (stands[find(i)]) break;
    const own = shape.triangle(i);
    shape.near(shape.boxes.subarray(i * 6, i * 6 + 6), touch, (j) => { if (find(i) !== find(j) && gapOf(own, shape.triangle(j)) <= touch) join(i, j); return stands[find(i)]; });
  }
  const loose = new Map();
  for (const list of members.values()) { const a = find(list[0]); if (!stands[a]) loose.set(a, [...(loose.get(a) ?? []), ...list]); }
  return [...loose.values()];
}

/** The box around some triangles of a shape. */
const boxOf = ({ boxes }, list) => list.reduce((b, i) => b.map((v, j) => (j < 3 ? min : max)(v, boxes[i * 6 + j])), [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
/** Meters from a piece to the nearest triangle of a shape that `counts`, or Infinity if there is none around it. */
function gapTo(shape, piece, other, counts = () => true) {
  let gap = Infinity;
  for (const i of piece) other.near(shape.boxes.subarray(i * 6, i * 6 + 6), min(gap, AROUND), (j) => { if (counts(j)) gap = min(gap, gapOf(shape.triangle(i), other.triangle(j))); return gap <= shape.touch; });
  return gap;
}
/** Whether something lies between a piece and everybody who could look at it, such as a roof around it. */
function hidden(shape, piece, others) {
  const own = new Set(piece), box = boxOf(shape, piece), middle = [0, 1, 2].map((j) => (box[j] + box[j + 3]) / 2), ways = [[0, 1, 0]];
  for (let k = 0; k < 16; k++) for (const up of [0.1, 0.8]) ways.push([Math.cos((k * Math.PI) / 8), up, Math.sin((k * Math.PI) / 8)]);
  return ways.every((way) => others.some((other) => { for (let i = 0; i < other.many; i++) { if (other === shape && own.has(i)) continue; const at = meets(middle, way, other.triangle(i)); if (at !== null && at > 0) return true; } return false; }));
}

/** A straight block over an outline of [x, z], as triangles. Without its hidden sides, a cornice around a wall wouldn't touch it. */
function prism(ring, low, high) {
  const out = [], flat = ring.map(([x, z]) => new THREE.Vector2(x, z));
  for (const three of THREE.ShapeUtils.triangulateShape(flat, [])) for (const y of [low, high]) for (const i of three) out.push(ring[i][0], y, ring[i][1]);
  ring.forEach(([x, z], i) => { const [u, w] = ring[(i + 1) % ring.length]; out.push(x, low, z, u, low, w, u, high, w, x, low, z, u, high, w, x, high, z); });
  return out;
}
/** Buildings made of sections, which stand on the average ground around them as in `partGeometry`. */
function blocks(parts, ground) {
  const rings = parts.map((p) => Array.from({ length: (p.length - 10) / 2 }, (_, i) => [p[10 + i * 2] / 2, -p[11 + i * 2] / 2])), low = parts.flatMap((p, i) => (p[1] ? [] : rings[i])), { foot, rise } = footing(ground, (low.length ? low : rings.flat()).map(([x, z]) => new THREE.Vector2(x, -z)));
  const each = parts.map(([top, base], i) => prism(rings[i], base ? foot + rise + base / 2 : foot, foot + rise + top / 2)), shape = new Shape(each.flat(), TOUCH.sections);
  shape.section = each.flatMap((numbers, i) => Array(numbers.length / 9).fill(i));
  return shape;
}
/** A model as it is drawn up close, or a phone's version of it. */
export function nearShape(file, at = [0, 0, 0]) {
  const { buffer, byteOffset, length } = gunzipSync(readFileSync(file)), { head, index, place, image } = readNear(buffer.slice(byteOffset, byteOffset + length)), out = new Float64Array(index.length * 3);
  index.forEach((v, i) => { for (let j = 0; j < 3; j++) out[i * 3 + j] = at[j] + head.low[j] + place[v * 4 + j] * head.step; });
  const shape = new Shape(out, file.endsWith("-small.bin") ? TOUCH.small : TOUCH.full), pictured = (kind) => (kind & 15) >= 10 && (kind & 15) < 15;
  let airy;
  // Leaves, grass and wire mesh are pictures with holes. A leaf that touches no twig looks like any other.
  shape.airy = async (piece) => { const kinds = piece.map((i) => place[index[i * 3] * 4 + 3]); if (!image || !kinds.every(pictured)) return false; airy ??= airyOf(Buffer.from(image), head.spots); const holes = await airy; return kinds.every((k) => holes.has(k >> 4)); };
  return shape;
}

/** What people added to a place, by name: where it is, and how to get its shapes where they stand, `full` and, for a model, `small` for phones. `beside` gives the shapes of all buildings and models around a box. */
function placed(folder) {
  const { center } = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), ground = groundOf(groundIn(folder).drawn), list = existsSync(join(folder, "buildings")) ? readdirSync(join(folder, "buildings")).filter((f) => f.endsWith(".json")) : [];
  const mine = Object.fromEntries(list.map((f) => JSON.parse(readFileSync(join(folder, "buildings", f), "utf8"))).map((b) => [b.id, b])), scene = applyEdits(sceneIn(folder), { buildings: mine, businesses: [] }, center);
  const all = new Map(), plain = [], parts = Map.groupBy(scene.parts ?? [], (p) => p[9] || p[8]);
  // A simple building is one block from its lowest ground up.
  for (const [id, height, ...ring] of scene.buildings) plain.push({ parts: [[height * 2, 0, 0, 0, 0, 0, "", "", 0, id, ...ring]] });
  for (const [id, own] of parts) if (mine[id]?.sections?.length) all.set(id, { title: mine[id].name, parts: own }); else plain.push({ parts: own });
  for (const m of scene.models ?? []) if (m.near) all.set(m.name, { title: m.name, at: [m.near[0] / 10, m.foot / 10, -m.near[1] / 10], file: join(folder, "near", m.name) });
  const things = [...all.values(), ...plain];
  for (const t of things) {
    const flat = t.parts?.flatMap((p) => p.slice(10)), [x, z] = [0, 1].map((j) => flat?.filter((_, i) => i % 2 === j));
    t.box = flat ? [min(...x) / 2, -max(...z) / 2, max(...x) / 2, -min(...z) / 2] : [t.at[0] - WIDE, t.at[2] - WIDE, t.at[0] + WIDE, t.at[2] + WIDE];
  }
  const shapeOf = (t, end = "") => (t.parts ? blocks(t.parts, ground) : nearShape(`${t.file}${end}.bin`, t.at));
  const beside = (own, box, end, kept) => things.filter((t) => t !== own && t.box[0] < box[3] + AROUND && t.box[2] > box[0] - AROUND && t.box[1] < box[5] + AROUND && t.box[3] > box[2] - AROUND).map((t) => { if (!kept.has(t)) kept.set(t, shapeOf(t, end)); return kept.get(t); });
  return { all, ground, center, shapeOf, beside };
}

/** The pieces of one thing that hang in the air and can be seen, with their boxes and how far the nearest thing is. */
async function hanging(shape, ground, beside = () => []) {
  const found = [];
  for (const piece of loosePieces(shape, ground)) {
    const box = boxOf(shape, piece);
    if (max(...[0, 1, 2].map((j) => box[j + 3] - box[j])) < TINY || (await shape.airy?.(piece))) continue;
    const others = beside(box), own = new Set(piece);
    if (others.some((other) => gapTo(shape, piece, other) <= shape.touch) || hidden(shape, piece, [shape, ...others])) continue;
    found.push({ box, sections: shape.section && [...new Set(piece.map((i) => shape.section[i]))].sort((a, b) => a - b), gap: min(gapTo(shape, piece, shape, (i) => !own.has(i)), ...others.map((other) => gapTo(shape, piece, other))) });
  }
  return found;
}

const m2 = (v) => v.toFixed(2), cm = (v) => (v > AROUND ? `more than ${AROUND} m` : `${Math.round(v * 100)} cm`);
/** Looks at a .glb file, or at a place and only at what `names` lists, and says what hangs in the air. With `share`, as [which, of how many], it takes only that part of the list. */
export async function floating(target, names = [], [which, shares] = [0, 1]) {
  const found = [];
  if (target.endsWith(".glb")) {
    const { soup } = await readGlb(readFileSync(target)), shape = new Shape(Float64Array.from(soup.position));
    for (const h of await hanging(shape, () => shape.low[1])) found.push({ name: basename(target), ...h, at: [0, 0, 0] });
    return found;
  }
  const { all, ground, center, shapeOf, beside } = placed(target);
  for (const n of names) if (!all.has(n)) throw new Error(`${n} is neither a building with sections nor a model in ${target}`);
  for (const name of [...(names.length ? names : all.keys())].filter((_, i) => i % shares === which)) {
    const t = all.get(name);
    for (const end of t.file ? ["", "-small"] : [""]) {
      const kept = new Map();
      for (const h of await hanging(shapeOf(t, end), ground, (box) => beside(t, box, end, kept))) found.push({ name: `${name}${end}`, title: t.title, ...h, at: t.at, ground, center });
    }
  }
  return found;
}
/** One line about a piece: how large it is, how far from everything, and where, in the thing's own meters or, for a building, on the map. */
export function sayFloating({ name, title, box, gap, sections, at, ground, center }) {
  const [x, y, z] = [0, 1, 2].map((j) => (box[j] + box[j + 3]) / 2), size = [0, 1, 2].map((j) => m2(box[j + 3] - box[j])).join(" by "), up = ground ? `, ${m2(box[1] - ground(x, z))} m above the ground` : "";
  const spot = center && `${(center[0] - z / 111320).toFixed(6)}, ${(center[1] + x / 111320 / Math.cos((center[0] * Math.PI) / 180)).toFixed(6)}`;
  return `${name}${title && title !== name.replace(/-small$/, "") ? ` (${title})` : ""}: a piece of ${size} m is ${cm(gap)} away from everything${up}${spot ? `, at ${spot}` : ""}${sections ? `, number ${sections.join(", ")} in sections` : ""}${at ? `, in the model at x ${m2(x - at[0])}, y ${m2(y - at[1])}, z ${m2(z - at[2])}` : ""}`;
}

/** The same for a whole place, with a thread for each processor, and as lines. */
async function byAll(target, names) {
  const shares = target.endsWith(".glb") || (names.length && names.length < 8) ? 1 : Math.min(4, availableParallelism());
  if (shares === 1) return (await floating(target, names)).map(sayFloating);
  return (await Promise.all(Array.from({ length: shares }, (_, which) => new Promise((done, fail) => new Worker(new URL(import.meta.url), { workerData: { target, names, share: [which, shares] } }).once("message", done).once("error", fail))))).flat().sort();
}

if (!isMainThread && workerData?.share) parentPort.postMessage((await floating(workerData.target, workerData.names, workerData.share)).map(sayFloating));
else if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [target = "places/de/oelde", ...names] = process.argv.slice(2), lines = await byAll(target, names.map((n) => basename(n).replace(/(-small)?\.(json|bin)$/, "")));
  for (const line of lines) console.log(line);
  console.log(lines.length ? `${lines.length} ${lines.length === 1 ? "piece hangs" : "pieces hang"} in the air` : "Nothing hangs in the air");
  process.exitCode = lines.length ? 1 : 0;
}
