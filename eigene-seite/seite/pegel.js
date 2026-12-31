// The gauges in the waters of Oelde: where they are, and what their numbers say in words. Works without the page, so it can be
// tested.
import { number } from "./bau.js";

const HOUR = 3_600_000;
/** How far back the numbers go, in milliseconds. */
export const SPAN = 24 * HOUR;
/** A number older than this doesn't say how high the water stands now, in milliseconds. The sensor speaks once an hour, and about every second message got lost on the way in December 2026. */
export const STALE = 4 * HOUR;
/** Water that changed by less than this within an hour stays as it is, in centimeters. Waves alone move it by one. */
const CALM = 2;

/** Where the cistern lies in front of the Axtbach-Arena, from an arrow that its operator drew on a picture of the map, so by some 3 m wrong. */
const CISTERN = [51.82753, 8.15605];
/** Each gauge by its id. `at` is where it measures, and `sign` where the map puts up a sign for it, on the bank. `tank` is for one that nobody needs to fear a flood from. */
export const GAUGES = {
  "klipp-klapp": { name: "Axtbach am Klipp Klapp", place: "Vier-Jahreszeiten-Park", at: [51.81832, 8.1434], sign: { at: [51.81834, 8.14334], facing: 180 } },
  zisterne: { name: "Zisterne an der Axtbach-Arena", place: "Unter der Erde vor der Halle", tank: true, at: CISTERN, sign: { at: CISTERN, facing: 165 } },
};

export const centimeters = (n) => `${number(n)} cm`;
/** What the numbers of a gauge say: the last one with its time, how it changed within an hour, and the lowest and the highest. `old` means that nobody knows how high the water is now, because the last number is from long ago or the sensor has not been able to measure since. `gaps` means that it could not for some of the day, so the water may have been lower than `low` or higher than `high`. Null without any number. `list` has `[time, centimeters]`, the oldest first, with null from when on it could not measure. */
export function readingOf(list, now) {
  const day = (list ?? []).filter(([t]) => t > now - SPAN), heights = day.filter(([, n]) => n !== null), last = heights.at(-1);
  if (!last) return null;
  const [at, level] = last, levels = heights.map(([, n]) => n);
  // The number that lies closest to an hour before, if there is one.
  const [before] = heights.filter(([t]) => Math.abs(at - HOUR - t) < HOUR / 2).sort(([a], [b]) => Math.abs(at - HOUR - a) - Math.abs(at - HOUR - b));
  return { at, level, day, old: now - at > STALE || last !== day.at(-1), gaps: heights.length < day.length, change: before ? level - before[1] : null, low: Math.min(...levels), high: Math.max(...levels) };
}
/** Whether the water rises, in words, or nothing when nobody knows. */
export const trendOf = ({ change }) => (change === null ? "" : Math.abs(change) < CALM ? "etwa gleich seit einer Stunde" : `${centimeters(Math.abs(change))} ${change > 0 ? "mehr" : "weniger"} als vor einer Stunde`);

/** Made-up numbers for a draft of the page, one every ten minutes: calm water, then rain in the night. Whoever shows them has to say so. */
export const exampleAt = (now) => {
  const step = 600_000, last = Math.floor(now / step) * step;
  return Array.from({ length: 144 }, (_, i) => { const h = i / 6, rain = h < 9 ? 0 : h < 12 ? ((h - 9) / 3) ** 2 : Math.exp((12 - h) / 5); return [last - (143 - i) * step, Math.round(136 + 27 * rain + Math.sin(i * 1.7) * 0.7)]; });
};
