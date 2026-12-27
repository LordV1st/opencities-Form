// Asks other sites what is happening right now. Everything else on this page comes from the page itself, so nothing here
// starts before someone agreed to that one provider, and nothing keeps the answer. The privacy page says so, so keep it true.

/** Who gets asked. `bauen.mjs` lets the browser reach these addresses and no others. `every` is the time between two questions, in minutes. */
export const LIVE = {
  a2: { address: "https://verkehr.autobahn.de", who: "der Autobahn GmbH des Bundes", every: 5 },
};
/** What people read before they agree. */
export const notice = ({ who }) => `Für die Live-Daten fragt Ihr Browser direkt bei ${who} an. Dort kommt dabei Ihre IP-Adresse an. Die Karte fragt nur, solange die Anzeige an ist.`;

/**
 * Keeps the answer of one provider fresh. `start` is the visitor's yes, and later turns it on again. `read` makes the answer out of
 * the JSON of all `paths`, in their order. `onChange` hears about every new state: `loading` while the first answer is on its way,
 * `data` with the time `at` which it came, and `failed` when the last question had no answer. The older answer stays then.
 */
export function follow({ address, every }, paths, { read, onChange, patience = 15_000 }) {
  const state = { on: false, agreed: false, loading: false, failed: false, data: null, at: 0 }, long = every * 60_000;
  let asking = null, next = 0;
  const get = async (path, signal) => {
    // No cookies, and not from which page someone comes. Only the browser's own Origin line names the site.
    const answer = await fetch(address + path, { credentials: "omit", referrerPolicy: "no-referrer", cache: "no-cache", signal });
    if (!answer.ok) throw new Error(`${answer.status} from ${address}`);
    return answer.json();
  };
  const later = (ms) => { clearTimeout(next); next = setTimeout(ask, ms); };
  async function ask() {
    clearTimeout(next);
    // A page in the background waits until someone looks at it again.
    if (!state.on || asking || document.hidden) return;
    const mine = (asking = new AbortController()), giveUp = setTimeout(() => mine.abort(), patience);
    state.loading = !state.data;
    onChange(state);
    try {
      const data = read(...(await Promise.all(paths.map((p) => get(p, mine.signal)))));
      if (asking === mine) Object.assign(state, { data, at: Date.now(), failed: false });
    } catch (error) { if (asking === mine) { console.warn(error); state.failed = true; } }
    clearTimeout(giveUp);
    if (asking !== mine) return;
    asking = null;
    state.loading = false;
    // Without an answer it tries again sooner, but never in a hurry.
    later(state.failed ? Math.min(long, 60_000) : long);
    onChange(state);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && state.on && !asking) { if (state.failed || Date.now() - state.at >= long) ask(); else later(long - (Date.now() - state.at)); } });
  return {
    state,
    start() { if (state.on) return; state.on = state.agreed = true; if (state.data && Date.now() - state.at < long) { later(long - (Date.now() - state.at)); onChange(state); } else ask(); },
    stop() { if (!state.on) return; state.on = state.loading = false; clearTimeout(next); const old = asking; asking = null; old?.abort(); onChange(state); },
    /** Asks once more right away, after it failed. */
    again: ask,
  };
}
