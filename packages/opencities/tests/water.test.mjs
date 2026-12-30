import assert from "node:assert/strict";
import { test } from "node:test";
import { bankOf, crosses, falling, filled, paced, packed, sortOut, waterOf } from "../src/builder/water.mjs";
import { checkWater, headOn } from "../src/check.mjs";
import { groundOf } from "../src/engine/hills.ts";
import { dug, mended, readWater, squared } from "../src/engine/water-shapes.ts";
import { buildWater } from "../src/engine/water.ts";
import { currentOf, waterPieces } from "../src/engine/water-pieces.ts";
import { surfaceFragment } from "../src/engine/water-shaders.ts";
import { NET, wavePicture } from "../src/engine/water-waves.ts";
import { ShaderMaterial, Vector3 } from "three";

/** Flat ground 20 m high and 1,280 m wide, with a height every 16 m. */
const ACROSS = 81, HALF = 640, flat = { half: HALF, across: ACROSS, steps: [200, ...Array(ACROSS ** 2 - 1).fill(0)] };
/** A stream that runs east through the middle, 2 m wide and 1.5 m below its banks, and a square pond with an island north of it. */
const cut = (x, level) => ({ at: [x, 3], n: [0, 1], level, wl: 1, wr: 1, tl: 4, tr: 4, hl: 20, hr: 20 });
const square = (x, y, r) => paced([[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]], 4, true);
const water = () => ({
  streams: [{ name: "Test Brook", kind: 1, ends: [1, 0], cut: Array.from({ length: 51 }, (_, i) => cut(-100 + i * 4, 18.5 - i * 0.01)) }],
  lakes: [{ id: "w1", name: "Test Pond", level: 19, size: 6400, high: square(0, 200, 42).map(() => 20), ring: square(0, 200, 40), top: square(0, 200, 42), inner: [square(0, 200, 12)] }],
  bridges: [{ at: [20, 3], turn: Math.PI / 2, half: 2, long: [6, 6], path: true }],
});
const file = () => packed(water(), flat);
const near = (a, b, off = 0.03) => assert.ok(Math.abs(a - b) <= off, `${a} should be about ${b}`);

test("water never rises along a stream, and a bank ends where the ground turns gentle", () => {
  const down = falling([5, 5.2, 4.9, 5, 4]);
  down.forEach((v, i) => assert.ok(!i || v <= down[i - 1]));
  // Half meters from the middle: a steep slope of 2 m, then a field.
  const wide = bankOf([0, 0, 0.5, 1, 1.5, 2, 2.02, 2.04, 2.05, 2.06, 2.07]);
  assert.ok(wide >= 2 && wide <= 3, `${wide}`);
});

test("an outline that crosses itself is found", () => {
  assert.equal(crosses([[0, 0], [10, 0], [10, 10], [0, 10]]), false);
  assert.equal(crosses([[0, 0], [10, 10], [10, 0], [0, 10]]), true);
});

test("pipes, sewage and hollows that are mostly dry are left out", () => {
  const at = (a, b) => [{ lat: 0, lon: 0 }, { lat: a, lon: b }], ring = [...at(0, 0.001), { lat: 0.001, lon: 0.001 }, { lat: 0, lon: 0 }], way = (id, tags, geometry = at(0.001, 0)) => ({ type: "way", id, tags, nodes: [id * 10, id * 10 + 1], geometry });
  const found = sortOut([[way(1, { waterway: "stream", name: "Open" }), way(2, { waterway: "stream", tunnel: "culvert" })], [way(3, { natural: "water" }, ring), way(4, { natural: "water", water: "wastewater" }, ring), way(5, { natural: "water", intermittent: "yes" }, ring)], [way(6, { highway: "footway", bridge: "yes" }), way(7, { highway: "residential" })]], [0, 0]);
  assert.deepEqual(found.streams.map((s) => s.name), ["Open"]);
  assert.deepEqual(found.lakes.map((l) => l.id), ["w3"]);
  assert.deepEqual([...found.pipes], [20, 21], "a stream that ends here comes out of a pipe");
  assert.deepEqual(found.roads.map((r) => [r.bridge, r.path]), [[true, true], [false, false]]);
});

