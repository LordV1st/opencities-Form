// How whoever roams the map runs and jumps: the angles of hips, knees and ankles over time, from which `figure.mjs` makes the movements. The angles are typical ones of people who jog, set by eye.
import { Quaternion, Vector3 } from "three";
import { CARRIES } from "../../../../packages/opencities/src/engine/people-pose.ts";

const { sin, cos, PI, min, max } = Math, RAD = PI / 180;
const about = (x, y, z) => (a) => new Quaternion().setFromAxisAngle(new Vector3(x, y, z), a), pitch = about(1, 0, 0), yaw = about(0, 1, 0), roll = about(0, 0, 1);
const after = (...turns) => turns.reduce((a, b) => a.multiply(b), new Quaternion());
const [PELVIS, SPINE, CHEST, NECK, HEAD] = [0, 1, 3, 4, 5];

/** A smooth line through some values, each at its moment. With `round`, it goes on where it began, one later. */
export function through(keys, round = false) {
  const at = (i) => { const n = keys.length; if (!round) return keys[min(n - 1, max(0, i))]; const turn = Math.floor(i / n), [t, v] = keys[i - turn * n]; return [t + turn, v]; };
  return (t) => {
    const x = round ? t - Math.floor(t) : min(keys.at(-1)[0], max(keys[0][0], t));
    let i = keys.findLastIndex(([k]) => k <= x);
    if (!round) i = min(i, keys.length - 2);
    const [[t0, a], [t1, b], [t2, c], [t3, d]] = [i - 1, i, i + 1, i + 2].map(at), k = (x - t1) / (t2 - t1), wide = t2 - t1;
    const m1 = t2 > t0 ? ((c - a) / (t2 - t0)) * wide : 0, m2 = t3 > t1 ? ((d - b) / (t3 - t1)) * wide : 0;
    return (2 * k ** 3 - 3 * k * k + 1) * b + (k ** 3 - 2 * k * k + k) * m1 + (3 * k * k - 2 * k ** 3) * c + (k ** 3 - k * k) * m2;
  };
}

/** The turns of a figure whose joints are bent like this, in degrees: how far the thighs reach ahead, the knees and elbows bend, the toes point up, and the arms reach ahead and out. `low` is how far its lowest foot is below its hips. */
function bent({ joints, rest, sides }, { lean = 0, twist = 0, tilt = 0, face = 0, legs, arms }) {
  const turns = CARRIES.map(() => new Quaternion()), of = (q) => new Quaternion(...q);
  turns[PELVIS] = after(yaw(-twist * 0.6 * RAD), roll(tilt * RAD), pitch(lean * 0.45 * RAD));
  const chest = after(yaw(twist * RAD), roll(-tilt * 0.6 * RAD), pitch(lean * RAD)), gaze = pitch((lean * 0.25 - face) * RAD);
  for (let j = SPINE; j <= CHEST; j++) turns[j] = turns[PELVIS].clone().slerp(chest, (j - SPINE + 1) / 3);
  turns[NECK] = chest.clone().slerp(gaze, 0.5); turns[HEAD] = gaze;
  sides.forEach((s, i) => {
    const e = s.out, leg = legs[i], arm = arms[i];
    turns[s.collar] = after(chest, pitch(-arm.ahead * 0.08 * RAD));
    // The forearms cross a little in front of the body.
    turns[s.arm] = after(chest, roll(e * (arm.out ?? 9) * RAD), pitch(-arm.ahead * RAD), yaw(-e * (arm.inward ?? 24) * RAD));
    turns[s.fore] = after(turns[s.arm], pitch(-arm.elbow * RAD)); turns[s.hand] = after(turns[s.fore], yaw(e * 8 * RAD)); turns[s.fingers] = after(turns[s.hand], roll(-e * (arm.fist ?? 0.9)));
    turns[s.thigh] = after(yaw(-twist * 0.3 * RAD), roll(e * (leg.out ?? -1) * RAD), pitch(-leg.hip * RAD));
    turns[s.calf] = after(turns[s.thigh], pitch(leg.knee * RAD)); turns[s.foot] = after(turns[s.calf], pitch(-leg.toes * RAD)); turns[s.ball] = after(turns[s.foot], pitch(-(leg.push ?? 0) * RAD));
  });
  turns.forEach((q, j) => q.multiply(of(rest[j])));
  // Where every joint and sole ends up, seen from the hips.
  const spots = CARRIES.map(() => new Vector3()), at = (j) => new Vector3(...joints[j]);
  CARRIES.forEach((c, j) => { if (c >= 0) spots[j].copy(at(j)).sub(at(c)).applyQuaternion(turns[c]).add(spots[c]); });
  const low = sides.map((s) => {
    const ahead = at(s.ball).sub(at(s.foot)).setY(0).normalize(), under = (j, far, y) => at(s.foot).setY(y).addScaledVector(ahead, far).sub(at(j)).applyQuaternion(turns[j]).add(spots[j]).y;
    return -min(under(s.foot, -s.heel, 0), under(s.foot, s.front, 0), under(s.ball, s.front + 0.07, 0.004));
  });
  return { turns, low };
}

