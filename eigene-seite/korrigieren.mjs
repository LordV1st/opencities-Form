// What the map of Oelde still says, although it is no longer true. The corrections stand in korrekturen.json.
import { readFileSync } from "node:fs";
import { hostOf } from "./seite/bau.js";

export const { geschlossen: listed, umbenannt: renamed, umgezogen: moved, neu: added, hinweise: notes, fehlt: lacking, gesucht: sought, ohneDach: roofless } = JSON.parse(readFileSync(new URL("./korrekturen.json", import.meta.url), "utf8"));
/** Those that are gone for good. One with `until`, its last day, stays in the files, and the search and the signs take it down by themselves. */
export const closed = listed.filter((c) => !c.until);

/** What is right about something that the map calls `name`: its name, its website and its last day, or null when it is gone. */
export function corrected(id, name = "") {
  if (closed.some((c) => c.id === id)) return null;
  const r = renamed.find((n) => n.id === id), until = listed.find((c) => c.id === id)?.until;
  return { name: r?.now ?? name, ...(r?.website && { website: r.website }), ...(until && { until }) };
}
/** The shops of the map as they are. */
export const correct = (shops) => shops.flatMap((s) => { const now = corrected(s.id, s.name); return now ? [{ ...s, ...now }] : []; });
/** What the search finds beside `orte.json`, in the same form: places that the map lacks altogether, rebuilt buildings that people ask for, although the list from the map leaves them out, and the spots of `extras` that say how to find them. */
export const besides = (extras) => [
  ...lacking.map(({ name, kind, at, words, info, address, website, hours, source }) => [name, kind, ...at, 190, { words, ...(info && { info }), ...(address && { address }), ...(website && { website }), ...(hours && { hours, from: hostOf(source) }) }]),
  ...sought.map(({ name, kind, at, words, address, website }) => [name, kind, ...at, 190, ...(words || address || website ? [{ ...(words && { words }), ...(address && { address }), ...(website && { website }) }] : [])]),
  ...extras.filter((x) => x.find).map(({ name, find: { kind, at, far = 200 } }) => [name, kind, ...at, far]),
];
