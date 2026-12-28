import type { Crowd, People, PeopleHost } from "./people.ts";

/** Where the shapes and the pictures of some people are. `close` holds the most detailed shapes, for whoever is seen from a few steps away. */
export type PeopleFiles = { shapes(): Promise<Pick<People, "FIGURES" | "BYTES">>; close(): Promise<Pick<People, "BYTES">>; sheets(): Promise<Pick<People, "SHEETS">> };
/** Milliseconds until files that didn't arrive are asked for again. `people.ts` holds the same for the most detailed shapes, but comes only with the rest. */
const AGAIN = 15_000;

/** People who come once they are called for the first time. Until then, and while their files don't arrive, the city goes on without them. */
export function crowdLater({ shapes, close, sheets }: PeopleFiles, host: PeopleHost) {
  let crowd: Crowd | null = null, /** Counts the calls, since a crowd that was let go meanwhile must not turn up. */ turn = 0, called = false, soonest = 0;
  const load = async (mine: number) => {
    const [{ peopleOf }, shape, sheet] = await Promise.all([import("./people.ts"), shapes(), sheets()]);
    if (mine !== turn) return;
    const made = peopleOf({ ...shape, ...sheet }, host, close);
    try { await made.ready; } catch (error) { made.dispose(); throw error; }
    if (mine !== turn) return made.dispose();
    crowd = made;
    host.wake();
  };
  const letGo = () => { turn++; called = false; crowd?.dispose(); crowd = null; };
  return {
    /** Null until everything is here. */
    get crowd() { return crowd; },
    call() {
      if (called || performance.now() < soonest) return;
      called = true;
      const mine = turn;
      load(mine).catch(() => { soonest = performance.now() + AGAIN; if (mine === turn) called = false; });
    },
    /** After the graphics chip lost everything. Whoever needs them calls them again. */
    again: letGo,
    dispose() { letGo(); called = true; },
  };
}
