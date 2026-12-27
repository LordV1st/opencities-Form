import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { checkParkedCars } from "../src/check.mjs";
import { clearedOf, PARKED, parkedCarsOf, parkedOf } from "../src/engine/parked-cars.ts";
import { parkingOf } from "../src/engine/parking.ts";

const about = { reach: 6000, sources: [{ name: "Photos", license: "CC0-1.0" }] };
/** Two cars side by side, 10 m east of the middle, that look north, and one far away on a coarse photo. */
const file = (cars = [[1, 100, 0, 0, 100, 0, 0, 20], [6, 25, 0, 180, 100, 1, 0, 34], [1, 40000, 0, 90, 100, 0, 0, 20, 1]]) => ({ source: "Photos", license: "CC0-1.0", read: "2026-12-27", paints: ["#e9eae8", "#8e1518"], grounds: ["#aaa79f"], cars });
const light = () => ({ uNight: { value: 0 }, uFar: { value: 5000 } });
const cityOf = (cars, ground = () => 0) => parkedCarsOf({ file: file(cars), ground, scene: new THREE.Scene(), uniforms: light(), defines: {}, scale: { value: 900 }, small: false });
/** Someone at a spot who looks at another. */
const eyeAt = (at, to) => { const c = new THREE.PerspectiveCamera(45, 1.6); c.position.set(...at); c.lookAt(...to); c.updateMatrixWorld(); return c; };
const drawn = (city) => city.drawn().flat().reduce((a, b) => a + b, 0);

test("each car's spot is counted from the one before it", () => {
  assert.deepEqual(parkedOf(file()).map((c) => [c.x, c.z, PARKED[c.kind], c.coarse]), [[10, -0, "compact", false], [12.5, -0, "van", false], [4012.5, -0, "compact", true]]);
});

test("a car looks where its nose points", () => {
  // North is -z, and a shape looks toward +z before it turns.
  for (const [way, x, z] of [[0, 0, -1], [90, 1, 0], [180, 0, 1], [270, -1, 0]]) {
    const [{ turn }] = parkedOf(file([[1, 0, 0, way, 100, 0, 0, 0]]));
    assert.ok(Math.hypot(Math.sin(turn) - x, Math.cos(turn) - z) < 1e-9, `${way} degrees`);
  }
});

test("only cars near the eye are drawn, and the closest get the most detail", () => {
  const city = cityOf();
  let more = true;
  for (let i = 0; i < 12 && more; i++) more = city.step(eyeAt([11, 2, 6], [11, 0, 0]));
  assert.equal(more, false, "every shape is there after a few pictures");
  assert.equal(drawn(city), 2);
  assert.equal(city.drawn()[1][0], 1, "the car beside the eye has its full shape");
  assert.equal(city.step(eyeAt([11, 2, 6.1], [11, 0, 0])), false, "a small step changes nothing");
  city.step(eyeAt([4000, 60, 0], [4012, 0, 0]));
  assert.equal(drawn(city), 1);
  city.step(eyeAt([4000, 60, 0], [3000, 60, 0]));
  assert.equal(drawn(city), 0, "nothing is drawn behind the eye");
  city.dispose();
});

test("a full lot has only a few cars in full detail", () => {
  const cars = Array.from({ length: 600 }, (_, i) => [i % 7, i ? (i % 30 ? 25 : -725) : 0, i && i % 30 === 0 ? 60 : 0, 0, 100, 0, 0, 0]), city = cityOf(cars), eye = eyeAt([36, 40, 30], [36, 0, -40]);
  for (let i = 0; i < 40 && city.step(eye); i++);
  const [full, close, plain, least] = [0, 1, 2, 3].map((level) => city.drawn().reduce((a, kind) => a + kind[level], 0));
  assert.ok(full + close <= 90 && full + close + plain <= 700 && full + close + plain + least > 400, `${full}, ${close}, ${plain} and ${least}`);
  city.dispose();
});

