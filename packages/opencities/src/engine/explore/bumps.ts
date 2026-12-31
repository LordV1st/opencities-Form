/** `bumps.json`: how high the ground is drawn where a 3D model lays its own over the map, such as the waves of a pump track. The map's own ground has a height every 2 m only, and lies below them. */
export type BumpsFile = {
  source: string; license: string;
  /** Meters from one spot to the next. */
  step: number;
  /** Spots next to each other, from west to east: how many steps the first is east and south of the center, its height, and the changes from one to the next. A height is twice its centimeters above the map's zero, and 1 more where the ground is hard. */
  rows: number[][];
};
export type Bumps = ReturnType<typeof bumpsOf>;

const SPAN = 65536, keyOf = (i: number, j: number) => (i + SPAN / 2) * SPAN + j + SPAN / 2;

/** Reads the file. The ground is flat triangles between its spots, as it is drawn, so nothing sinks in or floats. Phones draw only every second spot, and `coarse` does the same. */
export function bumpsOf({ step, rows }: BumpsFile, coarse = false) {
  const all = new Map<number, number>(), every = coarse ? 2 : 1, size = step * every;
  for (const [east, south, ...changes] of rows) { let now = 0; changes.forEach((by, i) => all.set(keyOf(east + i, south), (now += by))); }
  const spot = (i: number, j: number) => all.get(keyOf(i * every, j * every));
  return {
    /** Meters from one spot to the next, as it is drawn. */
    size,
    /** How high it is above the map's zero, or minus infinity where the map's own ground is seen. */
    high(x: number, z: number) {
      const i = Math.floor(x / size + 1e-6), j = Math.floor(z / size + 1e-6), u = Math.max(0, x / size - i), v = Math.max(0, z / size - j), other = u + v > 1;
      let up = 0;
      for (const [di, dj, share] of other ? [[1, 1, u + v - 1], [1, 0, 1 - v], [0, 1, 1 - u]] : [[0, 0, 1 - u - v], [1, 0, u], [0, 1, v]]) {
        if (share < 1e-6) continue;
        const h = spot(i + di, j + dj);
        if (h === undefined) return -Infinity;
        up += ((h >> 1) / 100) * share;
      }
      return up;
    },
    /** Whether it is hard at a spot, such as asphalt, or undefined where the file says nothing. */
    hard(x: number, z: number) { const h = spot(Math.round(x / size), Math.round(z / size)); return h === undefined ? undefined : Boolean(h & 1); },
  };
}
