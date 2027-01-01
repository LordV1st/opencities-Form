import { follow } from "./live.js";
import { secondsIn } from "../../packages/opencities/src/engine/bus-times.ts";

// The public build keeps the example timetable until a production feed is available.
export const localTransit = ["localhost:4100", "127.0.0.1:4100", "[::1]:4100"].includes(globalThis.location?.host);
export const transitNote = localTransit ? "VRR · Fahrplan mit verfügbaren Prognosen, Position geschätzt" : "Beispielfahrplan, keine Echtzeit";
const zone = "Europe/Berlin";
const stamp = new Intl.DateTimeFormat("de-DE", { timeZone: zone, hour: "2-digit", minute: "2-digit" });
const white = ["#f1f1ec", "#c81026", "#57565a", "#b2b4b2"];
// Reserve instances on both through tracks. They are only used by the rolling timetable.
export function prepareRail(file) {
  Object.assign(file.cars, {
    iceHead: { long: 27, nose: 6, paint: white }, intercity: { long: 26.4, paint: white },
    engine: { long: 19, look: "loco", bow: true, paint: ["#bc2428", "#dbdbdb", "#42434a", "#737882"] },
    freight: { long: 17, look: "wagon", paint: ["#894f39", "#783e31", "#483c36", "#695852"] },
  });
  const coaches = Array(7).fill("intercity");
  Object.assign(file.trains, {
    ICE: { cars: ["iceHead", ...coaches, "-iceHead"], speed: 55 },
    IC: { cars: ["engine", ...coaches], speed: 50 },
    freight: { cars: ["engine", ...Array(20).fill("freight")], speed: 25 },
  });
  for (const route of [0, 2]) for (const model of ["ICE", "IC", "freight"]) {
    for (let i = 0; i < 4; i++) file.trips.push([route, model, 0]);
  }
  // The map only has as many trains of a model as the file has trips. Some destinations are there once a day, and the feed may have several of them at the same time.
  for (const [route, model] of new Map(file.trips.map((t) => [t[0] + t[1], t])).values())
    for (let n = file.trips.filter((t) => t[0] === route && t[1] === model).length; n < 4; n++) file.trips.push([route, model, 0]);
}

const points = {
  Oelde: [256, 257], Kottenstedte: [46, 47], Olympiahalle: [3], Unterstromberg: [67], Ehrenmal: [115, 116],
  Ostenfelde: [198], Hüfferstraße: [82], Bücker: [114], Brocker: [14], Kohlstette: [32], Samtholz: [236],
  Teckentrup: [36], Josef: [11], Raiffeisenstraße: [29],
};
const plain = name => name.toLowerCase().replace(/straße/g, "str").replace(/[^a-zäöüß0-9]/g, "");
// Match variants by destination, stop, direction and nearest printed departure.
// Original starts only select geometry. No sample trip is added to the service.
export function busStarts(file, events) {
  const starts = file.routes.map(() => []), used = new Set(), mapped = [];
  const order = Object.keys(points);
  for (const e of events.slice().sort((a,b) => order.indexOf(a.station) - order.indexOf(b.station) || Number(a.arrival) - Number(b.arrival))) {
    if (!points[e.station] || used.has(e.id)) continue;
    const choices = [];
    file.routes.forEach((r, i) => {
      if (file.lines[r.line].ref !== e.line || plain(r.to) !== plain(e.to)) return;
      r.calls.forEach(([stop,,come,go,due], j) => {
        if (!points[e.station].includes(stop) || (e.arrival ? j === 0 : due === -1)) return;
        // On a loop, match the first departure to the first visit if both are reported.
        if (j > 0 && !e.arrival && r.calls[0][0] === stop && events.some(other =>
          other.id === e.id && other.station === e.station && !other.arrival && other.plan > e.plan)) return;
        const offset = e.arrival ? come : go;
        const diff = Math.min(...r.starts.map(t => Math.abs(t + (e.arrival ? come : due) - secondsIn(zone, new Date(e.plan)))));
        choices.push({ i, offset, diff });
      });
    });
    const best = choices.sort((a,b) => a.diff - b.diff)[0];
    if (!best) continue;
    used.add(e.id);
    const start = Math.round(e.at / 1000) - best.offset;
    starts[best.i].push(start);
    mapped.push({ ...e, vehicle: { bus: best.i + ":" + start, departure: best.offset } });
  }
  return { starts: starts.map(a => a.sort((a,b) => a-b)), mapped };
}

