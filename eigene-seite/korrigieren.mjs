// What the map of Oelde still says, although it is no longer true. The corrections stand in korrekturen.json.
import { readFileSync } from "node:fs";

export const { geschlossen: listed, umbenannt: renamed, umgezogen: moved, neu: added, hinweise: notes, ohneDach: roofless } = JSON.parse(readFileSync(new URL("./korrekturen.json", import.meta.url), "utf8"));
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
