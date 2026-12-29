// Run with: node --test eigene-seite/
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { MeshoptDecoder } from "meshoptimizer";
import { Group, Vector3 } from "three";
import { drawnIn } from "../packages/opencities/src/builder/drawn.mjs";
import { LIVES } from "../packages/opencities/src/engine/fauna-life.ts";
import { open } from "./rundum.mjs";
import { spanOf } from "./seite/bau.js";
import { goes, stir } from "./seite/regung.js";
import { search } from "./seite/suche.js";
import { areasOf, cardOf, KINDS, squaresOf, STEPS } from "./seite/tiere.js";

const read = (f) => readFileSync(new URL(f, import.meta.url)), { all } = JSON.parse(read("./tiere.json")), oelde = fileURLToPath(new URL("../places/de/oelde", import.meta.url)), place = JSON.parse(readFileSync(`${oelde}/place.json`, "utf8"));
await MeshoptDecoder.ready;

/** The numbers in a packed view of a model, as bytes. */
const unpacked = ({ json, rest }, { bufferView }) => {
  const { byteOffset, byteLength, byteStride, count, mode, filter } = json.bufferViews[bufferView].extensions.EXT_meshopt_compression, out = new Uint8Array(count * byteStride);
  MeshoptDecoder.decodeGltfBuffer(out, count, byteStride, rest.subarray(byteOffset, byteOffset + byteLength), mode, filter);
  return { bytes: out.buffer, stride: byteStride };
};

/** Every corner of a packed model, in meters. What stands there many times, such as spines, is left out. */
const cornersOf = (model) => model.json.nodes.filter((n) => n.translation).flatMap(({ mesh, translation, scale }) => {
  const at = model.json.accessors[model.json.meshes[mesh].primitives[0].attributes.POSITION], { bytes, stride } = unpacked(model, at), steps = new Uint16Array(bytes);
  return Array.from({ length: at.count }, (_, i) => [0, 1, 2].map((k) => translation[k] + (steps[(i * stride) / 2 + k] / 65535) * scale[k]));
});

test("the hedgehog has as many spines as its text says, and they stand on its skin", () => {
  const model = open(read("./rundum/igel.glb")), skin = cornersOf(model), spines = model.json.nodes.filter((n) => n.extensions).map((n) => {
    const { TRANSLATION } = n.extensions.EXT_mesh_gpu_instancing.attributes;
    return new Float32Array(unpacked(model, model.json.accessors[TRANSLATION]).bytes);
  }), many = spines.reduce((sum, at) => sum + at.length / 3, 0);
  assert.ok(many > 5000 && many < 7000, `${many} spines`);
  // The corners of a spine count from the corner of its box, so its place is within the length of one spine from the skin.
  for (const at of spines) for (let i = 0; i < at.length; i += 3 * 97) {
    const far = Math.min(...skin.map((c) => Math.hypot(c[0] - at[i], c[1] - at[i + 1], c[2] - at[i + 2])));
    assert.ok(far < 0.01, `a spine starts ${Math.round(far * 1000)} mm from the skin`);
  }
});

