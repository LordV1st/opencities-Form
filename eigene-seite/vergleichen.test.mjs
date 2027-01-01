// node --test eigene-seite/vergleichen.test.mjs
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { areasOf, differencesOf, filesOf, putTogether, stepsFrom, sumOf, writeParcel } from "./vergleichen.mjs";

const PLACE = "places/de/oelde", trees = (...t) => Buffer.from(Int16Array.from(t).buffer), part = (id, x, y) => [20, 0, 0, 0, 0, 0, "", "", 1, id, x, y, x + 20, y, x + 20, y + 20];
/** A small page: a program in two files, two lists, a text and a map with one square. */
const page = (more = {}, made = "aaaaaaaaaaaa") => ({
  "index.html": `<body data-version="Version 3 · Build 28.12.2026, 01:45 · 52dc5a4a"><script src="./app/karte-AAAA1111.js"></script><link href="./${PLACE}/squares/${made}/base.json">`, "quellen.html": "Stand 1. Januar 2027", "_worker.js": "live()",
  "app/karte-AAAA1111.js": 'import"./chunk-BBBB2222.js";import("./orte-CCCC3333.js");start()', "app/chunk-BBBB2222.js": "draw()", "app/orte-CCCC3333.js": "[1]",
  [`${PLACE}/place.json`]: { center: [51.8, 8.1], reach: 500, sources: [], squares: { made, spots: [{ key: "16_1_1", box: [0, 0, 400, 400] }] } },
  [`${PLACE}/scene.json`]: { parts: [part("w1", 100, 100), part("w2", -800, 0)], hills: { half: 160, across: 3, low: 60, steps: [100, 0, 0, 0, 0, 0, 0, 0, 0] } },
  [`${PLACE}/trees.bin`]: trees(100, 100, 80), [`${PLACE}/street-things.json`]: { read: "2027-01-01", signs: [[10, 20, 0, "250"]] }, [`${PLACE}/rails.json`]: { tracks: [1] },
  [`${PLACE}/squares/${made}/16_1_1.json`]: "houses", [`${PLACE}/squares/${made}/base.json`]: { hills: {} }, ...more,
});
const folder = (files) => { const into = mkdtempSync(join(tmpdir(), "seite-")); for (const [f, text] of Object.entries(files)) if (text !== null) { mkdirSync(dirname(join(into, f)), { recursive: true }); writeFileSync(join(into, f), typeof text === "string" || Buffer.isBuffer(text) ? text : JSON.stringify(text)); } return into; };
const changes = (more, made) => differencesOf(folder(page()), folder(page(more, made)));

