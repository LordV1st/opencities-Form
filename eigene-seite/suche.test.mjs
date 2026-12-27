// node --test eigene-seite/suche.test.mjs
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { isGear, isRide } from "../packages/opencities/src/engine/explore/kit.ts";
import { closed, correct, listed, moved, notes, renamed } from "./korrigieren.mjs";
import { dayOf, inWords } from "./seite/bau.js";
import { LISTS } from "./seite/listen.js";
import { placesOf } from "./seite/orte.js";
import { PLAIN, search } from "./seite/suche.js";
import { charge } from "./seite/themen/charge.js";
import { SIGHTS } from "./seite/ziele.js";

const { orte } = JSON.parse(readFileSync(new URL("./orte.json", import.meta.url), "utf8")), all = placesOf(orte);
const first = (text) => search(all, text)[0]?.name;

test("a charging station is found by every name for it", () => {
  const some = [...all, { name: "Ladesäulen", kind: "Thema" }, ...["Rathaus", "Bahnhof, Park and Ride", "IONITY an der A2"].map((n) => ({ name: `Ladesäule ${n}`, kind: "Ladesäule" }))], best = (text) => search(some, text)[0]?.name;
  for (const text of ["Ladesäule", "ladesäulen", "Ladestation", "Ladestationen", "ladest", "Ladepunkt", "Ladepunkte", "Stromtankstelle", "E-Tankstelle"]) assert.equal(best(text), "Ladesäulen", text);
  assert.equal(best("Ladestation Rathaus"), "Ladesäule Rathaus"); assert.equal(best("Ladesäulen Bahnhof"), "Ladesäule Bahnhof, Park and Ride"); assert.equal(best("ionity"), "Ladesäule IONITY an der A2");
  assert.match(best("Stromberg"), /^Stromberg/); assert.equal(best("Rathaus"), search(all, "Rathaus")[0].name);
});

test("a street is found however people write it", () => {
  for (const text of ["Lange Straße", "lange str.", "Lange Strasse", "LANGE STR", "langestraße"]) assert.equal(first(text), "Lange Straße", text);
  assert.equal(first("Bahnhof Straße"), "Bahnhofstraße");
  assert.equal(first("Wiedenbrucker Str"), "Wiedenbrücker Straße");
});

test("well-known places come first", () => {
  assert.equal(first("Rathaus"), "Rathaus Oelde");
  assert.match(first("Bahnhof"), /Bahnhof/);
});

test("a name is found without its dots", () => {
  assert.match(first("Wiedenbrucker"), /^Wiedenbrücker/);
  assert.equal(first("Overbergstr"), "Overbergstraße");
});

test("a letter from another language doesn't fall out of a name", () => {
  assert.equal(search([{ name: "SØR", kind: "Mode" }], "Sör")[0]?.name, "SØR");
  assert.deepEqual(search([{ name: "Rhedaer Straße", kind: "Straße" }, { name: "Robert-Schuman-Ring", kind: "Straße" }], "SØR"), []);
});

const { shops } = JSON.parse(readFileSync(new URL("../places/de/oelde/street.json", import.meta.url), "utf8"));
/** Whether the search has this name at the spot of a shop on the map, or anywhere for what is no shop. */
const has = (name, id) => { const at = shops.find((s) => s.id === id)?.at; return all.some((o) => o.name === name && (!at || (Math.abs(o.lat - at[0]) < 2e-5 && Math.abs(o.lon - at[1]) < 2e-5))); };

test("shops that closed are gone, and others of the same name stay", () => {
  for (const { id, name } of closed) assert.ok(!has(name, id), name);
  for (const [name, many] of [["Oldiges", 0], ["Gerds Backstube", 1], ["Kiosk am Parkbad", 1]]) assert.equal(orte.filter((o) => o[0] === name).length, many, name);
});

test("a new name takes the place of the old one", () => {
  // A chain is called after its street too.
  for (const { id, name, now } of renamed) { assert.ok(all.some((p) => p.name.startsWith(now)) && !has(name, id), now); assert.equal((correct(shops).find((s) => s.id === id) ?? { name: now }).name, now); }
  for (const { name, now } of moved) assert.ok(first(now) === now && !all.some((o) => o.name === name), now);
});

