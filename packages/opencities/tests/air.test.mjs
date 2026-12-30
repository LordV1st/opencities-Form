import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { effectsOf, rotorPace } from "../src/engine/air.ts";
import { shareOf } from "../src/engine/heaven.ts";
import { buildLight } from "../src/engine/light.ts";
import { turbinesOf } from "../src/engine/turbines.ts";

const near = (a, b, far = 1e-6) => assert.ok(Math.abs(a - b) <= far, `${a} is not ${b}`);

test("rain and snow by name look as they always did", () => {
  const rain = effectsOf("rain"), snow = effectsOf("snow"), none = effectsOf(null);
  assert.deepEqual([rain.storm, rain.plain, rain.streaks, rain.snow, rain.glow], [1, 1, 0.4, 0, 0]);
  assert.deepEqual([snow.storm, snow.snow, snow.flakes, snow.wet], [1, 1, 0.95, 0]);
  for (const e of [rain, snow, none]) { assert.equal(e.clouds, null); assert.equal(e.wind, null); assert.equal(e.clear, 1); assert.equal(e.sway, 1); }
  assert.equal(none.storm, 0);
});

test("the sun hides behind the clouds that there are", () => {
  const storm = (clouds) => effectsOf({ clouds }).storm;
  assert.equal(storm(0), 0); assert.equal(storm(0.5), 0);
  assert.ok(storm(0.88) > 0.3 && storm(0.88) < storm(1));
  assert.ok(effectsOf({ clouds: 1, rain: 1 }).storm > storm(1), "rain falls from thicker clouds");
  assert.equal(effectsOf({}).clouds, null, "without a reading the sky stays as usual");
  assert.ok(effectsOf({ rain: 1 }).clouds === 1, "but it never rains from a blue sky");
  assert.equal(effectsOf({ clouds: 7 }).clouds, 1);
});

test("shadows fade under real clouds, and stay as they were in weather chosen by name", () => {
  const under = (weather) => { const light = buildLight(), { soft } = effectsOf(weather); for (let i = 0; i < 40; i++) light.settle(0.3, 0, () => {}, 0, soft); return light.uniforms.uDark.value; };
  const usual = under(null);
  for (const w of ["rain", "snow", { clouds: 0.4 }]) near(under(w), usual, 1e-4);
  assert.ok(under({ clouds: 0.85 }) < usual && under({ clouds: 0.85 }) > under({ clouds: 1 }));
  assert.ok(under({ clouds: 1 }) < usual * 0.2 && under({ clouds: 1, rain: 9 }) < usual * 0.2 && under({ sight: 200 }) < usual * 0.2);
});

test("heavy rain is denser, darker and wetter than a drizzle, and snow only lies when someone says so", () => {
  const drizzle = effectsOf({ clouds: 1, rain: 0.3 }), pour = effectsOf({ clouds: 1, rain: 12 }), dry = effectsOf({ clouds: 1 });
  for (const what of ["share", "streaks", "wet"]) assert.ok(pour[what] > drizzle[what] && drizzle[what] > 0, what);
  assert.ok(dry.glow > drizzle.glow && drizzle.glow > pour.glow && pour.glow >= 0);
  assert.deepEqual([dry.streaks, dry.flakes, dry.wet, dry.snow], [0, 0, 0, 0]);
  assert.equal(effectsOf({ snow: 1 }).snow, 0); assert.equal(effectsOf({ snow: 1, white: true }).snow, 1);
  assert.ok(effectsOf({ sight: 300 }).clear < effectsOf({ sight: 3000 }).clear && effectsOf({ sight: 20_000 }).clear === 1);
});

test("the wind blows away from where it comes from", () => {
  // +x is east and +z south.
  const [east, south] = effectsOf({ wind: { from: 270, speed: 5 } }).wind;
  near(east, 5); near(south, 0);
  const [e, s] = effectsOf({ wind: { from: 0, speed: 5 } }).wind;
  near(e, 0); near(s, 5);
  const gale = effectsOf({ rain: 5, snow: 5, wind: { from: 225, speed: 30 } });
  assert.ok(Math.hypot(...gale.rainLean) <= 1.41 && Math.hypot(...gale.snowLean) <= 1.41, "nothing falls level");
  assert.ok(gale.rainLean[0] > 0 && gale.rainLean[1] < 0, "it drifts to the northeast");
  assert.ok(effectsOf({ wind: { from: 0, speed: 1 } }).sway < 1 && gale.sway > 1.5);
});

