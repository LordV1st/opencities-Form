import { spotAt, wayOf, type Way } from "./bus-times.ts";
import { between, facing, heldBy, joined, type Body, type Held, type Turn } from "./people-pose.ts";
import { bytesOf } from "./pictures.ts";

// Who does what at every second of a training session. Nothing here draws.

/** A movement in `people/sports.ts`: how many moments of it are kept, how many seconds it takes, whether it repeats, and how fast someone moves on with it, in lengths of a leg each second. */
export type Move = { keys: number; long: number; loops: boolean; speed: number };
/** What someone does from a second on: a movement, `stand` or `walk`. They do it at a spot, where they look `facing` degrees to the right of straight ahead, or on a `way` that takes them until the next step. Whoever goes `back` looks to where they came from. */
export type Step = { from: number; move: string; at?: readonly [x: number, y: number, facing: number]; way?: readonly (readonly [x: number, y: number])[]; back?: true };
/** One of the made-up people: the name of the figure, their colors, and what they do. `late` moves all of it by some seconds. */
export type Athlete = { who: string; size: number; seed: number; top: string; legs: string; hair?: string; late?: number; does: readonly Step[] };
/** People who train together. All of it repeats after `takes` seconds, and `rank` says from which share of the usual crowd on they are there. A ball is a list of moments, each with the second, the spot and how high its lowest point is. */
export type Session = { id: string; takes: number; rank: number; people: readonly Athlete[]; balls?: readonly (readonly (readonly [second: number, x: number, y: number, high: number])[])[] };
/** The file `sports.json`. Every spot is in meters to the right of `at` and ahead of it, for someone there who looks toward the compass direction `facing`. `high` is how far what they stand on lies above the ground. */
export type SportsFile = { source: string; license: string; read: string; notes: string; places: readonly { id: string; name: string; at: readonly [lat: number, lon: number]; facing: number; high: number; sessions: readonly Session[] }[] };

/** Meters from the middle of a ball to its outside. */
export const BALL = 0.11;
/** Seconds in which someone goes over from one movement to the next, and in which they start and stop on a way. */
const BLENDS = 0.3, STARTS = 0.8;
/** Meters over which the direction of a way is taken. */
const AHEAD = 0.35;
/** Numbers of each moment: seventeen turns, the toes of both feet, where the hips are, and how far the lowest sole is off the ground. */
const TURNS = 17, COLUMNS = TURNS * 4 + 5;
const { sin, cos, min, max, hypot, floor, PI } = Math;

export type Moves = ReturnType<typeof movesOf>;
/** Reads the movements of `people/sports.ts`. */
export function movesOf({ MOVES, BYTES }: { MOVES: Readonly<Record<string, Move>>; BYTES: string }) {
  const numbers = new Int16Array(bytesOf(BYTES).slice().buffer), starts: Record<string, number> = {};
  let all = 0;
  for (const [name, { keys }] of Object.entries(MOVES)) { starts[name] = all; all += keys * COLUMNS; }
  /** One moment, for someone whose legs are so long. */
  const key = (name: string, k: number, legs: number): Held => {
    const from = starts[name] + k * COLUMNS, n = (i: number) => numbers[from + i], more = TURNS * 4;
    const turns = Array.from({ length: TURNS }, (_, i): Turn => [0, 1, 2, 3].map((j) => n(i * 4 + j) / 32767) as unknown as Turn);
    return { turns: joined(turns, [n(more) / 1e4, n(more + 1) / 1e4]), hips: [(n(more + 2) / 1e4) * legs, (n(more + 3) / 1e4) * legs], low: (n(more + 4) / 1e4) * legs };
  };
  return {
    list: MOVES,
    /** How someone holds themselves `t` seconds into a movement. */
    at(name: string, t: number, legs: number) {
      const { keys, long, loops } = MOVES[name], k = loops ? (((t / long) % 1) + 1) % 1 * keys : max(0, min(1, t / long)) * (keys - 1), i = min(floor(k), keys - 1);
      return between(key(name, i, legs), key(name, loops ? (i + 1) % keys : min(i + 1, keys - 1), legs), k - i);
    },
  };
}
/** How long someone's legs are. */
export const legsOf = ({ sides: [{ femur, shin }] }: Body) => femur + shin;

