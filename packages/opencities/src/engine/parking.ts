import type { Pen, Spot } from "./paving.ts";

/** What `npm run things` keeps in `parking.json`, in decimeters east and north of the center. Each point is the change from the one before it. */
export type ParkingFile = {
  source: string; license: string; read: string;
  /** Places to park: what they are paved with (0 unknown, 1 asphalt or concrete, 2 paving stones, 3 gravel, 4 stones with grass between them), then the outline. */
  lots: number[][];
  /** The lines between cars, one row at a time: how wide they are in centimeters, then the two ends of each line. */
  rows: number[][];
};
export type Parking = ReturnType<typeof parkingOf>;
/** Meters along one side of the squares that say what lies where. */
const CELL = 100, PAINT = "#f7f6f1";

/** The painter of the lines that parked cars stand between. It works like the painter of the streets, and goes over it. */
export function parkingOf(file: Pick<ParkingFile, "rows">) {
  const cells = new Map<string, number[][]>();
  for (const [wide, ...d] of file.rows) for (let i = 0, x = 0, y = 0; i + 3 < d.length; i += 4) {
    const ax = x + d[i], ay = y + d[i + 1];
    x = ax + d[i + 2]; y = ay + d[i + 3];
    const line = [ax / 10, -ay / 10, x / 10, -y / 10, wide / 100], k = (a: number, b: number) => `${Math.floor(a / CELL)},${Math.floor(b / CELL)}`;
    for (const key of new Set([k(line[0], line[1]), k(line[2], line[3]), k(line[0], line[3]), k(line[2], line[1])])) { const l = cells.get(key); if (l) l.push(line); else cells.set(key, [line]); }
  }
  return {
    /** What to paint over a square of ground. From far away the photo alone shows where cars park. */
    on({ west, north, size }: Spot, pixels: number): { strength: number; draw: (g: Pen) => void }[] {
      if (size > 0.7) return [];
      const across = pixels * size, found = new Set<number[]>(), edge = 1;
      for (let a = Math.floor((west - edge) / CELL); a <= Math.floor((west + across + edge) / CELL); a++) for (let b = Math.floor((north - edge) / CELL); b <= Math.floor((north + across + edge) / CELL); b++) for (const l of cells.get(`${a},${b}`) ?? []) found.add(l);
      if (!found.size) return [];
      return [{
        strength: size < 0.25 ? 0.8 : 0.55,
        draw(g) {
          g.lineCap = "butt"; g.strokeStyle = PAINT; g.setLineDash([]);
          for (const [ax, az, bx, bz, wide] of found) { g.lineWidth = Math.max(1, wide / size); g.beginPath(); g.moveTo((ax - west) / size, (az - north) / size); g.lineTo((bx - west) / size, (bz - north) / size); g.stroke(); }
        },
      }];
    },
  };
}
