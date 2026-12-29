// Where a view looks from, so that people see what they asked for. Works without the page, so it can be tested.

const METERS = 111320;
/** How far down a view from above looks, in radians. Flatter than that, houses and trees hide the ground behind them. */
const DOWN = 0.95;
/** Which way a camera looks, as a compass direction in degrees. */
export const facingOf = ({ angle }) => (-angle * 180) / Math.PI;
/** A view that the page knows by heart. Without a number for it, it looks at a spot this many meters over the ground. */
export const poseOf = ([lat, lon, facing, distance, rise, lift = 40]) => ({ at: [lat, lon], facing, distance, rise, lift });
/** The view of one place, as the search and a shared link show it. */
export const viewOf = ({ at, far = 190 }) => ({ at, facing: 0, distance: far, rise: 0.75, lift: 5 });

/** Looks down on the same spot, from at least so many meters away and at most three times as many. A view that does so already stays as it is, which is null, as long as it isn't so close or so far that nobody sees much of a theme. */
export const above = ({ at, distance, rise, angle }, least) => (rise < 0.8 || distance < least / 4 || distance > least * 4 ? { at, facing: facingOf({ angle }), distance: Math.min(least * 3, Math.max(least, distance)), rise: Math.max(DOWN, rise), lift: 5 } : null);

/** The way from one view to another. `far` is how many meters lie between them, and `at` is the view after a share of the way, from 0 to 1. It sets out and lands softly, turns the short way round, and rises in between, so that people see where it goes. Something that drives is elsewhere by the time the view gets there, so `to` can also be a function that says each time where it is. */
export function wayTo(from, to) {
  const goal = typeof to === "function" ? to : () => to, wide = METERS * Math.cos((from.at[0] * Math.PI) / 180);
  /** How far the view turns on the way. If the other one turns meanwhile, it goes on to the same side, and never whips round to the other. */
  let swing = 0;
  const far = ({ at }) => Math.hypot((at[0] - from.at[0]) * METERS, (at[1] - from.at[1]) * wide);
  return {
    far: far(goal()),
    at(share) {
      const now = goal(), close = Math.log(from.distance), end = Math.log(now.distance), up = Math.max(0, Math.log(Math.max(far(now) * 0.5, 1)) - Math.max(close, end));
      swing += (((now.facing - from.facing - swing + 540) % 360) + 360) % 360 - 180;
      const k = share * share * (3 - 2 * share), arc = Math.sin(Math.PI * k), between = (a, b) => a + (b - a) * k;
      return { at: [0, 1].map((i) => between(from.at[i], now.at[i])), facing: from.facing + swing * k, distance: Math.exp(between(close, end) + up * arc), rise: between(from.rise, now.rise) + arc * Math.min(0.35, up * 0.2), lift: between(from.lift, now.lift) };
    },
  };
}

/** The spots around a middle that belong together: the nearest ones, but none that lies so far out that the others would become tiny. */
export function closest(spots, from, many = 12) {
  const near = spots.map((at) => [from(at), at]).sort((a, b) => a[0] - b[0]), most = Math.max(900, 2 * (near[Math.min(2, near.length - 1)]?.[0] ?? 0));
  return near.filter(([far]) => far <= most).slice(0, many).map(([, at]) => at);
}

/** How many meters a camera sees from the top to the bottom, for each meter that they are away. */
const seesOf = (up) => 2 * Math.tan((up * Math.PI) / 360);
/** Looks from above at all of these spots. `wide` is how wide the map is for its height, `up` how many degrees of it the camera sees up and down, and `free` how much of its height nothing covers. `rise` is how far down it looks. */
export function around(spots, { wide, up, free }, least = 0, rise = DOWN) {
  const side = (k) => { const all = spots.map((s) => s[k]); return [Math.min(...all), Math.max(...all)]; };
  const [[south, north], [west, east]] = [side(0), side(1)], mid = [(south + north) / 2, (west + east) / 2], sees = seesOf(up);
  const across = (east - west) * METERS * Math.cos((mid[0] * Math.PI) / 180), along = (north - south) * METERS;
  // What stands at the edge needs room for its sign.
  return { at: mid, facing: 0, distance: Math.max(least, (across * 1.3) / (sees * wide), (along * 1.3 * Math.sin(rise)) / (sees * free)), rise, lift: 5 };
}

/** Looks from the side at something upright, so that all of its `high` meters above the `ground` fit into the free part of the map, with a little air. `room` is as in `around`, with `down` as the way to the middle of the free part. */
export const standing = ({ at, facing, high, ground }, { up, free, down }, least = 4.3) => ({ at, facing, distance: Math.max(least, 0.5 + high / (0.96 * free * seesOf(up))), rise: 0.14, lift: ground + high / 2, down });
/** Looks from the south at all of something large, such as a church, as close as the free part of the map allows. `across` is how wide it is and `tall` how high, in meters, and the rest is as for `around`. */
export function whole({ at, across, tall }, { wide, up, free }, rise = 0.5) {
  const sees = 2 * Math.tan((up * Math.PI) / 360), room = 1.15;
  return { at, facing: 0, distance: Math.max(18, (across * room) / (sees * wide), ((across * Math.sin(rise) + tall * Math.cos(rise)) * room) / (sees * free)), rise, lift: tall / 2 };
}
/** The same view for someone who is `now` so many meters away: all of it at first, and a step closer for whoever sees all of it already. */
export const nearer = (pose, now) => ({ ...pose, distance: now > pose.distance * 1.25 ? pose.distance : Math.min(now, Math.max(pose.distance / 2, now * 0.7)) });
/** The spot on the ground behind the one that a view aims at, which floats `high` meters over it. A pin on the screen stands there. */
export const groundOf = ({ at, facing, rise }, high) => { const way = (facing * Math.PI) / 180, on = high / Math.tan(rise); return [at[0] + (Math.cos(way) * on) / METERS, at[1] + (Math.sin(way) * on) / (METERS * Math.cos((at[0] * Math.PI) / 180))]; };
