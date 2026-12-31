// What our own sensors say right now. Two parts of the page show it: the theme "Messstellen" (themen/pegel.js), and the signs over
// the map, which show with that theme and with the button "Sensoren" (karte.js). The page asks only as long as one of them wants to know.
import { icon } from "./bau.js";
import { follow } from "./live.js";
import { briefly, exampleAt, GAUGES, readingOf, sensorsOf, shortly, signOf, valuesOf } from "./pegel.js";

export const BLUE = "#1f5f8b";
export const iconOf = ({ kind }) => ({ weather: "i-heat", soil: "i-leaf" })[kind] ?? "i-gauge";
const users = new Set();
let asking = null;
/** Who wants the signs over the map right now: the button, the theme or both. */
const wanted = new Set();
/** What the page asks for. It begins only when somebody wants to know. */
const live = () => (asking ??= follow("pegel", () => { for (const tell of users) tell(); }));

/** What each place says. Only a draft shows made-up numbers, and only as long as there are no real ones. Then `example` is true, and whatever shows them has to say so. `never` means that nothing came from there in the last week. */
const readings = () => {
  const now = live().now(), { fresh, loading, data } = live().state, real = fresh && Object.values(data).some((list) => list.length), example = AUSBLICK && !loading && !real, lists = example ? exampleAt(now) : fresh ? data : {};
  return Object.entries(GAUGES).map(([id, gauge]) => ({ id, ...gauge, example, now, never: fresh && !sensorsOf(id).some((s) => lists[s]?.length), reading: readingOf(id, lists, now) }));
};

/** What one of them says right now, in a few words. A weather station can have spoken a moment ago without saying anything that belongs there. */
export const valueOf = ({ example, reading }, words = briefly) => { const said = reading && !reading.old ? words(reading) : ""; return said ? `${example ? "Beispiel: " : ""}${said}` : live().state.loading ? "…" : "kein Wert"; };

export const sensors = {
  readings,
  /** Whether the first answer is still on its way, and whether the last question had none. */
  get state() { return live().state; },
  /** Keeps the numbers up to date until `leave`, and calls `tell` after every change. */
  use(tell) { users.add(tell); live().start(); },
  leave(tell) { users.delete(tell); if (!users.size) live().stop(); },
  /** Puts the signs over the map for `who`, with the numbers of right now. Where a place measures several things, an arrow on the sign says that there is more, and it shows once the mouse is on it. They go once nobody wants them any more. */
  signs(city, who, on) {
    if (on) wanted.add(who); else wanted.delete(who);
    city.readings(wanted.size ? readings().map((one) => {
      const [first, ...more] = one.reading && !one.reading.old ? valuesOf(one.reading) : [];
      return { id: one.id, ...signOf(one), name: one.name, color: BLUE, icon: icon(first?.icon ?? iconOf(one)), text: valueOf(one, shortly), turn: first?.heading, more: more.map(({ text, heading, ...it }) => ({ text, turn: heading, icon: icon(it.icon) })) };
    }) : []);
  },
};
