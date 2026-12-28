// node --test eigene-seite/haeuser.test.mjs
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { sceneIn } from "../packages/opencities/src/builder/apart.mjs";
import { discreet, isAddress, isHome, livedHouses, livedOf, streetsOf } from "./haeuser.mjs";

const place = new URL("../places/de/oelde/", import.meta.url), json = (f) => JSON.parse(readFileSync(new URL(f, place), "utf8")), streets = streetsOf(json("road-facts.json"));
const buildings = readdirSync(new URL("buildings/", place)).map((f) => json(`buildings/${f}`));

test("a name that is only an address is found, and other names stay", () => {
  for (const name of ["Geiststraße 3", "Geiststraße 3 (Tor)", "Trippenhof 2-4", "Daudenstraße 16a", "Münsterstraße 18, Halle", "Bernhard-Raestrup-Platz 2", "Simmeriss 1"]) assert.ok(isAddress(name, streets), name);
  for (const name of ["Wartehaus Gleis 5", "Alte Vikarie", "Meyers Apotheke", "Axtbach-Arena"]) assert.ok(!isAddress(name, streets), name);
});

test("a garage or a barn counts as part of a home, and a barn with a name of its own doesn't", () => {
  for (const name of ["Garage", "Haus", "Hinterhaus", "Scheune", "Schuppen", "Geiststraße 3"]) assert.ok(isHome(name, streets), name);
  for (const name of ["Burgmannenhof, Scheune", "Nebengebäude am Parkplatz", "Alte Vikarie"]) assert.ok(!isHome(name, streets), name);
});

test("no rebuilt house keeps an address in what the page loads", () => {
  const page = discreet({ buildings: Object.fromEntries(buildings.map((b) => [b.id, b])), businesses: [] }, streets), numbered = Object.values(page.buildings).filter((b) => /\d/.test(b.name ?? "")).map((b) => b.name);
  assert.deepEqual(numbered, ["Wartehaus Gleis 5"]);
  // A school may say at which street it is, because nobody lives there.
  assert.doesNotMatch(JSON.stringify(Object.values(page.buildings).filter((b) => b.name !== "Gesamtschule Oelde, Standort Bultstraße").map(({ sections: _, facts: __, ...b }) => b)), /straße|Landkreis|LordV1st/);
});

test("the page learns that a home was rebuilt, and not from which pictures", () => {
  const [home, other] = [{ name: "Geiststraße 3", shapeSources: ["https://example.org/Geiststraße"] }, { name: "Alte Vikarie" }], page = discreet({ buildings: { w1: home, w2: other } }, streets, (id) => (id === "w1" ? "nachgebaut" : null));
  assert.deepEqual(page.buildings, { w1: { made: "nachgebaut" }, w2: { name: "Alte Vikarie" } });
});

test("the houses of listed monuments that people live in are known by their map ids", () => {
  const lived = livedHouses(sceneIn(fileURLToPath(place)), livedOf(JSON.parse(readFileSync(new URL("./denkmale.json", import.meta.url), "utf8")), json("place.json").center));
  // These four have a name on the map, so the page showed their address: two in Stromberg, a mill in Lette and a forester's house.
  for (const id of ["w751516095", "w751516088", "w61595211", "w64830052"]) assert.ok(lived.has(id), id);
  // The church on the market and the distillery in the middle of the town.
  for (const id of ["w37421696", "w346627684"]) assert.ok(!lived.has(id), id);
  assert.ok(lived.size > 60 && lived.size < 160, String(lived.size));
  // A 3D model takes the place of its house on the map. Its corners are in decimeters, and those of a house in half meters.
  const yard = [{ id: "1", ring: [[0, 0], [20, 0], [20, 20], [0, 20]] }], model = (id, east) => ({ id, corners: [east, 0, 50, 100, 0, 0, 0, 0, 100] });
  assert.deepEqual([...livedHouses({ buildings: [["w1", 9, 100, 100, 120, 100, 120, 120]], models: [model("w2", 50), model("w3", 450)] }, yard)], ["w2"]);
});
