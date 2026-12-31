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
  const clock = secondsIn(zone, new Date(now));
  const event = e => {
    const parts = e.name?.match(/^(\S+ \d+) (.+)$/);
    return { id: (e.line ? "bus/" : "train/") + e.trip, line: e.line ?? parts?.[1], to: e.to ?? parts?.[2],
      vehicle: e.line ? { bus: e.trip } : { train: e.trip }, name: e.name ?? e.line + " " + e.to,
      at: Math.round(now + until(e.at, clock) * 1000), example: true };
  };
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

function keyOf(e) {
  return e.id ?? e.vehicle.train.id;
}

function entry(follow) {
  const row = make("li"), when = make("div"), words = make("div"), count = make("b"), service = make("strong");
  const action = make("button", "", { type: "button", title: "Fahrzeug folgen" });
  action.append(when, service, words, count);
  row.append(action);
  const cell = { row, count, action, update };
  action.onclick = () => follow(followRide(cell.event));
  function update(e) {
    cell.event = e;
    const kind = e.simulated ? "Güterzug · Simulation" : e.through ? "Durchfahrt · ca." : e.leaves ? e.estimated ? "Ankunft · ca." : "Ankunft" : "Abfahrt";
    const delta = Math.round((e.at - e.plan) / 60000);
    const status = e.simulated || e.example ? "" : !e.predicted ? "Fahrplan" : delta ? (delta > 0 ? "+" : "") + delta + " Min." : "pünktlich";
    const label = make("small", status);
    if (delta > 0 && e.predicted) label.className = "delay";
    when.replaceChildren(make("b", time.format(e.at)), label);
    const line = e.simulated ? "Güterzug" : e.line?.replace(/^(RE|RB)(\d)/, "$1 $2") ?? "";
    const title = e.simulated ? e.name.replace(/^Güterzug /, "") : e.through ? e.name.split(" · ").at(-1) : e.to || e.name;
    words.replaceChildren(make("b", title), make("small", kind + (e.leaves ? " · Ab " + time.format(e.leaves) : "")));
    action.setAttribute("aria-label", e.name + " um " + time.format(e.at) + " folgen" + (e.simulated ? " (Simulation)" : ""));
    service.textContent = line;
  }
  return cell;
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
    else [trains, buses] = examples(city);
    const shown = stationRows(trains, buses, mode, now);
    if (force || source !== info || visible.length !== shown.length || shown.some((e,i) => localTransit ? visible[i].event !== e : keyOf(visible[i].event) !== keyOf(e))) {
      source = info;
      tabs.forEach((tab,i) => tab.setAttribute("aria-pressed", String(mode === i)));
      const focused = visible.findIndex(cell => cell.action === document.activeElement);
      const old = new Map(visible.map(cell => [keyOf(cell.event), cell]));
      const active = visible[focused];
      visible = shown.map(event => {
        const cell = old.get(keyOf(event)) ?? entry(ride => { box.close(); follow(ride); });
        cell.update(event);
        return cell;
      });
      const empty = info.startsWith("Fahrplan ") ? info : "Keine weiteren Fahrten in diesem Zeitraum.";
      if (!shown.length) list.replaceChildren(make("li", empty));
      else {
        for (const [i, cell] of visible.entries()) {
          if (list.children[i] !== cell.row) list.insertBefore(cell.row, list.children[i] ?? null);
        }
        while (list.children.length > visible.length) list.lastChild.remove();
      }
      if (active && document.activeElement !== active.action) {
        const next = visible.includes(active) ? active : visible[Math.min(focused, visible.length - 1)];
        (next?.action ?? tabs[mode]).focus();
      }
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
