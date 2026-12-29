// Notices when a device draws too slowly. It draws nothing itself, so the tests can read it.

/** Pictures that follow each other more slowly than this, in milliseconds, jerk. Drawing one is to blame if it takes longer than `LONG`, and should take `GOOD` afterwards. */
const JERKY = 26, LONG = 20, GOOD = 14;
/** How many pictures it takes to judge that, at first and at most. */
const FEW = 15, MANY = 120;

/**
 * Hears how long after the last one each picture came, and says what share of the work may stay: less than 1 as soon as most of the last ones came too slowly. `cost` draws one and says how long that took,
 * because the graphics aren't always to blame: a phone that saves its battery shows fewer pictures, however simple they are. Each time that it has asked, it waits twice as long before it does so again, because asking takes time too.
 */
export function pace(cost) {
  const spent = [];
  let many = FEW;
  return (ms) => {
    if (spent.push(ms) < many) return 1;
    const usual = spent.sort((a, b) => a - b)[many >> 1];
    spent.length = 0;
    if (usual < JERKY) return 1;
    many = Math.min(MANY, many * 2);
    const took = cost();
    return took > LONG ? Math.max(0.4, GOOD / took) : 1;
  };
}
