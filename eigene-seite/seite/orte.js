// Turns orte.json into what the search and the lists work with. Works without the page, so it can be tested.

import { dayOf } from "./bau.js";
import { LISTS } from "./listen.js";
import { PLAIN, plain } from "./suche.js";
import { SIGHTS } from "./ziele.js";

/** The themes, sights and lists for the search, with the other words that find them. For a sight the line below its name is one too. */
export const entriesOf = (themes) => [...themes.map((theme) => ({ name: theme.name, kind: "Thema", words: theme.words, theme })), ...SIGHTS.map((s, i) => ({ name: s.name, kind: "Ziel", words: [s.line, ...(s.words ?? [])], i })), ...LISTS.map((list) => ({ name: list.name, kind: "Liste", words: [...(list.mixed ? [] : list.kinds), ...(list.words ?? [])], list }))];

const SEEN = new Set(SIGHTS.flatMap((s) => [s.name, ...(s.words ?? [])]).map(plain));
/** Whether a place is one of the sights, which the search already knows. */
export const isSight = (p) => SEEN.has((p.plain ??= plain(p.name)));

/** How far from its middle a town goes at most, in meters. What lies farther out belongs to none, such as the motorway stop at Aurea. */
const TOWNS = { Stadt: 3500, Ort: 2000 };
const apart = (a, b) => Math.hypot(a.lat - b.lat, (a.lon - b.lon) * Math.cos((a.lat * Math.PI) / 180)) * 111320;

/** Every place with its `town`, and with a `label` that says all that it is, on which `street` if several have its name, and in which village. `what` says the same with its address, for its card. Where people can drive a small car, `drive` says from where, `walk`, and which way, toward `at`. Those whose last day, `until`, was before `day` are gone. */
export function placesOf(orte, day = dayOf(Date.now())) {
  const all = orte.map(([name, kind, lat, lon, far, more]) => ({ name, kind, lat, lon, far, ...more })).filter((p) => !p.until || p.until >= day), towns = all.filter((p) => TOWNS[p.kind]);
  for (const p of all) {
    // Whoever wants ice cream doesn't know that the map calls such a place a café.
    if (p.kind === "Café" && /\beis/i.test(p.name)) p.words = ["Eis", "Eisdiele", "Eiscafé"];
    if (PLAIN.test(p.kind)) continue;
    const says = (...more) => [[p.kind, ...(p.also ?? [])].join(" und "), ...more].filter(Boolean).join(", ");
    if (p.also || p.street) p.label = says(p.street);
    p.what = says(p.address ?? p.street);
    let town = null, far = Infinity;
    for (const t of towns) { const d = apart(p, t); if (d < far) [town, far] = [t, d]; }
    if (!town || far > TOWNS[town.kind]) continue;
    p.town = town.name;
    if (town.kind === "Ort") { p.label = `${p.label ?? p.kind}, ${p.town}`; p.what += `, ${p.town}`; }
  }
  return all;
}
