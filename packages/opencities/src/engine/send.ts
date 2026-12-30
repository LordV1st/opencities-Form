import * as THREE from "three";
import { aside } from "./aside.ts";
import { bytesOf } from "./corners.ts";

/** Fewer bytes than this wait for more, or for the next shadows, so that not every square costs a picture of its own. */
const PARCEL = 3e6;

/**
 * Gives the graphics chip each building once, soon after it is built.
 * The camera only sends what is in view, so the next shadows, which need every building, would send all others in one frame. That froze the page in a city that opens at the edge of its map.
 */
export function sender(ink: THREE.Material) {
  const target = new THREE.WebGLRenderTarget(1, 1), camera = new THREE.OrthographicCamera();
  return {
    /** Every shape here must have gone through `letGo`: whatever the chip has already, the page keeps no copy of. */
    send(renderer: THREE.WebGLRenderer, all: THREE.BufferGeometry[]) {
      const fresh = all.filter(bytesOf);
      if (fresh.reduce((n, g) => n + bytesOf(g), 0) < PARCEL) return;
      const only = new THREE.Scene(), before = renderer.getRenderTarget();
      for (const g of fresh) { const m = new THREE.Mesh(g, ink); m.frustumCulled = false; only.add(m); }
      renderer.setRenderTarget(target);
      aside(renderer, () => renderer.render(only, camera));
      renderer.setRenderTarget(before);
    },
    dispose() { target.dispose(); },
  };
}
