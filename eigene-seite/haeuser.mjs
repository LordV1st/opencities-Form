// Homes that were rebuilt from photos are called by their address in the project. The page doesn't show the address of a home, so here they lose it.

/** The names of all streets on the map, from road-facts.json. */
export const streetsOf = ({ names }) => new Set(names.filter(Boolean));
/** Whether a name is only an address, such as "Geiststraße 3" or "Geiststraße 3 (Tor)". "Wartehaus Gleis 5" isn't one. */
export const isAddress = (name, streets) => { const [, street] = name.match(/^(.+?) \d+\s?[a-z]?(?:[-–]\d+\s?[a-z]?)?(?![\p{L}\d])/u) ?? []; return streets.has(street); };
/** Whether a rebuilt building belongs to a home: its name is only an address, or a plain word such as "Garage". The list of sources names none of these beside its photo, because the photo's title holds the address. */
export const isHome = (name, streets) => ["Garage", "Hinterhaus", "Scheune", "Schuppen"].includes(name) || isAddress(name, streets);
/** What the page needs to know of the rebuilt houses: no contributors, no notes and sources, and no name that is only an address. `madeOf` gives the words for how one was rebuilt, because the sources that say so stay here. */
export const discreet = ({ buildings, ...rest }, streets, madeOf = () => null) => ({ ...rest, buildings: Object.fromEntries(Object.entries(buildings).map(([id, { by: _, notes: __, shapeSources: ___, name, ...b }]) => [id, { ...b, ...(madeOf(id) && { made: madeOf(id) }), ...(!isAddress(name, streets) && { name }) }])) });
