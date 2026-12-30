// Checks the figure that people walk with: gear and rides find its bones, and its feet are on the ground whenever they should be.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { Quaternion, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { balloonsOf } from "../packages/opencities/src/engine/explore/gear/balloons.ts";
import { WALKING } from "../packages/opencities/src/engine/explore/gait.ts";
import { BONES, LEAP } from "../packages/opencities/src/engine/people-pose.ts";
import { open } from "./rundum.mjs";

const file = (name) => readFileSync(join(import.meta.dirname, "figur", name)), FIGURES = ["figur.glb", "figur-klein.glb"], [IDLE, WALK, RUN, JUMP] = ["idle", "walk", "run", "jump"].map((c) => `clips/${c}.glb`);
/** A figure or a clip as the viewer loads it, without its picture, which Node can't read. */
const load = (name) => new GLTFLoader().register(() => ({ name: "EXT_texture_webp", loadTexture: async () => null })).parseAsync(new Uint8Array(file(name)).buffer, "");
/** The bones of a clip as the viewer loads them, and a way to put them where they are at the n-th moment. */
async function moving(name) {
  const { scene, animations: [{ tracks }] } = await load(name), bones = BONES.map((b) => scene.getObjectByName(b)), spot = new Vector3();
  const pose = (n) => { for (const { name, values, times } of tracks) { const [bone, what] = name.split("."); scene.getObjectByName(bone)[what].fromArray(values, (n * values.length) / times.length); } scene.updateMatrixWorld(true); };
  /** How high the left and the right one of a pair is. */
  const heights = (bone) => ["Left", "Right"].map((s) => scene.getObjectByName(s + bone).getWorldPosition(spot).y);
  return { bones, times: [...tracks[0].times], pose, heights };
}

test("the figure and its movements have the bones that gear, rides and shadows look for", () => {
  const bones = (name) => open(file(name)).json.nodes.slice(0, BONES.length).map(({ name, translation, children }) => ({ name, translation, children }));
  assert.deepEqual(bones(FIGURES[0]).map((b) => b.name), BONES);
  // A clip that was made for another figure would pull it out of shape.
  for (const name of [FIGURES[1], IDLE, WALK, RUN, JUMP]) assert.deepEqual(bones(name), bones(FIGURES[0]), `${name} was made for another figure`);
  // A bone that a clip leaves out keeps the pose of the last ride.
  for (const name of [IDLE, WALK, RUN, JUMP]) { const { nodes, animations: [{ channels }] } = open(file(name)).json; assert.deepEqual(channels.filter((c) => c.target.path === "rotation").map((c) => nodes[c.target.node].name), BONES, `${name} doesn't turn every bone`); }
});

test("standing, walking and running go on where they began", async () => {
  for (const name of [IDLE, WALK, RUN]) {
    const { bones, times, pose } = await moving(name), all = (n) => { pose(n); return bones.map((b) => ({ at: b.getWorldPosition(new Vector3()), turn: b.getWorldQuaternion(new Quaternion()) })); }, first = all(0), last = all(times.length - 1);
    first.forEach(({ at, turn }, i) => assert(at.distanceTo(last[i].at) < 0.002 && turn.angleTo(last[i].turn) < 0.01, `${name}: ${BONES[i]} jumps when it starts over`));
  }
});

test("the feet of whoever walks keep up with the ground", async () => {
  const { bones, times, pose } = await moving(WALK), feet = BONES.flatMap((b, i) => (/foot|ankle/i.test(b) ? [bones[i]] : [])), at = (n) => { pose(n); return feet.map((f) => f.getWorldPosition(new Vector3())); };
  // Whichever foot is lower stands, and goes back as fast as the body goes ahead.
  const speeds = times.slice(1).map((t, n) => { const a = at(n), b = at(n + 1), i = a[0].y + b[0].y < a[1].y + b[1].y ? 0 : 1; return Math.hypot(b[i].x - a[i].x, b[i].z - a[i].z) / (t - times[n]); }).sort((a, b) => a - b), usual = speeds[speeds.length >> 1];
  assert.equal(feet.length, 2);
  assert(Math.abs(usual - WALKING) < 0.1, `They walk at ${usual.toFixed(2)} m/s, and the viewer thinks it is ${WALKING}`);
});

test("nobody sinks into the ground, and whoever stands has both feet on it", async () => {
  for (const name of [IDLE, WALK, RUN, JUMP]) {
    const { times, pose, heights } = await moving(name);
    times.forEach((t, n) => {
      pose(n);
      const toes = heights("ToeBase"), ankles = heights("Foot"), said = `${name} at ${t.toFixed(2)} s: toes at ${toes.map((y) => y.toFixed(3))} m, ankles at ${ankles.map((y) => y.toFixed(3))} m`;
      assert(Math.min(...toes) > -0.03 && Math.min(...ankles) > 0.03, said);
      if (name === IDLE) assert(Math.max(...toes) < 0.03 && Math.max(...ankles) < 0.09, said);
    });
  }
  const { times, pose, heights } = await moving(JUMP), up = (time) => { pose(times.findIndex((t) => Math.abs(t - time) < 0.001)); return Math.min(...heights("ToeBase")) > 0.12; };
  assert.deepEqual(Object.values(LEAP).map(up), [false, true, false, false], "The jump leaves the ground or lands at another time than the viewer expects");
});

test("the coat doesn't tear open below the arm that holds the balloons up", async () => {
  for (const name of FIGURES) {
    const { scene } = await load(name), skins = scene.getObjectsByProperty("isSkinnedMesh", true), spot = () => new Vector3();
    /** How long the edges of the triangles are while the bones are like this. */
    const edges = () => {
      scene.updateMatrixWorld(true);
      return skins.flatMap((skin) => { const { index: { array }, attributes: { position } } = skin.geometry, at = Array.from({ length: position.count }, (_, i) => skin.getVertexPosition(i, spot())); return Array.from(array, (a, i) => at[a].distanceTo(at[array[i % 3 === 2 ? i - 2 : i + 1]])); });
    };
    const { after } = balloonsOf(scene), rest = edges();
    after(1, 1, 0, 0);
    const now = edges(), torn = now.filter((long, i) => rest[i] > 0.004 && long > 5 * rest[i]).length, most = now.reduce((most, long, i) => Math.max(most, long - rest[i]), 0);
    assert(torn < 20 && most < 0.11, `${name}: ${torn} edges get more than five times as long, and one ${(most * 100).toFixed(0)} cm longer`);
  }
});

test("the page uses the figures that are there", () => {
  const [, ...names] = readFileSync(join(import.meta.dirname, "seite/karte.js"), "utf8").match(/city\.explore\("\.\/figur", mouse \? "([\w-]+)" : "([\w-]+)"/);
  for (const name of names) assert(existsSync(join(import.meta.dirname, "figur", `${name}.glb`)), `${name}.glb is missing`);
});
