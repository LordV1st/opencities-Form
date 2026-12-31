/** The ground at a spot: how high it is, and how much it rises toward the east and the south. */
export type Under = { high: number; east: number; south: number };
export type Ground = ReturnType<typeof groundUnder>;

/** How many spots are kept, and by how much someone has to be higher or lower, as over and under a bridge, before one is asked again. */
const KEPT = 40_000, APART = 1.2, SPAN = 65536;

/**
 * The ground under small wheels, as flat triangles between spots that are `size` meters apart. So a curb becomes a short ramp.
 * Each spot is asked for only once, because wheels want to know hundreds of times for every picture, and looking for roofs, bridges and lawns takes long.
 */
export function groundUnder(floor: (x: number, y: number, z: number) => number, firm: (x: number, z: number) => boolean, size = 0.25) {
  type Spot = { high: number; from: number; hard?: boolean };
  const kept = new Map<number, Spot>(), found: Under = { high: 0, east: 0, south: 0 };
  const spot = (i: number, j: number, y: number): Spot => {
    const key = (i + SPAN / 2) * SPAN + j + SPAN / 2, had = kept.get(key);
    if (had && Math.abs(had.from - y) < APART) return had;
    const now: Spot = { high: floor(i * size, y, j * size), from: y };
    if (kept.size > KEPT) kept.clear();
    kept.set(key, now);
    return now;
  };
  return {
    size,
    /** How high the spot is that lies so many sizes east and south of the center. */
    spot: (i: number, j: number, y: number) => spot(i, j, y).high,
    /** Every answer comes in the same object, so read it before you ask again. */
    under(x: number, y: number, z: number) {
      const i = Math.floor(x / size), j = Math.floor(z / size), u = x / size - i, v = z / size - j, b = spot(i + 1, j, y).high, c = spot(i, j + 1, y).high, first = u + v <= 1, a = spot(first ? i : i + 1, first ? j : j + 1, y).high;
      const east = first ? b - a : a - c, south = first ? c - a : a - b;
      found.high = first ? a + east * u + south * v : a - east * (1 - u) - south * (1 - v);
      found.east = east / size; found.south = south / size;
      return found;
    },
    /** Whether it is hard, such as asphalt, or loose, such as grass. */
    hard(x: number, y: number, z: number) { const i = Math.round(x / size), j = Math.round(z / size), s = spot(i, j, y); return (s.hard ??= firm(i * size, j * size)); },
  };
}

/** What someone can stand on and bump into, as `worldOf` in collide.ts has it. */
export type World = { floor(x: number, y: number, z: number): number; push(p: { x: number; y: number; z: number }, radius: number, tall: number): boolean };
/** How far from someone the car is put down, and how close it may stay where something is in the way. */
const AHEAD = 1.3, CLOSE = 0.9;
/** Where it goes: in front of them, or else more and more to the side, and at last behind them. In radians. */
const SIDES = [0, 0.7, -0.7, 1.5, -1.5, 2.3, -2.3, Math.PI];

/** Where someone who looks that way puts the car down, and which way it looks. */
export function spotBefore(world: World, at: { x: number; y: number; z: number }, turn: number) {
  let spot = { x: at.x, y: at.y, z: at.z, facing: turn };
  for (const side of SIDES) {
    const facing = turn + side, east = Math.sin(facing) * 0.1, south = Math.cos(facing) * 0.1;
    spot = { x: at.x, y: at.y, z: at.z, facing };
    // In small steps, so that it never comes to the other side of a wall.
    for (let far = 0.1; far < AHEAD + 0.01; far += 0.1) { spot.x += east; spot.z += south; world.push(spot, 0.4, 0.3); spot.y = world.floor(spot.x, spot.y, spot.z); }
    if (Math.hypot(spot.x - at.x, spot.z - at.z) > CLOSE) break;
  }
  return spot;
}
