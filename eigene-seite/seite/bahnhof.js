// The station card shares the map's data. No separate requests or polling.
import { make } from "./bau.js";
import { stationTrains, stationBuses, localTransit, info } from "./fahrplan.js";
import { BAHNHOF, tidy } from "./fahrten.js";
import { waiting } from "./zugtafel.js";
import { secondsIn, until } from "../../packages/opencities/src/engine/bus-times.ts";

const zone = "Europe/Berlin";
const time = new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: zone });
/** The tabs by what they show. The example timetable has no trains that pass through. */
const TRAINS = 0, THROUGH = 1, BUSES = 2, faces = ["Züge", "Durchfahrten", "Busse"];

export function stationRows(trains, buses, mode, now) {
  const events = mode === BUSES ? buses : mode === THROUGH ? trains.filter(e => e.through || e.simulated) : trains;
  return events.filter(e => waiting(e, now) !== null).sort((a,b) => a.at - b.at).slice(0, 10);
}

// Without the local feed, show only the next departures the map actually offers.
function examples(city) {
  const now = Date.now(), { trains, buses } = city.rides(BAHNHOF, 150);
  const clock = secondsIn(zone, new Date(now));
  const event = e => {
    const parts = e.name?.match(/^(\S+ \d+) (.+)$/);
    return { id: (e.line ? "bus/" : "train/") + e.trip, line: e.line ?? parts?.[1], to: e.to === "Oelde, Bahnhof" ? "Runde durch Oelde" : tidy(e.to ?? parts?.[2] ?? ""),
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
  action.append(when, service, words, ...(localTransit ? [count] : []));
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

/** The board of the station. `ways` are the buttons below it. Each closes the board first, because nothing else can be seen or used while it is open. */
export function stationCard(city, follow, ways) {
  if (document.querySelector(".station-board[open]")) return;
  const box = make("dialog", "", { className: localTransit ? "station-board" : "station-board sample" });
  box.setAttribute("aria-label", "Bahnhof Oelde");
  // The browser says later that a dialog has closed. What comes next, such as the card of another place, must not be closed by that.
  const shut = () => { if (!box.isConnected) return; clearInterval(timer); box.remove(); city.select(null); };
  const header = make("header"), clock = make("time");
  const close = make("button", "×", { onclick: () => box.close() });
  close.setAttribute("aria-label", "Tafel schließen");
  header.append(make("h2", "Bahnhof Oelde"), ...(localTransit ? [clock] : []), close);
  const controls = make("nav"), list = make("ol"), note = make("footer"), labels = make("div", "", { className: "labels" });
  labels.append(...["Zeit", "Linie", "Ziel / Richtung", ...(localTransit ? ["Wartezeit"] : [])].map(text => make("span", text)));
  let mode = TRAINS, visible = [], trains, buses, source;
  const tabs = faces.map((name, i) => make("button", name, { onclick: () => {
    mode = i;
    list.scrollTop = 0;
    tick(true);
  } }));
  controls.append(...tabs.filter((_, i) => localTransit || i !== THROUGH));
  const fullTime = new Intl.DateTimeFormat("de-DE", { timeStyle: "medium", timeZone: zone });
  function tick(force = false) {
    const now = Date.now();
    [trains, buses] = localTransit ? [stationTrains, stationBuses] : examples(city);
    const shown = stationRows(trains, buses, mode, now);
    if (force || source !== info || visible.length !== shown.length || shown.some((e,i) => localTransit ? visible[i].event !== e : keyOf(visible[i].event) !== keyOf(e))) {
      source = info;
      tabs.forEach((tab,i) => tab.setAttribute("aria-pressed", String(mode === i)));
      const focused = visible.findIndex(cell => cell.action === document.activeElement);
      const old = new Map(visible.map(cell => [keyOf(cell.event), cell]));
      const active = visible[focused];
      visible = shown.map(event => {
        const cell = old.get(keyOf(event)) ?? entry(ride => { shut(); follow(ride); });
        cell.update(event);
        return cell;
      });
      const loading = !localTransit && !(mode === BUSES ? city.buses() : city.trains()), empty = loading ? "Der Fahrplan lädt noch …" : info.startsWith("Fahrplan ") ? info : "Keine weiteren Fahrten in diesem Zeitraum.";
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
      if (localTransit) note.textContent = info.split(". ")[0] + (mode === BUSES ? " · Abfahrten am Busbahnhof" : " · Durchfahrten geschätzt · Güterzüge simuliert");
    }
    // A countdown would make the example look like the real thing.
    if (!localTransit) return;
    clock.textContent = fullTime.format(now);
    for (const { event, count } of visible) count.textContent = waiting(event,now).replace(/ Min\.$/, "");
  }
  const sample = make("p", `Beispielfahrplan vom ${document.body.dataset.fahrplan}, keine Echtzeit. So fahren Züge und Busse auf der Karte jeden Tag.`, { className: "example" });
  box.append(header, ...(localTransit ? [] : [sample]), controls, labels, list, make("p", "Fahrt auswählen, um dem Fahrzeug zu folgen"), ways, ...(localTransit ? [note] : []));
  ways.addEventListener("click", e => { if (e.target.closest("button")) shut(); }, true);
  box.onclick = e => { if (e.target === box) box.close(); };
  document.body.append(box);
  tick(true);
  box.showModal();
  const timer = setInterval(() => { if (!document.hidden) tick(); }, localTransit ? 1000 : 3000);
  box.onclose = shut;
}
