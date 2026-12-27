import assert from "node:assert/strict";
import { test } from "node:test";
import { fieldsOf, KINDS, STEP } from "../src/builder/fields.mjs";
import { toGrid } from "../src/builder/nrw.mjs";
import { checkFields } from "../src/check.mjs";
import { Cloth, holds, KIND, readFields } from "../src/engine/field-shapes.ts";
import { ROWS, SEASONS } from "../src/engine/field-shaders.ts";

const center = [51.8256, 8.1443], [east, north] = toGrid([center[1], center[0]]);
/** A square on the state's grid, by its middle and half its size in meters. */
const square = (x, y, half) => [[-half, -half], [half, -half], [half, half], [-half, half]].map(([a, b]) => [east + x + a, north + y + b]);
const raw = { year: 2026, codes: { 411: ["Silomais (als Hauptfutter)", "AF"], 311: ["Winterraps", "OE"], 999: ["Etwas Neues", "GT"] }, fields: [[411, 4, [[square(0, 0, 100), square(0, 0, 20)]]], [311, 1, [[square(500, 300, 50)]]], [999, 1, [[square(-500, 0, 50)]]], [411, 1, [[square(9000, 0, 50)]]], [411, 0.01, [[square(50, 500, 2)]]]] };
const file = () => ({ source: "Example Farms", license: "CC0", step: STEP, ...fieldsOf(raw, center, 2000) });
const about = { reach: 2000, sources: [{ name: "Example Farms", license: "CC0" }] };

test("the builder and the viewer count the kinds of crops the same way", () => {
  assert.deepEqual(KINDS, Object.keys(KIND));
  KINDS.forEach((name, i) => { assert.equal(KIND[name], i); assert.ok(ROWS[name], `${name} needs its rows`); for (const s of Object.values(SEASONS)) assert.equal(s[name].length, 4, `${name} needs its look`); });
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

test("a field lies on the hills under it", () => {
  const hill = (x, z) => x * 0.05 + z * 0.02, cloth = new Cloth(hill), [maize] = readFields(file());
  cloth.lay(maize, { edge: -2000, cell: 16 }, false);
  const at = cloth.geometry().getAttribute("position");
  assert.ok(at.count > 100, "it is cut where the ground bends");
  for (let i = 0; i < at.count; i++) assert.ok(Math.abs(at.getY(i) - hill(at.getX(i), at.getZ(i))) < 0.3);
});

test("the check names what is wrong with a place's fields", () => {
  assert.deepEqual(checkFields(file(), about), []);
  assert.match(checkFields(file(), { reach: 2000 })[0], /credit it/);
  assert.match(checkFields({ ...file(), year: 26 }, about)[0], /"year"/);
  assert.match(checkFields({ ...file(), crops: [["Silomais", 99], ["Raps", 6], ["Neues", 1]] }, about)[0], /crop 1/);
  assert.match(checkFields({ ...file(), fields: [[9, 100, [[0, 0, 5, 0, 0, 5]]]] }, about)[0], /field 1 needs/);
  assert.match(checkFields({ ...file(), fields: [[0, 100, [[99_999, 0, 5, 0, 0, 5]]]] }, about)[0], /off the map/);
});
