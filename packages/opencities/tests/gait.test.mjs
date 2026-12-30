import assert from "node:assert/strict";
import test from "node:test";
import { airPace, footOf, footPace, GROUND, keyShare, soft, STRAIGHT, stridesOf } from "../src/engine/explore/gait.ts";

test("the first half of the way on the stick walks, and all of it runs", () => {
  assert.ok(footPace(0.16) < 1.3, `${footPace(0.16)}`);
  assert.ok(footPace(0.5) <= 1.8, `${footPace(0.5)}`);
  // A thumb slides over the edge and back, which must not change anything.
  assert.equal(footPace(0.92), 7);
  assert.equal(footPace(1.4), 7);
  for (let push = 0.2; push < 0.92; push += 0.04) { const step = footPace(push + 0.04) / footPace(push); assert.ok(step > 1 && step < 1.2, `${push}: ${step}`); }
});
test("a key walks, with the one for running it runs, and two at once aren't faster", () => {
  const paceOf = (up, right, runs) => footPace(Math.hypot(up, right) * keyShare(up, right, runs));
  for (const [up, right] of [[1, 0], [0, -1], [1, 1], [-1, 1]]) {
    assert.ok(Math.abs(paceOf(up, right, false) - 1.8) < 1e-6, `${up}, ${right}: ${paceOf(up, right, false)}`);
    assert.equal(paceOf(up, right, true), 7);
  }
  // Only a run gets into top gear, around a corner too.
  assert.ok(keyShare(1, 0, false) < STRAIGHT && keyShare(1, 1, true) > STRAIGHT);
});
test("a soft push goes both ways, and a thumb that is a little off does nothing", () => {
  assert.deepEqual([0, 0.1, -0.15, 1, -1].map((push) => soft(push) + 0), [0, 0, 0, 1, -1]);
  assert.equal(soft(-0.5), -soft(0.5));
  assert.ok(soft(0.5) < 0.35, `${soft(0.5)}`);
});
/** Takes someone on foot some seconds further, at so many steps a second, and says where they end up. */
const after = (foot, asks, seconds, rate = 60) => { let x = 0, z = 0; for (let i = 0; i < Math.round(seconds * rate); i++) { foot = footOf(foot, asks, 1 / rate); x += (Math.sin(foot.turn) * foot.pace) / rate; z += (Math.cos(foot.turn) * foot.pace) / rate; } return { ...foot, x, z }; };
test("whoever lets go stops after a step, and right away from a flight too", () => {
  for (const [pace, most] of [[1.5, 0.15], [7, 0.65], [14, 1.25], [170, 1.25]]) {
    const { z, pace: left } = after({ pace, turn: 0, spin: 0 }, null, 0.6);
    assert.ok(z > 0 && z < most, `from ${pace} m/s they go on for ${z.toFixed(2)} m`);
    assert.equal(left, 0);
  }
  // Someone who lands while flying backward starts from a standstill.
  assert.deepEqual(footOf({ pace: -15, turn: 0, spin: 0 }, null, 1 / 60), { pace: 0, turn: 0, spin: 0 });
  assert.ok(footOf({ pace: -15, turn: 0, spin: 0 }, { pace: 7, way: 0 }, 1 / 60).pace > 0);
});
test("a turn starts and ends softly, never swings past, and is as quick on a slow computer", () => {
  let foot = { pace: 1.5, turn: 3, spin: 0 }, last = 3, most = 0;
  // The short way around, past the back.
  for (let i = 0; i < 60; i++) { foot = footOf(foot, { pace: 1.5, way: -2 }, 1 / 60); assert.ok(foot.turn >= last && foot.turn <= 2 * Math.PI - 2 + 1e-6, `${foot.turn}`); if (!i) assert.ok(foot.turn - last < 0.05); most = Math.max(most, foot.turn - last); last = foot.turn; }
  assert.ok(most < 0.12, `${most}`);
  assert.ok(Math.abs(foot.turn - (2 * Math.PI - 2)) < 0.01 && Math.abs(foot.spin) < 0.1);
  const [fast, slow] = [60, 12].map((rate) => after({ pace: 0, turn: 0, spin: 0 }, { pace: 7, way: 1.5 }, 0.5, rate));
  // And on a very fast one everybody still gets going.
  assert.ok(after({ pace: 0, turn: 0, spin: 0 }, { pace: 1.2, way: 0 }, 1, 480).pace > 1.1);
  assert.ok(Math.abs(fast.turn - slow.turn) < 0.02 && Math.abs(fast.pace - slow.pace) < 0.5, `${fast.turn} ${slow.turn}, ${fast.pace} ${slow.pace}`);
});
test("nobody runs around a sharp corner at full speed", () => {
  const run = { pace: 7, turn: 0, spin: 0 }, slowest = (way) => { let foot = run, least = 7; for (let i = 0; i < 60; i++) { foot = footOf(foot, { pace: 7, way }, 1 / 60); least = Math.min(least, foot.pace); } assert.ok(foot.pace > 6.5); return least; };
  assert.ok(slowest(0.2) > 6.7 && slowest(1.6) < 5.5 && slowest(3) < 4.5, `${[0.2, 1.6, 3].map(slowest)}`);
});
/** How many seconds each clip of the figure takes. */
const LONG = { walk: 0.973, run: 0.742, sprint: 0.687, dash: 0.467 };
test("feet keep up with the ground at every speed, and a run grows out of a walk", () => {
  /** How far someone goes in one round of steps, once they have kept to a speed for a while, and what shows. */
  const steady = (speed, asks = speed) => { const next = stridesOf(LONG); let now, rounds = 0, last = 0; for (let i = 0; i < 1200; i++) { now = next(1 / 60, speed, asks); if (i >= 600) rounds += (now.round - last + 1) % 1; last = now.round; } return { ...now, stride: (speed * 10) / rounds }; };
  for (const [clip, speed] of Object.entries(GROUND)) { const now = steady(speed, clip === "walk" ? speed : 3); assert.ok(now[clip] > 0.999 && Math.abs(now.stride - speed * LONG[clip]) < 0.02, `${clip}: ${JSON.stringify(now)}`); }
  for (let speed = 1; speed < 14; speed += 0.5) {
    const { idle, stride, ...now } = steady(speed), clips = Object.keys(GROUND), sum = (of) => clips.reduce((all, c) => all + now[c] * of(c), 0);
    assert.ok(Math.abs(sum(() => 1) - 1) < 1e-9 && idle < 1e-9, `${speed}`);
    // Only in top gear do they go farther than their steps reach. In a full run nobody slides.
    if (speed <= 9) assert.ok(Math.abs(stride - sum((c) => GROUND[c] * LONG[c])) < 0.02, `${speed} m/s: a round of steps goes ${stride.toFixed(2)} m`);
    // Two steps a second to not quite five, as people take them, and never a blur.
    assert.ok(speed / stride > 0.6 && speed / stride < 2.45, `${speed} m/s: ${(speed / stride).toFixed(2)} rounds a second`);
  }
  assert.ok(steady(2.3).walk === 1 && steady(2.7).run > 0.9 && steady(7).dash === 1);
});
test("people start and stop with one foot beside the other, and nothing jumps in between", () => {
  const next = stridesOf(LONG);
  let foot = { pace: 0, turn: 0, spin: 0 }, last = next(1 / 60, 0, 0), moved = false;
  assert.deepEqual([last.idle, last.round], [1, 0.25]);
  for (const [seconds, pace] of [[1.3, 1.5], [0.5, 7], [2, 7], [0.25, 0], [1, 7], [1, 0], [0.1, 1.5], [1, 0]]) {
    for (let i = 0; i < seconds * 60; i++) {
      foot = footOf(foot, pace ? { pace, way: 0 } : null, 1 / 60);
      const now = next(1 / 60, foot.pace, pace);
      for (const c of ["idle", ...Object.keys(GROUND)]) assert.ok(Math.abs(now[c] - last[c]) < 0.13, `${c} from ${last[c]} to ${now[c]}`);
      if (last.idle < 1) assert.ok((now.round - last.round + 1.0001) % 1 < 0.05, `from ${last.round} to ${now.round}`);
      moved ||= now.idle === 0;
      last = now;
    }
  }
  assert.ok(moved && last.idle === 1 && Math.abs((last.round % 0.5) - 0.25) < 1e-6, JSON.stringify(last));
});
test("close to the ground people fly slowly, and high up as fast as everywhere", () => {
  assert.equal(airPace(85, 10, 1), 17);
  assert.equal(airPace(85, 10, 6), 34);
  assert.equal(airPace(85, 400, 1), 85);
  assert.equal(airPace(85, 400, 6), 510);
  assert.ok(airPace(85, 100, 1) > 25 && airPace(85, 100, 1) < 45, `${airPace(85, 100, 1)}`);
  assert.equal(airPace(-15, 10, 6), -15);
  assert.equal(airPace(0, 400, 6), 0);
});
