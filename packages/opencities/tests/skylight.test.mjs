import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { test } from "node:test";
import { LEVELS, skylight, WIDER } from "../src/engine/skylight-shader.ts";
import { gainsAt, squareFor } from "../src/engine/skylight.ts";
import { hourOf } from "../src/engine/light.ts";
import { leavesOn } from "../src/engine/seasons.ts";
import { CONE, OAK, USUAL } from "../src/engine/tree-shapes.mjs";
import { bareOn, nameOf } from "../src/engine/trees.ts";

test("the light between the houses is worked out around the spot people look at", () => {
  for (const size of [512, 1024]) for (const distance of [2, 60, 400, 3000]) for (const [x, z] of [[0, 0], [-1130.4, 835.2], [4211, -3077]]) {
    const [near, wide] = Array.from({ length: LEVELS }, (_, level) => squareFor(level, x, z, distance, size));
    for (const s of [near, wide]) {
      assert.ok(Math.abs(s.x - x) < s.half * 0.2 && Math.abs(s.z - z) < s.half * 0.2, `${distance} m away, the square at ${s.x}, ${s.z} is beside the spot`);
      const pixel = (2 * s.half) / size;
      assert.equal(Math.round(s.x / pixel), s.x / pixel, "a square that moves would shimmer unless it moves by whole pixels");
    }
    assert.equal(wide.half, near.half * WIDER);
  }
  assert.ok(squareFor(0, 0, 0, 2, 1024).half < squareFor(0, 0, 0, 900, 1024).half, "from far away it covers more");
  for (const level of [0, 1]) {
    const { half } = squareFor(level, 0, 0, 210, 1024), after = (distance) => squareFor(level, 0, 0, distance, 1024, half).half;
    assert.ok(squareFor(level, 0, 0, 220, 1024).half > half); assert.deepEqual([after(220), after(110)], [half, half], "a small zoom back and forth makes nothing again");
    assert.ok(after(260) > half, "farther away it covers more all the same");
  }
  assert.equal(squareFor(0, 0, 0, 1e5, 1024).half, squareFor(0, 0, 0, 5000, 1024).half, "but never more than the city needs");
});

test("a shader can call the same functions with and without the light between the houses", () => {
  const [on, off] = skylight.split("#endif")[0].split("#else"), names = (part) => [...new Set([...part.matchAll(/^ {2}(?:float|vec3|void) (\w+)\((.*?)\) \{/gm)].map(([, name, given]) => `${name} ${given.split(",").map((g) => g.trim().split(" ").slice(0, -1).join(" ")).join(",")}`))].sort();
  const plain = names(off), all = names(on);
  assert.deepEqual(plain.map((n) => n.split(" ")[0]), ["covered", "crowned", "footed", "grounded", "leafy", "lookAround", "lookAround", "skylit", "skylit"]);
  for (const name of plain) assert.ok(all.includes(name), `${name} is missing with SKYLIGHT`);
});

test("where no sun makes up for darker corners, the light from the sky does", () => {
  for (const used of [0, 1]) {
    const shade = [1, 0.5, 0.14, 0].map((straight) => gainsAt(used, straight).shade);
    assert.deepEqual(shade, [...shade].sort(), "more clouds never make the shade darker");
    assert.ok(shade[3] > shade[0]);
  }
  const straight = (time) => hourOf(time).straight, moon = { up: 40, toward: 180, lit: 1 };
  assert.deepEqual(["afternoon", "sunset", "night", { up: 40, toward: 200 }, { up: 3, toward: 250 }, { up: -4.5, toward: 250 }].map(straight), [1, 1, 1, 1, 1, 0]);
  assert.deepEqual([moon, { ...moon, up: -5 }].map((m) => straight({ up: -30, toward: 0, moon: m })), [1, 0], "a night without a moon has only the light of the sky");
});

test("a surface that asks for the light around it looks around first", async () => {
  const folder = new URL("../src/engine/", import.meta.url), { sunlight } = await import("../src/engine/shaders.ts");
  let seen = 0;
  for (const file of readdirSync(folder).filter((f) => /shaders\.ts$/.test(f))) for (const [name, text] of Object.entries(await import(new URL(file, folder)))) {
    if (typeof text !== "string" || !text.includes(sunlight) || text === sunlight || !/\b(?:reached|skylit|crowned)\(/.test(text.replace(sunlight, ""))) continue;
    seen++;
    assert.ok(text.replace(sunlight, "").includes("lookAround("), `${name} in ${file} would get the light of an open field. Call lookAround() first, or unblocked() where shadows of trees don't matter`);
  }
  assert.ok(seen > 8, `only ${seen} shaders use the light`);
});

test("trees without leaves shade nothing, and the ones that stay green always do", () => {
  const bare = (day, shape, tall = 14, conifers = false) => bareOn(leavesOn({ day })).includes(nameOf(shape, tall, conifers));
  for (const shape of [USUAL, OAK]) for (const tall of [4, 14]) assert.deepEqual([20, 80, 200, 350].map((day) => bare(day, shape, tall)), [true, true, false, true]);
  assert.equal(nameOf(CONE, 14, true), null);
  assert.ok(![20, 200].some((day) => bare(day, CONE, 14, true)));
  assert.deepEqual(bareOn(null), [], "a map that shows no day has all its leaves");
});
