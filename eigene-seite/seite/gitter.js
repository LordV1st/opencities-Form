// The squares of 100 by 100 meters in which the statistical offices count. baualter.json, einwohner.json, pendler.json, wege.json and, for squares of 1 by 1 km, tiermeldungen.json name a square by the lines of the grid to its west and to its south, and `gitter.mjs` writes where that grid lies.
import { beyondOf } from "./bau.js";

/** Gives the latitude and longitude of a corner. `i` and `j` count the lines between the squares, 100 meters apart, to the east and to the north. */
export const cornersOf = ({ at, east, north, bend: [a, b, c] }) => (i, j) => [0, 1].map((k) => at[k] + i * east[k] + j * north[k] + i * i * a[k] + i * j * b[k] + j * j * c[k]);

/** The squares of a file that lie on the map: the outline of each, and the numbers that the file has for it. Each is `wide` steps of the grid wide, one if the file doesn't say. */
export function fieldsOf({ grid, cells }, map) {
  const { wide = 1 } = grid, corner = cornersOf(grid), beyond = beyondOf(map);
  return cells.filter(([i, j]) => beyond(corner(i + wide / 2, j + wide / 2)) <= 0).map(([i, j, ...values]) => {
    // A small gap keeps the squares apart, so nobody takes them for the plots of single houses.
    const gap = wide / 100, [w, e, s, n] = [i + gap, i + wide - gap, j + gap, j + wide - gap];
    return { values, ring: [corner(w, s), corner(e, s), corner(e, n), corner(w, n)] };
  });
}
