// The ground of Oelde's Bewegungspark as small wheels feel it, in places/de/oelde/bumps.json: the asphalt of the pump track with its waves and banks, the grass between its lanes, and the paving beside it.
// It also writes the fences there that stop them, in extras/bewegungspark-oelde-zaeune.json, because models that people can walk into stop nobody.
// The map's own ground has a height every 2 m and lies below all of that, so that it never comes through. oelde-park.mjs runs it at its end, because its heights are the drawn ones.
import { writeFileSync } from "node:fs";
import { AREAS, CENTER, COURTS, DATA, FLOORS, FOLDER, heights, inside, KX, KY, mapOf, partWay, PITCH, PUMP, within } from "./oelde-park-data.mjs";
import { floorAt } from "./oelde-park-kit.mjs";
import { APRON, NO_GRASS, turfAt } from "./oelde-pump.mjs";

const { ceil, floor, max, min, round } = Math, STEP = PUMP.ground.step;
/** How high a spot is drawn, in centimeters above the map's zero, and whether it is hard. Null where the map's own ground is seen. */
const spot = (p) => {
  if (inside(PUMP.asphalt, p)) return PUMP.islands.some((ring) => inside(ring, p)) ? [heights(...p) - 0.012, 0] : [heights(...p) + 0.02, 1];
  if (inside(APRON, p)) return [floorAt(...p) + 0.022, 1];
  if (inside(PUMP.around, p) && !inside(NO_GRASS, p)) return [turfAt(heights, ...p) - 0.012, 0];
  return within(AREAS[0], p) || FLOORS.some((ring) => within(ring, p)) ? [floorAt(...p) + 0.03, 1] : null;
};
const all = [PUMP.around, DATA.areas.yellow, ...FLOORS.map(([ring]) => ring)].flat(), [west, east] = [min(...all.map((p) => p[0])), max(...all.map((p) => p[0]))], [north, south] = [min(...all.map((p) => p[1])), max(...all.map((p) => p[1]))];
// Counted in steps from the center of the city, so that every spot of a finer drawing is one of these.
const [x0, y0] = mapOf([0, 0]), rows = [];
for (let r = floor(north / STEP); r <= ceil(south / STEP); r++) {
  let row = null, was = 0;
  for (let c = floor(west / STEP); c <= ceil(east / STEP); c++) {
    const found = spot([c * STEP, r * STEP]);
    if (!found) { row = null; continue; }
    const now = round(found[0] * 100) * 2 + found[1];
    if (row) row.push(now - was); else rows.push(row = [c + x0 / STEP, r - y0 / STEP, now]);
    was = now;
  }
}
const file = `${FOLDER}bumps.json`;
writeFileSync(file, `{\n "source": "Geobasis NRW, bildbasiertes Digitales Oberflächenmodell (bDOM50)", "license": "Datenlizenz Deutschland Zero 2.0",\n "step": ${STEP},\n "rows": [\n${rows.map((r) => JSON.stringify(r)).join(",\n")}\n ]\n}\n`);
console.log(`${file}: ${rows.length} rows, ${rows.reduce((n, r) => n + r.length - 2, 0)} spots`);

// The fence of the ball court is one line, from one side of its open gate around to the other.
const [W, N, E, S] = PITCH.corners, [from, to] = PITCH.gates.map((t) => partWay([W, S], t)), earth = (p) => { const [e, n] = mapOf(p); return [CENTER[0] + n / KY, CENTER[1] + e / KX].map((v) => round(v * 1e7) / 1e7); };
const barriers = [[PITCH.high, [from, W, N, E, S, to]], ...COURTS.lines.map((line) => [COURTS.high, line])].map(([tall, line]) => `    ${JSON.stringify({ line: line.map(earth), tall })}`);
writeFileSync(`${FOLDER}extras/bewegungspark-oelde-zaeune.json`, `{\n  "id": "bewegungspark-oelde-zaeune",\n  "name": "Bewegungspark, fences",\n  "by": "LordV1st",\n  "checked": "2026-12-31",\n  "notes": "Written by site/scripts/art/oelde-bumps.mjs from the fences and hedges that oelde-park.mjs draws around the courts, so change them in oelde-park-data.mjs.",\n  "barriers": [\n${barriers.join(",\n")}\n  ]\n}\n`);
