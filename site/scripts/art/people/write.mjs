// Packs what people.py made into engine/people/, as text the viewer can import like any other part of itself.
//   node site/scripts/art/people/write.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { MeshoptEncoder } from "meshoptimizer";
import { LISTS, read, sheet } from "./made.mjs";

const out = join(dirname(fileURLToPath(import.meta.url)), "../../../../packages/opencities/src/engine/people");
const SETS = { crew: ["loader", "mate"], passers: ["anna", "helga", "karin", "willi", "jan", "mia"] }, SIDES = { large: 1024, small: 512 };
mkdirSync(out, { recursive: true });
await MeshoptEncoder.ready;

/** Writes each number as the change from the corner before it, with its low bytes apart from its high ones. That packs a third smaller, and `shapeOf` in people.ts reads it. */
function packed(name) {
  /** The most detailed shape goes into a file of its own, since most people are only seen from farther away. */
  const files = [[], []], { figure, shapes } = read(name);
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

const write = (name, about, what) => {
  const text = `// Made by site/scripts/art/people with MakeHuman's shapes and clothes (CC0). Never edit it by hand.\n/** ${about} */\n${Object.entries(what).map(([k, v]) => `export const ${k}${typeof v === "string" ? ": string" : ""} = ${JSON.stringify(v)}${typeof v === "string" ? "" : " as const"};\n`).join("")}`;
  writeFileSync(join(out, `${name}.ts`), text);
  console.log(`${name}: ${(text.length / 1024).toFixed(0)} KB`);
};
for (const [set, names] of Object.entries(SETS)) {
  const all = names.map(packed), [close, others] = [0, 1].map((i) => Buffer.concat(all.map((p) => p.files[i])).toString("base64"));
  write(set, "People, as people.ts reads them, without their most detailed shapes.", { FIGURES: all.map((p) => p.figure), BYTES: others });
  write(`${set}-close`, "Their most detailed shapes.", { BYTES: close });
  for (const [size, side] of Object.entries(SIDES)) write(`${set}-${size}`, `Their skin and clothes, ${side} pixels wide.`, {
    SHEETS: await Promise.all(names.map(async (n) => `data:image/webp;base64,${(await sheet(n, side, 74)).toString("base64")}`)),
  });
}
