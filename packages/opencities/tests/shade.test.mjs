// Checks the shadow of whoever roams the map: it lies on slopes, and gives way to a plain spot where no flat sheet fits the ground.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Bone, Group, Vector3 } from "three";
import { shadeOf } from "../src/engine/explore/shade.ts";
import { BONES } from "../src/engine/people-pose.ts";
import { COLUMNS } from "../src/engine/people-shaders.ts";

/** Someone on this ground for a while, with the evening sun in the west: how much of their shadow shows, and how the ground under it rises. */
function on(floor, { high = 0, show = 1 } = {}) {
  const body = new Group().add(...BONES.map((name) => Object.assign(new Bone(), { name }))), at = new Vector3(10, floor(10, 20) + high, 20);
  const shade = shadeOf(body, { defines: {}, uniforms: { uSun: { value: new Vector3(-0.9, 0.4, 0) } } });
  let shown = 0;
  for (let i = 0; i < 60; i++) shown = shade.lay(at, at.y - high, 1, show, floor, 1 / 30);
  assert.equal(shade.mesh.visible, shown > 0);
  const row = shade.mesh.material.uniforms.uPeople.value.image.data, rise = [...row.subarray(COLUMNS * 4 + 6, COLUMNS * 4 + 8)].map((v) => Number(v.toFixed(3)) + 0);
  shade.dispose();
  return { shown: Number(shown.toFixed(2)), rise };
}

test("a shadow lies flat on flat ground, and as steep as the slope on a hill", () => {
  assert.deepEqual(on(() => 5), { shown: 1, rise: [0, 0] });
  assert.deepEqual(on((x) => x * 0.12), { shown: 1, rise: [0.12, 0] });
  assert.deepEqual(on((x, z) => x * -0.05 + z * 0.2), { shown: 1, rise: [-0.05, 0.2] });
  assert.deepEqual(on(() => 5, { high: 1, show: 0.6 }), { shown: 0.6, rise: [0, 0] });
});

test("at the edge of a roof, in front of steps and high up there is only a spot", () => {
  assert.equal(on((x) => (x < 11 ? 8 : 0)).shown, 0);
  assert.equal(on((x) => Math.max(0, Math.floor((x - 11) / 0.3)) * 0.15).shown, 0);
  assert.equal(on(() => 5, { show: 0 }).shown, 0);
  // A low curb doesn't matter.
  assert.equal(on((x) => (x < 11 ? 0 : 0.1)).shown, 1);
});
