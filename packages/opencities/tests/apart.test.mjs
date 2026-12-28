import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { bareOf, groundIn, numberOf, plainSceneIn, sceneIn, takeApart, wholeOf } from "../src/builder/apart.mjs";
import { LOOKS } from "../src/engine/tree-shapes.mjs";
import { groundWith, thingsWith, treesWith } from "../src/builder/extras.mjs";
import { metersFrom } from "../src/builder/geo.mjs";
import { checkExtras } from "../src/check.mjs";
import { putModel } from "../src/builder/landmark.mjs";
import { buildScene } from "../src/builder/scene.mjs";
import { checkStreetThings, outlinesOf } from "../src/check.mjs";
import { groundOf } from "../src/engine/hills.ts";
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
    { id: "b", trees: [{ at: earth(0, 10), tall: 7, shape: "oval" }], clear: { trees: [square(50, 50, 5)] }, credit: [{ name: "Town" }] },
  ]);
  put("street-things.json", things);
  writeFileSync(join(folder, "trees.bin"), Buffer.from(Int16Array.from([100, 100, 80, 0, -100, 90]).buffer));
  assert.deepEqual(wholeOf(folder).files, {}, "extras wait until a place is kept in parts");
  takeApart(folder, said);
  const { files, place: { sources, apart } } = wholeOf(folder), made = JSON.parse(files["street-things.json"]), trees = new Int16Array(new Uint8Array(files["trees.bin"]).buffer);
  assert.deepEqual([made.signs, made.benches, made.lamps, made.fences], [[[100, 200, 270, "250", "1020-30"]], [[900, 0, 0, 1]], things.lamps, [[1, 18, 0, 0, 0, 250]]]);
  assert.deepEqual([...trees.subarray(0, 6)], [0, 0, 0, 0, -100, 90], "the tree inside the outline leaves a gap, and the other one keeps its number");
  assert.deepEqual([...trees.subarray(6)].filter(Boolean), [20, 7070], "the new one has its shape");
  assert.deepEqual([sources.length, apart], [2, undefined]);
  assert.deepEqual(checkStreetThings({ ...made, source: "x", license: "y", read: "2026-12-27" }, { reach: 150, sources: [] }).filter((m) => /fence/.test(m)), []);
});
test("extras add hedges and bushes, and a lamp takes the place of the one that the map has there", () => {
  const things = { lamps: [[0, 0, 0, 4], [300, 0, 0, 4]], usual: [[100, 50, 0, 4.5], [600, 0, 0, 4.5]] };
  const extras = [{ hedges: [{ line: [earth(0, 0), earth(5, 0), earth(5, 8)], kind: "yew", tall: 1.2, wide: 0.6 }, { line: [earth(1, 1), earth(2, 1)] }], bushes: [{ at: earth(3, 4), kind: "privet", tall: 2, wide: 1.5, foot: 0.4 }], lamps: [{ at: earth(1, 0), facing: 90, kind: "dish", tall: 4.6 }, { at: earth(20, 0), facing: 180, tall: 8, near: 12 }] }];
  const made = thingsWith(things, extras, CENTER);
  assert.deepEqual(made.hedges, [[3, 12, 6, 0, 0, 50, 0, 50, 80], [0, 15, 8, 10, 10, 20, 10]]);
  assert.deepEqual(made.bushes, [[30, 40, 2, 20, 15, 4]]);
  assert.deepEqual([made.lamps, made.usual], [[[10, 0, 90, 4.6, 2], [200, 0, 180, 8]], [[600, 0, 0, 4.5]]], "the first stands within 2 m, and the other two within the 12 m that the entry names");
  const street = [{ lamps: [{ in: square(30, 0, 5), kind: "dish", tall: 5 }] }], said = thingsWith(things, street, CENTER);
  assert.deepEqual([said.lamps, said.usual], [[[0, 0, 0, 4], [300, 0, 0, 5, 2]], things.usual], "an outline only changes how the lamps inside it look");
  const slips = (x) => checkExtras({ id: "a", name: "A", by: "someone", checked: "2026-12-27", notes: "A photo.", ...x }, "a.json", { center: CENTER, reach: 150 }).length;
  assert.deepEqual([street[0], { lamps: [{ in: square(30, 0, 5) }] }, { lamps: [{ in: [earth(0, 0)], kind: "dish" }] }].map(slips), [0, 1, 1]);
  assert.deepEqual([extras[0], { hedges: [{ line: [earth(0, 0), earth(5, 0)], kind: "wires" }] }, { hedges: [{ line: [earth(0, 0)] }] }, { hedges: [{ line: [earth(0, 0), earth(5, 0)], wide: 9 }] }, { bushes: [{ at: earth(0, 0), kind: "oak" }] }, { lamps: [{ at: earth(0, 0), facing: 0, kind: "yew" }] }, { lamps: [{ at: earth(0, 0), facing: 0, near: 99 }] }].map(slips), [0, 1, 1, 1, 1, 1, 1]);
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
  for (const [change, words] of [[{ id: "b" }, /name of the file/], [{ notes: undefined }, /sources/], [{ sources: ["https://www.google.com/maps/place/Oelde"] }, /can't be www\.google\.com/], [{ checked: "2099-01-01" }, /not in the future/], [{ name: "  " }, /"name"/], [{ sings: [] }, /isn't something/], [{ signs: [{ at: earth(1, 1), plates: ["250"] }] }, /facing/], [{ signs: [{ at: earth(1, 1), facing: 0, plates: ["999"] }] }, /can't be drawn yet/], [{ bins: [{ at: earth(900, 0) }] }, /on the map/], [{ fences: [{ line: [earth(0, 0), earth(5, 5)], kind: "gold" }] }, /kinds/], [{ trees: [{ at: earth(0, 0), tall: 6, shape: "blue" }] }, /shapes/], [{ ground: [{ outline: square(0, 0, 5) }] }, /"by"/], [{ clear: { houses: [] } }, /only hold/], [{ find: { kind: "Spielplatz" } }, /"find"/]]) assert.match(checkExtras({ ...good, ...change }, "a.json", about).join("\n"), words);
  assert.deepEqual(metersFrom(CENTER)(earth(12, -7)).map(Math.round), [12, -7]);
  assert.deepEqual(thingsWith({ signs: [] }, [], CENTER), { signs: [] });
});
test("a tree or a fence with a slip in it is refused", () => {
  const slips = (x) => checkExtras({ id: "a", name: "A", by: "someone", checked: "2026-12-27", notes: "A photo.", ...x }, "a.json", { center: CENTER, reach: 150 }).length;
  assert.deepEqual([1.5, "1,5", 5000].map((near) => slips({ trees: [{ at: earth(0, 0), tall: 5, near }] })), [0, 1, 1]);
  assert.equal(slips({ fences: [{ line: [earth(0, 0), earth(5, 0)], kind: "constructor" }] }), 1);
});
