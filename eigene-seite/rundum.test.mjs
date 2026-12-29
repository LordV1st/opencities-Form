// Run with: node --test eigene-seite/
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { MONUMENTS } from "../site/scripts/art/oelde-denkmaeler-liste.mjs";
import { open } from "./rundum.mjs";
import { pace, shareFor } from "./seite/tempo.js";

const at = (f) => new URL(f, import.meta.url), json = (f) => JSON.parse(readFileSync(at(f), "utf8")), rounds = Object.entries(json("./rundum.json")), files = readdirSync(at("./rundum/")).filter((f) => f.endsWith(".glb"));
/** The size of a packed model in meters, as [lowest, highest] east, up and south. What stands there many times, such as spines, has no `translation` and is left out. */
const sizeOf = ({ json: { nodes, meshes, accessors } }) => [0, 1, 2].map((k) => { const ends = nodes.filter((n) => n.translation).flatMap(({ mesh, translation, scale }) => { const { min, max } = accessors[meshes[mesh].primitives[0].attributes.POSITION]; return [min[k], max[k]].map((v) => translation[k] + (v / 65535) * scale[k]); }); return [Math.min(...ends), Math.max(...ends)]; });

test("every monument to turn around exists, has its model and says what is estimated", () => {
  const monuments = new Set(json("./denkmale.json").all.map((m) => m.id));
  for (const [id, { stations, ...round }] of rounds) for (const { model, note, look, faces, size, up } of stations?.map((s) => ({ ...round, ...s })) ?? [round]) {
    assert.ok(monuments.has(id), `${id} is no monument in denkmale.json`);
    assert.ok(files.includes(`${model}.glb`), `rundum/${model}.glb is missing`);
    assert.match(note, /geschätzt|gemessen/, `${id}: the note has to say what is estimated or measured`);
    const [[west, east], [, top]] = sizeOf(open(readFileSync(at(`./rundum/${model}.glb`)))), stands = MONUMENTS.find((m) => m.id === model);
    assert.deepEqual([faces, up], [stands.faces, stands.up || undefined], `${id}: "faces" and "up" have to be those of the map`);
    assert.ok(Math.abs(size[0] - east + west) < 0.06 && Math.abs(size[1] - top) < 0.06, `${id}: ${model} is ${(east - west).toFixed(1)} m wide and ${top.toFixed(1)} m tall`);
    assert.ok(look > 0 && look < top, `${id}: "look" is ${look} m, and the model is ${top} m tall`);
  }
});

test("the stations of a Way of the Cross lie where the map has them", () => {
  const spots = Object.fromEntries(MONUMENTS.map((m) => [m.id, m.at]));
  for (const { model, at } of rounds.flatMap(([, { stations = [] }]) => stations)) assert.deepEqual(at, spots[model]);
});

test("the models are packed, light enough for a phone and stand on the ground", () => {
  for (const f of files) {
    const file = readFileSync(at(`./rundum/${f}`)), model = open(file), [, [low]] = sizeOf(model);
    assert.ok(file.length < 2.2 * 1024 * 1024, `${f} has ${Math.round(file.length / 1024)} KB. Use fewer triangles or smaller pictures`);
    assert.deepEqual(model.json.extensionsRequired.filter((name) => name !== "EXT_mesh_gpu_instancing"), ["EXT_meshopt_compression", "EXT_texture_webp", "KHR_mesh_quantization"], `${f}: pack it with rundum.mjs`);
    assert.ok(low > -0.25 && low < 0.02, `${f} starts ${low} m above the ground, and its foot may go down 25 cm`);
  }
});

test("a window draws less only where drawing itself is what's slow", () => {
  const asks = (between, many = 200) => { const jerks = pace(); return Array.from({ length: many }, (_, i) => jerks(typeof between === "number" ? between : between(i))).filter(Boolean).length; };
  // Fast enough: nobody even measures. A few pictures that come late, such as the first ones, don't count.
  assert.equal(asks(17), 0);
  assert.equal(asks((i) => (i % 5 < 2 ? 90 : 17)), 0);
  // The longer it stays slow, the less often it is measured, but it never ends: coming close can make a picture slow that wasn't before.
  assert.deepEqual([15, 45, 105, 225, 345, 465].map((many) => asks(33, many)), [1, 2, 3, 4, 5, 6]);
  // A phone that saves its battery shows 30 pictures a second, though it could draw many more.
  assert.equal(shareFor(8), 1);
  // Never less than two fifths at once, however slow it was that one time.
  assert.deepEqual([28, 35, 900].map(shareFor), [0.5, 0.4, 0.4]);
});
