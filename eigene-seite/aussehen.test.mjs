// node --test eigene-seite/aussehen.test.mjs
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { contrastOf } from "./hell.mjs";

const read = (file) => readFileSync(new URL(`./seite/${file}`, import.meta.url), "utf8").replace(/\/\*[^]*?\*\//g, "");
const css = read("karte.css"), scripts = readdirSync(new URL("./seite", import.meta.url), { recursive: true }).filter((f) => /\.(js|html)$/.test(f)).map(read).join("\n");
/** What a rule sets, by name. */
const block = (text, rule) => Object.fromEntries([...text.slice(text.indexOf(`${rule}{`)).split("}")[0].matchAll(/(--[\w-]+):([^;]+)/g)].map(([, name, value]) => [name, value.trim()]));
const DAY = block(css, ":root,#round-stage"), NIGHT = { ...DAY, ...block(css, ".night") };

/** Red, green, blue and how much covers, each from 0 to 1. */
const colorOf = (hex) => { const h = hex.slice(1), all = h.length < 6 ? h.replace(/./g, "$&$&") : h; return [0, 2, 4, 6].map((i) => parseInt(all.padEnd(8, "f").slice(i, i + 2), 16) / 255); };
const over = ([r, g, b, a], under) => [r, g, b].map((v, i) => v * a + under[i] * (1 - a));

/** The names of before December 30, 2026, which older branches still bring along. */
const RENAMED = "--cream or #fff6e6 is --page now (--on-accent on red), --brick or #8f2f23 is --accent (--accent-ink for words), --deep is --fill with --ink on it, #6b4a43 is --soft, #f3e3cb is --fill, #ffe3a1 is --hover, and gold for what is chosen is --accent or --on";
/** What keeps its own color by day and at night: a picture, a mark on the map, the photo mode, or a color that means something. */
const FIXED = ["#plan", "#shoot", "#frame", "#ring", "#aim svg", "#aim::after", "#round-stage", "#round-stage.space", ".badge", ".many i", ".legend .ring", ".legend .ref", ".gauge li b", "dialog::backdrop"];

test("every variable that a rule or a script names exists", () => {
  const known = new Set([...css.matchAll(/(--[\w-]+)\s*:/g), ...scripts.matchAll(/["'](--[\w-]+)["']/g), ...scripts.matchAll(/(--[\w-]+):/g)].map(([, name]) => name));
  const unknown = [...new Set([...`${css}\n${scripts}`.matchAll(/var\((--[\w-]+)\)/g)].map(([, name]) => name))].filter((name) => !known.has(name));
  assert.deepEqual(unknown, [], RENAMED);
});

test("every rule takes its colors from the top of karte.css, or it would be wrong at night", () => {
  const own = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, , sets]) => sets.split(";").some((line) => /^\s*(color|background(-color|-image)?|border(-\w+)*|outline(-color)?|fill|stroke|accent-color)\s*:/.test(line) && /#[\da-f]{3,8}\b|\b(rgb|hsl)a?\(|\b(white|black)\b/i.test(line.replace(/url\([^)]*\)/g, ""))));
  assert.deepEqual(own.map(([, rule]) => rule.trim()).filter((rule) => !FIXED.includes(rule)), [], RENAMED);
});

test("the pages with the legal texts have the same colors, by day and on a dark device", () => {
  const text = read("text.css"), day = block(text, ":root"), dark = block(text.slice(text.indexOf("prefers-color-scheme:dark")), ":root");
  for (const [name, value] of Object.entries(day)) { assert.equal(value, DAY[name], name); assert.equal(dark[name] ?? value, NIGHT[name], `${name} in the dark`); }
  for (const color of [DAY, NIGHT].map((set) => set["--page"])) assert.ok(read("rahmen.html").includes(`content="${color}"`), `${color} for the bars of the browser`);
});

test("no words are smaller than 12 pixels", () => {
  for (const file of ["karte.css", "text.css", "eingang.css", "../../packages/opencities/src/engine/bus-card.ts"]) assert.deepEqual([...read(file).matchAll(/font(?:-size)?:[^;}]*?([\d.]+)px/g)].filter(([, size]) => size > 0 && size < 12).map(([all]) => all), [], file);
});

test("words can be read on every surface, by day and at night", () => {
  // Behind the glass lies the map: at its darkest by day, and with bright windows at night.
  for (const [when, set, behind] of [["day", DAY, [0, 0, 0]], ["night", NIGHT, [0.55, 0.55, 0.55]]]) {
    for (const [words, surfaces] of [["--ink", ["--page", "--glass", "--fill", "--hover", "--on"]], ["--soft", ["--page", "--glass", "--fill"]], ["--accent-ink", ["--page", "--fill"]], ["--on-accent", ["--accent"]], ["--told", ["--tell"]]]) {
      for (const surface of surfaces) {
        const under = over(colorOf(set[surface]), behind), ratio = contrastOf(over(colorOf(set[words]), under), under);
        assert.ok(ratio >= 4.5, `${when}: ${words} on ${surface} is ${ratio.toFixed(2)}`);
      }
    }
  }
});
