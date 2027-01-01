// node --test eigene-seite/suche.test.mjs
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { sceneIn } from "../packages/opencities/src/builder/apart.mjs";
import { away, metersFrom } from "../packages/opencities/src/builder/geo.mjs";
import { isGear, isRide } from "../packages/opencities/src/engine/explore/kit.ts";
import { besides, closed, correct, lacking, listed, moved, notes, renamed, sought } from "./korrigieren.mjs";
import { FIRM, isHome, livedHouses, livedOf, streetsOf } from "./haeuser.mjs";
import { dayOf, inWords } from "./seite/bau.js";
import { LISTS, OFFERED } from "./seite/listen.js";
import { entriesOf, isSight, placesOf } from "./seite/orte.js";
import { PLAIN, search } from "./seite/suche.js";
import { bus } from "./seite/themen/bus.js";
import { charge } from "./seite/themen/charge.js";
import { wege } from "./seite/themen/wege.js";
import { tours } from "./seite/themen/tours.js";
import { SIGHTS } from "./seite/ziele.js";

const oelde = new URL("../places/de/oelde/", import.meta.url), json = (name) => JSON.parse(readFileSync(new URL(name, oelde), "utf8")), every = (folder) => readdirSync(new URL(folder, oelde)).map((f) => json(`${folder}${f}`));
const { orte } = JSON.parse(readFileSync(new URL("./orte.json", import.meta.url), "utf8")), all = placesOf([...orte, ...besides(every("extras/"))]);
const first = (text) => search(all, text)[0]?.name;

test("what the empty search offers is there", () => {
  const themes = readdirSync(new URL("./seite/themen/", import.meta.url)).map((f) => f.replace(/\.js$/, ""));
  for (const id of OFFERED) assert.ok(LISTS.some((list) => list.id === id) || themes.includes(id), id);
});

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
  // The station, and not the street or the stop that are named after it.
  for (const text of ["Bahnhof", "Bahnh", "Oelde Bahnhof"]) assert.equal(first(text), "Bahnhof Oelde", text);
  assert.equal(search([...entriesOf([]), ...all], "Polizei")[0].name, "Polizei Oelde", "a list came before the only one of its kind");
  assert.equal(search(all, "Schloss")[0].kind, "Schloss", "a street came before what it is named after");
  // Of streets that begin alike, the one closest to what people look at.
  const from = (town) => { const { lat, lon } = all.find((p) => p.name === town), far = (p) => Math.hypot(p.lat - lat, p.lon - lon); return search(all, "Lange", 2, far).map((p) => p.name); };
  assert.deepEqual(from("Oelde"), ["Lange Straße", "Lange Wende"]); assert.deepEqual(from("Stromberg"), ["Lange Wende", "Lange Straße"]);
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
  const [charging, ...lists] = entriesOf([charge]).filter((e) => e.kind !== "Ziel"), best = (text) => search([charging, ...lists, ...all], text);
  for (const [text, list] of [["Tankstelle", "Tankstellen"], ["tanken", "Tankstellen"], ["Zahnarzt", "Ärzte und Therapie"], ["Zahnärzte", "Ärzte und Therapie"], ["Toilette", "Toiletten"], ["WC", "Toiletten"], ["Spielplatz", "Spielplätze"], ["Briefkasten", "Post und Pakete"], ["Packstation", "Post und Pakete"], ["Glascontainer", "Altglas und Altkleider"], ["Parkplatz", "Parkplätze"]]) assert.equal(best(text)[0].name, list, text);
  const stations = search([{ name: "Ladesäule Shell-Tankstelle", kind: "Ladesäule" }, ...lists, ...all], "Tankstelle", 99).map((p) => p.kind);
  assert.deepEqual(stations.slice(1, 1 + all.filter((p) => p.kind === "Tankstelle").length).filter((kind) => kind !== "Tankstelle"), [], "a charging station came before a filling station");
  assert.equal(best("Stromtankstelle")[0], charging);
  for (const text of ["Rat", "Rathaus"]) assert.equal(best(text)[0].name, "Rathaus Oelde", "a list came before the town hall");
  assert.equal(best("Park").find((p) => p.kind !== "Liste" && p.kind !== "Schwimmbad").kind, "Park", "car parks came before parks");
});

