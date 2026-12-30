import * as THREE from "three";
import { eachGround } from "./hills.ts";

/** What a coat needs to lie on the ground without flickering, also from far away, where a few centimeters are too thin to tell the two apart. */
export const COAT = { side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8 } as const;

/** The ground as `buildHills` draws it. `below` is what lies in its openings, if there are any. */
export type Coated = { mesh: THREE.Object3D; material: THREE.ShaderMaterial; below?: THREE.Mesh | null };

/** Lays coats over the ground, for what is drawn on it and has no shape of its own, such as water after heavy rain or a color for every spot. The first of `paints` is drawn first. */
export function coatsOver({ mesh, material, below }: Coated, paints: THREE.ShaderMaterial[], order: number, /** Only on patches that reach into this box, if there is one. */ within?: THREE.Box3) {
  // Where the ground is cut open, a coat ends as the ground does and lies on the floor of the opening instead. There it must not end, so it has a paint of its own that shares every number and picture.
  const floors = below ? paints.map((paint) => Object.assign(paint.clone(), { uniforms: paint.uniforms })) : [];
  if (below) for (const paint of paints) {
    const { defines: { PITS, PIT_BOXES }, uniforms: { uPit, uPitBox, uPitEnd } } = material;
    paint.defines = { ...paint.defines, PITS, PIT_BOXES }; Object.assign(paint.uniforms, { uPit, uPitBox, uPitEnd });
  }
  // The patches of finer ground take their material as a list.
  const group = new THREE.Group(), lists = paints.map((paint) => [paint]);
  group.matrixAutoUpdate = false;
  return {
    group,
    /** Takes on the shapes that the ground has right now. They change when someone comes closer. */
    dress() {
      let many = 0;
      const lay = (o: THREE.Mesh, own: (i: number) => THREE.Material | THREE.Material[]) => paints.forEach((paint, i) => {
        let coat = group.children[many++] as THREE.Mesh | undefined;
        if (!coat) { coat = new THREE.Mesh(o.geometry, paint); coat.matrixAutoUpdate = false; coat.renderOrder = order + i * 0.001; group.add(coat); }
        coat.geometry = o.geometry; coat.material = own(i); coat.visible = o.visible; coat.frustumCulled = o.frustumCulled;
      });
      if (below) { lay(below, (i) => floors[i]); floors.forEach((floor, i) => { floor.visible = paints[i].visible; }); }
      eachGround(mesh, material, (o, list) => {
        if (within) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); if (!within.intersectsBox(o.geometry.boundingBox!)) return; }
        lay(o, (i) => (list ? lists[i] : paints[i]));
      });
      while (group.children.length > many) group.remove(group.children[group.children.length - 1]);
    },
    /** Takes the coats off the ground and forgets their paints, but not the pictures in them. */
    dispose() { group.removeFromParent(); for (const paint of [...paints, ...floors]) paint.dispose(); },
  };
}
