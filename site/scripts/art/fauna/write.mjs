// Packs what fauna.py made into engine/fauna/, as text the viewer can import like any other part of itself.
//   node site/scripts/art/fauna/write.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { read } from "../people/made.mjs";
import { packed } from "../people/pack.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../../.."), made = join(root, ".cache/fauna/made"), out = join(root, "packages/opencities/src/engine/fauna");
const NAMES = ["reh", "igel", "eichhoernchen", "kohlmeise", "rotkehlchen", "star", "turmfalke", "schleiereule", "graureiher", "hirschkaefer", "tagpfauenauge", "hornisse", "pfahl", "distel", "stamm"];
mkdirSync(out, { recursive: true });

const write = (name, about, what) => {
  const text = `// Made by site/scripts/art/fauna from the animals in eigene-seite/rundum, whose makers rundum.json names. Never edit it by hand.\n/** ${about} */\n${Object.entries(what).map(([k, v]) => `export const ${k}${typeof v === "string" ? ": string" : ""} = ${JSON.stringify(v)}${typeof v === "string" ? "" : " as const"};\n`).join("")}`;
  writeFileSync(join(out, `${name}.ts`), text);
  console.log(`${name}: ${(text.length / 1024).toFixed(0)} KB`);
};
const all = NAMES.map((name) => packed(name, read(name, made))), [close, others] = [0, 1].map((i) => Buffer.concat(all.map((p) => p.files[i])).toString("base64"));
write("kinds", "Animals and what they sit on, as fauna.ts reads them, without their most detailed shapes.", { KINDS: all.map((p) => p.figure), BYTES: others });
write("kinds-close", "Their most detailed shapes.", { BYTES: close });
const sheet = sharp(readFileSync(join(made, "sheet.png"))), { width } = await sheet.metadata();
for (const [name, share] of [["large", 1], ["small", 0.625]]) write(`sheet-${name}`, `The picture of them all, ${Math.round(width * share)} pixels wide.`, { SHEET: `data:image/webp;base64,${(await sheet.clone().resize(Math.round(width * share)).webp({ quality: 80, alphaQuality: 60, effort: 6, exact: true }).toBuffer()).toString("base64")}` });