/** One round of a run: two steps. Each leg lands, carries, pushes off and swings through bent. */
const HIP = through([[0, 34], [0.1, 27], [0.2, 12], [0.3, -4], [0.38, -13], [0.48, -7], [0.6, 16], [0.72, 41], [0.82, 52], [0.92, 43]], true);
const KNEE = through([[0, 13], [0.08, 30], [0.15, 38], [0.25, 32], [0.34, 17], [0.4, 18], [0.5, 56], [0.62, 98], [0.7, 104], [0.8, 82], [0.9, 38]], true);
const TOES = through([[0, 7], [0.06, 6], [0.16, 24], [0.25, 18], [0.33, -8], [0.39, -26], [0.48, -20], [0.62, -6], [0.8, 3], [0.92, 8]], true);
const PUSH = through([[0, 0], [0.2, 0], [0.33, 24], [0.39, 20], [0.48, 0], [0.7, 0]], true);
/** Until when a foot is on the ground, and how high both are in the air, in meters. */
const OFF = 0.39, HOP = 0.045, RUN = 0.7, KEYS = 28;
export function run(body) {
  const now = (t) => bent(body, {
    lean: 11, twist: -10 * cos(2 * PI * (t - 0.04)), tilt: 3 * sin(2 * PI * (t + 0.02)), face: 2,
    legs: [t, t + 0.5].map((p) => ({ hip: HIP(p), knee: KNEE(p), toes: TOES(p), push: PUSH(p) })),
    // An arm swings with the leg of the other side.
    arms: [t + 0.5, t].map((p) => { const swing = cos(2 * PI * (p - 0.9)); return { ahead: -6 + 36 * swing, elbow: 92 + 14 * swing }; }),
  });
  /** How high the hips are above the foot that carries them, and between two steps on their way through the air. */
  const height = (t) => { const p = ((t % 0.5) + 0.5) % 0.5, half = Math.floor(t * 2 + 1e-9) % 2; if (p <= OFF) return now(t).low[half]; const k = (p - OFF) / (0.5 - OFF), a = now(half / 2 + OFF).low[half], b = now((half + 1) / 2).low[1 - half]; return a + (b - a) * k + HOP * 4 * k * (1 - k); };
  return Array.from({ length: KEYS + 1 }, (_, i) => { const t = i / KEYS; return { time: t * RUN, hips: [0.012 * sin(2 * PI * (t + 0.05)), height(t), 0], turns: now(t).turns }; });
}

/** A jump, at the moments that `avatar.ts` knows: off the ground at 0.53 seconds, tucked at 0.83, feet down at 1.1 and standing again at 1.85. */
const JUMP = {
  lean: [[0, 1], [0.3, 30], [0.53, 4], [0.83, 13], [1.1, 7], [1.32, 32], [1.85, 1]],
  hip: [[0, 2], [0.3, 62], [0.53, -4], [0.83, 74], [1.1, 24], [1.32, 66], [1.85, 2]], knee: [[0, 4], [0.3, 84], [0.53, 5], [0.83, 92], [1.1, 26], [1.32, 88], [1.85, 4]],
  // In the air one leg is ahead of the other.
  second: [[0, 0], [0.53, 0], [0.83, -30], [1.1, -5], [1.32, 0], [1.85, 0]],
  toes: [[0, 2], [0.3, 24], [0.53, -34], [0.83, -14], [1.1, 0], [1.32, 24], [1.85, 2]], push: [[0, 0], [0.4, 0], [0.53, 26], [0.7, 0], [1.85, 0]],
  ahead: [[0, 1], [0.3, -46], [0.53, 74], [0.83, 34], [1.1, 26], [1.32, 30], [1.85, 1]], out: [[0, 9], [0.3, 16], [0.53, 28], [0.83, 58], [1.1, 40], [1.32, 22], [1.85, 9]], elbow: [[0, 11], [0.3, 30], [0.53, 44], [0.83, 46], [1.1, 34], [1.32, 56], [1.85, 11]],
};
const LEAVES = 0.53, LANDS = 1.1, UP = 1.85;
export function jump(body) {
  const lines = Object.fromEntries(Object.entries(JUMP).map(([k, keys]) => [k, through(keys)]));
  const now = (t) => bent(body, {
    lean: lines.lean(t), legs: [0, 1].map((i) => ({ hip: lines.hip(t) + i * lines.second(t), knee: lines.knee(t) + i * lines.second(t) * 0.4, toes: lines.toes(t), push: lines.push(t), out: 2 })),
    arms: [0, 1].map(() => ({ ahead: lines.ahead(t), out: lines.out(t), elbow: lines.elbow(t), inward: 14, fist: 0.4 })),
  });
  // The hips are above the feet, but in the air the feet come up to them.
  const height = (t) => { if (t <= LEAVES || t >= LANDS) return max(...now(t).low); const k = (t - LEAVES) / (LANDS - LEAVES); return max(...now(LEAVES).low) * (1 - k) + max(...now(LANDS).low) * k; };
  const times = [...new Set([...Array.from({ length: 32 }, (_, i) => (i / 31) * UP), LEAVES, 0.83, LANDS])].sort((a, b) => a - b);
  return times.map((time) => { const { turns } = now(time), lean = lines.lean(time) * RAD; return { time, hips: [0, height(time), -0.16 * sin(lean)], turns }; });
}
