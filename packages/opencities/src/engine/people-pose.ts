// How people stand, walk and take hold of things: the turn of each joint, worked out from where their feet and hands are. Nothing here draws.

type Vec = readonly [x: number, y: number, z: number];
/** A turn in space, as x, y, z and w. */
export type Turn = readonly [number, number, number, number];
/** A figure as `site/scripts/art/people` writes it, in meters: x to its left, y up and z ahead. */
export type Figure = { name: string; tall: number; /** Corners and numbers of the index of each shape, the most detailed first. */ shapes: readonly (readonly [corners: number, index: number])[]; joints: readonly Vec[]; /** How fast they like to walk, in meters a second, and colors of hair that suit them. */ pace?: number; hairs?: readonly string[]; child?: boolean; /** Whether their clothes have silver bands. */ bands?: boolean };
/** What a hand does: where its palm rests, which way its fingers point and its palm looks, and how much it does so, from 0 to 1. */
export type Grip = { at: Vec; point?: Vec; palm?: Vec; much: number };
export type Act = {
  /** Meters walked so far, which moves the legs, and how much of a stride it is: 0 stands still and 1 walks. */ gone: number; walk: number;
  /** How far the body leans ahead, in radians. */ lean?: number;
  /** Which way the head looks beside straight ahead: to the left, and up. */ look?: readonly [left: number, up: number];
  left?: Grip; right?: Grip;
  /** Seconds, which let someone who stands breathe and shift their weight, and a number of their own between 0 and 1. */ time: number; seed: number;
};

/** How someone holds themselves at one moment: the turn of each joint away from standing with the arms down, where the hips are, in meters to the left of a spot and ahead of it, and how far the lowest sole is off the ground. */
export type Held = { turns: readonly Turn[]; hips: readonly [left: number, ahead: number]; low: number };

/** The joints, each after the one that carries it. */
export const CARRIES = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 9, 3, 11, 12, 13, 14, 0, 16, 17, 18, 0, 20, 21, 22] as const;
export const [PELVIS, SPINE, , CHEST, NECK, HEAD] = [0, 1, 2, 3, 4, 5];
const ARM = [6, 11], LEG = [16, 20];
/** What avatars call the same joints. Their files, their gear and their shadows go by these names, and the spine counts from the top. */
export const BONES = ["Hips", "Spine02", "Spine01", "Spine", "neck", "Head", ...["Left", "Right"].flatMap((s) => ["Shoulder", "Arm", "ForeArm", "Hand", "Fingers"].map((b) => s + b)), ...["Left", "Right"].flatMap((s) => ["UpLeg", "Leg", "Foot", "ToeBase"].map((b) => s + b))];
/** Seconds into an avatar's jump: leaving the ground, tucked at the top, feet down, and standing again. */
export const LEAP = { off: 0.53, top: 0.83, down: 1.1, up: 1.85 };
/** How many numbers a posed figure needs: three rows of four for each joint. */
export const NUMBERS = CARRIES.length * 12;
/** Length of two steps, as a share of how tall someone is. */
const STRIDE = 0.8;
/** The share of a stride that a foot is on the ground. */
const STANCE = 0.62;

const { sin, cos, PI, min, max, hypot, acos } = Math;
const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], times = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], long = (a: Vec) => hypot(...a), unit = (a: Vec) => times(a, 1 / (long(a) || 1));
const ease = (t: number) => { const k = min(1, max(0, t)); return k * k * (3 - 2 * k); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
const NONE: Turn = [0, 0, 0, 1], DOWN: Vec = [0, -1, 0], AHEAD: Vec = [0, 0, 1];
const around = (axis: Vec, a: number): Turn => { const s = sin(a / 2); return [axis[0] * s, axis[1] * s, axis[2] * s, cos(a / 2)]; };
/** First `b`, then `a`. */
const after = (a: Turn, b: Turn): Turn => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const turned = (q: Turn, v: Vec): Vec => { const u: Vec = [q[0], q[1], q[2]], t = times(cross(u, v), 2); return add(add(v, times(t, q[3])), cross(u, t)); };
/** The shortest turn from one direction to another. */
const toward = (a: Vec, b: Vec): Turn => { const [x, y, z] = cross(a, b), w = 1 + dot(a, b), l = hypot(x, y, z, w); return l < 1e-6 ? [1, 0, 0, 0] : [x / l, y / l, z / l, w / l]; };
const blend = (a: Turn, b: Turn, t: number): Turn => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, x = mix(a[0], b[0] * s, t), y = mix(a[1], b[1] * s, t), z = mix(a[2], b[2] * s, t), w = mix(a[3], b[3] * s, t), l = Math.sqrt(x * x + y * y + z * z + w * w); return [x / l, y / l, z / l, w / l]; };
/** The turn that brings one pair of directions onto another. */
const pair = (a: Vec, b: Vec, to: Vec, up: Vec): Turn => { const first = toward(a, to), now = turned(first, b), flat = unit(sub(up, times(to, dot(up, to)))); return after(around(to, Math.atan2(dot(cross(now, flat), to), dot(now, flat))), first); };
const pitch = (a: number) => around([1, 0, 0], a), yaw = (a: number) => around([0, 1, 0], a), roll = (a: number) => around([0, 0, 1], a);

