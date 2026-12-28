// How a dustcart goes through its district, second by second: where it drives, where it halts, and who brings which bin. Nothing here draws.
import { alongAt, needed, rideOf, spotAt, type Ride, type Way } from "./bus-times.ts";
import { swing } from "./here.ts";
import { far, pointsOf, sidesOf, type Point } from "./ribbon.ts";

/**
 * The streets, bins and tours of a place, as `eigene-seite/muell.mjs` writes them. Lengths are in decimeters east and north of the center.
 * A street is its name, its district or -1, how far from its middle the bins stand, and its line, each point as the change from the one before.
 * The bins of a district on a street follow as how far along it they stand, below 0 on its left. A tour is a list of streets: the place of the
 * street times 8, plus 4 when it goes against its line, plus the sides that it collects on: 1 for the right, 3 for both and 0 for none.
 */
export type RoundFile = { names: string[]; streets: number[][]; bins: number[][]; tours: number[][] };
export type Street = { name: number; district: number; room: number; line: Point[]; long: number };
/** A bin at the curb: the place of its street in the list, where it stands, in meters east and north, which way its front looks, as an angle from north to the east, and when it is empty. */
export type Bin = { street: number; x: number; y: number; turn: number; done: number };
/** What one of the crew does with one bin, in seconds from the start of the tour: the walk to it, the way to the comb, the lift, the way back, and its end. */
export type Job = { bin: number; walk: number; pull: number; lift: number; bring: number; end: number; /** When they are back on their step, if this was the last one. */ home: number };
export type Halt = { /** How far along its way the cart stands. */ s: number; come: number; go: number; /** The jobs of the one on the left and of the one on the right. */ crew: [Job[], Job[]]; /** The next halt is so close that the crew stays on the steps. */ rides: boolean };
/** One way without turning around. `s` counts along it to the middle between the back axles. */
export type Leg = { way: Way; ride: Ride; from: number; to: number; s0: number; s1: number; halts: Halt[]; /** How long the cart turns around at its end, in seconds. */ turn: number };
export type Plan = { legs: Leg[]; bins: Bin[]; /** How long the tour takes, in seconds. */ long: number; /** When the cart has passed each point of a street for the last time, by the place of the street. */ passed: Map<number, number[]> };
/** Where a cart is. The angles are in radians, `turn` from north to the east, and `speed` is below 0 while it backs up. */
export type Spot = { x: number; y: number; turn: number; roll: number; steer: number; speed: number; halt: Halt | null; /** The last halt that is over and the next one, on this leg. */ before: Halt | null; next: Halt | null; turning: boolean };

/** Meters between the front axle and the middle of the back axles, and from there back to the combs. */
export const BASE = 4.61;
const REACH = 3.23;
/** How tight it turns, in meters, how long each of the three moves takes, and how long the lift needs for a bin, in seconds. */
const TIGHT = 6.5, MOVE = 5, LIFT = 3.4;
/** Its highest speed between two halts, and how fast the crew walks, in meters a second. */
const FASTEST = 13, WALK = 1.7;
/** Bins this close together share a halt, and between halts this close the crew stays on the steps, in meters. */
const TOGETHER = 9, STEPS = 140;
/** Meters between two points of a way, and over how many of them its corners are rounded. */
const EVERY = 2, ROUND = 3;

/** The streets of a file, each with its line in meters. */
export const streetsOf = ({ streets }: Pick<RoundFile, "streets">): Street[] => streets.map(([name, district, room, ...d]) => { const line = pointsOf(d); return { name, district, room: room / 10, line, long: line.reduce((sum, p, i) => sum + (i ? far(p, line[i - 1]) : 0), 0) }; });