test("a shop that is about to close stays until its last day", () => {
  const ending = listed.filter((c) => c.until), on = (day) => placesOf(orte, day).filter((p) => p.until).map((p) => p.name);
  assert.ok(ending.length);
  for (const { id, name, until } of ending) assert.deepEqual(orte.filter((o) => o[5]?.until).filter((o) => o[0] === name).map((o) => o[5].until), [until], id);
  assert.deepEqual(on("2026-12-30").sort(), ["Pechers Spielparadies", "Sparkasse"]); assert.deepEqual(on("2026-12-31"), ["Sparkasse"]); assert.deepEqual(on("2027-01-01"), []);
  assert.equal(correct([{ id: ending[0].id, name: ending[0].name }]).every((s) => s.until === ending[0].until), true);
  assert.equal(dayOf(new Date("2026-12-30T23:30:00Z")), "2026-12-31", "midnight in Oelde counts, not in London");
  assert.equal(inWords("2026-12-30"), "30. Dezember 2026");
});

test("people find what they need by its kind", () => {
  const lists = LISTS.map((list) => ({ name: list.name, kind: "Liste", words: [...list.kinds, ...(list.words ?? [])] })), charging = { name: "Ladesäulen", kind: "Thema", words: charge.words }, best = (text) => search([charging, ...lists, ...all], text);
  for (const [text, list] of [["Tankstelle", "Tankstellen"], ["tanken", "Tankstellen"], ["Zahnarzt", "Ärzte und Therapie"], ["Zahnärzte", "Ärzte und Therapie"], ["Toilette", "Toiletten"], ["WC", "Toiletten"], ["Spielplatz", "Spielplätze"], ["Briefkasten", "Post und Pakete"], ["Packstation", "Post und Pakete"], ["Glascontainer", "Altglas und Altkleider"], ["Parkplatz", "Parkplätze"]]) assert.equal(best(text)[0].name, list, text);
  const stations = search([{ name: "Ladesäule Shell-Tankstelle", kind: "Ladesäule" }, ...lists, ...all], "Tankstelle", 99).map((p) => p.kind);
  assert.deepEqual(stations.slice(1, 1 + all.filter((p) => p.kind === "Tankstelle").length).filter((kind) => kind !== "Tankstelle"), [], "a charging station came before a filling station");
  assert.equal(best("Stromtankstelle")[0], charging);
  for (const text of ["Rat", "Rathaus"]) assert.equal(best(text)[0].name, "Rathaus Oelde", "a list came before the town hall");
  assert.equal(best("Park").find((p) => p.kind !== "Liste" && p.kind !== "Schwimmbad").kind, "Park", "car parks came before parks");
});

test("places of the same name can be told apart", () => {
  const seen = new Set();
  for (const p of all) {
    if (PLAIN.test(p.kind)) continue;
    const words = `${p.name} | ${p.label ?? p.kind}`;
    assert.ok(!seen.has(words), words); seen.add(words);
  }
  assert.deepEqual(search(all, "Toilette Vier-Jahreszeiten-Park").map((p) => p.name).sort(), ["Toilette Vier-Jahreszeiten-Park (Nord)", "Toilette Vier-Jahreszeiten-Park (Süd)"]);
  assert.ok(all.find((p) => p.name === "Toilette Vier-Jahreszeiten-Park (Nord)").lat > all.find((p) => p.name === "Toilette Vier-Jahreszeiten-Park (Süd)").lat);
});

test("a container for glass is found for clothes too, and car parks that are open to all come before their neighbors", () => {
  const clothes = search(all, "Altkleider", 99).filter((p) => p.kind === "Altkleider" || p.also?.includes("Altkleider"));
  assert.ok(clothes.length > 5 && clothes.some((p) => p.label === "Altglas und Altkleider"));
  assert.ok(search(all, "Altkleider Stromberg").every((p) => p.town === "Stromberg") && search(all, "Altkleider Stromberg").length);
  // OpenStreetMap says of this one that everybody may park there, and says nothing about the yard beside it.
  const beside = all.filter((p) => p.kind === "Parkplatz" && Math.hypot((p.lat - 51.82673) * 111320, (p.lon - 8.14242) * 68800) < 60);
  assert.ok(beside.length && beside.some((p) => !p.info));
});

