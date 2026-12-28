import { TAP } from "../bau.js";
import { GOALS, sentenceOf, SPANS } from "../gehzeit.js";
import { fieldsOf } from "../gitter.js";

let file = null, /** How many people walk how long, for each goal, once the file is here. */ people = null, /** The place in GOALS of the one whose colors are on the map. */ goal = 0, on = false;
// `bauen.mjs` puts the map's center and what it draws into KARTE.
const wanted = () => (file ??= import("../../gehzeit.json").then(({ default: all }) => { people = all.people; return fieldsOf(all, KARTE); }, (error) => { file = null; throw error; }));
/** What lies on the map for each goal. The map does nothing when it gets the same list again. */
const laid = [];
const lay = async (city) => { const fields = await wanted(); if (on) await city.areas({ list: (laid[goal] ??= fields.map(({ ring, values }) => ({ ring, color: SPANS[values[goal]].color, much: 0.66 }))), choose: null }); };

/** How long people walk to what they need every day, in squares of 100 meters. A color holds for the square and never for a single house. */
export const gehzeit = {
  id: "gehzeit", name: "Wege zu Fuß", short: "Gehzeit", group: "unterwegs", icon: "i-basket", color: "#c2410c",
  line: "Wie weit es zum Supermarkt ist", words: ["Nahversorgung", "Fußweg", "Fußwege", "Gehminuten", "Gehzeit", "Laufweg", "Erreichbarkeit", "Einkaufen"], layer: "city", taps: "onArea",
  on(city) { on = true; return lay(city); },
  off(city) { on = false; goal = 0; void city.areas({ list: null }); },
  // It fits wherever people live, so what belongs to the spot itself goes first.
  near: ({ within, distance }) => (distance > 300 && distance < 5000 ? Math.min(0.8, within("Straße") / 40) : 0),
  over: ({ above }) => above(1700),
  panel: (city, { refresh }) => ({
    text: people ? sentenceOf(GOALS[goal], people[goal]) : "Die Wege werden geladen …",
    choices: GOALS.map(({ name }, k) => ({ name, pressed: k === goal, press: () => { if (k === goal) return; goal = k; city.select(null); void lay(city); refresh(); } })),
    swatches: SPANS.map(({ label, name, color }) => ({ color, name: label, title: name })),
    note: `${GOALS[goal].hint}Die Farbe zeigt die Minuten zu Fuß für Felder von 100 mal 100 Metern. Für alle vier Wege ein Feld ${TAP}. Ohne Farbe ist, wo laut Zensus niemand wohnt.`,
  }),
  /** The page only gets the place of a square in the list. */
  find: async (i) => (await wanted())[i],
  card: ({ values }) => ({
    name: "Zu Fuß ab hier", rows: GOALS.map(({ name }, k) => [name, SPANS[values[k]].name]),
    foot: "Das gilt für das Feld von 100 mal 100 Metern. Von einem einzelnen Haus aus kann es kürzer oder länger sein.",
  }),
};
