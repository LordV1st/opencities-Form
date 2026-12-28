// How many people live where, from the census of 2022. It counts them in squares of 100 by 100 meters and never says anything about a single house.
import { number } from "./bau.js";
import { fieldsOf } from "./gitter.js";

/** Up to so many people, a square only says that they are few. Outside of the towns it may hold a single house. einwohner.json has a 0 there instead of the number. */
export const FEW = 10;
/** The steps on the map, from few people to many: the most people of each, what stands below its color, its name, and its color. The colors only get darker, so the order shows without color vision too. */
export const STEPS = [
  [FEW, `bis ${FEW}`, `höchstens ${FEW} Menschen`, "#fbd5e0"], [20, "bis 20", "11 bis 20 Menschen", "#f7a8c4"], [30, "bis 30", "21 bis 30 Menschen", "#ee74a6"],
  [40, "bis 40", "31 bis 40 Menschen", "#d9408a"], [60, "bis 60", "41 bis 60 Menschen", "#ae1a74"], [Infinity, "über 60", "mehr als 60 Menschen", "#6f0f5c"],
].map(([most, label, name, color]) => ({ most, label, name, color }));
/** How many meters a column rises for each person. Where the map only knows that they are few, it takes half of FEW. */
const EACH = 2.5;

/** Reads the squares of einwohner.json that lie on the map: how many `people` live there, or 0 for few, how `tall` the column is, its color, and in how many of 100 squares fewer people live. */
export function squaresOf(file, map) {
  const all = fieldsOf(file, map).map(({ values: [people], ring }) => ({ people, ring })), sorted = all.map((s) => s.people).sort((a, b) => a - b);
  return all.map((s) => ({ ...s, tall: (s.people || FEW / 2) * EACH, color: STEPS.find(({ most }) => s.people <= most).color, below: Math.floor((sorted.findIndex((n) => n >= s.people) / all.length) * 100) }));
}

/** What the card of a square says. */
export const wordsOf = ({ people, below }) => (people
  ? { name: `Etwa ${number(people)} Menschen`, note: "Sie wohnen in diesem Feld von 100 mal 100 Metern, Stand Mai 2022.", rows: [["Im Vergleich", `mehr als in ${below} von 100 bewohnten Feldern`]], foot: "Die Statistischen Ämter haben manche Zahlen leicht verändert, damit niemand auf einzelne Haushalte schließen kann." }
  : { name: `Höchstens ${FEW} Menschen`, note: "Sie wohnen in diesem Feld von 100 mal 100 Metern, Stand Mai 2022.", foot: "Genauer sagt es die Karte nicht, damit niemand auf einzelne Haushalte schließen kann." });
