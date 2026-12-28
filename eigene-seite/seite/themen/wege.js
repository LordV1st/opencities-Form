import { TAP } from "../bau.js";
import { fieldsOf } from "../gitter.js";
import { GOALS, placeOf, sentenceOf, SPANS, WAYS } from "../wege.js";

let file = null, /** How many people take how long, for each goal and way, once the file is here. */ people = null, /** The places in GOALS and WAYS of what the map shows. */ goal = 0, way = 0, on = false;
// `bauen.mjs` puts the map's center and what it draws into KARTE.
const wanted = () => (file ??= import("../../wege.json").then(({ default: all }) => { people = all.people; return fieldsOf(all, KARTE); }, (error) => { file = null; throw error; }));
/** What lies on the map for each goal and way. The map does nothing when it gets the same list again. */
const laid = [];
const lay = async (city) => { const fields = await wanted(), at = placeOf(goal, way); if (on) await city.areas({ list: (laid[at] ??= fields.map(({ ring, values }) => ({ ring, color: SPANS[values[at]].color, much: 0.66 }))), choose: null }); };

/** How long people take to what they need every day, in squares of 100 meters. A color holds for the square and never for a single house. */
export const wege = {
  id: "wege", name: "Wege im Alltag", short: "Wege", group: "unterwegs", icon: "i-basket", color: "#c2410c",
  line: "Wie weit es zu Laden und Arzt ist", words: ["Nahversorgung", "Fußweg", "Fußwege", "Wege zu Fuß", "Gehminuten", "Gehzeit", "Laufweg", "Fahrzeit", "Wegezeit", "Erreichbarkeit", "Einkaufen"], layer: "city", taps: "onArea",
  on(city) { on = true; return lay(city); },
  off(city) { on = false; goal = way = 0; void city.areas({ list: null }); },
  // It fits wherever people live, so what belongs to the spot itself goes first.
  near: ({ within, distance }) => (distance > 300 && distance < 5000 ? Math.min(0.8, within("Straße") / 40) : 0),
  over: ({ above }) => above(1700),
  panel: (city, { refresh }) => {
    const show = (to, by) => { if (to === goal && by === way) return; goal = to; way = by; city.select(null); void lay(city); refresh(); }, { ways, hint } = GOALS[goal];
    return {
      text: people ? sentenceOf(GOALS[goal], WAYS[way], people[placeOf(goal, way)]) : "Die Wege werden geladen …",
      // Where nobody counted the way that people chose, they walk.
      pick: { label: "Ziel", names: GOALS.map(({ name }) => name), at: goal, change: (to) => show(to, way < GOALS[to].ways ? way : 0) },
      choices: WAYS.map(({ name, icon }, by) => ({ name, icon, pressed: by === way, disabled: by >= ways, press: () => show(goal, by) })),
      swatches: SPANS.map(({ label, name, color }) => ({ color, name: label, title: name })),
      note: `${hint}${WAYS[way].hint}Die Farbe zeigt die Minuten für Felder von 100 mal 100 Metern. Für alle Ziele auf einmal ein Feld ${TAP}. Ohne Farbe ist, wo laut Zensus niemand wohnt.`,
    };
  },
  /** The page only gets the place of a square in the list. */
  find: async (i) => (await wanted())[i],
  card: ({ values }) => ({
    name: "Wege ab hier",
    table: { caption: "Minuten bis zum nächsten Ziel", head: WAYS.map(({ name }) => name), lines: GOALS.map(({ name, ways }, to) => ({ name, cells: WAYS.map((_, by) => (by < ways ? SPANS[values[placeOf(to, by)]] : null)) })) },
    foot: "Das gilt für das Feld von 100 mal 100 Metern. Von einem einzelnen Haus aus kann es kürzer oder länger sein.",
  }),
};
