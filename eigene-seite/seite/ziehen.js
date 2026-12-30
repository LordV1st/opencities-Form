// How the sheet of a phone moves under a finger: how high it stands meanwhile, where it comes to rest after that, and how
// long it takes to get there. Heights and ways are in pixels, times in milliseconds, and speeds are above 0 on the way up.

/** So far a finger moves before the sheet goes along. In its top row there is nothing to tap, but on the page an unsteady finger should still press a button, and browsers allow about as much. */
export const SLOPS = { top: 6, page: 14 };
/** Whoever reaches for the bar of the sheet often lands a little above it, on the map. So far up a finger still means the sheet. */
export const REACH = 16;
/** A finger that is at least this fast throws the sheet. */
const THROW = 0.25;
/** Only the end of the way says how fast the finger was. Whoever holds still before letting go doesn't throw. */
const LATELY = 100;
/** How far the sheet gives way above its highest stop, at most. */
const GIVES = 32;
/** How far a page rolls on by itself after a finger that moved it here, in pixels for each pixel in a millisecond. About as far as on phones. */
export const ROLLS = 300;
/** The first point of the curve of the glide. The sheet leaves the finger quickly and comes to rest softly, as sheets do on phones. */
const [X, Y] = [0.32, 0.72];
export const EASING = `cubic-bezier(${X},${Y},0,1)`;
/** So many times as fast as on average that curve starts. */
const START = Y / X;
/** How long a glide takes, at least and at most. */
const [SHORT, LONG] = [160, 320];

/** The height for a finger that asks for so much. Above the highest stop the sheet follows less and less. */
export const heightFor = (asked, top) => { const over = asked - top; return over <= 0 ? Math.max(0, asked) : top + (GIVES * over) / (over + 3 * GIVES); };

/** How fast a finger was at the end, from its spots `{ y, at }` and the time when it let go. A busy phone reports only a few of them, so the last one before that end says where the finger was when it began. */
export const speedOf = (spots, now) => {
  const begin = now - LATELY, first = spots.findLast(({ at }) => at < begin) ?? spots[0], last = spots.at(-1), time = last?.at - Math.max(first?.at, begin);
  return time > 0 ? (first.y - last.y) / time : 0;
};

/** The stop where the sheet comes to rest, out of `stops` from low to high. A third of the way from one to the next is enough, and never more than 90 pixels. A throw takes it to the next one from where it stood, `from`, however short it is. */
export const restOf = ({ stops, from, high, speed }) => {
  const above = stops.find((stop) => stop > high), below = stops.findLast((stop) => stop <= high);
  if (above === undefined) return below;
  const [here, there] = from <= below ? [below, above] : [above, below], far = Math.abs(high - here) > Math.min((above - below) / 3, 90);
  if (Math.abs(speed) < THROW) return far ? there : here;
  // Whoever changes their mind throws it back.
  return speed > 0 === there > here && (far || here === from) ? there : here;
};

/** How long the glide over a way takes. After a throw it starts about as fast as the finger was. */
export const timeFor = (way, speed = 0) => (Math.abs(speed) < THROW ? LONG : Math.min(LONG, Math.max(SHORT, START * Math.abs(way / speed))));

/** The step of a slider under a finger, from 0 to `last`. `x` is the way from its left end, and the middle of its `thumb` never reaches the ends. */
export const stepAt = (x, { width, thumb, last }) => Math.round(Math.min(1, Math.max(0, (x - thumb / 2) / (width - thumb))) * last);
