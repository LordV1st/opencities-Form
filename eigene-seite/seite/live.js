// Keeps what is happening right now up to date. It asks only this page's own address, where `live/worker.js` holds the answers of
// the providers for everyone, so none of them sees a visitor. Nothing is kept on the device.

/** How long an answer may take, in milliseconds. */
const PATIENCE = 15_000;

/**
 * Follows one source of `live/quellen.js` by its name, from `start` to `stop`. `onChange` hears about every new state:
 * `loading` while there is nothing to show yet, `data` with the time `at` which the provider was asked, `failed` when the last
 * question had no answer, and `fresh` as long as the data may still be shown. Without it, say that there is no current data.
 * `here` is the same moment as `at` on the clock of this device, for what moves on from there.
 */
export function follow(name, onChange) {
  const state = { on: false, loading: false, failed: false, fresh: false, data: null, at: 0, here: 0, expires: 0 };
  /** When the data is too old, when it is worth asking again, and the question that is on its way. */
  let due = 0, asking = null, timer = 0;
  const tell = () => { state.fresh = state.data !== null && Date.now() < state.expires; onChange(state); };
  const later = () => { clearTimeout(timer); timer = setTimeout(ask, Math.max(0, due - Date.now())); };
  async function ask() {
    clearTimeout(timer);
    // A page in the background waits until someone looks at it again.
    if (!state.on || asking || document.hidden) return;
    const mine = (asking = new AbortController()), giveUp = setTimeout(() => mine.abort(), PATIENCE);
    // After a failure it says so until an answer comes, instead of asking and failing by turns.
    if (!state.failed) state.loading = !(state.data !== null && Date.now() < state.expires);
    tell();
    let wait = 60;
    try {
      const reply = await fetch(`./live/${name}`, { credentials: "omit", cache: "no-store", signal: mine.signal });
      if (!reply.ok) throw new Error(`${reply.status} for ${name}`);
      const { at, now, next, keep, failed, data } = await reply.json();
      // The clock of a device can be wrong, so only the time that passes here counts.
      if (asking === mine) { const here = Date.now() - (now - at); Object.assign(state, { data, at, failed, here }); state.expires = here + keep * 1000; wait = next; }
    } catch (error) { if (asking === mine) { console.warn(error); state.failed = true; } }
    clearTimeout(giveUp);
    if (asking !== mine) return;
    asking = null;
    state.loading = false;
    // A moment later than the cache, and not everyone at once.
    due = Date.now() + (wait + 1 + Math.random() * 3) * 1000;
    later();
    tell();
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && state.on && !asking) later(); });
  return {
    state,
    /** What time it is by the clock of the page's own address, because that of a device can be wrong. Before the first answer it is the time of the device. */
    now: () => Date.now() + state.at - state.here,
    start() { if (state.on) return; state.on = true; state.loading = Date.now() >= Math.max(due, state.expires); later(); if (Date.now() < due) tell(); },
    stop() { if (!state.on) return; state.on = state.loading = false; clearTimeout(timer); const old = asking; asking = null; old?.abort(); tell(); },
    /** Asks once more right away, after it failed. */
    again: ask,
  };
}
