// A timetable for the checks in the browser, which goes through `live/gtfs.js` like a real one. It is the same busy hour whenever
// they run: for the buses 7:20 on the day that `buses.json` was made for, and trains every few minutes.
import { readFileSync } from "node:fs";
import { answerOf, dayOf, midnight } from "./live/gtfs.js";
import { points } from "./seite/fahrplan.js";

const { routes, lines } = JSON.parse(readFileSync(new URL("../places/de/oelde/buses.json", import.meta.url), "utf8")), HOUR = 7 * 3600 + 20 * 60;
/** Trains by line and destination, with the minute of each half hour in which they leave, and the stations they come to. */
const TRAINS = [["RE6", "Minden(Westf)", 3, ["Hamm", "Oelde", "Gütersloh"]], ["RB69", "Hamm(Westf)Hbf", 8, ["Gütersloh", "Oelde", "Hamm"]], ["RE6", "Köln/Bonn Flughafen", 14, ["Gütersloh", "Oelde", "Hamm"]],
  ["RB69", "Bielefeld Hbf", 19, ["Hamm", "Oelde", "Gütersloh"]], ["RB67", "Münster(Westf)Hbf", 12, ["Gütersloh", "Clarholz"]], ["ICE 10", "Berlin Ostbahnhof", 11, ["Hamm", "Gütersloh"]]];

export function busyHour(now) {
  const day = dayOf(now), second = Math.round((now - midnight(day)) / 1000), trips = [], delays = new Map();
  const add = (id, line, to, calls, late) => { trips.push([day, [id, line, to, calls]]); if (late !== undefined) delays.set(`${id}/${day}`, { gone: late === "gone", calls: [], known: [{ seq: 0, come: late, go: late }] }); };
  routes.forEach((r, route) => r.starts.forEach((start) => {
    for (const station of Object.keys(points)) {
      const seq = r.calls.slice(0, -1).findIndex(([stop]) => points[station].includes(stop));
      if (seq >= 0) return add(`${route}-${start}`, lines[r.line].ref, r.to, [[station, seq, null, second + start + r.calls[seq][3] - HOUR]]);
    }
  }));
  for (let half = -2; half < 4; half++) TRAINS.forEach(([line, to, minute, stations], i) => {
    const at = second + (half * 30 + minute) * 60, middle = stations.length === 3 ? 1 : 0.5;
    // The second train is always late, and one is canceled.
    add(`${i}-${half}`, line, to, stations.map((s, k) => { const go = at + (k - middle) * 1200; return [s, k, go - 60, go]; }), i === 2 && half === 1 ? "gone" : half > 1 ? undefined : i === 1 ? 240 : 0);
  });
  return answerOf(trips, delays, now);
}