type Laid = { from: number; long: number; move: string; x: number; z: number; turn: number; way?: Way; back: boolean; /** Whether it goes round and round. */ round: boolean };
/** Lays what people do on the map: `spot` is where the place is, in the scene's meters. */
export function laid({ at: _, facing: looks }: Pick<SportsFile["places"][number], "at" | "facing">, [x0, z0]: readonly [x: number, z: number]) {
  const a = (looks * PI) / 180, onMap = (x: number, y: number) => [x0 + x * cos(a) + y * sin(a), z0 + x * sin(a) - y * cos(a)] as const;
  return {
    onMap,
    steps: ({ does }: Pick<Athlete, "does">, takes: number): Laid[] => does.map(({ from, move, at: [x, y, to] = [0, 0, 0], way, back }, i) => {
      const [sx, sz] = onMap(x, y), next = i + 1 < does.length ? does[i + 1].from : does[0].from + takes;
      let [px, pz] = [0, 0];
      return { from, long: next - from, move, x: sx, z: sz, turn: PI - a - (to * PI) / 180, back: !!back, round: does.length === 1, way: way && wayOf(way.flatMap(([u, v]) => { const [e, s] = onMap(u, v), step = [(e - px) * 10, (pz - s) * 10]; [px, pz] = [e, s]; return step; })) };
    }),
  };
}

/** Someone at one moment: where they are and which way they look, in the scene's meters, and how they hold themselves there. */
export type Moment = { x: number; z: number; turn: number; held: Held };
type Self = { body: Body; size: number; seed: number };
/** How far someone has come on a way after some seconds, and how much of their pace they have. They start and stop slowly, unless they go round and round. */
export function comeBy(far: number, long: number, t: number, round: boolean): [gone: number, pace: number] {
  if (round) return [(far * t) / long, 1];
  const r = min(STARTS, long / 3), v = far / (long - r), now = max(0, min(long, t));
  if (now < r) return [(v * now * now) / (2 * r), now / r];
  return now > long - r ? [far - (v * (long - now) ** 2) / (2 * r), (long - now) / r] : [v * (now - r / 2), 1];
}
function doing({ move, x, z, turn, way, back, round, long }: Laid, t: number, moves: Moves, { body, size, seed }: Self, clock: number): Moment & { /** Seconds into the movement. */ into: number } {
  const stands = (gone = 0, walk = 0) => heldBy(body, { gone, walk, time: clock, seed }), legs = legsOf(body);
  if (!way) return { x, z, turn, into: t, held: move === "stand" ? stands() : moves.at(move, t, legs) };
  const [gone, pace] = comeBy(way.long, long, t, round), [e, n] = spotAt(way, gone), [ax, ay] = spotAt(way, gone - AHEAD), [bx, by] = spotAt(way, gone + AHEAD), looks = Math.atan2(bx - ax, ay - by) + (back ? PI : 0), root = { x: e, z: -n, turn: looks };
  if (move === "walk") return { ...root, into: t, held: stands(((back ? -1 : 1) * gone) / size, pace) };
  // The steps are as quick as the way goes by, so no foot slides. Whoever is slow stands up more.
  const into = gone / (moves.list[move].speed * legs * size), runs = moves.at(move, into, legs);
  return { ...root, into, held: pace < 0.7 ? between(stands(), runs, pace / 0.7) : runs };
}
/** What someone does at a second of a session, going over softly from what they did before. */
export function athleteAt(steps: readonly Laid[], takes: number, clock: number, moves: Moves, self: Self) {
  const last = steps.length - 1, first = steps[0].from, t = ((((clock - first) % takes) + takes) % takes) + first;
  let i = last;
  while (steps[i].from > t) i--;
  const into = t - steps[i].from, now = doing(steps[i], into, moves, self, clock), step = { ...now, move: steps[i].move };
  if (!last || into >= BLENDS) return step;
  const old = steps[i ? i - 1 : last], was = doing(old, old.long + into, moves, self, clock), dx = (was.x - now.x) / self.size, dz = (was.z - now.z) / self.size, c = cos(now.turn), s = sin(now.turn);
  // Seen from the new spot and the new direction.
  const held = facing(was.held, was.turn - now.turn), moved: Held = { ...held, hips: [held.hips[0] + dx * c - dz * s, held.hips[1] + dx * s + dz * c] }, k = into / BLENDS;
  return { ...step, held: between(moved, now.held, k * k * (3 - 2 * k)) };
}
/** Where a ball is at a second, from its moments: the spot, and how high its lowest point is. */
export function ballAt<T extends readonly number[]>(moments: readonly T[], takes: number, clock: number) {
  const t = ((clock % takes) + takes) % takes;
  let [low, high] = [0, moments.length - 1];
  while (high - low > 1) { const m = (low + high) >> 1; if (moments[m][0] <= t) low = m; else high = m; }
  const a = moments[low], b = moments[high], k = max(0, min(1, (t - a[0]) / (b[0] - a[0] || 1)));
  return [1, 2, 3].map((i) => a[i] + (b[i] - a[i]) * k) as [number, number, number];
}
export const farFrom = (x: number, z: number, eye: { x: number; z: number }) => hypot(x - eye.x, z - eye.z);
