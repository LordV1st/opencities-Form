import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { checkBumps } from "../src/check.mjs";
import { bumpsOf } from "../src/engine/explore/bumps.ts";
import { groundUnder, spotBefore } from "../src/engine/explore/rc/ground.ts";
import { BUILD, physicsOf } from "../src/engine/explore/rc/physics.ts";
import { lookOf } from "../src/engine/explore/rc/shapes.ts";
import { thingsOf } from "../src/engine/explore/things.ts";

const OELDE = new URL("../../../places/de/oelde/", import.meta.url), read = (name) => JSON.parse(readFileSync(new URL(name, OELDE), "utf8"));
const on = (floor, hard = () => true) => groundUnder(floor, hard), flat = on(() => 5), FRAME = 1 / 60;
/** A car that has come to rest on some ground, looking south. */
const parked = (ground, y = 5) => { const car = physicsOf(ground); car.put(0, y, 0, 0); for (let i = 0; i < 120; i++) car.step(FRAME, 0, 0, true); return car; };
const drive = (car, seconds, gas, steer = 0, each = () => {}) => { for (let i = 0; i < seconds / FRAME; i++) { car.step(FRAME, gas, steer); each(); } };
/** Which way it looks, from 0 for south, growing toward the east. */
const facing = (car) => Math.atan2(car.ahead.x, car.ahead.z);

test("it rests on its four springs and stays where it is", () => {
  const car = parked(flat), { x, z } = car.at;
  assert.ok(Math.abs(car.at.y - 5 - BUILD.middle) < 0.003, `its middle is ${car.at.y - 5} m over the ground`);
  assert.equal(car.touching, 4);
  assert.ok(Math.abs(car.wheels.reduce((n, w) => n + w.load, 0) - BUILD.weight * 9.81) < 1, "the springs carry what it weighs");
  drive(car, 3, 0);
  assert.ok(Math.hypot(car.at.x - x, car.at.z - z) < 0.01 && car.up.y > 0.9999);
});

test("it drives forward, brakes, backs up and turns the way it is steered", () => {
  const car = parked(flat);
  drive(car, 6, 1);
  const top = car.pace();
  assert.ok(top > 9 && top <= BUILD.top, `it reaches ${top} m/s`);
  const { z } = car.at;
  while (car.pace() > 0.1) car.step(FRAME, -1, 0);
  assert.ok(car.at.z - z > 3 && car.at.z - z < 12 && car.up.y > 0.95, `it stops within ${car.at.z - z} m and doesn't tip over`);
  drive(car, 2, -1);
  assert.ok(car.pace() < -2, "and then it drives back");
  // It looks south, so its right is west.
  for (const [steer, side] of [[1, -1], [-1, 1]]) { const c = parked(flat); drive(c, 0.8, 0.3, steer); assert.ok(c.at.x * side > 0.2 && facing(c) * side > 0.2, `steer ${steer}`); }
});

test("grass holds less than asphalt, and slows down more", () => {
  const [hard, loose] = [true, false].map((is) => { const c = parked(on(() => 5, () => is)); drive(c, 1, 1); const fast = c.pace(); drive(c, 2, 0); return { fast, after: c.pace() }; });
  assert.ok(hard.fast > loose.fast + 0.3, `${hard.fast} and ${loose.fast} m/s after a second`);
  assert.ok(hard.after / hard.fast > loose.after / loose.fast);
});

test("it climbs a bank and leans with the ground", () => {
  const car = parked(on((x, y, z) => 5 + z * 0.5));
  assert.ok(Math.abs(Math.atan2(car.ahead.y, car.ahead.z) - Math.atan(0.5)) < 0.08, "its nose points up the slope");
  const { z } = car.at;
  assert.ok(Math.abs(z) < 0.05, "it waits there while its wheels are held");
  drive(car, 2, 1);
  assert.ok(car.at.z - z > 2 && car.up.y > 0.8, `up 27 degrees, ${car.at.z - z} m in 2 seconds`);
  const back = parked(on((x, y, z) => 5 + z * 0.5));
  drive(back, 2, 0);
  assert.ok(back.at.z < -0.5, "and rolls down again when nobody gives gas");
});

test("it flies over an edge, lands on its wheels and presses its springs", () => {
  const car = parked(on((x, y, z) => (z < 4 ? 5 : 4.6)));
  let flew = 0, pressed = 0;
  drive(car, 2.5, 0.6, 0, () => { flew += Number(!car.touching); pressed = Math.max(pressed, car.wheels[0].pressed); });
  assert.ok(flew * FRAME > 0.1, `in the air for ${(flew * FRAME).toFixed(2)} s`);
  assert.ok(pressed > parked(flat).wheels[0].pressed * 1.5 && car.up.y > 0.9, "a landing presses the springs");
});

