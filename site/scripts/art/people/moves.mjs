// How whoever roams the map stands, walks, runs and jumps: the turn of every joint over time, from which `clips.mjs` makes the movements. Steps are those of real people, from `recorded.json`. The angles of the jump are set by eye.
import { readFileSync } from "node:fs";
import { Matrix4, Quaternion, Vector3 } from "three";
import { CARRIES, CHEST, HEAD, LEAP, NECK, NUMBERS, PELVIS, poseOf, SPINE } from "../../../../packages/opencities/src/engine/people-pose.ts";

const { sin, cos, PI, min, max } = Math, RAD = PI / 180;
const about = (x, y, z) => (a) => new Quaternion().setFromAxisAngle(new Vector3(x, y, z), a), pitch = about(1, 0, 0), yaw = about(0, 1, 0), roll = about(0, 0, 1);
const after = (...turns) => turns.reduce((a, b) => a.multiply(b), new Quaternion());

/** A smooth line through some values, each at its moment. */
function through(keys) {
  const at = (i) => keys[min(keys.length - 1, max(0, i))];
  return (time) => {
    const t = min(keys.at(-1)[0], max(keys[0][0], time)), i = min(keys.findLastIndex(([k]) => k <= t), keys.length - 2);
    const [[t0, a], [t1, b], [t2, c], [t3, d]] = [i - 1, i, i + 1, i + 2].map(at), wide = t2 - t1, k = (t - t1) / wide;
    const m1 = t2 > t0 ? ((c - a) / (t2 - t0)) * wide : 0, m2 = t3 > t1 ? ((d - b) / (t3 - t1)) * wide : 0;
    return (2 * k ** 3 - 3 * k * k + 1) * b + (k ** 3 - 2 * k * k + k) * m1 + (3 * k * k - 2 * k ** 3) * c + (k ** 3 - k * k) * m2;
  };
}

/** The turn of every joint, and where all of them are, of someone who does something that `poseOf` knows. Without more, they just stand. */
export function doing(body, act) {
  const rows = new Float32Array(NUMBERS), spots = poseOf(body, { gone: 0, walk: 0, time: 0, seed: 0, ...act }, rows);
  return { spots, turns: CARRIES.map((_, j) => new Quaternion().setFromRotationMatrix(new Matrix4().set(...rows.subarray(j * 12, j * 12 + 12), 0, 0, 0, 1))) };
}

/** Standing. Breathing and shifting the weight take 10 and 3 turns until both are where they began. Now and then they look around. */
export function idle(body) {
  const long = (2 * PI) / 0.15, count = 100, glance = (t) => 0.32 * sin((2 * PI * t) / long) ** 3 - 0.24 * sin((6 * PI * t) / long + 0.5) ** 5;
  return Array.from({ length: count + 1 }, (_, i) => { const time = (i / count) * long, { spots, turns } = doing(body, { time, look: [glance(time) - glance(0), 0.03 * sin((4 * PI * time) / long)] }); return { time, hips: spots[0], turns }; });
}

/** Gives the joints their turns, from how the figure stands with its arms down, and says how far each foot's lowest spot is below the hips. */
function placed({ joints, rest, sides }, turns) {
  turns.forEach((q, j) => q.multiply(new Quaternion(...rest[j])));
  // Where every joint and sole ends up, seen from the hips.
  const spots = CARRIES.map(() => new Vector3()), at = (j) => new Vector3(...joints[j]);
  CARRIES.forEach((c, j) => { if (c >= 0) spots[j].copy(at(j)).sub(at(c)).applyQuaternion(turns[c]).add(spots[c]); });
  return sides.map((s) => {
    const ahead = at(s.ball).sub(at(s.foot)).setY(0).normalize(), under = (j, far, y) => at(s.foot).setY(y).addScaledVector(ahead, far).sub(at(j)).applyQuaternion(turns[j]).add(spots[j]).y;
    return -min(under(s.foot, -s.heel, 0), under(s.foot, s.front, 0), under(s.ball, s.front + 0.07, 0.004));
  });
}

/** The turns of a figure whose joints are bent like this, in degrees: how far the thighs reach ahead, the knees and elbows bend, the toes point up, and the arms reach ahead and out. `fist` is how far the fingers are bent, in radians, and `low` how far each foot is below the hips. */
function bent(body, { lean, legs, arms: { ahead, out, elbow, inward, fist } }) {
  const { sides } = body, turns = CARRIES.map(() => new Quaternion()), chest = pitch(lean * RAD), gaze = pitch(lean * 0.25 * RAD);
  turns[PELVIS] = pitch(lean * 0.45 * RAD);
  for (let j = SPINE; j <= CHEST; j++) turns[j] = turns[PELVIS].clone().slerp(chest, (j - SPINE + 1) / 3);
  turns[NECK] = chest.clone().slerp(gaze, 0.5); turns[HEAD] = gaze;
  sides.forEach((s, i) => {
    const e = s.out, leg = legs[i];
    turns[s.collar] = after(chest, pitch(-ahead * 0.08 * RAD));
    // The forearms cross a little in front of the body.
    turns[s.arm] = after(chest, roll(e * out * RAD), pitch(-ahead * RAD), yaw(-e * inward * RAD));
    turns[s.fore] = after(turns[s.arm], pitch(-elbow * RAD)); turns[s.hand] = after(turns[s.fore], yaw(e * 8 * RAD)); turns[s.fingers] = after(turns[s.hand], roll(-e * fist));
    turns[s.thigh] = after(roll(e * leg.out * RAD), pitch(-leg.hip * RAD));
    turns[s.calf] = after(turns[s.thigh], pitch(leg.knee * RAD)); turns[s.foot] = after(turns[s.calf], pitch(-leg.toes * RAD)); turns[s.ball] = after(turns[s.foot], pitch(-leg.push * RAD));
  });
  return { turns, low: placed(body, turns) };
}

