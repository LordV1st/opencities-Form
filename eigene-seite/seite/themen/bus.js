import { trainPanel } from "../zugtafel.js";
import { info, departures, stationBuses, stationTrains, localTransit } from "../fahrplan.js";
import { make, TAP } from "../bau.js";

/** True for the ways of all lines, or the number of the one line that someone chose. */
let shown = true;
/** "HC-Herzebrock, Josefschule" is a stop of the timetable. People know the town. */
const town = (stop) => stop.split(",")[0].replace(/^HC-/, "").replace(/^Oelde-/, "").replace(/ \(.*\)$/, "");
/** Hamlets that few people would look for. */
const SMALL = ["Pixel", "Samtholz"];
const goes = (to) => { const towns = [...new Set(to.map(town))].filter((t) => t !== "Oelde" && !SMALL.includes(t)); return towns.length ? towns.slice(0, 3).join(", ") : "in Oelde"; };

export const bus = {
  id: "bus", name: "Busse und Bahn", short: "Busse", group: "alltag", icon: "i-bus", color: "#6a3d9a",
  line: "Linien, Haltestellen und Fahrplan", words: ["Buslinien", "Linien", "Zug", "Züge", "Fahrplan", "Abfahrt", "ÖPNV", "Nahverkehr", "RVM", ...(localTransit ? ["ICE", "IC", "Durchfahrten", "Ankunft", "Zugtafel", "Wartezeit", "Verspätungen", "Güterzüge"] : [])], layer: "buses",
  on: (city) => city.busLines(shown === true ? true : [shown]),
  off: (city) => { shown = true; city.busLines(false); },
  near: ({ within }) => within("Haltestelle") / 2,
  over: ({ above }) => above(1500),
  panel(city, { refresh, look }) {
    const choose = (ref) => { shown = shown === ref ? true : ref; bus.on(city); refresh(); };
    const now = Date.now();
    const next = Math.min(...stationBuses.filter(e => e.at > now).map(e => e.at));
    const lead = localTransit ? trainPanel(stationTrains, info, () => look({ at: [51.82908, 8.14205], facing: 340, distance: 290, rise: 0.53, lift: 4 }), next, refresh) : null;
    return {
      lead,
      text: `Für die nächsten Abfahrten eine Haltestelle ${TAP}, für die nächsten Halte einen Bus. Eine Linie aus der Liste zeigt nur ihren Weg.`,
      legend: city.buses().lines.map(({ ref, color, to }) => ({ mark: make("b", ref, { className: "ref" }), color, name: goes(to), press: () => choose(ref), pressed: shown === ref })),
      items: departures(now), note: info,
    };
  },
};
