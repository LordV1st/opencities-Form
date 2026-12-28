// The trains that stop in Oelde, and those of RB 67 past Lette, for Oelde's rails.json. Their times on a Tuesday are in oelde-trains.json beside this file, from the open timetable of DELFI e.V. through gtfs.de (CC BY 4.0).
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
/** The station of Neubeckum, where both stop too, and those of Clarholz and Herzebrock on the line past Lette, which allows 60 km/h. */
const NEUBECKUM = [-8531, -2667], CLARHOLZ = [3913, 8088], HERZEBROCK = [6365, 6065], SLOW = 60 / 3.6;
/** eurobahn runs Talents on RB 67: https://www.eurobahn.de/en/line-information/rb-67/. People see them only from a distance, so they have no inside. A train of three cars, 48 m long, is an estimate, and so are its colors, which are those of RB 69. */
const TALENT = { paint: ["#dfe2e2", "#dfe2e2", "#c9ccce", "#5f656b"], low: "#dfe2e2", doors: "#f3a41b" };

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
  /** Adds a way with its stops, each with a spot, how long trains wait and the side where their doors open, and then its trains. `known` is the stop that the timetable's times are for. */
  const run = (name, line, halts, known, set, mine) => {
    const at = [0];
    for (let i = 1; i < line.length; i++) at.push(at[i - 1] + hypot(line[i].x - line[i - 1].x, line[i].y - line[i - 1].y));
    const along = (spot) => { let best = [Infinity]; for (let i = 1; i < line.length; i++) { const [d, t] = segment(spot, [line[i - 1].x, line[i - 1].y], [line[i].x, line[i].y]); if (d < best[0]) best = [d, at[i - 1] + (at[i] - at[i - 1]) * t]; } return round(best[1]); };
    const own = { name, long: round(at.at(-1) * 10) / 10, stops: halts.map(([spot, ...how]) => [along(spot), ...how]) }, long = set.cars.reduce((s, c) => s + cars[c.replace(/^-/, "")].long + GAP, 0), time = timeline(own, long, set.speed);
    // When a train is there after it comes onto the map.
    let low = 0, high = time.total; for (let i = 0; i < 40; i++) { const m = (low + high) / 2; if (time.at(m) < own.stops[known][0] + long / 2 - 0.05) low = m; else high = m; }
    routes.push({ ...own, line: packed(line), hidden: [] });
    for (const [, of, arrival, , goal] of mine) trips.push([routes.length - 1, `${of.slice(0, 2)} ${of.slice(2)} ${goal}`, (round(arrival - low) + 86400) % 86400]);
  };
  for (const [way, spot, middle] of [["east", [-10, 5.4], -14], ["west", [-10, 9.4], -14]]) for (const name of Object.keys(HOW)) {
    const mine = times.trips.filter((t) => t[0] === way && t[1] === name.replace(" ", "")), east = way === "east";
    // Both platforms of Oelde are to the right of the trains that stop there, so the doors on that side open.
    const halts = [[NEUBECKUM, 60], [FRAME.from([middle, spot[1]]), HOW[name].wait, -1]];
    run(`${name} ${east ? "Bielefeld" : "Hamm"}`, route(FRAME.from(spot), east), east ? halts : halts.reverse(), east ? 1 : 0, sets[`${name} ${mine[0][4]}`], mine);
  }
  // RB 67. On its way east it is early in Herzebrock, so it waits there until it is due.
  Object.assign(cars, { "talent-end": { ...TALENT, long: 16.4, nose: 2.2 }, "talent-middle": { ...TALENT, long: 14.4 } });
  for (const goal of new Set(times.past.trips.map((t) => t[4]))) sets[`RB 67 ${goal}`] = { cars: ["talent-end", "talent-middle", "-talent-end"], speed: SLOW };
  for (const way of ["east", "west"]) {
    const mine = times.past.trips.filter((t) => t[0] === way), east = way === "east";
    run(`RB 67 ${east ? "Bielefeld" : "Münster"}`, route(CLARHOLZ, east, (l) => l.ref === "2013"), east ? [[CLARHOLZ, 60], [HERZEBROCK, 60]] : [[HERZEBROCK, 45], [CLARHOLZ, 60]], 0, sets[`RB 67 ${mine[0][4]}`], mine);
  }
  // Two trains come after midnight. Then the line rests until five in the morning.
  const late = times.trips.map((t) => t[2]).filter((t) => t < 3 * 3600), early = times.trips.map((t) => t[2]).filter((t) => t >= 3 * 3600);
  return { period: 86400, service: [Math.min(...early) - 600, 86400 + Math.max(...late) + 300], cars, trains: sets, routes, trips };
}
