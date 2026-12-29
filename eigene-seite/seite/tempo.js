// Notices when a device draws too slowly. It draws nothing itself, so the tests can read it.

/** Pictures that follow each other more slowly than this, in milliseconds, jerk. Drawing one is to blame if it takes longer than `LONG`, and should take `GOOD` afterwards. */
const JERKY = 26, LONG = 20, GOOD = 14;
/** How many pictures it takes to judge that, at first and at most. */
const FEW = 15, MANY = 120;

/** Hears how long after the last one each picture came, and says when to measure how long drawing one takes: as soon as at least half of the last ones came too slowly. Each time it waits twice as long before it says so again, because measuring takes time too. */
export function pace() {
  let many = FEW, seen = 0, late = 0;
  return (ms) => {
    if (ms >= JERKY) late++;
    if (++seen < many) return false;
    const jerky = late * 2 >= many;
    seen = late = 0;
    if (jerky) many = Math.min(MANY, many * 2);
    return jerky;
  };
}

/** What share of the work may stay if drawing a picture took so many milliseconds. That isn't always to blame: a phone that saves its battery shows fewer pictures, however simple they are. */
export const shareFor = (took) => (took > LONG ? Math.max(0.4, GOOD / took) : 1);
