/** A view of the map, as `goal` and `cam` in `view.ts` hold it. */
export type View = { angle: number; rise: number; distance: number; x: number; z: number };
const KEYS = ["angle", "rise", "distance", "x", "z"] as const;
/** How far ahead it looks, how long it watches at a time, and after how long without a picture the view counts as having stood still. In seconds. */
const SOON = 1, WATCH = 0.06, REST = 0.25;
/** People zoom by the same share again and again. */
const plain = (v: View, k: (typeof KEYS)[number]) => (k === "distance" ? Math.log(v[k]) : v[k]);

/** Says where the view will be in a second, for whatever comes into the picture and should still fit then. The view glides to a goal. A press of a button moves that goal once, while fingers and flights move it on and on. */
export function aheadOf() {
  const none = [0, 0, 0, 0, 0];
  let from: View | null = null, since = 0, last = 0, now = none, before = none;
  return {
    /** Comes with every picture, at so many seconds of any clock. */
    step(goal: View, clock: number) {
      if (!from || clock - last > REST) { now = before = none; from = { ...goal }; since = clock; }
      last = clock;
      const time = clock - since;
      if (time < WATCH) return;
      before = now;
      now = KEYS.map((k) => (plain(goal, k) - plain(from!, k)) / time);
      from = { ...goal }; since = clock;
    },
    /** The view in a second, or null when it is there already. */
    view(cam: View, goal: View): View | null {
      // Only what moved for two times in a row goes on moving.
      const [angle, rise, distance, x, z] = KEYS.map((k, i) => plain(goal, k) + (now[i] * before[i] > 0 ? Math.sign(now[i]) * Math.min(Math.abs(now[i]), Math.abs(before[i])) * SOON : 0));
      const to = { angle, rise: Math.min(1.5, Math.max(0.05, rise)), distance: Math.exp(distance), x, z };
      return Math.hypot(to.x - cam.x, to.z - cam.z, to.distance - cam.distance) < cam.distance * 0.004 && Math.abs(to.angle - cam.angle) + Math.abs(to.rise - cam.rise) < 0.004 ? null : to;
    },
  };
}
