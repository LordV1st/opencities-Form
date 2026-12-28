/** A way that trains take over the map. `long` is its length in meters, and `stops` holds how far along each stop is, how many seconds trains wait there, and on which side their doors open: 1 for the left and -1 for the right. On a way that `starts` or `ends` at a buffer, trains stand there first or last. Everywhere else they come from past the edge of the map. */
export type Way = { long: number; stops: [at: number, wait: number, side?: 1 | -1][]; speed?: number; starts?: boolean; ends?: boolean };
/** Meters per second that a train gains or loses in each second. */
const GAIN = 0.7;
/** How many seconds the doors take to open or close. */
const DOORS = 2;

/** Where the front of a train is, by the seconds since it set out. It slows down for every stop, waits there with its middle at the platform's, and speeds up again. */
export function timeline(way: Way, train: number, speed: number) {
  const legs: { from: number; start: number; long: number; top: number; up: number; down: number; time: number }[] = [], first = way.starts ? train : 0, last = way.ends ? way.long : way.long + train, most = Math.min(speed, way.speed ?? speed);
  let at = first, clock = 0, standing = Boolean(way.starts);
  const run = (to: number, stops: boolean) => {
    const long = to - at;
    if (long <= 0) return;
    // On a short leg a train never reaches its full speed.
    const ends = Number(standing) + Number(stops), top = ends ? Math.min(most, Math.sqrt((2 * GAIN * long) / ends)) : most, up = standing ? top / GAIN : 0, down = stops ? top / GAIN : 0, time = up + down + (long - (top * (up + down)) / 2) / top;
    legs.push({ from: at, start: clock, long, top, up, down, time });
    at = to; clock += time; standing = stops;
  };
  const stands: { from: number; to: number; side: number }[] = [], leaves: number[] = [];
  for (const [stop, wait, side = 0] of way.stops) { run(Math.min(stop + train / 2, way.long), true); if (side) stands.push({ from: clock + 1, to: clock + wait - 2, side }); clock += wait; leaves.push(clock); }
  if (last > at) run(last, Boolean(way.ends));
  return {
    total: clock,
    /** When it leaves each stop. */
    leaves,
    /** How far the doors are open: 1 for all of those on the left, -1 for all on the right, and 0 while they are closed. */
    doors(t: number) { const s = stands.find((q) => t > q.from && t < q.to); return s ? s.side * Math.min(1, (t - s.from) / DOORS, (s.to - t) / DOORS) : 0; },
    at(t: number) {
      let leg = legs[0];
      if (!leg || t <= 0) return first;
      for (const l of legs) { if (l.start > t) break; leg = l; }
      const s = Math.min(t - leg.start, leg.time), left = leg.time - s;
      if (s < leg.up) return leg.from + (GAIN * s * s) / 2;
      if (left < leg.down) return leg.from + leg.long - (GAIN * left * left) / 2;
      return leg.from + (leg.top * leg.up) / 2 + leg.top * (s - leg.up);
    },
  };
}
