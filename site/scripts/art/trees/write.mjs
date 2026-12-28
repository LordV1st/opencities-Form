// Packs the sheets that pack.py laid into engine/trees/, as text the viewer can import like any other part of itself.
//   node site/scripts/art/trees/write.mjs [astc]     with astc only the packed pictures for phones, from <family>-small-color.png and -light.png
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { packPicture } from "../../../../packages/opencities/src/builder/ktx2.mjs";

const work = process.env.TREES ?? "/tmp/trees-made", out = join(dirname(fileURLToPath(import.meta.url)), "../../../../packages/opencities/src/engine/trees");
const KINDS = { broadleaf: ["oak", "lime", "maple", "young"], conifers: ["spruce", "pine"], woods: ["beech", "birch", "alder", "poplar", "pine", "spruce"] }, SIDES = { large: 192, small: 160 }, SMALL = { woods: 144 };
mkdirSync(out, { recursive: true });

const webp = async (name, options) => `data:image/webp;base64,${(await sharp(join(work, `${name}.png`)).webp({ effort: 6, exact: true, ...options }).toBuffer()).toString("base64")}`;
const write = (name, about, what) => {
  const text = `// Made by site/scripts/art/trees. Never edit it by hand.\n/** ${about} */\n${Object.entries(what).map(([k, v]) => `export const ${k}${typeof v === "string" ? ": string" : ""} = ${JSON.stringify(v)}${Array.isArray(v) ? " as const" : ""};\n`).join("")}`;
  writeFileSync(join(out, `${name}.ts`), text);
  console.log(`${name}: ${(text.length / 1024).toFixed(0)} KB, or ${((text.length * 0.75) / 1024).toFixed(0)} KB on the way to a visitor`);
};
/** A picture of trees for phones, which keep it packed. The first row of such a file is the lowest one, as the viewer turns the others when it opens them. */
const ktx2 = async (name, how) => `data:image/ktx2;base64,${(await packPicture(join(work, `${name}.png`), { upward: true, ...how })).toString("base64")}`;
await Promise.all(Object.keys(KINDS).filter((family) => existsSync(join(work, `${family}-small-color.png`))).map(async (family) => write(`${family}-astc`, "The same pictures as in the small sheet, packed the way the graphics chip of a phone reads them.", {
  SIDE: SMALL[family] ?? SIDES.small, COLOR: await ktx2(`${family}-small-color`, { cutout: true }), LIGHT: await ktx2(`${family}-small-light`, { block: 8 }),
})));
if (process.argv[2] === "astc") process.exit();
const bark = await webp("bark", { quality: 55 });
await Promise.all(Object.entries(KINDS).filter(([family]) => existsSync(join(work, `${family}-boughs.png`))).flatMap(([family, names]) => [
  ...Object.entries(SIDES).map(async ([size, side]) => write(`${family}-${size}`, "The trees from 64 sides: `COLOR` with how much of a pixel they cover, and `LIGHT`, half as fine, with how open to the sky a spot is (green) and to which side (red and blue). `SIDE` is how many pixels wide a picture is.", {
    SIDE: (size === "small" && SMALL[family]) || side, COLOR: await webp(`${family}-${size}-color`, { quality: 58, alphaQuality: 40 }), LIGHT: await webp(`${family}-${size}-light`, { quality: 68 }),
  })),
  (async () => write(family, "`cards` counts cards of leaves, 12 bytes each. `corners` and `index` count the wood's, 9 and 2 bytes each. Then come 16 x 16 x 16 spots with how much light reaches them, 4 bytes each. `bark` is its color, and `wide` is half of what a picture of the tree shows. `BOUGHS` holds two boughs of each tree, one above the other.", {
    SHAPES: names.map((n) => JSON.parse(readFileSync(join(work, `${n}.json`), "utf8"))), BYTES: Buffer.concat(names.map((n) => readFileSync(join(work, `${n}.bin`)))).toString("base64"), BOUGHS: await webp(`${family}-boughs`, { quality: 74, alphaQuality: 60 }), BARK: bark,
  }))(),
]));
