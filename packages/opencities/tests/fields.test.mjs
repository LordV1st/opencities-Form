import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { fieldsOf, KINDS, STEP } from "../src/builder/fields.mjs";
import { rowsIn } from "../src/builder/field-rows.mjs";
import { toGrid } from "../src/builder/nrw.mjs";
import { checkFields } from "../src/check.mjs";
import { edgesOf } from "../src/engine/field-edges.ts";
import { Cloth, CUT, holds, KIND, KINDS as LOOKS, readFields, spansOf } from "../src/engine/field-shapes.ts";
import { ROWS, SEASONS } from "../src/engine/field-shaders.ts";
import { fieldsOf as layerOf } from "../src/engine/fields.ts";

const center = [51.8256, 8.1443], [east, north] = toGrid([center[1], center[0]]);
/** A square on the state's grid, by its middle and half its size in meters. */
const square = (x, y, half) => [[-half, -half], [half, -half], [half, half], [-half, half]].map(([a, b]) => [east + x + a, north + y + b]);
const raw = { year: 2026, codes: { 411: ["Silomais (als Hauptfutter)", "AF"], 311: ["Winterraps", "OE"], 999: ["Etwas Neues", "GT"] }, fields: [[411, 4, [[square(0, 0, 100), square(0, 0, 20)]]], [311, 1, [[square(500, 300, 50)]]], [999, 1, [[square(-500, 0, 50)]]], [411, 1, [[square(9000, 0, 50)]]], [411, 0.01, [[square(50, 500, 2)]]]] };
const file = () => ({ source: "Example Farms", license: "CC0", step: STEP, ...fieldsOf(raw, center, 2000) });
const about = { reach: 2000, sources: [{ name: "Example Farms", license: "CC0" }] };

test("the builder and the viewer count the kinds of crops the same way", () => {
  assert.deepEqual(KINDS, Object.keys(KIND));
  KINDS.forEach((name, i) => assert.equal(KIND[name], i));
  assert.deepEqual(LOOKS, [...KINDS, "cut"], "a harvested field is a look of its own");
  LOOKS.forEach((name) => { assert.equal(ROWS[name]?.length, 3, `${name} needs its rows`); for (const s of Object.values(SEASONS)) assert.ok([7, 8].includes(s[name]?.length), `${name} needs its look`); });
  // The shader gets the number of a look in six bits.
  assert.ok(LOOKS.length < 64);
});

test("a report becomes fields with everyday names", () => {
  const { crops, fields } = file();
  assert.deepEqual(crops.map(([name, kind]) => [name, KINDS[kind]]), [["Silomais", "maize"], ["Winterraps", "rape"], ["Etwas Neues", "wheat"]], "a crop nobody has listed keeps its own name and is drawn like its group");
  assert.equal(fields.length, 3, "a field beyond the map and a tiny one are left out");
  assert.equal(fields[0][1], 400); assert.equal(fields[0][2].length, 2, "a hole stays a hole");
});

test("a field knows what lies in it", () => {
  const [maize, rape] = readFields(file());
  assert.equal(maize.kind, KIND.maize); assert.equal(maize.area, 4);
  assert.ok(holds(maize, 60, 0)); assert.ok(!holds(maize, 0, 0), "the hole isn't part of it"); assert.ok(!holds(maize, 300, 0));
  // North is negative in the scene.
  assert.ok(holds(rape, 500, -300)); assert.ok(!holds(rape, 500, 300));
});

test("rows run the way the photo shows, or along the long sides", () => {
  const one = (way) => readFields({ year: 2026, step: 1, crops: [["Mais", KIND.maize]], fields: [[0, 100, [[-200, -50, 400, 0, 0, 100, -400, 0]], ...(way === undefined ? [] : [way])]] })[0];
  assert.ok(Math.abs(Math.sin(one().rows)) < 1e-9, "its long sides run from west to east");
  assert.ok(Math.abs(one(90).rows - Math.PI / 2) < 1e-9);
  // A row crosses the field from one end to the other, and none lies beside it.
  assert.deepEqual(spansOf(one(), 10).map((s) => s.map(Math.round)), [[-200, 200]]);
  assert.deepEqual(spansOf(one(90), 10).map((s) => s.map(Math.round)), [[-50, 50]]);
  assert.deepEqual(spansOf(one(), 60), []);
});

