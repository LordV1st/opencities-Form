import assert from "node:assert/strict";
import { test } from "node:test";
import { hostOf, runs } from "./seite/bau.js";

test("a link names the page it leads to", () => {
  assert.equal(hostOf("https://www.potts.de/"), "potts.de");
  assert.equal(hostOf("https://de.wikipedia.org/wiki/Haus_Nottbeck"), "de.wikipedia.org");
});
test("a plant runs since a month, or is planned with or without one", () => {
  assert.equal(runs({ since: "2017-03-01" }), "seit März 2017");
  assert.equal(runs({ planned: "2027-06-30" }), "laut Register geplant für Juni 2027");
  assert.equal(runs({ planned: true }), "laut Register geplant");
});
