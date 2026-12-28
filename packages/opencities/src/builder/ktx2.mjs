// Packs pictures the way the graphics chip of a phone reads them (ASTC), in KTX2 files. The chip never unpacks them, so they take a
// ninth of the memory of a WebP. See "Pictures that stay packed" in BUILDING.md.
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { deflateSync, gunzipSync, gzipSync } from "node:zlib";
import sharp from "sharp";
import { inTurn } from "./sharp-ground.mjs";
import { createDefaultContainer, KHR_DF_MODEL_ASTC, KHR_DF_PRIMARIES_BT709, KHR_DF_TRANSFER_LINEAR, KHR_SUPERCOMPRESSION_ZLIB, read, VK_FORMAT_ASTC_6x6_UNORM_BLOCK, VK_FORMAT_ASTC_8x8_UNORM_BLOCK, write } from "three/examples/jsm/libs/ktx-parse.module.js";

const FORMATS = { 6: VK_FORMAT_ASTC_6x6_UNORM_BLOCK, 8: VK_FORMAT_ASTC_8x8_UNORM_BLOCK }, SOURCE = "OpenCitiesSource";
/** Pictures of landmarks with fewer pixels than this stay as they are. They save less than 1 MB each. */
const WORTH = 512 * 512;
/** The steps between the colors where a cutout is empty. */
const ROUGH = 8;
/** ARM's own packer. */
const TOOL = process.env.ASTCENC ?? "astcenc";
const run = promisify(execFile);

/** The same picture half as large, as a graphics chip makes it: each pixel is the average of those it covers. */
export function halved({ pixels, width, height }) {
  const w = Math.max(1, width >> 1), h = Math.max(1, height >> 1), out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const x0 = Math.floor((x * width) / w), x1 = Math.ceil(((x + 1) * width) / w), y0 = Math.floor((y * height) / h), y1 = Math.ceil(((y + 1) * height) / h), many = (x1 - x0) * (y1 - y0);
    for (let k = 0; k < 4; k++) {
      let sum = 0;
      for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) sum += pixels[(j * width + i) * 4 + k];
      out[(y * w + x) * 4 + k] = Math.round(sum / many);
    }
  }
  return { pixels: out, width: w, height: h };
}

/** Gives each block of a cutout where nothing is one rough color. Finer ones there would make the file half as large again. Black would take no room at all, but a leaf up close reaches past the picture that it takes its color from, and would be black too. */
export function rough({ pixels, width, height }, block) {
  const out = Uint8Array.from(pixels);
  for (let y = 0; y < height; y += block) for (let x = 0; x < width; x += block) {
    const spots = [];
    for (let j = y; j < Math.min(height, y + block); j++) for (let i = x; i < Math.min(width, x + block); i++) spots.push((j * width + i) * 4);
    if (spots.some((at) => pixels[at + 3])) continue;
    for (let k = 0; k < 3; k++) {
      const color = Math.min(255, Math.round(spots.reduce((sum, at) => sum + pixels[at + k], 0) / spots.length / ROUGH) * ROUGH);
      for (const at of spots) out[at + k] = color;
    }
  }
  return { pixels: out, width, height };
}

/** Packs one size of a picture and gives its blocks. */
async function blocksOf({ pixels, width, height }, block) {
  const folder = mkdtempSync(join(tmpdir(), "astc-")), from = join(folder, "a.png"), to = join(folder, "a.astc");
  try {
    await sharp(pixels, { raw: { width, height, channels: 4 } }).png({ compressionLevel: 0 }).toFile(from);
    await run(TOOL, ["-cl", from, to, `${block}x${block}`, "-thorough", "-silent"]);
    return readFileSync(to).subarray(16);
  } catch (e) {
    if (e.code === "ENOENT") throw new Error("This needs ARM's astcenc. Get it from https://github.com/ARM-software/astc-encoder/releases, and name it in ASTCENC if it isn't on your PATH.");
    throw e;
  } finally { rmSync(folder, { recursive: true, force: true }); }
}

/** A short name for what is in a file. */
const nameOf = (file) => createHash("sha256").update(file).digest("hex").slice(0, 16);
/**
 * Packs a picture with all its smaller copies into a KTX2 file, which names what it was made from.
 * @param {Buffer} file any picture that sharp reads
 * @param {{ block?: 6 | 8, cutout?: boolean, upward?: boolean }} how `cutout` when alpha says how much of a pixel is there, and `upward` when the first row in the file is the lowest one
 */
