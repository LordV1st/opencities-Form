// Homes that were rebuilt from photos are called by their address in the project. The page doesn't show the address of a home, so here they lose it.
import { away, inside, metersFrom } from "../packages/opencities/src/builder/geo.mjs";
import { pairs } from "../packages/opencities/src/engine/facades.ts";
import { ringOf } from "./seite/bau.js";

/** The names of all streets on the map, from road-facts.json. */
export const streetsOf = ({ names }) => new Set(names.filter(Boolean));
/** Whether a name is only an address, such as "Geiststraße 3" or "Geiststraße 3 (Tor)". "Wartehaus Gleis 5" isn't one. */
export const isAddress = (name, streets) => { const [, street] = name.match(/^(.+?) \d+\s?[a-z]?(?:[-–]\d+\s?[a-z]?)?(?![\p{L}\d])/u) ?? []; return streets.has(street); };
/** Whether a rebuilt building belongs to a home: its name is only an address, or a plain word such as "Garage". The card on the map says no address for these. */
export const isHome = (name, streets) => ["Garage", "Hinterhaus", "Scheune", "Schuppen"].includes(name) || isAddress(name, streets);
/** What the page needs to know of the rebuilt houses: no contributors, no notes and sources, and no name that is only an address. `madeOf` gives the word for a rebuilt one, because the light file has no shapes that would tell. */
export const discreet = ({ buildings, ...rest }, streets, madeOf = () => null) => ({ ...rest, buildings: Object.fromEntries(Object.entries(buildings).map(([id, { by: _, notes: __, shapeSources: ___, name, ...b }]) => [id, { ...b, ...(madeOf(id) && { made: madeOf(id) }), ...(!isAddress(name, streets) && { name }) }])) });

/** Firms that anybody may visit, by their kind in the search. They keep their name and address in a listed monument that people live in, as everywhere else. */
export const FIRM = /^(Apotheke|Brennerei|Café|Fleischerei|Gaststätte|Geschäft|Kanzlei|Restaurant|Versicherung)$/;
/** The outlines of the listed monuments in denkmale.json that people live in, in meters from the map's center. */
export const livedOf = ({ all }, center) => all.filter((m) => m.home).flatMap(({ id, rings }) => rings.map((ring) => ({ id, ring: ringOf(ring, center).map(metersFrom(center)) })));
/** The number of the one at a spot, in meters from the center, or a step beside it. */
export const livedAt = (lived, spot) => lived.find(({ ring }) => away(spot, ring) < 4)?.id;
const middle = (ring) => [0, 1].map((k) => ring.reduce((sum, p) => sum + p[k], 0) / ring.length);
/** The map ids of the houses that are such a monument. */
export const livedHouses = ({ buildings, parts }, lived) => new Set([...buildings.map(([id, , ...corners]) => [id, corners]), ...parts.map((p) => [p[9], p.slice(10)])].filter(([, corners]) => {
  const house = pairs(corners).map(({ x, y }) => [x, y]);
  return lived.some(({ ring }) => inside(middle(house), ring) || inside(middle(ring), house));
}).map(([id]) => id));
