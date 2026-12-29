import { hoverOf } from "./jump.ts";
import { ease } from "./rush.ts";

// How fast people go on foot and fly on a page that asks for `gentle` steps: the further they push, the faster, and slow enough to stop where they want to. Nothing here draws.

/** Meters per second: the slowest steps, and a run with the stick pushed all the way or a key held down. */
const STROLL = 1.2, RUN = 7;
/** From where on a stick counts, and from where on it is pushed all the way. A thumb rarely gets to the very edge. */
const LEAST = 0.15, MOST = 0.92;
/** The share of their speed that people fly with close to the ground, and between which heights it grows to all of it, in meters. The first jump goes as high as the lower one. */
const LOW = 0.2, ROOFS = 25, SKY = 250;

/** A push from -1 to 1 that starts softly: a little of it does much less than half, and all of it does as much as ever. */
export const soft = (push: number) => Math.sign(push) * Math.min(1, Math.max(0, (Math.abs(push) - LEAST) / (MOST - LEAST))) ** 1.5;

/** The speed on foot that a push asks for. `hurry` doubles it, as the key for running does. */
export const footPace = (push: number, hurry: boolean) => (STROLL + (RUN - STROLL) * soft(push)) * (hurry ? 2 : 1);
/** How many times faster people get on foot by going straight ahead for long. */
export const longer = (held: number) => 1 + ease(held, 2, 6);

/** The speed ahead in the air, by how far someone pushes and how high they are above the ground. `boost` is what holding on multiplies the speed by, and counts less down there too. */
export const airPace = (push: number, high: number, boost: number) => {
  const { ahead } = hoverOf(soft(push)), share = LOW + (1 - LOW) * ease(high, ROOFS, SKY);
  return ahead > 0 ? ahead * share * (1 + (boost - 1) * share) : ahead;
};
