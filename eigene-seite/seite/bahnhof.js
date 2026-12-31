// The station card shares the map's data. No separate requests or polling.
import { make } from "./bau.js";
import { stationTrains, stationBuses, localTransit, info } from "./fahrplan.js";
import { waiting } from "./zugtafel.js";
import { secondsIn, until } from "../../packages/opencities/src/engine/bus-times.ts";

const zone = "Europe/Berlin";
const time = new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: zone });
const faces = ["Züge", "Durchfahrten", "Busse"];

export function stationRows(trains, buses, mode, now) {
  const events = mode === 2 ? buses : mode === 1 ? trains.filter(e => e.through || e.simulated) : trains;
  return events.filter(e => waiting(e, now) !== null).sort((a,b) => a.at - b.at).slice(0, 10);
}

// Without the local feed, show only the next departures the map actually offers.
function examples(city) {
  const now = Date.now(), { trains, buses } = city.rides([51.82905, 8.1433], 150);
  const event = e => ({ vehicle: e.line ? { bus: e.trip } : { train: e.trip }, name: e.name ?? e.line + " " + e.to, at: now + until(e.at, secondsIn(zone, new Date(now))) * 1000, example: true });
  return [trains.map(event), buses.map(event)];
}

export function followRide(e) {
  const bus = "bus" in e.vehicle;
  const line = (e.simulated ? "Simulation" : e.through ? "Durchfahrt ca." : e.leaves ? "Ankunft" : "Abfahrt") + " " + time.format(e.at);
  return { kind: bus ? "bus" : "train", what: { ...e.vehicle, track: true }, name: e.name, short: e.line ?? e.name,
    line, foot: e.example ? "Beispielfahrplan" : e.simulated ? "Simuliert" : "Position geschätzt", waits: 0,
    over: bus ? "Hier endet die Busfahrt." : "Der Zug hat den Kartenrand erreicht." };
}

// Local metres along the two platform edges in Oelde (rails.json, floors).
export function atStation(east, south) {
  const across = -south - 0.265 * east;
  return east >= -230 && east <= 6 && across >= 406 && across <= 441;
}

function entry(e, follow) {
  const row = make("li"), when = make("div"), words = make("div"), count = make("b");
  const kind = e.simulated ? "Güterzug · Simulation" : e.through ? "Durchfahrt · ca." : e.leaves ? e.estimated ? "Ankunft · ca." : "Ankunft" : "Abfahrt";
  const delta = Math.round((e.at - e.plan) / 60000);
  const status = e.simulated || e.example ? "" : !e.predicted ? "Fahrplan" : delta ? (delta > 0 ? "+" : "") + delta + " Min." : "pünktlich";
  const label = make("small", status);
  if (delta > 0 && e.predicted) label.className = "delay";
  when.append(make("b", time.format(e.at)), label);
  const line = e.simulated ? "Güterzug" : e.line?.replace(/^(RE|RB)(\d)/, "$1 $2") ?? "";
  const title = e.simulated ? e.name.replace(/^Güterzug /, "") : e.through ? e.name.split(" · ").at(-1) : e.to || e.name;
  words.append(make("b", title), make("small", kind + (e.leaves ? " · Ab " + time.format(e.leaves) : "")));
  const action = make("button", "", { type: "button", title: "Fahrzeug folgen", onclick: () => follow(followRide(e)) });
  action.setAttribute("aria-label", e.name + " um " + time.format(e.at) + " folgen" + (e.simulated ? " (Simulation)" : ""));
  action.append(when, make("strong", line), words, count);
  row.append(action);
  return { row, count };
}

export function stationCard(city, follow) {
  if (document.querySelector(".station-board[open]")) return;
  const box = make("dialog", "", { className: "station-board" });
  box.setAttribute("aria-label", "Bahnhof Oelde");
  const header = make("header"), clock = make("time");
  const close = make("button", "×", { onclick: () => box.close() });
  close.setAttribute("aria-label", "Tafel schließen");
  header.append(make("h2", "Bahnhof Oelde"), clock, close);
  const controls = make("nav"), list = make("ol"), note = make("footer"), labels = make("div");
  labels.append(...["Zeit", "Linie", "Ziel / Richtung", "Wartezeit"].map(text => make("span", text)));
  let mode = 0, visible = [], trains, buses, source;
  const tabs = faces.map((name, i) => make("button", name, { onclick: () => {
    mode = i;
    list.scrollTop = 0;
    tick(true);
  } }));
  controls.append(...tabs);
  const fullTime = new Intl.DateTimeFormat("de-DE", { timeStyle: "medium", timeZone: zone });
  function tick(force = false) {
    const now = Date.now();
    clock.textContent = fullTime.format(now);
    if (localTransit) [trains, buses] = [stationTrains, stationBuses];
    else if (!trains || force) [trains, buses] = examples(city);
    const shown = stationRows(trains, buses, mode, now);
    if (force || source !== info || visible.length !== shown.length || shown.some((e,i) => visible[i].event !== e)) {
      source = info;
      tabs.forEach((tab,i) => tab.setAttribute("aria-pressed", String(mode === i)));
      visible = shown.map(event => ({ event, ...entry(event, ride => { box.close(); follow(ride); }) }));
      const empty = info.startsWith("Fahrplan ") ? info : "Keine weiteren Fahrten in diesem Zeitraum.";
      list.replaceChildren(...(shown.length ? visible.map(v => v.row) : [make("li", empty)]));
      note.textContent = localTransit ? info.split(". ")[0] + (mode === 2 ? " · Abfahrten am Busbahnhof" : " · Durchfahrten geschätzt · Güterzüge simuliert") : info;
    }
    for (const { event, count } of visible) count.textContent = waiting(event,now).replace(/ Min\.$/, "");
  }
  box.append(header, controls, labels, list, make("p", "Fahrt auswählen, um dem Fahrzeug zu folgen"), note);
  box.onclick = e => { if (e.target === box) box.close(); };
  document.body.append(box);
  tick(true);
  box.showModal();
  const timer = setInterval(() => { if (!document.hidden) tick(); }, 1000);
  box.onclose = () => { clearInterval(timer); box.remove(); city.select(null); };
}