test("what is written passes the check, and mistakes don't", () => {
  const about = { reach: 600, across: ACROSS };
  assert.deepEqual(checkWater(file(), about), []);
  assert.match(checkWater(file(), { ...about, across: 40 })[0], /other ground heights/);
  assert.match(checkWater(file(), { reach: 600 })[0], /ground heights/);
  const up = file();
  up.streams[0].cuts[7 + 2] = 500;
  assert.match(checkWater(up, about)[0], /uphill/);
  const lost = file();
  lost.lakes[0].shore[0] = 90_000;
  assert.match(checkWater(lost, about)[0], /lake Test Pond/);
});

test("two parts of a stream that run against each other are found", () => {
  const met = water(), found = () => headOn(packed(met, flat)), end = met.streams[0].cut.at(-1).at[0];
  assert.deepEqual(found(), []);
  // The same brook once more, from the other side to where the first one ends.
  met.streams.push({ ...met.streams[0], cut: met.streams[0].cut.map((c) => ({ ...c, at: [2 * end - c.at[0], 3] })) });
  assert.deepEqual(found(), ["Test Brook"]);
  met.streams[1].name = "Another Brook";
  assert.deepEqual(found(), []);
  met.streams[1].name = "Test Brook";
  // Two arms may end in a third stream, or in a pond.
  met.streams.push({ kind: 1, ends: [0, 0], cut: Array.from({ length: 11 }, (_, i) => ({ ...cut(end, 18 - i * 0.01), at: [end, 23 - i * 4] })) });
  assert.deepEqual(found(), []);
  met.streams.pop();
  met.lakes.push({ ...met.lakes[0], id: "w2", ring: square(end, 3, 4), high: square(end, 3, 4).map(() => 20), top: square(end, 3, 5), inner: [] });
  assert.deepEqual(found(), []);
});

test("corners of the coarse ground that lie in a bed are lifted to its banks, but not on an island", () => {
  // Every corner is low where the stream and the pond are, as in a real map.
  const steps = [], cell = (2 * HALF) / (ACROSS - 1), low = (i, j) => { const x = i * cell - HALF, y = HALF - j * cell; return Math.abs(y - 3) < 4 && Math.abs(x) < 100 ? 185 : Math.max(Math.abs(x), Math.abs(y - 200)) < 42 ? (Math.max(Math.abs(x), Math.abs(y - 200)) < 12 ? 203 : 190) : 200; };
  let last = 0;
  for (let j = 0; j < ACROSS; j++) for (let i = 0; i < ACROSS; i++) { steps.push(low(i, j) - last); last = low(i, j); }
  const hills = { ...flat, steps }, fill = filled(water(), hills), land = groundOf(mended(hills, { across: ACROSS, fill: file().fill }));
  assert.ok(fill.length > 10 && fill.every(([, v]) => v === 200));
  near(groundOf(hills)(0, 0), 18.5, 0.3);
  near(land(0, 0), 20); near(land(32, -224), 20);
  near(land(0, -208), 20.3);
  assert.equal(mended(hills, { across: 40, fill: [1, 5] }), hills, "water made for other heights changes nothing");
});

test("corners of squares that are cut finer keep their own height", () => {
  const all = filled(water(), flat), square = all[0][0], left = filled(water(), { ...flat, fine: { across: 2, squares: [square], steps: [] } });
  assert.ok(left.length < all.length && !left.some(([k]) => k === square));
});

test("a stream runs on under a railway bridge that the map only draws as an outline", async () => {
  // A bed 1.5 m deep runs east, and a track crosses it at 0.
  const ground = { ready: async () => {}, along: async () => {}, at: (x, y) => 20 - Math.max(0, Math.min(1.5, 3 - Math.abs(y))) }, streams = [{ name: "Test Brook", kind: 1, nodes: [1, 2], line: [[-60, 0], [60, 0]] }];
  const run = (more) => waterOf({ streams, lakes: [], ground, reach: 600, ...more }), track = { line: [[0, -40], [0, 40]], half: 2.4, rail: true }, plate = [[-4, -8], [4, -8], [4, 8], [-4, 8]];
  assert.equal((await run({ roads: [track] })).streams.length, 2, "a pipe under the bank");
  assert.equal((await run({ roads: [track], plates: [plate] })).streams.length, 1);
  assert.equal((await run({ roads: [{ ...track, rail: false }], plates: [plate] })).streams.length, 2, "a street says for itself that it is a bridge");
  const over = { roads: [{ ...track, bridge: true }] };
  assert.deepEqual([(await run(over)).bridges.length, (await run({ ...over, tracked: true })).bridges.length], [1, 0], "a place with its own tracks draws their bridges");
});

