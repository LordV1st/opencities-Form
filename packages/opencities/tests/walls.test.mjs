import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { addWalls, paintWalls, wallsOf } from "../src/builder/walls.mjs";
import { checkWalls } from "../src/check.mjs";

const part = (id, color = null) => [0, 0, 0, 0, 0, 0, color, 0, 0, id, 0, 0];
const walls = () => ({ source: { name: "Some state, 3D mesh", license: "CC0", url: "https://example.org/mesh", used: "Colors of walls" }, read: "2026-12-27", measured: { w1: "#aa5544", r2: "#e0ddd5" }, guessed: { w3: "#888888" } });

test("every section of a building gets its color, and the others keep theirs", () => {
  const scene = { parts: [part("w1"), part("w1", "#000000"), part("r2"), part("w3"), part("w4", "#123456"), part("w5")] };
  assert.equal(paintWalls(scene, walls()), 3);
  assert.deepEqual(scene.parts.map((p) => p[6]), ["#aa5544", "#aa5544", "#e0ddd5", "#888888", "#123456", null]);
  assert.equal(paintWalls({}, walls()), 0);
});

test("the command colors the map and credits the source once", () => {
  const folder = mkdtempSync(join(tmpdir(), "walls-")), read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8"));
  try {
    writeFileSync(join(folder, "scene.json"), JSON.stringify({ parts: [part("w1"), part("w9")] }));
    writeFileSync(join(folder, "place.json"), JSON.stringify({ name: "Test", sources: [{ name: "OpenStreetMap", url: "https://www.openstreetmap.org" }] }));
    assert.equal(wallsOf(folder), null);
    assert.throws(() => addWalls(folder, () => {}), /no walls\.json/);
    writeFileSync(join(folder, "walls.json"), JSON.stringify(walls()));
    for (let i = 0; i < 2; i++) addWalls(folder, () => {});
    assert.deepEqual(read("scene.json").parts.map((p) => p[6]), ["#aa5544", null]);
    assert.deepEqual(read("place.json").sources.map((s) => s.name), ["OpenStreetMap", "Some state, 3D mesh"]);
    assert.deepEqual(checkWalls(read("walls.json"), read("place.json"), read("scene.json")), []);
  } finally { rmSync(folder, { recursive: true, force: true }); }
});

test("the check finds a missing credit, a bad color, a double and a map that wasn't colored", () => {
  const good = walls(), place = { sources: [good.source] }, scene = { parts: [part("w1", "#aa5544")] }, of = (change, p = place, s = scene) => { const w = walls(); change(w); return checkWalls(w, p, s).join("\n"); };
  assert.equal(of(() => {}), "");
  assert.match(of(() => {}, { sources: [] }), /credit it/);
  assert.match(of((w) => { delete w.read; }), /the day it was "read"/);
  assert.match(of((w) => { w.measured.w1 = "red"; }), /w1 needs a map id and a color/);
  assert.match(of((w) => { w.guessed.r2 = "#888888"; }), /r2 is both measured and guessed/);
  assert.match(of(() => {}, place, { parts: [part("w1")] }), /w1 has another color on the map/);
  assert.match(of((w) => { delete w.guessed; }), /needs "measured" and "guessed"/);
});
