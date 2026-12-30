import * as THREE from "three";
import { CONTRIBUTED, ROOF, WINDOWS } from "./data.ts";
import type { Ground } from "./hills.ts";
import type { Part } from "./parts.ts";

/** One piece of a house, in meters on the grid of its house: x to the right along the front, as seen from the street, and y into the house. The way that a roof slopes is an angle in degrees from the y axis toward the x axis. */
export type DraftPart = [top: number, base: number, roof: keyof typeof ROOF, rise: number, turn: number, windows: keyof typeof WINDOWS, wall: string, roofColor: string, ...ring: number[]];
/** A house of some kind on its spot, in meters east and north. `turn` is how far its front is turned from east toward north, in degrees. With `flip` it is drawn as in a mirror. `kinds` are the pieces that it is put together from, such as a house and its solar panels. `paint` gives the colors that the pieces name a color of their own, and a wall that is made of `brick`. */
export type DraftHouse = { kinds: string[]; at: [east: number, north: number]; turn: number; flip?: true; paint: Record<string, string>; brick?: string[] };
/** What a piece of ground is made of. The order is the number that the shader knows it by. */
export const FLOORS = ["lawn", "stones", "slabs", "bed"] as const;
export type Draft = {
  /** The spot that everything else is counted from. */ at: [lat: number, lon: number];
  kinds: Record<string, DraftPart[]>; houses: DraftHouse[];
  /** Ground that covers the photo, a later one over the ones before it: what it is, which way its pattern runs, and its corners in meters east and north. */ floors: { kind: (typeof FLOORS)[number]; turn: number; ring: number[] }[];
  /** `kind` is a name in hedge-kinds.ts. A line is a list of spots in meters east and north. */ hedges: { kind: string; wide: number; tall: number; line: number[] }[];
  /** Small trees with a round crown on a stem of `foot` meters. */ trees: { kind: string; at: [east: number, north: number]; wide: number; tall: number; foot: number }[];
};

/** The houses as sections on the map, one list for each of them. `x` and `z` are where the draft starts in the scene. */
export function housesOf({ kinds, houses }: Pick<Draft, "kinds" | "houses">, [x0, z0]: readonly [number, number]): Part[][] {
  return houses.map(({ kinds: own, at: [east, north], turn, flip, paint, brick = [] }, i) => {
    const a = (turn * Math.PI) / 180, [c, s] = [Math.cos(a), Math.sin(a)], side = flip ? -1 : 1;
    return own.flatMap((name) => (kinds[name] ?? []).map(([top, base, roof, rise, way, windows, wall, roofColor, ...ring]): Part => {
      const spots: [number, number][] = [];
      for (let k = 0; k < ring.length; k += 2) { const [x, y] = [ring[k] * side, ring[k + 1]]; spots.push([2 * (x0 + east + x * c - y * s), 2 * (-z0 + north + x * s + y * c)]); }
      // A mirror turns the corners around, and the viewer wants them against the clock.
      if (flip) spots.reverse();
      const look = brick.includes(wall) && windows === "none" ? WINDOWS.brick : WINDOWS[windows];
      return [top * 2, base * 2, ROOF[roof], rise * 2, roof === "gable" ? way : (((side * way - turn) % 360) + 360) % 360, look, paint[wall] ?? wall, paint[roofColor] ?? roofColor, CONTRIBUTED + i, 0, ...spots.flat()];
    }));
  });
}

/** How large the pieces are that the ground is cut into, in meters, so that they follow the hills. */
const PIECE = 3;
/** The part of an outline on one side of a line across it. `k` is 0 for x and 1 for y. */
const cut = (ring: [number, number][], k: 0 | 1, at: number, side: 1 | -1) => ring.flatMap((p, i): [number, number][] => {
  const q = ring[(i + 1) % ring.length], [a, b] = [side * (p[k] - at), side * (q[k] - at)], t = a / (a - b);
  return [...(a >= 0 ? [p] : []), ...(a * b < 0 ? [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t] as [number, number]] : [])];
});

/** The ground of a draft as one shape on the hills, in the order of the list. `aFloor` is what it is made of, and which way its pattern runs, in radians. */
export function groundOfDraft(floors: Draft["floors"], [x0, z0]: readonly [number, number], ground: Ground) {
  const position: number[] = [], normal: number[] = [], floor: number[] = [], index: number[] = [], n = new THREE.Vector3();
  for (const { kind, turn, ring } of floors) {
    const all: THREE.Vector2[] = [];
    for (let i = 0; i < ring.length; i += 2) all.push(new THREE.Vector2(ring[i], ring[i + 1]));
    const own = [FLOORS.indexOf(kind), (turn * Math.PI) / 180];
    for (const t of THREE.ShapeUtils.triangulateShape(all, [])) {
      const spots = t.map((i): [number, number] => [all[i].x, all[i].y]), [low, high] = [Math.min, Math.max].map((f) => [0, 1].map((k) => f(...spots.map((p) => p[k]))));
      for (let i = Math.floor(low[0] / PIECE); i * PIECE < high[0]; i++) {
        const strip = cut(cut(spots, 0, i * PIECE, 1), 0, (i + 1) * PIECE, -1);
        for (let j = Math.floor(low[1] / PIECE); j * PIECE < high[1]; j++) {
          const piece = cut(cut(strip, 1, j * PIECE, 1), 1, (j + 1) * PIECE, -1), first = position.length / 3;
          if (piece.length < 3) continue;
          for (const [east, north] of piece) {
            const [x, z] = [x0 + east, z0 - north];
            n.set(ground(x - 1, z) - ground(x + 1, z), 2, ground(x, z - 1) - ground(x, z + 1)).normalize();
            position.push(x, ground(x, z) + 0.05, z); normal.push(n.x, n.y, n.z); floor.push(own[0], own[1]);
          }
          for (let k = 2; k < piece.length; k++) index.push(first, first + k - 1, first + k);
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute("aFloor", new THREE.Float32BufferAttribute(floor, 2));
  g.setIndex(index);
  return g;
}
