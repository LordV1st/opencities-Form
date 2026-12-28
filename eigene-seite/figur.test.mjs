// Checks the figure that people walk with: gear and rides find its bones, and its feet are on the ground whenever they should be.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { Bone, Quaternion, Vector3 } from "three";

const folder = join(import.meta.dirname, "figur");
/** What a glTF Binary file describes, and a way to read its lists of numbers. */
function read(name) {
  const file = readFileSync(join(folder, name)), long = file.readUInt32LE(12), what = JSON.parse(file.subarray(20, 20 + long)), start = 28 + long;
  const list = (i) => {
    const { bufferView, componentType, count, type } = what.accessors[i], { byteOffset } = what.bufferViews[bufferView], wide = { SCALAR: 1, VEC3: 3, VEC4: 4 }[type], short = componentType === 5122;
    return Array.from({ length: count }, (_, n) => Array.from({ length: wide }, (_, k) => { const at = start + byteOffset + (n * wide + k) * (short ? 2 : 4); return short ? file.readInt16LE(at) / 32767 : file.readFloatLE(at); }));
  };
  return { what, list };
}
/** The bones of a file as three.js would have them, and a way to put them where they are at the n-th moment. */
function moving(name) {
  const { what, list } = read(name), bones = what.nodes.map((n) => { const b = new Bone(); b.name = n.name; b.position.set(...n.translation); return b; }), [{ samplers, channels }] = what.animations;
  what.nodes.forEach((n, i) => n.children?.forEach((c) => bones[i].add(bones[c])));
  const lines = channels.map(({ sampler, target: { node, path } }) => ({ values: list(samplers[sampler].output), bone: bones[node], path })), times = list(samplers[0].input).flat();
  return { bones, times, pose(n) { for (const { values, bone, path } of lines) (path === "rotation" ? bone.quaternion : bone.position).set(...values[n]); bones[0].updateMatrixWorld(true); }, height: (bone) => bones.find((b) => b.name === bone).getWorldPosition(new Vector3()).y };
}
const SIDES = ["Left", "Right"], FILES = ["figur.glb", "figur-klein.glb"], CLIPS = ["idle", "run", "jump"].map((c) => `clips/${c}.glb`);

test("the figure has every bone that gear, rides and shadows look for", () => {
  const wanted = ["Hips", "Spine", "Spine01", "Spine02", "Head", ...SIDES.flatMap((s) => ["Arm", "ForeArm", "Hand", "UpLeg", "Leg", "Foot", "ToeBase"].map((b) => s + b))];
  const bonesOf = (name) => read(name).what.nodes.filter((n) => n.translation).map(({ name, translation, children }) => ({ name, translation, children }));
  for (const name of FILES) for (const bone of wanted) assert(bonesOf(name).some((b) => b.name === bone), `${name} has no ${bone}`);
  // A clip that was made for another figure would pull it out of shape.
  for (const name of [...FILES, ...CLIPS]) assert.deepEqual(bonesOf(name), bonesOf(FILES[0]), `${name} was made for another figure`);
});

test("standing and running go on where they began", () => {
  for (const name of CLIPS.slice(0, 2)) {
    const { bones, times, pose } = moving(name), all = (n) => { pose(n); return bones.map((b) => ({ at: b.getWorldPosition(new Vector3()), turn: b.getWorldQuaternion(new Quaternion()) })); }, first = all(0), last = all(times.length - 1);
    first.forEach((f, i) => { assert(f.at.distanceTo(last[i].at) < 0.002, `${name}: ${bones[i].name} jumps by ${f.at.distanceTo(last[i].at).toFixed(3)} m`); assert(f.turn.angleTo(last[i].turn) < 0.01, `${name}: ${bones[i].name} jerks`); });
  }
});

test("nobody sinks into the ground, and whoever stands has both feet on it", () => {
  const toes = (m) => Math.min(...SIDES.map((s) => m.height(`${s}ToeBase`))), ankles = (m) => Math.min(...SIDES.map((s) => m.height(`${s}Foot`)));
  for (const name of CLIPS) { const m = moving(name); m.times.forEach((t, n) => { m.pose(n); assert(toes(m) > -0.03 && ankles(m) > 0.03, `${name} at ${t.toFixed(2)} s: the toes are at ${toes(m).toFixed(3)} m and the ankles at ${ankles(m).toFixed(3)} m`); }); }
  const idle = moving(CLIPS[0]);
  idle.times.forEach((_, n) => { idle.pose(n); for (const s of SIDES) assert(idle.height(`${s}ToeBase`) < 0.03 && idle.height(`${s}Foot`) < 0.09, "Someone who stands lifts a foot"); });
  // These are the moments that avatar.ts knows: off the ground, tucked, feet down and standing again.
  const jump = moving(CLIPS[2]), at = (time) => { jump.pose(jump.times.findIndex((t) => Math.abs(t - time) < 0.001)); return toes(jump); };
  assert.deepEqual([0.53, 0.83, 1.1, 1.85].map((t) => at(t) > 0.12), [false, true, false, false], "The jump leaves the ground or lands at another time than avatar.ts expects");
});

test("the page uses the figures that are there", () => {
  const [, folderName, large, small] = readFileSync(join(import.meta.dirname, "seite/karte.js"), "utf8").match(/city\.explore\("\.\/(\w+)", mouse \? "([\w-]+)" : "([\w-]+)"/);
  for (const name of [large, small]) assert(existsSync(join(import.meta.dirname, folderName, `${name}.glb`)), `${name}.glb is missing`);
});
