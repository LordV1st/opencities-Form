// Homes that were rebuilt from photos are called by their address in the project. The page doesn't show the address of a home, so here they lose it.
import { boxOf, inside, metersFrom, middle } from "../packages/opencities/src/builder/geo.mjs";
import { outlinesOf } from "../packages/opencities/src/check.mjs";
import { ringOf } from "./seite/bau.js";

/** The names of all streets on the map, from road-facts.json. */
export const streetsOf = ({ names }) => new Set(names.filter(Boolean));
/** Whether a name is only an address, such as "Geiststraße 3" or "Geiststraße 3 (Tor)". "Wartehaus Gleis 5" isn't one. */
export const isAddress = (name, streets) => { const [, street] = name.match(/^(.+?) \d+\s?[a-z]?(?:[-–]\d+\s?[a-z]?)?(?![\p{L}\d])/u) ?? []; return streets.has(street); };
/** Whether a rebuilt building belongs to a home: its name is only an address, or a plain word such as "Garage". The card on the map says no address for these. */
export const isHome = (name, streets) => ["Garage", "Haus", "Hinterhaus", "Scheune", "Schuppen"].includes(name) || isAddress(name, streets);
/** What the page needs to know of the rebuilt houses: no contributors, no notes and sources, and no name that is only an address. `madeOf` gives the word for a rebuilt one, because the light file has no shapes that would tell. */
export const discreet = ({ buildings, ...rest }, streets, madeOf = () => null) => ({ ...rest, buildings: Object.fromEntries(Object.entries(buildings).map(([id, { by: _, notes: __, shapeSources: ___, name, ...b }]) => [id, { ...b, ...(madeOf(id) && { made: madeOf(id) }), ...(!isAddress(name, streets) && { name }) }])) });

/** Firms that anybody may visit, by their kind in the search. They keep their name and address in a listed monument that people live in, as everywhere else. */
export const FIRM = /^(Apotheke|Brennerei|Café|Fleischerei|Gaststätte|Geschäft|Kanzlei|Restaurant|Versicherung)$/;
/** The outlines of the listed monuments in denkmale.json that people live in, in meters from the map's center. */
export const livedOf = ({ all }, center) => all.filter((m) => m.home).flatMap(({ id, rings }) => rings.map((ring) => ({ id, ring: ringOf(ring, center).map(metersFrom(center)) })));
/** The map ids of the houses that are such a monument, 3D models too. */
export function livedHouses(scene, lived) {
  const all = lived.map(({ ring }) => ({ ring, center: middle(ring), box: boxOf(ring) }));
  const isOne = (house) => { const spot = middle(house), [a, b, c, d] = boxOf(house); return all.some(({ ring, center, box }) => box[0] <= c && box[2] >= a && box[1] <= d && box[3] >= b && (inside(spot, ring) || inside(center, house))); };
  return new Set([...outlinesOf(scene)].flatMap(([id, rings]) => (rings.some((ring) => isOne(ring.map(([x, y]) => [x / 2, y / 2]))) ? [id] : [])));
}
