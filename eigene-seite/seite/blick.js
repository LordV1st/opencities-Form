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
