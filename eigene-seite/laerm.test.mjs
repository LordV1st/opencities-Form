// node --test eigene-seite/laerm.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { registerHooks } from "node:module";
import { gzipSync } from "node:zlib";
import { CLASS, classesOf, classOf, loudest, noiseOf, SOURCES, SPOTS, TIMES, UP } from "./seite/laerm.js";
import { LONG, soundOf, strengthOf } from "./seite/rauschen.js";

const read = (name) => readFileSync(new URL(name, import.meta.url), "utf8"), text = read("./laerm.json"), file = JSON.parse(text), noise = noiseOf(file), [DAY, NIGHT] = [0, 1], [BOTH, ROAD, RAIL] = [0, 1, 2];
const { center: [lat, lon], reach } = JSON.parse(read("../places/de/oelde/place.json")), spot = (id) => SPOTS.find((s) => s.id === id).at, QUIET = [51.8395, 8.1625];
// `bauen.mjs` gives the page the address of the file.
registerHooks({ resolve: (what, about, next) => (what === "oelde:laerm" ? { url: `data:text/javascript,export default "./laerm.json"`, shortCircuit: true } : next(what, about)) });
globalThis.fetch = async (url) => { assert.match(String(url), /laerm\.json$/); return { ok: true, json: async () => JSON.parse(text) }; };
const { laerm } = await import("./seite/themen/laerm.js");

test("the file covers the whole map and stays small", () => {
  const [south, west, north, east] = file.box, up = reach / 111320;
  for (const [edge, is] of [[south, lat - up], [north, lat + up], [(west + east) / 2, lon]]) assert.ok(Math.abs(edge - is) < 1e-5);
  for (const layer of file.layers) assert.equal(layer.text.length, file.wide * file.high);
  assert.ok(gzipSync(text).length < 300_000, "what a phone loads when someone opens the theme");
  assert.equal(noise.at([lat + 2 * up, lon], DAY).road, null, "outside of the map");
});

test("each number has the class of the official maps", () => {
  assert.deepEqual(TIMES.map((_, time) => classesOf(time).map(({ short }) => short)), [["55–59", "60–64", "65–69", "70–74", "ab 75"], ["45–49", "50–54", "55–59", "60–64", "65–69", "ab 70"]]);
  for (const time of [DAY, NIGHT]) {
    const { first } = TIMES[time];
    assert.deepEqual([classOf(first - 1, time), classOf(null, time)], [null, null]);
    assert.deepEqual([first, first + CLASS - 1, first + CLASS, 99].map((v) => classOf(v, time).from), [first, first, first + CLASS, classesOf(time).at(-1).from]);
  }
  // The night disturbs people more, so there each color stands for 5 decibels less.
  for (const c of classesOf(DAY).slice(0, -1)) assert.equal(classesOf(NIGHT).find(({ from }) => from === c.from - CLASS).color, c.color, c.name);
});

test("the numbers are those of the two offices", () => {
  // Read from the grid of the state and from the areas of the federal agency for the same spots.
  assert.deepEqual([spot("a2"), spot("bahnhof"), spot("klipp-klapp")].map((at) => classOf(noise.at(at, DAY).road, DAY).short), ["70–74", "55–59", "60–64"]);
  assert.deepEqual([DAY, NIGHT].map((time) => classOf(noise.at(spot("bahnhof"), time).rail, time).short), ["70–74", "65–69"]);
  assert.deepEqual(noise.at(QUIET, DAY), { road: null, rail: null });
  // Everywhere the night is quieter than the mean of the whole day, in which it counts more than it is.
  for (const { name, at } of SPOTS) for (const of of SOURCES[BOTH].of) assert.ok((noise.at(at, NIGHT)[of] ?? 0) <= (noise.at(at, DAY)[of] ?? 99), name);
  // From loud to quiet, so that the list says something by its order.
  const all = SPOTS.map(({ at }) => loudest(noise.at(at, DAY), BOTH));
  assert.deepEqual(all, all.toSorted((a, b) => b - a));
  assert.ok(all.every((v) => v !== null), "there is something to hear at each");
});

