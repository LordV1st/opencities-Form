// What a phone points at when someone holds it up to the sky: an aircraft, a star, the moon. Everything here only counts, so a test can check it.
import { number, wayOf } from "./bau.js";
import { bearing, swing } from "./ortung.js";

const DEGREES = 180 / Math.PI, dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
/** Whoever holds a phone up doesn't hit exactly, and its compass is often off by some degrees. So many degrees from the middle still count. */
export const HIT = 14;
/** An aircraft that was in the middle stays the one until another is so many degrees closer, or it is that much farther out than one that would come in. What counts from a smaller angle lets go sooner. */
const HOLD = 4;

/** An arrow that says over the ground where someone looks. Straight up the phone has no direction any more, and the lower edge of the picture says it. */
const facingOf = ({ ahead, up }) => (Math.abs(ahead[2]) < 0.97 ? ahead : up.map((v) => (ahead[2] > 0 ? -v : v)));
/** How many degrees an arrow points over the horizon. */
const riseOf = ([, , up]) => Math.asin(Math.min(1, Math.max(-1, up))) * DEGREES;

/**
 * Where each aircraft is, seen from `eye` by a phone that points `ahead` with the edge of its picture `up`, see `poseOf` in
 * ortung.js. `eye` and the aircraft are in meters, east, up and south, as the map draws them. What is too far away for that has an
 * arrow `to` it instead, to the east, to the north and up, and `reach` if it counts from another angle than `HIT`. `off` is how many degrees it
 * is from the middle of the picture, `arrow` the way to it on the picture, from the upper edge to the right, `side` how far to
 * turn to the right and `higher` how far to lift the phone, and `far` how many meters it is away.
 */
export const sighted = (eye, pose, planes) => {
  const { ahead, up } = pose, facing = bearing(facingOf(pose)), rise = riseOf(ahead);
  const right = [ahead[1] * up[2] - ahead[2] * up[1], ahead[2] * up[0] - ahead[0] * up[2], ahead[0] * up[1] - ahead[1] * up[0]];
  return planes.map((p) => {
    const way = p.to ?? [p.x - eye.x, eye.z - p.z, p.y - eye.y], far = Math.hypot(...way), to = way.map((v) => v / far);
    return {
      id: p.id, far, reach: p.reach ?? HIT, off: Math.acos(Math.min(1, Math.max(-1, dot(to, ahead)))) * DEGREES, arrow: Math.atan2(dot(to, right), dot(to, up)) * DEGREES,
      side: swing(facing, bearing(to)), higher: riseOf(to) - rise,
    };
  });
};

/** The one in the middle, or null. `held` is the id of the one that was there before. A single star right there counts more than the constellation around it. */
export const aimedAt = (all, held) => {
  const worth = (p) => (p.off - (p.id === held ? HOLD : 0) * (p.reach / HIT)) / p.reach, first = all.reduce((a, b) => (a && worth(a) <= worth(b) ? a : b), null);
  return first && worth(first) < 1 ? first : null;
};
/** The one that people see best, because it is the closest. */
export const closestOf = (all) => all.reduce((a, b) => (a && a.far <= b.far ? a : b), null);

/** What to do to get something into the picture, in a few words. */
export const wayTo = ({ side, higher }) => {
  const turn = Math.abs(side) > 135 ? "umdrehen" : Math.abs(side) > 8 ? `nach ${side > 0 ? "rechts" : "links"} drehen` : "", lift = higher > 6 ? "höher halten" : higher < -6 ? "tiefer halten" : "";
  const said = [turn, lift].filter(Boolean).join(" und ") || (Math.abs(side) > Math.abs(higher) ? "etwas zur Seite drehen" : "etwas kippen");
  return said[0].toUpperCase() + said.slice(1);
};
/** Where someone looks while nothing is there. */
export const lookOf = (pose) => {
  const rise = Math.round(riseOf(pose.ahead));
  return `Blick nach ${wayOf((bearing(facingOf(pose)) + 360) % 360)}en${rise > 2 ? `, ${rise} Grad hoch` : rise < -15 ? ", nach unten" : ""}`;
};
/** How far away it is. Nobody can check that to the meter. */
export const awayOf = (far) => `${number(far / 1000, far < 9950 ? 1 : 0)} km entfernt`;
