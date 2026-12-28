import * as THREE from "three";
import { BONES } from "../people-pose.ts";
import { CROWN, shadePaint, sheetFor } from "../people-shade.ts";
import { CASTS, COLUMNS, SPOTS, WIDE } from "../people-shaders.ts";
import type { Skin } from "./streets.ts";

/** The shadow that an avatar throws on the ground, drawn like those of the other people on the map. */
export function shadeOf(body: THREE.Object3D, { defines, uniforms }: Skin) {
  const row = new Float32Array(WIDE * 4), all = new THREE.DataTexture(row, WIDE, 1, THREE.RGBAFormat, THREE.FloatType), spot = new THREE.Vector3();
  const mesh = new THREE.Mesh(sheetFor(new THREE.BufferGeometry()).setAttribute("aWho", new THREE.Float32BufferAttribute([0, 0, 0, 0], 1)), shadePaint(defines, { ...uniforms, uPeople: { value: all } }));
  // Feet without toes end at the ankle.
  const bones = CASTS.map((j) => body.getObjectByName(BONES[j]) ?? body.getObjectByName(BONES[j].replace("ToeBase", "Foot")) ?? body);
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;
  return {
    mesh,
    /** Lays it on the ground at this height, around where the avatar is. `show` is how much of it is seen, from 0 to 1. */
    lay(at: THREE.Vector3, ground: number, size: number, show: number) {
      mesh.visible = show > 0.01;
      if (!mesh.visible) return;
      body.updateWorldMatrix(true, true);
      row.set([at.x, ground, at.z, 0, size, show], COLUMNS * 4);
      bones.forEach((b, i) => { spot.setFromMatrixPosition(b.matrixWorld); if (!i) spot.y += CROWN * size; spot.toArray(row, (SPOTS + i) * 4); });
      all.needsUpdate = true;
    },
    dispose() { mesh.geometry.dispose(); mesh.material.dispose(); all.dispose(); },
  };
}