const RECORDED = JSON.parse(readFileSync(new URL("recorded.json", import.meta.url), "utf8"));
/** One round of steps as a real person took it, from `record.py`, laid on the bones of this figure. `fist` is how far the fingers are bent, in radians. */
export function recorded(body, name, fist) {
  const { seconds, sway, height, turns: { pelvis, chest, head, ...limbs } } = RECORDED[name], count = sway.length, [{ femur, shin }] = body.sides, legs = femur + shin;
  const poses = sway.map((_, i) => {
    const turns = CARRIES.map(() => new Quaternion()), of = (rows) => new Quaternion(...rows[i]), trunk = of(chest), limb = (s, part) => limbs[(s.out > 0 ? "L" : "R") + part];
    turns[PELVIS] = of(pelvis);
    for (let j = SPINE; j <= CHEST; j++) turns[j] = turns[PELVIS].clone().slerp(trunk, (j - SPINE + 1) / 3);
    turns[HEAD] = of(head); turns[NECK] = trunk.clone().slerp(turns[HEAD], 0.5);
    for (const s of body.sides) {
      for (const part of ["collar", "arm", "hand", "thigh", "calf", "foot"]) turns[s[part]] = of(limb(s, part));
      // The skin of a forearm turns bit by bit from the elbow to the wrist.
      turns[s.fore] = of(limb(s, "fore")).slerp(of(limb(s, "wrist")), 0.5);
      turns[s.fingers] = after(turns[s.hand], roll(-s.out * fist)); turns[s.ball] = after(turns[s.foot], pitch(-limb(s, "toes")[i]));
    }
    const rise = height[i] * legs;
    return { turns, rise, gap: max(...placed(body, turns)) - rise };
  });
  // As high as the person was, and with the foot that stands on the ground. Between two steps of a run no foot does, so only the keys close to that count.
  const most = max(...poses.map(({ gap }) => gap)), stands = poses.flatMap(({ gap }, i) => (gap > most - 0.035 ? [i] : []));
  const above = (i) => { let sum = 0, all = 0; for (const k of stands) { const far = min(Math.abs(i - k), count - Math.abs(i - k)), much = Math.exp(-far * far / 3); sum += poses[k].gap * much; all += much; } return poses[i].rise + sum / all; };
  return Array.from({ length: count + 1 }, (_, n) => { const i = n % count; return { time: (n / count) * seconds, hips: [sway[i] * legs, above(i), 0], turns: poses[i].turns }; });
}

/** A jump: how things are while someone stands, crouches, leaves the ground, is tucked, lands, gives way and stands again. */
const WHEN = [0, 0.3, LEAP.off, LEAP.top, LEAP.down, 1.32, LEAP.up], at = (...values) => WHEN.flatMap((t, i) => (values[i] === null ? [] : [[t, values[i]]]));
const JUMP = {
  lean: at(1, 30, 4, 13, 7, 32, 1), hip: at(2, 62, -4, 74, 24, 66, 2), knee: at(4, 84, 5, 92, 26, 88, 4), toes: at(2, 24, -34, -14, 0, 24, 2),
  // In the air one leg is ahead of the other.
  second: at(0, null, 0, -30, -5, 0, 0), push: [[0, 0], [0.4, 0], [LEAP.off, 26], [0.7, 0], [LEAP.up, 0]],
  ahead: at(1, -46, 74, 34, 26, 30, 1), out: at(9, 16, 28, 58, 40, 22, 9), elbow: at(11, 30, 44, 46, 34, 56, 11),
};
export function jump(body) {
  const lines = Object.fromEntries(Object.entries(JUMP).map(([k, keys]) => [k, through(keys)]));
  const now = (t) => bent(body, {
    lean: lines.lean(t), legs: [0, 1].map((i) => ({ hip: lines.hip(t) + i * lines.second(t), knee: lines.knee(t) + i * lines.second(t) * 0.4, toes: lines.toes(t), push: lines.push(t), out: 2 })),
    arms: { ahead: lines.ahead(t), out: lines.out(t), elbow: lines.elbow(t), inward: 14, fist: 0.4 },
  });
  // The hips are above the feet, but in the air the feet come up to them.
  const height = (t) => { if (t <= LEAP.off || t >= LEAP.down) return max(...now(t).low); const k = (t - LEAP.off) / (LEAP.down - LEAP.off); return max(...now(LEAP.off).low) * (1 - k) + max(...now(LEAP.down).low) * k; };
  const times = [...new Set([...Array.from({ length: 32 }, (_, i) => (i / 31) * LEAP.up), LEAP.off, LEAP.top, LEAP.down])].sort((a, b) => a - b);
  return times.map((time) => { const { turns } = now(time), lean = lines.lean(time) * RAD; return { time, hips: [0, height(time), -0.16 * sin(lean)], turns }; });
}
