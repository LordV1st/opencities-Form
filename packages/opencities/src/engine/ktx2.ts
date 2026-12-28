import * as THREE from "three";

/** The first bytes of every KTX2 file. */
const MARK = [0xab, 0x4b, 0x54, 0x58, 0x20, 0x32, 0x30, 0xbb, 0x0d, 0x0a, 0x1a, 0x0a];
/** The kinds of blocks these files use, by their number in Vulkan. */
const FORMATS: Record<number, THREE.CompressedPixelFormat> = { 165: THREE.RGBA_ASTC_6x6_Format, 171: THREE.RGBA_ASTC_8x8_Format };
/** The levels are packed with zlib. */
const ZLIB = 3;

/** Whether the graphics chip reads pictures packed as ASTC. Phones of the last ten years do, and most computers don't. */
export const readsAstc = (renderer: THREE.WebGLRenderer) => typeof DecompressionStream === "function" && renderer.extensions.has("WEBGL_compressed_texture_astc");
/** Whether a file is a KTX2 picture and not one that a browser unpacks. */
export const isKtx2 = (file: Uint8Array) => MARK.every((v, i) => file[i] === v);

/** A picture that stays packed on the graphics chip, with its smaller copies. It takes a ninth of the room of an ordinary one with blocks of 6 x 6 pixels, and a sixteenth with 8 x 8. builder/ktx2.mjs writes these files. */
export async function ktx2(file: Uint8Array): Promise<THREE.CompressedTexture> {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength), at = (i: number) => view.getUint32(i, true), format = FORMATS[at(12)], width = at(20), height = at(24);
  if (!isKtx2(file) || !format || at(44) !== ZLIB) throw new Error("This picture is packed in another way.");
  const mipmaps = await Promise.all(Array.from({ length: at(40) }, async (_, i) => {
    // Where it starts and how long it is. Both have room for 64 bits, but no picture is that large.
    const from = at(80 + i * 24), level = file.slice(from, from + at(88 + i * 24));
    const data = new Uint8Array(await new Response(new Blob([level]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
    return { data, width: Math.max(1, width >> i), height: Math.max(1, height >> i) };
  }));
  const t = new THREE.CompressedTexture(mipmaps, width, height, format);
  Object.assign(t, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true });
  return t;
}
