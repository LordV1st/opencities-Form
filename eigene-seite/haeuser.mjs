// Homes that were rebuilt from photos are called by their address in the project. The page doesn't show the address of a home, so here they lose it.

/** The names of all streets on the map, from road-facts.json. */
export const streetsOf = ({ names }) => new Set(names.filter(Boolean));
/** Whether a name is only an address, such as "Geiststraße 3" or "Geiststraße 3 (Tor)". "Wartehaus Gleis 5" isn't one. */
export const isAddress = (name, streets) => { const [, street] = name.match(/^(.+?) \d+\s?[a-z]?(?:[-–]\d+\s?[a-z]?)?(?![\p{L}\d])/u) ?? []; return streets.has(street); };
/** What the page needs to know of the rebuilt houses: no contributors, no notes and sources, and no name that is only an address. */
export const discreet = ({ buildings, ...rest }, streets) => ({ ...rest, buildings: Object.fromEntries(Object.entries(buildings).map(([id, { by: _, notes: __, shapeSources: ___, name, ...b }]) => [id, { ...b, ...(!isAddress(name, streets) && { name }) }])) });
