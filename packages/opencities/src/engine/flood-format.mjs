// How the maps of heavy rain are cut and packed. The builder writes them and the viewer reads them.

import { SHARP_TILE } from "./sharp-format.mjs";

/** Pixels along one side of a tile, as wide as those of the sharp ground, and meters for each of them. The federal maps are twice as fine, but a model can't promise that. */
export const FLOOD_TILE = SHARP_TILE, FLOOD_SIZE = 2;
/** Meters for each pixel of the picture of the whole map, and of the one that says how high the water stands over the ground. */
export const FLOOD_WHOLE = 8, FLOOD_LIFT = 16;
/** Where the classes of the maps start, in meters of water. Class 0 is anything below the first of them, which the maps leave out. */
export const DEPTHS = [0.1, 0.3, 0.5, 1, 2, 4];
/** Their colors, as the maps have them. */
export const FLOOD_COLORS = ["#ccecff", "#99ccff", "#6e99ff", "#3d66ff", "#0033cc", "#08306b"];
/** A typical depth of each class, from 0 on. */
export const TYPICAL = [0, 0.2, 0.4, 0.75, 1.5, 3, 5];
/** A picture has the lighter rain in red and the heavier one in green, and each class is this many shades more than the one before. Halfway between two shades is where the class ends, so a soft picture keeps its lines in the right place. */
export const CLASS_STEP = 36;
/** One shade of the picture that says how high the water stands, in meters. */
export const LIFT_STEP = 0.02;

/**
 * The largest block of tiles without a hole that is left when each hole found takes away the side next to it. The near picture counts only there. It starts at `x` and `z`, `wide` tiles each way, and gives the first and the last column and row, the last ones not included.
 * @param {{ x: number, z: number }} from @param {number} wide @param {(x: number, z: number) => boolean} has @returns {[number, number, number, number] | null}
 */
export function wholeBlock({ x: west, z: north }, wide, has) {
  let [a, b, c, d] = [west, north, west + wide, north + wide];
  for (let z = b; z < d; z++) for (let x = a; x < c; x++) {
    if (has(x, z)) continue;
    const sides = [x - a, z - b, c - 1 - x, d - 1 - z], least = Math.min(...sides);
    if (sides[0] === least) a = x + 1; else if (sides[1] === least) b = z + 1; else if (sides[2] === least) c = x; else d = z;
    if (a >= c || b >= d) return null;
    // The block is another one now, so it is looked through again.
    z = b - 1;
    break;
  }
  return [a, b, c, d];
}
