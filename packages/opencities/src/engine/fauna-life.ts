import { rollOf } from "./facades.ts";
import { swing } from "./here.ts";

// How animals live on the map: where each one is, what it does and how it holds itself. It draws nothing, so that the tests can run it too.

/** The file `fauna.json`: made-up homes of animals, by kind. Each is a row of `COLUMNS` numbers. Places are tenths of a meter east and north of the center, each as the change from the home before it. `source` says what they were chosen by. */
export type FaunaFile = { source: string; license: string; read: string; homes: Record<string, number[]> };
/** What a home says: where it is, how far around it nothing stands in the way in tenths of a meter, how many live there, how high they sit in tenths of a meter, and the way to their cover: where it lies in degrees clockwise from north, how far away and how high in tenths of a meter. */
export const COLUMNS = ["x", "y", "room", "many", "up", "way", "far", "high"] as const;
export type Home = Record<(typeof COLUMNS)[number], number>;

/** Every kind, in the order of the files, and how it lives. */
export type Life = {
  /** How high it is as it stands there, and how much it measures at most, in meters, as in the files of its shape. */ size: readonly [high: number, long: number];
  /** What it stands on, if that belongs to it, and how high its top is in meters. */ on?: string; top?: number;
  /** Meters a second at which it walks, and at which it flees. */ walks: number; runs: number;
  /** From how close it flees from someone who runs, in meters. Whoever walks slowly or stands still gets closer, as `letsOf` says. */ shy: number;
  /** Seconds that it stays in one spot. */ rests: [number, number];
  /** How it gets about. One that stays only leaves its spot in the air. */ moves: "walks" | "hops" | "stays" | "hovers"; /** Meters that it rises with each hop. */ leaps?: number; /** Meters a second at which it runs up its tree instead of into it. */ climbs?: number;
  /** Birds that fly a round instead of hiding: how wide and how high, in meters. In a flock each flies a little beside the others. */ round?: [wide: number, high: number]; flock?: true; /** Seconds that it stands still in the air on a round while it hunts. */ hovers?: number; /** Seconds that it tumbles about before it sits down again. */ flutters?: number;
  /** It looks where the way of its home leads, over its hunting ground. */ faces?: true;
  /** Flaps a second in flight, by how much a wing rises and sinks, and by how much the body leans forward to lie flat in the air, in radians. */ flaps?: [often: number, up: number, down: number, lies: number];
  /** Whether it comes out in the dark or by day only, and whether it sleeps through the winter. */ night?: true; day?: true; winter?: true;
  /** Meters between those of one home. */ apart: number;
};
export const LIVES: Record<string, Life> = {
  reh: { size: [1.1, 1.1], walks: 0.75, runs: 8.5, shy: 26, rests: [9, 26], moves: "walks", apart: 3.4 },
  igel: { size: [0.14, 0.26], walks: 0.22, runs: 0.22, shy: 0, rests: [3, 12], moves: "walks", night: true, winter: true, apart: 1 },
  eichhoernchen: { size: [0.22, 0.23], walks: 1.3, runs: 4.2, shy: 10, rests: [6, 18], moves: "hops", leaps: 0.056, climbs: 2.6, day: true, apart: 1.5 },
  kohlmeise: { size: [0.075, 0.13], walks: 0.9, runs: 6.5, shy: 10, rests: [2, 7], moves: "hops", leaps: 0.028, day: true, flaps: [15, 1.15, -0.75, 0.14], apart: 0.9 },
  rotkehlchen: { size: [0.087, 0.12], walks: 0.9, runs: 6, shy: 9, rests: [3, 9], moves: "hops", leaps: 0.028, flaps: [15, 1.15, -0.75, 0.663], apart: 1 },
  star: { size: [0.17, 0.19], walks: 0.5, runs: 10, shy: 12, rests: [2, 8], moves: "walks", day: true, round: [22, 14], flock: true, flaps: [9, 0.95, -0.7, 0.75], apart: 0.75 },
  turmfalke: { size: [0.21, 0.21], on: "pfahl", top: 1.35, walks: 0, runs: 9, shy: 16, rests: [40, 80], moves: "stays", round: [16, 13], hovers: 22, faces: true, flaps: [5.5, 0.75, -0.45, 1.082], apart: 1 },
  schleiereule: { size: [0.31, 0.38], on: "pfahl", top: 1.35, walks: 0, runs: 6, shy: 11, rests: [35, 70], moves: "stays", round: [24, 3.6], faces: true, flaps: [2.9, 0.85, -0.6, 0.838], apart: 1 },
  graureiher: { size: [0.87, 0.87], walks: 0.32, runs: 9, shy: 22, rests: [18, 45], moves: "walks", round: [46, 17], faces: true, flaps: [2.1, 0.7, -0.75, 0.419], apart: 5 },
  hirschkaefer: { size: [0.03, 0.055], on: "stamm", top: 0.052, walks: 0, runs: 0, shy: 0, rests: [5, 14], moves: "stays", winter: true, apart: 1 },
  tagpfauenauge: { size: [0.02, 0.05], on: "distel", top: 0.822, walks: 0.7, runs: 1.2, shy: 1.2, rests: [9, 20], moves: "stays", flutters: 11, day: true, winter: true, apart: 1 },
  hornisse: { size: [0.02, 0.035], walks: 1.4, runs: 1.4, shy: 0, rests: [0, 0], moves: "hovers", winter: true, apart: 0.6 },
};
/** The joints, as `site/scripts/art/fauna/kinds.py` numbers them. */
const NECK = 0, TAIL = 1, NOD = 2, LOOK = 3, LEGS = 4, WINGS = 6, SHINS = 8, TIPS = 10;
const { sin, cos, min, max, abs, PI, hypot, floor, sqrt, exp } = Math, TAU = PI * 2;
const soft = (a: number, b: number, v: number) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, blend = (a: number, b: number, t: number) => a + (b - a) * t;
type Doing = "rests" | "goes" | "flees" | "hides" | "returns" | "rounds";
/** One animal. `x` and `z` are the scene's meters, `up` how high its feet are over the ground, and `turn` the way it looks, 0 for south as for people. */
export type Beast = {
  kind: string; life: Life; home: Home; /** Its place among those of its home. */ nth: number; seed: number; size: number;
  x: number; z: number; up: number; turn: number; /** Nose down, and the left side up, in radians. */ pitch: number; roll: number; /** How steeply it flies or climbs down, in radians. */ steep: number; /** How far its wings are open. */ open: number; /** How much of it shows. */ show: number;
  /** Radians of its twelve joints. */ bends: Float32Array;
  doing: Doing; /** Seconds that it has been doing that, and will. */ since: number; lasts: number; /** Counts what it has done, for the next roll of the dice. */ turnNo: number;
  from: Spot; to: Spot; /** Where it comes back to from its cover. */ back: Spot; /** How far a bird on its round has risen to its full height, from 0 to 1. */ grown: number; /** Times around on its round, and seconds that it stands still halfway. */ laps: number; stands: number; /** How far it has come on its way, in meters, for its steps. */ gone: number; /** Seconds since nobody is close. */ calm: number;
  /** Someone looks at it, so it stays where it is. */ watched: boolean;
};
type Spot = { x: number; z: number; up: number };
/** What the animals notice of the world: whom they flee from, `up` meters over the ground and how fast, how dark it is and whether there is snow or a storm, from 0 to 1. */
export type World = { foes: readonly (Spot & { /** How fast they go, in meters per second. */ pace?: number })[]; night: number; snow: number; storm: number };

