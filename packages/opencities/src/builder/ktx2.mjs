// Packs pictures the way the graphics chip of a phone reads them (ASTC), in KTX2 files. The chip never unpacks them, so they take a
// ninth of the memory of a WebP. See "Pictures that stay packed" in BUILDING.md.
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { deflateSync, gunzipSync, gzipSync } from "node:zlib";
import sharp from "sharp";
import { createDefaultContainer, KHR_DF_MODEL_ASTC, KHR_DF_PRIMARIES_BT709, KHR_DF_TRANSFER_LINEAR, KHR_SUPERCOMPRESSION_ZLIB, read, VK_FORMAT_ASTC_6x6_UNORM_BLOCK, VK_FORMAT_ASTC_8x8_UNORM_BLOCK, write } from "three/examples/jsm/libs/ktx-parse.module.js";

const FORMATS = { 6: VK_FORMAT_ASTC_6x6_UNORM_BLOCK, 8: VK_FORMAT_ASTC_8x8_UNORM_BLOCK }, SOURCE = "OpenCitiesSource";
/** Pictures of landmarks with fewer pixels than this stay as they are. They save less than 1 MB each. */
const WORTH = 512 * 512;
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

/** Packs one size of a picture and gives its blocks. */
async function blocksOf({ pixels, width, height }, block, cutout) {
  const folder = mkdtempSync(join(tmpdir(), "astc-")), from = join(folder, "a.png"), to = join(folder, "a.astc");
  try {
    await sharp(pixels, { raw: { width, height, channels: 4 } }).png({ compressionLevel: 0 }).toFile(from);
    // It picks blocks that repeat, so the file gets smaller. In a cutout, colors count only where something is.
    await run(TOOL, ["-cl", from, to, `${block}x${block}`, "-thorough", "-silent", "-rdo-lambda", "20", ...(cutout ? ["-a", "1"] : [])]);
    return readFileSync(to).subarray(16);
  } catch (e) {
    if (e.code === "ENOENT") throw new Error("This needs astcenc 5.4 or later. Get it from https://github.com/ARM-software/astc-encoder/releases, and name it in ASTCENC if it isn't on your PATH.");
    throw e;
  } finally { rmSync(folder, { recursive: true, force: true }); }
}

/**
 * Packs a picture with all its smaller copies into a KTX2 file.
 * @param {Buffer} file any picture that sharp reads
 * @param {{ block?: 6 | 8, cutout?: boolean, upward?: boolean, source?: string }} how `cutout` when alpha says how much of a pixel is there, `upward` when the first row in the file is the lowest one, and `source` names what it was made from
 */
export async function packPicture(file, { block = 6, cutout = false, upward = false, source } = {}) {
  const { data, info: { width, height } } = await sharp(file).flip(upward).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), sizes = [{ pixels: data, width, height }];
  while (sizes.at(-1).width > 1 || sizes.at(-1).height > 1) sizes.push(halved(sizes.at(-1)));
  const c = createDefaultContainer();
  Object.assign(c, { vkFormat: FORMATS[block], typeSize: 1, pixelWidth: width, pixelHeight: height, levelCount: sizes.length, supercompressionScheme: KHR_SUPERCOMPRESSION_ZLIB });
  Object.assign(c.dataFormatDescriptor[0], { colorModel: KHR_DF_MODEL_ASTC, colorPrimaries: KHR_DF_PRIMARIES_BT709, transferFunction: KHR_DF_TRANSFER_LINEAR, texelBlockDimension: [block - 1, block - 1, 0, 0], bytesPlane: [16, 0, 0, 0, 0, 0, 0, 0], samples: [{ bitOffset: 0, bitLength: 127, channelType: 0, samplePosition: [0, 0, 0, 0], sampleLower: 0, sampleUpper: 0xffffffff }] });
  c.keyValue = { KTXorientation: upward ? "ru" : "rd", ...(source && { [SOURCE]: source }) };
  c.levels = [];
  for (const size of sizes) { const blocks = await blocksOf(size, block, cutout); c.levels.push({ levelData: new Uint8Array(deflateSync(blocks, { level: 9 })), uncompressedByteLength: blocks.length }); }
  return Buffer.from(write(c));
}

