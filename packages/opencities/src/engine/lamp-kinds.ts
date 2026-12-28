/** How the lamps of `street-things.json` look, in the order of their numbers there. Never move one, because the files count on the order. */
type LampKind = { shape: "postLamp" | "armLamp" | "dishLamp" | "bowLamp"; /** How far the lamp reaches over its straight post, and how far out over the street its light is, in meters. */ head: number; out: number; /** How wide the lit street under it is taken to be. */ wide: number };
export const LAMPS: Record<string, LampKind> = {
  /** A cone of white glass under a flat hat, as in most streets with homes. */
  cone: { shape: "postLamp", head: 0.62, out: 0, wide: 6 },
  /** An arm that bends over the street, as along the main roads. */
  arm: { shape: "armLamp", head: 0.62, out: 1.05, wide: 11 },
  /** Clear glass under a wide shade, as in newer streets. */
  dish: { shape: "dishLamp", head: 0.72, out: 0, wide: 7 },
  /** A mast that bends over in a wide curve, with one long tube of light at its end. */
  bow: { shape: "bowLamp", head: 2.25, out: 1.75, wide: 11 },
};
/** The number of the kind that a lamp has when nobody said it: from 5.5 meters up, one with an arm. */
export const lampBy = (tall: number) => (tall >= 5.5 ? 1 : 0);