export const homesOf = (rows: readonly number[]): Home[] => {
  const out: Home[] = [];
  let x = 0, y = 0;
  for (let i = 0; i + COLUMNS.length <= rows.length; i += COLUMNS.length) { x += rows[i]; y += rows[i + 1]; out.push({ x: x / 10, y: y / 10, room: rows[i + 2] / 10, many: rows[i + 3], up: rows[i + 4] / 10, way: (rows[i + 5] * PI) / 180, far: rows[i + 6] / 10, high: rows[i + 7] / 10 }); }
  return out;
};
const dice = (b: Beast, n: number) => rollOf(floor(b.seed * 9973) + b.turnNo * 7, n), between = ([a, b]: readonly [number, number], t: number) => a + (b - a) * t;

/** Those who live at a home, as they are found there. */
export function settled(kind: string, home: Home, index: number): Beast[] {
  const life = LIVES[kind], list: Beast[] = [];
  for (let nth = 0; nth < home.many; nth++) {
    const n = index * 31 + nth, seed = rollOf(n, 3), b: Beast = { kind, life, home, nth, seed, size: 0.93 + 0.14 * rollOf(n, 5), x: 0, z: 0, up: 0, turn: rollOf(n, 6) * TAU, pitch: 0, roll: 0, steep: 0, open: 0, show: 1, bends: new Float32Array(12), doing: "rests", since: rollOf(n, 7) * life.rests[0], lasts: between(life.rests, rollOf(n, 8)), turnNo: 0, from: { x: 0, z: 0, up: 0 }, to: { x: 0, z: 0, up: 0 }, back: { x: 0, z: 0, up: 0 }, grown: 0, laps: 0, stands: 0, gone: 0, calm: 99, watched: false };
    Object.assign(b, placeOf(b));
    b.from = b.to = { x: b.x, z: b.z, up: b.up };
    if (life.faces || life.moves === "stays") b.turn = PI - home.way;
    // After a minute every joint is where it belongs.
    bend(b, { foes: [], night: 0, snow: 0, storm: 0 }, 60);
    list.push(b);
  }
  return list;
}
/** A spot around the home for one of its animals. They spread like the seeds of a sunflower, so nobody stands in somebody else. */
function placeOf({ home, life, nth, seed, turnNo }: Pick<Beast, "home" | "life" | "nth" | "seed" | "turnNo">): Spot {
  const wide = min(home.room * 0.8, life.apart * sqrt(home.many) * 1.4 + 0.2), a = nth * 2.39996 + seed * 0.7 + turnNo * 0.9, r = life.moves === "stays" || life.moves === "hovers" ? 0 : home.many > 1 ? min(wide, life.apart * sqrt(nth + 0.3)) + (turnNo ? (seed - 0.5) * life.apart * 0.6 : 0) : turnNo ? wide * sqrt(rollOf(floor(seed * 9973) + turnNo, 4)) : 0;
  // A group wanders on together, a little further each minute.
  const drift = max(0, home.room - wide - 0.5), g = floor(turnNo / 2) * 1.7;
  return { x: home.x + cos(a) * r + (turnNo ? cos(g) * drift * 0.6 : 0), z: -home.y + sin(a) * r + (turnNo ? sin(g) * drift * 0.6 : 0), up: home.up + (life.top ?? 0) };
}
/** Where it is safe: up in a tree. Two that climb go up its trunk side by side. */
const coverOf = ({ home, life, nth }: Beast): Spot => { const [x, z] = life.climbs ? [cos(home.way) * nth * 0.15, sin(home.way) * nth * 0.15] : [(nth % 3) * 0.9, (nth % 2) * 0.9]; return { x: home.x + sin(home.way) * home.far + x, z: -home.y - cos(home.way) * home.far + z, up: home.high }; };