export type Body = ReturnType<typeof bodyOf>;
/** What stays the same in every pose of a figure. MakeHuman's people stand with their arms and legs spread, so each limb first gets a turn that lets it hang down. */
export function bodyOf({ joints, tall }: Figure) {
  const rest: Turn[] = CARRIES.map(() => NONE), way = (a: number, b: Vec) => unit(sub(b, joints[a]));
  const sides = [0, 1].map((s) => {
    const [collar, thigh] = [ARM[s], LEG[s]], [, arm, fore, hand, fingers] = [0, 1, 2, 3, 4].map((i) => collar + i), [, calf, foot, ball] = [0, 1, 2, 3].map((i) => thigh + i), out = s ? -1 : 1;
    rest[arm] = toward(way(arm, joints[fore]), DOWN); rest[fore] = toward(way(fore, joints[hand]), DOWN); rest[hand] = rest[fingers] = toward(way(hand, joints[fingers]), DOWN);
    rest[thigh] = toward(way(thigh, joints[calf]), DOWN); rest[calf] = toward(way(calf, joints[foot]), DOWN);
    // The feet stay flat, and point a little outward.
    const toe = sub(joints[ball], joints[foot]); rest[foot] = rest[ball] = yaw(out * 0.1 - Math.atan2(toe[0], toe[2]));
    const reach = (a: number, b: number) => long(sub(joints[b], joints[a])), sole = turned(rest[foot], toe);
    return { out, arm, fore, hand, fingers, thigh, calf, foot, ball, collar, upper: reach(arm, fore), lower: reach(fore, hand), palm: reach(hand, fingers) * 0.85, femur: reach(thigh, calf), shin: reach(calf, foot), ankle: joints[foot][1], /** From the ankle to the ball of the foot, and to the heel. */ front: sole[2], heel: sole[2] * 0.42, hip: sub(joints[thigh], joints[PELVIS]) };
  });
  return { joints, tall, rest, sides };
}

/** Where an ankle is during a stride, seen from the hip: ahead and up, and how far the toes point up. The foot lands on its heel, rolls over, and pushes off with its toes, so it never slides. */
function step({ ankle, front, heel }: Body["sides"][number], phase: number, stride: number) {
  const spot = (t: number) => {
    const flat = stride * (STANCE / 2 - t), land = 0.36 * (1 - ease(t / 0.1)), push = 1.02 * ease((t - 0.3) / (STANCE - 0.3)) ** 1.35;
    // It turns around the heel first, and around the ball of the foot later.
    const [turn, z, y] = land > 0 ? [land, -heel, 0] : [-push, front, 0], [dz, dy] = [-z, ankle - y];
    return { ahead: flat + z + dz * cos(turn) - dy * sin(turn), up: y + dy * cos(turn) + dz * sin(turn), toes: turn };
  };
  if (phase < STANCE) return spot(phase);
  // In the air it goes on from where it left, and slows down to where it lands.
  const t = (phase - STANCE) / (1 - STANCE), a = spot(STANCE - 1e-4), b = spot(0), k = ease(t);
  return { ahead: mix(a.ahead, b.ahead, k), up: mix(a.up, b.up, ease(t * 1.15)) + 0.035 * sin(PI * t) ** 2, toes: mix(a.toes, b.toes, ease(t * 1.25)) };
}

/** The directions of two bones that reach from a joint to a spot, bent toward `pole`. */
function bend(from: Vec, to: Vec, upper: number, lower: number, pole: Vec): [Vec, Vec] {
  const way = sub(to, from), l = min(long(way), (upper + lower) * 0.9995), d = unit(way), side = unit(sub(pole, times(d, dot(pole, d)))), a = acos(min(1, max(-1, (upper * upper + l * l - lower * lower) / (2 * upper * l))));
  const first = add(times(d, cos(a)), times(side, sin(a)));
  return [first, unit(sub(add(from, times(d, l)), add(from, times(first, upper))))];
}

