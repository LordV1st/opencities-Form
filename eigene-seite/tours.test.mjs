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
  assert.equal(plain(card(of("werse", ["schloesser"]), routes).what), "Radroute, 23 km auf dieser Karte · Hier auf demselben Weg: 100 Schlösser Route");
  assert.equal(plain(card(of("x22"), routes).what), "Fernwanderweg, 27 km auf dieser Karte");
  const sign = card(nodes.find((n) => n.ref === "73"), routes);
  assert.equal(sign.name, "Knotenpunkt 73"); assert.match(plain(sign.what), /34 \(0,3 km\), 7 \(2,2 km\)/);
  assert.match(plain(card(nodes.find((n) => n.ref === "34"), routes).what), /5 in Rheda-Wiedenbrück \(6,2 km\)/);
});

test("routes and junctions are found by their name", () => {
  for (const [text, id] of [["Werseradweg", "werse"], ["100 Schlösser", "schloesser"], ["X22", "x22"], ["Pflaumenwanderweg", "pflaumen"], ["Knotenpunkt 73", "73"], ["Geisterholz Rundweg", "geisterholz"]]) assert.equal(search(all, text)[0]?.trail, id, text);
  assert.deepEqual(search(all, "Knotenpunkt 7").map((e) => e.name), ["Knotenpunkt 7", "Knotenpunkt 73", "Knotenpunkt 76"], "a number that is still being typed");
  assert.equal(search(all, "Lange Straße 7")[0].name, "Lange Straße", "a house number is still left out");
});
