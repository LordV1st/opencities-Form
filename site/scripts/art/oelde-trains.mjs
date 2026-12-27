// The trains that stop in Oelde, for its rails.json. Their times on a Tuesday are in oelde-trains.json beside this file, from the open timetable of DELFI e.V. through gtfs.de (CC BY 4.0).
// The timetable doesn't say which track a train uses or how long it is. Here trains keep to the right, so those toward Bielefeld stop at track 4 and those toward Hamm at track 5. An RE 6 has one set of four cars and an RB 69 one set of four.
import { readFileSync } from "node:fs";
import { timeline } from "../../../packages/opencities/src/engine/timetable.ts";
import { hypot, segment } from "./oelde-line.mjs";
import { FRAME } from "./oelde-station.mjs";

const { round } = Math, times = JSON.parse(readFileSync(new URL("oelde-trains.json", import.meta.url), "utf8"));
/** Both looks are read from open photos: an RRX of National Express, and a FLIRT of eurobahn. */
const cars = {
  "rrx-end": { long: 26.2, paint: ["#2b3442", "#2b3442", "#2b3442", "#9da1a5"], front: "#f1f3f5", doors: "#e8692a", nose: 2.6, bow: true },
  "rrx-middle": { long: 25.2, paint: ["#2b3442", "#2b3442", "#2b3442", "#9da1a5"], doors: "#e8692a", decks: 2 },
  "flirt-end": { long: 20.1, paint: ["#e7e9ea", "#e7e9ea", "#c9ccce", "#8f9498"], low: "#f0a51f", front: "#f0a51f", doors: "#f0a51f", nose: 2.4, bow: true },
  "flirt-middle": { long: 16.6, paint: ["#e7e9ea", "#e7e9ea", "#c9ccce", "#8f9498"], low: "#f0a51f", doors: "#f0a51f" },
};
const sets = { "RE 6": { cars: ["rrx-end", "rrx-middle", "rrx-middle", "-rrx-end"], speed: 44 }, "RB 69": { cars: ["flirt-end", "flirt-middle", "-flirt-middle", "-flirt-end"], speed: 42 } };
const GAP = 0.6;

export function trains({ route, packed }) {
  const routes = [], trips = [];
  for (const [way, spot, middle] of [["east", [-10, 5.4], -14], ["west", [-10, 9.4], -14]]) for (const name of Object.keys(sets)) {
    const line = route(FRAME.from(spot), way === "east"), at = [0], stop = FRAME.from([middle, spot[1]]);
    let best = [Infinity];
    for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], long = hypot(b.x - a.x, b.y - a.y), [d, t] = segment(stop, [a.x, a.y], [b.x, b.y]); if (d < best[0]) best = [d, at[i - 1] + long * t]; at.push(at[i - 1] + long); }
    const own = { name: `${name} ${way === "east" ? "Bielefeld" : "Hamm"}`, long: round(at.at(-1) * 10) / 10, stops: [[round(best[1]), name === "RE 6" ? 60 : 45]] }, long = sets[name].cars.reduce((s, c) => s + cars[c.replace(/^-/, "")].long + GAP, 0), time = timeline(own, long, sets[name].speed);
    // When a train is there after it comes onto the map.
    let low = 0, high = time.total; for (let i = 0; i < 40; i++) { const m = (low + high) / 2; if (time.at(m) < own.stops[0][0] + long / 2 - 0.05) low = m; else high = m; }
    const mine = times.trips.filter((t) => t[0] === way && t[1] === name.replace(" ", ""));
    routes.push({ ...own, line: packed(line), hidden: [] });
    for (const [, , arrival] of mine) trips.push([routes.length - 1, name, (round(arrival - low) + 86400) % 86400]);
  }
  // Two trains come after midnight. Then the line rests until five in the morning.
  const late = times.trips.map((t) => t[2]).filter((t) => t < 3 * 3600), early = times.trips.map((t) => t[2]).filter((t) => t >= 3 * 3600);
  return { period: 86400, service: [Math.min(...early) - 600, 86400 + Math.max(...late) + 300], cars, trains: sets, routes, trips };
}
