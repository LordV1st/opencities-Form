// Where a view looks from, so that people see what they asked for. Works without the page, so it can be tested.

const METERS = 111320;
/** How far down a view from above looks, in radians. Flatter than that, houses and trees hide the ground behind them. */
const DOWN = 0.95;
/** Which way a camera looks, as a compass direction in degrees. */
export const facingOf = ({ angle }) => (-angle * 180) / Math.PI;
/** The view of one place, as the search and a shared link show it. */
export const viewOf = ({ at, far = 190 }) => ({ at, facing: 0, distance: far, rise: 0.75, lift: 5 });

/** Looks down on the same spot, from at least so many meters away and at most three times as many. A view that does so already stays as it is, which is null, as long as it isn't so close or so far that nobody sees much of a theme. */
export const above = ({ at, distance, rise, angle }, least) => (rise < 0.8 || distance < least / 4 || distance > least * 4 ? { at, facing: facingOf({ angle }), distance: Math.min(least * 3, Math.max(least, distance)), rise: Math.max(DOWN, rise), lift: 5 } : null);

/** The spots around a middle that belong together: the nearest ones, but none that lies so far out that the others would become tiny. */
export function closest(spots, from, many = 12) {
  const near = spots.map((at) => [from(at), at]).sort((a, b) => a[0] - b[0]), most = Math.max(900, 2 * (near[Math.min(2, near.length - 1)]?.[0] ?? 0));
  return near.filter(([far]) => far <= most).slice(0, many).map(([, at]) => at);
}

/** Looks from above at all of these spots. `wide` is how wide the map is for its height, `up` how many degrees of it the camera sees up and down, and `free` how much of its height nothing covers. `rise` is how far down it looks. */
export function around(spots, { wide, up, free }, least = 0, rise = DOWN) {
  const side = (k) => { const all = spots.map((s) => s[k]); return [Math.min(...all), Math.max(...all)]; };
  const [[south, north], [west, east]] = [side(0), side(1)], mid = [(south + north) / 2, (west + east) / 2], sees = 2 * Math.tan((up * Math.PI) / 360);
  const across = (east - west) * METERS * Math.cos((mid[0] * Math.PI) / 180), along = (north - south) * METERS;
  // What stands at the edge needs room for its sign.
  return { at: mid, facing: 0, distance: Math.max(least, (across * 1.3) / (sees * wide), (along * 1.3 * Math.sin(rise)) / (sees * free)), rise, lift: 5 };
}

/** Looks from the south at all of something large, such as a church, as close as the free part of the map allows. `across` is how wide it is and `tall` how high, in meters, and the rest is as for `around`. */
export function whole({ at, across, tall }, { wide, up, free }, rise = 0.5) {
  const sees = 2 * Math.tan((up * Math.PI) / 360), room = 1.15;
  return { at, facing: 0, distance: Math.max(18, (across * room) / (sees * wide), ((across * Math.sin(rise) + tall * Math.cos(rise)) * room) / (sees * free)), rise, lift: tall / 2 };
}
/** The same view for someone who is `now` so many meters away: all of it at first, and a step closer for whoever sees all of it already. */
export const nearer = (pose, now) => ({ ...pose, distance: now > pose.distance * 1.25 ? pose.distance : Math.min(now, Math.max(pose.distance / 2, now * 0.7)) });
