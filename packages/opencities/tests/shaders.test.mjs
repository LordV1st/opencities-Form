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

test("blue light from the sky turns gray with the clouds", () => {
  for (const { name, code } of shaders) assert.doesNotMatch(code, /uShade \* mix\(vec3\(/, `${name} needs overcast() around its two colors`);
});
