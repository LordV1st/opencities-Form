// node --test eigene-seite/nachgebaut.test.mjs
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { sceneIn } from "../packages/opencities/src/builder/apart.mjs";
import { added } from "./korrigieren.mjs";
import { madeFrom, PHOTOS, STATE, tappable } from "./nachgebaut.mjs";

const oelde = new URL("../places/de/oelde/", import.meta.url), json = (name) => JSON.parse(readFileSync(new URL(name, oelde), "utf8"));
const sections = [{}], map = "https://www.openstreetmap.org/way/1", state = "https://www.opengeodata.nrw.de/produkte/geobasis/3dg/";

test("a house counts as rebuilt from photos only when a source can show one", () => {
  assert.equal(madeFrom({ sections, shapeSources: [map, state] }), STATE);
  assert.equal(madeFrom({ sections, shapeSources: ["https://www.wms.nrw.de/geobasis/wms_nw_dop", map] }), STATE);
  assert.equal(madeFrom({ sections, shapeSources: [map, state, "https://commons.wikimedia.org/wiki/File:Oelde.jpg"] }), PHOTOS);
  assert.equal(madeFrom({ facts: {} }), null);
});

test("the notes that say there was no photo agree with the card", () => {
  const without = readdirSync(new URL("buildings/", oelde)).map((f) => json(`buildings/${f}`)).filter((b) => /show no outside view|show only rooms inside|No open photo of the house/.test(b.notes ?? ""));
  assert.ok(without.length > 10);
  for (const b of without) assert.equal(madeFrom(b), STATE, b.name);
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
