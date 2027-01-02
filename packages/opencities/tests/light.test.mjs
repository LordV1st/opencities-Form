import assert from "node:assert/strict";
import { test } from "node:test";
import { strays } from "../src/engine/detail.ts";
import { buildLight, hourOf, HOURS } from "../src/engine/light.ts";
import { equator, heaven, skyLight } from "../src/engine/heaven.ts";
import { skyUniforms } from "../src/engine/sky.ts";
import { Matrix3, Vector3 } from "three";

test("the sky keeps partial pictures hidden and restores the headset target", async (t) => {
  const original = globalThis.matchMedia;
  globalThis.matchMedia = () => ({ matches: true });
  t.after(() => { if (original) globalThis.matchMedia = original; else delete globalThis.matchMedia; });
  const eyes = {}, gl = { FRAMEBUFFER_COMPLETE: 1, checkFramebufferStatus: () => 1 };
  let target = eyes, draws = 0;
  const renderer = {
    xr: { enabled: true }, autoClear: true, getContext: () => gl,
    getRenderTarget: () => target, setRenderTarget: (to) => { target = to; },
    getActiveCubeFace: () => 0, getActiveMipmapLevel: () => 0,
    compileAsync: async () => {},
    render() {
      assert.equal(this.xr.enabled, false);
      assert.notEqual(target, eyes);
      draws++;
    },
  };
  for (const still of [true, false]) {
    const u = skyUniforms();
    let sky;
    await new Promise((wake) => { sky = heaven(renderer, u, still, wake); });
    sky.update(HOURS.noon, .05, 45);
    const first = u.uDome.value, before = draws;
    assert.ok(first);
    for (let i = 0; i < 5; i++) sky.update(HOURS.noon, .05, 45);
    assert.equal(u.uNextDome.value, first);
    assert.equal(target, eyes);
    assert.ok(renderer.xr.enabled && renderer.autoClear);
    if (still) {
      assert.equal(draws, before);
      assert.equal(u.uDrawn.value, 1);
      sky.update(HOURS.sunset, 0, 45);
      assert.equal(draws, before + 1);
      // Someone who pulls the sun along gets small pictures, and a fine one once it rests.
      const sizes = [], { render } = renderer;
      renderer.render = function () { sizes.push(target.width); render.call(this); };
      for (let up = 14; up > 4; up -= 2) sky.update(hourOf({ up, toward: 220 }), 0, 45);
      await new Promise((r) => setTimeout(r, 500));
      renderer.render = render;
      assert.deepEqual(sizes, [512, 512, 512, 512, 512, 1024]);
    } else {
      for (let i = 0; i < 40; i++) sky.update(HOURS.noon, .05, 45);
      assert.notEqual(u.uDome.value, first);
      // Held still, no cloud drifts on, but new weather and another time of day still come.
      const hold = (hour, air, n) => { for (let i = 0; i < n; i++) sky.update(hour, .05, 45, air, 0); }, usual = { clouds: null, glow: 0, wind: null }, gray = { ...usual, clouds: 1 };
      const now = u.uDome.value, drawn = draws;
      hold(HOURS.noon, usual, 2000);
      assert.equal(u.uDome.value, now);
      assert.equal(draws, drawn);
      hold(HOURS.noon, gray, 400);
      assert.ok(draws > drawn);
      const done = draws;
      hold(HOURS.noon, gray, 100);
      assert.equal(draws, done);
      hold(HOURS.sunset, gray, 100);
      assert.ok(draws > done);
    }
    sky.dispose();
  }
  // Someone pulls the sun along. The sky stays while it moves on a little, and fades only when it jumps.
  const u = skyUniforms();
  let sky;
  await new Promise((wake) => { sky = heaven(renderer, u, false, wake); });
  const hold = (sun, seconds) => { const light = hourOf(sun); let least = 1; for (let i = 0; i < seconds * 20; i++) { sky.update(light, .05, 45); least = Math.min(least, u.uDrawn.value); } return least; };
  hold({ up: 14, toward: 180 }, 60);
  const fine = u.uDome.value;
  assert.equal(hold({ up: 14, toward: 181 }, 1), 1);
  assert.equal(u.uDome.value, fine);
  draws = 0;
  for (let i = 1; i <= 40; i++) assert.equal(hold({ up: 14, toward: 181 + i * 3 }, .05), 1);
  // A quick picture about every 0.12 seconds, and no pieces of a fine one between them.
  assert.ok(draws > 10 && draws <= 17, `${draws} pictures in 2 seconds`);
  assert.ok(hold({ up: -12, toward: 330 }, 1) < 0.2);
  // From one hour of the night to another, nothing is drawn.
  hold({ up: -12, toward: 330 }, 60);
  const dark = u.uDome.value;
  draws = 0;
  assert.equal(hold({ up: -20, toward: 350 }, 1), 1);
  assert.ok(u.uDome.value === dark && draws === 0);
  sky.dispose();
});

