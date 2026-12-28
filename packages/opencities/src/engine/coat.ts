import * as THREE from "three";
import { eachGround } from "./hills.ts";

/** What a coat needs to lie on the ground without flickering, also from far away, where a few centimeters are too thin to tell the two apart. */
export const COAT = { side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8 } as const;

/** Lays coats over the ground, for what is drawn on it and has no shape of its own, such as water after heavy rain or a color for every spot. The first of `paints` is drawn first. */
export function coatsOver(terrain: { mesh: THREE.Object3D; material: THREE.Material }, paints: THREE.Material[], order: number) {
  // The patches of finer ground take their material as a list.
  const group = new THREE.Group(), lists = paints.map((paint) => [paint]);
  group.matrixAutoUpdate = false;
  return {
    group,
    /** Takes on the shapes that the ground has right now. They change when someone comes closer. */
    dress() {
      let many = 0;
      eachGround(terrain.mesh, terrain.material, (o, list) => paints.forEach((paint, i) => {
        let coat = group.children[many++] as THREE.Mesh | undefined;
        if (!coat) { coat = new THREE.Mesh(o.geometry, paint); coat.matrixAutoUpdate = false; coat.renderOrder = order + i * 0.001; group.add(coat); }
        coat.geometry = o.geometry; coat.material = list ? lists[i] : paint; coat.visible = o.visible; coat.frustumCulled = o.frustumCulled;
      }));
      while (group.children.length > many) group.remove(group.children[group.children.length - 1]);
    },
  };
}
