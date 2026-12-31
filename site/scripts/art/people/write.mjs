// Packs what people.py made into engine/people/, as text the viewer can import like any other part of itself.
//   node site/scripts/art/people/write.mjs            everybody
//   node site/scripts/art/people/write.mjs athletes   one set, when the others didn't change
//   node site/scripts/art/people/write.mjs karin      one of them, and the others of the set stay as they are packed
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { sizeOf } from "../../../../packages/opencities/src/engine/skins.ts";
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
const load = (name) => import(join(out, `${name}.ts`)), long = (shapes) => shapes.reduce((n, shape) => n + sizeOf(shape), 0);
/** Everybody in a set as they are packed now, by name: like `packed`, with their pictures. */
async function there(set) {
  const { FIGURES, BYTES } = await load(set), files = [(await load(`${set}-close`)).BYTES, BYTES].map((b) => Buffer.from(b, "base64")), at = [0, 0];
  const sheets = await Promise.all(Object.keys(SIDES).map(async (size) => (await load(`${set}-${size}`)).SHEETS));
  return new Map(FIGURES.map((figure, i) => [figure.name, { figure, files: [figure.shapes.slice(0, 1), figure.shapes.slice(1)].map((some, k) => files[k].subarray(at[k], at[k] += long(some))), sheets: sheets.map((all) => all[i]) }]));
}
const fresh = async (name) => ({ ...packed(name, read(name)), sheets: await Promise.all(Object.values(SIDES).map(async (side) => `data:image/webp;base64,${(await sheet(name, side, 74)).toString("base64")}`)) });

const chosen = process.argv.slice(2), unknown = chosen.filter((name) => !SETS[name] && !Object.values(SETS).flat().includes(name));
if (unknown.length) throw new Error(`Nobody here is called ${unknown.join(" or ")}. figure.mjs packs "you".`);
for (const [set, names] of Object.entries(SETS)) {
  // A whole set, or only some of it.
  const some = chosen.includes(set) ? [] : names.filter((name) => chosen.includes(name));
  if (chosen.length && !chosen.includes(set) && !some.length) continue;
  const old = some.length ? await there(set) : null, all = await Promise.all(names.map((name) => (old && !some.includes(name) ? old.get(name) : fresh(name))));
  const [close, others] = [0, 1].map((i) => Buffer.concat(all.map((p) => p.files[i])).toString("base64"));
  write(set, "People, as people.ts reads them, without their most detailed shapes.", { FIGURES: all.map((p) => p.figure), BYTES: others });
  write(`${set}-close`, "Their most detailed shapes.", { BYTES: close });
  Object.entries(SIDES).forEach(([size, side], k) => write(`${set}-${size}`, `Their skin and clothes, ${side} pixels wide.`, { SHEETS: all.map((p) => p.sheets[k]) }));
}