test("the way a field is worked is read from the lines on its photo", () => {
  const wide = 700, size = 0.4, ring = [[-120, -120], [120, -120], [120, 120], [-120, 120]], lines = (way, strong) => {
    const c = Math.cos((way * Math.PI) / 180), s = Math.sin((way * Math.PI) / 180), light = new Uint8Array(wide * wide);
    for (let r = 0; r < wide; r++) for (let k = 0; k < wide; k++) { const x = k * size - 140, z = r * size - 140, noise = Math.sin(k * 12.9898 + r * 78.233) * 43758.5453; light[r * wide + k] = 120 + strong * Math.sin((z * c - x * s) * 2.1) + 20 * (noise - Math.floor(noise)); }
    return { light, width: wide, height: wide, size, west: -140, north: -140 };
  };
  for (const way of [0, 33, 90, 147]) { const got = rowsIn([ring], lines(way, 12)); assert.ok(got && Math.min(Math.abs(got.way - way), 180 - Math.abs(got.way - way)) <= 2, `${way} degrees, not ${got?.way}`); }
  assert.equal(rowsIn([ring], lines(0, 0)), null, "a photo without lines says nothing");
});

test("most early grain is harvested in the middle of July", () => {
  const many = readFields({ year: 2026, step: 1, crops: [["Wintergerste", KIND.barley, 1], ["Sommergerste", KIND.barley]], fields: Array.from({ length: 200 }, (_, i) => [i % 2, 100, [[0, 0, 100, 0, 0, 100]]]) });
  const cut = many.filter((f) => f.look === CUT);
  assert.ok(cut.length > 50 && cut.length < 90, `${cut.length} of 100`);
  assert.ok(cut.every((f) => f.crop === 0 && f.kind === KIND.barley), "it still says what grew there");
  assert.ok(cut.some((f) => f.bales) && cut.some((f) => !f.bales));
});

test("the map of edges knows how far a spot is from the end of its field", async () => {
  const [f] = readFields({ year: 2026, step: 1, crops: [["Mais", KIND.maize]], fields: [[0, 100, [[-100, -100, 200, 0, 0, 200, -200, 0]]]] }), edges = edgesOf([f], false);
  await edges.ready(() => false);
  assert.ok(Math.abs(edges.at(-92, 0) - 8) < 1); assert.ok(Math.abs(edges.at(0, 85) - 15) < 1);
  assert.ok(edges.at(0, 0) > 25, "farther inside it doesn't count on");
  edges.dispose();
});

test("a field lies on the hills under it", () => {
  const hill = (x, z) => x * 0.05 + z * 0.02, cloth = new Cloth(hill), [maize] = readFields(file());
  cloth.lay(maize, { edge: -2000, cell: 16 }, false);
  const at = cloth.geometry().getAttribute("position");
  assert.ok(at.count > 100, "it is cut where the ground bends");
  for (let i = 0; i < at.count; i++) assert.ok(Math.abs(at.getY(i) - hill(at.getX(i), at.getZ(i))) < 0.3);
});

test("plants stand only near the spot people look at, and are gone from farther away", async () => {
  const layer = layerOf({ file: { year: 2026, step: 1, crops: [["Mais", KIND.maize], ["Äpfel", KIND.orchard]], fields: [[0, 400, [[-100, -100, 200, 0, 0, 200, -200, 0]]], [1, 400, [[110, -100, 200, 0, 0, 200, -200, 0]]]] }, ground: () => 0, scene: new THREE.Scene(), small: true, defines: {}, uniforms: {}, wake() {} });
  await layer.ready;
  const look = (away) => { layer.step(0.016, 80, 0, away); const { plants, things } = layer.status(); return [plants > 0, things > 0]; };
  assert.deepEqual(look(40), [true, true]);
  assert.deepEqual(look(300), [false, true], "trees show from much farther away");
  assert.deepEqual(look(5000), [false, false]);
  // Someone hides the fields, flies up, and shows them again.
  look(40); layer.show(null); look(5000); layer.show("summer");
  assert.deepEqual(look(300), [false, true]);
  look(40); layer.show("spring");
  assert.deepEqual(look(300), [false, true], "also when the season changes on the way up");
  layer.dispose();
});

test("the check names what is wrong with a place's fields", () => {
  assert.deepEqual(checkFields(file(), about), []);
  assert.match(checkFields(file(), { reach: 2000 })[0], /credit it/);
  assert.match(checkFields({ ...file(), year: 26 }, about)[0], /"year"/);
  assert.match(checkFields({ ...file(), crops: [["Silomais", 99], ["Raps", 6], ["Neues", 1]] }, about)[0], /crop 1/);
  assert.match(checkFields({ ...file(), fields: [[9, 100, [[0, 0, 5, 0, 0, 5]]]] }, about)[0], /field 1 needs/);
  assert.match(checkFields({ ...file(), fields: [[0, 100, [[0, 0, 5, 0, 0, 5]], 180]] }, about)[0], /way from 0 to 179/);
  assert.match(checkFields({ ...file(), fields: [[0, 100, [[99_999, 0, 5, 0, 0, 5]]]] }, about)[0], /off the map/);
});