test("the visible celestial pole is above the correct horizon in each hemisphere", () => {
  for (const latitude of [-90, -30, 0, 45, 90]) {
    const local = equator(latitude, new Matrix3()).transpose();
    const pole = new Vector3(0, 0, 1).applyMatrix3(local);
    assert.ok(Math.abs(pole.y - Math.sin(latitude * Math.PI / 180)) < 1e-10);
    assert.ok(pole.z <= 0);
  }
});

test("dawn and ember differ at low sun and blend continuously into daylight", () => {
  assert.ok(skyLight(4, true)[1].y > skyLight(4, false)[1].y);
  for (const elevation of [-9, 2, 12, 40]) {
    for (const morning of [true, false]) {
      const before = skyLight(elevation - .001, morning), after = skyLight(elevation + .001, morning);
      before.forEach((v, i) => assert.ok(v.distanceTo(after[i]) < 1e-5));
    }
  }
});

test("the light reaches each time of day, and shadows never cross the whole city", () => {
  for (const [name, { sun: [x, up, z] }] of Object.entries(HOURS)) assert.ok(up / Math.hypot(x, up, z) > 0.35, name);
  const { uniforms: u, set, settle } = buildLight(), day = u.uSun.value.clone();
  let turns = 0;
  const run = (steps, step) => { for (let i = 0; i < steps; i++) settle(step, 0, () => turns++); };
  run(5, 0.1);
  assert.equal(turns, 0);
  set("night");
  run(300, 0.1);
  assert.equal(turns, 1);
  assert.ok(u.uNight.value > 0.99);
  // One full step is enough, for people who turned motion off.
  set("afternoon");
  run(1, 1);
  assert.equal(turns, 2);
  assert.equal(u.uNight.value, 0);
  assert.ok(u.uSun.value.distanceTo(day) < 1e-6);
});

test("the light of a moment goes from one named light to the next without a jump", () => {
  const { night, noon } = HOURS, flat = ({ beam, glare, shade, ground, pale, dark, night: lamps }) => [...beam, ...glare, ...shade, ...ground, ...pale, dark, lamps];
  for (const toward of [120, 240]) {
    let last = hourOf({ up: -14, toward });
    for (const key of ["sky", "mid", "horizon", "storm", "night"]) assert.deepEqual(last[key], night[key]);
    for (let up = -13.99; up < 62; up += 0.01) {
      const now = hourOf({ up, toward }), most = Math.max(...flat(now).map((v, i) => Math.abs(v - flat(last)[i])));
      assert.ok(most < 0.01, `${most} at ${up.toFixed(2)} degrees`);
      assert.ok(now.night <= last.night, `more lamps as the sun comes up to ${up.toFixed(2)} degrees`);
      const [x, high, z] = now.sun;
      assert.ok(Math.abs(Math.hypot(x, high, z) - 1) < 0.12 && high / Math.hypot(x, high, z) > 0.35, `long shadows at ${up.toFixed(2)} degrees`);
      // Where the moon takes over, there is no shadow that could jump.
      if (now.sun === night.sun !== (last.sun === night.sun)) assert.ok(now.dark < 0.001 && last.dark < 0.001 && Math.max(...now.beam, ...last.beam) < 0.001);
      last = now;
    }
    for (const key of ["sky", "mid", "horizon", "storm", "night"]) assert.deepEqual(last[key], noon[key]);
  }
  // In the east in the morning, in the south at noon. South is +Z.
  assert.ok(hourOf({ up: 5, toward: 90 }).disc[0] > 0.99 && hourOf({ up: 5, toward: 180 }).disc[2] > 0.99);
});