/** "RE 6 Köln/Bonn Flughafen" and "RE 6 Flughafen Köln/Bonn Bf" are the same: the longest word of the destination decides. */
const sameTown = (model, name) => { const words = model.replace(/\(.*?\)|Hbf/g, " ").split(/[\s/]+/).slice(2); return name.includes(words.sort((a, b) => b.length - a.length)[0]); };
export function railTrips(file, { events, passing }, now) {
  const trips = [], board = [], busy = [[], []];
  for (const e of events) {
    if (e.arrival || !(e.station === "Oelde" && ["RE6","RB69"].includes(e.line) || e.station === "Clarholz" && e.line === "RB67")) continue;
    const east = /Minden|Bielefeld|Herford|Rheda|Gütersloh/.test(e.to);
    if (!east && !/Münster|Hamm|Düsseldorf|Köln|Dortmund|Essen|Duisburg/.test(e.to)) continue;
    const route = e.line === "RB67" ? east ? 4 : 5 : (east ? 0 : 2) + Number(e.line === "RB69");
    const name = e.line.replace(/\d/, " $&") + " " + e.to;
    // Each model has its destination on its front. Without one for this destination, any of the route will do.
    const models = file.trips.filter(t => t[0] === route).map(t => t[1]), model = models.find(m => sameTown(m, name)) ?? models[0];
    if (!model) continue;
    const stop = route >= 4 ? Number(!east) : Number(east);
    const arrival = events.find(a => a.arrival && a.station === e.station && a.line === e.line && a.id === e.id &&
      a.plan <= e.plan && e.plan - a.plan < 15 * 60000);
    // Without an arrival prediction, carry the departure delay back to the planned arrival.
    const planned = arrival?.plan ?? e.plan - file.routes[route].stops[stop][1] * 1000;
    const expected = arrival?.predicted ? arrival.at : planned + e.at - e.plan;
    // Keep a short stop even when the provider rounds both events to the same minute.
    // Keep an explicit arrival forecast even if the departure board still shows the plan.
    const at = arrival?.predicted ? expected : Math.min(expected, e.at - 15000);
    const leaves = Math.max(e.at, at + 15000);
    const dwell = Math.round((leaves - at) / 1000);
    const train = { id: e.id, route, model, name, at: secondsIn(zone, new Date(leaves)), stop, dwell };
    trips.push(train);
    if (route < 4) {
      busy[Number(east)].push({ ...e, at: leaves });
      board.push({ ...e, vehicle: { train }, name, at, plan: planned, leaves, predicted: Boolean(arrival?.predicted || e.predicted),
        estimated: !arrival || !arrival.predicted && e.predicted || at !== expected });
    }
  }
  const pass = (east, at, model, name, speed, id) => {
    const route = east ? 0 : 2;
    const train = { id, route, model, name, speed, pass: file.routes[route].stops[Number(east)][0], at: secondsIn(zone, new Date(at)) };
    if (Math.abs(at - now) <= 10 * 60000) trips.push(train);
    return { train };
  };
  for (const e of passing) {
    busy[Number(e.east)].push(e);
    const vehicle = pass(e.east, e.at, e.line.split(" ")[0], e.line, e.line.startsWith("ICE") ? 55 : 50, e.line + "/" + e.plan);
    board.push({ ...e, vehicle, name: e.line + " · Richtung " + (e.east ? "Bielefeld" : "Hamm"), through: true });
  }
  // Illustrative freight only in a gap bounded by two passenger services with forecasts.
  busy.forEach((list, direction) => {
    list.sort((a,b) => a.at - b.at);
    for (let i = 1; i < list.length; i++) {
      const a = list[i-1], b = list[i], gap = (b.at - a.at) / 60000;
      if (!a.predicted || !b.predicted || gap < 18 || gap > 40) continue;
      const at = (a.at + b.at) / 2;
      const vehicle = pass(Boolean(direction), at, "freight", "Güterzug · simuliert", 25, "freight/" + direction + "/" + a.plan + "/" + b.plan);
      board.push({ at, vehicle, name: "Güterzug Richtung " + (direction ? "Bielefeld" : "Hamm"), simulated: true });
    }
  });
  return { trips, board };
}

