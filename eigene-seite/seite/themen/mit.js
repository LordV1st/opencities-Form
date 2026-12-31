import { localTransit } from "../fahrplan.js";
import { $, calm, make, refill } from "../bau.js";
import { BAHNHOF, board, ridesOf } from "../fahrten.js";

let /** What someone rides in, with the map's side of it as `map`, or null. */ trip = null, /** Counts the ways to a ride. */ turn = 0, page = null;
const HEADS = { train: "Zug ab Bahnhof Oelde", bus: "Bus ab Bahnhof Oelde", car: "Auto auf der A2" };

/** The bar on the map: what people ride in, where they look, and how they get out. */
const bar = () => {
  $("ride").hidden = !trip;
  if (!trip) return;
  const { name, line, foot, map, soon } = trip, look = make("button", "Blick nach vorn", { onclick: () => { map.ride(!map.front); bar(); } }), out = make("button", trip.what.track ? "Folgen beenden" : "Aussteigen", { onclick: leave });
  look.setAttribute("aria-pressed", map.front);
  $("ride").firstElementChild.replaceChildren(make("b", name), make("small", [line, soon ? "Gleich geht es los" : foot].filter(Boolean).join(" · ")));
  refill($("ride").lastElementChild, () => $("ride").lastElementChild.replaceChildren(look, out));
};
const tell = () => { bar(); page?.refresh(); };
const leave = () => trip?.map.leave();
const start = async (city, to) => {
  const mine = ++turn;
  leave();
  const map = await board(city, to, (over) => { if (trip?.map !== map) return; trip = null; tell(); if (over) page?.toast(to.over); });
  // A car doesn't wait until the view is there, so the view asks each time where it is by then.
  if (!map && mine === turn) page?.toast("Das Einsteigen hat nicht geklappt. Bitte noch einmal versuchen.");
  // A train or a bus stands with open doors first, so the bar says that it is about to leave.
  const leaves = to.waits && performance.now() + to.waits * 1000;
  return map && { pose: map.pose, landed: (there) => {
    if (mine !== turn || !there || !map.ride()) return map.leave();
    const own = trip = { ...to, line: map.preview ? "Vorschau · " + to.line : to.line, map, soon: leaves > performance.now() };
    tell();
    if (own.soon) setTimeout(() => { own.soon = false; if (trip === own) bar(); }, leaves - performance.now());
  } };
};

/** A ride in a train or a bus by the timetable, or in one of the cars on the motorway. */
export const mit = {
  id: "mit", name: "Mitfahren", group: "erleben", icon: "i-wheel", color: "#9b1c31",
  line: "Im Zug, im Bus oder auf der A2", words: ["Zug fahren", "Bus fahren", "Auto fahren", "Führerstand", "Lokführer", "Cockpit", "Fahrt", "Autobahn", "Simulator"], layer: "rails",
  on() {},
  off() { turn++; leave(); },
  near: ({ count, distance }) => (distance < 900 && count([{ at: BAHNHOF }], 250) ? 0.8 : 0),
  over: () => ({ at: BAHNHOF, facing: 20, distance: 330, rise: 0.5, lift: 5 }),
  now: () => trip?.short,
  panel(city, helpers) {
    page = helpers;
    const all = ridesOf(city), still = calm();
    return {
      text: trip ? `${trip.name}. Ziehen dreht den Blick.` : "Einsteigen und mitfahren, von hinten gesehen oder mit Blick nach vorn.",
      items: Object.entries(HEADS).flatMap(([kind, head]) => { const own = all.filter((r) => r.kind === kind); return own.length ? [{ head }, ...own.map((r) => ({ name: r.name, line: r.line, color: r.color, press: still ? null : () => helpers.visit(r) }))] : []; }),
      note: `${still ? "Dieses Gerät ist auf weniger Bewegung eingestellt. Darum fährt hier nichts. " : ""}Wer einsteigt, springt zur Abfahrt ${localTransit ? "laut VRR-Fahrplan mit verfügbaren Prognosen." : "im Beispielfahrplan. Echtzeit gibt es hier nicht."} Der Verkehr auf der A2 ist simuliert.`,
    };
  },
  /** `to` is one from the list, which may have left since then, or a bus that is out right now, from `busNow`. */
  visit: start,
};
