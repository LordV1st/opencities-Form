// The way of the sun over Oelde on any day of the year, and what to say about it. Works without the page, so it can be tested.
import { wayOf } from "./bau.js";
import { dateOf } from "./laden.js";
import { dayOver, minutesAt, momentOf, sunAt, timeOf } from "./licht.js";

/** The longest and the shortest day, as month and day. The way of the sun never leaves what lies between them. */
const LONGEST = [6, 21], SHORTEST = [12, 21];
/** When the clocks in Oelde show so many minutes since midnight on another day of this year, given as month and day. */
export const onDay = ([month, day], minutes, now) => momentOf(minutes, Date.UTC(new Date(now).getUTCFullYear(), month - 1, day, 12));
/** The way of the sun over the day of `when`, as `city.sunpath` draws it: with a dot at every full hour, and between its ways on the longest and the shortest day. `day` is what `dayOver` says about it. */
export function wayOver(at, when, day) {
  const midnight = momentOf(0, when), { rise, set } = day, sunOf = (minutes, from = midnight) => sunAt(at, from + minutes * 60_000), hours = [];
  /** The sun at so many moments from its rise to its set, as evenly apart as on any other day. */
  const along = ({ rise, set }, from) => Array.from({ length: 73 }, (_, i) => sunOf(rise + ((set - rise) * i) / 72, from));
  // A name close to the rise or the set would lie over theirs.
  for (let m = Math.ceil(rise / 60) * 60; m <= set; m += 60) hours.push({ ...sunOf(m), ...(m % 180 === 0 && Math.min(m - rise, set - m) > 75 && { name: String(m / 60) }) });
  return {
    path: along(day, midnight), hours: [{ ...sunOf(rise), name: timeOf(rise) }, ...hours, { ...sunOf(set), name: timeOf(set) }], winds: ["N", "O", "S", "W"],
    year: [LONGEST, SHORTEST].map((edge) => { const from = onDay(edge, 0, when); return along(dayOver(at, from), from); }),
  };
}
/** How high a house is whose shadow people can picture, in meters. */
const HOUSE = 8;
/** Where the sun stands at a moment and how long shadows are, or when it rises or has set, in a sentence or two. `day` is what `dayOver` says about that day. */
export function wordsOn(at, when, { rise, set }) {
  const minutes = minutesAt(when), day = `Am ${dateOf(when, when)}`, side = (moment) => `im ${wayOf(sunAt(at, moment).toward)}en`;
  if (minutes < rise || minutes > set) { const [edge, how] = minutes < rise ? [rise, "auf"] : [set, "unter"]; return `${day} geht die Sonne um ${timeOf(edge)} Uhr ${side(momentOf(edge, when))} ${how}.`; }
  const { up } = sunAt(at, when), long = HOUSE / Math.tan((up * Math.PI) / 180);
  return `${day} um ${timeOf(minutes)} Uhr steht die Sonne ${side(when)}, ${up < 1 ? "knapp über dem Horizont" : `${Math.round(up)} Grad hoch`}. Ein ${HOUSE}\u00a0m hohes Haus wirft einen ${up <= 0 || long > 100 ? "über 100" : Math.round(long)}\u00a0m langen Schatten.`;
}

/** The days to choose from: today, and those on which a season begins. */
export const DAYS = [{ name: "Heute" }, ...[["März", 3], ["Juni", 6], ["Sept.", 9], ["Dez.", 12]].map(([name, month]) => ({ name, on: [month, 21] }))];
/** Noon on one of them, as a moment. */
export const noonOn = ({ on: day }, now = Date.now()) => (day ? onDay(day, 720, now) : momentOf(720, now));
