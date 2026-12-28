// Packs scans of real rock into engine/rocks/, for the walls of the shaft that `city.shaft()` opens: soil, marl, beds, shale and massive rock.
//   node site/scripts/art/rocks.mjs [folder with what was downloaded before]
// The scans are from Poly Haven and CC0. Only their light and dark and their shape are kept, because the colors of the rock come from the record of the borehole.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { ROCKS } from "../../../packages/opencities/src/engine/rocks/kinds.mjs";

const scans = process.argv[2] ?? "/tmp/rock-scans", out = join(dirname(fileURLToPath(import.meta.url)), "../../../packages/opencities/src/engine/rocks");
/** Pixels along one side of each picture. */
const SIDE = 512;
mkdirSync(scans, { recursive: true });

/** One of the pictures of a scan, in gray. */
const gray = async (scan, map) => {
  const kept = join(scans, `${scan}_${map}.jpg`);
  if (!existsSync(kept)) {
    const url = `https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/${scan}/${scan}_${map}_1k.jpg`, r = await fetch(url);
    if (!r.ok) throw new Error(`${r.status}: ${url}`);
    writeFileSync(kept, Buffer.from(await r.arrayBuffer()));
  }
  return sharp(readFileSync(kept)).removeAlpha().resize(SIDE, SIDE, { fit: "fill" });
};
const whole = (v) => Math.max(0, Math.min(255, Math.round(v)));

// The kinds lie one below the other. Beside each other are the light, the slope along the wall and the slope upward. Half is as bright as the rest, and level.
const sheet = Buffer.alloc(SIDE * 3 * SIDE * Object.keys(ROCKS).length);
for (const [k, { scan, contrast }] of Object.values(ROCKS).entries()) {
  const light = await (await gray(scan, "diff")).greyscale().raw().toBuffer(), slopes = await (await gray(scan, "nor_gl")).raw().toBuffer(), mean = light.reduce((a, b) => a + b) / light.length;
  for (let i = 0; i < SIDE * SIDE; i++) {
    const at = (k * SIDE + Math.floor(i / SIDE)) * SIDE * 3 + (i % SIDE);
    sheet[at] = whole(127.5 * (1 + ((light[i] - mean) / mean) * contrast));
    sheet[at + SIDE] = slopes[i * 3];
    sheet[at + SIDE * 2] = slopes[i * 3 + 1];
  }
}
const webp = await sharp(sheet, { raw: { width: SIDE * 3, height: SIDE * Object.keys(ROCKS).length, channels: 1 } }).webp({ quality: 38, effort: 6 }).toBuffer();
writeFileSync(join(out, "scans.ts"), `// Made by site/scripts/art/rocks.mjs. Never edit it by hand.\n/** The kinds in \`kinds.mjs\`, one below the other. Beside each other are their light and dark, how they slope along the wall and how they slope upward. */\nexport const SCANS: string = "data:image/webp;base64,${webp.toString("base64")}";\n`);
console.log(`${Object.keys(ROCKS).join(", ")}: ${Math.round(webp.length / 1024)} KB`);
