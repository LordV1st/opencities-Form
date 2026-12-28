// node --test eigene-seite/stolpersteine.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { metersFrom } from "../packages/opencities/src/builder/geo.mjs";
import { canWrite } from "../packages/opencities/src/engine/stone-plates.ts";
import { REACH } from "../packages/opencities/src/engine/stone-shapes.ts";
import { closest } from "./seite/blick.js";
import { plain, search } from "./seite/suche.js";

const text = readFileSync(new URL("./stolpersteine.json", import.meta.url), "utf8"), file = JSON.parse(text);
// The page is bundled, and there a JSON file needs no more than its name.
registerHooks({ resolve: (name, context, next) => ({ ...next(name, context), ...(name.endsWith(".json") && { importAttributes: { type: "json" } }) }) });
globalThis.document ??= { createElement: () => ({}) };
const { cardOfPlace, cardOfStone, found, lineOf, nameOf, placesOf, poseOf } = await import("./seite/stolpersteine.js"), { AROUND, stolper } = await import("./seite/themen/stolper.js");
const places = placesOf(file), people = places.flatMap((p) => p.people), apart = (a, b) => Math.hypot(...metersFrom(a)(b));

test("53 stones lie at ten places, eight in Oelde and two in Stromberg", () => {
  assert.equal(people.length, 53);
  assert.deepEqual(["Oelde", "Stromberg"].map((town) => places.filter((p) => p.town === town).length), [8, 2]);
  assert.equal(new Set(people.map((p) => p.id)).size, 53);
  assert.equal(new Set(people.map((p) => p.name)).size, 53, "nobody is there twice");
});

test("every inscription can be written, and says when someone was born and what happened to them", () => {
  for (const { said, name } of people) {
    for (const line of said) assert.ok(canWrite(line), `${name}: ${line}`);
    assert.equal(said.filter((l) => /^JG\. 1[89]\d\d$/.test(l)).length, 1, name);
    assert.match(said.at(-1), /^(ÜBERLEBT|ERMORDET.*|AUSCHWITZ|THERESIENSTADT|STUTTHOF|RIGA|SCHICKSAL UNBEKANNT|13\.1\.1939|\?\?\?)$/, name);
  }
});

test("what the stones say stays as it is on them, also where a list says something else", () => {
  const says = (name) => people.find((p) => p.name === name).said;
  assert.ok(says("Willy Weinberg").includes("HOLLAND"));
  assert.ok(says("Jenny Hope").includes("GEB. BAUM"));
  assert.ok(says("Fritz Hope").includes("JG. 1906"));
  assert.ok(says("Erna Steinberg").includes("FLUCHT 1936"));
  assert.deepEqual(says("Lucie Levy"), ["LUCIE LEVY", "GEB. HOPE", "JG. 1896", "DEPORTIERT 1941", "ERMORDET IN", "THERESIENSTADT"]);
  assert.equal(nameOf({ name: ["HANS-JOACHIM", "HOFFMANN"] }), "Hans-Joachim Hoffmann");
});

test("nothing on the page or in its files tells which house it is", () => {
  const shown = JSON.stringify(places.flatMap((p) => [p.id, p.street, lineOf(p), cardOfPlace(p, file.laid), ...p.people.map((x) => cardOfStone(x, p, file.begins).rows)]));
  for (const word of ["Hausnummer", "Nr."]) assert.ok(!shown.includes(word));
  for (const { id, street } of places) { assert.doesNotMatch(id, /\d/); assert.doesNotMatch(street, /\d/); }
});

test("no stone or cobble lies on another, and all of them lie in their hole", () => {
  for (const { id, groups } of file.places) for (const { stones, set, reach = REACH } of groups) {
    const all = [...stones.map(({ at: [x, y] }) => [x, y, 96, 96]), ...(set.cobbles?.stones ?? [])].map(([x, y, w, h]) => [x - w / 2, y - h / 2, x + w / 2, y + h / 2]);
    all.forEach((a, i) => { for (const b of all.slice(0, i)) assert.ok(Math.min(a[2], b[2]) - Math.max(a[0], b[0]) < 3 || Math.min(a[3], b[3]) - Math.max(a[1], b[1]) < 3, `${id}: ${a} and ${b}`); });
    const [l, t, r, b] = set.hole ?? [-reach[0] / 2, -reach[1] / 2, reach[0] / 2, reach[1] / 2];
    for (const a of all) assert.ok(a[0] > l - 8 && a[1] > t - 8 && a[2] < r + 8 && a[3] < b + 8, `${id}: ${a} lies outside`);
  }
});

test("the map and the page agree where a stone is, and the view reads it from the front", () => {
  // Looking east, to the right is south, and toward the reader is west.
  const [{ people: [right], at: middle }] = placesOf({ places: [{ id: "a", street: "A", town: "Oelde", groups: [{ at: [51.8, 8.1], facing: 90, stones: [{ at: [1000, 500], name: ["A B"], then: ["JG. 1900"] }] }] }] });
  const [east, north] = metersFrom([51.8, 8.1])(right.spot);
  assert.ok(Math.abs(north + 1) < 0.02 && Math.abs(east + 0.5) < 0.02, `${east} ${north}`);
  assert.deepEqual(middle, right.spot);
  for (const place of places) for (const high of [false, true]) {
    const far = poseOf({ place }, high), near = poseOf({ place, person: place.people[0] }, high);
    assert.ok(near.distance >= 0.5 && near.distance < far.distance && far.distance < 7, place.id);
    assert.equal(near.facing, place.people[0].group.facing);
  }
});

test("the theme shows the places near where people look, before its file is here", () => {
  for (const { at, town } of places) { const [a, b] = town === "Oelde" ? AROUND.slice(0, 2) : AROUND.slice(2); for (const k of [0, 1]) assert.ok(at[k] > Math.min(a[k], b[k]) && at[k] < Math.max(a[k], b[k]), town); }
  for (const from of [places[0].at, places.at(-1).at]) assert.equal(closest(AROUND, (at) => apart(from, at), 2).length, 2);
});

test("the search finds everyone by name, and every place", async () => {
  const entries = await stolper.entries(), names = (q) => search(entries, plain(q)).map((e) => e.name);
  assert.equal(entries.length, 63);
  assert.ok(names("Selma Schreiber").includes("Selma Schreiber"));
  assert.ok(names("Stolpersteine Wallstraße").includes("Stolpersteine Wallstraße"));
  for (const e of entries) assert.equal((({ place, person }) => (person ?? place).id)(stolper.find(e.inside)), e.inside);
});
