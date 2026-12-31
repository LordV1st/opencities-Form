import * as THREE from "three";
import { TWIGS } from "./tree-shaders.ts";

const clamp = (v: number) => Math.min(1, Math.max(0, v)), smooth = (from: number, to: number, v: number) => { const t = clamp((v - from) / (to - from)); return t * t * (3 - 2 * t); };

/** How much of a spot branches cover that fan out from below a crown and part on the way. The spot counts from there in heights of the tree, to the right and up, and `px` is how wide the spot is. */
export function branches(x: number, y: number, seed: number, px: number) {
  const r = Math.hypot(x, y), way = Math.atan2(x, y) + 0.1 * Math.sin(r * 9 + seed * 40) + 0.025 * Math.sin(r * 37 + x * 20);
  let open = 1;
  if (r < 1.15) for (let k = 0; k < 3; k++) {
    const many = 9 * 2 ** (k * 1.2), arc = (2 * Math.PI * Math.max(r, 0.02)) / many, wide = 0.013 * 2 ** (-k * 1.05) * (1.15 - r), at = (way * many) / (2 * Math.PI) + 0.37 * k + seed, off = Math.abs(at - Math.floor(at) - 0.5) * arc, few = smooth(0.3, 0.9, px / arc);
    const line = (1 - smooth(Math.max(0, wide - px) / 2, (wide + px) / 2, off)) * (1 - few) + (wide / arc) * few;
    open *= 1 - Math.min(1, line * Math.min(1, wide / px + 0.15)) * smooth(0.06 * k, 0.06 * k + 0.05, r);
  }
  return 1 - open;
}

/**
 * Drawings of bare branches, side by side in one picture. The shaders of trees without leaves read them, because working branches out for every pixel of every bough took longer than all the rest of a tree.
 * It takes a pause every few milliseconds, so that the map doesn't stand still.
 */
export async function twigs() {
  const { ACROSS, DOWN, SIDE, WIDE, LEFT, LOW } = TWIGS, data = new Uint8Array(ACROSS * DOWN * SIDE * SIDE);
  let since = performance.now();
  for (let n = 0; n < ACROSS * DOWN; n++) {
    for (let j = 0; j < SIDE; j++) {
      if (performance.now() - since > 6) { await new Promise((rest) => setTimeout(rest)); since = performance.now(); }
      for (let i = 0; i < SIDE; i++) data[(Math.floor(n / ACROSS) * SIDE + j) * ACROSS * SIDE + (n % ACROSS) * SIDE + i] = 255 * branches(((i + 0.5) / SIDE) * WIDE - LEFT, ((j + 0.5) / SIDE) * WIDE - LOW, (n + 0.5) / (ACROSS * DOWN), WIDE / SIDE);
    }
  }
  const picture = new THREE.DataTexture(data, ACROSS * SIDE, DOWN * SIDE, THREE.RedFormat);
  picture.minFilter = THREE.LinearMipmapLinearFilter; picture.magFilter = THREE.LinearFilter; picture.generateMipmaps = true; picture.needsUpdate = true;
  return picture;
}
