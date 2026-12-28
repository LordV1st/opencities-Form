import * as THREE from "three";
import { CASTS, COLUMNS, shadowFragment, shadowVertex, SPOTS, WIDE } from "../people-shaders.ts";
import type { Skin } from "./streets.ts";

/** The bones at the spots of `CASTS`: head, chest, hips, shoulders, elbows, wrists, knees, ankles and toes. */
const BONES = ["Head", "Spine", "Hips", ...["Arm", "ForeArm", "Hand", "Leg", "Foot", "ToeBase"].flatMap((b) => [`Left${b}`, `Right${b}`])];

/** The shadow that an avatar throws on the ground, drawn like those of the other people on the map. */
export function shadeOf(body: THREE.Object3D, { defines, uniforms }: Skin) {
  const row = new Float32Array(WIDE * 4), sheet = new THREE.DataTexture(row, WIDE, 1, THREE.RGBAFormat, THREE.FloatType), spot = new THREE.Vector3();
  const quad = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 0, 1, -1, 0, 1], 3)).setAttribute("aWho", new THREE.Float32BufferAttribute([0, 0, 0, 0], 1)).setIndex([0, 1, 2, 0, 2, 3]);
  const paint = new THREE.ShaderMaterial({ vertexShader: shadowVertex, fragmentShader: shadowFragment, defines, uniforms: { ...uniforms, uPeople: { value: sheet } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  // Feet without toes end at the ankle.
  const bones = BONES.map((name) => body.getObjectByName(name) ?? body.getObjectByName(name.replace("ToeBase", "Foot")) ?? body), mesh = new THREE.Mesh(quad, paint);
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
      // The first one is the head, whose middle is above its joint.
      bones.forEach((b, i) => { spot.setFromMatrixPosition(b.matrixWorld); if (!i) spot.y += 0.09 * size; row.set(spot.toArray(), (SPOTS + i) * 4); });
      sheet.needsUpdate = true;
    },
    dispose() { quad.dispose(); paint.dispose(); sheet.dispose(); },
  };
}