test("a car stands on its slope", () => {
  const city = cityOf([[1, 0, 0, 0, 100, 0, 0, 0]], (x, z) => -z * 0.1), pose = new THREE.Matrix4(), way = new THREE.Vector3();
  const scene = new THREE.Scene(), two = parkedCarsOf({ file: file([[1, 0, 0, 0, 100, 0, 0, 0]]), ground: (x, z) => -z * 0.1, scene, uniforms: light(), defines: {}, scale: { value: 900 }, small: false });
  two.step(eyeAt([0, 30, 30], [0, 0, 0]));
  scene.traverse((o) => { if (o.isInstancedMesh && o.count && o.geometry.getAttribute("aTint")) o.getMatrixAt(0, pose); });
  way.set(0, 0, 1).transformDirection(pose);
  assert.ok(Math.abs(way.y / -way.z - 0.1) < 0.002, `it climbs ${(way.y / -way.z).toFixed(3)} toward its nose`);
  for (const c of [city, two]) c.dispose();
});

test("people bump into a car that is close", () => {
  const [car, ...rest] = cityOf().blocks(8, 0);
  assert.equal(rest.length, 1);
  assert.deepEqual([car.x, Math.round(car.long * 200) / 100, Math.round(car.cos)], [10, 4.28, -1]);
  assert.deepEqual(cityOf().blocks(500, 0), []);
});

/** Notes what is painted, and with which color and mode. */
const pen = () => { const done = [], g = { globalAlpha: 1, globalCompositeOperation: "source-over", fillStyle: "", save() {}, restore() {}, beginPath() { g.at = []; }, moveTo(x, y) { g.at.push([x, y]); }, lineTo(x, y) { g.at.push([x, y]); }, closePath() {}, fill() { done.push({ mode: g.globalCompositeOperation, color: g.fillStyle, at: g.at }); }, stroke() { done.push({ mode: "line", at: g.at }); }, setLineDash() {} }; return { g, done }; };

test("the photographed car and its shadow leave the ground", () => {
  const { g, done } = pen(), clear = clearedOf(file([[1, 100, -100, 0, 100, 0, 0, 20]]));
  assert.equal(clear(g, { west: 0, north: 0, size: 0.1 }, 512), true);
  const reach = (mode) => { const y = done.filter((d) => d.mode === mode).flatMap((d) => d.at.map((p) => p[1] / 10)); return [Math.min(...y), Math.max(...y)]; };
  const [far] = reach("lighten"), [near, back] = reach("source-over");
  assert.ok(far < 6 && far > 4.5, `the shadow is lightened up to ${far} m`);
  assert.ok(near > 7.4 && back < 12.6, "only the car's own spot is painted over");
  assert.ok(done.every((d) => d.color === "#aaa79f"));
});

test("a coarse tile is cleared only where there is no sharper one", () => {
  const paints = (cars, size) => { const { g, done } = pen(); clearedOf(file(cars))(g, { west: 0, north: 0, size }, 512); return done.length > 0; }, fine = [[1, 100, -100, 0, 100, 0, 0, 20]], coarse = [[1, 100, -100, 0, 100, 0, 0, 20, 1]];
  assert.deepEqual([paints(fine, 0.1), paints(fine, 0.4), paints(coarse, 0.4), paints(coarse, 1.6)], [true, false, true, false]);
});

test("without photographed cars, every parking line shows as long as it is", () => {
  const lines = { rows: [[12, 100, -100, 0, -10, 25, 10, 0, -10]], whole: [[12, 100, -100, 0, -50, 25, 50, 0, -50]] }, long = (cleared) => { const { g, done } = pen(); for (const { draw } of parkingOf(lines, cleared).on({ west: 0, north: 0, size: 0.1 }, 512)) draw(g); const [a, b] = done[0].at; return Math.round(Math.hypot(a[0] - b[0], a[1] - b[1])) / 10; };
  assert.deepEqual([long(false), long(true)], [1, 5]);
});

test("the checks name what is wrong with a car", () => {
  assert.deepEqual(checkParkedCars(file(), about), []);
  assert.match(checkParkedCars(file([[9, 0, 0, 0, 100, 0, 0, 0]]), about)[0], /car 1 needs its kind/);
  assert.match(checkParkedCars(file([[1, 0, 0, 0, 100, 5, 0, 0]]), about)[0], /car 1 needs its kind/);
  assert.match(checkParkedCars(file([[1, 70000, 0, 0, 100, 0, 0, 0]]), about)[0], /off the map/);
  assert.match(checkParkedCars({ ...file(), paints: ["red"] }, about)[0], /"paints"/);
  assert.match(checkParkedCars(file(), { ...about, sources: [] })[0], /credit/);
});
