import * as THREE from "three";

/** For a material whose edges are cut out of a picture, such as leaves and letters. They are shared out over a pixel's samples, where the canvas smooths edges. The canvas itself stays solid there, so the page never shines through. */
export const SOFT_EDGES = { alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const;
