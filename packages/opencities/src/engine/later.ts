// Large parts of the map that come once they are needed, and are asked for again when they didn't arrive.

/** Milliseconds until files that didn't arrive are asked for again. */
const AGAIN = 15_000;

/** Something that is made once it is called for the first time. Until then, and while its files don't arrive, the city goes on without it. */
export function later<T extends { dispose(): void }>(make: () => Promise<T>, wake: () => void) {
  let made: T | null = null, coming = Promise.resolve(), /** Counts how often it was let go, since what was let go meanwhile must not turn up. */ turn = 0, called = false, soonest = 0;
  const letGo = () => { turn++; called = false; made?.dispose(); made = null; };
  return {
    /** Null until everything is here. */
    get here() { return made; },
    /** The promise is kept once it is here, or once it didn't arrive. */
    call() {
      if (called || performance.now() < soonest) return coming;
      called = true;
      const mine = turn;
      return (coming = make().then((what) => { if (mine !== turn) return what.dispose(); made = what; wake(); }, () => { soonest = performance.now() + AGAIN; if (mine === turn) called = false; }));
    },
    /** After the graphics chip lost everything. Whoever needs it calls it again. */
    again: letGo,
    dispose() { letGo(); called = true; },
  };
}

/** The bytes of a file that is fetched when someone asks for them first. They are null until they are here. */
export function bytesLater(get: () => Promise<Uint8Array>, wake: () => void) {
  let bytes: Uint8Array | null = null, soonest = 0;
  return () => {
    if (!bytes && performance.now() >= soonest) { soonest = Infinity; get().then((b) => { bytes = b; wake(); }, () => { soonest = performance.now() + AGAIN; }); }
    return bytes;
  };
}

/** Lets the page answer after every 12 ms of work, through `rest`. */
export function pacer(rest: () => Promise<void>) {
  let since = performance.now();
  return async () => { if (performance.now() - since > 12) { await rest(); since = performance.now(); } };
}
