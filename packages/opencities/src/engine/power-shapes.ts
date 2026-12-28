// How a pylon is built: the bars of its shaft and arms, and the insulators that hold its wires. Everything here only counts, so tests can check it without a browser.

/** How a wire is held: clamped to the steel, pulled from both sides, or hung from an arm. Then the number says how far the two halves of its V are apart at the arm, in meters from the middle, and 0 is a single string. */
export type Hold = "fixed" | "pull" | number;
/** Where a wire is held: meters to the right of the pylon's middle, meters above its lowest arm, kilovolts, and how. 0 kilovolts is a wire that carries no power, such as the one at the very top against lightning. */
export type Hook = [across: number, high: number, kv: number, hold: Hold];
/** A kind of pylon. Heights count from its lowest arm, because pylons of one kind only differ in how far that is above the ground. */
export type PylonType = { /** Height and half the width of the shaft, from the bottom up. Empty for arms on another pylon's shaft. */ shaft: [high: number, half: number][]; /** Height, how far it reaches to each side, and how far above it its upper bars begin at the shaft. */ arms: [high: number, reach: number, rise: number][]; wires: Hook[] };
/** `kv` are its voltages, the highest first, `by` whose it is, and `runs` between which places it goes. */
export type PowerLine = { id: string; kv: number[]; /** It carries the current of the railway. */ rail?: true; by: string[]; runs: { kv: number; name: string }[] };
/** `turn` is the compass direction of its wires, `arm` the height of its lowest arm above the sea, and `tall` its height above the ground, all in degrees and meters. */
export type Pylon = { id: string; type: string; at: [lat: number, lon: number]; turn: number; arm: number; lines: number[]; number?: string; tall?: number; /** Arms that are fixed to the pylon with this place in the list. */ on?: number };
/** Two pylons, the line between them, how far its wires hang through in the middle and how far the one at the top does, in meters. The last one says which wires belong together, where that isn't the same place in both lists. */
export type Span = [from: number, to: number, line: number, sag: number, topSag: number, pairs?: [number, number][]];
/** 380 kilovolts for a whole country, 110 for a region, and the railway's own. The viewer colors lines by it, and a page names them by it. */
export type LineKind = "long" | "region" | "rail";
export type PowerFile = { types: Record<string, PylonType>; lines: PowerLine[]; pylons: Pylon[]; spans: Span[] };

type Spot = [x: number, y: number, z: number];
/** A bar from one spot to another, half as thick as `half` says in meters. 1 is an insulator. */
export type Bar = { a: Spot; b: Spot; half: number; kind: 0 | 1 };

/** Half the width of a shaft at some height. Below its lowest measured spot it goes on as it was. */
export function halfAt(shaft: PylonType["shaft"], high: number) {
  let i = shaft.findIndex(([h]) => h >= high);
  i = Math.min(shaft.length - 1, Math.max(1, i < 0 ? shaft.length - 1 : i));
  const [[h0, w0], [h1, w1]] = [shaft[i - 1], shaft[i]];
  return Math.max(0.03, w0 + ((w1 - w0) * (high - h0)) / (h1 - h0));
}

/** So much voltage takes four wires side by side instead of one, and thicker insulators. */
export const bundled = (kv: number) => kv > 200;
export const kindOf = ({ rail, kv }: PowerLine): LineKind => (rail ? "rail" : bundled(kv[0]) ? "long" : "region");

/** The arm that a wire hangs from: the lowest one above it. */
export const armOver = (type: PylonType, high: number) => type.arms.filter(([h]) => h >= high - 0.01).sort((a, b) => a[0] - b[0])[0];
/** How far a pulled wire's insulators reach along it. Four times the voltage needs more than twice the length. */
export const pullOf = (kv: number) => (bundled(kv) ? 4.4 : 1.9);
/** Half the thickness of an insulator. */
export const thickOf = (kv: number) => (bundled(kv) ? 0.1 : 0.085);
/** Whether its wires end at it and begin again, which takes the pull of them. The others only carry their weight. */
export const pulls = (type: PylonType) => type.wires.some(([, , , hold]) => hold === "pull");

