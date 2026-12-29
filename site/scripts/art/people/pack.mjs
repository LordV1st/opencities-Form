// Packs shapes with joints for `shapeOf` in the viewer. The people use it, and the animals in ../fauna.
import { MeshoptEncoder } from "meshoptimizer";
import { LISTS } from "./made.mjs";

await MeshoptEncoder.ready;

/** Writes each number as the change from the corner before it, with its low bytes apart from its high ones. That packs a third smaller, and `shapeOf` in skins.ts reads it. */
export function packed(name, { figure, shapes }) {
  /** The most detailed shape goes into a file of its own, since most are only seen from farther away. */
  const files = [[], []];
  shapes.forEach(({ corners, lists, index: triangles }, level) => {
    const bytes = files[Math.min(1, level)], index = Uint32Array.from(triangles), [place, used] = MeshoptEncoder.reorderMesh(index, true, false);
    if (used !== corners) throw new Error(`${name} has ${corners - used} corners that no triangle uses`);
    lists.forEach((list, l) => {
      const wide = LISTS[l][1], bits = 32 - list.BYTES_PER_ELEMENT * 8;
      for (let j = 0; j < wide; j++) {
        const row = new Int32Array(corners), low = [], high = [];
        for (let i = 0; i < corners; i++) row[place[i]] = list[i * wide + j];
        row.forEach((v, i) => { const by = ((v - (i ? row[i - 1] : 0)) << bits) >> bits, n = (by << 1) ^ (by >> 31); low.push(n & 255); high.push((n >> 8) & 255); });
        bytes.push(low, ...(bits === 16 ? [high] : []));
      }
    });
    // A triangle names a corner by how many came after it. A new one is always 0.
    let next = 0;
    const back = Array.from(index, (i) => { const n = next - i; if (!n) next++; return n; });
    bytes.push(back.map((n) => n & 255), back.map((n) => n >> 8));
  });
  return { figure, files: files.map((bytes) => Buffer.from(bytes.flat())) };
}
