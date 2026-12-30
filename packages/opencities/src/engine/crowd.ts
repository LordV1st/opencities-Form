import * as THREE from "three";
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

/** Meters from the eye within which the people of the town are drawn, and within which they are loaded. */
export const FAR = 330, LOADS = 420;
/** Seconds that they take to come or go. */
export const FADES = 0.6;
/** The made-up people of the town, who stroll through its streets and train on its sports grounds. */
export const townsfolkLater = (host: PeopleHost) => crowdLater({ shapes: () => import("./people/passers.ts"), close: () => import("./people/passers-close.ts"), sheets: () => (host.small ? import("./people/passers-small.ts") : import("./people/passers-large.ts")) }, host);
/** Which share of them is out right now. In the dark and in bad weather most of them stay at home. */
export const usualOf = ({ uNight, uStorm }: PeopleHost["uniforms"]) => (1 - 0.8 * uNight.value) * (1 - 0.6 * uStorm.value);
/** The color of clothes or hair, as `put` takes it. */
export const rgb = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace).toArray() as [number, number, number];
