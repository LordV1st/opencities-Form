import * as THREE from "three";

/** A shape of a tree up close, drawn at the spots of up to `most` trees at once. They are put in anew whenever the camera has moved: first `clear`, then `put` for each tree, then `send`. */
export function treesNear(g: THREE.InstancedBufferGeometry, paint: THREE.Material | THREE.Material[], most: number) {
  const [tree, ground] = [0, 1].map(() => new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute), m = new THREE.Mesh<THREE.InstancedBufferGeometry, THREE.Material | THREE.Material[]>(g, paint);
  g.setAttribute("aTree", tree); g.setAttribute("aGround", ground); g.instanceCount = 0;
  m.frustumCulled = false; m.visible = false; m.renderOrder = 11;
  return {
    g, m,
    clear() { g.instanceCount = 0; },
    /** Takes in tree `k` of a square. What is more than fits stays away. */
    put({ spots, under }: { spots: Float32Array; under: Float32Array }, k: number) {
      if (g.instanceCount >= most) return;
      const to = g.instanceCount++ * 4;
      for (let i = 0; i < 4; i++) { tree.array[to + i] = spots[k * 4 + i]; ground.array[to + i] = under[k * 4 + i]; }
    },
    send() {
      m.visible = g.instanceCount > 0;
      if (m.visible) for (const a of [tree, ground]) { a.clearUpdateRanges(); a.addUpdateRange(0, g.instanceCount * 4); a.needsUpdate = true; }
    },
  };
}
