import * as THREE from "three";
import { BONES } from "../people-pose.ts";
import { CROWN, shadePaint, sheetFor } from "../people-shade.ts";
import { CASTS, COLUMNS, SPOTS, WIDE } from "../people-shaders.ts";
import type { Skin } from "./streets.ts";

/** How high the ground is that someone stands on, at a spot near them. */
export type Floor = (x: number, z: number) => number;

/** How far the ground may be from an even slope, in meters, and how steep. Beyond that, as at the edge of a roof, a flat sheet can't lie on it. */
const EVEN = 0.06, STEEP = 0.5;

/** The shadow that an avatar throws on the ground, drawn like those of the other people on the map. */
export function shadeOf(body: THREE.Object3D, { defines, uniforms }: Skin) {
  const row = new Float32Array(WIDE * 4), all = new THREE.DataTexture(row, WIDE, 1, THREE.RGBAFormat, THREE.FloatType), spot = new THREE.Vector3(), sun: THREE.Vector3 = uniforms.uSun.value;
  /** How the ground rises where the shadow falls, to the east and south, or null where it is uneven. */
  const slope = ({ x, z }: THREE.Vector3, ground: number, tall: number, floor: Floor) => {
    // As far as `shadowVertex` reaches on flat ground.
    const k = 1 / Math.max(sun.y, 0.25), far = Math.max(1, Math.hypot(sun.x, sun.z) * k * tall), a = Math.atan2(-sun.x, -sun.z), [e, s] = [Math.sin(a), Math.cos(a)];
    const along = (floor(x + e * far, z + s * far) - ground) / far, across = floor(x + s / 2, z - e / 2) - floor(x - s / 2, z + e / 2), middle = floor(x + (e * far) / 2, z + (s * far) / 2) - ground - (along * far) / 2;
    return Math.max(Math.abs(along), Math.abs(across)) > STEEP || Math.abs(middle) > EVEN ? null : [e * along + s * across, s * along - e * across];
  };
  let even = 0, rise = [0, 0];
  const mesh = new THREE.Mesh(sheetFor(new THREE.BufferGeometry()).setAttribute("aWho", new THREE.Float32BufferAttribute([0, 0, 0, 0], 1)), shadePaint(defines, { ...uniforms, uPeople: { value: all } }));
  // Feet without toes end at the ankle.
  const bones = CASTS.map((j) => body.getObjectByName(BONES[j]) ?? body.getObjectByName(BONES[j].replace("ToeBase", "Foot")) ?? body);
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;
  return {
    mesh,
    /** Lays it on the ground at this height, around where the avatar is. `show` is how much of it should be seen, from 0 to 1. Gives how much is, because it fades where the ground is uneven. */
    lay(at: THREE.Vector3, ground: number, size: number, show: number, floor: Floor, dt: number) {
      const now = show > 0 ? slope(at, ground, 1.8 * size + at.y - ground, floor) : null;
      if (now) rise = now;
      even += (Number(Boolean(now)) - even) * Math.min(1, dt * 10);
      show *= even;
      mesh.visible = show > 0.01;
      if (!mesh.visible) return 0;
      body.updateWorldMatrix(true, true);
      row.set([at.x, ground, at.z, 0, size, show, ...rise], COLUMNS * 4);
      bones.forEach((b, i) => { spot.setFromMatrixPosition(b.matrixWorld); if (!i) spot.y += CROWN * size; spot.toArray(row, (SPOTS + i) * 4); });
      all.needsUpdate = true;
      return show;
    },
    dispose() { mesh.geometry.dispose(); mesh.material.dispose(); all.dispose(); },
  };
}
