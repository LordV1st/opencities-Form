// Packs what fauna.py made into engine/fauna/, as text the viewer can import like any other part of itself.
//   node site/scripts/art/fauna/write.mjs
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { LIVES } from "../../../../packages/opencities/src/engine/fauna-life.ts";
import { LIMBS, SPOTS } from "../../../../packages/opencities/src/engine/fauna-shaders.ts";
import { read } from "../people/made.mjs";
import { packed } from "../people/pack.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../../.."), made = join(root, ".cache/fauna/made"), out = join(root, "packages/opencities/src/engine/fauna");
/** Every animal, and what some of them sit on. */
const NAMES = [...Object.keys(LIVES), ...new Set(Object.values(LIVES).flatMap(({ on }) => on ?? []))];
rmSync(join(out, "close"), { recursive: true, force: true });
mkdirSync(join(out, "close"), { recursive: true });

const write = (name, about, what, more = "") => {
  const text = `// Made by site/scripts/art/fauna from the animals in eigene-seite/rundum, whose makers rundum.json names. Never edit it by hand.\n/** ${about} */\n${Object.entries(what).map(([k, v]) => `export const ${k}${typeof v === "string" ? ": string" : ""} = ${JSON.stringify(v)}${typeof v === "string" ? "" : " as const"};\n`).join("")}${more}`;
  writeFileSync(join(out, `${name}.ts`), text);
  console.log(`${name}: ${(text.length / 1024).toFixed(0)} KB`);
};
const all = NAMES.map((name) => ({ name, ...packed(name, read(name, made)) }));
for (const { name, figure: { spots, limbs } } of all) if (spots.length > SPOTS || limbs.length > LIMBS) throw new Error(`${name} has ${spots.length} spots and ${limbs.length} lines for its shadow. fauna-shaders.ts draws at most ${SPOTS} and ${LIMBS}`);
write("kinds", "Animals and what they sit on, as fauna-draw.ts reads them, without their most detailed shapes.", { KINDS: all.map((p) => p.figure), BYTES: Buffer.concat(all.map((p) => p.files[1])).toString("base64") }, `/** Their most detailed shapes, each in a file of its own. */\nexport const CLOSE = { ${NAMES.map((name) => `${name}: () => import("./close/${name}.ts")`).join(", ")} };\n`);
for (const { name, files } of all) write(`close/${name}`, "Its most detailed shape.", { BYTES: files[0].toString("base64") });
const sheet = sharp(readFileSync(join(made, "sheet.png"))), { width } = await sheet.metadata();
for (const [name, share] of [["large", 1], ["small", 0.625]]) write(`sheet-${name}`, `The picture of them all, ${Math.round(width * share)} pixels wide.`, { SHEET: `data:image/webp;base64,${(await sheet.clone().resize(Math.round(width * share)).webp({ quality: 80, alphaQuality: 60, effort: 6, exact: true }).toBuffer()).toString("base64")}` });
