import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { bareOf, groundIn, numberOf, plainSceneIn, sceneIn, takeApart, wholeOf } from "../src/builder/apart.mjs";
import { LOOKS } from "../src/engine/tree-shapes.mjs";
import { fieldsWith, groundWith, thingsWith, treesWith, waterWith } from "../src/builder/extras.mjs";
import { metersFrom } from "../src/builder/geo.mjs";
import { steps } from "../src/builder/water.mjs";
import { checkExtras, checkWater } from "../src/check.mjs";
import { putModel } from "../src/builder/landmark.mjs";
import { buildScene } from "../src/builder/scene.mjs";
import { checkStreetThings, outlinesOf } from "../src/check.mjs";
import { groundOf } from "../src/engine/hills.ts";
import { dug, readWater, sentWater, UNITS, waterFrom } from "../src/engine/water-shapes.ts";
import { waterPieces } from "../src/engine/water-pieces.ts";
import { SHAPES } from "../src/engine/street-thing-shapes.ts";
import { FENCES } from "../src/engine/fences.ts";

const CENTER = [51.8, 8.1], KX = 111320 * Math.cos((51.8 * Math.PI) / 180), earth = (x, y) => [51.8 + y / 111320, 8.1 + x / KX], square = (x, y, r) => [earth(x - r, y - r), earth(x + r, y - r), earth(x + r, y + r), earth(x - r, y + r)];
/** A hut of four walls, without a roof. */
const hut = (id, more) => ({ id, name: id, by: "someone", at: earth(0, 0), source: "https://example.org", license: "MIT", notes: "", corners: [0, 0, 0, 20, 0, 0, 0, 30, 0], faces: [["#cdc3b1", "plain", 0, 1, 2]], ...more });
const part = (id, x) => [20, 0, 0, 0, 0, 0, "", "", 1, id, x, 0, x + 40, 0, x + 40, 20];
/** Flat ground with a height every 16 meters. */
const hills = { half: 160, across: 21, steps: [100, ...Array(440).fill(0)] };
function place(models = [], extras = []) {
  const folder = mkdtempSync(join(tmpdir(), "apart-")), put = (f, x) => writeFileSync(join(folder, f), typeof x === "string" ? x : JSON.stringify(x));
  put("place.json", { id: "de/dorf", name: "Dorf", center: CENTER, reach: 150, sources: [{ name: "Map" }] });
  put("scene.json", { reach: 150, buildings: [], parts: [part("w1", 0), part("w2", 100)], hills });
  for (const [kind, list] of Object.entries({ models, extras })) { mkdirSync(join(folder, kind)); for (const x of list) put(`${kind}/${x.id}.json`, x); }
  return { folder, put, read: (f) => JSON.parse(readFileSync(join(folder, f), "utf8")) };
}
const said = () => {};

