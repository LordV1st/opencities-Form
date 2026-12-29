// Takes the twelve animals of eigene-seite/rundum apart, so that fauna.py can read their triangles and pictures.
//   node site/scripts/art/fauna/parts.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { MeshoptDecoder } from "meshoptimizer";
import sharp from "sharp";
import { open } from "../../../../eigene-seite/rundum.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../../.."), from = join(root, "eigene-seite/rundum"), out = join(root, ".cache/fauna");
const NUMBERS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, LISTS = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, TOPS = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };
const ANIMALS = ["reh", "igel", "eichhoernchen", "kohlmeise", "rotkehlchen", "star", "turmfalke", "schleiereule", "graureiher", "hirschkaefer", "tagpfauenauge", "hornisse"];
await MeshoptDecoder.ready;

for (const id of ANIMALS) {
  const { json: j, view, rest } = open(readFileSync(join(from, `${id}.glb`))), folder = join(out, id), parts = [];
  mkdirSync(folder, { recursive: true });
  const bytes = (i) => {
    const e = j.bufferViews[i].extensions?.EXT_meshopt_compression;
    if (!e) return view(i);
    const list = new Uint8Array(e.count * e.byteStride);
    MeshoptDecoder.decodeGltfBuffer(list, e.count, e.byteStride, rest.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter);
    return list;
  };
  const numbers = (i) => {
    const a = j.accessors[i], b = bytes(a.bufferView), wide = NUMBERS[a.type], List = LISTS[a.componentType], all = new List(b.buffer, b.byteOffset, b.byteLength / List.BYTES_PER_ELEMENT), step = (j.bufferViews[a.bufferView].byteStride ?? wide * List.BYTES_PER_ELEMENT) / List.BYTES_PER_ELEMENT;
    return Float64Array.from({ length: a.count * wide }, (_, k) => all[Math.floor(k / wide) * step + (k % wide)] / (a.normalized ? TOPS[a.componentType] : 1));
  };
  const write = (name, list) => writeFileSync(join(folder, `${name}.bin`), new Uint8Array(list.buffer));
  for (const node of j.nodes.filter((n) => n.mesh !== undefined)) {
    const i = parts.length, p = j.meshes[node.mesh].primitives[0], m = j.materials[p.material], t = m.pbrMetallicRoughness?.baseColorTexture?.index, picture = t === undefined ? undefined : j.textures[t].extensions?.EXT_texture_webp?.source ?? j.textures[t].source;
    const { translation: T = [0, 0, 0], scale: S = [1, 1, 1] } = node, many = node.extensions?.EXT_mesh_gpu_instancing?.attributes;
    write(`${i}-pos`, Float32Array.from(numbers(p.attributes.POSITION), (v, k) => v * S[k % 3] + T[k % 3]));
    write(`${i}-nrm`, Float32Array.from(numbers(p.attributes.NORMAL)));
    write(`${i}-uv`, Float32Array.from(numbers(p.attributes.TEXCOORD_0)));
    write(`${i}-idx`, Uint32Array.from(numbers(p.indices)));
    if (picture !== undefined) await sharp(Buffer.from(view(j.images[picture].bufferView))).ensureAlpha().png().toFile(join(folder, `${i}.png`));
    for (const [k, v] of Object.entries(many ?? {})) write(`${i}-${k}`, Float32Array.from(numbers(v)));
    parts.push({ i, alpha: m.alphaMode ?? "OPAQUE", picture: picture !== undefined, color: m.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1, 1], many: Boolean(many) });
  }
  writeFileSync(join(folder, "parts.json"), JSON.stringify(parts));
  console.log(`${id}: ${parts.length} parts`);
}
