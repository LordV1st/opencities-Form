// How many people live where, from the census of 2022. It counts them in squares of 100 by 100 meters and never says anything about a single house.
import { number } from "./bau.js";
import { fieldsOf } from "./gitter.js";

/** Up to so many people, a square only says that they are few. Outside of the towns it may hold a single house. einwohner.json has a 0 there instead of the number. */
export const FEW = 10;
/** How many meters a column rises for each person. Where the map only knows that they are few, it takes half of FEW. */
export const EACH = 2.5;
/** The steps on the map, from few people to many: the most people of each, what stands below its color, its name, and its color. The colors only get darker, so the order shows without color vision too. */
export const STEPS = [[FEW, "#fbd5e0"], [20, "#f7a8c4"], [30, "#ee74a6"], [40, "#d9408a"], [60, "#ae1a74"], [Infinity, "#6f0f5c"]].map(([most, color], k, all) => {
  const [before] = all[k - 1] ?? [0], [label, name] = !before ? [`bis ${most}`, `höchstens ${most}`] : most === Infinity ? [`über ${before}`, `mehr als ${before}`] : [`bis ${most}`, `${before + 1} bis ${most}`];
  return { most, label, name: `${name} Menschen`, color };
});

/** Reads the squares of einwohner.json that lie on the map, as areas for `city.areas`: how many `people` live there, or 0 for few, and in how many of 100 squares fewer people live. */
export function squaresOf(file, map) {
  const all = fieldsOf(file, map).map(({ values: [people], ring }) => ({ people, ring })), sorted = all.map((s) => s.people).sort((a, b) => a - b);
  return all.map(({ people, ring }) => ({ ring, color: STEPS.find(({ most }) => people <= most).color, much: 0, tall: (people || FEW / 2) * EACH, people, below: Math.floor((sorted.indexOf(people) / all.length) * 100) }));
}

/** What the card of a square says. */
export const wordsOf = ({ people, below }) => ({
  note: "Sie wohnen in diesem Feld von 100 mal 100 Metern, Stand Mai 2022.",
  ...(people
    ? { name: `Etwa ${number(people)} Menschen`, rows: [["Im Vergleich", `mehr als in ${below} von 100 bewohnten Feldern`]], foot: "Die Statistischen Ämter haben manche Zahlen leicht verändert, damit niemand auf einzelne Haushalte schließen kann." }
    : { name: `Höchstens ${FEW} Menschen`, foot: "Genauer sagt es die Karte nicht, damit niemand auf einzelne Haushalte schließen kann." }),
});
