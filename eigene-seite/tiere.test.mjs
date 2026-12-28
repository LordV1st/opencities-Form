// Run with: node --test eigene-seite/
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { MeshoptDecoder } from "meshoptimizer";
import { open } from "./rundum.mjs";

const read = (f) => readFileSync(new URL(f, import.meta.url)), { all } = JSON.parse(read("./tiere.json"));
await MeshoptDecoder.ready;

/** The numbers in a packed view of a model, as bytes. */
const unpacked = ({ json, rest }, { bufferView }) => {
  const { byteOffset, byteLength, byteStride, count, mode, filter } = json.bufferViews[bufferView].extensions.EXT_meshopt_compression, out = new Uint8Array(count * byteStride);
  MeshoptDecoder.decodeGltfBuffer(out, count, byteStride, rest.subarray(byteOffset, byteOffset + byteLength), mode, filter);
  return { bytes: out.buffer, stride: byteStride };
};

/** Every corner of a packed model, in meters. What stands there many times, such as spines, is left out. */
const cornersOf = (model) => model.json.nodes.filter((n) => n.translation).flatMap(({ mesh, translation, scale }) => {
  const at = model.json.accessors[model.json.meshes[mesh].primitives[0].attributes.POSITION], { bytes, stride } = unpacked(model, at), steps = new Uint16Array(bytes);
  return Array.from({ length: at.count }, (_, i) => [0, 1, 2].map((k) => translation[k] + (steps[(i * stride) / 2 + k] / 65535) * scale[k]));
});

test("the hedgehog has as many spines as its text says, and they stand on its skin", () => {
  const model = open(read("./rundum/igel.glb")), skin = cornersOf(model), spines = model.json.nodes.filter((n) => n.extensions).map((n) => {
    const { TRANSLATION } = n.extensions.EXT_mesh_gpu_instancing.attributes;
    return new Float32Array(unpacked(model, model.json.accessors[TRANSLATION]).bytes);
  }), many = spines.reduce((sum, at) => sum + at.length / 3, 0);
  assert.ok(many > 5000 && many < 7000, `${many} spines`);
  // The corners of a spine count from the corner of its box, so its place is within the length of one spine from the skin.
  for (const at of spines) for (let i = 0; i < at.length; i += 3 * 97) {
    const far = Math.min(...skin.map((c) => Math.hypot(c[0] - at[i], c[1] - at[i + 1], c[2] - at[i + 2])));
    assert.ok(far < 0.01, `a spine starts ${Math.round(far * 1000)} mm from the skin`);
  }
});

for (const { id, name, model, note, scan, spots, sources } of all) {
  test(`${name}: every number stands on the model`, () => {
    const corners = cornersOf(open(read(`./rundum/${model}.glb`))), size = Math.max(...[0, 1, 2].map((k) => Math.max(...corners.map((c) => c[k])) - Math.min(...corners.map((c) => c[k]))));
    for (const { name: part, at, wide } of spots) {
      const far = Math.min(...corners.map((c) => Math.hypot(...c.map((v, k) => v - at[k]))));
      assert.ok(far < size * 0.03, `${id}, ${part}: ${Math.round(far * 1000)} mm from the model`);
      assert.ok(wide > size * 0.1 && wide < size * 1.3, `${id}, ${part}: ${wide} m around it, and the model is ${size.toFixed(3)} m long`);
    }
  });
  test(`${name}: every part is explained in a few words, and says who says so`, () => {
    assert.match(note, /geschätzt|gemessen/, "the note has to say what is estimated or measured");
    for (const { name: part, text, from: [side, up], by } of spots) {
      assert.ok(text.length > 60 && text.length < 330, `${part}: ${text.length} letters`);
      assert.doesNotMatch(text, /\b(du|dein|Ihnen)\b|[a-zäöüß,] Sie\b/, `${part} speaks to people. Say what is, without "Sie" or "du"`);
      assert.ok(Math.abs(side) <= 180 && up >= -5 && up <= 68, `${part}: nobody can look from there`);
      assert.ok(by.length && by.every((key) => sources[key]), `${part}: a source is missing in "sources"`);
    }
    if (scan) assert.match(scan.license, /^CC(0| BY 4\.0)$/);
    for (const [key, { link }] of Object.entries(sources)) {
      assert.match(link, /^https:\/\//);
      assert.ok(spots.some(({ by }) => by.includes(key)), `nothing comes from ${key}`);
    }
  });
}
