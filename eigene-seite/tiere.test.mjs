// Run with: node --test eigene-seite/
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { MeshoptDecoder } from "meshoptimizer";
import { open } from "./rundum.mjs";

const read = (f) => readFileSync(new URL(f, import.meta.url)), { all } = JSON.parse(read("./tiere.json"));
await MeshoptDecoder.ready;

/** Every corner of a packed model, in meters. */
const cornersOf = ({ json: { nodes, meshes, accessors, bufferViews }, rest }) => nodes.flatMap(({ mesh, translation, scale }) => {
  const { bufferView, count } = accessors[meshes[mesh].primitives[0].attributes.POSITION], { byteOffset, byteLength, byteStride, mode } = bufferViews[bufferView].extensions.EXT_meshopt_compression, out = new Uint8Array(count * byteStride);
  MeshoptDecoder.decodeGltfBuffer(out, count, byteStride, rest.subarray(byteOffset, byteOffset + byteLength), mode);
  const steps = new Uint16Array(out.buffer);
  return Array.from({ length: count }, (_, i) => [0, 1, 2].map((k) => translation[k] + (steps[(i * byteStride) / 2 + k] / 65535) * scale[k]));
});

for (const { id, name, model, note, spots, sources } of all) {
  test(`${name}: every number stands on the model`, () => {
    const corners = cornersOf(open(read(`./rundum/${model}.glb`)));
    for (const { name: part, at } of spots) {
      const far = Math.min(...corners.map((c) => Math.hypot(...c.map((v, k) => v - at[k]))));
      assert.ok(far < 0.03, `${id}, ${part}: ${Math.round(far * 100)} cm from the model`);
    }
  });
  test(`${name}: every part is explained in a few words, and says who says so`, () => {
    assert.match(note, /geschätzt|gemessen/, "the note has to say what is estimated or measured");
    for (const { name: part, text, from: [side, up], wide, by } of spots) {
      assert.ok(text.length > 60 && text.length < 330, `${part}: ${text.length} letters`);
      assert.doesNotMatch(text, /\b(du|dein|Ihnen)\b|[a-zäöüß,] Sie\b/, `${part} speaks to people. Say what is, without "Sie" or "du"`);
      assert.ok(Math.abs(side) <= 180 && up >= -5 && up <= 68, `${part}: nobody can look from there`);
      assert.ok(wide > 0.1 && wide < 2, `${part}: ${wide} m around it`);
      assert.ok(by.length && by.every((key) => sources[key]), `${part}: a source is missing in "sources"`);
    }
    for (const [key, { link }] of Object.entries(sources)) {
      assert.match(link, /^https:\/\//);
      assert.ok(spots.some(({ by }) => by.includes(key)), `nothing comes from ${key}`);
    }
  });
}
