import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { checkSports } from "../src/check.mjs";
import { bodyOf, holdOf, NUMBERS } from "../src/engine/people-pose.ts";
import { FIGURES } from "../src/engine/people/athletes.ts";
import * as sports from "../src/engine/people/sports.ts";
import { athleteAt, BALL, ballAt, comeBy, laid, legsOf, movesOf } from "../src/engine/sports-plan.ts";

const [file, place] = ["sports", "place"].map((name) => JSON.parse(readFileSync(new URL(`../../../places/de/oelde/${name}.json`, import.meta.url), "utf8"))), moves = movesOf(sports), FEET = [18, 22], TOES = [19, 23];
const far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), bodies = Object.fromEntries(FIGURES.map((f) => [f.name, bodyOf(f)]));
/** Where the joints of someone are at a second, in the scene's meters. */
const jointsAt = (place, session, person, clock) => {
  const body = bodies[person.who], { x, z, turn, held, move } = athleteAt(laid(place, [0, 0]).steps(person, session.takes), session.takes, clock, moves, { body, ...person }), c = Math.cos(turn), s = Math.sin(turn);
  return { move, spots: holdOf(body, held(), new Float32Array(NUMBERS)).map(([a, b, d]) => [x + (a * c + d * s) * person.size, b * person.size, z + (d * c - a * s) * person.size]) };
};

test("every movement can be read, and puts someone's soles on the ground", () => {
  for (const [name, { long, loops }] of Object.entries(sports.MOVES)) for (const body of [bodies.ben, bodies.nele]) {
    for (let i = 0; i <= 20; i++) {
      const held = moves.at(name, (i / 20) * long, legsOf(body)), out = new Float32Array(NUMBERS), spots = holdOf(body, held, out);
      assert.ok(out.every(Number.isFinite) && held.low >= 0 && held.low < 0.3, name);
      assert.ok(Math.min(...FEET.map((j) => spots[j][1])) < 0.35, `${name}: no foot is near the ground`);
      assert.ok(spots[5][1] > spots[0][1] + 0.25, `${name}: the head is over the hips`);
    }
    // Whatever repeats goes on without a jump.
    if (loops) assert.ok(far(holdOf(body, moves.at(name, long - 1e-3, 0.8), new Float32Array(NUMBERS))[9], holdOf(body, moves.at(name, 0, 0.8), new Float32Array(NUMBERS))[9]) < 0.02, `${name} jumps when it starts over`);
  }
});

test("someone starts and stops softly on a way, and arrives when they should", () => {
  assert.deepEqual([comeBy(10, 5, 0, false), comeBy(10, 5, 5, false)], [[0, 0], [10, 0]]);
  assert.deepEqual(comeBy(10, 5, 2.5, false).map((v) => Math.round(v * 1e6) / 1e6), [5, 1]);
  for (let t = 0.05, was = 0; t <= 5; t += 0.05) { const [gone] = comeBy(10, 5, t, false); assert.ok(gone > was && gone - was < 0.13); was = gone; }
  assert.deepEqual(comeBy(10, 5, 7.5, true), [15, 1]);
});

test("nobody on the pitch in Lette jumps, slides far or runs into someone else", () => {
  for (const place of file.places) {
    const steps = 1 / 20, all = [];
    // Nor does anyone where a round starts over, however long it takes.
    for (const session of place.sessions) for (const [i, person] of session.people.entries()) { const at = person.does[0].from, [a, b] = [-1e-3, 1e-3].map((d) => jointsAt(place, session, person, at + d).spots); assert.ok(Math.max(...a.map((v, j) => far(v, b[j]))) < 0.05, `${session.id}, person ${i + 1} jumps when the round starts over`); }
    for (const session of place.sessions) for (const [i, person] of session.people.entries()) {
      let was = jointsAt(place, session, person, 0).spots;
      const long = Math.min(session.takes, 30);
      for (let t = steps; t <= long + 1e-6; t += steps) {
        const { spots, move } = jointsAt(place, session, person, t), hips = far(spots[0], was[0]) / steps, foot = Math.max(...FEET.map((j) => far(spots[j], was[j]))) / steps;
        assert.ok(hips < 5, `${session.id}, person ${i + 1}: the hips move at ${hips.toFixed(1)} m/s at ${t.toFixed(2)} s (${move})`);
        assert.ok(foot < 16, `${session.id}, person ${i + 1}: a foot moves at ${foot.toFixed(1)} m/s at ${t.toFixed(2)} s (${move})`);
        was = spots;
        (all[Math.round(t / steps)] ??= []).push([`${session.id} ${i + 1}`, spots[0]]);
      }
    }
    for (const now of all.filter(Boolean)) for (const [i, [a, at]] of now.entries()) for (const [b, other] of now.slice(0, i)) assert.ok(far(at, other) > 0.6, `${a} and ${b} meet`);
  }
});