let buses, rails, feed, refresh, expiry;
export const prepareTransit = {
  bus(file) { file.rolling = true; buses = { ...file, routes: file.routes.map(r => ({ ...r })) }; },
  rail(file) { prepareRail(file); rails = file; },
};
export let info = localTransit ? "Fahrplan wird geladen …" : transitNote, stationTrains = [], stationBuses = [];
export function updateTransit(city) {
  if (!city || !localTransit) return;
  const state = feed?.state, now = Date.now();
  clearTimeout(expiry);
  const fresh = state?.fresh && now < state.expires;
  if (fresh) expiry = setTimeout(() => updateTransit(city), state.expires - now);
  const data = fresh ? state.data : { events: [], passing: [] };
  const { starts, mapped } = buses ? busStarts(buses, data.events) : { starts: [], mapped: [] };
  const { trips, board } = rails ? railTrips(rails, data, now) : { trips: [], board: [] };
  city.timetable(starts, trips, new Map(mapped.map(e => [e.vehicle.bus, e.id])));
  info = !fresh ? state?.failed || state?.data ? "Fahrplan derzeit nicht verfügbar." : "Fahrplan wird geladen …" :
    "VRR · Stand " + stamp.format(state.at) + (data.missing.length || state.failed ? " · Daten unvollständig" : "") + ". Positionen geschätzt. Güterzüge sind in Lücken zwischen Zugprognosen simuliert. Für sie liegen keine eigenen Positionsdaten vor.";
  stationTrains = board.sort((a,b) => a.at - b.at);
  stationBuses = mapped.filter(e => e.station === "Oelde" && !e.arrival).map(e => ({ ...e, name: e.line + " nach " + e.to }));
  refresh?.();
}
export function departures(now = Date.now(), buses = stationBuses) {
  const upcoming = buses.filter(e => e.at > now).sort((a,b) => a.at - b.at).slice(0,12);
  return upcoming.length ? [{ head: "Busse ab Bahnhof Oelde" }, ...upcoming.map(e => {
    const late = Math.round((e.at - e.plan) / 60000);
    const status = !e.predicted ? "Fahrplan" : late ? (late > 0 ? "+" : "") + late + " Min. · Plan " + stamp.format(e.plan) : "Prognose pünktlich";
    return { name: e.name, color: "#6a3d9a",
      line: stamp.format(e.at) + " · " + status };
  })] : [];
}
/** What „Daten und Genauigkeit“ says in the local preview. The page itself has the words for the public, where no real times are to be seen. */
const ABOUT = {
  bus: "Die lokale Vorschau nutzt den VRR-Fahrplan und verfügbare Prognosen für passende Buslinien und die Züge RE 6, RB 67 und RB 69. Die Karte schätzt Positionen zwischen Halten. Sie berechnet ICE- und IC-Durchfahrten aus den Zeiten derselben Zugnummer in Hamm und Gütersloh oder Bielefeld. Umleitungen können abweichen. Güterzüge sind simuliert.",
  mit: "Wer einsteigt, springt zur gewählten Abfahrt. Züge und Busse fahren in der lokalen Vorschau nach dem VRR-Fahrplan mit verfügbaren Prognosen. Wie schnell sie beschleunigen und bremsen, ist geschätzt.",
};
export function startTransit(city, redraw) {
  if (!localTransit) return;
  for (const [id, words] of Object.entries(ABOUT)) document.getElementById(`about-${id}`).content.querySelector("p").textContent = words;
  refresh = redraw;
  feed = follow("fahrplan", () => updateTransit(city));
  feed.start();
}
