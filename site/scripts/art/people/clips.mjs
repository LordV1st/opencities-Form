// Packs how whoever roams the map stands, walks, runs and jumps, for the bones of the figure that `figure.mjs` has packed. That one runs this by itself. After a change to a movement alone, this is enough, and it needs neither Blender nor MakeHuman.
//   node site/scripts/art/people/clips.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Matrix4, Quaternion, Vector3 } from "three";
import { open } from "../../../../eigene-seite/rundum.mjs";
import { bodyOf, BONES, CARRIES } from "../../../../packages/opencities/src/engine/people-pose.ts";
import { FLOAT, glb, OUT, SHORT } from "./glb.mjs";
import { doing, idle, jump, recorded } from "./moves.mjs";

/** How tall `people.py` grows the figure, in meters. */
const TALL = 1.76;
const { json, view } = open(readFileSync(join(OUT, "figur.glb"))), bytes = view(json.accessors[json.skins[0].inverseBindMatrices].bufferView), held = new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
/** Where MakeHuman puts each joint. The file says how a corner, in tenths of a millimeter, gets from there to its bone. */
const joints = BONES.map((_, j) => new Vector3().setFromMatrixPosition(new Matrix4().fromArray(held, j * 16).invert()).multiplyScalar(1e-4).toArray()), body = bodyOf({ joints, tall: TALL });
/** As it is loaded, the figure stands with its arms down and no bone is turned. */
const from = doing(body).turns.map((q) => q.invert());

/** A movement: the turn of each bone and the place of the hips at some moments. Bones that rest are in it too, or they would keep what gear and rides did to them. */
function clip(name, keys) {
  const turns = keys.map(({ turns }) => { const now = turns.map((q, j) => q.clone().multiply(from[j])); return now.map((q, j) => (CARRIES[j] < 0 ? q : now[CARRIES[j]].clone().invert().multiply(q))); });
  return glb(({ list }) => {
    const input = list(Float32Array.from(keys, (k) => k.time), "SCALAR", FLOAT, 1, { min: [keys[0].time], max: [keys.at(-1).time] }), samplers = [], channels = [];
    const add = (node, path, output) => { channels.push({ sampler: samplers.push({ input, output }) - 1, target: { node, path } }); };
    BONES.forEach((_, j) => {
      let last = new Quaternion();
      const row = turns.map((t) => { const q = t[j]; if (q.dot(last) < 0) q.set(-q.x, -q.y, -q.z, -q.w); return (last = q); });
      add(j, "rotation", list(Int16Array.from(row.flatMap((q) => q.toArray()), (v) => Math.round(v * 32767)), "VEC4", SHORT, 4, { normalized: true }));
    });
    add(0, "translation", list(Float32Array.from(keys.flatMap((k) => k.hips)), "VEC3", FLOAT, 3));
    return { scenes: [{ nodes: [0] }], nodes: json.nodes.slice(0, BONES.length), animations: [{ name, samplers, channels }] };
  });
}

mkdirSync(join(OUT, "clips"), { recursive: true });
for (const [name, keys] of Object.entries({ idle: idle(body), walk: recorded(body, "walk", 0.35), run: recorded(body, "run", 0.9), sprint: recorded(body, "sprint", 0.9), jump: jump(body) })) {
  const data = clip(name, keys);
  writeFileSync(join(OUT, "clips", `${name}.glb`), data); console.log(`clips/${name}.glb: ${(data.length / 1024).toFixed(0)} KB`);
}