test("a sign and a tree are one spot, and the program counts as the same under a new name", () => {
  const found = changes({
    "index.html": `<body data-version="Version 4 · Build 02.02.2027, 12:00 · 1234abcd+"><script src="./app/karte-DDDD4444.js"></script><link href="./${PLACE}/squares/bbbbbbbbbbbb/base.json">`, "quellen.html": "Stand 2. Februar 2027",
    "app/karte-AAAA1111.js": null, "app/orte-CCCC3333.js": null, "app/karte-DDDD4444.js": 'import"./chunk-BBBB2222.js";import("./orte-EEEE5555.js");start()', "app/orte-EEEE5555.js": "[1,2]",
    [`${PLACE}/trees.bin`]: trees(100, 100, 80, 40, 60, 50), [`${PLACE}/street-things.json`]: { read: "2027-01-02", signs: [[10, 20, 0, "250"], [200, 300, 90, "274-30"]] },
  }, "bbbbbbbbbbbb");
  assert.deepEqual([found.full, found.notes], [[], []]);
  assert.equal(found.areas.length, 1);
  assert.deepEqual(found.areas[0].what, { Baum: 1, Schild: 1 });
  const [lat, lon] = found.areas[0].at;
  assert.ok(Math.abs((lat - 51.8) * 111320 - 30) < 0.1 && Math.abs((lon - 8.1) * 111320 * Math.cos((51.8 * Math.PI) / 180) - 20) < 0.1);
  assert.deepEqual(found.steps.renamed.map(([a]) => a.split("/").at(-1)), ["16_1_1.json", "base.json"], "a square with a new path isn't sent again");
});
test("a preview is the same program as the public page, which also names its address", () => {
  const text = page()["index.html"], named = (home) => `<meta property="og:url" content="${home}/">\n<meta property="og:image" content="${home}/teilen.jpg">\n<meta name="twitter:card" content="summary_large_image">\n<link rel="canonical" href="${home}/">\n${text}`;
  for (const other of [text, named("https://oelde-in-3d.pages.dev")]) assert.deepEqual(differencesOf(folder(page({ "index.html": named("https://oelde-in-3d.de") })), folder(page({ "index.html": other }))).full, []);
  // Still it says so, because a preview must not become the public page.
  const notes = (a, b) => differencesOf(folder(page({ "index.html": a })), folder(page({ "index.html": b }))).notes.join(), home = named("https://oelde-in-3d.de");
  assert.match(notes(home, text), /keine Adresse mehr/); assert.match(notes(home, named("https://oelde-in-3d.pages.dev")), /jetzt https:\/\/oelde-in-3d\.pages\.dev/); assert.equal(notes(home, home), "");
});
test("what changes everywhere needs the full check", () => {
  for (const [more, words] of [
    [{ "app/chunk-BBBB2222.js": "draw(2)" }, /Programm der Seite ist anders: app\/chunk\.js/], [{ "_worker.js": "live(2)" }, /_worker\.js/], [{ "index.html": page()["index.html"] + "<p>" }, /index\.html/],
    [{ [`${PLACE}/rails.json`]: { tracks: [2] } }, /rails\.json/], [{ [`${PLACE}/rails.json`]: null }, /rails\.json/],
    [{ [`${PLACE}/squares/aaaaaaaaaaaa/16_1_1.json`]: "others" }, /squares\/16_1_1\.json/],
    [{ [`${PLACE}/scene.json`]: { ...page()[`${PLACE}/scene.json`], roads: [[1]] } }, /scene\.json: roads/],
    [{ [`${PLACE}/trees.bin`]: trees(100, 100, 80, ...Array.from({ length: 8 }, (_, i) => [i * 200, 0, 50]).flat()) }, /reicht \d+ m weit/],
  ]) assert.match(changes(more).full.join("\n"), words);
  const roofs = (mark, more) => ({ [`app/daecher-${mark}.js`]: `export default"./daecher-${mark}.json"`, [`app/daecher-${mark}.json`]: more });
  assert.deepEqual(differencesOf(folder(page(roofs("AAAA5555", "[1]"))), folder(page(roofs("BBBB6666", "[1,2]")))).full, [], "a new house has other roofs");
  assert.deepEqual(changes({ "quellen.html": "Neu" }).notes, ["Der Text von quellen.html ist anders."]);
});
test("a house and the ground are found where they are", () => {
  const scene = page()[`${PLACE}/scene.json`], found = changes({ [`${PLACE}/scene.json`]: { ...scene, parts: [part("w1", 100, 100), part("w2", -800, 0), part("w3", 200, 200)], hills: { ...scene.hills, steps: [100, 0, 0, 0, 0, 0, 0, 0, 5] } }, [`${PLACE}/squares/aaaaaaaaaaaa/16_1_1.json`]: "more houses" });
  assert.deepEqual(found.full, []);
  assert.deepEqual(found.areas.map((a) => a.what), [{ Haus: 3 }, { Boden: 1 }]);
  const plain = changes({ [`${PLACE}/scene.json`]: { ...scene, buildings: [["w9", 26, 200, 200, 220, 200, 220, 220]] } });
  assert.deepEqual([plain.full, plain.areas.map((a) => a.what)], [[], [{ Haus: 3 }]], "a plain block begins with its height");
  assert.equal(areasOf([{ at: [0, 0], what: "a" }, { at: [300, 0], what: "b" }, { at: [150, 0], what: "c" }], 160).length, 1, "a spot between two joins them");
});
test("a place where the ground is cut open is found where it is", () => {
  const base = `${PLACE}/squares/aaaaaaaaaaaa/base.json`, pit = (up) => ({ hills: { pits: [{ edge: [[100, -50], [104, -50], [104, -46]], floor: [[[100, -50, up], [104, -50, up], [104, -46, up]]] }] } });
  assert.deepEqual([changes({ [base]: pit(1) }).full, changes({ [base]: pit(1) }).areas.map((a) => a.what)], [[], [{ Boden: 3 }]]);
  const found = differencesOf(folder(page({ [base]: pit(1) })), folder(page({ [base]: pit(2) })));
  assert.deepEqual(found.areas.map((a) => a.what), [{ Boden: 6 }], "a floor at another height, as it was and as it is");
  assert.ok(Math.abs((found.areas[0].at[0] - 51.8) * 111320 - 48) < 1, "in meters, and south is down");
  assert.deepEqual(differencesOf(folder(page({ [base]: pit(1) })), folder(page({ [base]: pit(1) }))).areas, []);
});
test("a landmark whose picture is packed anew is found where it stands", () => {
  const scene = { ...page()[`${PLACE}/scene.json`], models: [{ name: "rathaus", near: [1000, 2000] }] }, place = page()[`${PLACE}/place.json`], old = { [`${PLACE}/scene.json`]: scene, [`${PLACE}/near/rathaus-small.bin`]: "a", [`${PLACE}/near/rathaus.bin`]: "a" };
  const found = differencesOf(folder(page(old)), folder(page({ ...old, [`${PLACE}/place.json`]: { ...place, astc: ["rathaus"] }, [`${PLACE}/near/rathaus-astc.bin`]: "b" })));
  assert.deepEqual([found.full, found.areas.map((a) => a.what)], [[], [{ Modell: 2 }]]);
});
test("a package of changes makes the new version from the old one, and only from that", () => {
  const before = folder(page()), after = folder(page({ [`${PLACE}/trees.bin`]: trees(100, 100, 90), "app/orte-CCCC3333.js": null, "app/orte-EEEE5555.js": "[3]" }, "bbbbbbbbbbbb")), parcel = mkdtempSync(join(tmpdir(), "paket-")), found = differencesOf(before, after);
  writeParcel(after, parcel, found);
  const into = join(parcel, "neu"), made = putTogether(before, parcel, into);
  assert.equal(sumOf(made), sumOf(filesOf(after)));
  assert.match(readFileSync(join(parcel, "weg.txt"), "utf8"), /^app\/orte-CCCC3333\.js$/m);
  assert.ok(!filesOf(parcel).has(`dateien/${PLACE}/scene.json`), "what stayed the same isn't in it");
  assert.throws(() => putTogether(after, parcel, join(parcel, "falsch")), /These changes are for the version/);
  rmSync(into, { recursive: true });
  writeFileSync(join(parcel, "dateien", PLACE, "trees.bin"), "broken");
  assert.throws(() => putTogether(before, parcel, into), /not what the package says/);
  assert.ok(!existsSync(into), "a version that is wrong isn't left behind for the next time");
  assert.deepEqual(stepsFrom(new Map([["a", "1"]]), new Map([["a", "1"], ["b", "1"]])), { fresh: [], renamed: [["a", "b"]], gone: [] });
});