for (const { id, name, note, scan, spots, sources } of all) {
  test(`${name}: every number stands on the model`, () => {
    const corners = cornersOf(open(read(`./rundum/${id}.glb`))), size = Math.max(...[0, 1, 2].map((k) => Math.max(...corners.map((c) => c[k])) - Math.min(...corners.map((c) => c[k]))));
    for (const { name: part, at, wide } of spots) {
      const far = Math.min(...corners.map((c) => Math.hypot(...c.map((v, k) => v - at[k]))));
      assert.ok(far < size * 0.03, `${id}, ${part}: ${Math.round(far * 1000)} mm from the model`);
      assert.ok(wide > size * 0.1 && wide < size * 1.3, `${id}, ${part}: ${wide} m around it, and the model is ${size.toFixed(3)} m long`);
    }
  });
  test(`${name}: every part is explained in a few words, and says who says so`, () => {
    assert.match(note, /geschätzt|gemessen/, "the note has to say what is estimated or measured");
    for (const { name: part, text, from: [side, up], by } of spots) {
      assert.ok(text.length > 60 && text.length < 330, `${part}: ${text.length} letters`);
      assert.doesNotMatch(text, /\b(du|dein|Ihnen)\b|[a-zäöüß,] Sie\b/, `${part} speaks to people. Say what is, without "Sie" or "du"`);
      assert.ok(Math.abs(side) <= 180 && up >= -5 && up <= 68, `${part}: nobody can look from there`);
      assert.ok(by.length && by.every((key) => sources[key]), `${part}: a source is missing in "sources"`);
    }
    if (scan) assert.match(scan.license, /^CC(0| BY 4\.0)$/);
    for (const [key, { link }] of Object.entries(sources)) {
      assert.match(link, /^https:\/\//);
      assert.ok(spots.some(({ by }) => by.includes(key)), `nothing comes from ${key}`);
    }
  });
}

test("each animal of the list can live on the map, and none is shown as a place where somebody saw one", () => {
  assert.deepEqual(all.map(({ id }) => id).sort(), Object.keys(LIVES).sort());
  for (const { name, next, ...animal } of all) {
    assert.ok(next === `Zum nächsten ${name}` || next === `Zur nächsten ${name}` || next === `Zum nächsten ${name}n`, next);
    assert.match(cardOf({ name, ...animal, count: 1, last: "2026" }, true).foot, animal.hidden ? /ausgedacht\. Wo es sie wirklich gibt, bleibt geheim/ : /ausgedacht\.$/);
  }
});

globalThis.KARTE = { center: place.center, box: drawnIn(oelde, place).box };
const reported = JSON.parse(read("./tiermeldungen.json")), squares = squaresOf(reported, KARTE), sum = (list) => list.reduce((a, b) => a + b, 0);

test("an animal starts at rest, moves without a jump, and holds still while someone reads about one of its parts", () => {
  const moving = all.filter((a) => a.stirs), step = 1 / 60;
  assert.deepEqual(moving.map(({ id }) => id), ["reh", "rotkehlchen"]);
  for (const { id, stirs, spots, note } of moving) {
    assert.match(note, /die Bewegungen nachempfunden\.$/, `${id} has to say that nobody filmed it`);
    stirs.forEach((one, no) => {
      assert.ok(!one.quick || one.quick < 0.45 * one.every, `${id}: movement ${no} isn't over before the next one begins`);
      for (let t = 0, was = 0; t < 300; t += step) { const now = goes(one, t, no); assert.ok(Math.abs(now) <= 1 && Math.abs(now - was) < (one.quick ? 3 / one.quick : 7 / one.every) * step + 1e-9, `${id}: movement ${no} jumps after ${t.toFixed(1)} s`); was = now; }
    });
    // The numbers go along with the head, and those on the legs stay.
    const { on, move } = stir(new Group(), stirs), far = (name) => { const spot = new Vector3(...spots.find((s) => s.name === name).at); return move(spot).distanceTo(spot); }, [head, foot] = { reh: ["Nase und Maul", "Hufe"], rotkehlchen: ["Schnabel", "Beine"] }[id];
    let most = 0;
    for (let t = 0; t < 60; t += step) { assert.ok(on(step, false)); most = Math.max(most, far(head)); assert.ok(far(foot) < 1e-9); }
    assert.ok(most > 0.005 && most < 0.15, `${id}: the head goes ${most.toFixed(3)} m far`);
    let more = true;
    for (let t = 0; t < 3; t += step) more = on(step, true);
    assert.ok(!more && far(head) < 0.001, `${id} doesn't come to rest`);
  }
});

test("the short text on a card keeps to the same rules, and begins with how large the animal is", () => {
  for (const { name, kind, known: { text, by }, facts: [[size, value]], sources } of all) {
    assert.ok(KINDS[kind], `${name}: ${kind}`);
    assert.ok(text.length > 60 && text.length < 200, `${name}: ${text.length} letters`);
    assert.doesNotMatch(text, /\b(du|dein|Ihnen)\b|[a-zäöüß,] Sie\b/, name);
    assert.ok(by.length && by.every((key) => sources[key]), `${name}: a source is missing`);
    assert.match(size, /länge|höhe|spannweite/i); assert.match(value, /meter/i);
  }
});

test("every animal has a picture for the list", () => {
  assert.deepEqual(readdirSync(new URL("./tierbilder/", import.meta.url)).sort(), all.map(({ id }) => `${id}.webp`).sort());
});

test("nobody learns where an animal lives that needs its peace, or who saw one", () => {
  const hidden = all.filter((a) => a.hidden).map((a) => a.id);
  assert.deepEqual(hidden, ["turmfalke", "schleiereule", "hirschkaefer"]);
  assert.deepEqual(reported.squares, all.filter((a) => !a.hidden).map((a) => a.id));
  assert.deepEqual(Object.keys(reported), ["read", "from", "animals", "squares", "grid", "cells"]);
  for (const id of hidden) {
    const animal = { ...all.find((a) => a.id === id), ...reported.animals[id] };
    assert.deepEqual(areasOf(squares, [animal]), []);
    assert.match(JSON.stringify(cardOf(animal)), /im Stadtgebiet/); assert.ok(cardOf(animal).foot);
  }
  for (const cell of reported.cells) assert.equal(cell.length, 2 + reported.squares.length);
});

test("nearly every report has its square, and no square is lost at the edge of the map", () => {
  assert.equal(squares.length, reported.cells.length);
  // Those whose spot is too unsure only count for the whole city.
  for (const [i, id] of reported.squares.entries()) { const n = sum(reported.cells.map((c) => c[i + 2])), { count } = reported.animals[id]; assert.ok(n <= count && n > count * 0.8, `${id}: ${n} of ${count}`); }
  // One kilometer to each side.
  for (const { ring } of squares) assert.ok(Math.abs(spanOf(ring).across - 1000) < 60, `${spanOf(ring).across} m`);
  for (const { title, license, link } of reported.from) { assert.match(license, /^CC(0-1|-BY-4)\.0$/, title); assert.match(link, /^https:\/\/doi\.org\/10\./); }
  // The page says that most of them come from there.
  const most = squares.toSorted((a, b) => sum(Object.values(b.counts)) - sum(Object.values(a.counts)))[0], { at } = spanOf(most.ring);
  assert.ok(Math.hypot((at[0] - 51.8836) * 111320, (at[1] - 8.159) * 68790) < 710, "the fullest square is no longer in Lette. Change the text about-tiere in index.html");
});

test("the theme shows one animal or all of them, and says what each color means", async () => {
  // `bauen.mjs` gives the page the address of each picture.
  registerHooks({ resolve: (what, about, next) => (what === "oelde:tierbilder" ? { url: `data:text/javascript,export default ${encodeURIComponent(JSON.stringify(Object.fromEntries(all.map(({ id }) => [id, `${id}.webp`]))))}`, shortCircuit: true } : next(what, about)) });
  const { tiere } = await import("./seite/themen/tiere.js"), laid = [], city = { areas: async ({ list }) => { if (list !== undefined) laid.push(list); }, border: async ({ on }) => laid.push(on), select() {}, knoll: () => 0.4, animals: (kinds) => [[7, 8.13], [4, 8.2]].map(([n, lon]) => ({ id: `${kinds[0]}:${n}`, at: [51.83, lon] })), animal: ({ id, choose }) => { const asked = id ?? choose; led.push(asked); return asked.includes(":") ? { id: asked.split(":").length > 2 ? asked : `${asked}:0`, kind: asked.split(":")[0], at: [51.83, 8.13], high: 0.1, size: [0.14, 0.26], facing: 165 } : null; } }, led = [], room = { wide: 1.6, up: 40, free: 0.8 };
  const helpers = { refresh() {}, look() {}, visit() {} }, panel = () => tiere.panel(city, helpers), press = (list, name) => list.find((b) => b.name === name).press();
  const found = await tiere.entries();
  assert.equal(found.length, 12);
  for (const [asked, id] of [["Eule", "schleiereule"], ["Schmetterling", "tagpfauenauge"], ["Rehe", "reh"], ["Fischreiher", "graureiher"]]) assert.equal(search(found, asked)[0]?.inside, id, asked);
  // The search is there before the pictures. Until those come, nobody asks for one that has no address.
  assert.deepEqual(panel().pictures, []); assert.match(panel().text, /werden geladen/);
  await tiere.on(city);
  assert.deepEqual(panel().pictures.map((p) => p.picture), all.map(({ id }) => `${id}.webp`));
  // A square counts kinds of animals for several of them, and reports for one.
  assert.deepEqual(panel().legend.map((l) => l.name), ["1 Tierart im Feld", "2 bis 4 Tierarten im Feld", "5 bis 9 Tierarten im Feld"]);
  // An animal with squares, seen from far enough away that all of them fit.
  const { opens, poseIn } = await tiere.visit(city, "igel");
  assert.equal(opens.animal.id, "igel"); assert.ok(poseIn(room).distance > 3500);
  assert.equal(laid.at(-1), false); assert.equal(laid.at(-2).length, reported.cells.filter((c) => c[3]).length);
  assert.deepEqual(panel().pictures.filter((p) => p.pressed).map((p) => p.name), ["Igel"]);
  assert.equal(panel().legend.length, STEPS.length);
  // A tap on one of its squares says how often it was reported there, and what else was.
  const card = tiere.card(await tiere.find(laid.at(-2).findIndex(({ square }) => square.counts.igel === 11)), city, helpers);
  assert.equal(card.name, "Igel: 11 Meldungen"); assert.equal(card.items.length, 9);
  for (const { more: [turn] } of [card, tiere.card(opens, city, helpers)]) assert.equal(turn.name, "Rundum ansehen");
  // It also lives on the map. The way there ends close to it, and its card says that the place is made up.
  assert.equal(tiere.more, "Zum nächsten Igel");
  const from = ([, lon]) => Math.abs(lon - 8.12), way = tiere.next(city, from); way.choose();
  assert.deepEqual(led.slice(-2), ["igel:7", "igel:7:0"], "the nearest one comes first");
  assert.deepEqual([way.pose.at, way.pose.lift], [[51.83, 8.13], 0.5]); assert.ok(way.pose.distance < 1.5);
  const met = await tiere.find(city.animal({ id: "igel:7:0" }));
  assert.match(tiere.card(met, city, helpers).foot, /ist ausgedacht/);
  assert.equal(tiere.close(met), "Heranzoomen"); assert.ok(!tiere.close(opens));
  assert.deepEqual((await tiere.visit(city, met.id)).pose, way.pose);
  tiere.next(city, from).choose(); assert.equal(led.at(-1), "igel:4:0", "then the one after it");
  // The one that keeps its place to itself shows the border of the city instead.
  assert.ok((await tiere.visit(city, "schleiereule")).poseIn(room).distance > 20_000);
  assert.deepEqual(laid.slice(-2), [[], true]);
  assert.deepEqual(panel().legend, []);
  // Back to several at once.
  press(panel().choices, "Säugetiere");
  await new Promise((done) => setTimeout(done));
  assert.deepEqual(panel().pictures.map((p) => p.name), ["Reh", "Igel", "Eichhörnchen"]);
  assert.equal(tiere.more, "Zum nächsten Säugetier");
  assert.equal(laid.at(-1), false);
  assert.equal(tiere.card({ square: { counts: { reh: 1, igel: 2, star: 9 } } }, city, helpers).name, "2 Tierarten gemeldet");
  tiere.off(city);
});
