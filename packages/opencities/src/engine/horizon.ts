import { crownAt, topOf } from "./closer.ts";
import type { Ground } from "./hills.ts";
import type { Solid } from "./pick.ts";

/** Meters across a square of the lists below, and how far around a spot something is tall enough to hide it. */
const SQUARE = 32, REACH = 90;

/** Sorts many things into squares. `sides` gives how far each one reaches to the west, north, east and south. The answer names those in the square of a spot, from one place in `list` to another. Plain numbers, because a city has a hundred thousand trees. */
function squaresOf(many: number, sides: (i: number) => [west: number, north: number, east: number, south: number]) {
  const boxes = new Int32Array(many * 4);
  let west = Infinity, north = Infinity, east = -Infinity, south = -Infinity;
  for (let i = 0; i < many; i++) {
    boxes.set(sides(i).map((v) => Math.floor(v / SQUARE)), i * 4);
    west = Math.min(west, boxes[i * 4]); north = Math.min(north, boxes[i * 4 + 1]); east = Math.max(east, boxes[i * 4 + 2]); south = Math.max(south, boxes[i * 4 + 3]);
  }
  const across = many ? east - west + 1 : 0, ends = new Int32Array(across * (many ? south - north + 1 : 0) + 1);
  const each = (put: (square: number, i: number) => void) => { for (let i = 0; i < many; i++) for (let k = boxes[i * 4 + 1]; k <= boxes[i * 4 + 3]; k++) for (let n = boxes[i * 4]; n <= boxes[i * 4 + 2]; n++) put((k - north) * across + n - west, i); };
  each((square) => { ends[square]++; });
  for (let i = 1; i < ends.length; i++) ends[i] += ends[i - 1];
  const list = new Int32Array(ends[ends.length - 1]);
  // From the end of each square to its start, where the count then stands.
  each((square, i) => { list[--ends[square]] = i; });
  return { list, at: (x: number, z: number): [from: number, to: number] => { const n = Math.floor(x / SQUARE) - west, k = Math.floor(z / SQUARE) - north, square = k * across + n; return n >= 0 && n < across && k >= 0 && square < ends.length - 1 ? [ends[square], ends[square + 1]] : [0, 0]; } };
}

/** Says how steeply people have to look down at a spot on the ground, so that nothing is in between: the height they need for each meter away, in the direction `dx` and `dz`. The first number counts houses, and the second one trees too, so it is infinite below a crown. */
export function horizonOf(walls: Solid[], trees: Int16Array | null, ground: Ground, streamed = false) {
  const houses = squaresOf(walls.length, (i) => { const { min, max } = walls[i].box; return [min.x, min.z, max.x, max.z]; });
  const crowns = squaresOf((trees?.length ?? 0) / 3, (i) => { const { x, z, wide } = crownAt(trees!, i * 3, () => 0, streamed); return [x - wide, z - wide, x + wide, z + wide]; });
  return (x: number, y: number, z: number, dx: number, dz: number): [houses: number, all: number] => {
    let steep = 0, leaves = 0, last = "";
    for (let far = 0; far < REACH; far += SQUARE / 4) {
      const px = x + dx * far, pz = z + dz * far, here = `${Math.floor(px / SQUARE)} ${Math.floor(pz / SQUARE)}`;
      if (here === last) continue;
      last = here;
      const [from, to] = houses.at(px, pz), [first, end] = crowns.at(px, pz);
      for (let n = from; n < to; n++) {
        const w = walls[houses.list[n]], top = topOf(w) - y;
        if (top < 1 || w.low - y > 4) continue;
        w.ring.forEach((a, i) => {
          const b = w.ring[(i + 1) % w.ring.length], ex = b.x - a.x, ez = a.y - b.y, det = dx * ez - dz * ex;
          if (Math.abs(det) < 1e-9) return;
          const wx = a.x - x, wz = -a.y - z, away = (wx * ez - wz * ex) / det, along = (wx * dz - wz * dx) / det;
          if (away > 0.5 && along >= 0 && along <= 1) steep = Math.max(steep, top / away);
        });
      }
      for (let n = first; n < end; n++) {
        const c = crownAt(trees!, crowns.list[n] * 3, ground, streamed), ox = c.x - x, oz = c.z - z, away = ox * dx + oz * dz;
        if (Math.hypot(ox, oz) < c.wide) leaves = Infinity;
        else if (away > 0 && Math.abs(ox * dz - oz * dx) < c.wide) leaves = Math.max(leaves, (c.y + c.high - y) / away);
      }
    }
    return [steep, Math.max(steep, leaves)];
  };
}