test("a kind and a village together find what is there", () => {
  for (const [text, kind, town] of [["Zahnarzt Stromberg", "Zahnarzt", "Stromberg"], ["Apotheke Ostenfelde", "Apotheke", "Ostenfelde"], ["Spielplatz Stromberg", "Spielplatz", "Stromberg"], ["Tankstelle Stromberg", "Tankstelle", "Stromberg"], ["Parkplatz Stromberg", "Parkplatz", "Stromberg"]]) {
    const found = search(all, text);
    assert.ok(found.length && found.every((p) => p.kind === kind && p.town === town), text);
  }
  assert.equal(all.find((p) => p.name === "zahnplus Stromberg").label, "Zahnarzt, Stromberg"); assert.equal(all.find((p) => p.name === "Dr. Hamiti").label, undefined);
});

test("no private homes and no house numbers are in the list", () => {
  // Told by their map ids, because the names themselves belong nowhere in this project.
  const read = (name) => JSON.parse(readFileSync(new URL(`../places/de/oelde/${name}`, import.meta.url), "utf8")), { private: homes } = read("place.json"), facts = read("facts.json");
  assert.ok(homes.length);
  for (const id of homes) assert.equal(facts[id]?.name, undefined, id);
  // Things without a name are called after their street, and never after a house.
  for (const [name, kind] of orte) if (/^(Parkplatz|Spielplatz|Briefkasten|Toilette|Fahrradständer|Altglas|Altkleider|Wertstoffe|Denkmal|Kunstwerk|Waschanlage)$/.test(kind)) assert.doesNotMatch(name, /\d/, name);
});

test("a place with a notice is found, and says so in the list", () => {
  for (const { name, kind } of notes) assert.equal(search(all, name)[0]?.kind, kind, name);
});

test("both churches called St. Vitus are found, also the one that the map has without its name", () => {
  for (const asked of ["St. Vitus", "Sankt Vitus", "st vitus"]) assert.deepEqual(search(all, asked).map((o) => o.name).sort(), ["St. Vitus", "St.-Vitus-Kirche", "St.-Vitus-Straße"], asked);
});

test("the page holds nothing that older iPhones refuse to read", () => {
  for (const name of [...readdirSync(new URL("./seite/", import.meta.url)).filter((n) => n.endsWith(".js")), ...readdirSync(new URL("./seite/themen/", import.meta.url)).map((n) => `themen/${n}`)]) assert.doesNotMatch(readFileSync(new URL(`./seite/${name}`, import.meta.url), "utf8"), /\(\?<[=!]/, name);
});

test("the search knows what a place is, the nearest first", () => {
  const found = search(all, "Bäckerei", 20), shops = [["Weit", 900], ["Nah", 20], ["Mittel", 300]].map(([name, far]) => ({ name, far, kind: "Bäckerei" }));
  assert.ok(found.length > 8 && found.every((p) => p.kind === "Bäckerei" || /bäckerei/i.test(p.name)));
  assert.deepEqual(search(shops, "Bäcker", 3, (p) => p.far).map((p) => p.name), ["Nah", "Mittel", "Weit"]);
});

test("another word finds a theme, before the streets that begin with it", () => {
  const theme = { name: "Windräder", kind: "Thema", words: ["Strom", "Windkraft"] };
  assert.equal(search([...all, theme], "Strom")[0], theme);
  assert.equal(search([...all, theme], "Wind")[0], theme);
  assert.equal(search([...all, theme], "Stromberg")[0].name, "Stromberg");
});

test("every list has places, and no kind is in two of them", () => {
  const kinds = LISTS.flatMap((l) => l.kinds);
  assert.equal(new Set(kinds).size, kinds.length);
  for (const { name, kinds: own } of LISTS) assert.ok(all.some((p) => own.includes(p.kind)), name);
  for (const { kind } of all) if (!/^(Straße|Haltestelle|Ort|Ortsteil|Stadt|Flur|Krankenhaus|Aussicht)/.test(kind)) assert.ok(kinds.includes(kind), `${kind} is in no list`);
});

test("sights of one group stand together", () => {
  const groups = SIGHTS.map((s) => s.group).filter((g, i, list) => g !== list[i - 1]);
  assert.equal(new Set(groups).size, groups.length);
});

test("nonsense finds nothing", () => {
  assert.deepEqual(search(all, "xyzxyz"), []);
  assert.deepEqual(search(all, "   "), []);
});

test("the viewer knows every way to get around that the page offers", () => {
  const ways = readFileSync(new URL("./seite/karte.js", import.meta.url), "utf8").match(/^const WAYS = (.+);$/m)[1], names = JSON.parse(ways).map(([way]) => way);
  assert.ok(names.length > 1);
  for (const way of names) assert.ok(way === "walk" || isRide(way) || isGear(way), way);
});