/** All bars of a kind of pylon, with the wires' insulators. x is to the right, y up from the lowest arm, and z back along the line. `fine` has every bar, and without it only those that show from far away. `down` is how far the legs reach, if that is lower than anybody measured. */
export function barsOf(type: PylonType, fine: boolean, down = 0): Bar[] {
  const bars: Bar[] = [], { arms } = type, shaft = type.shaft.length && down < type.shaft[0][0] ? [[down, halfAt(type.shaft, down)] as [number, number], ...type.shaft] : type.shaft, add = (a: Spot, b: Spot, half: number, kind: 0 | 1 = 0) => bars.push({ a, b, half, kind });
  const corner = (high: number, i: number): Spot => { const w = halfAt(shaft, high); return [[1, 1, -1, -1][i % 4] * w, high, [1, -1, -1, 1][i % 4] * w]; };
  const heavy = shaft.length ? 0.03 + 0.032 * halfAt(shaft, 0) : 0.07, thin = heavy * 0.5;
  if (shaft.length) {
    const bottom = shaft[0][0], top = shaft[shaft.length - 1][0];
    for (let i = 1; i < shaft.length; i++) for (let k = 0; k < 4; k++) add(corner(shaft[i - 1][0], k), corner(shaft[i][0], k), heavy);
    // The crossed bars between the corners stand about as high as the shaft is wide, and start anew at each arm.
    const levels = [...new Set([...arms.flatMap(([h, , rise]) => [h, h + rise]), 0])].filter((h) => h < top).sort((a, b) => a - b), tip = shaft[shaft.length - 2][0], steps: number[] = [...levels];
    const step = fine ? 1.75 : 3.6, between = (from: number, to: number) => { const n = Math.max(1, Math.round((to - from) / (step * halfAt(shaft, (from + to) / 2)))); for (let i = 1; i < n; i++) steps.push(from + ((to - from) * i) / n); };
    for (let i = 1; i < levels.length; i++) between(levels[i - 1], levels[i]);
    if (tip > levels[levels.length - 1]) { between(levels[levels.length - 1], tip); steps.push(tip); } else if (top - levels[levels.length - 1] > 1) between(levels[levels.length - 1], top);
    for (let h = levels[0]; h > bottom; ) { h -= step * halfAt(shaft, h); steps.push(Math.max(bottom, h)); }
    steps.sort((a, b) => a - b);
    for (let i = 1; i < steps.length; i++) for (let k = 0; k < 4; k++) { add(corner(steps[i - 1], k), corner(steps[i], k + 1), thin); add(corner(steps[i - 1], k + 1), corner(steps[i], k), thin); }
    for (const h of [...levels, ...shaft.slice(1, -1).map(([v]) => v)]) for (let k = 0; k < 4; k++) add(corner(h, k), corner(h, k + 1), thin);
  }
  for (const [high, reach, rise] of arms) for (const side of [-1, 1]) {
    const foot = shaft.length ? halfAt(shaft, high) : 0.9, head = shaft.length ? halfAt(shaft, high + rise) : 0.7, end = 0.14;
    /** A spot on the lower or the upper bars, from 0 at the shaft to 1 at the end of the arm. */
    const on = (t: number, up: boolean, z: number): Spot => { const w = up ? head : foot; return [side * (w + (reach - w) * t), up ? high + rise * (1 - t) + 0.06 * t : high, z * (w + (end - w) * t)]; };
    for (const z of [-1, 1]) { add(on(0, false, z), on(1, false, z), heavy * 0.8); add(on(0, true, z), on(1, true, z), heavy * 0.62); }
    if (!fine) continue;
    // Long arms are made like the shaft, and short ones hang from a few bars.
    const n = Math.max(3, Math.round((reach - foot) / 1.5)), long = reach > 9;
    for (let i = 0; i < n; i++) {
      const t = i / n, u = (i + 1) / n;
      add(on(t, false, i % 2 ? 1 : -1), on(u, false, i % 2 ? -1 : 1), thin * 0.8);
      add(on(u, false, -1), on(u, false, 1), thin * 0.8);
      if (long && i < n - 1) for (const z of [-1, 1]) { add(on(u, false, z), on(u, true, z), thin * 0.8); add(on(t, true, z), on(u, false, z), thin * 0.8); }
    }
    if (!long) for (const z of [-1, 1]) { add(on(0, true, z), on(0.5, false, z), thin); add(on(0.5, false, z), on(0.5, true, z), thin * 0.8); }
  }
  if (fine) for (const [across, high, kv, hold] of type.wires) {
    if (typeof hold !== "number") continue;
    const [arm, reach] = armOver(type, high), wide = thickOf(kv), link = hold > 1 ? 0.75 : 0.3;
    if (!hold) { add([across, arm, 0], [across, high + 0.12, 0], wide, 1); continue; }
    for (const side of [-1, 1]) add([Math.max(-reach, Math.min(reach, across + side * hold)), arm, 0], [across + side * 0.08, high + link, 0], wide, 1);
    add([across, high + link, 0], [across, high, 0], 0.035);
  }
  return bars;
}

/** Where a pylon's wires are held, in meters east, up and south of the map's middle. */
export function hooksOf(type: PylonType, [x, y, z]: Spot, turn: number): Spot[] {
  const t = (turn * Math.PI) / 180;
  return type.wires.map(([across, high]) => [x + across * Math.cos(t), y + high, z + across * Math.sin(t)]);
}

/** A pylon for its wires: its kind, and where it holds them, from `hooksOf`. */
export type Holder = { type: PylonType; hooks: Spot[] };
/** The wires of a span: `at` says which hooks they lead from and to, and `sag` how far they hang through. A wire that only one of the pylons has ends there. */
export const wiresOf = (a: Holder, b: Holder, [, , , sag, topSag, pairs]: Span) => (pairs ?? a.type.wires.slice(0, b.type.wires.length).map((_, i) => [i, i] as [number, number])).map(([i, j]) => {
  const [, , kv, hold] = a.type.wires[i];
  return { kv, at: [i, j], held: [hold, b.type.wires[j][3]], from: a.hooks[i], to: b.hooks[j], sag: i || hold !== "fixed" ? sag : topSag };
});
/** A spot on a wire, from 0 at its beginning to 1 at its end. */
export const hanging = (from: number[], to: number[], sag: number, t: number) => [0, 1, 2].map((k) => from[k] + (to[k] - from[k]) * t - (k === 1 ? 4 * sag * t * (1 - t) : 0)) as Spot;
