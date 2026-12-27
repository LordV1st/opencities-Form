// Where the houses of Oelde stand on the map's own ground.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";

const PLACE = new URL("../../../places/de/oelde/", import.meta.url), FINER = new URL("../../../packages/opencities/src/builder/relief.mjs", import.meta.url), read = (f) => JSON.parse(readFileSync(new URL(f, PLACE), "utf8"));
// Where the map has the finer ground of the laser scan, the houses stand on that.
const hills = existsSync(FINER) ? (await import(FINER)).hillsIn(fileURLToPath(PLACE)) : read("scene.json").hills;
const [LAT, LON] = read("place.json").center, METERS = 111320, ground = groundOf(hills);
const seaLevel = ([lat, lon]) => (hills.low ?? 0) + ground((lon - LON) * METERS * Math.cos((LAT * Math.PI) / 180), -(lat - LAT) * METERS), cm = (v) => Math.round(v * 100) / 100;

/** Moves sections, whose heights count from `zero` meters above the sea, to where the viewer draws them: above the average ground under everything that stands on the ground, steps and garden walls too. Those without a base reach down to the lowest ground, and those that end up below the ground are left out. */
export const settle = (sections, zero) => {
  const under = sections.filter((s) => !s.base).flatMap((s) => s.outline).map(seaLevel), up = zero - under.reduce((a, b) => a + b, 0) / under.length;
  return sections.filter((s) => !s.base || s.top + up > 0.05).map((s) => {
    const top = Math.max(0.1, cm(s.top + up)), base = s.base && Math.min(top - 0.05, Math.max(0.01, cm(s.base + up))), room = top - (base ?? 0), fit = cm(room) > room ? cm(room - 0.01) : cm(room);
    return { ...s, ...(base && { base }), top, ...(s.roofHeight && { roofHeight: Math.min(s.roofHeight, fit) }) };
  });
};
