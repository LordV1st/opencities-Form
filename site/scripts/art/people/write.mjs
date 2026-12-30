// Packs what people.py made into engine/people/, as text the viewer can import like any other part of itself.
//   node site/scripts/art/people/write.mjs            everybody
//   node site/scripts/art/people/write.mjs athletes   one set, when the others didn't change
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { read, sheet } from "./made.mjs";
import { packed } from "./pack.mjs";

const out = join(dirname(fileURLToPath(import.meta.url)), "../../../../packages/opencities/src/engine/people");
const SETS = { crew: ["loader", "mate"], passers: ["anna", "helga", "karin", "willi", "jan", "mia"], athletes: ["ben", "sami", "emre", "ole", "lea", "yuna", "nele", "udo"] }, SIDES = { large: 1024, small: 512 };
mkdirSync(out, { recursive: true });

const write = (name, about, what) => {
  const text = `// Made by site/scripts/art/people with MakeHuman's shapes and clothes (CC0). Never edit it by hand.\n/** ${about} */\n${Object.entries(what).map(([k, v]) => `export const ${k}${typeof v === "string" ? ": string" : ""} = ${JSON.stringify(v)}${typeof v === "string" ? "" : " as const"};\n`).join("")}`;
  writeFileSync(join(out, `${name}.ts`), text);
  console.log(`${name}: ${(text.length / 1024).toFixed(0)} KB`);
};
const chosen = process.argv.slice(2);
for (const [set, names] of Object.entries(SETS).filter(([set]) => !chosen.length || chosen.includes(set))) {
  const all = names.map((name) => packed(name, read(name))), [close, others] = [0, 1].map((i) => Buffer.concat(all.map((p) => p.files[i])).toString("base64"));
  write(set, "People, as people.ts reads them, without their most detailed shapes.", { FIGURES: all.map((p) => p.figure), BYTES: others });
  write(`${set}-close`, "Their most detailed shapes.", { BYTES: close });
  for (const [size, side] of Object.entries(SIDES)) write(`${set}-${size}`, `Their skin and clothes, ${side} pixels wide.`, {
    SHEETS: await Promise.all(names.map(async (n) => `data:image/webp;base64,${(await sheet(n, side, 74)).toString("base64")}`)),
  });
}