/** The way that a cart drives along these streets, on the right side of each and around the corners. `middle` says for each of its points how far along the streets it is. */
function pathOf(parts: { street: Street; back: boolean }[]) {
  const line: Point[] = [], off: number[] = [], middle: number[] = [], starts: number[] = [];
  let gone = 0;
  for (const { street: { line: l, room, long }, back } of parts) {
    starts.push(gone);
    (back ? [...l].reverse() : l).forEach((p, i, all) => {
      if (i) gone += far(p, all[i - 1]);
      if (line.length && far(p, line[line.length - 1]) < 0.05) return;
      line.push(p); middle.push(gone); off.push(Math.max(0.2, room * 0.45 - 0.55));
    });
    gone = starts[starts.length - 1] + long;
  }
  if (line.length < 2) { const [[x, y]] = line; line.push([x, y + 1]); middle.push(gone + 1); off.push(off[0]); }
  const side = sidesOf(line), beside = line.map(([x, y], i): Point => [x + side[i][0] * off[i], y + side[i][1] * off[i]]);
  // The same way with a point every few meters, and then each one between its neighbors, which rounds the corners.
  const even: [number, number, number][] = [[...beside[0], middle[0]]];
  for (let i = 1; i < beside.length; i++) { const [a, b] = [beside[i - 1], beside[i]], n = Math.max(1, Math.round(far(a, b) / EVERY)); for (let k = 1; k <= n; k++) even.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, middle[i - 1] + ((middle[i] - middle[i - 1]) * k) / n]); }
  const n = even.length, x = new Float32Array(n), y = new Float32Array(n), at = new Float32Array(n), mid = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const reach = Math.min(ROUND, i, n - 1 - i);
    let whole = 0;
    for (let k = -reach; k <= reach; k++) { const w = reach + 1 - Math.abs(k), p = even[i + k]; x[i] += p[0] * w; y[i] += p[1] * w; mid[i] += p[2] * w; whole += w; }
    x[i] /= whole; y[i] /= whole; mid[i] /= whole;
    if (i) at[i] = at[i - 1] + Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]);
  }
  return { way: { x, y, at, long: at[n - 1] } satisfies Way, mid, starts };
}
/** Where a rising list reaches a value, read from another list beside it. */
function readAt(from: ArrayLike<number>, to: ArrayLike<number>, v: number) {
  let a = 0, b = from.length - 1;
  if (v <= from[0]) return to[0];
  if (v >= from[b]) return to[b];
  while (b - a > 1) { const m = (a + b) >> 1; if (from[m] <= v) a = m; else b = m; }
  return to[a] + ((to[b] - to[a]) * (v - from[a])) / (from[b] - from[a] || 1);
}
/** Something that looks random but is the same each time. */
const chance = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
/** Where a street is after so many meters, and the way it goes there. */
function alongLine({ line }: Street, along: number) {
  let i = 1, left = along;
  for (; i < line.length - 1; i++) { const l = far(line[i - 1], line[i]); if (left <= l) break; left -= l; }
  const [a, b] = [line[i - 1], line[i]], l = far(a, b) || 1, u: Point = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], t = Math.min(left, l);
  return { at: [a[0] + u[0] * t, a[1] + u[1] * t] as Point, u };
}

/** Plans the tour of a district. */
export function planOf(file: RoundFile, streets: Street[], district: number): Plan {
  const tour = file.tours[district].map((code) => ({ place: code >> 3, street: streets[code >> 3], back: Boolean(code & 4), sides: code & 3 })), here = new Map(file.bins.filter(([, d]) => d === district).map(([street, , ...list]) => [street, list]));
  const bins: Bin[] = [], legs: Leg[] = [], passed = new Map<number, number[]>();
  // It turns around wherever it goes back along the street it came from.
  const runs: (typeof tour)[] = [];
  tour.forEach((t, i) => { const last = tour[i - 1]; if (!last || (last.place === t.place && last.back !== t.back)) runs.push([]); runs[runs.length - 1].push(t); });
  let clock = 0;
  runs.forEach((run, r) => {
    const { way, mid, starts } = pathOf(run), room = TIGHT * Math.sin(Math.PI / 3), s0 = r ? Math.min(room, way.long * 0.4) : 0, s1 = Math.max(s0, r < runs.length - 1 ? way.long - Math.min(room, way.long * 0.4) : way.long);
    const stops: { mid: number; left: boolean; bin: number }[] = [];
    run.forEach(({ street, place, back, sides }, i) => {
      if (sides) for (const v of here.get(place) ?? []) {
        const right = v > 0, along = Math.min(street.long, Math.abs(v) / 10);
        if (sides !== 3 && right === back) continue;
        const { at, u } = alongLine(street, along), e = right ? 1 : -1, n = bins.length, off = street.room + 0.35 * chance(n);
        // Its front looks at the street, though never quite straight.
        bins.push({ street: place, x: at[0] + u[1] * e * off, y: at[1] - u[0] * e * off, turn: Math.atan2(-u[1] * e, u[0] * e) + (chance(n + 0.5) - 0.5) * 0.5, done: 0 });
        stops.push({ mid: starts[i] + (back ? street.long - along : along), left: right === back, bin: n });
      }
    });
    stops.sort((a, b) => a.mid - b.mid);
    const groups: (typeof stops)[] = [];
    for (const s of stops) { const last = groups[groups.length - 1]; if (last && s.mid - last[0].mid < TOGETHER && last.length < 6) last.push(s); else groups.push([s]); }
    const from = clock, halts: Halt[] = [], calls: [number, number, number, number, number][] = [[0, s0, 0, 0, 0]];
    let spot = s0, now = 0;
    const drive = (to: number) => { if (to - spot > 0.3) { now += needed(way, spot, to, true, true, FASTEST); spot = to; } };
    for (const group of groups) {
      const middle = group.reduce((sum, s) => sum + s.mid, 0) / group.length;
      drive(Math.min(s1, Math.max(spot, readAt(mid, way.at, middle) + REACH + 0.6)));
      let ready = now;
      const come = now, [cx, cy] = spotAt(way, spot - REACH), mixed = group.some((s) => s.left) && group.some((s) => !s.left);
      // On one side they set off one after the other, so that they don't walk through each other.
      const crew: [Job[], Job[]] = [[], []], free = [come + 0.6, come + (mixed ? 0.6 : 2.2)], stood = [[cx, cy], [cx, cy]];
      group.forEach(({ left, bin }, i) => {
        // Each takes the bins of their own side. With bins on one side only, they take turns.
        const who = (mixed ? !left : i % 2 === 1) ? 1 : 0, b = bins[bin], way_ = Math.max(1.1, Math.hypot(b.x - cx, b.y - cy) / WALK), [x, y] = stood[who], walk = free[who], pull = walk + Math.max(0.9, Math.hypot(b.x - x, b.y - y) / WALK), lift = pull + way_, bring = lift + LIFT, end = bring + way_, home = end + way_;
        crew[who].push({ bin, walk: from + walk, pull: from + pull, lift: from + lift, bring: from + bring, end: from + end, home: from + home }); b.done = from + bring; free[who] = end; stood[who] = [b.x, b.y]; ready = Math.max(ready, home);
      });
      now = ready + 0.5;
      const last = halts[halts.length - 1];
      if (last) last.rides = spot - last.s < STEPS;
      halts.push({ s: spot, come: from + come, go: from + now, crew, rides: false });
      calls.push([0, spot, come, now, 0]);
    }
    drive(s1);
    if (spot > calls[calls.length - 1][1]) calls.push([0, spot, now, now, 0]);
    const ride = rideOf({ calls, long: now + 30 }, way), turn = r < runs.length - 1 ? 3 * MOVE : 0;
    legs.push({ way, ride, from, to: from + now, s0, s1, halts, turn });
    // When it has passed each point of the streets that it collected on.
    run.forEach(({ street, place, back, sides }, i) => {
      if (!sides) return;
      let along = 0;
      passed.set(place, street.line.map((p, k) => { if (k) along += far(p, street.line[k - 1]); return from + readAt(ride.s, ride.t, Math.min(s1, readAt(mid, way.at, starts[i] + (back ? street.long - along : along)) + REACH)); }));
    });
    clock += now + turn;
  });
  return { legs, bins, long: clock, passed };
}

