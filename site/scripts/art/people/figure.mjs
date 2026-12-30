// Packs whoever roams the map, from what people.py made, as the files that `loadAvatar` in engine/explore/avatar.ts reads: the figure in two sizes, and with `clips.mjs` how it moves.
//   python people.py you && node site/scripts/art/people/figure.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Matrix4, Vector3 } from "three";
import { bodyOf, BONES, CARRIES } from "../../../../packages/opencities/src/engine/people-pose.ts";
import { BYTE, FLOAT, glb, OUT, SHORT, SIGNED, WORD } from "./glb.mjs";
import { read, sheet } from "./made.mjs";
import { doing } from "./moves.mjs";

/** The figure for computers, and the one for phones, by how wide their picture is. */
const SIZES = { figur: 2048, "figur-klein": 1024 };

const { figure, shapes: [{ corners, lists: [spots, ways, uv, joints, holds], index }] } = read("you");

/** As it is loaded, the figure stands with its arms down and no bone is turned. New gear is fitted to it like that. */
const rest = doing(bodyOf(figure));
/** The bones, each where it is while the figure rests, seen from the one that carries it. */
const skeleton = () => BONES.map((name, j) => {
  const children = CARRIES.flatMap((c, i) => (c === j ? [i] : [])), [a, b] = [rest.spots[j], CARRIES[j] < 0 ? [0, 0, 0] : rest.spots[CARRIES[j]]];
  return { name, translation: a.map((v, i) => v - b[i]), ...(children.length ? { children } : {}) };
});

// Hair and brows are cut out of their picture. The fourth number of a corner says so, and all three of a triangle agree.
const parts = [false, true].map((cut) => index.filter((_, i) => spots[index[i - (i % 3)] * 4 + 3] > 3 === cut));
const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
// glTF counts a picture from its top, and the people's own files from the bottom.
for (let i = 0; i < corners; i++) { for (let k = 0; k < 3; k++) { low[k] = Math.min(low[k], spots[i * 4 + k]); high[k] = Math.max(high[k], spots[i * 4 + k]); } spots[i * 4 + 3] = 0; uv[i * 2 + 1] = 65535 - uv[i * 2 + 1]; }
/** From where MakeHuman puts a corner, in tenths of a millimeter, to where it is seen from its bone. */
const back = Float32Array.from(BONES.flatMap((_, j) => { const [x, y, z] = figure.joints[j]; return new Matrix4().makeRotationFromQuaternion(rest.turns[j]).multiply(new Matrix4().makeTranslation(-x, -y, -z)).scale(new Vector3(1e-4, 1e-4, 1e-4)).toArray(); }));

/** The figure with its picture. */
const person = (picture) => glb(({ view, list }) => {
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

mkdirSync(OUT, { recursive: true });
for (const [name, side] of Object.entries(SIZES)) { const data = person(await sheet("you", side, 78)); writeFileSync(join(OUT, `${name}.glb`), data); console.log(`${name}.glb: ${(data.length / 1024).toFixed(0)} KB`); }
await import("./clips.mjs");