test("a landmark's own bridge gives the ground over a stream its size, and brings its own railings", async () => {
  const ground = { ready: async () => {}, along: async () => {}, at: (x, y) => 20 - Math.max(0, Math.min(1.5, 3 - Math.abs(y))) }, streams = [{ name: "Test Brook", kind: 1, nodes: [1, 2], line: [[-60, 0], [60, 0]] }];
  const run = (deck) => waterOf({ streams, lakes: [], roads: [{ id: 5, line: [[0, -40], [0, 40]], half: 2.4, bridge: true, deck }], ground, reach: 600 });
  const found = await run({ width: 9, ends: [[1, -7], [1, 7]] }), [b] = packed({ ...found, lakes: [] }, flat).bridges;
  assert.deepEqual(b, [10, 0, 90, 45, 70, 70, 4]);
  assert.deepEqual(checkWater(packed({ ...found, lakes: [] }, flat), { reach: 600, across: ACROSS }), []);
  assert.equal(packed({ ...(await run()), lakes: [] }, flat).bridges[0][6], 0, "a road without a landmark keeps its plain railings");
  // The same bridge drawn with plain railings and without them.
  const made = (kind) => { const f = file(); f.bridges[0][6] = kind; const w = buildWater({ file: f, land: groundOf(flat), grid: [-HALF, 16], decks: [], uniforms: {}, defines: {}, paint: () => new ShaderMaterial(), small: false, time: { value: 0 } }); for (let i = 0; i < 200 && (i === 0 || w.growing()); i++) w.follow(new Vector3(0, 40, 0)); const high = Math.max(...w.group.children.flatMap((m) => { const a = m.geometry.attributes.position; return a && !m.geometry.attributes.aWet ? Array.from({ length: a.count }, (_, i) => a.getY(i)) : []; })); w.dispose(); return high; };
  near(made(0), 21, 0.1); near(made(4), 20, 0.1);
});

test("people stand on banks, in beds and on bridges", () => {
  const land = groundOf(flat), w = readWater(file(), land), ground = dug(land, w);
  near(ground(0, 100), 20); near(ground(0, -3), w.streams[0].cuts[25].level - 0.32, 0.1);
  assert.ok(ground(0, -5.5) > 18.4 && ground(0, -5.5) < 20, "halfway up the bank");
  near(ground(20, -3), 20); near(ground(20, -8.5), 20);
  assert.ok(ground(30, -200) < 19, "below the water of the pond"); near(ground(0, -200), 20);
  for (const s of w.streams) s.cuts.forEach((c, i) => assert.ok(!i || c.level <= s.cuts[i - 1].level));
});

test("the ground knows which houses stand close to water", () => {
  const { wet } = dug(groundOf(flat), readWater(file(), groundOf(flat)));
  assert.ok(wet(-5, 10, 5, 20), "beside the stream"); assert.ok(wet(-300, -300, 300, 300), "all around it");
  assert.ok(!wet(-5, 60, 5, 70)); assert.ok(!wet(250, 100, 260, 110));
});

test("a shore is cut along the squares and folds of the ground", () => {
  const ring = [[1, 1], [39, 3], [35, 30], [4, 36]], area = (r) => Math.abs(r.reduce((s, [x, z], i) => { const [a, b] = r[(i + 1) % r.length]; return s + x * b - a * z; }, 0) / 2), parts = squared(ring, 16, -640, true);
  near(parts.reduce((s, p) => s + area(p), 0), area(ring), 1e-6);
  for (const p of parts) { const [x, z] = [0, 1].map((k) => p.reduce((s, c) => s + c[k], 0) / p.length), i = Math.floor(x / 16) * 16, j = Math.floor(z / 16) * 16, side = Math.sign(x - i + z - j - 16); for (const [a, b] of p) assert.ok(a >= i - 1e-9 && a <= i + 16 + 1e-9 && b >= j - 1e-9 && b <= j + 16 + 1e-9 && (a - i + b - j - 16) * side >= -1e-9); }
});

