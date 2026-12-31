/** What wheels find at a spot: how high it is, how much it rises toward the east and the south, and whether it is hard, such as asphalt, or loose, such as grass. */
export type Under = { high: number; east: number; south: number; hard: boolean };
export type Feel = (x: number, y: number, z: number, into: Under) => Under;

/** How many spots are kept, and by how much someone has to be higher or lower, as over and under a bridge, before one is asked again. */
const KEPT = 40_000, APART = 1.2, SPAN = 65536;

/**
 * The ground under small wheels, as flat triangles between spots that are `size` meters apart. So a curb becomes a short ramp.
 * Each spot is asked for only once, because wheels want to know hundreds of times for every picture, and looking for roofs and bridges takes long.
 */
export function groundUnder(floor: (x: number, y: number, z: number) => number, hard: (x: number, z: number) => boolean, size = 0.25): Feel {
  const kept = new Map<number, { high: number; hard: boolean; from: number }>();
  const spot = (i: number, j: number, y: number) => {
    const key = (i + SPAN / 2) * SPAN + j + SPAN / 2, had = kept.get(key);
    if (had && Math.abs(had.from - y) < APART) return had;
    const x = i * size, z = j * size, now = { high: floor(x, y, z), hard: hard(x, z), from: y };
    if (kept.size > KEPT) kept.clear();
    kept.set(key, now);
    return now;
  };
  return (x, y, z, into) => {
    const i = Math.floor(x / size), j = Math.floor(z / size), u = x / size - i, v = z / size - j, b = spot(i + 1, j, y), c = spot(i, j + 1, y), first = u + v <= 1, a = first ? spot(i, j, y) : spot(i + 1, j + 1, y);
    const east = first ? b.high - a.high : a.high - c.high, south = first ? c.high - a.high : a.high - b.high;
    into.high = first ? a.high + east * u + south * v : a.high - east * (1 - u) - south * (1 - v);
    into.east = east / size; into.south = south / size; into.hard = a.hard;
    return into;
  };
}
