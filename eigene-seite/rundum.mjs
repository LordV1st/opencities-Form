// Makes a monument from Blender small enough for phones, for the view that people can turn around. See "Denkmäler rundum" in README.md.
//   node eigene-seite/rundum.mjs kruzifix-haus-geist-weg-rundum.glb kruzifix-haus-geist-weg
// It writes eigene-seite/rundum/<name>.glb. rundum.json says which monument it belongs to, and what is estimated.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";

const SIZES = { baseColorTexture: 1536, normalTexture: 1024 }, QUALITY = { baseColorTexture: 82, normalTexture: 86 };

/** Reads the parts of a .glb file. `view` gives the bytes of one of its pieces, and `rest` holds all of them. */
export function open(file) {
  const long = file.readUInt32LE(12), json = JSON.parse(file.toString("utf8", 20, 20 + long)), rest = file.subarray(28 + long);
  return { json, rest, view: (i) => { const { byteOffset = 0, byteLength } = json.bufferViews[i]; return rest.subarray(byteOffset, byteOffset + byteLength); } };
}
/** Numbers of a mesh, one after another. */
const numbers = ({ json, view }, i) => { const { bufferView, componentType, count, type } = json.accessors[i], Kind = { 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[componentType], bytes = view(bufferView); return new Kind(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + count * { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[type] * Kind.BYTES_PER_ELEMENT)); };

/** Packs a model: whole steps instead of long numbers, in an order that compresses well, and pictures as WebP. */
export async function pack(file) {
  await MeshoptEncoder.ready;
  const from = open(file), { json } = from, chunks = [], views = [], accessors = [], images = [];
  let at = 0;
  const put = (bytes) => { const offset = at; chunks.push(bytes, Buffer.alloc((4 - (bytes.length % 4)) % 4)); at += Math.ceil(bytes.length / 4) * 4; return offset; };
  // What a browser unpacks lies in a second buffer, which only says how long it is.
  let loose = 0;
  const packed = (data, count, stride, mode, target) => {
    const bytes = Buffer.from(MeshoptEncoder.encodeGltfBuffer(new Uint8Array(data.buffer, data.byteOffset, data.byteLength), count, stride, mode));
    const length = count * stride, offset = put(bytes);
    views.push({ buffer: 1, byteOffset: loose, byteLength: length, ...(mode === "ATTRIBUTES" && { byteStride: stride }), target, extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: offset, byteLength: bytes.length, byteStride: stride, count, mode } } });
    loose += Math.ceil(length / 4) * 4;
    return views.length - 1;
  };
  /** Where the copies of a part stand. Its corners come in whole steps within a box, and here each copy takes the way back from them into its own place. */
  const places = (T, R, S, { low, wide }) => {
    const count = S.length / 3, at = new Float32Array(count * 3), size = new Float32Array(count * 3), add = (type, data, stride, componentType, filter, bits, more) => {
      const bytes = Buffer.from(MeshoptEncoder.encodeGltfBuffer(MeshoptEncoder[filter === "QUATERNION" ? "encodeFilterQuat" : "encodeFilterExp"](data, count, stride, bits), count, stride, "ATTRIBUTES")), offset = put(bytes);
      views.push({ buffer: 1, byteOffset: loose, byteLength: count * stride, extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: offset, byteLength: bytes.length, byteStride: stride, count, mode: "ATTRIBUTES", filter } } });
      loose += count * stride;
      accessors.push({ bufferView: views.length - 1, componentType, count, type, ...more });
      return accessors.length - 1;
    };
    for (let i = 0; i < count; i++) {
      const [x, y, z, w] = R.subarray(i * 4, i * 4 + 4), s = S[i * 3], v = low.map((a) => a * s), t = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])];
      at.set([v[0] + w * t[0] + y * t[2] - z * t[1], v[1] + w * t[1] + z * t[0] - x * t[2], v[2] + w * t[2] + x * t[1] - y * t[0]].map((a, k) => a + T[i * 3 + k]), i * 3);
      size.fill(s * wide, i * 3, i * 3 + 3);
    }
    return { TRANSLATION: add("VEC3", at, 12, 5126, "EXPONENTIAL", 14), ROTATION: add("VEC4", R, 8, 5122, "QUATERNION", 12, { normalized: true }), SCALE: add("VEC3", size, 12, 5126, "EXPONENTIAL", 8) };
  };
  let triangles = 0;
  const nodes = [], meshes = json.nodes.filter((n) => n.mesh !== undefined).map((n) => {
    // A part that stands there again and again, such as a spine, comes once, with a place, a turn and a size for each.
    const often = n.extensions?.EXT_mesh_gpu_instancing?.attributes;
    if (n.translation || n.rotation || n.scale || n.matrix) throw new Error(`${n.name} stands in a frame of its own. Apply it in Blender first, as denkmal_packen.py does.`);
    const boxes = [], primitives = json.meshes[n.mesh].primitives.map((p) => {
      const [position, normal, uv] = ["POSITION", "NORMAL", "TEXCOORD_0"].map((k) => numbers(from, p.attributes[k])), index = Uint32Array.from(numbers(from, p.indices)), [to, count] = MeshoptEncoder.reorderMesh(index, true, true);
      if (count > 65535) throw new Error(`${n.name} has ${count} corners, and a phone reads at most 65,535 in one piece.`);
      triangles += index.length / 3;
      const low = [0, 1, 2].map((k) => position.reduce((m, v, i) => (i % 3 === k ? Math.min(m, v) : m), Infinity)), high = [0, 1, 2].map((k) => position.reduce((m, v, i) => (i % 3 === k ? Math.max(m, v) : m), -Infinity)), wide = Math.max(...high.map((h, k) => h - low[k]));
      boxes.push({ low, wide });
      const P = new Uint16Array(count * 4), N = new Int8Array(count * 4), T = new Uint16Array(count * 2);
      to.forEach((j, i) => {
        if (j === 0xffffffff) return;
        for (let k = 0; k < 3; k++) { P[j * 4 + k] = Math.round(((position[i * 3 + k] - low[k]) / wide) * 65535); N[j * 4 + k] = Math.round(normal[i * 3 + k] * 127); }
        for (let k = 0; k < 2; k++) T[j * 2 + k] = Math.round(Math.min(1, Math.max(0, uv[i * 2 + k])) * 65535);
      });
      const add = (data, stride, type, componentType, more = {}) => { accessors.push({ bufferView: packed(data, count, stride, "ATTRIBUTES", 34962), componentType, count, type, normalized: true, ...more }); return accessors.length - 1; };
      const fur = p.attributes._FUR !== undefined && numbers(from, p.attributes._FUR), attributes = { POSITION: add(P, 8, "VEC3", 5123, { min: [0, 0, 0], max: high.map((h, k) => Math.round(((h - low[k]) / wide) * 65535)) }), NORMAL: add(N, 4, "VEC3", 5120), TEXCOORD_0: add(T, 4, "VEC2", 5123) };
      // An animal's hair: the way it lies, and how long it is.
      if (fur) {
        const F = new Int8Array(count * 4);
        to.forEach((j, i) => { if (j !== 0xffffffff) for (let k = 0; k < 4; k++) F[j * 4 + k] = Math.round(fur[i * 4 + k] * 127); });
        attributes._FUR = add(F, 4, "VEC4", 5120);
      }
      accessors.push({ bufferView: packed(Uint16Array.from(index), index.length, 2, "TRIANGLES", 34963), componentType: 5123, count: index.length, type: "SCALAR" });
      return { attributes, indices: accessors.length - 1, material: p.material };
    });
    if (boxes.length > 1) throw new Error(`${n.name} has more than one material.`);
    if (often) {
      nodes.push({ mesh: nodes.length, name: n.name, extensions: { EXT_mesh_gpu_instancing: { attributes: places(...["TRANSLATION", "ROTATION", "SCALE"].map((k) => numbers(from, often[k])), boxes[0]) } } });
      triangles += (primitives.reduce((sum, p) => sum + accessors[p.indices].count / 3, 0)) * (from.json.accessors[often.SCALE].count - 1);
      return { primitives };
    }
    nodes.push({ mesh: nodes.length, ...(primitives[0].attributes._FUR !== undefined && { name: n.name }), translation: boxes[0].low, scale: Array(3).fill(boxes[0].wide) });
    return { primitives };
  });
  const textures = [], seen = new Map(), picture = async ({ index }, kind) => {
    // Several materials can share a picture.
    const source = json.textures[index].source, key = `${source} ${kind}`;
    if (seen.has(key)) return { index: seen.get(key) };
    seen.set(key, textures.length);
    const bytes = await sharp(from.view(json.images[source].bufferView)).resize({ width: SIZES[kind], withoutEnlargement: true }).webp({ quality: QUALITY[kind], effort: 6 }).toBuffer();
    views.push({ buffer: 0, byteOffset: put(bytes), byteLength: bytes.length });
    images.push({ bufferView: views.length - 1, mimeType: "image/webp" });
    textures.push({ sampler: 0, extensions: { EXT_texture_webp: { source: images.length - 1 } } });
    return { index: textures.length - 1 };
  };
  const materials = [];
  // Single feathers and wings are flat pieces, with a picture that says where they end or how clear they are.
  for (const { pbrMetallicRoughness: { baseColorTexture, ...look }, normalTexture, alphaMode, alphaCutoff } of json.materials) materials.push({ ...((alphaMode ?? "OPAQUE") !== "OPAQUE" && { alphaMode, alphaCutoff, doubleSided: true }), pbrMetallicRoughness: { ...look, baseColorTexture: await picture(baseColorTexture, "baseColorTexture") }, ...(normalTexture && { normalTexture: await picture(normalTexture, "normalTexture") }) });
  const used = ["EXT_meshopt_compression", "EXT_texture_webp", "KHR_mesh_quantization", ...(nodes.some((n) => n.extensions) ? ["EXT_mesh_gpu_instancing"] : [])], head = { asset: { version: "2.0" }, scene: 0, scenes: [{ nodes: nodes.map((_, i) => i) }], nodes, meshes, materials, textures, images, samplers: [{ magFilter: 9729, minFilter: 9987 }], accessors, bufferViews: views, buffers: [{ byteLength: at }, { byteLength: loose, extensions: { EXT_meshopt_compression: { fallback: true } } }], extensionsUsed: used, extensionsRequired: used };
  const text = Buffer.from(JSON.stringify(head)), said = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 32)]), body = Buffer.concat(chunks), four = (...list) => { const b = Buffer.alloc(list.length * 4); list.forEach((v, i) => b.writeUInt32LE(v, i * 4)); return b; };
  return { triangles, file: Buffer.concat([four(0x46546c67, 2, 28 + said.length + body.length, said.length, 0x4e4f534a), said, four(body.length, 0x004e4942), body]) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [from, name] = process.argv.slice(2);
  if (!name) { console.error("Name the file from Blender and the monument: node eigene-seite/rundum.mjs model-rundum.glb kruzifix-haus-geist-weg"); process.exit(1); }
  const { file, triangles } = await pack(readFileSync(from));
  writeFileSync(join(dirname(fileURLToPath(import.meta.url)), "rundum", `${name}.glb`), file);
  console.log(`rundum/${name}.glb: ${triangles.toLocaleString("en")} triangles, ${Math.round(file.length / 1024)} KB`);
}
