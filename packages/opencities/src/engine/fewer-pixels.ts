import { Quaternion, Vector3, type Camera } from "three";

/** How fast the picture has to move to count as moving, and to go on counting: radians a second, as seen from the camera. */
const STARTS = 0.02, GOES_ON = 0.01;
/** For how many milliseconds the view stands still before every pixel is drawn again. */
const SETTLED = 300;
/** A picture that comes more milliseconds after the last one than `LATE` jerks. After more than `STUCK` something was loading, which has nothing to do with pixels. */
const LATE = 20, STUCK = 200;
/** How many pictures it takes to judge, how many of them may be late, and how many right after a change don't count. */
const MANY = 15, FEW = 2, FRESH = 2;
/** Fewer pixels have to make pictures come this much faster, or they aren't worth it. Otherwise the page or the screen sets the pace. */
const WORTH = 0.9;
/** After how many milliseconds it judges again, because another view may be easier to draw. Every time that fewer pixels help again, it waits twice as long, because judging takes half a second of slow pictures. */
const AGAIN = 60_000;

/**
 * Says how many pixels to draw for one of the page's. While the view stands still, it is always all of them. While it moves, it is half as many each way, but only on a device that is too slow for all of them, and only if that helps.
 * It hears about every picture: the camera, how far away the things are that people look at, the time in milliseconds and how many pixels there are at most. With `always`, it doesn't judge and gives fewer on every device, to look at them.
 */
export function pixelsOf(always = false) {
  const position = new Vector3(), rotation = new Quaternion();
  let last = -Infinity, quick = false, until = -Infinity;
  /** `all` until pictures come too late, then `trying` fewer pixels, and `fewer` once that has helped. */
  let state: "all" | "trying" | "fewer" = always ? "fewer" : "all", next = -Infinity, pause = AGAIN;
  /** Pictures since a change that didn't count and that did, how many of those were late, how long they took, and how long as many took with all pixels. */
  let fresh = 0, seen = 0, late = 0, sum = 0, slow = 0;
  const change = (to: typeof state) => { state = to; fresh = seen = late = sum = 0; };
  const judge = (gap: number, now: number) => {
    if (always || gap > STUCK || fresh++ < FRESH) return;
    seen++; sum += gap; if (gap > LATE) late++;
    if (seen < MANY) return;
    if (state === "all" && late > FEW && now >= next) { slow = sum; change("trying"); }
    else if (state === "trying") {
      const helps = sum < slow * WORTH;
      if (!helps) pause = AGAIN;
      next = now + pause; pause *= 2;
      change(helps ? "fewer" : "all");
    }
    else seen = late = sum = 0;
  };
  return (camera: Camera, away: number, now: number, full: number) => {
    const gap = now - last, moved = position.distanceTo(camera.position) / away + rotation.angleTo(camera.quaternion), was = now < until;
    last = now; position.copy(camera.position); rotation.copy(camera.quaternion);
    // A jump to another spot moves only one picture.
    const fast = moved * 1000 > (was ? GOES_ON : STARTS) * gap;
    if (fast && (was || quick)) until = now + SETTLED;
    quick = fast;
    const moves = now < until;
    if (moves) judge(gap, now);
    else { fresh = 0; if (!always && state === "fewer" && now >= next) change("all"); }
    return moves && state !== "all" ? Math.min(full, Math.max(0.75, full / 2)) : full;
  };
}
