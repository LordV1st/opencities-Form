export type Spot = readonly [x: number, y: number];
/** What two fingers mean, from where each one started and where it is now. Null until they have moved enough to tell. */
export function meaning([a0, b0]: readonly Spot[], [a, b]: readonly Spot[]): "tilt" | "pinch" | null {
  const ax = a[0] - a0[0], ay = a[1] - a0[1], bx = b[0] - b0[0], by = b[1] - b0[1], far = Math.hypot(ax, ay), near = Math.hypot(bx, by);
  // Both fingers moving up, or both down, tilt the view.
  if (Math.min(far, near) >= 5) return ay * by > 0 && Math.abs(ay) > Math.abs(ax) && Math.abs(by) > Math.abs(bx) ? "tilt" : "pinch";
  // One finger that stays put while the other moves is a pinch or a twist.
  return Math.max(far, near) >= 22 ? "pinch" : null;
}

/**
 * Keeps the tap of a finger for a moment, in case a second one follows close by. Two quick taps zoom, so neither of them may open what they touch.
 * `pause` is how long that takes, in milliseconds, and `near` how far apart they may be, in pixels.
 */
export function tapsOf(pause = 300, near = 40) {
  let first: { at: Spot; means: () => void; timer: ReturnType<typeof setTimeout> } | null = null;
  const take = () => { const tap = first; clearTimeout(tap?.timer); first = null; return tap; };
  return {
    /** A finger tapped at a spot. `means` does what the tap is for, unless a second one follows. */
    tap(at: Spot, means: () => void) { first = { at, means, timer: setTimeout(() => this.settle(), pause) }; },
    /** Whether a finger that comes down at a spot makes this the second tap. If it lands elsewhere, the first one counts right away. */
    second(at: Spot): boolean {
      const tap = take(), close = tap !== null && Math.hypot(at[0] - tap.at[0], at[1] - tap.at[1]) <= near;
      if (!close) tap?.means();
      return close;
    },
    /** The tap that waits counts right away. */
    settle() { take()?.means(); },
    /** Forgets it. */
    stop() { take(); },
  };
}