test("only strong gusts bend the trees, and the way the wind blows", () => {
  const bow = (gusts, from = 225) => effectsOf({ wind: { from, speed: 8, gusts } }).bow, much = (gusts) => Math.hypot(...bow(gusts));
  assert.deepEqual(effectsOf(null).bow, [0, 0]); assert.equal(much(undefined), 0); assert.equal(much(10), 0);
  [12, 15, 20, 25, 29].map(much).reduce((a, b) => { assert.ok(b > a && b <= 1.000001, `${b} after ${a}`); return b; });
  near(much(60), 1); assert.ok(bow(29)[0] > 0.7 && bow(29)[1] < -0.7, "to the northeast");
  near(bow(29, 270)[0], 1); near(bow(29, 270)[1], 0);
});

test("more cloud cover makes more clouds", () => {
  assert.equal(shareOf(null, false), 0.38); assert.equal(shareOf(null, true), 0.26); assert.equal(shareOf(0, false), 0);
  const eighths = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => shareOf(n / 8, false));
  eighths.reduce((a, b) => { assert.ok(b > a, `${b} after ${a}`); return b; });
  near(shareOf(0.5, false), 0.375); assert.ok(eighths.at(-1) <= 0.78);
});

test("gray clouds light the shade, and only then", () => {
  const plain = buildLight(), gray = buildLight();
  plain.settle(1, 0, () => {}); gray.settle(1, 0.86, () => {}, 0.86);
  assert.ok(gray.uniforms.uShade.value.x > plain.uniforms.uShade.value.x * 1.1);
  gray.settle(1, 0, () => {});
  assert.deepEqual(gray.uniforms.uShade.value.toArray(), plain.uniforms.uShade.value.toArray());
});

test("rotors stand in a calm and in a storm, and turn faster in between", () => {
  assert.equal(rotorPace(1, 120), 0); assert.equal(rotorPace(22, 120), 0);
  const paces = [2, 4, 6, 8].map((speed) => rotorPace(speed, 120));
  paces.reduce((a, b) => { assert.ok(b >= a && a > 0); return b; });
  assert.ok(rotorPace(2, 160) > 0 && rotorPace(2, 40) === 0, "it blows harder higher up");
});

const stand = (still = false) => {
  const file = { asked: "2026-12-27", turbines: [{ id: "SEE1", at: [51.8, 8.1], hub: 120, rotor: 100, kw: 2000, model: "", since: "2010-01-01" }] };
  return turbinesOf({ file, ground: () => 0, scene: new THREE.Scene(), uniforms: { uSun: { value: new THREE.Vector3(0, 1, 0) }, uNight: { value: 0 } }, scale: { value: 900 }, dense: () => 1, spot: () => [0, 0], still, wake() {} });
};
const from = (degrees, speed) => effectsOf({ wind: { from: degrees, speed } }).wind;

test("turbines face the wind that was measured, and turn there slowly while people watch", () => {
  const t = stand();
  near(t.facing, 240, 1e-6);
  t.blow(from(10, 6)); near(t.facing, 10, 1e-6);
  t.step(0.05);
  t.blow(from(350, 6)); near(t.facing, 10, 1e-6);
  t.step(1); assert.ok(t.facing < 10 && t.facing > 0, `${t.facing}: over north and not all the way around`);
  for (let i = 0; i < 10; i++) t.step(1);
  near(t.facing, 350, 1e-6);
  t.blow(from(90, 0)); for (let i = 0; i < 30; i++) t.step(1);
  near(t.facing, 350, 1e-6);
  t.blow(null); for (let i = 0; i < 30; i++) t.step(1);
  near(t.facing, 240, 1e-6);
  t.dispose();
  const calm = stand(true); calm.step(0.05); calm.blow(from(90, 6)); near(calm.facing, 90, 1e-6); calm.dispose();
});

test("rotors stop when the wind does", () => {
  const t = stand(), turned = () => { const before = t.status()[0].angle; t.step(0.05); return t.status()[0].angle - before; }, usual = turned();
  assert.ok(usual > 0);
  t.blow(from(240, 0.5)); assert.equal(turned(), 0);
  t.blow(from(240, 9)); assert.ok(turned() > usual);
  t.dispose();
});