/** Whether it is out at all: some sleep through the day, the night or the winter. */
const awake = ({ life, watched }: Beast, { night, snow }: World) => watched || !(life.winter && snow > 0.5) && !(life.day && night > 0.75);
/** Whether it moves about now, or only sits. */
const lively = ({ life }: Beast, { night, storm }: World) => (life.night ? night > 0.5 : life.day ? night < 0.5 : true) && storm < 0.8;

const start = (b: Beast, doing: Doing, lasts: number, to?: Spot) => { b.doing = doing; b.since = 0; b.lasts = lasts; b.turnNo++; b.gone = 0; b.from = { x: b.x, z: b.z, up: b.up }; if (to) b.to = to; };

/** Seconds that a bird needs for so many times around, with a little more to rise and to land. */
const flightFor = ({ life: { round, runs } }: Beast, laps: number) => (TAU * round![0] * laps) / runs + 4;
/** Sends a bird on a round, which it flies `laps` times. */
const sendRound = (b: Beast, laps: number, stands = 0) => { b.laps = laps; b.stands = stands; b.grown = 0; start(b, "rounds", flightFor(b, laps) + stands); };
/** Seconds that a bird has stood still in the air on this round. */
const stoodOf = (b: Beast) => max(0, min(b.stands, b.since - (b.lasts - b.stands) / 2));
/** Sends an animal away from someone: into the air, or to its cover. Whoever has neither stays. */
const flee = (b: Beast) => { if (b.life.round) sendRound(b, 2); else if (b.home.far) { start(b, "flees", 0, coverOf(b)); b.back = placeOf(b); } };
/** How far a bird has risen at a time of its round, from 0 to 1. It climbs as steeply and lands as close to its spot however many times it goes around, because `flightOf` only looks for walls once. */
const grownAt = (t: number, laps: number) => soft(0, 0.16, t * laps) * soft(laps, laps - 0.18, t * laps);
/** Where a bird is on its round: up from its spot, around in the air, and down to where it came from. `t` runs from 0 to 1. Each time around is like the last, so that it can fly on for as long as it has to. */
function roundAt(b: Beast, t: number, grown = grownAt(t, b.laps)): Spot {
  const { round, flock } = b.life, [wide, high] = round!, a = b.home.way, w = t * TAU * b.laps, out = b.nth * 0.37 + b.seed * 2, sway = flock ? 1.3 : 0.4;
  // The circle touches the spot itself, so the way there and back is a part of it.
  const cx = sin(a) * wide, cz = -cos(a) * wide, c = cos(w), s = sin(w);
  return { x: b.from.x + cx * (1 - c) + cz * s + sway * sin(out * 5 + w * 3) * grown, z: b.from.z + cz * (1 - c) - cx * s + sway * cos(out * 7 + w * 2) * grown, up: b.from.up + (high + (flock ? (out % 1.9) * 1.5 : 0) + 1.6 * sin(w * 2 + b.home.x)) * grown };
}
/** Where the first bird of a home flies, for the builder, which looks for a round with nothing in its way. */
export function flightOf(kind: string, home: Home): Spot[] { const [b] = settled(kind, home, 0); b.laps = 1; return Array.from({ length: 40 }, (_, i) => roundAt(b, (i + 0.5) / 40)); }