test("the water is made a little at a time, and banks only close by", () => {
  const w = buildWater({ file: file(), land: groundOf(flat), grid: [-HALF, 16], decks: [], uniforms: {}, defines: {}, paint: () => new ShaderMaterial(), small: false, time: { value: 0 } });
  const finish = (y) => { for (let i = 0; i < 200 && (i === 0 || w.growing()); i++) w.follow(new Vector3(0, y, 0)); };
  assert.equal(w.group.children.length, 0);
  finish(5000);
  const always = w.group.children.length, banks = () => w.group.children.filter((m) => m.geometry.attributes.aWet);
  assert.ok(always > 0 && !banks().length, "from high up there is water, and the banks are too small to see");
  finish(40);
  assert.ok(banks().length && banks().every((m) => m.visible));
  assert.equal(w.growing(), false);
  assert.ok(w.group.children.length > always);
  for (const m of w.group.children) { const at = m.geometry.attributes.position ?? m.geometry.attributes.aSpot; assert.ok(at.array.every(Number.isFinite)); }
  finish(5000);
  assert.ok(banks().every((m) => !m.visible));
  const before = w.group.children.length;
  w.mirror(Int16Array.from([0, 2 * 155, 120, 0, -900, 120]));
  assert.equal(w.group.children.length, before + 1, "one of the two trees stands on the shore");
  w.dispose();
  assert.equal(w.group.children.length, 0);
});

test("waves run down a stream for as long as anyone looks, also where it gets faster", () => {
  // Level for 100 m, then steep, then level again.
  const cuts = Array.from({ length: 76 }, (_, i) => ({ s: i * 4, level: 20 - Math.max(0, Math.min(25, i - 25)) * 0.12 })), { speed, waves, pace } = currentOf({ kind: 1, cuts });
  assert.ok(speed[37] > 3 * speed[5], "it runs faster down the slope");
  assert.ok(pace > speed[5] && pace < speed[37]);
  waves.forEach((v, i) => assert.ok(!i || v > waves[i - 1], "each spot lies farther along the waves than the one before it"));
  // A wave is where `waves` less the pace times the time stays the same, so it passes at the pace, times how long the waves are there.
  const passes = (i) => (pace * 4) / (waves[i + 1] - waves[i]);
  assert.ok(passes(37) > 2 * passes(5), "the waves run faster down the slope too");
  // With each spot's own speed they turned back after about a minute.
  assert.match(surfaceFragment, /gone = uTime \* vWay\.z;/);
  for (const line of surfaceFragment.split(/;|\n/).filter((l) => /uTime/.test(l))) assert.doesNotMatch(line, /vFlow\.z/);
  near(currentOf({ kind: 0, cuts: cuts.slice(0, 2) }).waves[1], 4, 1e-9);
});

test("an outline follows the finer squares of the ground, and none of it is lost", () => {
  const ring = [[-13, -9], [20, -14], [27, 18], [3, 30], [-19, 11]], area = (r) => Math.abs(r.reduce((s, [x, z], i) => { const [a, b] = r[(i + 1) % r.length]; return s + x * b - a * z; }, 0) / 2);
  const deep = (i, j) => (i === 2 && j === 2 ? 3 : i === 1 ? 1 : 0), parts = squared(ring, 16, -32, true, deep);
  assert.ok(Math.abs(parts.reduce((s, p) => s + area(p), 0) - area(ring)) < 1e-6);
  for (const p of parts) {
    const mid = [0, 1].map((k) => p.reduce((s, c) => s + c[k], 0) / p.length), [i, j] = mid.map((v) => Math.floor((v + 32) / 16)), wide = 16 / 2 ** deep(i, j), [x, z] = mid.map((v) => Math.floor((v + 32) / wide) * wide - 32), side = mid[0] - x + mid[1] - z > wide;
    for (const [u, v] of p) assert.ok(u > x - 1e-9 && u < x + wide + 1e-9 && v > z - 1e-9 && v < z + wide + 1e-9 && (side ? u - x + v - z > wide - 1e-9 : u - x + v - z < wide + 1e-9), `${u}, ${v}`);
  }
});