/** How high a direction points, in degrees. */
const heightOf = ([, high]) => Math.asin(high) * 180 / Math.PI;
test("the sun is drawn where people see it, a little higher near the horizon than it stands", () => {
  // Two afternoons over Oelde, a low sun and a high one, from the ephemeris of PyEphem: where it stands, and how high it seems to.
  for (const [up, toward, seen] of [[61.61, 179.403, 61.618], [6.791, 217.641, 6.915], [0.74, 229.284, 1.127]]) {
    const { disc } = hourOf({ up, toward }), [east, , south] = disc;
    assert.ok(Math.abs(heightOf(disc) - seen) < 0.02, `${up}`);
    assert.ok(Math.abs((Math.atan2(east, -south) * 180 / Math.PI + 360) % 360 - toward) < 0.01, `${toward}`);
  }
  // As calendars count it, the sun sets when its middle is 0.83 degrees below the horizon. Its upper edge, a quarter of a degree above that, then just touches it.
  const edge = heightOf(hourOf({ up: -0.833, toward: 230 }).disc) + 0.267;
  assert.ok(Math.abs(edge) < 0.12, `${edge}`);
  // Shadows that are exact keep to where it really stands.
  assert.ok(Math.abs(hourOf({ up: 10, toward: 180, exact: true }).sun[1] - Math.sin(10 * Math.PI / 180)) < 1e-9);
});

test("shadows go along with a sun that someone pulls, and fade when it jumps", () => {
  const { uniforms: u, set, settle } = buildLight();
  let turns = 0;
  const run = (steps, step) => { let least = Infinity; for (let i = 0; i < steps; i++) { settle(step, 0, () => turns++); least = Math.min(least, u.uDark.value); } return least; };
  set({ up: 14, toward: 180 });
  run(100, 0.1);
  assert.equal(turns, 1);
  let dark = u.uDark.value;
  assert.ok(dark > 0.3);
  // 40 pictures, and in each of them the sun is a little farther on.
  for (let i = 1; i <= 40; i++) { set({ up: 14, toward: 180 + i }); assert.ok(run(1, 0.05) > dark * 0.95); }
  assert.ok(turns >= 4 && turns <= 7, `${turns} times all shadows in 40 pictures`);
  run(100, 0.1);
  const [x, high, z] = hourOf({ up: 14, toward: 220 }).sun;
  assert.ok(u.uSun.value.angleTo(new Vector3(x, high, z)) < 1e-6);
  // Back to the morning at once.
  turns = 0; dark = run(1, 0.1);
  set({ up: 14, toward: 140 });
  assert.ok(run(20, 0.1) < 1e-9);
  assert.equal(turns, 1);
  assert.ok(Math.abs(u.uDark.value - dark) < 0.02);
  // The moon stands still, so its shadows are drawn once a night.
  turns = 0;
  for (let up = -6; up > -40; up--) { set({ up, toward: 300 + up }); run(30, 0.1); }
  assert.equal(turns, 1);
});

test("exact shadows are as long as they really are, almost down to the horizon, and darker than the usual ones", () => {
  const high = ({ sun: [x, y, z] }) => (Math.asin(y / Math.hypot(x, y, z)) * 180) / Math.PI;
  for (const up of [61, 41, 20, 5]) {
    const usual = hourOf({ up, toward: 250 }), exact = hourOf({ up, toward: 250, exact: true });
    assert.ok(Math.abs(high(exact) - up) < 0.01, `${high(exact)} instead of ${up}`);
    assert.ok(high(usual) >= up && exact.dark > usual.dark * (up < 20 ? 1.1 : 1.5) && exact.dark < 0.75);
    if (up > 25) assert.deepEqual({ ...exact, exact: 0, sun: 0, dark: 0 }, { ...usual, exact: 0, sun: 0, dark: 0 }, "the light is the same");
  }
  // In December the sun is never much higher than that, and whoever stands in the garden then still sees a bright day, without a jump while it goes down.
  const bright = ({ shade, dark }) => (shade[0] + shade[1] + shade[2]) * (1 - dark), of = (up, exact) => bright(hourOf({ up, toward: 220, exact }));
  assert.ok(of(6, true) > of(6, false) * 1.2 && of(6, true) > 0.9 * of(20, true));
  for (let up = 30; up > -4; up -= 0.25) assert.ok(Math.abs(of(up, true) - of(up - 0.25, true)) < 0.12, `a jump at ${up} degrees`);
  // Closer to the horizon they would reach over half the town.
  assert.ok(Math.abs(high(hourOf({ up: 0.5, toward: 250, exact: true })) - 4) < 0.01);
  // The moon throws the same as ever.
  assert.deepEqual(hourOf({ up: -20, toward: 0, exact: true }), hourOf({ up: -20, toward: 0 }));
});