/** How close someone gets who goes so fast, in meters: closer if they stand still or steal up to it. */
export const letsOf = ({ shy }: Life, pace = Infinity) => shy * blend(0.45, 1, soft(0.6, 2, pace));

/** Moves an animal on by `flow` seconds. */
export function live(b: Beast, world: World, flow: number) {
  const { life, home } = b, out = awake(b, world);
  let close = false;
  // Whoever hides minds the spot that it wants to come back to.
  const { x, z, up } = b.doing === "hides" ? b.back : b;
  for (const f of world.foes) close ||= hypot(f.x - x, f.z - z, max(0, f.up - up)) < letsOf(life, f.pace);
  const scared = close && !b.watched;
  b.calm = close ? 0 : b.calm + flow;
  b.since += flow;
  let show = out ? 1 : 0;
  if (life.moves === "hovers") hover(b, flow);
  else switch (b.doing) {
    case "rests": {
      b.up += (b.to.up - b.up) * min(1, flow * 8);
      if (scared) flee(b);
      else if (b.since > b.lasts && !b.watched) {
        // A kestrel or an owl goes hunting, a butterfly to another flower and back, and the others only some steps further.
        if (!lively(b, world)) start(b, "rests", between(life.rests, dice(b, 1)));
        else if (life.moves !== "stays") start(b, "goes", 60, placeOf({ ...b, turnNo: b.turnNo + 1 }));
        else if (life.round) sendRound(b, 1, life.hovers);
        else if (life.flutters) start(b, "rounds", life.flutters);
        else start(b, "rests", between(life.rests, dice(b, 1)));
      }
      break;
    }
    case "goes": case "flees": case "returns": {
      if (scared && b.doing !== "flees" && (home.far || life.round)) { flee(b); break; }
      const wing = Boolean(life.flaps) && b.doing !== "goes", speed = b.doing === "goes" ? life.walks : wing || b.doing === "flees" ? life.runs : life.walks * 1.6, whole = hypot(b.to.x - b.from.x, b.to.z - b.from.z) || 0.01;
      const dx = b.to.x - b.x, dz = b.to.z - b.z, left = hypot(dx, dz), wants = swing(b.turn, Math.atan2(dx, dz));
      if (life.climbs && b.doing !== "goes" && (b.doing === "flees" ? left < 0.03 : !b.gone && b.up > 0)) {
        // Its belly is always toward the trunk, so it goes up with its nose first and comes down with it first too.
        const way = b.doing === "flees" ? 1 : -1, face = swing(b.turn, PI - home.way + (way > 0 ? 0 : PI));
        b.turn += face * min(1, flow * 12); b.steep = way > 0 ? -0.65 : 2.35;
        b.up = max(0, min(home.high, b.up + way * life.climbs * flow));
        show *= soft(home.high, home.high * 0.6, b.up);
        if (way > 0 && b.up >= home.high) start(b, "hides", 14 + 12 * dice(b, 2)); else if (b.up === 0) b.since = 0;
        break;
      }
      b.steep = 0;
      if (left > 0.02) { const most = flow * (b.doing === "goes" ? 2.6 : 7); b.turn += max(-most, min(most, wants)); }
      // Hops come one by one, with a rest between them.
      const hops = life.moves === "hops" && !wing, beat = hops ? max(0, sin(b.since * (b.doing === "goes" ? 9 : 17))) * 1.8 : 1;
      const go = min(left, speed * beat * flow * (abs(wants) > 1 ? 0.25 : 1) * soft(0, 0.35, b.since) * (wing ? 1 : max(0.35, min(1, left * 2 / speed))));
      if (left > 0) { b.x += (dx / left) * go; b.z += (dz / left) * go; }
      b.gone += go;
      const t = min(1, b.gone / whole);
      b.up = (life.climbs ? 0 : blend(b.from.up, b.to.up, wing ? soft(0, b.doing === "flees" ? 0.8 : 1, t) : t)) + (wing ? sin(PI * t) * 0.5 : hops ? (life.leaps ?? 0) * beat : 0);
      if (left - go < 0.03 || (b.doing === "goes" && b.since > b.lasts)) {
        if (b.doing === "flees") { if (!life.climbs) start(b, "hides", 14 + 12 * dice(b, 2)); }
        else start(b, "rests", between(life.rests, dice(b, 3)));
      }
      // Whoever reaches its cover can't be seen any more.
      if (life.climbs) break;
      if (b.doing === "flees") show *= soft(0, max(0.8, whole * 0.12), left); else if (b.doing === "returns") show *= soft(0, max(0.8, whole * 0.12), b.gone);
      break;
    }
    case "hides":
      show = 0;
      if (b.since > b.lasts && b.calm > 10 || b.watched) { b.x = b.to.x; b.z = b.to.z; b.up = b.to.up; start(b, "returns", 0, b.back); }
      break;
    case "rounds": {
      if (!life.round) { flutter(b, flow); if (b.since > b.lasts) { Object.assign(b, b.from); start(b, "rests", between(life.rests, dice(b, 4)), b.from); } break; }
      let t = min(1, (b.since - stoodOf(b)) / (b.lasts - b.stands));
      // It lands only once nobody is there, and flies around once more until then.
      if (t > 0.8 && b.calm < 6) { t = b.laps > 1 ? t - 0.5 : t / 2; b.laps = 2; b.stands = 0; b.lasts = flightFor(b, 2); b.since = t * b.lasts; }
      b.grown += max(-flow * 0.7, min(flow * 0.7, grownAt(t, b.laps) - b.grown));
      const p = roundAt(b, t, b.grown), vx = p.x - b.x, vz = p.z - b.z, far = hypot(vx, vz), climb = p.up - b.up;
      if (far > 1e-4) { const by = swing(b.turn, Math.atan2(vx, vz)), most = flow * 4; b.turn += max(-most, min(most, by)); b.roll += (max(-0.7, min(0.7, (-by * 2.2) / max(flow * 10, 1e-3))) - b.roll) * min(1, flow * 3); }
      if (flow) b.steep += (max(-0.7, min(0.6, -Math.atan2(climb, max(far, 1e-3)))) * 0.7 - b.steep) * min(1, flow * 4);
      b.x = p.x; b.z = p.z; b.up = p.up; b.gone += far;
      if (b.since >= b.lasts) { b.steep = 0; start(b, "rests", between(life.rests, dice(b, 5)), b.from); }
      break;
    }
  }
  b.show = flow ? b.show + max(-flow * 2.5, min(flow * 2.5, show - b.show)) : show;
  bend(b, world, flow);
}
/** From where people see an animal best: from the front and a little from the side, in radians clockwise from the way that it looks to the way that they look. */
const FLANK = 2.53;
/** Someone looks at an animal, so it stays where they find it. One that wasn't in the picture (`seen`) is home at once, and one that runs over open ground stops there. */
export function watch(b: Beast, seen: boolean) {
  b.watched = true;
  const { x, z, up } = seen ? b : restOf(b), runs = (b.doing === "flees" || b.doing === "returns") && !b.life.flaps && !b.life.climbs;
  if (b.life.moves === "hovers" || b.doing === "rests" || (seen && !runs)) return;
  Object.assign(b, { x, z, up, steep: 0, ...(!seen && { show: 1 }) });
  start(b, "rests", b.life.rests[1], { x, z, up: seen ? 0 : up });
}
/** Nobody looks at it anymore. It stays for another while, or it would leave right away after a long look. */
export function unwatch(b: Beast) { b.watched = false; if (b.doing === "rests") b.since = 0; }
/** Where an animal is or soon will be when people come to look at it, and which way they look at it best, in radians clockwise from north. Behind one that hovers they see its tree. */
export function restOf(b: Beast): Spot & { view: number } {
  const { x, z, up } = b.doing === "rests" ? b : b.doing === "rounds" ? b.from : b.doing === "goes" ? b.to : b.back;
  return { x, z, up, view: b.life.moves === "hovers" ? b.home.way : PI - b.turn + FLANK };
}

