import type { Pen, Spot } from "./paving.ts";

/** What `npm run things` keeps in `parking.json`, in decimeters east and north of the center. Each point is the change from the one before it. */
export type ParkingFile = {
  source: string; license: string; read: string;
  /** Places to park: what they are paved with (0 unknown, 1 asphalt or concrete, 2 paving stones, 3 gravel, 4 stones with grass between them), then the outline. */
  lots: number[][];
  /** The lines between cars, one row at a time: how wide they are in centimeters, then the two ends of each line. */
  rows: number[][];
  /** The same rows with every line as long as it is, also under cars and in the shade, for someone who walks among them. */
  whole?: number[][];
};
export type Parking = ReturnType<typeof parkingOf>;
/** Meters along one side of the squares that say what lies where. */
const CELL = 100, PAINT = "#f7f6f1";
/** White paint for floor-shader.ts. Often only the photo knows what cars park on, and there plain blue would have an edge of grass, so the paint brings its own ground. */
const WHITE = "#fff";

/** The painter of the lines that parked cars stand between. It works like the painter of the streets, and goes over it. */
export function parkingOf(file: Pick<ParkingFile, "rows" | "whole">, /** Whether the photographed cars are gone, so that every line shows as long as it is. */ cleared = false) {
  const cellsOf = (rows: number[][]) => {
    const cells = new Map<string, number[][]>();
    for (const [wide, ...d] of rows) for (let i = 0, x = 0, y = 0; i + 3 < d.length; i += 4) {
      const ax = x + d[i], ay = y + d[i + 1];
      x = ax + d[i + 2]; y = ay + d[i + 3];
      const line = [ax / 10, -ay / 10, x / 10, -y / 10, wide / 100], k = (a: number, b: number) => `${Math.floor(a / CELL)},${Math.floor(b / CELL)}`;
      for (const key of new Set([k(line[0], line[1]), k(line[2], line[3]), k(line[0], line[3]), k(line[2], line[1])])) { const l = cells.get(key); if (l) l.push(line); else cells.set(key, [line]); }
    }
    return cells;
  };
  const whole = cellsOf(file.whole ?? file.rows), seen = cleared || !file.whole ? whole : cellsOf(file.rows);
  /** Draws the lines on a square of ground, at least `least` pixels wide, or is null where there are none. */
  const drawn = (cells: typeof seen, { west, north, size }: Spot, pixels: number, least: number) => {
    const across = pixels * size, found = new Set<number[]>(), edge = 1;
    for (let a = Math.floor((west - edge) / CELL); a <= Math.floor((west + across + edge) / CELL); a++) for (let b = Math.floor((north - edge) / CELL); b <= Math.floor((north + across + edge) / CELL); b++) for (const l of cells.get(`${a},${b}`) ?? []) found.add(l);
    return found.size ? (g: Pen, color: string) => {
      g.lineCap = "butt"; g.strokeStyle = color; g.setLineDash([]);
      for (const [ax, az, bx, bz, wide] of found) { g.lineWidth = Math.max(least, wide / size); g.beginPath(); g.moveTo((ax - west) / size, (az - north) / size); g.lineTo((bx - west) / size, (bz - north) / size); g.stroke(); }
    } : null;
  };
  return {
    /** What to paint over a square of ground. From far away the photo alone shows where cars park. */
    on(spot: Spot, pixels: number): { strength: number; draw: (g: Pen) => void }[] {
      const draw = spot.size > 0.7 ? null : drawn(seen, spot, pixels, 1);
      return draw ? [{ strength: spot.size < 0.25 ? 0.8 : 0.55, draw: (g) => draw(g, PAINT) }] : [];
    },
    /** The whole lines for someone who stands on them, because the parked cars of the photo aren't to be seen there. They go over what `floor` in paving.ts draws, and no plants grow over them. */
    floor(spot: Spot, pixels: number): { made: (g: Pen) => void; laid: (g: Pen) => void } | null {
      const draw = drawn(whole, spot, pixels, 1.8), over = (color: string) => (g: Pen) => { g.globalCompositeOperation = "lighter"; draw!(g, color); g.globalCompositeOperation = "source-over"; };
      return draw && { made: over(WHITE), laid: over("#0f0") };
    },
  };
}
