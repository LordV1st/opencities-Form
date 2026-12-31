import * as THREE from "three";
import { later } from "./later.ts";
import type { People, PeopleHost } from "./people.ts";

/** Where the shapes and the pictures of some people are. `close` holds the most detailed shapes, for whoever is seen from a few steps away, and `small` the pictures for a phone. */
type Files = { shapes(): Promise<Pick<People, "FIGURES" | "BYTES">>; close(): Promise<Pick<People, "BYTES">>; large(): Promise<Pick<People, "SHEETS">>; small(): Promise<Pick<People, "SHEETS">> };
const SETS = {
  /** Who empties the bins. */
  crew: { shapes: () => import("./people/crew.ts"), close: () => import("./people/crew-close.ts"), large: () => import("./people/crew-large.ts"), small: () => import("./people/crew-small.ts") },
  /** Who strolls through the town. */
  passers: { shapes: () => import("./people/passers.ts"), close: () => import("./people/passers-close.ts"), large: () => import("./people/passers-large.ts"), small: () => import("./people/passers-small.ts") },
  /** Who trains on its sports grounds. */
  athletes: { shapes: () => import("./people/athletes.ts"), close: () => import("./people/athletes-close.ts"), large: () => import("./people/athletes-large.ts"), small: () => import("./people/athletes-small.ts") },
} satisfies Record<string, Files>;

/** People who come once they are called for the first time. */
export const crowdLater = (set: keyof typeof SETS, host: PeopleHost) => later(async () => {
  const { shapes, close, large, small } = SETS[set], [{ peopleOf }, shape, sheet] = await Promise.all([import("./people.ts"), shapes(), (host.small ? small : large)()]), made = peopleOf({ ...shape, ...sheet }, host, close);
  try { await made.ready; } catch (error) { made.dispose(); throw error; }
  return made;
}, host.wake);

/** Meters from the eye within which the people of the town are drawn, within which they are loaded, and beyond which they are let go again, because each of their pictures takes some megabytes. */
export const FAR = 330, LOADS = 420, LEAVES = 3 * LOADS;
/** Seconds that they take to come or go. */
export const FADES = 0.6;
/** Which share of the town's people is out right now. In the dark and in bad weather most of them stay at home. */
export const usualOf = ({ uNight, uStorm }: PeopleHost["uniforms"]) => (1 - 0.8 * uNight.value) * (1 - 0.6 * uStorm.value);
/** The color of clothes or hair, as `put` takes it. */
export const rgb = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace).toArray() as [number, number, number];