/** A hornet circles in front of a tree. For someone who looks at it, it stands still in the air. */
function hover(b: Beast, flow: number) {
  if (b.watched) { b.up += 0.012 * cos(b.since * 5) * flow; b.turn += swing(b.turn, PI - b.home.way + FLANK) * min(1, flow * 4); return; }
  b.gone += flow;
  const t = b.gone * 0.9 + b.seed * 60, r = b.home.room * 0.7, x = b.home.x + r * sin(t * 0.83 + b.nth) * cos(t * 0.21), z = -b.home.y + r * cos(t * 0.71 + b.nth * 2) * cos(t * 0.17), dx = x - b.x, dz = z - b.z;
  b.x = x; b.z = z; b.up = b.home.up + 0.35 * sin(t * 1.3) + 0.12 * sin(t * 3.1);
  if (hypot(dx, dz) > 1e-4) b.turn += swing(b.turn, Math.atan2(dx, dz)) * min(1, flow * 5);
}
/** A butterfly tumbles around its flower. */
function flutter(b: Beast, flow: number) {
  const t = b.since, k = soft(0, 1.5, t) * soft(b.lasts, b.lasts - 2, t), a = t * 1.1 + b.seed * 30, r = b.home.room * 0.8, x = b.from.x + k * r * sin(a) * cos(a * 0.37), z = b.from.z + k * r * sin(a * 0.71 + 1), dx = x - b.x, dz = z - b.z;
  b.x = x; b.z = z; b.up = b.from.up + k * (0.5 + 0.45 * sin(a * 1.7) + 0.09 * sin(t * 15));
  if (hypot(dx, dz) > 1e-4) b.turn += swing(b.turn, Math.atan2(dx, dz)) * min(1, flow * 6);
}

