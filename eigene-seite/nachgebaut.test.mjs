// node --test eigene-seite/nachgebaut.test.mjs
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { sceneIn } from "../packages/opencities/src/builder/apart.mjs";
import { added } from "./korrigieren.mjs";
import { madeFrom, photographersOf, REBUILT, tappable } from "./nachgebaut.mjs";

const oelde = new URL("../places/de/oelde/", import.meta.url), json = (name) => JSON.parse(readFileSync(new URL(name, oelde), "utf8"));
const buildings = readdirSync(new URL("buildings/", oelde)).map((f) => json(`buildings/${f}`)), photo = "https://commons.wikimedia.org/wiki/File:Bahnhof_Oelde.jpg";

test("the card says that a house was rebuilt, and not from which pictures", () => {
  assert.equal(madeFrom({ sections: [{}], shapeSources: [photo] }), REBUILT);
  assert.equal(madeFrom({ facts: {} }), null);
});

test("the page of sources names everyone who took a photo, once and by license", () => {
  assert.deepEqual(photographersOf([photo, photo, "https://www.openstreetmap.org/way/1"]), { credits: { "CC-BY-SA-4.0": new Set(["Stefan Flöper"]) }, unknown: [] });
  assert.deepEqual(photographersOf(["https://commons.wikimedia.org/wiki/File:Neues_Foto.jpg", "https://commons.wikimedia.org/wiki/Category:Oelde"]).unknown, ["Neues Foto", "/wiki/Category:Oelde"]);
  assert.deepEqual(photographersOf([...buildings, ...added].flatMap((b) => b.shapeSources ?? [])).unknown, []);
});

test("a new house that the map doesn't have yet can be tapped", () => {
  const scene = sceneIn(fileURLToPath(oelde)), given = JSON.parse(tappable(JSON.stringify(scene), added)).models;
  for (const { model, name, address, made, source, shapeSources } of added) {
    assert.ok(existsSync(new URL(`models/${model}.json`, oelde)), model);
    assert.equal(scene.models.find((m) => m.name === model).id, undefined, `${model} has an id by now, so take it out of korrekturen.json`);
    assert.equal(given.find((m) => m.name === model).id, model);
    assert.ok(name && address && made && shapeSources.length && /^https:/.test(source), model);
  }
  assert.deepEqual(given.map((m) => (added.some((a) => a.model === m.name) ? undefined : m.id)), scene.models.map((m) => m.id));
});
