/** Keeping the camera out of hillsides, roofs and the crowns of trees. */
import { backOf, type Crown, spanIn } from "../closer.ts";

type Spot = { x: number; y: number; z: number };

/** The least room under the camera, in meters. */
const ROOM = 0.5;

/**
 * Raises `eye` until the line from `aim` to it passes over what is under it, as `floor` tells, and keeps it about as far away as it was.
 * It gives back how near the camera may see, so what is just under or beside it isn't cut open.
 */
export function clearSight(aim: Spot, eye: Spot, floor: (x: number, z: number) => number, near: number) {
  const dx = eye.x - aim.x, dy = eye.y - aim.y, dz = eye.z - aim.z, far = Math.hypot(dx, dy, dz);
  let lift = 0;
  // Close to the person the line starts above their head, so the search begins a little way out.
  for (let i = 3; i <= 16; i++) {
    const t = i / 16, under = floor(aim.x + dx * t, aim.z + dz * t) + ROOM * t;
    lift = Math.max(lift, (under - aim.y - dy * t) / t);
  }
  if (lift > 0) {
    eye.y += lift;
    // Back to the same distance, along the same line, so a steep hill doesn't send the camera far away.
    const k = Math.min(1, far / Math.hypot(dx, eye.y - aim.y, dz));
    eye.x = aim.x + dx * k; eye.y = aim.y + (eye.y - aim.y) * k; eye.z = aim.z + dz * k;
  }
  eye.y = Math.max(eye.y, floor(eye.x, eye.z) + ROOM);
  // On a side slope the ground can be higher just beside the camera than under it.
  let room = eye.y - floor(eye.x, eye.z);
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) room = Math.min(room, eye.y - floor(eye.x + x, eye.z + z) + 0.4);
  return Math.max(0.3, Math.min(near, room * 0.7));
}

/** Meters of leaves that may lie between a person and the camera, how far in front of them it stays, and how low over the ground it may go to look from under a crown. */
const LEAVES = 0.6, GAP = 0.3, LOW = 0.7;
/** The steps in which the camera looks for a way under a crown, the most it turns for one, in radians, and how many meters of distance one radian is worth. */
const STEP = 0.05, MOST = 0.6, WORTH = 5;

/**
 * Where the camera behind someone sees them and not only leaves. It goes down and looks from under a crown, or comes closer when that isn't enough.
 * `yaw` and `down` say which way it looks, as the person turned it, and `far` how far away it would be. It gives back how much less it looks down, and how far away it can be.
 */
export function underLeaves(aim: Spot, yaw: number, down: number, far: number, crowns: readonly Crown[], floor: (x: number, z: number) => number) {
  let best = { duck: 0, far }, most = -Infinity, duck = 0, free: number;
  do {
    const back = backOf({ angle: yaw, rise: down - duck });
    free = far;
    // Again after each crown, because the camera that stays out of one can stand in another that it would have looked past.
    for (let last = Infinity; free < last; ) {
      last = free;
      for (const c of crowns) {
        const span = spanIn(aim, back, c);
        // Nothing helps someone whose own head is in the leaves.
        if (span && span[0] > 0 && span[0] < free && (span[1] > free || span[1] - span[0] > LEAVES)) free = span[0] - GAP;
      }
    }
    free = Math.max(0.15, free);
    if (duck && aim.y + back.y * free < floor(aim.x + back.x * free, aim.z + back.z * free) + LOW) break;
    if (free - duck * WORTH > most) { most = free - duck * WORTH; best = { duck, far: free }; }
    duck += STEP;
  } while (free < far && duck < MOST);
  return best;
}

/** The fastest that the camera comes closer because of leaves, in meters per second. */
const CALM = 9;

/**
 * How far away the camera is `dt` seconds later, on its way to `room`. It comes in quickly for `walls`, so that they never fill the view, and goes out slowly.
 * For leaves and what stands under them it comes gently: someone who runs out of a crown would see a jump, and leaves in front of them for a moment bother less.
 */
export function easeTo(away: number, room: number, walls: number, dt: number) {
  const wall = away > walls ? (away - walls) * Math.min(1, dt * 30) : 0, leaves = away > room ? Math.min(CALM * dt, (away - room) * Math.min(1, dt * 8)) : 0;
  return away > room ? away - Math.max(wall, leaves) : away + (room - away) * Math.min(1, dt * 3);
}
