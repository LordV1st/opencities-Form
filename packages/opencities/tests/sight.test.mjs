import assert from "node:assert/strict";
import test from "node:test";
import { spanIn } from "../src/engine/closer.ts";
import { clearSight, easeTo, underLeaves } from "../src/engine/explore/sight.ts";

const aim = { x: 0, y: 1.5, z: 0 };
/** Whether the line from the person to the camera stays over what is under it. */
const clear = (eye, floor) => Array.from({ length: 33 }, (_, i) => 0.2 + i / 40).every((t) => floor(eye.x * t, eye.z * t) < aim.y + (eye.y - aim.y) * t);

test("on flat ground the camera stays where it was", () => {
  const eye = { x: 0, y: 2, z: 5 };
  assert.equal(clearSight(aim, eye, () => 0, 0.3), 0.3);
  assert.deepEqual(eye, { x: 0, y: 2, z: 5 });
});

test("a hill or a roof between them raises the camera, without sending it away", () => {
  for (const floor of [(x, z) => Math.max(0, z), (x, z) => (z > 2 && z < 3 ? 3 : 0)]) {
    const eye = { x: 0, y: 2, z: 6 }, far = Math.hypot(0.5, 6);
    clearSight(aim, eye, floor, 0.3);
    assert.ok(clear(eye, floor) && eye.y >= floor(eye.x, eye.z) + 0.5);
    assert.ok(Math.hypot(eye.y - aim.y, eye.z) <= far + 0.6);
  }
});

test("close to the ground, the camera sees from nearer", () => {
  const eye = { x: 0, y: 1, z: 8 };
  assert.ok(clearSight(aim, eye, () => 0, 1.7) <= 0.71);
});

const flat = () => 0;
/** The way from the person to a camera behind them, which `yaw` 0 puts at z > 0. */
const backAt = (down) => ({ x: 0, y: Math.sin(down), z: Math.cos(down) });

test("the camera looks from under a crown that begins low, and stays as far away", () => {
  // A tree of 8 m, whose leaves begin 1.4 m above the ground.
  const crown = { x: 0, y: 4.8, z: 6, wide: 4, high: 3.4 }, usual = spanIn(aim, backAt(0.12), crown);
  assert.ok(usual[0] < 4.6 && usual[1] > 4.6, "without that, the camera would stand in the leaves");
  const { duck, far } = underLeaves(aim, 0, 0.12, 4.6, [crown], flat), now = spanIn(aim, backAt(0.12 - duck), crown);
  assert.ok(duck > 0 && far > 4 && (!now || now[0] >= far), `${duck}, ${far}`);
  assert.ok(aim.y + Math.sin(0.12 - duck) * far > 0.6, "it isn't in the ground");
});

test("where a crown reaches the ground, the camera comes closer", () => {
  const { far } = underLeaves(aim, 0, 0.12, 4.6, [{ x: 0, y: 2, z: 6, wide: 3, high: 3 }], flat);
  assert.ok(far > 2 && far < 3.2, `${far}`);
});

test("a crown elsewhere, a thin one or one around their head leaves the camera alone", () => {
  for (const crown of [{ x: 0, y: 4.8, z: -6, wide: 4, high: 3.4 }, { x: 9, y: 4.8, z: 6, wide: 4, high: 3.4 }, { x: 0, y: 1.8, z: 2, wide: 0.2, high: 0.4 }, { x: 0, y: 2, z: 0, wide: 1, high: 1 }]) assert.deepEqual(underLeaves(aim, 0, 0.12, 4.6, [crown], flat), { duck: 0, far: 4.6 });
});
test("the camera doesn't duck into a hillside, and stops before a thin crown when a thick one is right behind it", () => {
  const crown = { x: 0, y: 4.8, z: 6, wide: 4, high: 3.4 }, hill = (x, z) => Math.max(0, z * 0.35);
  const { duck, far } = underLeaves(aim, 0, 0.4, 4.6, [crown], hill), at = backAt(0.4 - duck);
  assert.ok(duck === 0 || aim.y + at.y * far >= hill(0, at.z * far) + 0.69, `${duck}, ${far}`);
  const thin = { x: 0, y: 1.8, z: 2.75, wide: 0.27, high: 9 }, thick = { x: 0, y: 1.8, z: 5.1, wide: 2, high: 9 };
  assert.ok(underLeaves(aim, 0, 0.12, 4.6, [thin], flat).far > 4.5);
  for (const both of [[thin, thick], [thick, thin]]) assert.ok(underLeaves(aim, 0, 0.12, 4.6, both, flat).far < 2.5);
});

test("the camera comes in quickly for a wall, gently for leaves, and goes out slowly", () => {
  const after = (away, room, walls, seconds) => { let most = 0; for (let i = 0; i < seconds * 60; i++) { const next = easeTo(away, room, walls, 1 / 60); most = Math.max(most, Math.abs(next - away)); away = next; } return [away, most]; };
  assert.ok(after(4.6, 1, 1, 0.1)[0] < 1.3);
  const [near, most] = after(4.6, 1, 4.6, 0.5);
  assert.ok(near < 1.6 && most <= 0.151, `${near}, ${most}`);
  assert.ok(after(4.6, 0.5, 2, 0.1)[0] <= 2.3 && after(4.6, 0.5, 2, 0.6)[0] < 0.7, "a wall counts even when leaves are closer, and then the leaves do");
  assert.ok(after(1, 4.6, 4.6, 0.2)[0] < 2.8 && after(1, 4.6, 4.6, 2)[0] > 4.5);
});
