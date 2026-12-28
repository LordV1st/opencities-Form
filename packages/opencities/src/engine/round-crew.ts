// What the crew of a dustcart does at a halt: which way they walk, when, and what they take hold of. Nothing here draws.
import { COMB, STEP } from "./dustcart-shapes.ts";
import { swing } from "./here.ts";
import type { Bin, Job } from "./round-plan.ts";

/** Someone or something on the ground: meters east and north, and which way it looks, from north to the east. */
export type Place = { x: number; y: number; turn: number };
/** One of the crew at a moment: where they stand, how many meters they have walked on this way, and how much of a stride they take, from 0 to 1. */
export type Work = { at: Place; gone: number; walk: number;
  /** The bin that they work with, where it stands and how far it leans back on its wheels, and how firmly they hold it, from 0 to 1. */ job?: Job; bin?: Place; lean: number; much: number;
  /** Meters to their step while they get on or off it, and to the buttons while the lift works. */ step?: number; buttons?: number };

const { sin, cos, PI, min, max, hypot, atan2 } = Math;
export const ease = (t: number) => { const k = min(1, max(0, t)); return k * k * (3 - 2 * k); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
const toward = (a: number, b: number, t: number) => a + swing(a, b) * t;
/** How fast the crew walks on the whole, in meters a second, how long the lift needs for a bin, and how long someone takes from an empty comb to the buttons, in seconds. */
const WALK = 1.4, LIFT = 5, ASIDE = 1.9;
/** How far behind the middle of a bin someone stands who holds it, how much farther once it leans back, and how far it leans, in radians. */
const OFF = 0.72, MORE = 0.4, LEAN = 0.42;
/** A bin stands this far behind its comb. */
export const DOCK = 0.36;
/** Two people never come closer to each other than this, in meters. Who sets off second looks for a moment to do so, in steps of `LATER` seconds, `TRIES` times at most. */
const APART = 0.6, LATER = 0.4, TRIES = 60;

/** A spot that is counted from the middle of a cart: to its left, and ahead. */
export const beside = ({ x, y, turn }: Place, left: number, ahead: number): Place => ({ x: x + sin(turn) * ahead - cos(turn) * left, y: y + cos(turn) * ahead + sin(turn) * left, turn });
export const behind = ({ x, y, turn }: Place, by: number): Place => ({ x: x - sin(turn) * by, y: y - cos(turn) * by, turn });
const between = (a: Place, b: Place, t: number): Place => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), turn: toward(a.turn, b.turn, t) }), around = (p: Place): Place => ({ ...p, turn: p.turn + PI });
/** Where someone stands who holds a bin. */
const handle = (bin: Place) => behind(bin, OFF);
/** Where a bin is that hangs on the comb of the one on the left, 0, or on the right, 1. */
const docked = (cart: Place, who: number) => beside(cart, (who ? -1 : 1) * COMB.side, COMB.back - DOCK);
/** The step of each of them. */
export const stepOf = (cart: Place, who: number) => beside(cart, (who ? -1 : 1) * STEP.side, STEP.ahead);

/** How far along their way someone is after a share of the time, and how fast: they start and end slowly, and walk evenly in between. */
const RAMP = 0.25, glide = (t: number) => (t < RAMP ? (t * t) / (2 * RAMP) : t > 1 - RAMP ? 1 - RAMP - (1 - t) ** 2 / (2 * RAMP) : t - RAMP / 2) / (1 - RAMP), pace = (t: number) => min(1, max(0, t / RAMP), max(0, (1 - t) / RAMP)) / (1 - RAMP);
/** How much of a stride someone takes at so many meters a second. */
const strides = (speed: number) => min(1, speed / 0.7);
/** Meters of a bow from one place to another toward `via`, and seconds that so many meters take. */
const bow = (a: Place, b: Place, via: Place) => (hypot(b.x - a.x, b.y - a.y) + hypot(via.x - a.x, via.y - a.y) + hypot(b.x - via.x, b.y - via.y)) / 2, takes = (long: number) => max(0.9, long / WALK), straight = (a: Place, b: Place) => hypot(b.x - a.x, b.y - a.y);
/** Someone who walks from one place to another within some seconds: where they are after a share of that time, how they move their legs, and how far they have come and still have to go. */
function walks(a: Place, b: Place, t: number, seconds: number, via = between(a, b, 0.5)) {
  const k = glide(min(1, max(0, t))), p = between(a, via, k), q = between(via, b, k), long = bow(a, b, via), way = atan2(q.x - p.x, q.y - p.y), firm = min(1, long / 0.6);
  const turn = toward(toward(a.turn, way, ease(t * 5) * firm), b.turn, max(1 - firm, ease(t * 5 - 4)));
  return { at: { ...between(p, q, k), turn }, gone: long * k, walk: strides((long * pace(t)) / seconds), left: long * (1 - k) };
}
/** How firmly someone holds what is `far` away from where they stand to hold it. */
export const holds = (far: number, over = 0.45) => ease(1 - far / over);

