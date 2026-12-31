// What our own sensors say right now. Two parts of the page show it: the theme "Wasserstand" (themen/pegel.js), and the signs over
// the map that the button "Sensoren" switches on (karte.js). The page asks only as long as one of them wants to know.
import { icon } from "./bau.js";
import { follow } from "./live.js";
import { centimeters, exampleAt, GAUGES, readingOf } from "./pegel.js";

export const BLUE = "#1f5f8b";
const users = new Set();
let asking = null;
/** What the page asks for. It begins only when somebody wants to know. */
const live = () => (asking ??= follow("pegel", () => { for (const tell of users) tell(); }));

/** What each gauge says. Only a draft shows made-up numbers, and only as long as there are no real ones. Then `example` is true, and whatever shows them has to say so. */
const readings = () => {
  const now = live().now(), { fresh, loading, data } = live().state, real = fresh && Object.values(data).some((list) => list.length), example = AUSBLICK && !loading && !real;
  return Object.entries(GAUGES).map(([id, gauge]) => ({ id, ...gauge, example, now, reading: readingOf(example ? exampleAt(now) : fresh ? data[id] : null, now) }));
};

/** The number of one of them right now, in a few words. */
export const valueOf = ({ example, reading }) => (!reading || reading.old ? (live().state.loading ? "…" : "kein Wert") : `${example ? "Beispiel: " : ""}${centimeters(reading.level)}`);

export const sensors = {
  readings,
  /** Whether the first answer is still on its way, and whether the last question had none. */
  get state() { return live().state; },
  /** Keeps the numbers up to date until `leave`, and calls `tell` after every change. */
  use(tell) { users.add(tell); live().start(); },
  leave(tell) { users.delete(tell); if (!users.size) live().stop(); },
  /** The signs over the map, for `readings` of the map. */
  signs: () => readings().map((one) => ({ id: one.id, at: one.sign.at, name: one.name, color: BLUE, icon: icon("i-gauge"), text: valueOf(one) })),
};
