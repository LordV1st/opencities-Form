import * as THREE from "three";
import { holds, sides, type Solid } from "./pick.ts";

/** An arrow of length 1. */
export type Arrow = readonly [east: number, north: number, up: number];
/** Someone holds up their phone like a window: `ahead` is where its back points, and `up` the way to the upper edge of the picture. */
export type Pane = { ahead: Arrow; up: Arrow };

/** Both arrows as the scene counts them, and how a camera is turned that looks there. */
export function windowOf(pane: Pane) {
  const [ahead, up] = [pane.ahead, pane.up].map(([east, north, high]) => new THREE.Vector3(east, high, -north));
  return { ahead, up, turn: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(), ahead, up)) };
}
/** Straight up or down there is no way ahead any more, so nobody looks quite that far. */
const STEEPEST = (89 * Math.PI) / 180;
/** How a camera is turned that looks from the seat of an aircraft to the `town`, and from there by `yaw` to the left and by `pitch` up, in radians. The horizon stays level. `pitch` comes back as far as someone can lean, so that a drag beyond that isn't kept. */
export function seatOf(eye: THREE.Vector3, town: THREE.Vector3, yaw: number, pitch: number) {
  const x = town.x - eye.x, z = town.z - eye.z, down = Math.atan2(town.y - eye.y, Math.hypot(x, z)), rise = Math.max(-STEEPEST, Math.min(STEEPEST, down + pitch));
  return { turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(rise, Math.atan2(-x, -z) + yaw, 0, "YXZ")), pitch: rise - down };
}
/** Which part of the way the view goes in one step. The hand trembles and the needle jumps, so it glides after them. */
export const steady = (dt: number) => 1 - Math.exp(-dt * 14);

/** The heights over the ground that people can look out from, in meters: from their own eyes to where the whole town lies below them. */
export const LOWEST = 1.7, HIGHEST = 400;
/** Lower than this, someone stands between the houses and not over them. */
export const AMONG = 10;
/** How far they stay above a roof and beside a wall, and how far away from the spot they may stand, because a phone is often some meters off. */
const ABOVE = 3, BESIDE = 1.5, AWAY = 25;

/** What a spot has for someone who looks out from there: the height that clears the `roof` over it, and the closest spot `beside` that house, or null without one. Both count for every height. */
export function standAt(x: number, z: number, walls: Solid[], topOf: (s: Solid) => number) {
  const far = AWAY + BESIDE, close = walls.filter(({ box: { min, max } }) => x > min.x - far && x < max.x + far && z > min.z - far && z < max.z + far);
  const under = (x: number, z: number) => close.filter((s) => holds(s.ring, x, -z)), here = under(x, z);
  // To the closest wall, and then a step out of the house.
  const ways = here.flatMap(({ ring }) => sides(ring, x, -z)).filter((s) => s.far < AWAY).sort((a, b) => a.far - b.far).map((s) => { const on = 1 + BESIDE / (s.far || 1); return { x: x + (s.x - x) * on, z: z + (-s.y - z) * on }; });
  return { roof: Math.max(-Infinity, ...here.map((s) => topOf(s) + ABOVE)), beside: ways.find((w) => !under(w.x, w.z).length) ?? null };
}
/** The height that is `by` times as high. Whoever is `over` a roof goes up from there, and down beside the house, because nobody looks out of a house. */
export function climbed(high: number, by = 1, over = high) {
  const roof = over > high + 1;
  return Math.max(LOWEST, Math.min(roof && by < 1 ? AMONG - 1 : HIGHEST, (roof && by > 1 ? over : high) * by));
}
