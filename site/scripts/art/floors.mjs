// Packs scans of real ground into engine/floors/, for the ground right around someone's feet: asphalt, paving stones, setts, gravel and grass.
//   node site/scripts/art/floors.mjs [folder with what was downloaded before]
// The scans are from ambientCG and Poly Haven, both CC0. Only their detail is kept: how much brighter or darker each spot is than the ground around it, so the photo from above still gives the color.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { inflateRawSync } from "node:zlib";
import sharp from "sharp";
import { FLOORS } from "../../../packages/opencities/src/engine/floors/kinds.mjs";

const scans = process.argv[2] ?? "/tmp/floor-scans", out = join(dirname(fileURLToPath(import.meta.url)), "../../../packages/opencities/src/engine/floors");
/** Where each kind comes from, how strongly its light and dark, its shades of color and its shape are drawn, and from which part of its width on differences count as stains, which would show how it repeats. */
const FROM = {
  asphalt: { scan: "Asphalt031", tint: 0.5, contrast: 1, bump: 0.35 },
  stones: { scan: "PavingStones110", tint: 0.8, contrast: 1.7, bump: 1.3 },
  setts: { scan: "PavingStones143", tint: 0.7, contrast: 1.05, bump: 1 },
  gravel: { scan: "gravel_ground_01", haven: true, tint: 0.35, stains: 16, contrast: 1.25, bump: 1.2 },
  grass: { scan: "Grass004", tint: 0.9, contrast: 1, bump: 0.8 },
};
/** Pixels along one side of a kind's detail, and of its shape. */
const SIZES = { large: [1024, 512], small: [512, 256] };
mkdirSync(scans, { recursive: true });

const get = async (url, file) => {
  const kept = join(scans, file);
  if (existsSync(kept)) return readFileSync(kept);
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status}: ${url}`);
  const got = Buffer.from(await r.arrayBuffer());
  writeFileSync(kept, got);
  return got;
};
/** The file in a zip whose name ends with `ending`. */
function unzip(zip, ending) {
  let at = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  const count = zip.readUInt16LE(at + 10);
  at = zip.readUInt32LE(at + 16);
  for (let i = 0; i < count; i++) {
    const [how, long, name, extra, note, from] = [zip.readUInt16LE(at + 10), zip.readUInt32LE(at + 20), zip.readUInt16LE(at + 28), zip.readUInt16LE(at + 30), zip.readUInt16LE(at + 32), zip.readUInt32LE(at + 42)];
    if (zip.toString("utf8", at + 46, at + 46 + name).endsWith(ending)) { const start = from + 30 + zip.readUInt16LE(from + 26) + zip.readUInt16LE(from + 28), part = zip.subarray(start, start + long); return how ? inflateRawSync(part) : part; }
    at += 46 + name + extra + note;
  }
  throw new Error(`No ${ending} in the zip`);
}
const scanned = async ({ scan, haven }) => {
  if (haven) return Promise.all([["diff"], ["nor_gl"], ["ao"]].map(([m]) => get(`https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/${scan}/${scan}_${m}_1k.jpg`, `${scan}_${m}.jpg`)));
  const zip = await get(`https://ambientcg.com/get?file=${scan}_1K-JPG.zip`, `${scan}.zip`);
  return ["_Color.jpg", "_NormalGL.jpg", "_AmbientOcclusion.jpg"].map((e) => { try { return unzip(zip, e); } catch (error) { if (e.startsWith("_Amb")) return null; throw error; } });
};
/** A square of `side` pixels. A scan twice as wide as it is deep is laid twice, one below the other. */
const square = async (file, side) => {
  const { width, height } = await sharp(file).metadata(), times = Math.round(width / height), row = await sharp(file).removeAlpha().toColourspace("srgb").resize(side, side / times, { fit: "fill", kernel: "lanczos3" }).raw().toBuffer();
  return Buffer.concat(Array(times).fill(row));
};
/** Averages far around each spot, across the edges, because the picture repeats. */
const around = async (pixels, side, part = 9) => {
  const wide = await sharp(pixels, { raw: { width: side, height: side, channels: 3 } }).extend({ top: side / 2, bottom: side / 2, left: side / 2, right: side / 2, extendWith: "repeat" }).raw().toBuffer();
  const soft = await sharp(wide, { raw: { width: side * 2, height: side * 2, channels: 3 } }).blur(side / part).raw().toBuffer();
  return sharp(soft, { raw: { width: side * 2, height: side * 2, channels: 3 } }).extract({ left: side / 2, top: side / 2, width: side, height: side }).raw().toBuffer();
};
const whole = (v) => Math.max(0, Math.min(255, Math.round(v)));

for (const [name, [side, low]] of Object.entries(SIZES)) {
  const detail = [], shape = [];
  for (const kind of Object.keys(FLOORS)) {
    const from = FROM[kind], [color, normal, open] = await scanned(from), c = await square(color, side), mean = await around(c, side, from.stains), n = await square(normal, low), shade = open && await square(open, side), d = Buffer.alloc(c.length), s = Buffer.alloc(low * low * 2);
    // Half is as bright as the ground around it, so a spot can be up to twice as bright.
    for (let i = 0; i < c.length; i += 3) {
      const [own, near] = [c, mean].map((p) => Math.max(4, 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2])), light = own / near;
      for (const k of [0, 1, 2]) d[i + k] = whole(127.5 * Math.max(0, 1 + (light - 1) * from.contrast + (from.tint * (c[i + k] - mean[i + k] * light)) / near) * (shade ? 0.55 + 0.45 * (shade[i] / 255) : 1));
    }
    // The darker hollows would darken all of it.
    const mid = [0, 1, 2].map((k) => { let sum = 0; for (let i = k; i < d.length; i += 3) sum += d[i]; return sum / (d.length / 3); });
    for (let i = 0; i < d.length; i++) d[i] = whole((d[i] * 127.5) / mid[i % 3]);
    // Some scans are saved a little too light, which would tilt all of the ground.
    const level = [0, 1].map((k) => { let sum = 0; for (let i = k; i < n.length; i += 3) sum += n[i]; return sum / (n.length / 3); });
    // The two slopes lie side by side in shades of gray, because WebP keeps color at half the size.
    for (let y = 0; y < low; y++) for (let x = 0; x < low; x++) for (const k of [0, 1]) s[(y * 2 + k) * low + x] = whole(127.5 + (n[(y * low + x) * 3 + k] - level[k]) * from.bump);
    detail.push(d);
    shape.push(s);
  }
  const text = async (parts, width, channels, quality) => { const all = Buffer.concat(parts), webp = await sharp(all, { raw: { width, height: all.length / width / channels, channels } }).webp({ quality, effort: 6 }).toBuffer(); return `data:image/webp;base64,${webp.toString("base64")}`; };
  const made = { DETAIL: await text(detail, side, 3, 62), SHAPE: await text(shape, low * 2, 1, 60) };
  const file = `// Made by site/scripts/art/floors.mjs. Never edit it by hand.\n/** The kinds in \`kinds.mjs\`, one below the other: their light and dark, where half is as bright as the ground around, and beside each other how they slope to the east and to the north. */\n${Object.entries(made).map(([k, v]) => `export const ${k}: string = ${JSON.stringify(v)};\n`).join("")}`;
  writeFileSync(join(out, `${name}.ts`), file);
  console.log(`${name}: ${((file.length * 0.75) / 1024).toFixed(0)} KB on the way to a visitor`);
}