test("the map hears when shadows become exact, also from a sun that stands still, and moves the fine ones on only when that shows", () => {
  const light = buildLight(), heard = [];
  // From so high up, the usual light already comes from where the sun is.
  light.set({ up: 61, toward: 180 }); for (let i = 0; i < 5; i++) light.settle(1, 0, (exact) => heard.push(exact));
  light.set({ up: 61, toward: 180, exact: true }); for (let i = 0; i < 5; i++) light.settle(1, 0, (exact) => heard.push(exact));
  light.set({ up: 61, toward: 180 }); for (let i = 0; i < 5; i++) light.settle(1, 0, (exact) => heard.push(exact));
  assert.deepEqual(heard, [false, true, false]);
  const at = (x, reach = 200) => ({ middle: new Vector3(x, 0, 0), reach }), moves = (x, reach, rests) => strays(at(0), at(x, reach), rests);
  assert.ok(!moves(40, 200, true) && moves(60, 200, true), "at rest");
  assert.ok(!moves(60, 200, false) && moves(110, 200, false), "on the way");
  assert.ok(!moves(0, 280, true) && moves(0, 320, true) && !moves(0, 320, false) && moves(0, 60, false), "closer and farther away");
});

test("the real moon lights the night from where it stands, and once it has set there is no beam", () => {
  const night = (moon) => hourOf({ up: -30, toward: 10, moon }), of = (v) => Math.max(...v), full = night({ up: 50, toward: 180, lit: 1 }), half = night({ up: 50, toward: 180, lit: .5 }), down = night({ up: -5, toward: 90, lit: 1 });
  assert.deepEqual(full.beam, HOURS.night.beam);
  assert.ok(of(half.beam) < of(full.beam) && of(half.beam) > 0 && of(down.beam) === 0 && down.dark === 0);
  assert.ok(of(down.shade) > of(full.shade), "the sky makes up for some of it");
  // Its disc is where it really is, and its shadows never cross the whole city.
  const low = night({ up: 6, toward: 90, lit: 1 });
  assert.ok(Math.abs(low.disc[1] - Math.sin(6 * Math.PI / 180)) < 1e-9 && low.disc[0] > .99 && low.sun[1] > .4);
  // At dusk it takes over without a jump, as the made-up one does.
  const flat = ({ beam, glare, shade, ground, dark, night: lamps }) => [...beam, ...glare, ...shade, ...ground, dark, lamps];
  let last = null;
  for (let up = -12; up < 6; up += .01) { const now = flat(hourOf({ up, toward: 240, moon: { up: 40, toward: 120, lit: .7 } })); if (last) assert.ok(Math.max(...now.map((v, i) => Math.abs(v - last[i]))) < .01, `a jump at ${up.toFixed(2)} degrees`); last = now; }
  // As the moon comes up, its light grows slowly too.
  last = null;
  for (let up = -1; up < 12; up += .02) { const now = flat(night({ up, toward: 90, lit: 1 })); if (last) assert.ok(Math.max(...now.map((v, i) => Math.abs(v - last[i]))) < .01); last = now; }
});

test("a single picture after a change already has the right light, as people with reduced motion see it", () => {
  const { set, settle, uniforms: u } = buildLight(), heard = [];
  set({ up: -4.5, toward: 250 }); settle(1, 0, () => {}, 0, 0, () => { heard.push(u.uStraight.value); return { sun: 1, dark: 1 }; });
  assert.deepEqual(heard, [0], "it is asked how strong the sun is made once the light has moved");
});