test("the louder of the two counts, and only of those that people chose", () => {
  assert.deepEqual([BOTH, ROAD, RAIL].map((source) => loudest({ road: 57, rail: 73 }, source)), [73, 57, 73]);
  assert.deepEqual([loudest({ road: null, rail: null }, BOTH), loudest({ road: 60, rail: null }, RAIL), loudest({ road: null, rail: 60 }, BOTH)], [null, null, 60]);
});

test("a picture has the color of each class, and the blanket is higher where it is louder", () => {
  const { wide, high, colors, rise } = noise.pictureOf(DAY, BOTH), [south, west, north, east] = file.box, at = ([a, b]) => Math.floor(((north - a) / (north - south)) * high) * wide + Math.floor(((b - west) / (east - west)) * wide);
  const over = (place) => rise.heights[at(place)] * rise.up, says = (place) => [...colors.slice(at(place) * 4, at(place) * 4 + 3)];
  assert.equal(over(spot("bahnhof")), (noise.at(spot("bahnhof"), DAY).rail - 54) * UP);
  assert.deepEqual([over(QUIET), colors[at(QUIET) * 4 + 3]], [0, 0]);
  assert.deepEqual(says(spot("a2")), [1, 3, 5].map((i) => parseInt(classOf(noise.at(spot("a2"), DAY).road, DAY).color.slice(i, i + 2), 16)));
  // Without the railway its line is gone, and only the main street beside the station is left.
  assert.ok(noise.pictureOf(DAY, ROAD).rise.heights[at(spot("bahnhof"))] < rise.heights[at(spot("bahnhof"))] / 2);
});

test("the sounds go on without a gap, and are as strong as the numbers say", () => {
  for (const kind of ["road", "rail"]) {
    const sound = soundOf(kind), power = Math.sqrt(sound.reduce((sum, v) => sum + v * v, 0) / sound.length), steps = sound.map((v, i) => Math.abs(v - sound.at(i - 1))), first = steps[0];
    steps[0] = 0;
    assert.equal(sound.length, 24_000 * LONG[kind]);
    assert.ok(Math.abs(power - 1) < 1e-3, `${kind}: ${power}`);
    // Where the end meets the beginning, there is no larger step than anywhere else.
    assert.ok(first < steps.reduce((a, b) => Math.max(a, b)), kind);
    assert.deepEqual(sound.slice(0, 99), soundOf(kind).slice(0, 99), "the same each time");
  }
  // A train comes and goes, and a motorway doesn't.
  const parts = (kind) => { const sound = soundOf(kind), part = sound.length / 12; return Array.from({ length: 12 }, (_, i) => Math.sqrt(sound.slice(i * part, (i + 1) * part).reduce((sum, v) => sum + v * v, 0) / part)); };
  assert.ok(Math.min(...parts("rail")) < 0.05 && Math.max(...parts("rail")) > 1.4, parts("rail").map((v) => v.toFixed(2)).join());
  assert.ok(Math.min(...parts("road")) > 0.7 && Math.max(...parts("road")) < 1.4, parts("road").map((v) => v.toFixed(2)).join());
  assert.ok(Math.abs(strengthOf(70) / strengthOf(50) - 10) < 1e-9);
  assert.deepEqual([strengthOf(null), strengthOf(95) === strengthOf(80), strengthOf(95) < 0.5], [0, true, true]);
});

/** A browser that can play sounds, as far as rauschen.js needs one. It tells how strong each sound is. */
const speakers = () => {
  const made = [];
  class Node { constructor(_, how = {}) { Object.assign(this, how); this.frequency = this.gain = { value: how.gain ?? 0, setTargetAtTime(v) { this.value = v; } }; } connect(to) { return to; } start() {} }
  Object.assign(globalThis, {
    document: { hidden: false, addEventListener() {}, removeEventListener() {} }, DynamicsCompressorNode: Node, AudioBufferSourceNode: Node, BiquadFilterNode: Node,
    GainNode: class extends Node { constructor(...all) { super(...all); made.push(this); } },
    AudioContext: class { currentTime = 0; closed = false; createBuffer() { return { copyToChannel() {} }; } async resume() {} async suspend() {} async close() { made.closed = true; } },
  });
  return made;
};
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