test("the picture of the waves repeats without a seam, lies level, and knows how rough it is from afar", () => {
  const side = 64, p = wavePicture(side), at = (x, z, k) => p[(((z + side) % side) * side + ((x + side) % side)) * 4 + k], means = [0, 0, 0, 0];
  for (let i = 0; i < p.length; i++) means[i % 4] += p[i] / side ** 2;
  for (const k of [0, 1]) near(means[k], 127.5, 1.5);
  // The light on the bed is only moved around, and little of it is brighter than the picture can hold.
  assert.ok(means[3] > 255 / NET * 0.8 && means[3] < 255 / NET * 1.02, `${means[3]}`);
  let inside = 0, across = 0;
  for (let i = 0; i < side; i++) { across += Math.abs(at(0, i, 0) - at(-1, i, 0)); inside += Math.abs(at(20, i, 0) - at(19, i, 0)); }
  assert.ok(across < 2.5 * inside, "the left edge goes on from the right one");
  for (let z = 0; z < side; z += 7) for (let x = 0; x < side; x += 5) near(at(x, z, 2) / 255, (at(x, z, 0) / 127.5 - 1) ** 2 + (at(x, z, 1) / 127.5 - 1) ** 2, 0.02);
  // Averages over eight by eight pixels, as the smaller copies hold them: some slope cancels out, and the third number still has it.
  let lost = 0;
  for (let z = 0; z < side; z += 8) for (let x = 0; x < side; x += 8) { const m = [0, 0, 0]; for (let i = 0; i < 64; i++) for (const k of [0, 1, 2]) m[k] += at(x + (i % 8), z + (i >> 3), k) / 64; const left = m[2] / 255 - (m[0] / 127.5 - 1) ** 2 - (m[1] / 127.5 - 1) ** 2; assert.ok(left > -0.02); lost += left / 64; }
  assert.ok(lost > 0.05, `${lost}`);
});

test("on an island the way to the shore counts below zero, so the water ends right at it", () => {
  const land = groundOf(flat), w = readWater(file(), land), pieces = waterPieces({ water: w, land, ground: dug(land, w), grid: { from: -HALF, size: 16 }, decks: [], small: false });
  const far = pieces.flatMap((p) => p.make()).filter((s) => s.coats?.some(([coat]) => coat === "surface")).flatMap(({ shape }) => { const f = shape.attributes.aFlow, p = shape.attributes.position; return Array.from({ length: f.count }, (_, i) => ({ x: p.getX(i), z: p.getZ(i), runs: f.getZ(i), shore: f.getW(i) })); }).filter((v) => !v.runs);
  assert.ok(far.length > 20);
  for (const { x, z, shore } of far) { const isle = Math.max(Math.abs(x), Math.abs(z + 200)); assert.ok(isle < 11.5 ? shore < 0 : isle < 12.5 || shore >= 0, `${x} ${z}: ${shore}`); }
});

test("the middle of a pond that is narrower than its squares doesn't count as its shore", () => {
  const land = groundOf(flat), long = (r) => paced([[-15 - r, 201 - r], [15 + r, 201 - r], [15 + r, 203 + r], [-15 - r, 203 + r]], 4, true), all = { ...water(), streams: [], bridges: [], lakes: [{ id: "w1", name: "Moat", level: 19, size: 128, high: long(3).map(() => 20), ring: long(0.5), top: long(3), inner: [] }] };
  const w = readWater(packed(all, flat), land), [{ shape }] = waterPieces({ water: w, land, ground: dug(land, w), grid: { from: -HALF, size: 16 }, decks: [], small: false }).flatMap((p) => p.make()).filter((s) => s.coats?.some(([coat]) => coat === "surface"));
  const { aFlow, position } = shape.attributes, index = shape.index.array;
  /** How far the shore is at a spot, as the graphics chip mixes it from the corners. */
  const shoreAt = (x, z) => {
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => ({ x: position.getX(index[i + k]), z: position.getZ(index[i + k]), far: aFlow.getW(index[i + k]) })), size = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z);
      if (Math.abs(size) < 1e-9) continue;
      const v = ((x - a.x) * (c.z - a.z) - (c.x - a.x) * (z - a.z)) / size, u = ((b.x - a.x) * (z - a.z) - (x - a.x) * (b.z - a.z)) / size;
      if (v > -1e-6 && u > -1e-6 && u + v < 1 + 1e-6) return a.far + (b.far - a.far) * v + (c.far - a.far) * u;
    }
  };
  for (let x = -13; x <= 13; x += 0.5) assert.ok(shoreAt(x, -202) > 0.3, `${x}: ${shoreAt(x, -202)}`);
});
