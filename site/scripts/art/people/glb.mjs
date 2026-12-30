// Writes glTF Binary files, for the figure and its movements. `figure.mjs` and `clips.mjs` use it.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** Where the figure and its movements go. */
export const OUT = process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), "../../../../eigene-seite/figur");
export const FLOAT = 5126, SHORT = 5122, WORD = 5123, BYTE = 5121, SIGNED = 5120;

/** A glTF Binary file, from what it describes and the lists it holds. */
export function glb(what) {
  const chunks = [], views = [], accessors = [];
  let at = 0;
  const view = (data, more = {}) => { const b = Buffer.from(data.buffer, data.byteOffset, data.byteLength), pad = Buffer.alloc((4 - (b.length % 4)) % 4); views.push({ buffer: 0, byteOffset: at, byteLength: b.length, ...more }); chunks.push(b, pad); at += b.length + pad.length; return views.length - 1; };
  const list = (data, type, componentType, wide, more = {}, on = {}) => { accessors.push({ bufferView: view(data, on), componentType, count: data.length / wide, type, ...more }); return accessors.length - 1; };
  const text = JSON.stringify({ asset: { version: "2.0", generator: "site/scripts/art/people/figure.mjs" }, scene: 0, ...what({ view, list }), buffers: [{ byteLength: at }], bufferViews: views, accessors }), head = Buffer.from(text + " ".repeat((4 - (Buffer.byteLength(text) % 4)) % 4));
  const u = (...n) => Buffer.from(new Uint32Array(n).buffer);
  return Buffer.concat([u(0x46546c67, 2, 28 + head.length + at, head.length, 0x4e4f534a), head, u(at, 0x004e4942), ...chunks]);
}
/** Writes one of those files, and says how large it is. */
export function write(name, data) {
  const file = join(OUT, name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data); console.log(`${name}: ${(data.length / 1024).toFixed(0)} KB`);
}
