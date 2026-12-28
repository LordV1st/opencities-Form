// Packs whoever roams the map, from what people.py made, as the files that `loadAvatar` in engine/explore/avatar.ts reads: the figure in two sizes, and how it stands, runs and jumps.
//   python people.py you && node site/scripts/art/people/figure.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { Matrix4, Quaternion, Vector3 } from "three";
import { bodyOf, CARRIES, NUMBERS, poseOf } from "../../../../packages/opencities/src/engine/people-pose.ts";
import { jump, run } from "./moves.mjs";

const made = join(process.env.PEOPLE ?? "/tmp/people-made", "made"), out = process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), "../../../../eigene-seite/figur");
/** The names that every avatar has for its bones, in the order of the joints. Gear and rides look for them, and count the spine from the top. */
const BONES = ["Hips", "Spine02", "Spine01", "Spine", "neck", "Head", ...["Left", "Right"].flatMap((s) => ["Shoulder", "Arm", "ForeArm", "Hand", "Fingers"].map((b) => s + b)), ...["Left", "Right"].flatMap((s) => ["UpLeg", "Leg", "Foot", "ToeBase"].map((b) => s + b))];
/** The figure for computers, and the one for phones, by how wide their picture is. */
const SIZES = { figur: 2048, "figur-klein": 1024 };

const { shapes: [[corners, count]], ...figure } = JSON.parse(readFileSync(join(made, "you.json"), "utf8")), bytes = readFileSync(join(made, "you.bin")), body = bodyOf(figure);

/** The turn of every joint, and where the hips are, while someone stands and breathes. */
function standing(time, look) {
  const rows = new Float32Array(NUMBERS), spots = poseOf(body, { gone: 0, walk: 0, time, seed: 0, look }, rows);
  return { spots, turns: CARRIES.map((_, j) => new Quaternion().setFromRotationMatrix(new Matrix4().set(...rows.subarray(j * 12, j * 12 + 12), 0, 0, 0, 1))) };
}
/** As it is loaded, the figure stands with its arms down and no bone is turned. New gear is fitted to it like that. */
const rest = standing(0), from = rest.turns.map((q) => q.clone().invert());

/** A glTF Binary file, from what it describes and the lists it holds. */
function glb(what) {
  const chunks = [], views = [], accessors = [];
  let at = 0;
  const view = (data, more = {}) => { const b = Buffer.from(data.buffer, data.byteOffset, data.byteLength), pad = Buffer.alloc((4 - (b.length % 4)) % 4); views.push({ buffer: 0, byteOffset: at, byteLength: b.length, ...more }); chunks.push(b, pad); at += b.length + pad.length; return views.length - 1; };
  const list = (data, type, componentType, wide, more = {}, on = {}) => { accessors.push({ bufferView: view(data, on), componentType, count: data.length / wide, type, ...more }); return accessors.length - 1; };
  const text = JSON.stringify({ asset: { version: "2.0", generator: "site/scripts/art/people/figure.mjs" }, scene: 0, ...what({ view, list }), buffers: [{ byteLength: at }], bufferViews: views, accessors }), head = Buffer.from(text + " ".repeat((4 - (Buffer.byteLength(text) % 4)) % 4));
  const u = (...n) => Buffer.from(new Uint32Array(n).buffer);
  return Buffer.concat([u(0x46546c67, 2, 28 + head.length + at, head.length, 0x4e4f534a), head, u(at, 0x004e4942), ...chunks]);
}
/** The bones, each where it is while the figure rests, seen from the one that carries it. */
const skeleton = () => BONES.map((name, j) => {
  const children = CARRIES.flatMap((c, i) => (c === j ? [i] : [])), [a, b] = [rest.spots[j], CARRIES[j] < 0 ? [0, 0, 0] : rest.spots[CARRIES[j]]];
  return { name, translation: a.map((v, i) => v - b[i]), ...(children.length ? { children } : {}) };
});
const FLOAT = 5126, SHORT = 5122, WORD = 5123, BYTE = 5121, SIGNED = 5120;

