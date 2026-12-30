import * as THREE from "three";

/** How many spots wide the noise is. */
export const NOISE = 256;

/** Gray spots that say nothing, for whatever moves, such as air or foam. The picture repeats, and it is the same every time, so that two pictures of the same view are alike. */
export function noisePicture() {
  const bytes = new Uint8Array(NOISE * NOISE);
  let n = 7;
  for (let i = 0; i < bytes.length; i++) { n = (n * 16807) % 2147483647; bytes[i] = n >> 11; }
  return Object.assign(new THREE.DataTexture(bytes, NOISE, NOISE, THREE.RedFormat), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, needsUpdate: true });
}
