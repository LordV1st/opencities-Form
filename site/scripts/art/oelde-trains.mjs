// The trains that stop in Oelde, and those of RB 67 past Lette, for Oelde's rails.json. Their times on a Tuesday are in oelde-trains.json beside this file, from the open timetable of DELFI e.V. through gtfs.de (CC BY 4.0).
// The timetable doesn't say which track a train uses or how long it is. Here trains keep to the right, so those toward Bielefeld stop at track 4 and those toward Hamm at track 5. An RE 6 has one set of four cars and an RB 69 one set of four. oelde-wagons.mjs draws them.
import { readFileSync } from "node:fs";
import { onLine } from "../../../packages/opencities/src/builder/street-things.mjs";
import { timeline } from "../../../packages/opencities/src/engine/timetable.ts";
import { pastLette, stationAt } from "./oelde-line-land.mjs";
import { FRAME } from "./oelde-station.mjs";
import { flirt, rrx } from "./oelde-wagons.mjs";

const { round } = Math, times = JSON.parse(readFileSync(new URL("oelde-trains.json", import.meta.url), "utf8"));
const GAP = 0.6, goalOf = (t) => t.replace(/(\S)\(/, "$1 (").replace(/\)(\S)/, ") $1"), slug = (t) => t.toLowerCase().replace("ö", "oe").replace(/[^a-z]+/g, "-").replace(/-$/, "");
/** How fast each goes, in meters a second, and how long it waits. */
const HOW = { "RE 6": { speed: 44, wait: 60 }, "RB 69": { speed: 42, wait: 45 } };
/** The line past Lette allows 60 km/h. */
const SLOW = 60 / 3.6;
/** eurobahn runs Talents on RB 67: https://www.eurobahn.de/en/line-information/rb-67/. People see them only from a distance, so they have no inside. A train of three cars, 48 m long, is an estimate, and so are its colors, which are those of RB 69. */
const TALENT = { paint: ["#dfe2e2", "#dfe2e2", "#c9ccce", "#5f656b"], low: "#dfe2e2", doors: "#f3a41b" };

export function trains({ k, route, packed }) {
  const routes = [], trips = [], cars = {}, sets = {}, NIGHT = 3 * 3600;
  /** When the last train has left the map, in seconds after the midnight before. */
  let over = 0;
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
  /** Adds a way of a line with its stops, each with a spot, how long trains wait and the side where their doors open, and then its trains. `known` is the stop that the timetable's times are for. */
  const run = (name, way, to, line, halts, known) => {
    const mine = times.trips.filter((t) => t[0] === way && t[1] === name.replace(" ", "")), spots = line.map((p) => [p.x, p.y]), set = sets[`${name} ${mine[0][4]}`];
    const own = { name: `${name} ${to}`, long: round(onLine(spots.at(-1), spots).s * 10) / 10, stops: halts.map(([spot, ...how]) => [round(onLine(spot, spots).s), ...how]) }, long = set.cars.reduce((s, c) => s + cars[c.replace(/^-/, "")].long + GAP, 0), time = timeline(own, long, set.speed);
    // When a train is there after it comes onto the map.
    let low = 0, high = time.total; for (let i = 0; i < 40; i++) { const m = (low + high) / 2; if (time.at(m) < own.stops[known][0] + long / 2 - 0.05) low = m; else high = m; }
    routes.push({ ...own, line: packed(line), hidden: [] });
    for (const [, , arrival, , goal] of mine) {
      trips.push([routes.length - 1, `${name} ${goal}`, (round(arrival - low) + 86400) % 86400]);
      over = Math.max(over, Math.ceil(arrival - low + time.total) + (arrival < NIGHT ? 86400 : 0));
    }
  };
  for (const [way, spot, middle] of [["east", [-10, 5.4], -14], ["west", [-10, 9.4], -14]]) for (const name of Object.keys(HOW)) {
    // Both platforms of Oelde are to the right of the trains that stop there, so the doors on that side open.
    const east = way === "east", halts = [[stationAt("Beckum-Neubeckum"), 60], [FRAME.from([middle, spot[1]]), HOW[name].wait, -1]];
    run(name, way, east ? "Bielefeld" : "Hamm", route(FRAME.from(spot), east), east ? halts : halts.reverse(), east ? 1 : 0);
  }
  // RB 67. On its way east it is early in Herzebrock, so it waits there until it is due.
  Object.assign(cars, { "talent-end": { ...TALENT, long: 16.4, nose: 2.2 }, "talent-middle": { ...TALENT, long: 14.4 } });
  for (const goal of new Set(times.trips.filter((t) => t[1] === "RB67").map((t) => t[4]))) sets[`RB 67 ${goal}`] = { cars: ["talent-end", "talent-middle", "-talent-end"], speed: SLOW };
  const [clarholz, herzebrock] = ["Clarholz", "Herzebrock"].map(stationAt), path = (east) => route(clarholz, east, pastLette);
  run("RB 67", "east", "Bielefeld", path(true), [[clarholz, 60], [herzebrock, 60]], 0);
  run("RB 67", "west", "Münster", path(false), [[herzebrock, 45], [clarholz, 60]], 0);
  // Two trains come after midnight. Then the line rests until five in the morning.
  const early = times.trips.map((t) => t[2]).filter((t) => t >= NIGHT);
  return { period: 86400, service: [Math.min(...early) - 600, over + 1], cars, trains: sets, routes, trips };
}
