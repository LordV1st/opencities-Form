// What time it is on the map. It opens with the one that Oelde has right now and goes along with the clock, until someone
// chooses another. Then the sun stands where it stands over Oelde at that time today.
import { moonOver } from "./gestirne.js";
import { dayOver, minutesAt, momentOf, PAUSE, sunAt, wordOf } from "./licht.js";

const { center: CENTER } = KARTE;
/** What the button switches through. */
const LIGHTS = ["Tag", "Abend", "Nacht"];
let city = null, /** The moment that counts as right now. It stands still while someone holds the map still. */ now = Date.now(), /** Minutes since midnight, or null for right now. */ minutes = null, /** Whether someone chose the time, and not a theme. */ chosen = false, tell = () => {}, today = null, /** Another day whose light and weather a theme shows for a while, and one that someone looks at meanwhile. */ lent = null, over = null, /** Whether the map just got a sun, and whether another one waits. */ resting = false, waits = false;
/** The moment that people chose, or right now, and the one that the map shows. */
const shown = () => over ?? lent, own = () => (minutes === null ? now : momentOf(minutes, now)), moment = () => shown()?.when ?? own();
/** Where the sun stands then. At night the moon lights the map from where it really is. */
const sun = () => ({ ...sunAt(CENTER, moment()), moon: moonOver(CENTER, moment()), ...(lent?.exact && { exact: true }) });
const shine = () => {
  waits = resting;
  if (resting) return;
  city.time(sun());
  resting = true;
  setTimeout(() => { resting = false; if (waits) shine(); }, PAUSE);
};
const go = (to) => { minutes = to; shine(); tell(); };

export const daytime = {
  /** The map is there. `onChange` hears when the time changes. */
  mount(map, onChange) { city = map; tell = onChange; tell(); },
  /** The time on the map, in minutes since midnight, and whether that is the time right now. */
  get minutes() { return shown() ? minutesAt(shown().when) : minutes ?? minutesAt(now); },
  get live() { return minutes === null && !shown(); },
  /** The same as a moment, on the day whose light the map shows. */
  get when() { return moment(); },
  /** Where the sun stands then, the word for its light, and the one that the button switches to next. */
  get sun() { return sun(); },
  get word() { return wordOf(sunAt(CENTER, moment())); },
  get next() { return LIGHTS[(LIGHTS.indexOf(this.word) + 1) % LIGHTS.length]; },
  /** When the sun rises and sets today, and a time for each light. */
  get day() { const from = momentOf(0, now); if (today?.from !== from) today = { from, ...dayOver(CENTER, from) }; return today; },
  /** Someone wants to see this time, or null for right now. */
  choose(to) { if (!city) return; lent?.taken(); chosen = true; now = Date.now(); go(to); },
  turn() { this.choose(this.day[this.next]); },
  /** A theme brings the day along, unless someone chose the time. What is lent says nothing about that, because it ends one day. */
  brighten() { if (!chosen && wordOf(sunAt(CENTER, own())) !== "Tag") go(this.day.Tag); },
  /** Shows another day until it is called with null: `when` is the moment, `air` its weather for `city.weather`, `exact` asks for shadows as long as they really are, `name` and `icon` stand on the button of the weather, `page` is what it opens instead of its own, with `id`, `title` and `open`, `light` makes what the photo mode shows to choose the light with, and `taken` hears that someone chose something else instead. */
  lend(day) { lent = day; if (city) { shine(); tell(); } },
  /** The same for someone who looks at another time on top of that. What the theme lends meanwhile shows again with null. */
  glance(day) { over = day; if (city) { shine(); tell(); } },
  get lent() { return shown(); },
  /** The clock went on. */
  tick() { now = Date.now(); if (city && this.live) go(null); },
};
