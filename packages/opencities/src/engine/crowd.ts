import { later } from "./later.ts";
import type { People, PeopleHost } from "./people.ts";

/** Where the shapes and the pictures of some people are. `close` holds the most detailed shapes, for whoever is seen from a few steps away. */
export type PeopleFiles = { shapes(): Promise<Pick<People, "FIGURES" | "BYTES">>; close(): Promise<Pick<People, "BYTES">>; sheets(): Promise<Pick<People, "SHEETS">> };

/** People who come once they are called for the first time. */
export const crowdLater = ({ shapes, close, sheets }: PeopleFiles, host: PeopleHost) => later(async () => {
  const [{ peopleOf }, shape, sheet] = await Promise.all([import("./people.ts"), shapes(), sheets()]), made = peopleOf({ ...shape, ...sheet }, host, close);
  try { await made.ready; } catch (error) { made.dispose(); throw error; }
  return made;
}, host.wake);
