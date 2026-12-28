// How much solar power each roof could give, from the state's register of roofs. It is a calculation from a laser scan and never advice.
import { number, wayOf } from "./bau.js";

/** What a kilowatt of modules gives in a year, in kilowatt hours, the most first: from where a color starts, how its button and a sentence name it, and the color. They only get darker, so the order shows without color vision too. */
export const YIELDS = [[850, "ab 850", "850 oder mehr", "#fde725"], [750, "750–850", "750 bis 850", "#5ec962"], [650, "650–750", "650 bis 750", "#21918c"], [550, "550–650", "550 bis 650", "#3b528b"], [0, "bis 550", "weniger als 550", "#440154"]].map(([from, label, name, color]) => ({ from, label, name, color }));
/** The state reckons with modules of this many kilowatts. */
export const MODULE = 0.435;
/** The place of a yield in `YIELDS`. */
export const yieldOf = ({ year, kw }) => YIELDS.findIndex(({ from }) => year / kw >= from);

/** The same for a roof as the files have it, which daecher.mjs and the page both ask. */
export const kindOf = ([, , , modules, year]) => yieldOf({ kw: modules * MODULE, year });

/** Which way a roof faces and how steep it is, as people say it. */
export const facingOf = ({ direction, slope }) => (direction < 0 ? "flach" : `nach ${wayOf(direction)}en, ${slope}° geneigt`);
/** A number that is only roughly right: two digits that count. */
export const roughly = (n) => { const step = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, n))) - 1); return number(Math.round(n / step) * step); };

/** An outline whose corners are steps in decimeters from the one before, as `deltas` in builder/paving.mjs writes them, in meters again. */
export const ringOf = (steps) => { const ring = []; for (let i = 0, x = 0, y = 0; i < steps.length; i += 2) ring.push((x += steps[i]) / 10, (y += steps[i + 1]) / 10); return ring; };
/** Reads the file that `layRoofs` in daecher.mjs writes: the pieces for the map, the house of each roof and what the card says about it. */
export function openRoofs({ scanned, houses: many, facts, pieces, plants }) {
  const houses = many.flatMap((n, house) => Array(n).fill(house)), roofAt = (i) => { const [direction, slope, size, modules, year] = facts[i]; return { direction, slope, size, modules, kw: modules * MODULE, year }; };
  return {
    houses, kinds: facts.map(kindOf),
    pieces: pieces.flatMap((own, roof) => own.map(([high, east, north, ...steps]) => { const ring = ringOf(steps), slopes = { east: east / 1000, north: north / 1000 }; return { roof, ...slopes, up: high / 100 - slopes.east * ring[0] - slopes.north * ring[1], rings: [ring] }; })),
    /** What the card says about a roof and the building that someone tapped with it. There may be only the building. */
    cardOf: ({ roof, building }) => ({ scanned, name: building?.edit?.name ?? building?.facts?.name ?? "Haus", plant: plants[building?.id], ...(roof !== null && { roof: roofAt(roof), roofs: houses.flatMap((h, i) => (h === houses[roof] ? [roofAt(i)] : [])) }) }),
  };
}
