// The station card shares the map's data. No separate requests or polling.
import { make } from "./bau.js";
import { stationTrains, stationBuses, info, said, callWords, lateBy, lateWords } from "./fahrplan.js";
import { whither } from "./fahrten.js";
import { waiting } from "./zugtafel.js";

const zone = "Europe/Berlin";
/** The tabs by what they show. */
const TRAINS = 0, THROUGH = 1, BUSES = 2, faces = ["Züge", "Durchfahrten", "Busse"];

export function stationRows(trains, buses, mode, now) {
  const events = mode === BUSES ? buses : mode === THROUGH ? trains.filter(e => e.through || e.simulated) : trains;
  return events.filter(e => waiting(e, now) !== null).sort((a,b) => a.at - b.at).slice(0, 10);
}

export function followRide(e) {
  const bus = "bus" in e.vehicle;
  const line = callWords(e.simulated ? { ...e.calls[0], what: "Simulation" } : e.calls[0]);
  return { kind: bus ? "bus" : "train", what: { ...e.vehicle, track: true }, name: e.name, short: e.line ?? e.name,
    line, foot: e.simulated ? "Simuliert" : "Position geschätzt", waits: 0,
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
  const row = make("li"), count = make("b", "", { className: "wait" }), ride = make("span", "", { className: "ride" });
  const action = make("button", "", { type: "button", title: "Fahrzeug folgen" });
  row.append(action);
  const cell = { row, count, action, update };
  action.onclick = () => follow(followRide(cell.event));
  function update(e) {
    cell.event = e;
    const title = e.simulated ? e.name : e.through ? e.name.split(" · ").at(-1) : whither(e.to || e.name);
    // The spaces inside a line's name don't break, except between the two of a coupled train.
    const line = e.line?.replace(/^(RE|RB)(\d)/, "$1 $2").replace(/([A-Z]) (?=\d)/g, "$1\u00a0");
    ride.replaceChildren(count, ...line ? [make("strong", line)] : [], make("b", title));
    const calls = e.calls.map(({ what, plan, planAbout, at, about }) => {
      const late = plan && at ? lateBy(at, plan) : undefined, words = !plan ? "simuliert" : at ? lateWords(late) : "unbekannt";
      const planned = plan && said(plan, planAbout), expected = at && said(at, about), className = late === undefined ? "" : late > 0 ? "late" : "fine";
      return {
        cells: [make("span", what), make("span", planned ?? "–"), make("b", expected ?? "–", { className }), make("span", words, { className })],
        spoken: [what, planned && "nach Plan " + planned, expected && "erwartet " + expected, late > 0 ? late + " Min. Verspätung" : expected ? words : "Verspätung " + words].filter(Boolean).join(", "),
      };
    });
    action.replaceChildren(ride, ...calls.flatMap((c) => c.cells));
    action.setAttribute("aria-label", `${e.name}: ${calls.map((c) => c.spoken).join("; ")}; folgen`);
  }
  return cell;
}

/** The board of the station. `ways` are the buttons below it. Each closes the board first, because nothing else can be seen or used while it is open. */
export function stationCard(city, follow, ways) {
  if (document.querySelector(".station-board[open]")) return;
  const box = make("dialog", "", { className: "station-board" });
  box.setAttribute("aria-label", "Bahnhof Oelde");
  // The browser says later that a dialog has closed. What comes next, such as the card of another place, must not be closed by that.
  const shut = () => { if (!box.isConnected) return; clearInterval(timer); box.remove(); city.select(null); };
  const header = make("header"), clock = make("time");
  const close = make("button", "×", { onclick: () => box.close() });
  close.setAttribute("aria-label", "Tafel schließen");
  header.append(make("h2", "Bahnhof Oelde"), clock, close);
  const controls = make("nav"), list = make("ol"), note = make("footer"), labels = make("div", "", { className: "labels" });
  labels.append(...["Fahrt", "Plan", "Erwartet", "Verspätung"].map(text => make("span", text)));
  let mode = TRAINS, visible = [], source;
  const tabs = faces.map((name, i) => make("button", name, { onclick: () => {
    mode = i;
    list.scrollTop = 0;
    tick(true);
  } }));
  controls.append(...tabs);
  const fullTime = new Intl.DateTimeFormat("de-DE", { timeStyle: "medium", timeZone: zone });
  function tick(force = false) {
    const now = Date.now();
    const shown = stationRows(stationTrains, stationBuses, mode, now);
    if (force || source !== info || visible.length !== shown.length || shown.some((e,i) => visible[i].event !== e)) {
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
      if (!shown.length) list.replaceChildren(make("li", info.missing ?? "Keine weiteren Fahrten in diesem Zeitraum."));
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
      note.textContent = info.source + (mode === BUSES ? " · Abfahrten am Busbahnhof" : " · Durchfahrten geschätzt · Güterzüge simuliert");
    }
    clock.textContent = fullTime.format(now);
    for (const { event, count } of visible) count.textContent = waiting(event, now, "bus" in event.vehicle ? "fährt in" : "kommt in", "");
  }
  box.append(header, controls, labels, list, make("p", "Fahrt auswählen, um dem Fahrzeug zu folgen"), ways, note);
  ways.addEventListener("click", e => { if (e.target.closest("button")) shut(); }, true);
  box.onclick = e => { if (e.target === box) box.close(); };
  document.body.append(box);
  tick(true);
  box.showModal();
  const timer = setInterval(() => { if (!document.hidden) tick(); }, 1000);
  box.onclose = shut;
}
