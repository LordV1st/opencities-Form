import type { Ground } from "./hills.ts";

/** One step of a flight: its middle, which way it runs, its size and how high its top lies, in meters. Across its way it is `wide`, and along it `deep`. */
export type Tread = { x: number; z: number; turn: number; wide: number; deep: number; top: number };
/** How high one step is, how deep it is at least, and how often the ground under a flight is looked at, in meters. */
const RISER = 0.165, DEEP = 0.27, EVERY = 0.25;
/** A flight that climbs less than this lies flat on the ground that the map knows, so it isn't drawn. */
const CLIMB = 0.3;
/** A step reaches this far under the next one, so that no gap shows between them. */
const UNDER = 0.03;

/** The steps along a line, which climb with the ground. One begins wherever the ground has risen by one more riser, so steep parts have more of them, and a level part is a landing. The ground never shows through, because the top of a step is as high as the ground at its upper end. */
export function flightOf(line: [x: number, z: number][], wide: number, ground: Ground): Tread[] {
  const at = [0];
  for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const long = at[at.length - 1], n = Math.max(1, Math.ceil(long / EVERY)), spot = (s: number): [x: number, z: number] => { let i = 1; while (i < line.length - 1 && at[i] < s) i++; const t = Math.min(1, (s - at[i - 1]) / (at[i] - at[i - 1] || 1)); return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t]; };
  // Beside a slope, one end of a step lies deeper in the ground than the other, so the higher one counts.
  const heights = Array.from({ length: n + 1 }, (_, i) => { const s = (long * i) / n, [x, z] = spot(s), [ax, az] = spot(Math.max(0, s - 0.1)), [bx, bz] = spot(Math.min(long, s + 0.1)), l = Math.hypot(bx - ax, bz - az) || 1, [rx, rz] = [((bz - az) / l) * wide * 0.5, ((ax - bx) / l) * wide * 0.5]; return Math.max(ground(x - rx, z - rz), ground(x, z), ground(x + rx, z + rz)); });
  // Over a bank or through a hollow, each side is a flight of its own, or one of them would hang in the air.
  const [low, high] = [Math.min(heights[0], heights[n]), Math.max(heights[0], heights[n])], turn = heights.findIndex((h) => (h === Math.max(...heights) && h - high >= CLIMB) || (h === Math.min(...heights) && low - h >= CLIMB));
  if (turn > 0) { const s = (long * turn) / n, k = at.findIndex((a) => a >= s), mid = spot(s); return [...flightOf([...line.slice(0, k), mid], wide, ground), ...flightOf([mid, ...line.slice(at[k] > s ? k : k + 1)], wide, ground)]; }
  if (heights[0] - heights[n] >= CLIMB) return flightOf([...line].reverse(), wide, ground);
  // Steps never go down again on their way up, so a dip in the ground is filled.
  for (let i = 1; i <= n; i++) heights[i] = Math.max(heights[i], heights[i - 1]);
  const rise = heights[n] - heights[0], count = Math.min(Math.round(rise / RISER), Math.floor(long / DEEP)), out: Tread[] = [];
  if (rise < CLIMB || count < 1) return out;
  for (let k = 1, i = 1, from = 0; k <= count; k++) {
    const top = heights[0] + (rise * k) / count;
    while (i < n && heights[i] < top) i++;
    const to = k === count ? long : Math.max(from, ((i - 1 + Math.min(1, (top - heights[i - 1]) / (heights[i] - heights[i - 1] || 1))) * long) / n);
    // A long step over a bend is drawn in one piece for each side of it.
    const cuts = [from, ...at.filter((s) => s > from + 0.05 && s < to - 0.05), to];
    for (let c = 1; c < cuts.length; c++) {
      const [s, t] = [cuts[c - 1], Math.min(long, cuts[c] + UNDER)], [[ax, az], [bx, bz]] = [spot(s), spot(t)], deep = Math.hypot(bx - ax, bz - az);
      if (deep > 0.01) out.push({ x: (ax + bx) / 2, z: (az + bz) / 2, turn: Math.atan2(bx - ax, bz - az), wide, deep, top });
    }
    from = to;
  }
  return out;
}