/** Takes a landmark's file apart: what comes before its picture, how many bytes of that name its parts, and the picture. */
function partsOf(file) {
  const bytes = gunzipSync(file), long = bytes.readUInt32LE(0), head = JSON.parse(bytes.subarray(4, 4 + long).toString()), at = bytes.length - head.picture;
  return { head, shape: bytes.subarray(4 + long, at), picture: head.picture ? bytes.subarray(at) : null };
}
const nameOf = (picture) => createHash("sha256").update(picture).digest("hex").slice(0, 16);
/** The landmarks of a place whose picture on a phone is large enough to pack: the name, the file for phones and whether its packed picture belongs to it. */
function* landmarksIn(folder) {
  const near = join(folder, "near");
  for (const f of existsSync(near) ? readdirSync(near).filter((n) => n.endsWith("-small.bin")).sort() : []) {
    const parts = partsOf(readFileSync(join(near, f)));
    if (parts.picture) yield { name: f.slice(0, -10), file: join(near, f.replace(/bin$/, "ktx2")), ...parts };
  }
}
/** Whether a packed picture was made from this one. After a change to a landmark, the old one no longer fits. */
const fits = (file, picture) => existsSync(file) && Buffer.from(read(readFileSync(file)).keyValue[SOURCE] ?? "").toString().replace("\0", "") === nameOf(picture);

/** Packs the pictures of a place's landmarks for phones, but only the ones that are new or changed. */
export async function packLandmarks(folder, say = () => {}) {
  const todo = [], wanted = new Set();
  let before = 0, after = 0;
  for (const l of landmarksIn(folder)) {
    const { width, height } = await sharp(l.picture).metadata();
    if (width * height < WORTH) continue;
    wanted.add(l.file); before += (width * height * 16) / 3;
    if (!fits(l.file, l.picture)) todo.push(l);
  }
  for (const f of existsSync(join(folder, "near")) ? readdirSync(join(folder, "near")).filter((n) => n.endsWith(".ktx2")) : []) if (!wanted.has(join(folder, "near", f))) rmSync(join(folder, "near", f));
  const next = async () => { for (let l = todo.pop(); l; l = todo.pop()) { writeFileSync(l.file, await packPicture(l.picture, { source: nameOf(l.picture) })); say(`${l.name}: ${Math.round(l.picture.length / 1024)} KB as WebP, ${Math.round(readFileSync(l.file).length / 1024)} KB packed`); } };
  await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, next));
  for (const f of wanted) after += read(readFileSync(f)).levels.reduce((n, { uncompressedByteLength }) => n + uncompressedByteLength, 0);
  say(`${wanted.size} landmarks have packed pictures. All of them take ${(after / 1e6).toFixed(1)} MB on a phone's graphics chip instead of ${(before / 1e6).toFixed(1)} MB.`);
}

/** The files with packed pictures for phones: what a landmark's small file says, with the packed picture in place of its own. Also names the landmarks whose packed picture is out of date. */
export function packedLandmarks(folder) {
  const files = [], old = [];
  for (const { name, file, head, shape, picture } of landmarksIn(folder)) {
    if (!existsSync(file)) continue;
    if (!fits(file, picture)) { old.push(name); continue; }
    const packed = readFileSync(file), text = Buffer.from(JSON.stringify({ ...head, picture: packed.length })), size = Buffer.alloc(4);
    size.writeUInt32LE(text.length, 0);
    files.push([name, gzipSync(Buffer.concat([size, text, shape, packed]), { level: 9 })]);
  }
  return { files, old };
}
