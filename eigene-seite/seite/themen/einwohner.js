import { lazy, number, TAP } from "../bau.js";
import { facingOf } from "../blick.js";
import { squaresOf, STEPS, wordsOf } from "../einwohner.js";

let /** On how much of the city's land half of its people live, in percent, once the file is here. */ half = null, on = false;
// `bauen.mjs` puts the map's center and what it draws into KARTE.
const wanted = lazy(() => import("../../einwohner.json").then(({ default: file }) => { half = file.half; return squaresOf(file, KARTE); }));

/** How many people live where, as a column on each square of 100 meters. A column holds for the square and never for a single house. */
export const einwohner = {
  id: "einwohner", name: "Wo Oelde wohnt", short: "Einwohner", group: "stadt", icon: "i-people", color: "#8a1c7c",
  line: "Wie viele Menschen wo wohnen", words: ["Einwohnerzahl", "Einwohnerdichte", "Bevölkerung", "Bevölkerungsdichte", "Menschen", "Bewohner", "Zensus"], layer: "city", taps: "onArea",
  async on(city) { on = true; const all = await wanted(); if (on) await city.areas({ list: all.map(({ ring, color, tall }) => ({ ring, color, much: 0, tall })), choose: null }); },
  off(city) { on = false; void city.areas({ list: null }); },
  // Heights only tell something where whole parts of the town are in sight.
  near: ({ distance }) => (distance > 3000 && distance < 15000 ? 0.6 : 0),
  // From the side, because straight from above nobody sees how tall a column is.
  over: ({ at, distance, angle }) => ({ at, facing: facingOf({ angle }), distance: Math.min(5500, Math.max(2800, distance)), rise: 0.6, lift: 5 }),
  panel: () => ({
    text: half === null ? "Die Einwohnerzahlen werden geladen …" : `Je höher die Säule, desto mehr Menschen wohnen in diesem Feld von 100 mal 100 Metern. Die Hälfte der Menschen in Oelde lebt auf etwa ${number(half)} Prozent der Stadtfläche.`,
    swatches: STEPS.map(({ label, name, color }) => ({ color, name: label, title: name })),
    note: `Für die Zahl eine Säule ${TAP}. Wo keine steht, wohnt laut Zensus niemand. Über ein einzelnes Haus sagt die Karte nichts.`,
  }),
  onPhoto: () => ({ theme: einwohner.name, credit: "Zensus 2022: © Statistische Ämter des Bundes und der Länder, dl-de/by-2-0" }),
  /** The page only gets the place of a square in the list. */
  find: async (i) => (await wanted())[i],
  card: wordsOf,
};
