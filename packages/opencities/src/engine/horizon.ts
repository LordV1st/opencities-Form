import { type Crown, topOf } from "./closer.ts";
import type { Solid } from "./pick.ts";

/** Meters across a square of the lists below, and how far around a spot something is tall enough to hide it. */
const SQUARE = 32, REACH = 90;

/** Says how steeply people have to look down at a spot on the ground, so that nothing is in between: the height they need for each meter away, in the direction `dx` and `dz`. The first number counts houses, and the second one trees too, so it is infinite below a crown. */
export function horizonOf(walls: Solid[], crowns: Crown[]) {
  type Things = { walls: Solid[]; crowns: Crown[] };
  const squares = new Map<number, Things>(), key = (i: number, k: number) => i * 65536 + k, none: Things = { walls: [], crowns: [] };
  const put = (west: number, north: number, east: number, south: number, add: (t: Things) => void) => {
    for (let i = Math.floor(west / SQUARE); i <= Math.floor(east / SQUARE); i++) for (let k = Math.floor(north / SQUARE); k <= Math.floor(south / SQUARE); k++) { const at = key(i, k), there = squares.get(at); if (there) add(there); else { const t: Things = { walls: [], crowns: [] }; squares.set(at, t); add(t); } }
  };
  for (const w of walls) put(w.box.min.x, w.box.min.z, w.box.max.x, w.box.max.z, (t) => t.walls.push(w));
  for (const c of crowns) put(c.x - c.wide, c.z - c.wide, c.x + c.wide, c.z + c.wide, (t) => t.crowns.push(c));
  return (x: number, y: number, z: number, dx: number, dz: number): [houses: number, all: number] => {
    let steep = 0, leaves = 0, last = NaN;
    for (let far = 0; far < REACH; far += SQUARE / 4) {
      const at = key(Math.floor((x + dx * far) / SQUARE), Math.floor((z + dz * far) / SQUARE));
      if (at === last) continue;
      last = at;
      const { walls, crowns } = squares.get(at) ?? none;
      for (const w of walls) {
        const top = topOf(w) - y;
        if (top < 1 || w.low - y > 4) continue;
        w.ring.forEach((a, i) => {
          const b = w.ring[(i + 1) % w.ring.length], ex = b.x - a.x, ez = a.y - b.y, det = dx * ez - dz * ex;
          if (Math.abs(det) < 1e-9) return;
          const wx = a.x - x, wz = -a.y - z, away = (wx * ez - wz * ex) / det, along = (wx * dz - wz * dx) / det;
          if (away > 0.5 && along >= 0 && along <= 1) steep = Math.max(steep, top / away);
        });
      }
      for (const c of crowns) {
        const ox = c.x - x, oz = c.z - z, away = ox * dx + oz * dz;
        if (Math.hypot(ox, oz) < c.wide * 0.8) leaves = Infinity;
        else if (away > 0 && Math.abs(ox * dz - oz * dx) < c.wide * 0.8) leaves = Math.max(leaves, (c.y + c.high * 0.8 - y) / away);
      }
    }
    return [steep, Math.max(steep, leaves)];
  };
}