test("in the air, gas lifts its nose and the brake lowers it", () => {
  const nose = (gas) => { const car = physicsOf(on(() => -100)); car.put(0, 0, 0, 0); car.at.y = 0; for (const w of car.wheels) w.speed = 5 / BUILD.wheel; drive(car, 0.4, gas); return car.ahead.y; };
  assert.ok(nose(1) > 0.02 && nose(-1) < -0.02, `${nose(1)} and ${nose(-1)}`);
});

test("on its roof it says so once it rests, and it can be put back on its wheels", () => {
  const car = parked(flat);
  car.turn.set(0, 0, 1, 0); car.at.y = 5.3; car.speed.set(1, 0, 2);
  drive(car, 4, 1);
  assert.ok(car.up.y < 0 && car.lies(), "its wheels turn in the air and move nothing");
  car.put(car.at.x, car.at.y, car.at.z, 1);
  drive(car, 1, 0);
  assert.ok(car.up.y > 0.999 && !car.lies() && Math.abs(facing(car) - 1) < 0.02);
});

test("something solid pushes it back and turns it when it was hit at a corner", () => {
  const car = parked(flat); car.speed.set(0, 0, 4);
  car.knock(0.1, 0.2, 0, -1, 0.02);
  assert.ok(car.speed.z < 0.5, "it no longer drives into it");
  drive(car, 0.1, 0);
  assert.ok(Math.abs(facing(car)) > 0.01, "and turns away");
});

test("the same drive ends at the same spot with few pictures a second and with many", () => {
  const end = (fps) => { const c = parked(flat); for (let i = 0; i < 2 * fps; i++) c.step(1 / fps, 0.4, i < fps ? 0 : 0.4); return c.at.clone(); };
  const [slow, usual, fast] = [20, 60, 120].map(end);
  assert.ok(slow.distanceTo(usual) < 0.25 && fast.distanceTo(usual) < 0.05, `${slow.distanceTo(usual)} and ${fast.distanceTo(usual)} m apart`);
});

test("a lap on the pump track in Oelde stays on the asphalt and on its wheels", () => {
  const file = read("bumps.json"), park = read("../../../site/scripts/art/oelde-pump.json");
  // The painted line that is the second longest, from park meters to the map's.
  const long = (l) => l.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0), line = park.lines.map((l) => l.at.map(([x, y]) => [x + 1100, y + 400])).sort((a, b) => long(b) - long(a))[1];
  for (const coarse of [false, true]) {
    const bumps = bumpsOf(file, coarse), ground = groundUnder((x, y, z) => Math.max(20, bumps.high(x, z)), (x, z) => bumps.hard(x, z) ?? false, bumps.size), car = physicsOf(ground), want = 4;
    car.put(line[0][0], 23, line[0][1], Math.atan2(line[1][0] - line[0][0], line[1][1] - line[0][1]));
    let i = 1, steepest = 1, frames = 0;
    for (; frames < 1800 && i < line.length - 1; frames++) {
      while (i < line.length - 1 && Math.hypot(line[i][0] - car.at.x, line[i][1] - car.at.z) < 0.7 + 0.12 * car.pace()) i++;
      const off = Math.atan2(line[i][0] - car.at.x, line[i][1] - car.at.z) - facing(car);
      car.step(FRAME, (want - car.pace()) * 0.8 + want / BUILD.top, -Math.atan2(Math.sin(off), Math.cos(off)) * 2.2);
      steepest = Math.min(steepest, car.up.y);
    }
    assert.ok(i === line.length - 1 && steepest > 0.6 && car.sound(), `${coarse ? "coarse" : "fine"}: came to ${i} of ${line.length - 1} in ${(frames * FRAME).toFixed(0)} s`);
  }
});

test("the finer ground is flat between its spots, and says where it knows nothing", () => {
  const row = (south, ...heights) => [4, south, ...heights.map(([cm, hard], i) => cm * 2 + hard - (i ? heights[i - 1][0] * 2 + heights[i - 1][1] : 0))], b = bumpsOf({ source: "", license: "", step: 0.5, rows: [row(2, [100, 1], [140, 1], [100, 0]), row(3, [100, 1], [100, 0], [180, 0])] });
  assert.equal(b.high(2, 1), 1); assert.equal(b.high(2.5, 1), 1.4);
  assert.ok(Math.abs(b.high(2.25, 1) - 1.2) < 1e-9 && Math.abs(b.high(2.75, 1.25) - (1 + 1) / 2) < 1e-9, "along the slanted edge between two triangles");
  assert.equal(b.high(5, 1), -Infinity); assert.equal(b.hard(5, 1), undefined);
  assert.equal(b.hard(2, 1), true); assert.equal(b.hard(3, 1), false);
  assert.equal(bumpsOf({ source: "", license: "", step: 0.5, rows: [row(2, [100, 1], [140, 1], [100, 1])] }, true).size, 1);
});

