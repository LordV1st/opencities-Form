import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { KINDS, ON_REQUEST, partsOf } from "./browser.mjs";

test("every kind of check in the browser runs by itself, or says that it doesn't", () => {
  const [, ports] = readFileSync(new URL("pruefen.mjs", import.meta.url), "utf8").match(/^const PORTS = \{(.*?)\}/m), there = [...ports.matchAll(/(\w+): /g)].map(([, kind]) => kind);
  assert.deepEqual([...Object.keys(KINDS), ...ON_REQUEST].sort(), there.sort(), "Write the new kind into KINDS or ON_REQUEST in browser.mjs");
});

test("the parts have every check once, and take about the same time", () => {
  for (const count of [1, 3, 4]) {
    const parts = partsOf(count), minutes = parts.map((kinds) => kinds.reduce((n, kind) => n + KINDS[kind], 0));
    assert.equal(parts.length, count);
    assert.deepEqual(parts.flat().sort(), Object.keys(KINDS).sort());
    assert.ok(Math.max(...minutes) - Math.min(...minutes) <= 5, `The parts take ${minutes} minutes`);
  }
});