/** How many bins are empty after so many seconds. */
export const emptied = ({ bins }: Plan, t: number) => bins.reduce((n, b) => n + Number(b.done <= t), 0);
const ease = (t: number) => t * t * (3 - 2 * t);
/** The cart on its way, with both axles on the line. */
function seated(way: Way, s: number) { const [x, y] = spotAt(way, s), [u, v] = spotAt(way, s + BASE), [p, q] = spotAt(way, s + BASE + 2.5), turn = Math.atan2(u - x, v - y); return { x, y, turn, steer: Math.max(-0.65, Math.min(0.65, -swing(turn, Math.atan2(p - u, q - v)))) }; }
/** Where the cart is after so many seconds. `x` and `y` are the middle between its back axles. */
export function cartAt({ legs }: Plan, t: number): Spot {
  let a = 0, b = legs.length;
  while (b - a > 1) { const m = (a + b) >> 1; if (legs[m].from <= t) a = m; else b = m; }
  const leg = legs[a], { way, ride, from, to, s0, s1, halts, turn } = leg, wheel = 0.51;
  if (t <= to || !turn) {
    const now = Math.min(t, to) - from, s = Math.min(s1, Math.max(s0, alongAt(ride, now))), soon = Math.min(s1, Math.max(s0, alongAt(ride, Math.min(to - from, now + 0.25))));
    let i = halts.length - 1;
    while (i >= 0 && halts[i].come > t) i--;
    const stands = i >= 0 && t <= halts[i].go;
    return { ...seated(way, s), roll: s / wheel, speed: (soon - s) * 4, halt: stands ? halts[i] : null, before: halts[stands ? i - 1 : i] ?? null, next: halts[i + 1] ?? null, turning: false };
  }
  // Three moves: ahead to the left, back to the right, and ahead to the left again. They end where they began, the other way around.
  const u = Math.min(2.9999, ((t - to) / turn) * 3), move = Math.floor(u), k = ease(u - move), angle = ((move + k) * Math.PI) / 3, c = Math.cos(angle), s = Math.sin(angle), high = 2 * TIGHT * Math.sin(Math.PI / 3);
  const [right, ahead] = move === 0 ? [TIGHT * (c - 1), TIGHT * s] : move === 1 ? [-TIGHT * c, high - TIGHT * s] : [TIGHT * (1 + c), TIGHT * s];
  const start = seated(way, s1), end = seated(legs[a + 1].way, legs[a + 1].s0), q = u / 3, fx = Math.sin(start.turn), fy = Math.cos(start.turn), bent = swing(start.turn + Math.PI, end.turn), arc = (TIGHT * Math.PI) / 3;
  return { x: start.x + (end.x - start.x) * q + fy * right + fx * ahead, y: start.y + (end.y - start.y) * q - fx * right + fy * ahead, turn: start.turn - angle + bent * q, roll: (s1 + (move === 0 ? k : move === 1 ? 1 - k : k) * arc) / wheel, steer: (move === 1 ? -1 : 1) * 0.6 * Math.min(1, 6 * Math.min(u - move, 1 - u + move)), speed: (move === 1 ? -1 : 1) * 1.3 * Math.sin((u - move) * Math.PI), halt: null, before: null, next: null, turning: true };
}
