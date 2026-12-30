import * as THREE from "three";
import { CONTRIBUTED, ROOF, WINDOWS } from "./data.ts";
import { pairs } from "./facades.ts";
import type { Ground } from "./hills.ts";
import type { Part } from "./parts.ts";
import { boxOf, squared } from "./water-shapes.ts";

/** One piece of a house, in meters on the grid of its house: x to the right along the front, as seen from the street, and y into the house. The way that a roof slopes is an angle in degrees from the y axis toward the x axis. */
export type DraftPart = [top: number, base: number, roof: keyof typeof ROOF, rise: number, turn: number, windows: keyof typeof WINDOWS, wall: string, roofColor: string, ...ring: number[]];
/** A house of some kind on its spot, in meters east and north. `turn` is how far its front is turned from east toward north, in degrees. With `flip` it is drawn as in a mirror. `kinds` are the pieces that it is put together from, such as a house and its solar panels. `paint` gives the colors that the pieces name a color of their own, and a wall that is made of `brick`. */
export type DraftHouse = { kinds: string[]; at: [east: number, north: number]; turn: number; flip?: true; paint: Record<string, string>; brick?: string[] };
/** What a piece of ground is made of. The order is the number that the shader knows it by. */
export const FLOORS = ["lawn", "stones", "slabs", "bed", "verge", "asphalt", "walk", "paved", "cycle", "gutter", "kerb", "gravel"] as const;
export type Draft = {
  /** The spot that everything else is counted from. */ at: [lat: number, lon: number];
  kinds: Record<string, DraftPart[]>; houses: DraftHouse[];
  /** Ground that covers the photo, a later one over the ones before it: what it is, which way its pattern runs, its corners in meters east and north, and those of the holes in it. */ floors: { kind: (typeof FLOORS)[number]; turn: number; ring: number[]; holes?: number[][] }[];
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

/** The sections of a house that cover more than 1.2 square meters: its walls and roofs, without windows, posts and the like. */
export const largeOf = (parts: Part[]) => parts.filter((p) => Math.abs(THREE.ShapeUtils.area(pairs(p.slice(10) as number[]))) > 1.2);

/** How large the pieces are that the ground is cut into, in meters, so that they follow the hills. */
const PIECE = 3;
/** After how many pieces of ground the page may answer in between. */
const STEP = 40;

/** The ground of a draft as one shape on the hills, in the order of the list. `aFloor` is what it is made of, which way its pattern runs, in radians, and a number between 0 and 1 of each piece's own. Pieces close to water, which `wet` knows, come last, and the first group of the shape holds all others. */
export async function groundOfDraft(floors: Draft["floors"], [x0, z0]: readonly [number, number], ground: Ground, rest?: () => Promise<void>, wet?: Ground["wet"]) {
  const position: number[] = [], floor: number[] = [], index: number[] = [], late: number[] = [];
  // All pieces in a square of the grid go together, or one could end up under what it lies on.
  const byWater = (piece: [number, number][]) => {
    if (!wet) return false;
    const [a, b, c, d] = boxOf(piece), x = x0 + Math.floor((a + c) / 2 / PIECE) * PIECE, z = z0 - Math.floor((b + d) / 2 / PIECE) * PIECE;
    return wet(x, z - PIECE, x + PIECE, z);
  };
  const cornersOf = (flat: number[]) => { const out: THREE.Vector2[] = []; for (let i = 0; i < flat.length; i += 2) out.push(new THREE.Vector2(flat[i], flat[i + 1])); return out; };
  for (const [i, { kind, turn, ring, holes = [] }] of floors.entries()) {
    if (i && i % STEP === 0) await rest?.();
    const outline = cornersOf(ring), inner = holes.map(cornersOf), all = [outline, ...inner].flat(), own = [FLOORS.indexOf(kind), (turn * Math.PI) / 180, (i * 0.618034) % 1], known = new Map<number, number>();
    /** The number of a corner. Pieces side by side share theirs, to a millimeter. */
    const corner = ([east, north]: [number, number]) => {
      const key = Math.round(east * 1000) * 1e8 + Math.round(north * 1000), [x, z] = [x0 + east, z0 - north];
      let at = known.get(key);
      if (at === undefined) { known.set(key, at = position.length / 3); position.push(x, ground(x, z) + 0.05, z); floor.push(...own); }
      return at;
    };
    for (const t of THREE.ShapeUtils.triangulateShape(outline, inner)) {
      for (const piece of squared(t.map((k): [number, number] => [all[k].x, all[k].y]), PIECE)) {
        const at = piece.map(corner), to = byWater(piece) ? late : index;
        for (let k = 2; k < at.length; k++) to.push(at[0], at[k - 1], at[k]);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("aFloor", new THREE.Float32BufferAttribute(floor, 3));
  g.addGroup(0, index.length, 0);
  g.setIndex(index.concat(late));
  return g;
}
