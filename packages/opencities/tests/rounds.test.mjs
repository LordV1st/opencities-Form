import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { COMB, GRIP, ROUND } from "../src/engine/dustcart-shapes.ts";
import { beside, workOf } from "../src/engine/round-crew.ts";
import { cartAt, emptied, MIDDLE, planOf, streetsOf } from "../src/engine/round-plan.ts";
import { liftAt, roundsOf } from "../src/engine/rounds.ts";

// A street to the east with four bins, two on each side, a street to the north that belongs to nobody, and the way back.
const file = { names: ["Example Street", "Other Street"], streets: [[0, 0, 40, 0, 0, 2000, 0], [1, -1, 40, 2000, 0, 0, 1000]], bins: [[0, 0, 500, -520, 1500, -1900]], tours: [[0 * 8 + 3, 1 * 8, 1 * 8 + 4, 0 * 8 + 4]] };
const streets = streetsOf(file), plan = planOf(file, streets, 0);

test("the cart, the bins and the combs have the size of real ones", () => {
  const sizes = { cart: [9.5, 3.5], bin: [0.75, 1.07] };
  for (const [name, model] of Object.entries(ROUND)) for (const detail of [0, 1, 2]) {
    const g = model.shape(detail).build(); g.computeBoundingBox();
    const { min, max } = g.boundingBox, [long, tall] = sizes[name] ?? [];
    assert.ok(g.getAttribute("position").array.every(Number.isFinite), `${name} ${detail}`);
    if (long) assert.ok(Math.abs(max.z - min.z - long) < 0.55, `${name} ${detail} is ${(max.z - min.z).toFixed(2)} m long`);
    if (tall) assert.ok(Math.abs(max.y - tall) < 0.25, `${name} ${detail} is ${max.y.toFixed(2)} m tall`);
  }
  const [far, mid, near] = [0, 1, 2].map((d) => ROUND.cart.shape(d).triangles);
  assert.ok(far < 1000 && mid < 4500 && near < 16_000 && far < mid && mid < near, `${far}, ${mid} and ${near} triangles`);
  assert.ok(GRIP > 0.9 && COMB.back < -4);
});

test("a tour empties every bin, stands still meanwhile, and never jumps", () => {
  assert.equal(plan.bins.length, 4);
  assert.deepEqual([emptied(plan, 0), emptied(plan, plan.long)], [0, 4]);
  // On the right of a street to the east is the south, and the front of a bin looks at the street.
  assert.ok(plan.bins[0].y < -3.9 && Math.abs(plan.bins[0].turn) < 0.3 && plan.bins[1].y > 3.9);
  for (const { halts } of plan.legs) for (const h of halts) for (const j of h.crew.flat()) {
    assert.ok(h.come < j.walk && j.walk < j.pull && j.pull < j.lift && j.lift < j.bring && j.bring < j.end && j.end < h.go);
    assert.ok(Math.abs(cartAt(plan, j.lift).x - cartAt(plan, j.bring).x) < 0.01, "it drives while a bin is in the air");
  }
  let last = cartAt(plan, 0);
  for (let t = 0.25; t < plan.long; t += 0.25) {
    const now = cartAt(plan, t);
    assert.ok([now.x, now.y, now.turn, now.steer].every(Number.isFinite));
    assert.ok(Math.hypot(now.x - last.x, now.y - last.y) < 3.6, `it jumps at ${t} s`);
    last = now;
  }
  assert.ok(Math.hypot(last.x, last.y) < 8, "it ends where it began");
});

test("the crew walks like people, never through each other, and never leaves anything halfway", () => {
  // Three bins on one side, so that both have to use the same side of the cart.
  const beside3 = { ...file, bins: [[0, 0, 500, 530, 560, 1500, -1540, -1580]] }, three = planOf(beside3, streets, 0);
  let halts = 0;
  for (const h of three.legs.flatMap((l) => l.halts)) {
    const cart = beside(cartAt(three, h.come + 1), 0, MIDDLE), last = [null, null];
    halts++;
    for (let t = h.come; t < h.go; t += 0.05) {
      const now = [0, 1].map((who) => workOf(cart, three.bins, h.crew[who], who, t));
      now.forEach((w, who) => {
        if (w && last[who]) assert.ok(Math.hypot(w.at.x - last[who].at.x, w.at.y - last[who].at.y) < 3.3 * 0.05, `someone runs at ${t.toFixed(1)} s`);
        if (w) assert.ok([w.at.x, w.at.y, w.at.turn, w.gone, w.walk, w.lean, w.much].every(Number.isFinite) && w.walk >= 0 && w.walk <= 1);
        last[who] = w;
      });
      if (now[0] && now[1]) assert.ok(Math.hypot(now[0].at.x - now[1].at.x, now[0].at.y - now[1].at.y) > 0.5, `they walk through each other at ${t.toFixed(1)} s`);
    }
    // Before the cart drives on, both are back.
    assert.deepEqual([0, 1].map((who) => workOf(cart, three.bins, h.crew[who], who, h.go)), [null, null]);
  }
  assert.ok(halts >= 2);
});

