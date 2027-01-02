// Where the sun stands over Oelde, and which light that is. Works without the page, so it can be tested.
import { clock } from "./laden.js";

const RAD = Math.PI / 180, MINUTE = 60_000;

/** Where the sun stands over a spot, in degrees: how high, which is below 0 once it has set, and in which direction of the compass. Right to about half a degree. */
export function sunAt([lat, lon], when) {
  const days = when / 86_400_000 - 10957.5, mean = (280.46 + 0.9856474 * days) * RAD, turn = (357.528 + 0.9856003 * days) * RAD;
  const long = mean + (1.915 * Math.sin(turn) + 0.02 * Math.sin(2 * turn)) * RAD, tilt = 23.439 * RAD;
  const up = Math.asin(Math.sin(tilt) * Math.sin(long)), east = Math.atan2(Math.cos(tilt) * Math.sin(long), Math.cos(long));
  const hour = (280.46062 + 360.98564737 * days + lon) * RAD - east, north = lat * RAD;
  return {
    up: Math.asin(Math.sin(north) * Math.sin(up) + Math.cos(north) * Math.cos(up) * Math.cos(hour)) / RAD,
    toward: (Math.atan2(-Math.cos(up) * Math.sin(hour), Math.sin(up) * Math.cos(north) - Math.cos(up) * Math.cos(hour) * Math.sin(north)) / RAD + 360) % 360,
  };
}

/** The sun shines while its middle is above this, in degrees. Its upper edge counts, and the air lifts it a little. */
export const EDGE = -0.833;

/** The word for the light under this sun. */
export const wordOf = ({ up, toward }) => (up > 6 ? "Tag" : up < -5 ? "Nacht" : toward < 180 ? "Morgen" : "Abend");

/** What the clocks in Oelde show, in minutes since midnight, wherever the visitor's own clock is. */
export const minutesAt = (when) => { const [h, m] = clock(when).split(":").map(Number); return h * 60 + m; };
/** When the clocks in Oelde show so many minutes since midnight, on the day of `now`. On the two days a year when they are changed, it is an hour off for times before that. */
export const momentOf = (minutes, now) => (Math.floor(now / MINUTE) + minutes - minutesAt(now)) * MINUTE;
/** Minutes since midnight as a time, such as "08:05". */
export const timeOf = (minutes) => [Math.floor(minutes / 60), minutes % 60].map((n) => String(n).padStart(2, "0")).join(":");

/** How far apart the times are that the slider stops at, in minutes. */
export const STEP = 15;
/** With each new sun the map draws all shadows and the sky again. So while the time runs or someone pulls the slider, it gets one this often, in milliseconds. */
export const PAUSE = 150;
/** The day of `now` over a spot, in minutes since midnight: when the sun rises and sets, and a good time for each light that the button switches to. */
export function dayOver(at, now) {
  const midnight = momentOf(0, now), high = Array.from({ length: 1440 }, (_, m) => sunAt(at, midnight + m * MINUTE).up), noon = high.indexOf(Math.max(...high));
  /** The first stop of the slider after noon where the sun is this low. */
  const low = (limit) => high.findIndex((up, m) => m > noon && m % STEP === 0 && up < limit);
  const shines = high.map((up) => up > EDGE);
  // Some time after noon, shadows show the shapes of houses better than at noon.
  return { rise: shines.indexOf(true), set: shines.lastIndexOf(true), Tag: Math.round((noon + 90) / STEP) * STEP, Abend: low(4), Nacht: low(-9) };
}

const STEPS = Array.from({ length: 1440 / STEP }, (_, i) => ({ name: `${timeOf(i * STEP)} Uhr` }));
/** The colors of the sky below the slider, from midnight to midnight, so that people see where the day is. */
const skyOf = ({ rise, set }) => { const dark = "#1d2b4a", low = "#e08a4a", bright = "#8cc3ea"; return [[dark, rise - 60], [low, rise], [bright, rise + 75], [bright, set - 75], [low, set], [dark, set + 60]].map(([color, minutes]) => ({ color, at: minutes / STEP })); };
/** What a slider over a day needs, whose sun rises and sets at `day`. */
export const hoursOf = ({ day, minutes, change }) => ({ label: "Uhrzeit", steps: STEPS, at: minutes / STEP, shown: `${timeOf(minutes)} Uhr`, change: (to) => change(to * STEP), marks: [{ at: (day.rise + day.set) / 2 / STEP, name: `Sonne von ${timeOf(day.rise)} bis ${timeOf(day.set)} Uhr` }], track: skyOf(day) });
