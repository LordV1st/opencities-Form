import { swing, toward } from "../here.ts";
import { ease } from "./rush.ts";

// How fast people go on foot and fly on a page that asks for `gentle` steps: the further they push, the faster, and slow enough to stop where they want to. Nothing here draws.

/** From where on a push on the stick counts, and from where on it is pushed all the way. A thumb rarely gets to the very edge. */
export const LEAST = 0.15, MOST = 0.92;
/** Up to here a push only walks, and beyond it a run begins. An arrow key pushes this far. */
const WALKS = 0.55;
/** Whoever pushes farther than this straight ahead gets into top gear after a while. A walk never does. */
export const STRAIGHT = 0.85;
/** Meters per second: the slowest steps, a brisk walk, and a run with the stick pushed all the way. */
const STROLL = 1.2, BRISK = 1.8, RUN = 7;
/** How fast the figure's clips go over the ground without sliding, in meters per second. */
export const GROUND = { walk: 1.6, run: 2.5, sprint: 4.7, dash: 8.9 };
/** The most rounds of two steps that anybody takes in a second. Feet that kept up with any speed would blur. */
const QUICKEST = 2.4;
/** The share of their speed that people fly with close to the ground, and between which heights it grows to all of it, in meters. The first jump goes as high as the lower one. */
const LOW = 0.2, ROOFS = 25, SKY = 250;

/** How much of the way between two pushes someone has pushed, from 0 to 1. */
const part = (push: number, from: number, to: number) => Math.min(1, Math.max(0, (push - from) / (to - from)));
/** A push from -1 to 1 that starts softly: a little of it does much less than half, and all of it does as much as ever. */
export const soft = (push: number, from = LEAST) => Math.sign(push) * part(Math.abs(push), from, MOST) ** 1.5;

/** The speed on foot that a push asks for. The first half of the way hardly changes it, so a thumb that isn't quite still keeps walking. */
export const footPace = (push: number) => STROLL + (BRISK - STROLL) * part(push, LEAST, WALKS) + (RUN - BRISK) * soft(push, WALKS);

/** How quickly someone gets up to speed and stops, and how quickly they turn. After one second divided by this, about two thirds of the way is done. */
const STARTS = 5, STOPS = 12, TURNS = 11;
/** Someone on foot: how fast they go, which way, and how fast they are turning, in radians. */
type Foot = { pace: number; turn: number; spin: number };
/** Where a moment takes someone who goes on foot, or who has just come down from a flight and leaves its speed behind, also one that went backward. They go where their body points, so they walk around a corner in a curve, and slower the sharper it is. Without `asks` they stop: a walk within a hand's width, a run within half a meter. */
export function footOf({ pace, turn, spin }: Foot, asks: { pace: number; way: number } | null, dt: number): Foot {
  const off = asks ? swing(turn, asks.way) : 0, to = asks ? asks.pace * (0.3 + 0.7 * Math.max(0, Math.cos(off))) : 0, from = Math.max(0, Math.min(pace, RUN * 2)), left = (to - from) * Math.exp(-dt * (to < from ? STOPS : STARTS));
  // A spring that never swings past. It starts and ends softly, and it doesn't matter how long the moment is.
  const push = spin - TURNS * off, fades = Math.exp(-TURNS * dt);
  return { pace: !asks && to - left < 0.05 ? 0 : to - left, turn: turn + off + (push * dt - off) * fades, spin: (spin - TURNS * push * dt) * fades };
}

/** Whoever asks for more than the second speed begins to run, and goes on running as long as they ask for more than the first. */
const JOGS = 2.1, RUNS = 2.6;
/** How hard someone runs, from 0 for a walk to 1 for a run with the stick pushed all the way. */
export const hurryOf = (speed: number, asks: number) => asks > JOGS ? Math.min(1, (speed / RUN) ** 0.6) : 0;
/** Where in a round one foot passes the other. People start and stop there. */
const PASSING = 0.25;
/** Keeps the feet of someone in step with the ground, whatever their speed. `long` is how many seconds each clip takes. */
export function stridesOf(long: Record<keyof typeof GROUND, number>) {
  let running = false, goes = 0, runs = 0, gear = 0, round = PASSING;
  /** How far one round of steps goes with each clip, in meters. */
  const reach = { walk: GROUND.walk * long.walk, run: GROUND.run * long.run, sprint: GROUND.sprint * long.sprint, dash: GROUND.dash * long.dash };
  /** The next moment of someone who goes at `speed` on the way to the one that they ask for, which is 0 to stop: how much of each clip shows, which add up to 1, and how far all of them are in one round of two steps. They start where the left foot lands. */
  return (dt: number, speed: number, asks: number) => {
    // Around the speed where a walk turns into a run, they stay with what they do.
    if (asks) running = asks > (running ? JOGS : RUNS);
    if (!goes) { round = PASSING; runs = Number(running); gear = 0; }
    goes = toward(goes, Math.min(1, speed), dt * (asks ? 5 : 3.5));
    runs = toward(runs, Number(running), dt * 3.5);
    // 0 is a run, 1 a sprint and 2 a dash, so at most two of them show at once.
    gear = toward(gear, ease(speed, GROUND.run, GROUND.sprint) + ease(speed, GROUND.sprint, RUN), dt * 5);
    const fast = goes * ease(runs, 0, 1), show = { walk: goes - fast, run: fast * Math.max(0, 1 - gear), sprint: fast * (1 - Math.abs(gear - 1)), dash: fast * Math.max(0, gear - 1) };
    // Someone who isn't quite going yet takes shorter steps.
    const stride = show.walk * reach.walk + show.run * reach.run + show.sprint * reach.sprint + show.dash * reach.dash, steps = goes ? Math.min(QUICKEST, speed / stride) : 0;
    // Whoever stops still brings the other foot up beside the first.
    const beside = PASSING + Math.ceil((round - PASSING) * 2 - 1e-6) / 2;
    round = (asks ? round + steps * dt : Math.min(beside, round + Math.max(steps, 1.2) * dt)) % 1;
    return { idle: 1 - goes, ...show, round };
  };
}

/** How far each key that is down pushes on foot: a walk, and with the key for running all the way, so that a run around a corner stays in top gear. Two at once aren't faster than one. */
export const keyShare = (fore: number, aside: number, runs: boolean) => runs ? 1 : WALKS / Math.max(1, Math.hypot(fore, aside));

/** The speed in the air, from the one that hovering would have, by how high someone is above the ground. `boost` is what holding on multiplies the speed by, and counts less down there too. */
export const airPace = (hover: number, high: number, boost: number) => {
  const share = LOW + (1 - LOW) * ease(high, ROOFS, SKY);
  return hover > 0 ? hover * share * (1 + (boost - 1) * share) : hover;
};
