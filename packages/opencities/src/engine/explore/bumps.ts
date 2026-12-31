/** `bumps.json`: how high the ground is drawn where a 3D model lays its own over the map, such as the waves of a pump track. The map's own ground has a height every 2 m only, and lies below them. */
export type BumpsFile = {
  source: string; license: string;
  /** Meters from one spot to the next. */
  step: number;
  /** Spots next to each other, from west to east: how many steps the first is east and south of the center, its height, and the changes from one to the next. A height is twice its centimeters above the map's zero, and 1 more where the ground is hard. */
  rows: number[][];
};
export type Bumps = ReturnType<typeof bumpsOf>;

/** Reads the file. The ground is flat triangles between its spots, as it is drawn, so nothing sinks in or floats. Phones draw only every second spot, and `coarse` does the same. */
export function bumpsOf({ step, rows }: BumpsFile, coarse = false) {
  const every = coarse ? 2 : 1, size = step * every, whole = (n: number) => n % every === 0;
  let west = Infinity, east = -Infinity, north = Infinity, south = -Infinity;
  for (const [x, z, ...changes] of rows) { west = Math.min(west, x); east = Math.max(east, x + changes.length - 1); north = Math.min(north, z); south = Math.max(south, z); }
  // Heights of half centimeters in a grid around all of them, and below 0 where there is none.
  const x0 = Math.floor(west / every), z0 = Math.floor(north / every), across = Math.floor(east / every) - x0 + 1, down = Math.floor(south / every) - z0 + 1, all = new Int32Array(across * down).fill(-1);
  for (const [x, z, ...changes] of rows) { let now = 0; changes.forEach((by, i) => { now += by; if (whole(z) && whole(x + i)) all[(z / every - z0) * across + (x + i) / every - x0] = now; }); }
  const spot = (i: number, j: number) => (i < x0 || j < z0 || i >= x0 + across || j >= z0 + down ? -1 : all[(j - z0) * across + i - x0]);
  /** A share of the height of one spot. */
  const part = (i: number, j: number, share: number) => { if (share < 1e-6) return 0; const h = spot(i, j); return h < 0 ? -Infinity : ((h >> 1) / 100) * share; };
  return {
    /** Meters from one spot to the next, as it is drawn. */
    size,
    /** How high it is above the map's zero, or minus infinity where the map's own ground is seen. */
    high(x: number, z: number) {
      const i = Math.floor(x / size + 1e-6), j = Math.floor(z / size + 1e-6), u = Math.max(0, x / size - i), v = Math.max(0, z / size - j);
      return u + v > 1 ? part(i + 1, j + 1, u + v - 1) + part(i + 1, j, 1 - v) + part(i, j + 1, 1 - u) : part(i, j, 1 - u - v) + part(i + 1, j, u) + part(i, j + 1, v);
    },
    /** Whether it is hard at a spot, such as asphalt, or undefined where the file says nothing. */
    hard(x: number, z: number) { const h = spot(Math.round(x / size), Math.round(z / size)); return h < 0 ? undefined : Boolean(h & 1); },
  };
}
