// The colors of a place's walls, in `walls.json`. A command draws `scene.json` again and again, so the colors are kept beside it and put back each time.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** @typedef {{ source: { name: string, license: string, url: string, used: string }, read: string, measured: Record<string, string>, guessed: Record<string, string> }} Walls */

/** The place's wall colors, or null when nobody has read any. @param {string} folder @returns {Walls | null} */
export const wallsOf = (folder) => (existsSync(join(folder, "walls.json")) ? JSON.parse(readFileSync(join(folder, "walls.json"), "utf8")) : null);

/** Gives every section of a building its color, by the building's map id. Returns how many buildings have one. @param {{ parts?: any[][] }} scene @param {Walls} walls */
export function paintWalls(scene, { measured, guessed }) {
  const done = new Set();
  for (const part of scene.parts ?? []) {
    const color = measured[part[9]] ?? guessed[part[9]];
    if (color) { part[6] = color; done.add(part[9]); }
  }
  return done.size;
}

/** Puts the colors of `walls.json` on the map, and its source in `place.json`. */
export function addWalls(folder, say) {
  const walls = wallsOf(folder);
  if (!walls) throw new Error(`${folder} has no walls.json. BUILDING.md says how to make one, under "Real wall colors".`);
  const scene = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8")), place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), many = paintWalls(scene, walls);
  place.sources = [...place.sources.filter((s) => s.url !== walls.source.url), walls.source];
  writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
  writeFileSync(join(folder, "place.json"), JSON.stringify(place, null, 2) + "\n");
  say(`${place.name}: ${many} buildings have their wall color, ${Object.keys(walls.measured).length} of them measured and the rest guessed from their shaded side and their neighbors.`);
}
