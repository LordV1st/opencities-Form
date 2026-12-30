// node --test eigene-seite/aussehen.test.mjs
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

const read = (file) => readFileSync(new URL(`./seite/${file}`, import.meta.url), "utf8");
const css = read("karte.css"), scripts = readdirSync(new URL("./seite", import.meta.url), { recursive: true }).filter((f) => /\.(js|html)$/.test(f)).map(read).join("\n");
/** The colors that a rule sets, by name. */
const block = (rule) => Object.fromEntries([...css.slice(css.indexOf(rule)).split("}")[0].matchAll(/(--[\w-]+):([^;]+)/g)].map(([, name, value]) => [name, value.trim()]));
const DAY = block(":root{"), NIGHT = { ...DAY, ...block(".night,.shoots{") };

/** Red, green, blue and how much covers, each from 0 to 1. */
const colorOf = (hex) => { const h = hex.replace("#", "").padEnd(8, "f"); return [0, 2, 4, 6].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };
const over = ([r, g, b, a], under) => [r, g, b].map((v, i) => v * a + under[i] * (1 - a));
const light = (c) => { const [r, g, b] = c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [low, high] = [light(a), light(b)].sort((x, y) => x - y); return (high + 0.05) / (low + 0.05); };

test("every color that a rule or a script names is one from the top of karte.css", () => {
  const known = new Set([...css.matchAll(/(--[\w-]+)\s*:/g), ...scripts.matchAll(/["'](--[\w-]+)["']/g), ...scripts.matchAll(/(--[\w-]+):/g)].map(([, name]) => name));
  const unknown = [...new Set([...`${css}\n${scripts}`.matchAll(/var\((--[\w-]+)\)/g)].map(([, name]) => name))].filter((name) => !known.has(name));
  assert.deepEqual(unknown, [], "Since December 30, 2026: --cream is --page (or --on-accent on red), --brick is --accent (or --accent-ink for words), and --deep is --fill with --ink on it");
});

test("no rule brings back a color from before December 30, 2026", () => {
  const OLD = { "#8f2f23": "--accent", "#fff6e6": "--page", "#6b4a43": "--soft", "#f3e3cb": "--fill", "#ffe3a1": "--hover or --on", "#2a1310d9": "--tell" };
  const found = Object.entries(OLD).filter(([color]) => css.toLowerCase().replace(/--[\w-]+:[^;}]+/g, "").includes(color));
  assert.deepEqual(found.map(([color, name]) => `${color} is ${name}`), []);
});

test("words can be read on every surface, by day and by night", () => {
  for (const [when, set, behind] of [["day", DAY, [0, 0, 0]], ["night", NIGHT, [0.55, 0.55, 0.55]]]) {
    for (const [words, surfaces] of [["--ink", ["--page", "--glass", "--fill", "--hover", "--on"]], ["--soft", ["--page", "--glass", "--fill"]], ["--accent-ink", ["--page", "--fill"]], ["--on-accent", ["--accent"]], ["--told", ["--tell"]]]) {
      for (const surface of surfaces) {
        const under = over(colorOf(set[surface]), behind), ratio = contrast(over(colorOf(set[words]), under), under);
        assert.ok(ratio >= 4.5, `${when}: ${words} on ${surface} is ${ratio.toFixed(2)}`);
      }
    }
  }
});
