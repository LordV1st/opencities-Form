// Notices when a device draws too slowly. It draws nothing itself, so the tests can read it.

/** Pictures that follow each other more slowly than this, in milliseconds, jerk. It is judged by so many of them (`MANY`). Drawing one is to blame if it takes longer than `LONG`, and should take `GOOD` afterwards. */
const JERKY = 26, MANY = 15, LONG = 20, GOOD = 14;

/**
 * Hears how long after the last one each picture came, and says what share of the work may stay: less than 1 as soon as most of the last ones came too slowly. `cost` draws one and says how long that took,
 * because the graphics aren't always to blame: a phone that saves its battery shows fewer pictures, however simple they are. It asks at most four times, so that nobody pays for that again and again.
 */
export function pace(cost) {
  const spent = [];
  let tries = 4;
  return (ms) => {
    if (!tries || spent.push(ms) < MANY) return 1;
    const usual = spent.sort((a, b) => a - b)[MANY >> 1];
    spent.length = 0;
    if (usual < JERKY) return 1;
    tries--;
    const took = cost();
    return took > LONG ? Math.max(0.4, GOOD / took) : 1;
  };
}
