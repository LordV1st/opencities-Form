// Turns orte.json into what the search and the lists work with. Works without the page, so it can be tested.

import { dayOf } from "./bau.js";
import { PLAIN } from "./suche.js";

/** How far from its middle a town goes at most, in meters. What lies farther out belongs to none, such as the motorway stop at Aurea. */
const TOWNS = { Stadt: 3500, Ort: 2000 };
const apart = (a, b) => Math.hypot(a.lat - b.lat, (a.lon - b.lon) * Math.cos((a.lat * Math.PI) / 180)) * 111320;

/** Every place with its `town`, and with a `label` that says all that it is, on which `street` if several have its name, and in which village. Those whose last day, `until`, was before `day` are gone. */
export function placesOf(orte, day = dayOf(Date.now())) {
  const all = orte.map(([name, kind, lat, lon, far, more]) => ({ name, kind, lat, lon, far, ...more })).filter((p) => !p.until || p.until >= day), towns = all.filter((p) => TOWNS[p.kind]);
  for (const p of all) {
    if (PLAIN.test(p.kind)) continue;
    if (p.also || p.street) p.label = [[p.kind, ...(p.also ?? [])].join(" und "), p.street].filter(Boolean).join(", ");
    let town = null, far = Infinity;
    for (const t of towns) { const d = apart(p, t); if (d < far) [town, far] = [t, d]; }
    if (!town || far > TOWNS[town.kind]) continue;
    p.town = town.name;
    if (town.kind === "Ort") p.label = `${p.label ?? p.kind}, ${p.town}`;
  }
  return all;
}