test("spots of the ground are asked for only once, and again after a bridge", () => {
  let asked = 0;
  const ground = groundUnder((x, y) => (asked++, y > 8 ? 9 : 5), () => true);
  assert.equal(ground.under(0.1, 5, 0.1).high, 5);
  const once = asked;
  ground.under(0.11, 5.1, 0.12); assert.equal(asked, once);
  assert.equal(ground.under(0.1, 9.2, 0.1).high, 9);
});

test("it is put down in front of someone, but never behind a wall", () => {
  // A long wall, 20 cm thick, whose near side is 60 cm south of whoever stands at 0, and one more at their back.
  const walls = (list) => ({ floor: () => 5, push(p, radius) { let hit = false; for (const z of list) if (Math.abs(p.z - z) < radius + 0.1) { p.z = z + (p.z < z ? -1 : 1) * (radius + 0.1); hit = true; } return hit; } });
  const down = (list) => spotBefore(walls(list), { x: 0, y: 5, z: 0 }, 0);
  const free = down([]), one = down([0.7]), two = down([0.7, -0.7]);
  assert.ok(Math.abs(free.z - 1.3) < 0.1 && Math.abs(free.x) < 0.01, `${free.x}, ${free.z}`);
  for (const p of [one, two]) assert.ok(p.z < 0.6 && Math.hypot(p.x, p.z) > 0.9, `${p.x}, ${p.z}`);
  assert.ok(two.z > -0.6);
});

test("the check finds what is wrong with bumps.json", () => {
  const good = read("bumps.json"), place = { reach: 7600, sources: [{ name: good.source, license: good.license }] }, bad = (change) => checkBumps({ ...good, ...change }, place).length;
  assert.deepEqual(checkBumps(good, place), []);
  assert.ok(bad({ step: 5 }) && bad({ rows: [] }) && bad({ rows: [[1, 2]] }) && bad({ rows: [[1, 2, 3.5]] }));
  assert.ok(bad({ rows: [[0, 0, 10, 900]] }), "a cliff");
  assert.ok(bad({ rows: [[0, 0, 10, 2], [1, 0, 12]] }), "a spot that comes twice");
  assert.ok(bad({ rows: [[1e6, 0, 10]] }), "off the map");
  assert.ok(checkBumps(good, { reach: 7600, sources: [] }).length, "its source isn't in place.json");
});

test("the model has wheels that follow the springs, and is light", () => {
  const look = lookOf(null), wheels = parked(flat).wheels;
  look.move(wheels, 0.3); look.group.updateMatrixWorld(true);
  let triangles = 0, draws = 0;
  look.group.traverse((o) => { if (!o.isMesh) return; draws++; triangles += ((o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1); });
  assert.ok(triangles < 20_000 && draws <= 8, `${triangles} triangles in ${draws} draws`);
  look.dispose();
});

test("the view from behind it stops at a hedge, and passes what is thin or low", () => {
  const things = thingsOf(() => 5, { edge: () => 1 }), from = { x: 0, y: 5.2, z: 0 }, back = { x: 0.8, y: 0.6, z: 0 };
  assert.equal(things.behind(from, back, 2), 2);
  things.fix([{ x: 1.2, z: 0, r: 0.4, tall: 2 }]);
  const room = things.behind(from, back, 2);
  assert.ok(room > 0.7 && room * back.x < 0.8, `it ends ${room * back.x} m away, in front of leaves that begin at 0.8 m`);
  assert.equal(things.behind(from, { ...back, x: -0.8 }, 2), 2, "a hedge in front of it is no reason to come closer");
  // Beside a trunk, its middle is closer than the round ends that bump into things.
  things.fix([{ x: 0, z: 0.284, r: 0.2, tall: 9 }]);
  assert.equal(things.behind(from, back, 2), 2, "a trunk right beside it is not behind it");
  assert.equal(things.behind(from, { x: 0, y: 0.6, z: 0.8 }, 2), 0.15, "and one right behind it leaves the view a direction");
  // It is above a bench there, and a lamp only passes by.
  things.fix([{ x: 1.2, z: 0, r: 0.4, tall: 0.5 }, { x: -1, z: 0, r: 0.09, tall: 5 }]);
  assert.equal(things.behind(from, back, 2), 2);
  assert.equal(things.behind(from, { ...back, x: -0.8 }, 2), 2);
});
