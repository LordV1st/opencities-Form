import * as THREE from "three";
import type { Ground } from "./hills.ts";
import type { Spot } from "./squares.ts";

/** Meters that a pixel covers where real windows start to load. Single panes show only from closer than that, on any screen, so hardly anybody sees the guessed ones make way. See `close` in shaders.ts, which starts at 0.22. */
const COARSE = 0.26;
/** Seconds until a file counts as lost, so one that hangs doesn't hold up all the others. */
const LOST = 20;
/** How many squares may have their real windows. Beyond that, those far behind get the guessed ones back, because every window takes memory. */
const MOST = 16;

type Square = { key: string; box: THREE.Box3; /** Gives its houses the windows of this file, or without one the guessed ones again. */ change: (text?: string) => Promise<void>; /** When its file may be asked for again, after it didn't come. */ after: number };

/** Gives houses their real windows once someone comes close, one square after the other, the closest first. Far away they keep the guessed ones, so nobody downloads the windows of a whole city to see a part of it. `get` fetches the file of a square, and `done` hears of every square that changed, so that a page which only draws when something changes can show it and ask for the next. */
export function realWindows(get: (key: string) => Promise<string>, ground: Ground, done = () => {}) {
  const guessed = new Set<Square>(), real = new Set<Square>();
  let busy = false;
  const fetched = (key: string) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    return Promise.race([get(key), new Promise<never>((_, lost) => { timer = setTimeout(() => lost(new Error(`${key} took too long.`)), LOST * 1000); })]).finally(() => clearTimeout(timer));
  };
  const turn = async (square: Square, from: Set<Square>, to: Set<Square>) => {
    busy = true;
    try {
      await square.change(to === real ? await fetched(square.key) : undefined);
      from.delete(square);
      to.add(square);
      done();
    } catch { square.after = performance.now() + 10_000; } finally { busy = false; }
  };
  return {
    /** A square whose houses stand. */
    add({ key, box: [west, south, east, north], high }: Spot, change: Square["change"]) {
      const foot = ground((west + east) / 4, -(south + north) / 4);
      guessed.add({ key, box: new THREE.Box3(new THREE.Vector3(west / 2, foot, -north / 2), new THREE.Vector3(east / 2, foot + high, -south / 2)), change, after: 0 });
    },
    /** `scale` is how many pixels a meter has from a meter away. */
    follow(eye: THREE.Vector3, scale: number) {
      if (busy) return;
      const near = COARSE * scale;
      const far = (from: Set<Square>) => Array.from(from, (square) => ({ square, away: square.box.distanceToPoint(eye) })).sort((a, b) => a.away - b.away);
      const next = far(guessed).find(({ square, away }) => away < near && performance.now() >= square.after), last = !next && real.size > MOST ? far(real).at(-1)! : null;
      if (next) void turn(next.square, guessed, real); else if (last && last.away > 2 * near) void turn(last.square, real, guessed);
    },
  };
}
