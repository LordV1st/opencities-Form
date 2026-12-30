import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { KINDS, ON_REQUEST, partsOf, TOO_SLOW } from "./browser.mjs";

test("every kind of check in the browser runs by itself, or says that it doesn't", () => {
  const [, ports] = readFileSync(new URL("pruefen.mjs", import.meta.url), "utf8").match(/^const PORTS = \{(.*?)\}/m), there = [...ports.matchAll(/(\w+): /g)].map(([, kind]) => kind);
  assert.deepEqual([...Object.keys(KINDS), ...ON_REQUEST].sort(), there.sort(), "Write the new kind into KINDS or ON_REQUEST in browser.mjs");
});

test("the parts have every check of GitHub once, and take about the same time", () => {
  const there = Object.keys(KINDS).filter((kind) => !TOO_SLOW.includes(kind)).sort();
  for (const count of [1, 4, 6, 12]) {
    const parts = partsOf(count), minutes = parts.map((kinds) => kinds.reduce((n, kind) => n + KINDS[kind], 0)), all = minutes.reduce((a, b) => a + b);
    assert.equal(parts.length, count);
    assert.deepEqual(parts.flat().sort(), there);
    assert.ok(Math.max(...minutes) <= Math.max(all / count, ...Object.values(KINDS)) + 5, `The parts take ${minutes} minutes`);
  }
});

test("GitHub does every part", () => {
  const [, list] = readFileSync(new URL("../.github/workflows/oelde.yml", import.meta.url), "utf8").match(/teil: \[(.*)\]/), parts = list.split(", ");
  assert.deepEqual(parts, parts.map((_, i) => `${i + 1}/${parts.length}`));
});
