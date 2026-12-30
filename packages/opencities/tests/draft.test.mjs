import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { ROOF, WINDOWS } from "../src/engine/data.ts";
import { FLOORS, groundOfDraft, housesOf, largeOf } from "../src/engine/draft-shapes.ts";
import { growsOf } from "../src/engine/lawn.ts";
import { soilOf } from "../src/engine/soil.ts";
import { HOUSES, NEW_LAND } from "../src/engine/turns.ts";

const kinds = { hut: [[3, 0, "flat", 0, 0, "none", "#wall", "#tile", 0, 0, 4, 0, 4, 6, 0, 6], [5, 3, "slope", 2, 90, "none", "#wall", "#tile", 0, 0, 4, 0, 4, 6, 0, 6]], shed: [[2, 0, "flat", 0, 0, "glass", "#111111", "#222222", 4, 0, 6, 0, 6, 2, 4, 2]] };
const paint = { "#wall": "#eeeeee", "#tile": "#884433" }, spotsOf = (part) => part.slice(10).flatMap((x, i, all) => (i % 2 ? [] : [[x / 2, all[i + 1] / 2]]));
const around = (ring) => ring.reduce((sum, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return sum + x * b - y * a; }, 0) / 2, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} instead of ${b}`);

test("a house stands on its spot, turned toward its street", () => {
  const [[wall, roof]] = housesOf({ kinds, houses: [{ kinds: ["hut"], at: [10, 20], turn: 90, paint }] }, [100, -50]), ring = spotsOf(wall);
  // The scene counts south as positive, and the map north. A front that looks along the street to the north has the house on its left, in the west.
  [[110, 70], [110, 74], [104, 74], [104, 70]].forEach(([x, y], i) => { near(ring[i][0], x); near(ring[i][1], y); });
  assert.deepEqual(wall.slice(0, 3), [6, 0, ROOF.flat]); assert.equal(roof[2], ROOF.slope); assert.equal(roof[3], 4);
  // Its roof leans to the right of the house, which is north now.
  assert.equal(roof[4], 0); assert.deepEqual([wall[6], wall[7]], ["#eeeeee", "#884433"]);
});

test("a house in a mirror still runs against the clock, and its roof leans the other way", () => {
  const [[wall, roof]] = housesOf({ kinds, houses: [{ kinds: ["hut"], at: [0, 0], turn: 0, flip: true, paint }] }, [0, 0]);
  near(around(spotsOf(wall)), 24); assert.ok(spotsOf(wall).every(([x]) => x <= 0)); assert.equal(roof[4], 270);
});

test("only plain walls become bricks, and every house has a number of its own", () => {
  const [first, second] = housesOf({ kinds, houses: [{ kinds: ["hut", "shed"], at: [0, 0], turn: 0, paint, brick: ["#wall", "#111111"] }, { kinds: ["hut", "gone"], at: [9, 0], turn: 0, paint }] }, [0, 0]);
  assert.equal(first.length, 3); assert.equal(first[0][5], WINDOWS.brick); assert.equal(first[2][5], WINDOWS.glass); assert.equal(first[2][6], "#111111");
  assert.equal(second.length, 2); assert.equal(second[0][5], WINDOWS.none); assert.notEqual(first[0][8], second[0][8]); assert.equal(first[0][8], first[2][8]);
});

test("a tap finds roofs and upper floors too, but no window", () => {
  const [parts] = housesOf({ kinds: { ...kinds, pane: [[2, 1, "flat", 0, 0, "glass", "#111111", "#222222", 1, -0.1, 2, -0.1, 2, 0, 1, 0]] }, houses: [{ kinds: ["hut", "pane"], at: [0, 0], turn: 30, paint }] }, [0, 0]);
  assert.equal(parts.length, 3); assert.deepEqual(largeOf(parts), parts.slice(0, 2));
});

test("the ground covers its outline once and follows the hills", async () => {
  const hill = (x, z) => 80 + 0.1 * x - 0.05 * z, ring = [0, 0, 20, 0, 20, 8, 9, 8, 9, 15, 0, 15], shape = await groundOfDraft([{ kind: "lawn", turn: 0, ring }, { kind: "slabs", turn: 45, ring: [1, 1, 4, 1, 4, 3, 1, 3] }], [500, 300], hill);
  const at = shape.getAttribute("position"), what = shape.getAttribute("aFloor"), index = shape.getIndex(), sum = { 0: 0, 2: 0 };
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => index.getX(i + k)), area = ((at.getX(b) - at.getX(a)) * (at.getZ(c) - at.getZ(a)) - (at.getX(c) - at.getX(a)) * (at.getZ(b) - at.getZ(a))) / 2;
    sum[what.getX(a)] += Math.abs(area);
  }
  assert.ok(Math.abs(sum[0] - 223) < 0.01 && Math.abs(sum[2] - 6) < 0.01, JSON.stringify(sum)); assert.equal(FLOORS[2], "slabs");
  for (let i = 0; i < at.count; i++) assert.ok(Math.abs(at.getY(i) - hill(at.getX(i), at.getZ(i)) - 0.05) < 1e-3);
});

test("a hole stays open, and grass grows only where a lawn or a verge lies", async () => {
  const shape = await groundOfDraft([{ kind: "lawn", turn: 0, ring: [0, 0, 20, 0, 20, 20, 0, 20], holes: [[5, 5, 15, 5, 15, 15, 5, 15]] }, { kind: "asphalt", turn: 0, ring: [60, 0, 80, 0, 80, 20, 60, 20] }, { kind: "verge", turn: 0, ring: [120, 0, 130, 0, 130, 3, 120, 3] }], [0, 0], () => 0);
  const at = shape.getAttribute("position"), index = shape.getIndex(), grows = await growsOf(shape);
  let lawn = 0; for (let i = 0; i < index.count; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => index.getX(i + k)); if (at.getX(a) <= 20) lawn += Math.abs((at.getX(b) - at.getX(a)) * (at.getZ(c) - at.getZ(a)) - (at.getX(c) - at.getX(a)) * (at.getZ(b) - at.getZ(a))) / 2; }
  near(Math.round(lawn * 1000) / 1000, 300); assert.ok(grows(1, -3, 2)); assert.ok(grows(122, -3, 2)); assert.ok(!grows(66, -10, 2)); assert.ok(!grows(200, 200, 5));
  // Each piece has a number of its own, so that no two gardens look the same.
  assert.equal(new Set(Array.from({ length: at.count }, (_, i) => shape.getAttribute("aFloor").getZ(i))).size, 3);
});

test("pieces close to water come last, together with what lies on them", async () => {
  const floors = [{ kind: "lawn", turn: 0, ring: [0, 0, 30, 0, 30, 6, 0, 6] }, { kind: "slabs", turn: 0, ring: [19, 1, 26, 1, 26, 5, 19, 5] }], shape = await groundOfDraft(floors, [100, 50], () => 0, undefined, (west, north, east) => east > 121);
  const at = shape.getAttribute("position"), what = shape.getAttribute("aFloor"), index = shape.getIndex(), dry = shape.groups[0].count, all = Array.from({ length: index.count }, (_, i) => index.getX(i));
  assert.ok(dry > 0 && dry < all.length && dry % 3 === 0);
  assert.ok(all.slice(0, dry).every((k) => at.getX(k) <= 121 + 1e-3)); assert.ok(all.slice(dry).every((k) => at.getX(k) >= 121 - 1e-3));
  // In both parts the slabs lie on the lawn, so they are drawn after it.
  for (const part of [all.slice(0, dry), all.slice(dry)]) { const kinds = part.map((k) => FLOORS[what.getX(k)]); assert.ok(kinds.includes("slabs") && kinds.lastIndexOf("lawn") < kinds.indexOf("slabs")); }
  const spots = new Set(Array.from({ length: at.count }, (_, k) => [at.getX(k), at.getZ(k), what.getX(k)].join())); assert.equal(spots.size, at.count, "pieces of one floor share their corners");
  assert.equal((await groundOfDraft(floors, [100, 50], () => 0)).groups[0].count, all.length, "without water all of it is dry");
});

test("new ground comes before the real one once it has faded in, and gives its depth back", async () => {
  const material = new THREE.ShaderMaterial(), piece = (x) => new THREE.Mesh(new THREE.PlaneGeometry(100, 100).rotateX(-Math.PI / 2).translate(x, 0, 0), material), mesh = new THREE.Group().add(piece(0), piece(1000));
  const make = async (terrain, dry = true) => { const group = new THREE.Group(), shown = { value: 0 }, shape = await groundOfDraft([{ kind: "lawn", turn: 0, ring: [0, 0, 20, 0, 20, 20, 0, 20] }], [0, 0], () => 0, undefined, () => !dry), soil = soilOf({ shape, group, terrain, defines: {}, uniforms: { uShown: shown } }); soil.visible = true; return { group, shown, soil }; };
  const drawn = (group) => { const all = []; group.traverseVisible((o) => { if (o.isMesh) all.push(o); }); return all.sort((a, b) => a.renderOrder - b.renderOrder); };
  const { group, shown, soil } = await make({ mesh, material });
  soil.step(); assert.deepEqual(drawn(group).map((o) => o.renderOrder), [NEW_LAND.usual], "while it fades in, the real ground shows through");
  shown.value = 1; soil.step();
  const all = drawn(group), [, , sky, real] = all, paints = all.map((o) => [o.material].flat()[0]);
  assert.deepEqual(all.map((o) => o.renderOrder), [...NEW_LAND.first, NEW_LAND.usual]); assert.ok(all[0].renderOrder > HOUSES.first && all[1].renderOrder < 5 && sky.renderOrder > 5);
  assert.ok(paints.every((m) => !m.transparent), "whatever is transparent would come after all solid things");
  assert.deepEqual(paints.map((m) => m.colorWrite), [false, true, false, false, true]); assert.deepEqual(paints.map((m) => m.depthWrite), [true, false, true, true, false]);
  assert.deepEqual(paints.map((m) => Boolean(m.defines?.COLORED)), [false, true, false, false, false], "its colors come after its depth, so that a rise hides what lies behind it");
  assert.ok(!/void\s+main\s*\(/.test(sky.material.fragmentShader), "beside another map, nothing of the far depth is left out");
  assert.equal(real.geometry, mesh.children[0].geometry, "only the patches under it give their depth");
  let gone = 0; for (const it of [...paints.filter((m) => m !== real.material), sky.geometry, all[0].geometry]) it.addEventListener("dispose", () => gone++);
  soil.dispose(); assert.deepEqual([gone, group.children.length], [6, 0]);
  for (const other of [await make(null), await make({ mesh, material }, false)]) { other.shown.value = 1; other.soil.step(); assert.deepEqual(drawn(other.group).map((o) => o.renderOrder), [NEW_LAND.usual], "flat land and pieces close to water keep the usual turn"); }
});