test("people find things by the words they would use themselves", () => {
  const some = [...entriesOf([charge, tours, bus, wege]), ...all], best = (text) => search(some, text)[0]?.name;
  for (const [text, name] of [["Nahversorgung", wege.name], ["Fußweg", wege.name], ["Wege zu Fuß", wege.name], ["Gehzeit", wege.name], ["Hausarzt", "Ärzte und Therapie"], ["Supermarkt", "Einkaufen"], ["Apotheke", "Apotheken"], ["Marktplatz", "Innenstadt"], ["Paulusturm", "Burg Stromberg"], ["Evangelische Kirche", "Stadtkirche"], ["E-Auto laden", charge.name], ["Elektroauto aufladen", charge.name], ["Strom tanken", charge.name], ["tanken", "Tankstellen"], ["Fahrradtour", tours.name], ["Busse nach Stromberg", bus.name], ["Zug nach Bielefeld", bus.name]]) assert.equal(best(text), name, text);
  assert.equal(best("Bahnhofstr"), "Bahnhofstraße", "a sight came before the street it stands in");
  assert.deepEqual(search(some, "Spielplatz in Stromberg"), search(some, "Spielplatz Stromberg"));
  // One place that has every word in its name doesn't hide the others.
  assert.ok(search(some, "Tankstelle in Oelde").length > 4);
  assert.ok(search(some, "Bus nach Stromberg").some((e) => e.name === bus.name));
  // The way to a place asks for the place, and not for all that is called a way.
  for (const text of ["Weg zum Bahnhof", "Fußweg zum Bahnhof"]) assert.equal(best(text), "Bahnhof Oelde", text);
  assert.equal(best("Weg nach Stromberg"), "Stromberg"); assert.ok(search(some, "Bus nach Stromberg").some((e) => e.name === "Stromberg"));
  // With distances, as on the page: what has a spot stays ahead of a list that knows both words.
  assert.equal(search(some, "Haltestelle Bahnhof", 8, (e) => e.lat ?? 0)[0].kind, "Haltestelle");
  // A container for glass that takes clothes too makes the only one for clothes one of many, and the beginning of a word is no wish yet.
  for (const text of ["Altkleider", "Alt"]) assert.notEqual(search(some, text)[0].kind, "Altkleider", text);
  // A street that has such a word in its name is still found by it.
  assert.equal(best("In der Geist"), "In der Geist");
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

test("bus stops of the same name in different villages are all found, with the street that tells them apart", () => {
  const buses = JSON.parse(readFileSync(new URL("../places/de/oelde/buses.json", import.meta.url), "utf8")), { center: [LAT, LON] } = JSON.parse(readFileSync(new URL("../places/de/oelde/place.json", import.meta.url), "utf8")), halts = all.filter((p) => p.kind === "Haltestelle");
  for (const { name, at: [x, y] } of buses.stops) {
    const far = halts.filter((p) => p.name === name).map((p) => Math.hypot((p.lat - LAT) * 111320 - y / 10, (p.lon - LON) * 111320 * Math.cos((LAT * Math.PI) / 180) - x / 10));
    assert.ok(Math.min(...far) < 1000, `${name} is found ${Math.round(Math.min(...far))} m from where its bus stops`);
  }
  assert.deepEqual(search(all, "Schule Samtholzstraße").map((p) => [p.name, p.label])[0], ["Schule", "Haltestelle, Samtholzstraße"]);
  assert.equal(search(all, "Haltestelle Schule").filter((p) => p.name === "Schule").length, 2);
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

const { center } = json("place.json"), lived = livedOf(JSON.parse(readFileSync(new URL("./denkmale.json", import.meta.url), "utf8")), center);
/** The number of the listed monument with homes that a spot lies in, or a step beside it. */
const livedIn = (at) => { const spot = metersFrom(center)(at); return lived.find(({ ring }) => away(spot, ring) < 4)?.id; };

test("the search finds no listed monument that people live in, as the privacy notice says", () => {
  assert.equal(livedIn([51.80045, 8.20286]), "95");
  const spots = [...all.map((p) => [p.name, p.kind, [p.lat, p.lon]]), ...SIGHTS.map((s) => [s.name, "Sehenswürdigkeit", s.at])];
  assert.ok(spots.every(([, , at]) => at.every(Number.isFinite)));
  assert.deepEqual(spots.filter(([, kind, at]) => livedIn(at) && !FIRM.test(kind)).map(([name, kind, at]) => `${name} (${kind}) stands in monument ${livedIn(at)}`), []);
});

/** Rebuilt buildings that nobody looks for: what their names say is only what they are, or which part of something else. */
const UNASKED = /^(Halle|Gewerbehalle|Nebengebäude|Wartehaus|Tribüne)/;

test("every rebuilt building with a name of its own is found by that name", () => {
  const streets = streetsOf(json("road-facts.json")), entries = [...entriesOf([]), ...all], homes = livedHouses(sceneIn(fileURLToPath(oelde)), lived), names = new Set(every("buildings/").flatMap(({ id, name }) => (name && !isHome(name, streets) && !homes.has(id) ? [name.split(",")[0]] : [])));
  assert.ok(names.size > 20);
  assert.deepEqual([...names].filter((n) => !UNASKED.test(n) && !search(entries, n).length), [], "Name them in \"gesucht\" in korrekturen.json, with their kind and where they are");
  for (const { building, name, source, checked } of sought) {
    assert.equal(json(`buildings/${building}.json`).name.split(",")[0], name);
    assert.ok(/^https:/.test(source) && /^\d{4}-\d\d-\d\d$/.test(checked) && !orte.some((o) => o[0] === name), `${name} is in orte.json by now, so take it out of "gesucht"`);
  }
});

test("what people call the library, the adult education center and the kindergartens finds them", () => {
  // There is another library in Ostenfelde. The nearest comes first.
  for (const text of ["Bibliothek", "biblio", "Bibliotheken"]) assert.deepEqual(search(all, text), search(all, "Bücherei"), text);
  for (const text of ["Stadtbibliothek", "Bibliothek Oelde", "Stadtbücherei"]) assert.equal(first(text), "Stadtbücherei Oelde", text);
  assert.equal(first("Kindertagesstätte Die Sprösslinge"), "Die Sprösslinge"); assert.ok(search(all, "Kindertagesstätte", 99).length > 8);
  const kitas = search([...entriesOf([]), ...all], "Kindergarten").map((p) => p.name); assert.ok(kitas[0] === "Schulen und Kitas" && kitas.includes("Wichernkindergarten"));
  // Whoever is still typing may mean the doctor or the museum for children.
  const typing = search([...entriesOf([]), ...all], "Kinder").map((p) => p.name); for (const start of ["Kinderarzt", "Kindermuseum", "Kindergarten"]) assert.ok(typing.some((n) => n.startsWith(start)), start);
  for (const text of ["VHS", "Volkshochschule", "vhs Oelde"]) assert.equal(first(text), "Volkshochschule Oelde-Ennigerloh", text);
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

test("the search lists the town hall and the library once, as sights, however people ask for them", () => {
  const some = [...entriesOf([]), ...all.filter((p) => !isSight(p))];
  for (const [name, ...asked] of [["Rathaus", "Rathaus", "Rat", "Rathaus Oelde", "Stadtverwaltung"], ["Stadtbücherei", "Stadtbücherei", "Bücherei", "Bibliothek", "Stadtbibliothek Oelde"]]) for (const text of asked) {
    const found = search(some, text);
    assert.deepEqual([found[0].name, found[0].kind], [name, "Ziel"], text);
    assert.ok(!found.some((p) => p.name === `${name} Oelde`), text);
  }
  assert.ok(search(some, "Bücherei").some((p) => p.name === "Pfarrbücherei"));
});

test("sights of one group stand together", () => {
  const groups = SIGHTS.map((s) => s.group).filter((g, i, list) => g !== list[i - 1]);
  assert.equal(new Set(groups).size, groups.length);
});

test("one slip in a word doesn't hide what people mean", () => {
  const some = [...entriesOf([charge, bus, wege]), ...all.filter((p) => !isSight(p))], best = (text) => search(some, text)[0]?.name;
  // A letter too many, one missing, a wrong one, and two that changed places.
  for (const [text, name] of [["Rathhaus", "Rathaus"], ["Apoteke", "Apotheken"], ["Spielplats", "Spielplätze"], ["Zahnartz", "Ärzte und Therapie"], ["Toilete", "Toiletten"], ["Bibliotek", "Stadtbücherei"], ["Bahnhofstrase", "Bahnhofstraße"], ["Stromburg", "Stromberg"], ["Kindergaten", "Schulen und Kitas"], ["Ladeseule", charge.name]]) assert.equal(best(text), name, text);
  // An umlaut that is missing is one letter, too.
  for (const [text, name] of [["Bürgerbro", "Rathaus"], ["Bürgerbr", "Rathaus"], ["Stadtbcherei", "Stadtbücherei"], ["Stadtbüchrei", "Stadtbücherei"]]) assert.equal(best(text), name, text);
  assert.ok(search(some, "Zahnartz Stromburg").every((p) => p.kind === "Zahnarzt" && p.town === "Stromberg") && search(some, "Zahnartz Stromburg").length);
  // Whoever is still typing gets the same, and whatever is right as it is stays.
  assert.equal(best("Rathh"), "Rathaus"); assert.deepEqual(search(some, "Stromberg"), search(some, "stromberg"));
  for (const text of ["Knotenpunkt 999", "Abc", "Pqrs"]) assert.deepEqual(search(some, text), [], text);
});

test("the apostrophe in a name can be left out", () => {
  const some = [...entriesOf([]), ...all.filter((p) => !isSight(p))];
  for (const text of ["Potts", "Pott's", "Pott’s", "potts brauerei"]) assert.equal(search(some, text)[0].name, "Pott’s Brauerei", text);
});

test("people find what the map has no word for", () => {
  const some = [...entriesOf([]), ...all.filter((p) => !isSight(p))], best = (text) => search(some, text)[0];
  for (const text of ["Bürgerbüro", "Standesamt", "Fundbüro"]) assert.equal(best(text).name, "Rathaus", text);
  for (const text of ["Wertstoffhof", "Recyclinghof", "Sperrmüll"]) assert.equal(best(text).name, "Recyclinghof Oelde", text);
  for (const text of ["Geldautomat", "Geldautomaten", "Bankautomat"]) assert.equal(best(text).name, "Banken", text);
  for (const text of ["Friseur", "Frisör", "Friseursalon"]) assert.equal(best(text).kind, "Friseur", text);
  for (const text of ["Notdienst", "Notapotheke"]) assert.equal(best(text).name, "Apotheken", text);
  assert.equal(best("Wochenmarkt").name, "Wochenmarkt Oelde");
  assert.deepEqual(search(some, "Eis", 2).map((p) => p.kind), ["Café", "Café"], "a street came before the ice cream");
  // What a stop is called after comes before the stop.
  for (const text of ["Freibad", "Hallenbad", "Marienhospital"]) assert.notEqual(best(text).kind, "Haltestelle", text);
  for (const { name, source, checked } of lacking) assert.ok(/^https:/.test(source) && /^\d{4}-\d\d-\d\d$/.test(checked) && !orte.some((o) => o[0] === name), `${name} is in orte.json by now, so take it out of "fehlt"`);
});

test("nonsense finds nothing", () => {
  assert.deepEqual(search(all, "xyzxyz"), []);
  assert.deepEqual(search(all, "   "), []);
});

test("the viewer knows every way to get around that the page offers", () => {
  const ways = readFileSync(new URL("./seite/karte.js", import.meta.url), "utf8").match(/^const WAYS = (.+);$/m)[1], names = JSON.parse(ways).map(([way]) => way);
  assert.ok(names.length > 1);
  for (const way of names) assert.ok(way === "walk" || way === "rc" || isRide(way) || isGear(way), way);
});

test("the small car starts where its place is, and looks somewhere", () => {
  const some = all.filter((p) => p.drive), far = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 0.618) * 111320;
  assert.ok(some.some((p) => p.name === "Pumptrack Oelde"));
  for (const { name, lat, lon, drive: { walk, at } } of some) assert.ok(far(walk, [lat, lon]) < 60 && far(walk, at) > 2 && far(walk, at) < 100, name);
});
