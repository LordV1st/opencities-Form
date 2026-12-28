// Which aircraft a phone points at, when someone holds it up to the sky. Everything here only counts, so a test can check it.
import { number } from "./bau.js";
import { bearing, swing } from "./ortung.js";

const DEGREES = 180 / Math.PI, dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
/** Whoever holds a phone up doesn't hit exactly, and its compass is often off by some degrees. So many degrees from the middle still count. */
export const HIT = 14;
/** An aircraft that was in the middle stays the one until another is so many degrees closer, or it is that much farther out than one that would come in. */
const HOLD = 4;

/**
 * Where each aircraft is, seen from `eye` by a phone that points `ahead` with the edge of its picture `up`, see `poseOf` in
 * ortung.js. `eye` and the aircraft are in meters, east, up and south, as the map draws them. `off` is how many degrees it
 * is from the middle of the picture, `arrow` the way to it on the picture, from the upper edge to the right, `side` how far to
 * turn to the right and `higher` how far to lift the phone, and `far` how many meters it is away.
 */
export const sighted = (eye, { ahead, up }, planes) => {
  const right = [ahead[1] * up[2] - ahead[2] * up[1], ahead[2] * up[0] - ahead[0] * up[2], ahead[0] * up[1] - ahead[1] * up[0]];
  // Straight up the phone has no direction any more, and the lower edge of the picture says where someone looks.
  const facing = Math.abs(ahead[2]) < 0.97 ? ahead : up.map((v) => (ahead[2] > 0 ? -v : v));
  return planes.map((p) => {
    const way = [p.x - eye.x, eye.z - p.z, p.y - eye.y], far = Math.hypot(...way), to = way.map((v) => v / far);
    return {
      id: p.id, far, off: Math.acos(Math.min(1, Math.max(-1, dot(to, ahead)))) * DEGREES, arrow: Math.atan2(dot(to, right), dot(to, up)) * DEGREES,
      side: swing(bearing(facing), bearing(to)), higher: (Math.asin(to[2]) - Math.asin(Math.min(1, Math.max(-1, ahead[2])))) * DEGREES,
    };
  });
};

/** The aircraft in the middle, or null. `held` is the id of the one that was there before. */
export const aimedAt = (all, held) => {
  const worth = (p) => p.off - (p.id === held ? HOLD : 0), first = all.reduce((a, b) => (a && worth(a) <= worth(b) ? a : b), null);
  return first && worth(first) < HIT ? first : null;
};
/** The one that people see best, because it is the closest. */
export const closestOf = (all) => all.reduce((a, b) => (a && a.far <= b.far ? a : b), null);

/** What to do to get an aircraft into the picture, in a few words. */
export const wayTo = ({ side, higher }) => {
  const turn = Math.abs(side) > 135 ? "umdrehen" : Math.abs(side) > 8 ? `nach ${side > 0 ? "rechts" : "links"} drehen` : "", lift = higher > 6 ? "höher halten" : higher < -6 ? "tiefer halten" : "";
  const said = [turn, lift].filter(Boolean).join(" und ") || (Math.abs(side) > Math.abs(higher) ? "etwas zur Seite drehen" : "etwas kippen");
  return said[0].toUpperCase() + said.slice(1);
};
/** How far away it is. Nobody can check that to the meter. */
export const awayOf = (far) => `${number(far / 1000, far < 9950 ? 1 : 0)} km entfernt`;
