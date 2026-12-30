// Says in words how long an official weather warning holds. What it says itself stays as the Deutscher Wetterdienst wrote it.
// Works without the page, so it can be tested.
import { lightnessOf } from "../hell.mjs";
import { dayAfter, dayOf } from "./bau.js";
import { clock, dateOf } from "./laden.js";

/** "heute, 18:00 Uhr" or "31. Dezember, 06:00 Uhr". */
const at = (time, now) => {
  const day = dayOf(time), today = dayOf(now), near = [["heute", 0], ["morgen", 1], ["gestern", -1]].find(([, by]) => day === dayAfter(today, by))?.[0];
  return `${near ?? dateOf(time, now)}, ${clock(time)} Uhr`;
};

/** The warnings of an answer that still hold, or will. */
export const lasting = (list, now) => list.filter(({ until }) => until === null || until > now);
/** In a few words: until when it holds, or from when. */
export const spanOf = ({ from, until }, now) => (from > now ? `ab ${at(from, now)}` : until === null ? "bis auf Weiteres" : `bis ${at(until, now)}`);
/** What the page says below the words of a warning, as pairs of what and how much. */
export const rowsOf = ({ from, until, sent, level }, now) => [["Stufe", `${level} von 4`], ["Gilt ab", from && at(from, now)], ["Gilt bis", until === null ? "auf Weiteres" : at(until, now)], ["Ausgegeben", sent && at(sent, now)]].filter(([, value]) => value);
/** The strongest gusts that a warning expects right now, in kilometers an hour, or 0. */
export const gustsOf = (list, now) => Math.max(0, ...list.filter(({ from }) => from <= now).map(({ gusts }) => gusts ?? 0));
/** Whether dark or white signs are easier to see on a color such as "#fb8c00". */
export const inkOn = (color) => (lightnessOf(color) > 0.6 ? "#2a1310" : "#fff");