export async function packPicture(file, { block = 6, cutout = false, upward = false } = {}) {
  const { data, info: { width, height } } = await sharp(file).flip(upward).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), sizes = [{ pixels: data, width, height }];
  while (sizes.at(-1).width > 1 || sizes.at(-1).height > 1) sizes.push(halved(sizes.at(-1)));
  const c = createDefaultContainer();
  Object.assign(c, { vkFormat: FORMATS[block], typeSize: 1, pixelWidth: width, pixelHeight: height, levelCount: sizes.length, supercompressionScheme: KHR_SUPERCOMPRESSION_ZLIB });
  Object.assign(c.dataFormatDescriptor[0], { colorModel: KHR_DF_MODEL_ASTC, colorPrimaries: KHR_DF_PRIMARIES_BT709, transferFunction: KHR_DF_TRANSFER_LINEAR, texelBlockDimension: [block - 1, block - 1, 0, 0], bytesPlane: [16, 0, 0, 0, 0, 0, 0, 0], samples: [{ bitOffset: 0, bitLength: 127, channelType: 0, samplePosition: [0, 0, 0, 0], sampleLower: 0, sampleUpper: 0xffffffff }] });
  c.keyValue = { KTXorientation: upward ? "ru" : "rd", [SOURCE]: nameOf(file) };
  c.levels = [];
  for (const size of sizes) { const blocks = await blocksOf(cutout ? rough(size, block) : size, block); c.levels.push({ levelData: new Uint8Array(deflateSync(blocks, { level: 9 })), uncompressedByteLength: blocks.length }); }
  return Buffer.from(write(c));
}

/** Takes a landmark's file apart: what comes before its picture, how many bytes of that name its parts, and the picture. */
function partsOf(file) {
  const bytes = gunzipSync(file), long = bytes.readUInt32LE(0), head = JSON.parse(bytes.subarray(4, 4 + long).toString()), at = bytes.length - head.picture;
  return { head, shape: bytes.subarray(4 + long, at), picture: head.picture ? bytes.subarray(at) : null };
}
const namesIn = (folder, ending) => (existsSync(join(folder, "near")) ? readdirSync(join(folder, "near")).filter((n) => n.endsWith(ending)).map((n) => n.slice(0, -ending.length)).sort() : []);
/** The file for phones, and its picture packed. */
const ENDINGS = ["-small.bin", "-small.ktx2"], filesOf = (folder, name) => ENDINGS.map((e) => join(folder, "near", name + e));
/** Whether a packed picture was made from this one. After a change to a landmark, the old one no longer fits, and neither does a damaged file. */
function fits(packed, picture) {
  try { return !!picture && Buffer.from(read(packed).keyValue[SOURCE] ?? "").toString().replace("\0", "") === nameOf(picture); } catch { return false; }
}

/** Packs the pictures of a place's landmarks for phones, but only the ones that are new or changed. */
export async function packLandmarks(folder, say = () => {}) {
  const todo = [], old = new Set(namesIn(folder, ENDINGS[1]));
  let many = 0, pixels = 0;
  for (const name of namesIn(folder, ENDINGS[0])) {
    const [file, to] = filesOf(folder, name), { picture } = partsOf(readFileSync(file)), { width = 0, height = 0 } = picture ? await sharp(picture).metadata() : {};
    if (width * height < WORTH) continue;
    many++; pixels += width * height;
    if (!old.delete(name) || !fits(readFileSync(to), picture)) todo.push({ name, to, picture });
  }
  for (const name of old) rmSync(filesOf(folder, name)[1]);
  await inTurn(todo, 4, async ({ name, to, picture }) => { const file = await packPicture(picture); writeFileSync(to, file); say(`${name}: ${Math.round(picture.length / 1024)} KB as WebP, ${Math.round(file.length / 1024)} KB packed`); });
  say(`${many} landmarks have packed pictures. All of them take ${((pixels * 16) / 27e6).toFixed(1)} MB on a phone's graphics chip instead of ${((pixels * 16) / 3e6).toFixed(1)} MB.`);
}

/** The files with packed pictures for phones: what a landmark's small file says, with the packed picture in place of its own. Also names the landmarks whose packed picture is out of date. */
export function packedLandmarks(folder) {
  const files = [], old = [];
  for (const name of namesIn(folder, ENDINGS[1])) {
    const [file, packed] = filesOf(folder, name).map((f) => existsSync(f) && readFileSync(f)), { head, shape, picture } = file ? partsOf(file) : {};
    if (!fits(packed, picture)) { old.push(name); continue; }
    const text = Buffer.from(JSON.stringify({ ...head, picture: packed.length })), size = Buffer.alloc(4);
    size.writeUInt32LE(text.length, 0);
    // The picture is packed already, so trying harder than usual only takes longer.
    files.push([name, gzipSync(Buffer.concat([size, text, shape, packed]))]);
  }
  return { files, old };
}
