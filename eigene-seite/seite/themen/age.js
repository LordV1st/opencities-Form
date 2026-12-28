import { lazy, number, TAP } from "../bau.js";
import { squaresOf, TIMES, titleOf, UNKNOWN } from "../alter.js";

let /** The one time that is on the map, or null for all of them. */ era = null, /** The season of the fields before. */ grew = null, on = false;
// `bauen.mjs` puts the map's center and what it draws into KARTE.
const wanted = lazy(() => import("../../baualter.json").then(({ default: file }) => squaresOf(file, KARTE)));
const lay = async (city) => {
  const all = await wanted();
  if (on) await city.areas({ list: all.map(({ ring, time }) => ({ ring, color: TIMES[time]?.color ?? UNKNOWN, much: time < 0 ? (era === null ? 0.45 : 0) : era === null || time === era ? 0.66 : 0 })), choose: null });
};

/** How old the homes are, in squares of 100 meters. A color holds for the square and never for a single house. */
export const age = {
  id: "age", name: "Alter der Häuser", short: "Alter", group: "stadt", icon: "i-house", color: "#9a4f24",
  line: "Aus welcher Zeit die Häuser sind", words: ["Baujahr", "Baualter", "Altbau", "Neubau", "Wohnhäuser", "Zensus"], layer: "city", taps: "onArea",
  async on(city) {
    if (on) return;
    on = true;
    // Ripe fields are as yellow as the squares of the newest homes, so the plain photo stands there meanwhile.
    if ((grew = city.fields()?.season ?? null)) city.fields(null);
    await lay(city);
  },
  off(city) { on = false; era = null; void city.areas({ list: null }); if (grew) city.fields(grew); grew = null; },
  near: ({ within, distance }) => (distance > 300 && distance < 5000 ? within("Straße") / 24 : 0),
  over: ({ above }) => above(1700),
  panel: (city, { refresh }) => ({
    text: era === null ? "Die Farbe zeigt für Felder von 100 mal 100 Metern, aus welcher Zeit die meisten Wohnhäuser sind. Über das einzelne Haus sagt sie nichts." : `Zu sehen sind nur Felder, in denen die meisten Wohnhäuser ${TIMES[era].from} sind. Dieselbe Farbe noch einmal ${TAP}, um alle Zeiten zu sehen.`,
    swatches: [
      ...TIMES.map(({ label, name, color }, k) => ({ color, name: label, title: name, pressed: era === k, press: () => { era = era === k ? null : k; void lay(city); refresh(); } })),
      { color: UNKNOWN, name: "k. A.", title: "Grau: keine Angabe" },
    ],
    note: `Eine Farbe ${TAP}, um nur diese Zeit zu sehen, oder ein Feld auf der Karte für die genauen Zahlen.`,
  }),
  onPhoto: () => ({ theme: age.name, credit: "Zensus 2022: © Statistische Ämter des Bundes und der Länder, dl-de/by-2-0" }),
  /** The page only gets the place of a square in the list. */
  find: async (i) => (await wanted())[i],
  card({ homes, times, ...square }) {
    const rest = Math.max(0, homes - times.reduce((sum, n) => sum + n, 0));
    return {
      name: titleOf(square), note: `Etwa ${number(homes)} Wohnhäuser in diesem Feld, Stand Mai 2022`,
      bars: rest < homes ? [...times.map((n, k) => ({ name: TIMES[k].short, value: n, color: TIMES[k].color })), { name: "ohne Angabe", value: rest, color: UNKNOWN }].filter((b) => b.value) : [],
    };
  },
};
