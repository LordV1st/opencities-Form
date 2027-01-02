// Draws the gym "Workout Fitness, Wellness & Spa" in Oelde with its terrace and parking lot, and puts it on the map as detailed models. Run it from the main folder:
//   node site/scripts/art/oelde-workout.mjs          all of it
//   node site/scripts/art/oelde-workout.mjs haus     only one model, as named in MODELS below
import { writeFileSync } from "node:fs";
import { LAMPS } from "../../../packages/opencities/src/engine/lamp-kinds.ts";
import { FOLDER } from "./oelde-park-data.mjs";
import { putOnMap } from "./oelde-park-kit.mjs";
import { house } from "./oelde-workout-haus.mjs";
import { OUTSIDE, yard } from "./oelde-workout-hof.mjs";
import { BARRIERS, EAST, floorAt, LIGHTS, NORTH, PICTURES, pits, S, SOUTH, spotOf, TURN, WEST } from "./oelde-workout-kit.mjs";

const SOURCE = "https://www.bezreg-koeln.nrw.de/geobasis-nrw/produkte-und-dienste/luftbild-und-satellitenbildinformationen/aktuelle-luftbild-und-0";
const MODELS = {
  haus: { id: "workout-fitness-oelde", name: "Workout Fitness, Wellness & Spa", building: "w884651787", spot: S.park([(WEST + EAST) / 2, (SOUTH + NORTH) / 2]), open: false, pictures: PICTURES, draw: house, notes: "The plan and the roof follow the state's aerial photo of March 2026. Heights, windows and small parts come from photos of December 2026 whose cameras were worked out. The photos were only looked at and measured, and every picture is drawn by code. The signs say what the place is, in neutral words instead of the real names and logos. Estimated: the rooms behind the windows, the first window of the hall behind the conifer, how the solar panels lean, and that the sign over the entrance shines at night." },
  hof: { id: "workout-fitness-hof", name: "Workout Fitness, terrace and parking lot", spot: S.park([-10, 20]), open: true, pictures: OUTSIDE, draw: yard, notes: "Spots come from the state's aerial photo of March 2026, and heights and details from photos of December 2026 whose cameras were worked out. Estimated: the bays that no photo shows, the lamps on the masts, and the back of the wooden sign." },
};

/** What the yard needs besides its model: the openings in the ground for the parking lot and the stairs, and the light of the lamps that the models draw. Its heights count on what extras/workout-fitness-oelde.json changes about the ground. */
function writeExtras() {
  const file = { id: "workout-fitness-parkplatz", name: "Workout Fitness, parking lot", by: "LordV1st", checked: "2026-12-28", notes: "Written by site/scripts/art/oelde-workout.mjs together with the models, so change it there. The heights come from photos of December 2026 and from the state's laser scan.", lamps: LIGHTS.map(({ at: [x, y], up, way }) => ({ at: spotOf([x - way * LAMPS.arm.out, y]), facing: Math.round(TURN + (way < 0 ? 180 : 0)), kind: "arm", tall: Math.round((up - floorAt([x, y]) + 0.1) * 10) / 10, drawn: true })), barriers: BARRIERS.map(({ line, tall }) => ({ line: line.map(spotOf), tall })), pits: pits() };
  // One line for each piece of floor, so that a change shows only what it changes.
  writeFileSync(`${FOLDER}extras/${file.id}.json`, `${JSON.stringify(file, null, 2).replace(/\[\s+(-?[\d.]+(?:,\s+-?[\d.]+)*)\s+\]/g, (_, list) => `[${list.replace(/\s+/g, " ")}]`).replace(/\[\s+(\[[^[\]]+\](?:,\s+\[[^[\]]+\]){2})\s+\]/g, (_, list) => `[${list.replace(/\s+/g, " ")}]`)}\n`);
}

const chosen = process.argv.slice(2);
if (!chosen.length || chosen.includes("hof")) writeExtras();
for (const [name, { id, pictures, ...o }] of Object.entries(MODELS)) if (!chosen.length || chosen.includes(name)) await putOnMap(id, { source: SOURCE, phone: true, ...o }, pictures);