test("the theme shows both times and each source, and takes everything back", async () => {
  const pictures = [], skies = [], city = { select() {}, wash: async (next) => { pictures.push(next); } };
  let drawn = 0;
  const helpers = { refresh: () => drawn++, sky: (next) => skies.push(next), visit() {}, ear() {}, hint() {} }, panel = () => laerm.panel(city, helpers);
  assert.match(panel().text, /geladen/);
  assert.equal(panel().buttons.length, 0, "nothing to hear before the numbers are there");
  await laerm.on(city);
  assert.match(panel().text, /mit 55 dB\(A\) oder mehr: an großen Straßen etwa 2\.400, an der Bahn etwa 2\.200\./);
  assert.equal(panel().items.length, SPOTS.length + 1);
  assert.match(panel().note, /berechnet und nicht gemessen/);
  panel().choices[NIGHT].press();
  await pause(50);
  assert.match(panel().text, /mit 50 dB\(A\) oder mehr in der Nacht: an großen Straßen etwa 1\.300, an der Bahn etwa 1\.600\./);
  assert.equal(panel().swatches.length, 6);
  assert.match(skies.at(-1).name, /22 bis 6 Uhr/);
  assert.deepEqual([pictures.length, drawn], [2, 1]);
  panel().pick.change(RAIL);
  await pause(50);
  assert.match(panel().text, /in der Nacht: an der Bahn etwa 1\.600\./);
  // Whoever wants other light gets it, and going on with the same time leaves it alone.
  skies.at(-1).taken();
  panel().pick.change(ROAD);
  assert.equal(skies.at(-1), null);
  assert.doesNotMatch(laerm.onPhoto().theme, /24/);
  laerm.off(city);
  assert.deepEqual(pictures.at(-1), { picture: null });
  assert.match(panel().text, /geladen/, "the numbers go with the theme");
  assert.equal(file.people.from[DAY], classesOf(DAY)[0].from);
});

test("a card says which of the two is louder, and never speaks of a house", async () => {
  const city = { select() {}, wash: async () => {} }, panel = () => laerm.panel(city, { refresh() {}, sky() {}, ear() {}, hint() {} });
  panel();
  await laerm.on(city);
  const card = async (at) => laerm.card(await laerm.find(at), city), station = await card(spot("bahnhof")), field = await card(spot("a2")), quiet = await card(QUIET);
  assert.deepEqual([station.name, field.name, quiet.name], ["Bahnhof", "Feld an der A2", "Unter 55 dB(A)"]);
  assert.match(station.note, /^70 bis 74 dB\(A\)\. Im Mittel über 24 Stunden, vor allem von der Bahn\.$/);
  assert.match(field.note, /vor allem von der Straße/);
  assert.match(quiet.note, /Kleinere Straßen sind nicht berechnet/);
  assert.deepEqual(station.table.lines.map(({ name, cells }) => [name, cells.map((c) => c.label)]), [["Straße", ["55–59", "45–49"]], ["Bahn", ["70–74", "65–69"]]]);
  assert.deepEqual(quiet.table.lines[0].cells.map((c) => c.label), ["unter 55", "unter 45"]);
  for (const c of [station, field, quiet]) assert.match(c.foot, /nicht für ein einzelnes Haus/);
  // While the map shows only the streets, the list says so, and the card still tells that the railway is louder.
  panel().pick.change(ROAD);
  assert.deepEqual(panel().items.slice(1, 3).map(({ line }) => line), ["Straße 70 bis 74 dB(A)", "Straße 55 bis 59 dB(A)"]);
  assert.match((await card(spot("bahnhof"))).note, /^70 bis 74 dB\(A\).*vor allem von der Bahn/);
  panel().pick.change(RAIL);
  assert.equal(panel().items[1].line, "Bahn unter 55 dB(A)");
  laerm.off(city);
});

