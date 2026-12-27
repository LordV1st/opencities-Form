// Which part of its square a place draws. A city whose border reaches far to one side needs a wide square, and drawing all of that would bring in the towns around it.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { insideOf, METERS } from "./geo.mjs";

/** How far a spot is from a line between two corners, squared. */
const off = (x, y, [ax, ay], [bx, by]) => {
  const dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return (ax + dx * t - x) ** 2 + (ay + dy * t - y) ** 2;
};

/**
 * What `"draws": { "core": 6000, "past": 500 }` in `place.json` means: the square of 6,000 meters to each side of the center, and everything up to 500 meters past the city's border in `border.json`.
 * Outside of it there are only the ground and its photo. `on` answers for a spot in meters east and north of the center, and `box` is the west, south, east and north end. Null for a place that draws its whole square.
 * @param {string} folder @param {{ center: number[], reach: number, draws?: { core: number, past: number } }} place
 */
export function drawnIn(folder, { center: [lat0, lon0], reach, draws }) {
  if (!draws) return null;
  const file = join(folder, "border.json");
  if (!existsSync(file)) throw new Error(`"draws" in place.json needs the city's border. Run "npm run border -- ${folder}" first.`);
  const { core, past } = draws, kx = METERS * Math.cos((lat0 * Math.PI) / 180), rings = JSON.parse(readFileSync(file, "utf8")).rings.map((r) => r.map(([lat, lon]) => [(lon - lon0) * kx, (lat - lat0) * METERS]));
  const within = rings.map((r) => insideOf(r, 200)), all = rings.flat(), ends = (k) => all.map((q) => q[k]);
  const edge = (v) => Math.min(reach, Math.max(-reach, v)), box = [Math.min(-core, edge(Math.min(...ends(0)) - past)), Math.min(-core, edge(Math.min(...ends(1)) - past)), Math.max(core, edge(Math.max(...ends(0)) + past)), Math.max(core, edge(Math.max(...ends(1)) + past))];
  /** @param {number[]} at */
  const on = ([x, y]) => {
    if (Math.abs(x) <= core && Math.abs(y) <= core) return true;
    if (x < box[0] || y < box[1] || x > box[2] || y > box[3]) return false;
    // A ring inside another is a hole, so a spot in both is outside.
    return within.filter((q) => q([x, y])).length % 2 === 1 || rings.some((r) => r.some((q, i) => off(x, y, q, r[(i + 1) % r.length]) <= past * past));
  };
  return { on, box };
}