function person(picture) {
  let at = 0;
  const take = (List, wide, n = corners) => { const long = n * wide * List.BYTES_PER_ELEMENT, list = new List(bytes.buffer.slice(bytes.byteOffset + at, bytes.byteOffset + at + long)); at += long; return list; };
  const spots = take(Int16Array, 4), ways = take(Int8Array, 4), uv = take(Uint16Array, 2), joints = take(Uint8Array, 4), holds = take(Uint8Array, 4), index = take(Uint16Array, 1, count);
  // Hair and brows are cut out of their picture. The fourth number of a corner says so, and all three of a triangle agree.
  const parts = [false, true].map((cut) => Uint16Array.from({ length: count / 3 }, (_, t) => t).filter((t) => spots[index[t * 3] * 4 + 3] > 3 === cut)).map((triangles) => Uint16Array.from([...triangles].flatMap((t) => [...index.subarray(t * 3, t * 3 + 3)])));
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  // glTF counts a picture from its top, and the people's own files from the bottom.
  for (let i = 0; i < corners; i++) { for (let k = 0; k < 3; k++) { low[k] = Math.min(low[k], spots[i * 4 + k]); high[k] = Math.max(high[k], spots[i * 4 + k]); } spots[i * 4 + 3] = 0; uv[i * 2 + 1] = 65535 - uv[i * 2 + 1]; }
  // From where MakeHuman puts a corner, in tenths of a millimeter, to where it is seen from its bone.
  const back = Float32Array.from(BONES.flatMap((_, j) => { const [x, y, z] = figure.joints[j]; return new Matrix4().makeRotationFromQuaternion(rest.turns[j]).multiply(new Matrix4().makeTranslation(-x, -y, -z)).scale(new Vector3(1e-4, 1e-4, 1e-4)).toArray(); }));
  return glb(({ view, list }) => {
    const wide = (n) => ({ byteStride: n, target: 34962 }), attributes = { POSITION: list(spots, "VEC3", SHORT, 4, { min: low, max: high }, wide(8)), NORMAL: list(ways, "VEC3", SIGNED, 4, { normalized: true }, wide(4)), TEXCOORD_0: list(uv, "VEC2", WORD, 2, { normalized: true }, wide(4)), JOINTS_0: list(joints, "VEC4", BYTE, 4, {}, wide(4)), WEIGHTS_0: list(holds, "VEC4", BYTE, 4, { normalized: true }, wide(4)) };
    const texture = { baseColorTexture: { index: 0 }, metallicFactor: 0 };
    return {
      extensionsUsed: ["KHR_mesh_quantization", "EXT_texture_webp"], extensionsRequired: ["KHR_mesh_quantization", "EXT_texture_webp"],
      scenes: [{ nodes: [0, BONES.length] }], nodes: [...skeleton(), { name: "Figur", mesh: 0, skin: 0 }],
      meshes: [{ primitives: parts.map((part, material) => ({ attributes, indices: list(part, "SCALAR", WORD, 1, {}, { target: 34963 }), material })) }],
      materials: [{ name: "skin and clothes", pbrMetallicRoughness: texture, doubleSided: true }, { name: "hair", pbrMetallicRoughness: texture, doubleSided: true, alphaMode: "MASK", alphaCutoff: 0.38 }],
      textures: [{ sampler: 0, extensions: { EXT_texture_webp: { source: 0 } } }], samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }], images: [{ mimeType: "image/webp", bufferView: view(picture) }],
      skins: [{ joints: BONES.map((_, j) => j), skeleton: 0, inverseBindMatrices: list(back, "MAT4", FLOAT, 16) }],
    };
  });
}

/** A movement: the turn of each bone and the place of the hips at some moments. Bones that rest stay out of it. */
function clip(name, keys) {
  const turns = keys.map(({ turns }) => { const now = turns.map((q, j) => q.clone().multiply(from[j])); return now.map((q, j) => (CARRIES[j] < 0 ? q : now[CARRIES[j]].clone().invert().multiply(q))); });
  return glb(({ list }) => {
    const input = list(Float32Array.from(keys, (k) => k.time), "SCALAR", FLOAT, 1, { min: [keys[0].time], max: [keys.at(-1).time] }), samplers = [], channels = [];
    const add = (node, path, output) => { channels.push({ sampler: samplers.push({ input, output }) - 1, target: { node, path } }); };
    BONES.forEach((_, j) => {
      let last = new Quaternion();
      const row = turns.map((t) => { const q = t[j]; if (q.dot(last) < 0) q.set(-q.x, -q.y, -q.z, -q.w); return (last = q); });
      if (row.some((q) => q.angleTo(new Quaternion()) > 1e-3)) add(j, "rotation", list(Int16Array.from(row.flatMap((q) => q.toArray()), (v) => Math.round(v * 32767)), "VEC4", SHORT, 4, { normalized: true }));
    });
    add(0, "translation", list(Float32Array.from(keys.flatMap((k) => k.hips)), "VEC3", FLOAT, 3));
    return { scenes: [{ nodes: [0] }], nodes: skeleton(), animations: [{ name, samplers, channels }] };
  });
}

/** Breathing and shifting the weight take 10 and 3 turns until both are where they began. Now and then they look around. */
const LONG = (2 * Math.PI) / 0.15, IDLE = 100, glance = (t) => 0.32 * Math.sin((2 * Math.PI * t) / LONG) ** 3 - 0.24 * Math.sin((6 * Math.PI * t) / LONG + 0.5) ** 5;
const idle = Array.from({ length: IDLE + 1 }, (_, i) => { const time = (i / IDLE) * LONG, { spots, turns } = standing(time, [glance(time) - glance(0), 0.03 * Math.sin((4 * Math.PI * time) / LONG)]); return { time, hips: spots[0], turns }; });

mkdirSync(join(out, "clips"), { recursive: true });
const write = (file, data) => { writeFileSync(join(out, file), data); console.log(`${file}: ${(data.length / 1024).toFixed(0)} KB`); };
for (const [name, side] of Object.entries(SIZES)) write(`${name}.glb`, person(await sharp(join(made, "you.png")).resize(side, side).webp({ quality: 78, alphaQuality: 60, effort: 6, exact: true }).toBuffer()));
for (const [name, keys] of Object.entries({ idle, run: run(body), jump: jump(body) })) write(`clips/${name}.glb`, clip(name, keys));
