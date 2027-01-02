// A shader that doesn't compile only leaves a hole in the map, and no test here compiles one. This finds the most likely reason in the shader files, without a browser.
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { test } from "node:test";

const engine = new URL("../src/engine/", import.meta.url), shaders = [];
for (const file of readdirSync(engine).filter((f) => /shaders?\.ts$/.test(f))) {
  for (const [name, text] of Object.entries(await import(new URL(file, engine)))) if (typeof text === "string") shaders.push({ name: `${name} in ${file}`, code: text.replace(/\/\/.*|\/\*[^]*?\*\//g, "") });
}

test("the shader files declare the uniforms that they read", () => {
  // Pieces for other shaders may leave a uniform to them.
  const whole = shaders.filter((s) => s.code.includes("void main"));
  assert.ok(whole.length > 100);
  for (const { name, code } of whole) for (const uniform of new Set(code.match(/\bu[A-Z]\w*/g))) assert.match(code, new RegExp(`\\buniform [^;]*\\b${uniform}\\b`), `${name} lacks ${uniform}`);
});

test("a uniform has one type in both halves of a shader", () => {
  // Both halves are usually in one file. With two types the shader doesn't link, and what it draws is missing, as the water of a heavy rain once was.
  const types = new Map();
  for (const { name, code } of shaders) for (const [, type, names] of code.matchAll(/\buniform\s+(?:(?:low|medium|high)p\s+)?(\w+)\s+([^;]+);/g)) for (const uniform of names.match(/\bu[A-Z]\w*/g) ?? []) {
    const key = `${uniform} in ${name.split(" in ")[1]}`;
    assert.equal(types.get(key) ?? type, type, key);
    types.set(key, type);
  }
  assert.ok(types.size > 100);
});

test("no shader names anything with a word that GLSL keeps for itself", () => {
  // Such a shader doesn't compile, although the word means nothing yet. All houses of a city were gone once, because of "cast".
  const kept = "active|asm|cast|class|common|double|enum|extern|external|filter|fixed|goto|half|inline|input|interface|long|namespace|noinline|output|packed|partition|public|resource|sizeof|static|subroutine|superp|template|this|typedef|union|unsigned|using|volatile";
  for (const { name, code } of shaders) assert.doesNotMatch(code, new RegExp(`\\b(?:float|int|bool|[ib]?vec[234]|mat[234])\\s+(?:[^;{}]*,\\s*)?(?:${kept})\\b\\s*[=,;)]`), name);
});

test("blue light from the sky turns gray with the clouds", () => {
  for (const { name, code } of shaders) assert.doesNotMatch(code, /uShade \* mix\(vec3\(/, `${name} needs overcast() around its two colors`);
});

test("passing clouds reach flat ground and the crops that stand up close by", async () => {
  const { flatFragment, beyondFragment } = await import("../src/engine/shaders.ts");
  const { plantVertex, plantFragment, thingVertex, thingFragment } = await import("../src/engine/field-shaders.ts");
  // Flat maps have no house shadow map. Check the branch that runs without LEVEL.
  assert.match(flatFragment, /#else\s+c = inShade\(c, pastClouds\(vPos\)/);
  assert.match(beyondFragment, /inShade\(c, pastClouds\(vPos\)/);
  for (const [vertex, fragment] of [[plantVertex, plantFragment], [thingVertex, thingFragment]]) {
    assert.match(vertex, /float sun = pastClouds\(p\)/);
    assert.match(vertex, /vAround = lightAtRoot\(aAt.xyz\)/);
    assert.match(fragment, /inShade\(c, vAround.a, uStorm\)/);
  }
});