/** What one of the crew does at a halt. `cart` is its middle. Null before their first job and after their last one, when they are on their step. */
export function workOf(cart: Place, bins: readonly Bin[], jobs: readonly Job[], who: number, clock: number): Work | null {
  const step = stepOf(cart, who), i = jobs.findIndex((j) => clock < j.end), last = jobs[jobs.length - 1];
  if (!last) return null;
  if (i < 0) {
    const { at, gone, walk, left } = walks(handle(around(bins[last.bin])), step, (clock - last.end) / (last.home - last.end), last.home - last.end);
    return left > 0 ? { at, gone, walk, lean: 0, much: 0, step: left } : null;
  }
  const job = jobs[i], bin: Place = bins[job.bin], dock = docked(cart, who);
  if (clock < job.pull) {
    const from = i ? handle(around(bins[jobs[i - 1].bin])) : step, { at, gone, walk, left } = walks(from, handle(bin), (clock - job.walk) / (job.pull - job.walk), job.pull - job.walk);
    return { at, gone, walk, job, bin, lean: 0, much: holds(left), ...(!i && gone < 0.6 && { step: gone }) };
  }
  if (clock >= job.lift && clock < job.bring) {
    // While the lift works they step aside, to the buttons, and watch the bin.
    const back = clock > job.bring - ASIDE, from = handle(dock), spot = asideOf(cart, who), via = viaOf(cart, who), { at, gone, walk, left } = back ? walks(spot, from, (clock - job.bring) / ASIDE + 1, ASIDE, via) : walks(from, spot, (clock - job.lift) / ASIDE, ASIDE, via);
    return { at, gone, walk, job, lean: 0, much: 0, buttons: back ? gone : left };
  }
  // The bin leans back on its wheels while it is pushed, and whoever pushes it steps back for that.
  const out = clock >= job.bring, from = out ? job.bring : job.pull, long = (out ? job.end : job.lift) - from, t = (clock - from) / long, [a, b] = out ? [dock, around(bin)] : [bin, dock], k = glide(t), at = between(a, b, k), tilt = ease(min(1, t * long * 1.6, (1 - t) * long * 1.6)), way = straight(a, b);
  return { at: behind(at, OFF + MORE * tilt), gone: way * k - MORE * tilt, walk: strides((way * pace(t)) / long), job, bin: at, lean: LEAN * tilt, much: 1 };
}
/** Where they stand at the buttons, and the bow that they take there, around the bin and the corner of the cart. */
const asideOf = (cart: Place, who: number): Place => { const e = who ? -1 : 1, spot = beside(cart, e * 1.88, -4.2); return { ...spot, turn: spot.turn + (e * PI) / 2 }; }, viaOf = (cart: Place, who: number) => beside(cart, (who ? -1 : 1) * 1.8, -5.5);

/** Plans who takes which bin at a halt, from `come` on. `left` says for each bin on which side of the cart it stands. Everybody takes those of their own side. With all bins on one side they take turns, and whoever would walk into the other one waits. */
export function crewOf(cart: Place, bins: readonly Bin[], group: readonly { left: boolean; bin: number }[], come: number): [Job[], Job[]] {
  const mixed = group.some((s) => s.left) && group.some((s) => !s.left), crew: [Job[], Job[]] = [[], []];
  // Whoever pushes a bin walks around it too while it turns.
  const add = (jobs: Job[], who: number, bin: number, walk: number): Job => {
    const last = jobs[jobs.length - 1], from = last ? handle(around(bins[last.bin])) : stepOf(cart, who), b = bins[bin], dock = docked(cart, who), way = takes(hypot(straight(b, dock), (OFF + MORE) * swing(b.turn, dock.turn)) + MORE), to = handle(b), pull = walk + takes(straight(from, to)), lift = pull + way, bring = lift + LIFT, end = bring + way;
    return { bin, walk, pull, lift, bring, end, home: end + takes(straight(handle(around(b)), stepOf(cart, who))) };
  };
  /** Whether the second one stays clear of the first while they do this job. */
  const clear = (job: Job) => {
    for (let t = job.walk, jobs = [...crew[1], job]; t < job.home; t += 0.2) { const a = workOf(cart, bins, crew[0], 0, t), b = workOf(cart, bins, jobs, 1, t); if (a && b && straight(a.at, b.at) < APART) return false; }
    return true;
  };
  group.forEach(({ left, bin }, i) => { if (mixed ? left : i % 2 === 0) crew[0].push(add(crew[0], 0, bin, crew[0].at(-1)?.end ?? come + 0.6)); });
  group.forEach(({ left, bin }, i) => {
    if (mixed ? left : i % 2 === 0) return;
    const soon = crew[1].at(-1)?.end ?? come + 0.6, first = add(crew[1], 1, bin, soon);
    let job = first;
    for (let n = 1; !clear(job); n++) { job = n < TRIES ? add(crew[1], 1, bin, soon + n * LATER) : first; if (job === first) break; }
    crew[1].push(job);
  });
  return crew;
}
