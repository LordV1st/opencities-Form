// The way back of the browser: its button, the swipe from the edge of a phone and Alt with the left arrow. Each of them closes
// what was opened last, such as a card and then the theme below it, and only leaves the page once nothing is open. The
// history of the browser gets one entry for each open thing, and they all have a number, so that it is clear how many of
// them should still be open. Works without the page, so it can be tested.

/**
 * `layers` answers with each open thing and what closes it, in any order: what opened last closes first. `address` says what stands behind the "#" by now, or null to
 * leave it as it is, and `visit` opens what a link there asks for. The function that this gives back looks again a moment later: call it when something opened or closed.
 */
export function wayBack({ layers, address, visit }, on = globalThis) {
  const { history, location } = on;
  /** Entries that belong together, because no link lies between them. */
  let run = history.state?.run ?? Date.now(), /** The page itself goes back, because something was closed by its own button or isn't open any more after a reload. Until it is there, this is the address it had. */ goes = null, /** The way leads to another link. */ linked = false, /** A link that came while the page was on its way back, which leaves the link again. */ missed = null, /** The entry of a link was there a second ago already, so no event will come for it. */ waited = false, timer = 0, last = null, /** What is open, the oldest first. */ order = [];
  /** What closes each open thing, the newest last. */
  const opened = () => { const now = new Map(layers()); order = [...order.filter((it) => now.has(it)), ...[...now.keys()].filter((it) => !order.includes(it))]; return order.map((it) => now.get(it)); };
  const put = (depth, how = "replaceState", url) => history[how]({ run, depth }, "", url);
  /** Takes an entry that a link made into the count. Its address must stay until `visit` has read it, and on a busy phone the event for that takes a while. */
  const claim = () => { if (!history.state) { run++; put(0); } };
  const settle = () => {
    if (goes !== null || !history.state) return;
    const open = opened().length, { depth } = history.state;
    // Browsers skip entries of a page that nobody has touched yet, and whoever comes by a link wants to go back to where it stood.
    if (open > depth && on.navigator?.userActivation?.hasBeenActive !== false) for (let d = depth + 1; d <= open; d++) put(d, "pushState");
    else if (open < depth) { goes = location.hash; history.go(open - depth); }
  };
  const later = () => { clearTimeout(timer); timer = setTimeout(settle, 0); };
  on.addEventListener("popstate", () => {
    const { state } = history;
    if (state && missed) { const link = missed; missed = null; location.hash = link; return; }
    linked = state?.run !== run;
    // What a link asks for comes with the next event.
    if (!state) { if (goes !== null) { missed = location.hash; setTimeout(() => { missed = null; }, 3000); } goes = null; }
    if (linked) { run = state?.run ?? run; return; }
    if (goes !== null) { put(state.depth, "replaceState", goes || location.pathname + location.search); goes = null; } else for (const close of opened().slice(state.depth).reverse()) close();
    later();
  });
  on.addEventListener("hashchange", () => { if (!history.state || linked) visit(); linked = false; claim(); later(); });
  // Most things open or close with a click. The others, and the view once it rests, are seen a moment later.
  on.addEventListener("click", later);
  setInterval(() => {
    const unread = !history.state;
    if (unread && waited) claim();
    waited = unread && !waited;
    if (unread) return;
    settle();
    const now = address(), rests = now === last;
    last = now;
    if (now !== null && rests && goes === null && location.hash.slice(1) !== now) put(history.state.depth, "replaceState", now ? `#${now}` : location.pathname + location.search);
  }, 1000);
  claim();
  settle();
  return later;
}