test("a foot that is down stays where it is while someone runs or dribbles", () => {
  for (const [name, { long, speed }] of Object.entries(sports.MOVES)) if (speed) for (const body of [bodies.lea, bodies.ben, bodies.nele]) {
    const legs = legsOf(body), step = 1 / 60, at = (t) => { const spots = holdOf(body, moves.at(name, t, legs), new Float32Array(NUMBERS)); return TOES.map((j) => [spots[j][1], spots[j][2] + speed * legs * t]); };
    let down = 0;
    for (let t = step; t < long; t += step) {
      const [was, now] = [at(t - step), at(t)];
      for (const i of [0, 1]) if (Math.max(was[i][0], now[i][0]) < body.joints[TOES[i]][1] + 0.003) { down++; assert.ok(Math.abs(now[i][1] - was[i][1]) / step < 0.5, `${name}: a foot slides at ${(Math.abs(now[i][1] - was[i][1]) / step).toFixed(2)} m/s at ${t.toFixed(2)} s`); }
    }
    assert.ok(down * step > long * 0.15, `${name}: the feet are hardly ever down`);
  }
});

test("a ball that changes its way does so at somebody's foot or thigh", () => {
  for (const place of file.places) for (const session of place.sessions) for (const [b, list] of (session.balls ?? []).entries()) {
    const { onMap } = laid(place, [0, 0]), moments = list.slice(0, -1).map(([t, x, y, high]) => { const [a, c] = onMap(x, y); return [t, a, high + BALL, c]; }), way = (a, c) => { const long = c[0] - a[0] + (c[0] < a[0] ? session.takes : 0); return [1, 2, 3].map((i) => (c[i] - a[i]) / long); };
    let touched = 0;
    moments.forEach((now, i) => {
      const before = way(moments.at(i - 1), now), after = way(now, moments[(i + 1) % moments.length]);
      // A ball that falls gets faster by itself, but only down.
      if (Math.hypot(after[0] - before[0], after[2] - before[2]) < 3.5 && after[1] - before[1] < 2.5) return;
      touched++;
      const near = Math.min(...session.people.flatMap((p) => { const { spots } = jointsAt(place, session, p, now[0]); return [...FEET, ...TOES, 17, 21].map((j) => far(spots[j], now.slice(1))); }));
      assert.ok(near < 0.33, `${session.id}: ball ${b + 1} turns ${near.toFixed(2)} m away from everybody at ${now[0]} s`);
    });
    assert.ok(touched > 1, `${session.id}: nobody touches ball ${b + 1}`);
  }
});

test("the check says what is wrong with a plan", () => {
  assert.deepEqual(checkSports(file, place), []);
  assert.match(checkSports(file, { sources: [] }).join(), /credit it/);
  const broken = (change) => { const copy = structuredClone(file); change(copy.places[0].sessions[1]); return checkSports(copy, place).join(); };
  assert.match(broken((s) => { s.people[0].who = "nobody"; }), /figure that doesn't exist/);
  assert.match(broken((s) => { s.people[0].does[1].move = "fly"; }), /movement that doesn't exist: fly/);
  assert.match(broken((s) => { delete s.people[0].does[0].at; }), /"at" which there is the movement shot/);
  assert.match(broken((s) => { s.people[0].does.reverse(); }), /in the order/);
  assert.match(broken((s) => { s.people[0].does = [s.people[0].does[1]]; }), /ends where it starts/);
  assert.match(broken((s) => { s.balls[0].pop(); }), /ball 1 needs moments/);
});