/** What the joints of one animal should do, for `bend`. */
const WANTS = new Float64Array(12);
/** How an animal holds itself: what its joints should do for what it does, and how fast they get there. */
function bend(b: Beast, world: World, flow: number) {
  const { kind, bends, life } = b, to = WANTS.fill(0), t = b.since, s = b.seed * 40, clock = t + s, still = b.doing === "rests", quick = 1 - exp(-flow * 5), set = (j: number, v: number, by = quick) => { bends[j] += (v - bends[j]) * by; };
  const goes = !still && b.doing !== "hides", air = Boolean(life.flaps) && (b.doing === "rounds" || b.doing === "flees" || b.doing === "returns"), sleeps = !lively(b, world);
  if (kind === "hornisse") {
    // Its wings are a blur, so any spot of their way will do.
    b.pitch = -0.35; b.open = 1; bends[WINGS] = bends[WINGS + 1] = 0.95 * sin(clock * 190);
    return;
  }
  if (kind === "tagpfauenauge") {
    const w = goes ? 0.55 + 0.75 * sin(clock * 26) : sleeps ? 1.45 : 0.62 + 0.58 * sin(clock * 0.8) * soft(-0.4, 0.4, sin(clock * 0.23 + 1));
    bends[WINGS] = bends[WINGS + 1] = still ? blend(bends[WINGS], w, min(1, flow * 9)) : w;
    b.pitch += ((still ? -0.5 : -0.2) - b.pitch) * quick;
    return;
  }
  if (life.flaps) {
    const [often, up, down, flat] = life.flaps, stood = stoodOf(b), hovers = b.doing === "rounds" && stood > 0 && stood < b.stands;
    b.open += ((air ? 1 : 0) - b.open) * (1 - exp(-flow * 9));
    // Between flaps they glide: starlings and hawks a little, small birds not at all.
    const glides = hovers || often > 12 ? 0 : 0.75 * soft(0.1, 0.7, sin(clock * (kind === "graureiher" ? 0.35 : 0.9))), beat = (hovers ? 1.5 : 1) * often * TAU * t + s, w = blend(blend(down, up, 0.5 + 0.5 * sin(beat)), 0.12, glides), tip = blend(-0.55 * cos(beat) * 0.6, 0.05, glides);
    bends[WINGS] = bends[WINGS + 1] = air ? w : 0;
    bends[TIPS] = bends[TIPS + 1] = air ? tip : 0;
    if (air) {
      // In the air the body lies flat, and the head still looks ahead.
      const lies = flat * (hovers ? 0.62 : 1);
      b.pitch += (lies * b.open + b.steep - b.pitch) * quick;
      set(LOOK, 0);
      if (kind === "graureiher") { set(NECK, 1.0); set(TAIL, -2.0); set(NOD, 0.75); for (const j of [0, 1]) { set(LEGS + j, 1.35 - lies); set(SHINS + j, 0.1); } }
      else { set(TAIL, hovers ? -0.35 : 0.1); set(NOD, -lies * 0.75 + (hovers ? 0.55 : 0)); }
      return;
    }
    b.roll -= b.roll * quick;
  }
  b.pitch -= b.pitch * quick;
  if (kind === "reh") {
    const runs = b.doing === "flees";
    if (still) {
      // It grazes most of the time, and looks up now and then. Whoever is watched looks up more often.
      const up = soft(0.25, 0.6, sin(t * 0.31 + s) + (b.nth ? 0 : 0.25)) , nibble = 0.05 * sin(clock * 5.2) * (1 - up);
      to[NECK] = blend(1.62, -0.05, up); to[TAIL] = blend(0.80, 0, up); to[NOD] = blend(-1.18, 0.04, up) + nibble; to[LOOK] = blend(0.22 * sin(clock * 0.7), 0.75 * sin(clock * 0.37) * soft(0.2, 0.5, abs(sin(clock * 0.19))), up);
      b.pitch += 0.085 * (1 - up) * quick;
    } else if (goes) {
      // Walking, the four feet land one after the other. Running, the front and the back ones go together, with a leap between.
      const pace = runs ? 2.6 : 0.62, turn = (b.gone / pace / b.size) * TAU, phase = runs ? [0, 0.12, 0.52, 0.62] : [0.25, 0.75, 0, 0.5], step = runs ? 0.72 : 0.33;
      for (let i = 0; i < 4; i++) {
        const p = turn + phase[i] * TAU, lift = max(0, cos(p));
        to[LEGS + i] = -step * sin(p) + (runs ? (i < 2 ? -0.1 : 0.15) : 0); to[SHINS + i] = (i < 2 ? 1 : -1) * (runs ? 1.25 : 0.75) * lift ** 1.5;
      }
      to[NECK] = runs ? 0.32 : 0.30 + 0.05 * sin(turn * 2); to[TAIL] = runs ? 0.1 : 0.12; to[NOD] = runs ? -0.3 : -0.22;
      if (runs) { b.up = max(0, 0.36 * sin(turn + 1.9)); b.pitch = -0.16 * sin(turn + 0.6); } else b.up = 0;
      for (let i = LEGS; i < 12; i++) bends[i] += (to[i] - bends[i]) * min(1, flow * 22);
      for (const j of [NECK, TAIL, NOD, LOOK]) set(j, to[j]);
      return;
    }
  } else if (kind === "igel") {
    // By day, and when someone comes close, it keeps its nose down.
    to[NOD] = sleeps ? 0.42 : 0.12 + 0.12 * sin(clock * 2.1) + (goes ? 0.05 * sin(b.gone * 60) : 0); to[LOOK] = sleeps ? 0 : 0.35 * sin(clock * 0.8);
    b.roll = goes ? 0.05 * sin(b.gone * 70) : 0;
  } else if (kind === "eichhoernchen") {
    const gnaws = still && sin(clock * 0.5) > -0.3;
    to[NOD] = gnaws ? 0.2 + 0.05 * sin(clock * 21) : -0.08; to[LOOK] = gnaws ? 0 : jerks(clock * 0.8, 0.9); to[TAIL] = goes ? -0.75 : 0.06 * sin(clock * 1.7) + 0.16 * max(0, sin(clock * 9)) * soft(0.75, 0.95, sin(clock * 0.41));
    if (goes) b.pitch = 0.5 + 0.22 * sin(b.since * 9);
    if (b.steep) { b.pitch = b.steep + 0.1 * sin(b.up * 22); to[TAIL] = b.steep < 0 ? -1.5 : -0.3; to[NOD] = to[LOOK] = 0; }
  } else if (kind === "graureiher") {
    if (goes) {
      const turn = (b.gone / 0.62) * TAU;
      for (const i of [0, 1]) { const p = turn + i * PI; to[LEGS + i] = -0.42 * sin(p); to[SHINS + i] = 0.95 * max(0, cos(p)) ** 1.4; }
      to[NECK] = 0.12 + 0.05 * sin(turn * 2); to[NOD] = -0.1;
    } else {
      // It stands and waits. Now and then it bends over the water, and strikes.
      const lean = soft(0.35, 0.7, sin(clock * 0.16)), strikes = lean > 0.98 ? soft(0.985, 1, sin(clock * 1.1)) : 0;
      to[NECK] = blend(-0.05, 0.62, lean) + strikes * 0.75; to[TAIL] = blend(-0.12, 0.45, lean) + strikes * 0.35; to[NOD] = blend(0.02, -0.2, lean) - strikes * 0.25; to[LOOK] = (1 - lean) * 0.6 * sin(clock * 0.21);
      if (strikes) { for (const j of [NECK, TAIL, NOD]) set(j, to[j], min(1, flow * 16)); return; }
    }
  } else if (kind === "hirschkaefer") {
    // Its legs feel for a hold, three at a time.
    const steps = soft(0.3, 0.6, sin(clock * 0.45));
    for (let i = 0; i < 6; i++) to[LEGS + i] = 0.16 * steps * sin(clock * 3.2 + (i % 2) * PI);
    to[NOD] = 0.12 * sin(clock * 0.6); b.turn += 0.02 * steps * sin(clock * 0.17) * flow;
  } else if (kind === "schleiereule" || kind === "turmfalke") {
    to[LOOK] = sleeps || kind === "schleiereule" && world.night < 0.5 ? 0.1 * sin(clock * 0.15) : jerks(clock * 0.35, kind === "schleiereule" ? 1.5 : 1.0); to[NOD] = 0.06 * sin(clock * 0.5);
  } else {
    // Small birds pick something up, and look around in jerks.
    const picks = still && kind !== "kohlmeise" ? soft(0.55, 0.75, sin(clock * (kind === "star" ? 1.3 : 0.6))) * (0.5 + 0.5 * soft(-0.2, 0.2, sin(clock * 13))) : 0;
    to[LOOK] = picks ? 0 : jerks(clock * 1.1, 0.8); to[NOD] = picks * 0.7 + (picks ? 0 : 0.12 * jerks(clock * 0.9 + 5, 1)); to[TAIL] = 0.12 * max(0, sin(clock * 2.3)) ** 6;
    b.pitch += (picks * (kind === "star" ? 0.85 : 0.75) - b.pitch) * (1 - exp(-flow * 14));
    if (goes && kind === "star") { to[NOD] = -0.1 + 0.18 * sin(b.gone * 40); b.up = 0; }
  }
  for (let j = 0; j < 12; j++) set(j, to[j], j === LOOK || j === NOD ? 1 - exp(-flow * 11) : quick);
}
/** Turns of a head: quick, with a rest after each. */
const jerks = (t: number, wide: number) => { const i = floor(t), k = soft(0, 0.12, t - i), at = (n: number) => (rollOf(n, 11) - 0.5) * 2 * wide; return blend(at(i - 1), at(i), k); };
