// Where the houses of Oelde stand on the map's own ground.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { groundIn } from "../../../packages/opencities/src/builder/apart.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";

const PLACE = new URL("../../../places/de/oelde/", import.meta.url), read = (f) => JSON.parse(readFileSync(new URL(f, PLACE), "utf8"));
// The houses stand on the finer ground of the laser scan.
const hills = groundIn(fileURLToPath(PLACE)).drawn;
const [LAT, LON] = read("place.json").center, METERS = 111320, ground = groundOf(hills);
/** The ground as the viewer draws it, in meters above the sea, at a latitude and longitude. */
export const seaLevel = ([lat, lon]) => (hills.low ?? 0) + ground((lon - LON) * METERS * Math.cos((LAT * Math.PI) / 180), -(lat - LAT) * METERS);
const cm = (v) => Math.round(v * 100) / 100;

/** Moves sections, whose heights count from `zero` meters above the sea, to where the viewer draws them: above the average ground under everything that stands on the ground, steps and garden walls too. Those without a base reach down to the lowest ground, and those that end up below the ground are left out. */
export const settle = (sections, zero) => {
  const under = sections.filter((s) => !s.base).flatMap((s) => s.outline).map(seaLevel), up = zero - under.reduce((a, b) => a + b, 0) / under.length;
  return sections.filter((s) => !s.base || s.top + up > 0.05).map((s) => {
    const top = Math.max(0.1, cm(s.top + up)), base = s.base && Math.min(top - 0.05, Math.max(0.01, cm(s.base + up))), room = top - (base ?? 0), fit = cm(room) > room ? cm(room - 0.01) : cm(room);
    return { ...s, ...(base && { base }), top, ...(s.roofHeight && { roofHeight: Math.min(s.roofHeight, fit) }) };
  });
};