test("the lift takes a bin up, turns it over and brings it back", () => {
  const [from, top, to] = [0, 0.5, 1].map(liftAt);
  assert.deepEqual([from.turn, from.lid, to.turn, to.lid].map((v) => Math.abs(v) < 1e-9), [true, true, true, true]);
  assert.ok(Math.abs(from.up - COMB.up) < 1e-9 && top.up > 1.9 && top.turn > 2.1 && top.lid > 1.2);
});

/** The drawing part without a browser: only the sign on the dots needs a canvas. */
const shownWith = (still) => {
  const g = new Proxy({}, { get: () => () => {}, set: () => true });
  globalThis.document = { createElement: () => ({ getContext: () => g }) };
  try {
    const bodies = [], scene = new THREE.Scene(), uniforms = { uFar: { value: 5000 }, uNight: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) } };
    const rounds = roundsOf({ sees: { value: 1 }, file, renderer: null, scene, ground: () => 3, decks: [], uniforms, defines: {}, small: false, scale: { value: 1000 }, dense: () => 1, bodies, rest: async () => {}, still, wake: () => {} });
    return { rounds, bodies, scene, step: (dt, distance = 60) => rounds.step(dt, still ? 0 : dt, new THREE.Vector3(0, 40, 30), new THREE.Vector3(), distance, false) };
  } finally { delete globalThis.document; }
};
const wanted = { file, colors: ["#ff0000"], run: [0], bin: "#4a5058" };

test("the tours run by the clock of the page, as fast as in life close by and faster from above", async (t) => {
  // Every look at the clock is a tenth of a second later, so the tours are laid in many pieces.
  let ms = 0; t.mock.method(performance, "now", () => (ms += 100));
  const { rounds, bodies, step, scene } = shownWith(false);
  const laid = rounds.show(wanted); step(0.05);
  assert.equal(rounds.status(), null, "nothing shows until all of it is there");
  await laid; rounds.set({ play: true });
  for (let i = 0; i < 20; i++) step(0.05);
  assert.ok(Math.abs(rounds.status().at - 1) < 0.01 && rounds.status().pace === 1);
  assert.ok(bodies.length === 4, "cars know where the cart is");
  step(0.05, 5000);
  assert.ok(Math.abs(rounds.status().pace - plan.long / 90) < 0.01);
  assert.equal(bodies.length, plan.long / 90 > 2 ? 0 : 4);
  // Someone joins right before the next halt, on the street they ask for.
  const at = rounds.meets(0, "Example Street"), { come } = plan.legs[0].halts[0];
  assert.ok(at < come && at > come - 7 && Math.abs(rounds.cart(0, at).z) < 8);
  assert.deepEqual([rounds.meets(1), rounds.cart(1)], [null, null], "that cart isn't out");
  // Another choice wins over one that is still being laid.
  const late = rounds.show({ ...wanted, colors: ["#00ff00"] }); await rounds.show({ ...wanted, bin: "#f5c518" }); await late;
  assert.ok(rounds.status().at > 0, "the same tours go on");
  rounds.set({ at: 1e9 }); step(0.05);
  assert.deepEqual([rounds.status().at, rounds.status().carts[0].emptied, rounds.status().playing], [plan.long, 4, false]);
  rounds.show(null);
  let last = true; for (let i = 0; i < 20 && last; i++) last = step(0.05);
  assert.equal(last, false, "nothing is left to draw");
  rounds.dispose(); assert.equal(scene.children.length, 0);
});

test("nothing moves by itself for people who prefer less motion", async () => {
  const { rounds, step } = shownWith(true);
  await rounds.show(wanted); rounds.set({ play: true }); step(0.05);
  assert.deepEqual([rounds.status().at, rounds.status().playing], [0, false]);
  rounds.set({ at: plan.long / 2 }); step(0);
  assert.ok(rounds.status().at === plan.long / 2);
});