/** Where a joint is, once the one that carries it has its place and its turn. */
const hung = ({ joints, rest }: Body, turns: readonly Turn[], spots: readonly Vec[], j: number) => { const c = CARRIES[j]; return add(spots[c], turned(after(turns[c], rest[c]), sub(joints[j], joints[c]))); };
/** The turns and the spots of the joints of someone who stands, walks or holds something. */
function posed(body: Body, act: Act) {
  const { joints, sides, tall } = body, { gone, walk, lean = 0, look = [0, 0], time, seed } = act, stride = STRIDE * tall, phase = (((gone / stride + seed) % 1) + 1) % 1, still = 1 - walk, swing = 2 * PI * phase, breath = sin(time * 1.5 + seed * 40), sway = sin(time * 0.45 + seed * 17) * still;
  const turns: Turn[] = Array(CARRIES.length).fill(NONE), spots: Vec[] = Array(CARRIES.length).fill(joints[PELVIS]);
  const carry = (j: number) => { spots[j] = hung(body, turns, spots, j); };
  // Feet first. Someone who stands has them a little apart, one of them a bit ahead.
  const feet = sides.map((s, i) => {
    const w = step(s, (phase + i * 0.5) % 1, stride), stand = (i ? 1 : -1) * (0.03 + 0.05 * seed);
    return { at: [s.out * mix(0.1, 0.062, walk) * (tall / 1.75), mix(s.ankle, w.up, walk), mix(stand, w.ahead, walk)] as Vec, toes: w.toes * walk };
  });
  // The body rises over the leg that carries it, and leans over to it.
  const [{ femur, shin, ankle, hip }] = sides, high = mix(0.992, 0.968, walk) * (femur + shin) + ankle - hip[1] - 0.021 * walk * tall * 0.57 * cos(2 * swing - 0.35), shift = (0.018 * walk * cos(swing - 1.95) + 0.014 * sway) * (tall / 1.75);
  spots[PELVIS] = [shift, high - 0.35 * lean * lean, -0.16 * sin(lean) * tall * 0.57];
  turns[PELVIS] = after(after(yaw(-0.085 * walk * cos(swing)), roll(-0.05 * walk * cos(swing - 1.4) - 0.02 * sway)), pitch(lean * 0.45 + 0.03 * walk));
  // The chest turns against the hips, and the head stays calm above both.
  const chest = after(after(yaw(0.11 * walk * cos(swing)), roll(0.012 * sway)), pitch(lean + 0.045 * walk + 0.008 * breath));
  for (let j = SPINE; j <= CHEST; j++) { carry(j); turns[j] = blend(turns[PELVIS], chest, (j - SPINE + 1) / 3); }
  const gaze = after(yaw(look[0] + 0.1 * sway), pitch(-look[1] + 0.3 * lean + 0.03));
  carry(NECK); turns[NECK] = blend(chest, gaze, 0.45); carry(HEAD); turns[HEAD] = gaze;
  sides.forEach((s, i) => {
    const { out: e, arm, fore, hand, fingers, thigh, calf, foot, ball, collar } = s, grip = i ? act.right : act.left, much = ease(grip?.much ?? 0);
    // An arm swings with the leg of the other side.
    const ahead = -cos(swing + (i ? PI : 0)), raise = walk * (0.05 + 0.36 * ahead) + 0.02 * still, elbow = 0.2 + walk * (0.14 + 0.2 * max(0, ahead));
    carry(collar); turns[collar] = chest;
    let upper = after(chest, after(roll(e * (0.13 + 0.03 * still)), pitch(-raise))), lower = after(upper, pitch(-elbow)), palm = after(lower, roll(-e * 0.05)), curl = 0.18;
    carry(arm);
    if (grip && much > 0) {
      const { at, point = AHEAD, palm: faces = DOWN } = grip, wrist = sub(at, add(times(point, s.palm), times(faces, 0.03))), [a, b] = bend(spots[arm], wrist, s.upper, s.lower, [e * 0.55, -1, -0.45]), inward: Vec = [-e, 0, 0];
      // The inside of the elbow looks along the way that the hand goes.
      const fold = (d: Vec): Turn => pair(DOWN, AHEAD, d, unit(cross(unit(cross(a, b)), d)));
      const bent = long(cross(a, b)) > 0.02;
      upper = blend(upper, bent ? fold(a) : toward(DOWN, a), much); lower = blend(lower, bent ? fold(b) : toward(DOWN, b), much);
      palm = blend(palm, pair(DOWN, inward, unit(point), unit(faces)), much); curl = mix(curl, 1.15, much);
    }
    turns[arm] = upper; carry(fore); turns[fore] = lower; carry(hand); turns[hand] = palm; carry(fingers); turns[fingers] = after(palm, roll(-e * curl));
    carry(thigh);
    const [a, b] = bend(spots[thigh], feet[i].at, s.femur, s.shin, [e * 0.12, 0, 1]);
    const across: Vec = [1, 0, 0], leg = (d: Vec) => pair(DOWN, AHEAD, d, cross(d, across));
    turns[thigh] = leg(a); carry(calf); turns[calf] = leg(b); carry(foot); turns[foot] = pitch(-feet[i].toes); carry(ball);
    // The toes stay on the ground while the heel lifts.
    turns[ball] = pitch(feet[i].at[1] < s.ankle * 2.4 && feet[i].toes < 0 ? -feet[i].toes * 0.45 : -feet[i].toes);
  });
  return { turns, spots };
}
/** Writes three rows of four numbers for each joint, from `offset` on, that carry the corners it holds from where they were made to where they are now. */
function write({ joints, rest }: Body, turns: readonly Turn[], spots: readonly Vec[], out: Float32Array, offset: number) {
  for (let j = 0; j < CARRIES.length; j++) {
    const [x, y, z, w] = after(turns[j], rest[j]), at = offset + j * 12, m = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
    for (let r = 0; r < 3; r++) { const [a, b, c] = [m[r * 3], m[r * 3 + 1], m[r * 3 + 2]], [p, q, s] = joints[j]; out[at + r * 4] = a; out[at + r * 4 + 1] = b; out[at + r * 4 + 2] = c; out[at + r * 4 + 3] = spots[j][r] - (a * p + b * q + c * s); }
  }
}
/** Poses a figure, writes it to `out` and says where its joints are. */
export function poseOf(body: Body, act: Act, out: Float32Array, offset = 0) {
  const { turns, spots } = posed(body, act);
  write(body, turns, spots, out, offset);
  return spots;
}
/** The same for someone who holds themselves in a certain way. Whatever the figure, its lowest sole is as far off the ground as it should be. */
export function holdOf(body: Body, { turns, hips, low }: Held, out: Float32Array, offset = 0) {
  const spots: Vec[] = Array(CARRIES.length).fill([hips[0], 0, hips[1]]);
  for (let j = 1; j < CARRIES.length; j++) spots[j] = hung(body, turns, spots, j);
  // The heel and the ball of each foot, which are the first to touch the ground.
  const rise = low - min(...body.sides.flatMap(({ foot, ankle, front, heel }) => [-heel, front].map((z) => spots[foot][1] + turned(turns[foot], [0, -ankle, z])[1])));
  const up = spots.map(([x, y, z]): Vec => [x, y + rise, z]);
  write(body, turns, up, out, offset);
  return up;
}
/** Someone who stands or walks, as a way to hold oneself. */
export const heldBy = (body: Body, act: Act): Held => { const { turns, spots } = posed(body, act), [x, , z] = spots[PELVIS]; return { turns, hips: [x, z], low: 0 }; };
/** Part of the way from one to another. */
export const between = (a: Held, b: Held, t: number): Held => ({ turns: a.turns.map((q, j) => blend(q, b.turns[j], t)), hips: [mix(a.hips[0], b.hips[0], t), mix(a.hips[1], b.hips[1], t)], low: mix(a.low, b.low, t) });
/** The same way to hold oneself for someone who looks another way, `by` radians to the left. */
export const facing = ({ turns, hips: [x, z], low }: Held, by: number): Held => { const q = yaw(by), [left, , ahead] = turned(q, [x, 0, z]); return { turns: turns.map((t) => after(q, t)), hips: [left, ahead], low }; };
/** The turns of all joints from those that a recording has: the pelvis, the chest, the head, and for each side the collar, the arm, the forearm, the hand, the thigh, the calf and the foot, with how far the toes bend up. */
export function joined([pelvis, chest, head, ...limbs]: readonly Turn[], toes: readonly [number, number]) {
  const turns: Turn[] = Array(CARRIES.length).fill(NONE);
  turns[PELVIS] = pelvis; for (let j = SPINE; j <= CHEST; j++) turns[j] = blend(pelvis, chest, (j - SPINE + 1) / 3);
  turns[NECK] = blend(chest, head, 0.5); turns[HEAD] = head;
  for (const [i, e] of [1, -1].entries()) {
    const [arm, leg] = [ARM[i], LEG[i]], [collar, upper, fore, hand, thigh, calf, foot] = limbs.slice(i * 7, i * 7 + 7);
    turns[arm] = collar; turns[arm + 1] = upper; turns[arm + 2] = fore; turns[arm + 3] = hand; turns[arm + 4] = after(hand, roll(-e * 0.5));
    turns[leg] = thigh; turns[leg + 1] = calf; turns[leg + 2] = foot; turns[leg + 3] = after(foot, pitch(-toes[i]));
  }
  return turns;
}
