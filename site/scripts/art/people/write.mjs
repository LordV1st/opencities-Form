// Packs what people.py made into engine/people/, as text the viewer can import like any other part of itself.
//   node site/scripts/art/people/write.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";

const made = join(process.env.PEOPLE ?? "/tmp/people-made", "made"), out = join(dirname(fileURLToPath(import.meta.url)), "../../../../packages/opencities/src/engine/people");
const SETS = { crew: ["loader", "mate"], passers: ["anna", "helga", "karin", "willi", "jan", "mia"] }, SIDES = { large: 1024, small: 512 };
/** The lists of one shape, as people.py writes them: where each corner is, which way it looks, its spot on the picture, and the joints that hold it. */
const LISTS = [[Int16Array, 4], [Int8Array, 4], [Uint16Array, 2], [Uint8Array, 4], [Uint8Array, 4]];
mkdirSync(out, { recursive: true });
await MeshoptEncoder.ready;

/** Writes each number as the change from the corner before it, with its low bytes apart from its high ones. That packs a third smaller, and `shapeOf` in people.ts reads it. */
function packed(name) {
  const { shapes, ...figure } = JSON.parse(readFileSync(join(made, `${name}.json`), "utf8")), file = readFileSync(join(made, `${name}.bin`)), bytes = [];
  let at = 0;
  const take = (List, n) => { const long = n * List.BYTES_PER_ELEMENT, list = new List(file.buffer.slice(file.byteOffset + at, file.byteOffset + at + long)); at += long; return list; };
  for (const [corners, count] of shapes) {
    const lists = LISTS.map(([List, wide]) => take(List, corners * wide)), index = Uint32Array.from(take(Uint16Array, count)), [place, used] = MeshoptEncoder.reorderMesh(index, true, false);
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
  }
  return { figure: { ...figure, shapes }, bytes: Buffer.from(bytes.flat()) };
}

const write = (name, about, what) => {
  const text = `// Made by site/scripts/art/people with MakeHuman's shapes and clothes (CC0). Never edit it by hand.\n/** ${about} */\n${Object.entries(what).map(([k, v]) => `export const ${k}${typeof v === "string" ? ": string" : ""} = ${JSON.stringify(v)}${typeof v === "string" ? "" : " as const"};\n`).join("")}`;
  writeFileSync(join(out, `${name}.ts`), text);
  console.log(`${name}: ${(text.length / 1024).toFixed(0)} KB`);
};
for (const [set, names] of Object.entries(SETS)) {
  const all = names.map(packed);
  write(set, "People, as people.ts reads them.", { FIGURES: all.map((p) => p.figure), BYTES: Buffer.concat(all.map((p) => p.bytes)).toString("base64") });
  for (const [size, side] of Object.entries(SIDES)) write(`${set}-${size}`, `Their skin and clothes, ${side} pixels wide.`, {
    SHEETS: await Promise.all(names.map(async (n) => `data:image/webp;base64,${(await sharp(join(made, `${n}.png`)).resize(side, side).webp({ quality: 74, alphaQuality: 60, effort: 6, exact: true }).toBuffer()).toString("base64")}`)),
  });
}
