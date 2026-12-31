import * as THREE from "three";
import { ball, free, rod, shapesOf } from "../shapes.ts";
import type { Gear } from "./index.ts";
import { poseOf } from "./pose.ts";

const BLACK = 0x232428, GRAY = 0x6d7178, STEEL = 0xc7cbd0, GREEN = 0x57c26b;

/** The remote control of a small car, held in front of the belly with both hands. */
export function remoteOf(body: THREE.Object3D): Gear {
  const pose = poseOf(body, (aim, side) => side((name, s) => {
    aim(`${name}Arm`, `${name}ForeArm`, s * 0.2, -1, 0.12);
    aim(`${name}ForeArm`, `${name}Hand`, -s * 0.36, 0.12, 0.9);
  }));
  const shapes = shapesOf(), V = THREE.Vector3;
  shapes.add(new THREE.BoxGeometry(0.17, 0.045, 0.1), BLACK);
  shapes.add(new THREE.BoxGeometry(0.1, 0.012, 0.03).translate(0, 0.024, 0.022), GRAY);
  for (const s of [1, -1]) {
    shapes.add(ball(0.03, 0.028, 0.045, s * 0.08, -0.008, -0.01, 10), BLACK);
    shapes.add(rod(new V(s * 0.048, 0.02, -0.018), new V(s * 0.048, 0.05, -0.018), 0.004), STEEL);
    shapes.add(ball(0.009, 0.007, 0.009, s * 0.048, 0.052, -0.018, 8), GRAY);
  }
  shapes.add(rod(new V(0, 0.01, 0.045), new V(0, 0.11, 0.17), 0.0035), STEEL);
  shapes.add(ball(0.005, 0.005, 0.005, 0, 0.026, -0.03, 6), GREEN);
  const holder = new THREE.Group(), hands = ["LeftHand", "RightHand"].map((n) => body.getObjectByName(n)), spot = new V(), middle = new V();
  holder.add(shapes.mesh(12));
  // It lies a bit tilted, so that whoever holds it sees the sticks.
  holder.rotation.x = 0.35;
  holder.visible = false;
  body.add(holder);
  return {
    before: pose.before,
    after(open, worn) {
      // Only the arms hold it. Whoever stands there still breathes and shifts their weight.
      pose.after(open, /(Shoulder|Arm|ForeArm|Hand)/, worn);
      holder.visible = worn > 0.02;
      holder.scale.setScalar(Math.max(0.01, worn));
      middle.set(0, 0, 0);
      for (const h of hands) if (h) middle.add(body.worldToLocal(h.getWorldPosition(spot)));
      holder.position.copy(middle.divideScalar(2)).add(spot.set(0, 0.035, 0.075));
    },
    nozzles() {},
    dispose() { holder.removeFromParent(); free(holder); },
  };
}
