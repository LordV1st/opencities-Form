// The trains that stop in Oelde, for its rails.json. Their times on a Tuesday are in oelde-trains.json beside this file, from the open timetable of DELFI e.V. through gtfs.de (CC BY 4.0).
// The timetable doesn't say which track a train uses or how long it is. Here trains keep to the right, so those toward Bielefeld stop at track 4 and those toward Hamm at track 5. An RE 6 has one set of four cars and an RB 69 one set of four. oelde-wagons.mjs draws them.
import { readFileSync } from "node:fs";
import { timeline } from "../../../packages/opencities/src/engine/timetable.ts";
import { hypot, segment } from "./oelde-line.mjs";
import { FRAME } from "./oelde-station.mjs";
import { flirt, rrx } from "./oelde-wagons.mjs";

const { round } = Math, times = JSON.parse(readFileSync(new URL("oelde-trains.json", import.meta.url), "utf8"));
const GAP = 0.6, goalOf = (t) => t.replace(/(\S)\(/, "$1 (").replace(/\)(\S)/, ") $1"), slug = (t) => t.toLowerCase().replace("ö", "oe").replace(/[^a-z]+/g, "-").replace(/-$/, "");
/** How fast each goes, in meters a second, and how long it waits. */
const HOW = { "RE 6": { speed: 44, wait: 60 }, "RB 69": { speed: 42, wait: 45 } };

export function trains({ k, route, packed }) {
  const routes = [], trips = [], cars = {}, sets = {};
  // Every goal has cars of its own, because they name it over their fronts and beside their doors.
  for (const look of [rrx(k), flirt(k)]) {
    const { line, near, end, middle } = look, of = line.replace(" ", ""), id = near.end.split("-")[0];
    for (const goal of new Set(times.trips.filter((t) => t[1] === of).map((t) => t[4]))) {
      const own = slug(goal), [front, by] = look.to(own, goalOf(goal)), name = (part) => `${id}-${part}-${own}`;
      cars[name("first")] = { ...end, near: [near.end, near.white, front] }; cars[name("last")] = { ...end, near: [near.end, near.red, front] };
      cars[name("middle")] = { ...middle, near: [near.middle[0], by, ...(near.extra ?? [])], ...(near.extra && { bow: true }) }; if (near.extra) cars[name("other")] = { ...middle, near: [near.middle[1], by] };
      sets[`${line} ${goal}`] = { cars: [name("first"), name("middle"), near.extra ? `-${name("other")}` : name("middle"), `-${name("last")}`], speed: HOW[line].speed };
    }
  }
  for (const [way, spot, middle] of [["east", [-10, 5.4], -14], ["west", [-10, 9.4], -14]]) for (const name of Object.keys(HOW)) {
    const mine = times.trips.filter((t) => t[0] === way && t[1] === name.replace(" ", "")), set = sets[`${name} ${mine[0][4]}`];
    const line = route(FRAME.from(spot), way === "east"), at = [0], stop = FRAME.from([middle, spot[1]]);
    let best = [Infinity];
    for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], long = hypot(b.x - a.x, b.y - a.y), [d, t] = segment(stop, [a.x, a.y], [b.x, b.y]); if (d < best[0]) best = [d, at[i - 1] + long * t]; at.push(at[i - 1] + long); }
    // Both platforms are to the right of the trains that stop there, so the doors on that side open.
    const own = { name: `${name} ${way === "east" ? "Bielefeld" : "Hamm"}`, long: round(at.at(-1) * 10) / 10, stops: [[round(best[1]), HOW[name].wait, -1]] }, long = set.cars.reduce((s, c) => s + cars[c.replace(/^-/, "")].long + GAP, 0), time = timeline(own, long, set.speed);
    // When a train is there after it comes onto the map.
    let low = 0, high = time.total; for (let i = 0; i < 40; i++) { const m = (low + high) / 2; if (time.at(m) < own.stops[0][0] + long / 2 - 0.05) low = m; else high = m; }
    routes.push({ ...own, line: packed(line), hidden: [] });
    for (const [, , arrival, , goal] of mine) trips.push([routes.length - 1, `${name} ${goal}`, (round(arrival - low) + 86400) % 86400]);
  }
  // Two trains come after midnight. Then the line rests until five in the morning.
  const late = times.trips.map((t) => t[2]).filter((t) => t < 3 * 3600), early = times.trips.map((t) => t[2]).filter((t) => t >= 3 * 3600);
  return { period: 86400, service: [Math.min(...early) - 600, 86400 + Math.max(...late) + 300], cars, trains: sets, routes, trips };
}
