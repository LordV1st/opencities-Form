// Saves the battery of a phone that lies there with the map open. After a minute without a touch the map draws fewer pictures, and
// after five it stops until the next touch. Works without the page, so it can be tested. The idea comes from NL4D (nl4d.nl).

/** So long after the last touch the map slows down, and so long after it stops, in milliseconds. */
export const SLOW_AFTER = 60_000, PAUSE_AFTER = 300_000;
/** How many pictures a second it draws meanwhile. Cars and people still move smoothly enough to watch. */
export const SLOW = 30;

/** How many pictures a second the map should draw at most, so many milliseconds after the last touch. */
export const paceFor = (ms) => (ms < SLOW_AFTER ? Infinity : ms < PAUSE_AFTER ? SLOW : 0);

/**
 * Looks every second how long nobody has touched anything. `busy` says that the map has to go on at full speed, and `goes` that someone
 * watches without touching, such as on a bus, so that it only slows down. `pace` hears every change, in pictures a second.
 */
export function saving({ busy, goes, pace }, on = globalThis) {
  const clock = () => on.performance.now(), /** What is pressed right now. */ held = new Set();
  let last = clock(), now = Infinity;
  const settle = () => { const next = paceFor(clock() - last); if (next !== now) pace(now = next); };
  const touched = () => { last = clock(); settle(); };
  on.addEventListener("pointerdown", (e) => { held.add(e.pointerId); touched(); }, true);
  for (const name of ["pointerup", "pointercancel"]) on.addEventListener(name, (e) => { held.delete(e.pointerId); touched(); }, true);
  // Screen readers only click or change a slider, without a finger before it.
  for (const name of ["click", "input", "keydown", "wheel"]) on.addEventListener(name, touched, { capture: true, passive: true });
  on.document.addEventListener("visibilitychange", touched);
  on.setInterval(() => {
    // Whoever gets off the bus has some time left before everything stops.
    if (held.size || busy()) last = clock(); else if (goes()) last = Math.max(last, clock() - SLOW_AFTER);
    settle();
  }, 1000);
}
