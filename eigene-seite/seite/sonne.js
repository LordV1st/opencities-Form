// Where the sun stands, for whoever plans a terrace or a garden: its way over the map on a day that people choose, with the
// compass around it and shadows as long as they really are. It is no theme, so it goes together with any of them, such as the
// new quarter. What it shows is the light of another day, which `daytime` lends to the map. It loads once someone asks for it.
import { $, make } from "./bau.js";
import { buttons, details, legend, sheet } from "./blatt.js";
import { dateOf } from "./laden.js";
import { dayOver, momentOf, STEP, sunAt, timeOf } from "./licht.js";
import { onDay, wayOver, wordsOn } from "./sonnenbahn.js";
import { daytime } from "./tageszeit.js";
import { hours } from "./wetterknopf.js";

const { center: CENTER } = KARTE, noonOn = ({ on: day }) => (day ? onDay(day, 720, Date.now()) : momentOf(720, Date.now()));
/** The days to choose from: today, and those on which a season begins. */
const DAYS = [{ name: "Heute" }, ...[["März", 3], ["Juni", 6], ["Sept.", 9], ["Dez.", 12]].map(([name, month]) => ({ name, on: [month, 21] }))];
/** What the page lends once the map is there, and whether people see the sun. */
let page = null, on = false, /** An evening in summer, when most people sit outside, until they choose something else. The time is in minutes since midnight. */ chosen = DAYS[2], wished = 17 * 60, /** The chosen day with the way of its sun. The map draws each new way from scratch, so it stays the same one while the time changes. */ seen = null, /** The time of it that the map shows, and the moment. */ minutes = wished, when = 0;
const dayNow = () => { const noon = noonOn(chosen); if (seen?.noon !== noon) { const day = dayOver(CENTER, noon); seen = { noon, day, way: wayOver(CENTER, noon, day) }; } return seen; };
const turn = (to) => { minutes = to; when = momentOf(to, dayNow().noon); };
/** Turns to another day, at the time that people chose, or as close to it as the sun is clearly up: at 17:00 in December, it has set. */
const goTo = (day) => { chosen = day; const { rise, set } = dayNow().day; turn(Math.min(Math.floor((set - 60) / STEP) * STEP, Math.max(Math.ceil((rise + 60) / STEP) * STEP, wished))); };
/** Brings it to the map. With `fits`, the ring goes to the part that nothing covers now. */
const draw = async (fits = false) => {
  try { await page.city.sunpath({ day: seen.way, sun: sunAt(CENTER, when), ...(fits && { free: page.free() }) }); }
  catch (error) { console.error(error); if (!on) return; sun.stop(); page.toast("Der Sonnenstand konnte nicht geladen werden. Bitte noch einmal versuchen."); }
};
const show = (fits) => {
  const { id, title } = PAGE;
  page.lend({ when, exact: true, air: { clouds: 0 }, name: `${dateOf(when, when)} · ${timeOf(minutes)} Uhr`, icon: "i-light", page: { id, title, open: sun.open }, light, taken: sun.stop });
  void draw(fits);
  sheet.fresh(id);
};
/** The days and the slider, for the photo mode too. */
const light = () => [
  buttons(DAYS.map((day) => ({ name: day.name, pressed: day === chosen, press: () => { goTo(day); show(); } }))),
  ...hours({ day: seen.day, minutes, change: (to) => { wished = to; turn(to); show(); } }),
];
const PAGE = {
  id: "sonne", low: true, title: "Sonnenstand",
  body: () => [
    ...light(), make("p", wordsOn(CENTER, when, seen.day)),
    legend([{ color: "#ffc22e", name: "Weg der Sonne an diesem Tag, mit Uhrzeiten" }, { color: "#f3dc9c", name: "Dazwischen steht sie übers Jahr, vom 21. Juni bis zum 21. Dezember" }]),
    make("p", "Mit „Loslaufen“ steht die Bahn am Himmel, so wie man sie von dort aus sieht. Wo sie blass ist, verdeckt ein Haus oder ein Baum die Sonne."),
    buttons([{ name: "Sonnenstand ausschalten", press: sun.stop }]), details($("about-sonne")),
  ],
};

export const sun = {
  id: PAGE.id,
  get on() { return on; },
  /** `lend` shows the light of another day, `free` says how much of the map nothing covers, as `city.sunpath` takes it, and `toast` tells people something. */
  mount(given) { page = given; },
  /** Shows the sun, and the page to choose the day and the time. */
  open() {
    // A theme may show another day right now, and hears that it is over.
    if (!on) { daytime.lent?.taken?.(); on = true; if (!seen) goTo(chosen); show(true); }
    sheet.push({ ...PAGE }, true);
  },
  stop() { if (!on) return; on = false; void page.city.sunpath(null); page.lend(null); sheet.remove(PAGE.id); },
  /** Something covers more or less of the map now. */
  fit() { if (on) void draw(true); },
};
