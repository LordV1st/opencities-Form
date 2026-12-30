import * as THREE from "three";
import { pixelsOf, stack } from "./floors.ts";
import { KINDS, SIDE } from "./laid/kinds.mjs";
import { DETAIL } from "./laid/pictures.ts";

/** The picture of real bricks and tiles, which `laid-shader.ts` lays. */
export async function pictureOfStones(small: boolean) {
  const { data } = await pixelsOf(DETAIL);
  return Object.assign(stack(new Uint8Array(data.buffer), SIDE, THREE.RGBAFormat, KINDS.length), { anisotropy: small ? 4 : 8 });
}
