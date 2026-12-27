// node --test eigene-seite/tours.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { card, found, lengthOf, nameOf } from "./seite/themen/tours.js";
import { search } from "./seite/suche.js";

const { routes, nodes } = JSON.parse(readFileSync(new URL("../places/de/oelde/trails.json", import.meta.url), "utf8")), of = (id, beside = []) => ({ ...routes.find((r) => r.id === id), beside }), plain = (s) => s.replaceAll("\u00a0", " ");
const { orte } = JSON.parse(readFileSync(new URL("./orte.json", import.meta.url), "utf8")), all = [...orte.map(([name, kind]) => ({ name, kind })), ...found({ routes, nodes })];

test("a route has its sign in its name, and says how much of it is on the map", () => {
  assert.equal(nameOf(of("x22")), "X22 Münster–Lippstadt");
  assert.equal(plain(lengthOf(of("werse"))), "23 km auf dieser Karte");
  assert.equal(plain(lengthOf(of("pflaumen"))), "10,4 km lang", "a round walk is on the map as a whole");
});

test("the card names the other routes on the same way, and the next junctions", () => {
  const says = (t) => card(t, routes).rows.map(([label, value]) => plain(`${label}: ${value}`));
  assert.deepEqual(says(of("werse", ["schloesser"])), ["Art: Radroute", "Länge: 23 km auf dieser Karte", "Hier auch: 100 Schlösser Route"]);
  assert.deepEqual(says(of("x22")), ["Art: Fernwanderweg", "Länge: 27 km auf dieser Karte"]);
  const sign = nodes.find((n) => n.ref === "73");
  assert.equal(card(sign, routes).name, "Knotenpunkt 73"); assert.deepEqual(says(sign).slice(0, 2), ["Nummer 34: 0,3 km", "Nummer 7: 2,2 km"]);
  assert.ok(says(nodes.find((n) => n.ref === "34")).includes("Nummer 5 in Rheda-Wiedenbrück: 6,2 km"));
});

test("routes and junctions are found by their name", () => {
  for (const [text, id] of [["Werseradweg", "werse"], ["100 Schlösser", "schloesser"], ["X22", "x22"], ["Pflaumenwanderweg", "pflaumen"], ["Knotenpunkt 73", "73"], ["Geisterholz Rundweg", "geisterholz"]]) assert.equal(search(all, text)[0]?.inside, id, text);
  assert.deepEqual(search(all, "Knotenpunkt 7").map((e) => e.name), ["Knotenpunkt 7", "Knotenpunkt 73", "Knotenpunkt 76"], "a number that is still being typed");
  assert.equal(search(all, "Lange Straße 7")[0].name, "Lange Straße", "a house number is still left out");
});
