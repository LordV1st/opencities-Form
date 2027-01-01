import * as THREE from "three";
import { isKtx2, ktx2 } from "./ktx2.ts";

/** Whether pictures can be unpacked away from the page's own work, right side up. Older versions of Safari and Firefox can't turn them. */
const UNPACKS = () => {
  const agent = navigator.userAgent, safari = /^((?!chrome|android).)*safari/i.test(agent) ? Number(/Version\/(\d+)/.exec(agent)?.[1] ?? 0) : Infinity, firefox = Number(/Firefox\/(\d+)/.exec(agent)?.[1] ?? Infinity);
  return typeof createImageBitmap === "function" && safari >= 17 && firefox >= 98;
};

/** Loads a photo, or a picture that is written out in the code, unpacked away from the page's own work where the browser can. One that stays packed is only for a graphics chip that `readsAstc`. */
export async function picture(url: string): Promise<THREE.Texture> {
  // A page may forbid to fetch an address that starts with `data:`.
  const written = url.startsWith("data:") ? bytesOf(url.slice(url.indexOf(",") + 1)) : null;
  if (written && isKtx2(written)) return ktx2(written);
  if (!UNPACKS()) return new THREE.TextureLoader().loadAsync(url);
  const how = { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" } as const;
  const image = written ? createImageBitmap(new Blob([written], { type: url.slice(5, url.indexOf(";")) }), how) : new THREE.ImageBitmapLoader().setOptions(how).loadAsync(url);
  const t = new THREE.Texture<ImageBitmap>(await image);
  t.flipY = false;
  t.needsUpdate = true;
  return t;
}

/** A picture from a file that is here already, unpacked away from the page's own work where the browser can. Its colors stay as they are in the file, and its first row stays the first. */
export const bitmapOf = (blob: Blob) => createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" }).catch(() => createImageBitmap(blob));

/** Hands a picture to the graphics chip and lets go of the page's own copy, which is large once it is unpacked. */
export function handOver(renderer: THREE.WebGLRenderer, t: THREE.Texture) {
  renderer.initTexture(t);
  if (typeof ImageBitmap === "function" && t.image instanceof ImageBitmap) t.image.close();
  // Those of a picture that stays packed are the picture itself.
  t.mipmaps = [];
}

/** The numbers that a text in base 64 stands for. */
export function bytesOf(text: string) {
  // Decode straight into the buffer. Older browsers need a temporary string and a second pass.
  const native = Uint8Array as typeof Uint8Array & { fromBase64?: (s: string) => Uint8Array<ArrayBuffer> };
  if (native.fromBase64) return native.fromBase64(text);
  const raw = atob(text), bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}
