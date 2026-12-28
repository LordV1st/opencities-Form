import { $, make, refill } from "../bau.js";
import { BAHNHOF, board, busNow, ridesOf } from "../fahrten.js";

let /** What someone rides in, with the map's side of it, or null. */ trip = null, on = null, /** Counts the ways to a ride. */ turn = 0, page = null;
const calm = () => Boolean(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
const HEADS = { train: "Zug ab Bahnhof Oelde", bus: "Bus ab Bahnhof Oelde", car: "Auto auf der A2" };

/** The bar on the map: what people ride in, where they look, and how they get out. */
const bar = () => {
  $("ride").hidden = !on;
  if (!on) return;
  const front = Boolean(trip.now?.front), look = make("button", "Blick nach vorn", { onclick: () => { trip.ride(!front); bar(); } }), out = make("button", "Aussteigen", { onclick: leave });
  look.setAttribute("aria-pressed", front);
  $("ride").firstElementChild.replaceChildren(make("b", on.name), make("small", [on.line, on.foot].filter(Boolean).join(" · ")));
  refill($("ride").lastElementChild, () => $("ride").lastElementChild.replaceChildren(look, out));
};
const tell = () => { bar(); page?.refresh(); };
const leave = () => trip?.leave();
const start = async (city, to) => {
  const mine = ++turn;
  leave();
  const its = await board(city, to, (gone) => { if (trip !== its) return; trip = on = null; tell(); if (gone) page?.toast(to.over); });
  if (!its) return null;
  let last = its.pose();
  return {
    // A car doesn't wait until the view is there.
    pose: () => (last = its.pose() ?? last),
    landed: (there) => { if (mine !== turn || !there || !its.ride()) return its.leave(); trip = its; on = to; tell(); },
  };
};

/** A ride in a train or a bus by the timetable, or in one of the cars on the motorway. */
export const mit = {
  id: "mit", name: "Mitfahren", short: "Mitfahren", group: "unterwegs", icon: "i-wheel", color: "#9b1c31",
  line: "Im Zug, im Bus oder auf der A2", words: ["Zug fahren", "Bus fahren", "Auto fahren", "Führerstand", "Lokführer", "Cockpit", "Fahrt", "Autobahn", "A2", "Simulator"], layer: "rails",
  on() {},
  off() { turn++; leave(); },
  near: ({ at: [lat, lon], distance }) => (distance < 900 && Math.hypot(lat - BAHNHOF[0], (lon - BAHNHOF[1]) * 0.62) * 111320 < 250 ? 0.8 : 0),
  over: () => ({ at: BAHNHOF, facing: 20, distance: 330, rise: 0.5, lift: 5 }),
  now: () => on?.short ?? mit.short,
  panel(city, helpers) {
    page = helpers;
    const all = ridesOf(city), still = calm();
    return {
      text: on ? `${on.name}. Ziehen dreht den Blick.` : "Einsteigen und mitfahren, von hinten gesehen oder mit Blick nach vorn.",
      items: Object.entries(HEADS).flatMap(([kind, head]) => { const own = all.filter((r) => r.kind === kind); return own.length ? [{ head }, ...own.map(({ id, name, line, color }) => ({ name, line, color, press: still ? null : () => helpers.visit(id) }))] : []; }),
      note: `${still ? "Dieses Gerät ist auf weniger Bewegung eingestellt. Darum fährt hier nichts. " : ""}Wer einsteigt, springt zur Abfahrt im Beispielfahrplan. Echtzeit gibt es hier nicht, und der Verkehr auf der A2 ist simuliert.`,
    };
  },
  /** `id` is one from the list, or "jetzt|" and the trip of a bus that is out right now. */
  async visit(city, id) { const to = id.startsWith("jetzt|") ? busNow(city, id.slice(6)) : ridesOf(city).find((r) => r.id === id); return (to && (await start(city, to))) ?? { pose: mit.over() }; },
};