test("people hear the spot in the ring, or the one they chose, and nothing once the theme is off", async () => {
  const made = speakers(), hints = [], rings = [], went = [];
  let looks = QUIET, chosen = null, afoot = false, covered = false, fresh = 0;
  const city = { select() {}, wash: async () => {}, washStatus: () => ({ chosen }) };
  laerm.start(city, () => fresh++);
  const helpers = { refresh() {}, sky() {}, ear: (on) => { rings.push(on); return { at: on || afoot ? looks : null, afoot, covered }; }, next: (wanted) => went.push(wanted), hint: (words) => hints.push(words) }, button = () => laerm.panel(city, helpers).buttons[0];
  button();
  await laerm.on(city);
  const named = () => button().name;
  assert.equal(named(), "Anhören");
  button().press();
  assert.deepEqual([named(), fresh, rings.at(-1)], ["Ton aus", 1, true]);
  assert.deepEqual([went, hints], [["loud"], []], "where the ring lies over nothing, the map goes on to a place with a sound");
  await pause(400);
  assert.equal(made.length, 0, "nothing is worked out that nobody hears");
  looks = spot("bahnhof");
  await pause(700);
  assert.equal(went.length, 1, "whoever moves the map themselves stays there");
  const [road, rail] = made, loud = () => [road.gain.value, rail.gain.value];
  assert.deepEqual(loud(), [strengthOf(noise.at(looks, DAY).road), strengthOf(noise.at(looks, DAY).rail)]);
  chosen = spot("a2");
  await pause(300);
  assert.deepEqual([loud(), rings.at(-1)], [[strengthOf(noise.at(chosen, DAY).road), 0], false], "the ring in the middle makes room for the one around the chosen spot");
  assert.deepEqual([hints.length, /gewählte Stelle/.test(hints[0])], [1, true], "one hint for each kind of place");
  // Whoever walks hears what is under their feet, also after a tap on the street.
  afoot = true;
  await pause(300);
  assert.deepEqual(loud(), [strengthOf(noise.at(looks, DAY).road), strengthOf(noise.at(looks, DAY).rail)]);
  assert.match(hints.at(-1), /wird es lauter/);
  // The frame of a photo hides the button that ends the sound.
  covered = true;
  await pause(300);
  assert.deepEqual(loud(), [0, 0]);
  covered = false;
  await pause(300);
  assert.ok(loud()[1] > 0, "it goes on afterwards");
  // In the sky there is nothing to hear.
  afoot = false; chosen = looks = null;
  await pause(300);
  assert.deepEqual(loud(), [0, 0]);
  assert.equal(laerm.card(await laerm.find(spot("a2")), city).more[0].name, "Ton aus");
  laerm.off(city);
  assert.deepEqual([laerm.sound(city), rings.at(-1), loud()], [null, false, [0, 0]]);
  await pause(600);
  assert.ok(made.closed, "the loudspeaker is free again");
});

test("the map goes on only to a place where what it shows can be heard", async () => {
  const city = { select() {}, wash: async () => {} }, panel = () => laerm.panel(city, { refresh() {}, sky() {}, ear() {} });
  await laerm.on(city);
  for (const [t] of TIMES.entries()) for (const [by] of SOURCES.entries()) {
    panel().choices[t].press(); panel().pick.change(by);
    // From the field beside the motorway, where nobody hears the railway.
    for (const _ of SPOTS) { const { pose: { at } } = laerm.next(city, (to) => Math.hypot(to[0] - spot("a2")[0], to[1] - spot("a2")[1]), "loud"); assert.notEqual(loudest(noise.at(at, t), by), null, `${TIMES[t].name}, ${SOURCES[by].name}: ${at}`); }
  }
  laerm.off(city);
});

test("whoever stops right after they began never hears anything", async () => {
  const made = speakers(), city = { wash: async () => {}, washStatus: () => null }, hints = [];
  assert.equal(laerm.sound(city), null, "nobody can listen before the numbers are there");
  laerm.panel(city, { sky() {}, refresh() {}, ear: () => ({ at: spot("a2"), afoot: true }), hint: (words) => hints.push(words) });
  await laerm.on(city);
  laerm.sound(city).press();
  laerm.sound(city).press();
  await pause(400);
  assert.equal(made.length, 0);
  assert.match(hints[0], /wird es lauter/, "on foot there is no ring");
  laerm.off(city);
});

test("a theme that is off again before its file is there shows nothing", async () => {
  const asked = [], city = { wash: async (next) => { asked.push(next); } }, on = laerm.on(city);
  laerm.off(city);
  await on;
  assert.deepEqual(asked, [{ picture: null }]);
});
