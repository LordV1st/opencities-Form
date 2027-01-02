// The button at the lower left of the map and its page in the sheet: a slider for the time of day, and the weather that was
// measured last, which the map follows. It is no theme, because it is always on and leaves the colors of the themes alone.
import { $, make } from "./bau.js";
import { buttons, details, rows, sheet, slider } from "./blatt.js";
import { STEP, timeOf } from "./licht.js";
import { follow } from "./live.js";
import { daytime } from "./tageszeit.js";
import { warning } from "./warnstreifen.js";
import { airOf, gusty, symbolOf, wordsOf } from "./wetter.js";

let city = null, /** Opens the page about where the sun stands. */ sunlight = null, walks = false, /** Whether someone would rather see the sun. */ fair = false;
/** Only a preview built with `--wolken` has this: how much of the sky is cloud whatever was measured, so that the shadows of clouds can be seen on a gray day too. */
const TRIAL = typeof WOLKEN === "undefined" ? null : WOLKEN;
let trial = TRIAL !== null;
/** A page can be built without the weather. The time of day stays. */
const SOURCES = [$("about-time"), $("about-weather")].filter(Boolean), MEASURED = SOURCES.length > 1, live = follow("wetter", () => blow()), now = () => (live.state.fresh ? live.state.data : null);

const STEPS = Array.from({ length: 1440 / STEP }, (_, i) => ({ name: `${timeOf(i * STEP)} Uhr` }));
/** The colors of the sky below the slider, from midnight to midnight, so that people see where the day is. */
const skyOf = ({ rise, set }) => { const dark = "#1d2b4a", low = "#e08a4a", bright = "#8cc3ea"; return [[dark, rise - 60], [low, rise], [bright, rise + 75], [bright, set - 75], [low, set], [dark, set + 60]].map(([color, minutes]) => ({ color, at: minutes / STEP })); };
/** A slider over a day, whose sun rises and sets at `day`. */
export const hours = ({ day, minutes, change }) => slider({ label: "Uhrzeit", steps: STEPS, at: minutes / STEP, shown: `${timeOf(minutes)} Uhr`, change: (to) => change(to * STEP), marks: [{ at: (day.rise + day.set) / 2 / STEP, name: `Sonne von ${timeOf(day.rise)} bis ${timeOf(day.set)} Uhr` }], track: skyOf(day) });
/** The slider, and the choices for the light below it. Another day can bring its own. */
const light = () => daytime.lent?.light?.() ?? [...hours({ day: daytime.day, minutes: daytime.minutes, change: (to) => daytime.choose(to) }), buttons([{ name: "Jetzt", pressed: daytime.live, press: () => daytime.choose(null) }, ...(now() || warning.gusts ? [{ name: "Schönes Wetter", pressed: fair, press: () => { daytime.lent?.taken?.(); fair = !fair; if (fair) trial = false; blow(); } }] : []), ...(TRIAL !== null ? [{ name: "Probe: Wolken", pressed: trial, press: () => { daytime.lent?.taken?.(); trial = !trial; if (trial) fair = false; blow(); } }] : [])])];
const measured = (data) => {
  const { title, rows: list, stations } = wordsOf(data), note = make("p", `${stations} Quelle: `, { className: "note" });
  note.append(make("a", "Deutscher Wetterdienst", { href: "https://www.dwd.de/", target: "_blank", rel: "noopener" }), ", bearbeitet.");
  return [make("h3", title), rows(list), note];
};
const page = {
  id: "weather", shows: ["warnung"], low: true, title: MEASURED ? "Tageszeit und Wetter" : "Tageszeit",
  body() {
    const data = now(), told = data ? measured(data) : live.state.failed ? [make("p", `Zurzeit gibt es keine aktuellen Wetterdaten. Die Karte zeigt so lange schönes Wetter${warning.gusts && !fair ? ", nur der Wind weht so wie in der Warnung" : ""}.`)] : [];
    return [...light(), ...warning.lines(), ...told, buttons([{ name: "Sonnenstand zeigen", icon: "i-light", press: sunlight }]), details(...SOURCES)];
  },
};
/** Fills the button and the page anew. */
const show = () => {
  if (!city) return;
  const data = now(), { lent } = daytime, button = $("weather"), air = data ? wordsOf(data).short : live.state.failed && "Keine aktuellen Wetterdaten";
  // Another time than now belongs on the button, or nobody would know why it is dark at noon. Until there is weather, the time is all there is to say.
  const words = lent?.name ?? [trial && "Probe: Wolken", air, !(air && daytime.live) && `${timeOf(daytime.minutes)} Uhr`].filter(Boolean).join(" · ");
  button.hidden = walks;
  button.querySelector("use").setAttribute("href", `#${lent ? lent.icon : data ? symbolOf(data) : air ? "i-cloud" : "i-light"}`);
  button.querySelector("span").textContent = words;
  button.setAttribute("aria-label", `${words}. ${lent?.page?.title ?? page.title} einstellen`);
  sheet.fresh("weather");
};
/** Brings the weather to the map. The answer may come before the map. */
const blow = () => { if (!city) return; const data = now(), { lent } = daytime; city.weather(lent ? lent.air : fair ? null : gusty(trial ? { ...(data && airOf(data)), clouds: TRIAL } : data && airOf(data), warning.gusts)); show(); };

export const weather = {
  /** Asks while the map still loads, so that it opens in the right weather, and for warnings too. */
  start() { if (MEASURED) live.start(); warning.start(blow); },
  /** The map is there. `showSun` opens the page about where the sun stands. */
  mount(map, showSun) { city = map; sunlight = showSun; blow(); },
  /** Another day has come, or the one that was lent is over. */
  blow,
  /** The time on the map is another one. */
  show,
  /** The same slider and choices, for the photo mode. */
  light,
  /** The button makes room while someone walks. */
  walking(on) { walks = on; show(); },
  /** How much of the sky is full of clouds right now, from 0 to 1, or nothing while nobody knows. */
  get clouds() { return now()?.clouds / 100; },
  /** Opens the page, on a phone always as low as at first, because people look at the map while they pull the slider. */
  open() { if (sheet.page?.id !== page.id) sheet.push({ ...page }, true); },
  toggle() { const { id, open } = daytime.lent?.page ?? { id: page.id, open: this.open }; if (sheet.page?.id === id) sheet.close(); else open(); },
};