test("a place in parts has the same map as before, and scene.json stays as the commands made it", () => {
  const { folder, read } = place(), near = { full: Buffer.from("a"), small: Buffer.from("b") };
  putModel(folder, putModel(folder, read("scene.json"), hut("zoo"), near, CENTER), hut("barn", { building: "w1" }), near, CENTER);
  const before = read("scene.json");
  assert.deepEqual([before.models.map((m) => m.name), before.parts.length], [["zoo", "barn"], 1]);
  takeApart(folder, said);
  assert.deepEqual(read("place.json").apart, ["zoo", "barn"]);
  assert.equal(JSON.stringify(sceneIn(folder)), JSON.stringify(before), "to the last byte, in the old order");
  const kept = readFileSync(join(folder, "scene.json"), "utf8");
  assert.equal(JSON.parse(kept).models, undefined);
  putModel(folder, read("scene.json"), hut("arch"), near, CENTER);
  assert.equal(readFileSync(join(folder, "scene.json"), "utf8"), kept, "another model leaves it alone");
  assert.deepEqual(sceneIn(folder).models.map((m) => [m.name, m.number]), [["zoo", undefined], ["barn", undefined], ["arch", numberOf("arch")]]);
  // A model that is taken away leaves the others their numbers.
  rmSync(join(folder, "models/zoo.json"));
  assert.deepEqual(sceneIn(folder).models.map((m) => [m.name, m.number]), [["barn", 1], ["arch", numberOf("arch")]]);
});
test("a plain block comes back when its model goes, and models from a merge don't count", () => {
  const { folder, put, read } = place([hut("barn", { building: "w1" })]);
  takeApart(folder, said);
  assert.deepEqual(sceneIn(folder).parts.map((p) => p[9]), ["w2"]);
  rmSync(join(folder, "models/barn.json"));
  assert.deepEqual(sceneIn(folder).parts.map((p) => p[9]), ["w1", "w2"]);
  put("scene.json", { ...read("scene.json"), models: [{ name: "old" }] });
  assert.equal(sceneIn(folder).models, undefined);
  takeApart(folder, said);
  assert.equal(read("scene.json").models, undefined);
});
test("a building that was torn down goes from the map, and scene.json keeps it for the day the map agrees", () => {
  const { folder } = place([hut("barn", { building: "w1" })], [{ id: "site", clear: { buildings: ["w2"] } }]);
  takeApart(folder, said);
  for (const scene of [sceneIn(folder), plainSceneIn(folder)]) assert.deepEqual([scene.parts, scene.models.map((m) => m.name)], [[], ["barn"]]);
  assert.deepEqual(sceneIn(folder, []).parts.map((p) => p[9]), ["w2"]);
});
test("two models of one building both stay, and models without a file are never thrown away", () => {
  const { folder, put, read } = place([hut("east", { building: "w1" }), hut("west", { building: "w1" })]);
  put("place.json", { ...read("place.json"), apart: [] });
  assert.deepEqual(sceneIn(folder).models.map((m) => m.name).sort(), ["east", "west"]);
  const old = place();
  old.put("scene.json", { ...old.read("scene.json"), models: [{ name: "tower" }] });
  assert.throws(() => takeApart(old.folder, said), /tower/);
  assert.deepEqual([old.read("scene.json").models.length, old.read("place.json").apart], [1, undefined]);
});
test("a rebuilt place that is kept in parts still has the blocks under its models", () => {
  const ring = square(0, 0, 10).map(([lat, lon]) => ({ lat, lon })), map = () => ({ buildings: [{ type: "way", id: 1, tags: { building: "yes", height: "12" }, geometry: [...ring, ring[0]] }], parts: [], ground: [] });
  const ids = (m) => { const { scene } = buildScene({ center: CENTER, reach: 1000, kind: "city", map: m, models: [hut("barn", { building: "w1" })] }); return [...scene.buildings.map((b) => b[0]), ...scene.parts.map((p) => p[9])]; };
  assert.deepEqual([ids(map()), ids({ ...map(), keepsBlocks: true })], [[], ["w1"]]);
});
test("commands still find a building that only its model shows, also while relief.json waits to be made again", () => {
  const { folder, put, read } = place(), near = { full: Buffer.from("a"), small: Buffer.from("b") };
  putModel(folder, read("scene.json"), hut("barn", { building: "w1" }), near, CENTER);
  takeApart(folder, said);
  put("relief.json", { across: 21, stamp: 1 });
  assert.throws(() => sceneIn(folder), /npm run relief/);
  assert.ok(!outlinesOf(read("scene.json")).has("w1") && outlinesOf(plainSceneIn(folder)).has("w1"));
});
test("extras come together with what the commands made", () => {
  const things = { lamps: [[0, 0, 0, 4]], usual: [], benches: [[50, 50, 0, 1], [900, 0, 0, 1]], tables: [], bins: [], letters: [], bollards: [], guides: [], boards: [], signs: [], signals: [] };
  const { folder, put } = place([], [
    { id: "a", signs: [{ at: earth(10, 20), facing: 270, plates: ["250", "1020-30"] }], fences: [{ line: [earth(0, 0), earth(0, 25)], kind: "boards", tall: 1.8 }], clear: { things: [square(5, 5, 3)] } },
    { id: "b", trees: [{ at: earth(0, 10), tall: 7, shape: "oval" }], clear: { trees: [square(50, 50, 5)] }, credit: [{ name: "Town" }], pits: [{ name: "Yard", edge: square(0, 90, 5), floor: [square(0, 90, 5).map((p) => [...p, 8])] }], lamps: [{ at: earth(20, 0), facing: 0, tall: 4.6, drawn: true }, { at: earth(30, 0), facing: 90 }], fences: [{ line: [earth(0, 0), earth(25, 0)], kind: "mats", tall: 1.8 }], barriers: [{ line: [earth(0, 0), earth(0, 5)], tall: 1.1 }] },
  ]);
  put("street-things.json", things);
  writeFileSync(join(folder, "trees.bin"), Buffer.from(Int16Array.from([100, 100, 80, 0, -100, 90]).buffer));
  assert.deepEqual(wholeOf(folder).files, {}, "extras wait until a place is kept in parts");
  takeApart(folder, said);
  const { files, place: { sources, apart, pits } } = wholeOf(folder), made = JSON.parse(files["street-things.json"]), trees = new Int16Array(new Uint8Array(files["trees.bin"]).buffer);
  assert.deepEqual(made.barriers, [[11, 0, 0, 0, 50]]);
  assert.deepEqual([made.signs, made.benches, made.lamps, made.fences], [[[100, 200, 270, "250", "1020-30"]], [[900, 0, 0, 1]], [...things.lamps, [200, 0, 0, 4.6, 0, 1], [300, 0, 90, 4]], [[1, 18, 0, 0, 0, 250], [3, 18, 0, 0, 250, 0]]], "a lamp that a model draws has a 1 after its kind");
  assert.deepEqual([...trees.subarray(0, 6)], [0, 0, 0, 0, -100, 90], "the tree inside the outline leaves a gap, and the other one keeps its number");
  assert.deepEqual([...trees.subarray(6)].filter(Boolean), [20, 7070], "the new one has its shape");
  assert.deepEqual([sources.length, apart, pits.map((p) => p.name)], [2, undefined, ["Yard"]]);
  assert.deepEqual(checkStreetThings({ ...made, source: "x", license: "y", read: "2026-12-27" }, { reach: 150, sources: [] }).filter((m) => /fence/.test(m)), []);
});
test("extras add hedges and bushes, and a lamp takes the place of the one that the map has there", () => {
  const things = { lamps: [[0, 0, 0, 4], [300, 0, 0, 4]], usual: [[100, 50, 0, 4.5], [600, 0, 0, 4.5]] };
  const extras = [{ hedges: [{ line: [earth(0, 0), earth(5, 0), earth(5, 8)], kind: "yew", tall: 1.2, wide: 0.6 }, { line: [earth(1, 1), earth(2, 1)] }], shrubs: [{ line: [earth(0, 9), earth(6, 9)], kind: "cotoneaster", tall: 0.7, wide: 3 }], bushes: [{ at: earth(3, 4), kind: "privet", tall: 2, wide: 1.5, foot: 0.4 }], lamps: [{ at: earth(1, 0), facing: 90, kind: "dish", tall: 4.6 }, { at: earth(20, 0), facing: 180, tall: 8, near: 12 }] }];
  const made = thingsWith(things, extras, CENTER);
  assert.deepEqual(made.hedges, [[3, 12, 6, 0, 0, 50, 0, 50, 80], [0, 15, 8, 10, 10, 20, 10]]);
  assert.deepEqual(made.shrubs, [[8, 7, 30, 0, 90, 60, 90]]);
  assert.deepEqual(made.bushes, [[30, 40, 2, 20, 15, 4]]);
  assert.deepEqual([made.lamps, made.usual], [[[10, 0, 90, 4.6, 2], [200, 0, 180, 8]], [[600, 0, 0, 4.5]]], "the first stands within 2 m, and the other two within the 12 m that the entry names");
  const street = [{ lamps: [{ in: square(30, 0, 5), kind: "dish", tall: 5 }] }], said = thingsWith(things, street, CENTER);
  assert.deepEqual([said.lamps, said.usual], [[[0, 0, 0, 4], [300, 0, 0, 5, 2]], things.usual], "an outline only changes how the lamps inside it look");
  const slips = (x) => checkExtras({ id: "a", name: "A", by: "someone", checked: "2026-12-27", notes: "A photo.", ...x }, "a.json", { center: CENTER, reach: 150 }).length;
  assert.deepEqual([street[0], { lamps: [{ in: square(30, 0, 5) }] }, { lamps: [{ in: [earth(0, 0)], kind: "dish" }] }].map(slips), [0, 1, 1]);
  assert.deepEqual([extras[0], { hedges: [{ line: [earth(0, 0), earth(5, 0)], kind: "wires" }] }, { hedges: [{ line: [earth(0, 0)] }] }, { hedges: [{ line: [earth(0, 0), earth(5, 0)], wide: 9 }] }, { bushes: [{ at: earth(0, 0), kind: "oak" }] }, { lamps: [{ at: earth(0, 0), facing: 0, kind: "yew" }] }, { lamps: [{ at: earth(0, 0), facing: 0, near: 99 }] }, { shrubs: [{ line: [earth(0, 0), earth(5, 0)], kind: "oak" }] }, { barriers: [{ line: [earth(0, 0)] }] }, { barriers: [{ line: [earth(0, 0), earth(5, 0)], tall: 90 }] }].map(slips), [0, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
});
test("extras keep the crops of a field away from a spot, in the field or at its edge", () => {
  // A field of 100 by 100 m, with a pond in it, that is worked at 30 degrees.
  const pond = [300, 300, 50, 0, 0, 50], file = { step: 0.2, crops: [["Wheat", 1]], fields: [[0, 100, [[0, 0, 500, 0, 0, 500, -500, 0], pond], 30]] }, cut = (...crops) => fieldsWith(file, [{ id: "a", clear: { crops } }], CENTER).fields[0];
  assert.deepEqual(cut(square(20, 20, 5))[2], [[0, 0, 500, 0, 0, 500, -500, 0], pond, [75, 75, 50, 0, 0, 50, -50, 0]], "a hole");
  const notch = [[475, 0, 25, 0, 0, 500, -500, 0, 0, -500, 425, 0, 0, 25, 50, 0]];
  assert.deepEqual(cut(square(90, 0, 5)), [0, 100, [notch[0], pond], 30], "a notch in the south side, without a strip of grain along the edge");
  assert.deepEqual(cut(square(0, 0, 5))[2][0], [25, 0, 475, 0, 0, 500, -500, 0, 0, -475, 25, 0], "a corner");
  assert.deepEqual(cut(square(200, 50, 5)), file.fields[0], "beside the field");
  assert.throws(() => cut([earth(40, -5), earth(60, -5), earth(60, 105), earth(40, 105)]), /extras\/a\.json crosses the edge of a field 4 times/);
});
test("a tree that stands there already only gets the shape", () => {
  assert.deepEqual([...treesWith(Int16Array.from([20, 0, 120]), [{ trees: [{ at: earth(10.6, 0), tall: 5, shape: "oval" }] }], CENTER)], [20, 0, 7120]);
});
test("a tree looks the same whatever else is added or taken away", () => {
  const town = Int16Array.from(Array.from({ length: 1500 }, (_, i) => [i, 300, 80]).flat()), add = (e, n) => ({ trees: [{ at: earth(e, n), tall: 5 }] }), clear = { clear: { trees: [square(100, 150, 20)] } };
  const looks = (extras) => { const all = treesWith(town, extras, CENTER); return new Map(Array.from({ length: all.length / 3 }, (_, i) => [[...all.subarray(i * 3, i * 3 + 3)].join(), i % LOOKS]).filter(([t]) => t !== "0,0,0")); };
  const alone = looks([add(-50, 10)]), before = looks([]), all = looks([clear, add(-50, -300), add(3, 4), add(-50, 10), add(-50, 10.5)]);
  assert.equal(all.size, 1500 - 81 + 3);
  for (const [t, look] of all) assert.equal(before.get(t) ?? alone.get(t) ?? look, look);
});
test("extras raise and level the ground, and only around their spot", () => {
  const slope = { ...hills, steps: hills.steps.map((_, i) => (i ? (i % 21 ? 5 : -100) : 100)) }, seen = groundOf(slope), mound = [{ ground: [{ outline: square(30, 40, 8), by: 1.5 }] }], made = groundWith(slope, mound, CENTER), up = groundOf(made);
  assert.ok(Math.abs(up(30, -40) - seen(30, -40) - 1.5) < 0.06, "it is 1.5 m higher in the middle");
  assert.ok(Math.abs(up(30, -36) - seen(30, -36) - 1.5) < 0.06);
  for (const [x, z] of [[30, -52], [44, -40], [30, -28], [16, -40], [-100, 100], [0, 0]]) assert.ok(Math.abs(up(x, z) - seen(x, z)) < 0.06, `the ground at ${x}, ${z} stays`);
  assert.ok(made.fine.squares.length <= 16);
  const flat = groundOf(groundWith(slope, [{ ground: [{ outline: square(30, 40, 8), level: true }] }], CENTER)), all = [-7, 0, 7].flatMap((a) => [-7, 0, 7].map((b) => flat(30 + a, -40 + b)));
  assert.ok(Math.max(...all) - Math.min(...all) < 0.06, "a level spot is flat");
  const set = groundOf(groundWith(slope, [{ ground: [{ outline: square(30, 40, 8), level: 12.3 }] }], CENTER));
  assert.ok([-7, 0, 7].every((a) => Math.abs(set(30 + a, -40) - 12.3) < 0.06), "a spot can have a height of its own");
  // What a second file changes keeps the first.
  const both = groundOf(groundWith(slope, [...mound, { ground: [{ outline: square(-60, 40, 6), by: -1 }] }], CENTER));
  assert.ok(Math.abs(both(30, -40) - up(30, -40)) < 0.01 && Math.abs(both(-60, -40) - seen(-60, -40) + 1) < 0.06);
});
test("a model stands on the ground that extras raised", () => {
  const { folder } = place([hut("barn")], [{ id: "mound", ground: [{ outline: square(0, 0, 10), by: 2 }] }]);
  assert.equal(groundIn(folder).hills.fine, undefined);
  takeApart(folder, said);
  assert.deepEqual([sceneIn(folder).models[0].foot, groundIn(folder).hills.fine.across], [120, 8]);
  assert.equal(bareOf(sceneIn(folder)).models, undefined);
});
test("every kind of fence can be drawn, and the check knows wrong extras", () => {
  for (const k of Object.keys(FENCES)) assert.ok(SHAPES[k], k);
  const about = { center: CENTER, reach: 150 }, good = { id: "a", name: "A", by: "someone", checked: "2026-12-27", notes: "Seen in an own photo.", signs: [{ at: earth(1, 1), facing: 0, plates: ["250"] }], bins: [{ at: earth(2, 2) }], fences: [{ line: [earth(0, 0), earth(5, 5)] }] };
  assert.deepEqual(checkExtras(good, "a.json", about), []);
  for (const [change, words] of [[{ id: "b" }, /name of the file/], [{ notes: undefined }, /sources/], [{ sources: ["https://www.google.com/maps/place/Oelde"] }, /can't be www\.google\.com/], [{ checked: "2099-01-01" }, /not in the future/], [{ name: "  " }, /"name"/], [{ sings: [] }, /isn't something/], [{ signs: [{ at: earth(1, 1), plates: ["250"] }] }, /facing/], [{ signs: [{ at: earth(1, 1), facing: 0, plates: ["999"] }] }, /can't be drawn yet/], [{ bins: [{ at: earth(900, 0) }] }, /on the map/], [{ fences: [{ line: [earth(0, 0), earth(5, 5)], kind: "gold" }] }, /kinds/], [{ trees: [{ at: earth(0, 0), tall: 6, shape: "blue" }] }, /shapes/], [{ ground: [{ outline: square(0, 0, 5) }] }, /"by"/], [{ ground: [{ outline: square(0, 0, 5), level: "12" }] }, /above the map's zero/], [{ clear: { houses: [] } }, /only hold/], [{ clear: { buildings: ["Old hall"] } }, /map id/], [{ find: { kind: "Spielplatz" } }, /"find"/]]) assert.match(checkExtras({ ...good, ...change }, "a.json", about).join("\n"), words);
  assert.deepEqual(metersFrom(CENTER)(earth(12, -7)).map(Math.round), [12, -7]);
  assert.deepEqual(thingsWith({ signs: [] }, [], CENTER), { signs: [] });
});
/** What the check says about a file of extras that is fine but for `x`. */
const slips = (x) => checkExtras({ id: "a", name: "A", by: "someone", checked: "2026-12-27", notes: "A photo.", ...x }, "a.json", { center: CENTER, reach: 150 });
test("a tree or a fence with a slip in it is refused", () => {
  assert.deepEqual([1.5, "1,5", 5000].map((near) => slips({ trees: [{ at: earth(0, 0), tall: 5, near }] }).length), [0, 1, 1]);
  assert.equal(slips({ fences: [{ line: [earth(0, 0), earth(5, 0)], kind: "constructor" }] }).length, 1);
});
/** A brook that runs east for 60 m into a pipe, 1 m below flat ground, and how it ends between walls instead. */
const brook = () => ({ across: 21, fill: [], streams: [{ name: "Far Brook", kind: 1, ends: [0, 0], cuts: steps([[-60, 90, 9, 1, 1, 3, 3], [60, 90, 9, 1, 1, 3, 3]], UNITS) }, { name: "Brook", kind: 1, ends: [0, 1], cuts: steps([[-60, 0, 9, 1, 1, 4, 4], [-30, 0, 8.9, 1, 1, 4, 4], [-15, 0, 8.8, 1, 1, 4, 4], [0, 0, 8.7, 1, 1, 4, 4]], UNITS) }], lakes: [], bridges: [] });
test("a bridge that a 3D model draws loses its own rails, and the ones around it keep theirs", () => {
  const file = { streams: [], bridges: [[0, 0, 90, 19, 50, 50, 0], [400, 0, 90, 9, 30, 30, 2]] }, drawn = (x) => [{ id: "castle-bridge", deck: { width: 4, ends: [earth(x, -5), earth(x, 5)] } }];
  assert.deepEqual(waterWith(file, [], CENTER, drawn(0)).bridges, [[0, 0, 90, 19, 50, 50, 4], file.bridges[1]]);
  assert.deepEqual(waterWith(file, [{ id: "plain" }], CENTER), file);
  assert.throws(() => waterWith(file, [], CENTER, drawn(20)), /models\/castle-bridge\.json/);
});
const mouth = (more) => ({ id: "wall", mouths: [{ cuts: [{ at: earth(-16, 0), level: 8.8, water: [1, 1.2], banks: [3, 3.4], feet: [9.6, 9.5] }, { at: earth(-8, 1), level: 8.9, water: [0.8, 0.8], banks: [1.5, 1.6], feet: [9.2, 9.1], ...more }] }] });
test("a stream ends between walls, at a pipe that a landmark draws", () => {
  const file = waterWith(brook(), [mouth()], CENTER), [far, made] = file.streams, land = groundOf(hills), water = readWater(file, land), { cuts } = water.streams[1], ground = dug(land, water);
  assert.deepEqual(far, brook().streams[0], "another stream stays as it is");
  assert.deepEqual([made.ends, made.feet], [[0, 2], [[960, 950], [920, 910]]]);
  assert.deepEqual(checkWater(file, { reach: 150, across: 21 }), []);
  assert.deepEqual([cuts.at(-1).x, cuts.at(-1).z, cuts.at(-1).level].map((v) => Math.round(v * 10) / 10), [-8, -1, 8.8], "the new cuts take the place of the old ones, and the water doesn't rise to the pipe");
  const walled = cuts.filter((c) => c.hl !== undefined);
  assert.deepEqual([walled[0], walled.at(-1)].map((c) => [c.hl, c.hr]), [[9.6, 9.5], [9.2, 9.1]]);
  assert.equal(cuts.indexOf(walled[0]) + walled.length, cuts.length, "from the first wall on, to the end");
  assert.ok(ground(-12, 1.9) < 9.6 && ground(-12, -3.6) === 10, "the bank ends at the foot of the wall, and behind it lies the ground");
  assert.deepEqual(waterFrom(structuredClone(sentWater(water))), water, "the walls reach the helper beside the page");
  const low = mouth({ feet: [8.7, 9.1] });
  assert.ok(readWater(waterWith(brook(), [low], CENTER), land).streams[1].cuts.at(-1).level < 8.6, "the water stays below the foot of the wall");
  assert.throws(() => waterWith(brook(), [{ ...mouth(), mouths: [{ cuts: [{ ...mouth().mouths[0].cuts[0], at: earth(80, 0) }] }] }], CENTER), /extras\/wall\.json/);
  const [first, last] = mouth().mouths[0].cuts;
  for (const cuts of [[last, first], [first, first]]) assert.throws(() => waterWith(brook(), [{ id: "wall", mouths: [{ cuts }] }], CENTER), /down the stream/);
});
test("the opening before a wall lies on the ground, also where it rises between the banks", () => {
  const land = (x, z) => 10 + Math.max(0, x + 20) * 0.1 * Math.max(0, 1 - Math.abs(z) / 2), water = readWater(waterWith(brook(), [mouth()], CENTER), land), only = { ...water, streams: [water.streams[1]] };
  const marks = waterPieces({ water: only, land, ground: dug(land, only), grid: { from: -160, size: 16 }, decks: [], small: false }).flatMap((p) => p.make()).filter(({ coats }) => coats?.[0][0] === "mark"), at = marks.flatMap(({ shape: { attributes: { position } } }) => Array.from({ length: position.count }, (_, i) => [position.getX(i), position.getY(i), position.getZ(i)]));
  for (const [x, y, z] of at) assert.ok(Math.abs(y - land(x, z)) < 1e-4);
  // The left bank ends 0.8 m above flat ground, and the middle rises 1.2 m.
  assert.ok(Math.max(...at.map(([, y]) => y)) > 11);
});
test("walls beside a stream with a slip in them are refused", () => {
  const [first, last] = mouth().mouths[0].cuts;
  assert.deepEqual(slips({ mouths: mouth().mouths }), []);
  for (const [cuts, words] of [[[first], /two or more/], [[first, { ...last, at: earth(900, 0) }], /on the map/], [[first, { ...last, feet: undefined }], /feet/], [[first, { ...last, level: "8" }], /level/], [[first, { ...last, banks: [0.5, 1.6] }], /narrower/]]) assert.match(slips({ mouths: [{ cuts }] })[0], words);
});
