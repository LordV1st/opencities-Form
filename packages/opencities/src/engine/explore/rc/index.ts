import * as THREE from "three";
import type { buildLight } from "../../light.ts";
import { reflectionsOf } from "../car.ts";
import { swing } from "../../here.ts";
import { jetsOf } from "../jets.ts";
import type { Skin } from "../streets.ts";
import { groundUnder, spotBefore, type World } from "./ground.ts";
import { BUILD, LOW, physicsOf } from "./physics.ts";
import { shadeOf } from "./shade.ts";
import { lookOf } from "./shapes.ts";

export type Setting = {
  renderer: THREE.WebGLRenderer; light: ReturnType<typeof buildLight>["uniforms"]; skin: Skin; world: World;
  /** Whether the ground at a spot is a street or a path. */
  hard: (x: number, z: number) => boolean;
  /** Meters between two spots of the ground, as they are drawn. */
  size?: number; reach: number;
};
export type Rc = ReturnType<typeof rcOf>;

/** The front and the back of the car as round posts, to bump into things: how far from its middle, and how wide. */
const ENDS = [0.17, -0.17], ROUND = 0.13, TALL = 0.2;
/** Where someone stands who drives it, and which way they look. */
type Stand = { at: THREE.Vector3; turn: number };
/** How many puffs of dust there can be at once. */
const PUFFS = 160;
/** How long it lies on its roof before it is put back on its wheels, in seconds. */
const LIES = 1.6;

/** A small car with a remote control, driven by its own physics. It stays in the city's scene, and `group` holds all of it. */
export function rcOf({ renderer, light, skin, world, hard, size, reach }: Setting) {
  const ground = groundUnder(world.floor, hard, size), car = physicsOf(ground), env = reflectionsOf(renderer, light), look = lookOf(env.map), shade = shadeOf(skin, ground), dust = jetsOf(renderer, light.uNight, [0.6, 0.54, 0.43], PUFFS);
  const group = new THREE.Group(), stands: Stand = { at: new THREE.Vector3(), turn: 0 }, post = new THREE.Vector3(), puff = new THREE.Vector3(), was = new THREE.Vector3(), pull = new THREE.Vector3(), back = new THREE.Quaternion(), bend = new THREE.Vector2(), sway = new THREE.Vector2();
  let start = { x: 0, y: 0, z: 0, facing: 0 }, lies = 0, high = 0, /** How high the view looks, which follows without shaking. */ seen = 0, facing = 0, owed = 0, /** Nobody has given gas yet, so it waits where it was put, on a slope too. */ waits = true;
  group.add(look.group, shade.mesh, dust.points);
  const drawn = (dt: number) => {
    const { at, turn, wheels, ahead } = car;
    look.group.position.copy(at); look.group.quaternion.copy(turn);
    look.move(wheels, car.steered);
    look.group.updateMatrixWorld(true);
    // On its roof or straight up it looks nowhere, so the last way counts.
    if (Math.hypot(ahead.x, ahead.z) > 0.4 && car.up.y > 0.1) facing = Math.atan2(ahead.x, ahead.z);
    high = Math.max(0, at.y - ground.under(at.x, at.y, at.z).high - BUILD.middle);
    shade.lay(look.group, high);
    // The antenna is a thin spring that lags behind whatever the car does.
    if (dt > 0) {
      pull.copy(car.speed).sub(was).divideScalar(dt).applyQuaternion(back.copy(turn).invert()); was.copy(car.speed);
      for (let left = Math.min(dt, 0.1); left > 0; left -= 0.008) { const h = Math.min(left, 0.008); sway.x += (-pull.z * 9 - bend.x * 900 - sway.x * 9) * h; sway.y += (pull.x * 9 - bend.y * 900 - sway.y * 9) * h; bend.addScaledVector(sway, h); bend.clampScalar(-0.5, 0.5); }
      look.whip.rotation.set(bend.x, 0, bend.y);
    }
  };
  const put = (x: number, y: number, z: number, way: number) => { car.put(x, y, z, way); waits = true; lies = 0; facing = way; was.set(0, 0, 0); drawn(0); }, home = () => { put(start.x, start.y, start.z, start.facing); seen = car.at.y; };
  return {
    group, at: car.at, stands,
    /** Puts it on the ground in front of someone, the way they look. It also comes back to there. */
    place(at: THREE.Vector3, turn: number) {
      stands.at.copy(at); stands.turn = turn;
      start = spotBefore(world, at, turn);
      home();
    },
    /** Back on its wheels, right where it is, or back to where it started. */
    upright() { put(car.at.x, car.at.y, car.at.z, facing); }, home,
    /** Which way it looks over the ground, from 0 for south, growing toward the east. */
    facing: () => facing, pace: car.pace, flown: () => !car.touching,
    /** Where a view from behind looks, from how many meters away, and how close it may come. */
    look: (into: THREE.Vector3) => into.set(car.at.x, seen + 0.14, car.at.z), far: () => 1.7 + Math.min(10, Math.abs(car.pace())) * 0.07, closest: 1.2,
    /** One picture later. `gas` and `steer` go from -1 to 1. */
    step(dt: number, gas: number, steer: number) {
      const { at, speed, ahead, wheels } = car;
      if (gas) waits = false;
      car.step(dt, gas, steer, waits);
      if (!car.sound()) home();
      for (const o of ENDS) {
        post.set(at.x + ahead.x * o, at.y - BUILD.middle, at.z + ahead.z * o);
        const { x, z } = post;
        if (!world.push(post, ROUND, TALL)) continue;
        const dx = post.x - x, dz = post.z - z, by = Math.hypot(dx, dz);
        if (by > 1e-5) car.knock(x - at.x, z - at.z, dx / by, dz / by, by);
      }
      at.x = THREE.MathUtils.clamp(at.x, -reach, reach); at.z = THREE.MathUtils.clamp(at.z, -reach, reach);
      lies = car.lies() ? lies + dt : 0;
      if (lies > LIES) put(at.x, at.y, at.z, facing);
      drawn(dt);
      env.step(dt, look.materials);
      // Wheels that slide throw up dust, much more of it from grass than from asphalt.
      dust.follow(at, dt);
      const loose = wheels.reduce((n, w) => n + (w.load > 0 ? Math.min(3, w.slides + (w.hard ? 0 : Math.abs(speed.dot(ahead)) * 0.12)) * (w.hard ? 0.12 : 1) : 0), 0);
      owed = Math.min(4, owed + loose * dt * 14);
      for (; owed >= 1; owed--) {
        const w = wheels[Math.floor(Math.random() * 4)];
        look.group.localToWorld(puff.set(w.x, LOW - 0.06, w.z));
        dust.puff(puff, pull.copy(ahead).multiplyScalar(-Math.sign(w.speed || 1)).setY(0.7).normalize(), 0.1, 0.8);
      }
      dust.step(dt, at, high + BUILD.middle + 0.13);
      // Whoever drives it looks after it.
      seen += (at.y - seen) * Math.min(1, dt * 9);
      const dx = at.x - stands.at.x, dz = at.z - stands.at.z;
      if (Math.hypot(dx, dz) > 0.8) stands.turn += swing(stands.turn, Math.atan2(dx, dz)) * Math.min(1, dt * 2.5);
    },
    dispose() { group.removeFromParent(); look.dispose(); shade.dispose(); dust.dispose(); env.dispose(); },
  };
}
