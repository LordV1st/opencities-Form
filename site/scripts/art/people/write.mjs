// Packs what people.py made into engine/people/, as text the viewer can import like any other part of itself.
//   node site/scripts/art/people/write.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const made = join(process.env.PEOPLE ?? "/tmp/people-made", "made"), out = join(dirname(fileURLToPath(import.meta.url)), "../../../../packages/opencities/src/engine/people");
const SETS = { crew: ["loader", "mate"], passers: ["anna", "helga", "karin", "willi", "jan", "mia"] }, SIDES = { large: 1024, small: 512 };
mkdirSync(out, { recursive: true });

const write = (name, about, what) => {
  const text = `// Made by site/scripts/art/people with MakeHuman's shapes and clothes (CC0). Never edit it by hand.\n/** ${about} */\n${Object.entries(what).map(([k, v]) => `export const ${k}${typeof v === "string" ? ": string" : ""} = ${JSON.stringify(v)}${typeof v === "string" ? "" : " as const"};\n`).join("")}`;
  writeFileSync(join(out, `${name}.ts`), text);
  console.log(`${name}: ${(text.length / 1024).toFixed(0)} KB`);
};
for (const [set, names] of Object.entries(SETS)) {
  write(set, "People, as people.ts reads them.", { FIGURES: names.map((n) => JSON.parse(readFileSync(join(made, `${n}.json`), "utf8"))), BYTES: Buffer.concat(names.map((n) => readFileSync(join(made, `${n}.bin`)))).toString("base64") });
  for (const [size, side] of Object.entries(SIDES)) write(`${set}-${size}`, `Their skin and clothes, ${side} pixels wide.`, {
    SHEETS: await Promise.all(names.map(async (n) => `data:image/webp;base64,${(await sharp(join(made, `${n}.png`)).resize(side, side).webp({ quality: 74, alphaQuality: 60, effort: 6, exact: true }).toBuffer()).toString("base64")}`)),
  });
}
