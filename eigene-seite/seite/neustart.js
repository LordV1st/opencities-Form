// Starts the page again by itself when the device took the memory for the graphics back, so that people go on where they were. Only
// the entry of this page in the history of the browser holds where that was, and only until the page is there again: nothing stays on
// the device. Works without the page, so it can be tested. The idea comes from NL4D (nl4d.nl).

/** People can still read why, in milliseconds. Some browsers bring the map back by themselves meanwhile. */
const WAIT = 1500;
/** If it happens again so soon, starting again doesn't help, and people decide themselves. */
export const SOON = 10 * 60_000;
/** How many pixels are drawn for one of the page's after that, instead of 2. They take less than half of the memory. */
export const SPARING = 1.25;

/** What the page left for itself before it started again, or null. Reading takes it away. */
export const left = ({ history } = globalThis) => {
  const { again, ...state } = history.state ?? {};
  if (!again) return null;
  history.replaceState(Object.keys(state).length ? state : null, "");
  return again;
};

/** Leaves `note` for the page that loads next. */
export const keep = (note, { history } = globalThis) => history.replaceState({ ...history.state, again: note }, "");

/**
 * Watches over the map in `box`. `before` is what `left` found, `note` says where people are, `may` whether the page may go now, and
 * `load` loads it again after it asked the function that it gets, and answers with false if it can't, such as without internet. `tell` shows what happens: "soon" before it
 * starts again, "ask" when people have to do it, with what has to run before the page loads, and null once the map is back.
 */
export function recover({ box, before, note, may, load, tell }, on = globalThis) {
  const { document } = on;
  let /** The map is gone. */ gone = false, /** It went while nobody saw the page. */ unseen = false, /** The browser brought it back. */ back = false, /** People were asked to start it again. */ asked = false, /** When that was good enough to go on. */ came = -Infinity, timer = 0;
  const leave = () => keep({ ...note(), when: Date.now() }, on);
  /** To ask whether the page is there takes a while, so much may have changed. */
  const go = () => { const goes = gone && !document.hidden && may(); if (goes) leave(); return goes; };
  /** Goes on with the map that the browser brought back. */
  const stay = () => { if (!unseen) came = Date.now(); gone = asked = false; on.clearTimeout(timer); tell(null); };
  const again = async () => {
    if (may() && Date.now() - (before?.when ?? -Infinity) >= SOON && (await load(go))) return;
    // Whoever comes back later gets the next try.
    if (!gone || document.hidden) return;
    if (back) return stay();
    asked = true;
    tell("ask", leave);
  };
  const start = () => { on.clearTimeout(timer); tell("soon"); timer = on.setTimeout(again, WAIT); };
  box.addEventListener("webglcontextlost", () => { gone = true; back = false; unseen = document.hidden; if (!unseen) start(); }, true);
  // Once is fine. If the map goes again soon, the memory is too small for it, and it needs the sparing start.
  box.addEventListener("webglcontextrestored", () => { back = true; if (unseen || asked || Date.now() - came >= SOON) stay(); }, true);
  // Phones also take the map from a page that nobody sees, and bring it back. So nothing happens before someone looks.
  document.addEventListener("visibilitychange", () => { if (!gone || asked) return; if (document.hidden) on.clearTimeout(timer); else start(); });
}
