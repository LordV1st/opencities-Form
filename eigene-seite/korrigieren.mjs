// What the map of Oelde still says, although it is no longer true. The corrections stand in korrekturen.json.
import { readFileSync } from "node:fs";

export const { geschlossen: closed, umbenannt: renamed, umgezogen: moved, neu: added, hinweise: notes, ohneDach: roofless } = JSON.parse(readFileSync(new URL("./korrekturen.json", import.meta.url), "utf8"));

/** The shops of the map without those that closed, and with new names for those that have one. */
export const correct = (shops) => shops.filter((s) => !closed.some((c) => c.id === s.id)).map((s) => {
  const r = renamed.find((n) => n.id === s.id);
  return r ? { ...s, name: r.now, ...(r.website && { website: r.website }) } : s;
});
