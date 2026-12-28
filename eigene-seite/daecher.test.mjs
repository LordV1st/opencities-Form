// node --test eigene-seite/daecher.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { toGrid } from "../packages/opencities/src/builder/nrw.mjs";
import { roofsOf } from "../packages/opencities/src/engine/roof-planes.ts";
import { layRoofs, plantsOn, readRoofs } from "./daecher.mjs";
import { cut, partsOf } from "./dachseiten.mjs";
import { facingOf, MODULE, openRoofs, ringOf, roughly, YIELDS, yieldOf } from "./seite/dach.js";
import { dach } from "./seite/themen/dach.js";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8"), center = [51.8258, 8.1436];
const area = (ring) => Math.abs(ring.reduce((sum, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return sum + x * v - u * y; }, 0)) / 2;
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** A shapefile with these outlines, and its table. Only invented values. */
function files(rows) {
  const FIELDS = ["geb_id", "neigung", "richtung", "anzahl", "kw", "str"], WIDE = 16, head = Buffer.alloc(33 + FIELDS.length * 32);
  FIELDS.forEach((f, i) => { head.write(f, 32 + i * 32, "latin1"); head[32 + i * 32 + 16] = WIDE; });
  head[32 + FIELDS.length * 32] = 13;
  head.writeUInt16LE(head.length, 8);
  head.writeUInt16LE(1 + FIELDS.length * WIDE, 10);
  const shapes = rows.map(({ rings }, i) => {
    const closed = rings.map((r) => [...r, r[0]]), points = closed.flat(), b = Buffer.alloc(8 + 44 + closed.length * 4 + points.length * 16);
    b.writeInt32BE(i + 1, 0); b.writeInt32BE((b.length - 8) / 2, 4); b.writeInt32LE(5, 8); b.writeInt32LE(closed.length, 44); b.writeInt32LE(points.length, 48);
    closed.reduce((from, r, k) => { b.writeInt32LE(from, 52 + k * 4); return from + r.length; }, 0);
    points.forEach(([x, y], k) => { b.writeDoubleLE(x, 52 + closed.length * 4 + k * 16); b.writeDoubleLE(y, 60 + closed.length * 4 + k * 16); });
    return b;
  });
  return [Buffer.concat([Buffer.alloc(100), ...shapes]), Buffer.concat([head, ...rows.map((r) => Buffer.from(` ${FIELDS.map((f) => String(r[f]).padEnd(WIDE)).join("")}`, "latin1"))])];
}
const [east, north] = toGrid([center[1], center[0]]), there = (ring) => ring.map(([x, y]) => [Math.round(east) + x, Math.round(north) + y]).reverse();
/** Two houses: one with two sides of a roof, one with a single flat one. */
const HOUSES = [
  { geb_id: "DENW00SECRET1", neigung: 45, richtung: 180, anzahl: 20, kw: 8.7, str: 8000, rings: [there(box(0, 0, 10, 5))] },
  { geb_id: "DENW00SECRET2", neigung: 0, richtung: -1, anzahl: 10, kw: 4.35, str: 3900, rings: [there(box(40, 0, 50, 10))] },
  { geb_id: "DENW00SECRET1", neigung: 45, richtung: 0, anzahl: 18, kw: 7.83, str: 4000, rings: [there(box(0, 5, 10, 10))] },
];
/** Roofs as the map has them, as sections in half meters: top, roof, height of the roof, where it faces, and the outline. */
const mapOf = (...sections) => roofsOf({ buildings: [], parts: sections.map(([top, kind, rise, turn, ring], i) => [top * 2, 0, kind, rise * 2, turn, 0, "", "", i, `w${i}`, ...ring.flat().map((v) => v * 2)]) }, () => 0);
const FLAT = 0, GABLE = 3, SLOPE = 4, gable = [10, GABLE, 5, 0, box(0, 0, 10, 10)], hall = [4, FLAT, 0, 0, box(40, 0, 50, 10)], roof = mapOf(gable, hall);
const fileOf = (rows) => ({ scanned: 2019, edition: "2024-09", center, houses: readRoofs(...files(rows), center) });
const lay = (more) => layRoofs({ file: fileOf(HOUSES), center, reach: 1000, roof, ...more }), opened = (more) => openRoofs(JSON.parse(JSON.stringify(lay(more).file)));
/** What the map says about a tap. */
const tap = (roof, building = null) => ({ roof, building });

test("the state's file becomes houses with their roofs, without the numbers of the land register", () => {
  const { houses } = fileOf(HOUSES);
  assert.deepEqual(houses.map((h) => h.length), [2, 1]);
  const [direction, slope, big, modules, year] = houses[0][0];
  assert.deepEqual([direction, slope, modules, year], [180, 45, 20, 8000]);
  assert.ok(Math.abs(big - 50 * Math.SQRT2) < 1, `${big} m² along the slope`);
  assert.equal(houses[1][0][0], -1, "a flat roof faces nowhere");
  assert.doesNotMatch(JSON.stringify(houses), /SECRET/);
});

test("the state's file has to say what the page expects", () => {
  assert.throws(() => fileOf([{ ...HOUSES[0], str: "****" }]), /str isn't a number in row 1/, "a missing number is not taken as nothing");
  assert.throws(() => fileOf([{ ...HOUSES[0], kw: 8 }]), /Row 1 reckons with other modules/);
});

test("an outline is cut along a line, also where the line crosses it more than once", () => {
  const [low, high] = cut(box(0, 0, 10, 10), [0, 4], [-1, 0]);
  assert.deepEqual([low, high].map((r) => r.map(area)), [[40], [60]]);
  assert.deepEqual(cut(box(0, 0, 10, 10), [10, 0], [0, 1]).map((r) => r.length), [1, 0], "a line along an edge cuts nothing off");
  // A U: above the line are its two arms, below it is what joins them.
  const u = [[0, 0], [9, 0], [9, 9], [6, 9], [6, 3], [3, 3], [3, 9], [0, 9]], [base, arms] = cut(u, [0, 5], [-1, 0]);
  assert.deepEqual([base.map(area), arms.map(area)], [[9 * 5 - 6], [12, 12]]);
  assert.deepEqual(cut(u.toReversed(), [0, 5], [-1, 0])[1].map(area), [12, 12], "whichever way it runs");
});

/** The parts of a flat roof with these roofs of the register over it, as the kind and size of each. */
const flat = (ring, ...roofs) => partsOf(mapOf([4, FLAT, 0, 0, ring]).faces[0], roofs.map(([kind, r]) => ({ kind, rings: [r] })), () => true);
const told = (parts) => parts.map((p) => [p.kind, Math.round(p.rings.reduce((sum, r) => sum + area(r), 0))]);

test("a side of a roof gets one color up to its edges, and small things on it don't count", () => {
  assert.deepEqual(told(flat(box(0, 0, 10, 10), ["a", box(0.5, 0.5, 9.5, 9)])), [["a", 100]]);
  assert.deepEqual(told(flat(box(0, 0, 10, 10), ["a", box(0, 0, 10, 10)], ["b", box(4, 4, 6, 6)])), [["a", 100]]);
  assert.deepEqual(flat(box(0, 0, 10, 10), ["a", box(4, 4, 6, 6)]), [], "nearly all of it has no color in the register");
  assert.deepEqual(flat(box(0, 0, 10, 10), ["a", box(20, 0, 30, 10)]), []);
});

test("where large parts differ, the border between them is straight and runs along the roof", () => {
  const jagged = [[0, 0], [6, 0], [6.5, 3], [5.5, 5], [6.5, 8], [6, 10], [0, 10]], parts = flat(box(0, 0, 20, 10), ["a", jagged], ["b", box(6, 0, 20, 10)]);
  assert.deepEqual(told(parts), [["a", 60], ["b", 140]]);
  assert.deepEqual(parts[0].rings[0].map(([x]) => Math.round(x)).sort(), [0, 0, 6, 6]);
  assert.deepEqual(told(flat(box(0, 0, 30, 10), ["a", box(0, 0, 30, 10)], ["b", box(10, 0, 20, 10)])), [["a", 100], ["b", 100], ["a", 100]], "a stripe in the middle takes two cuts");
  // On a turned roof the border turns with it.
  const turn = (r) => r.map(([x, y]) => [x * 0.8 - y * 0.6, x * 0.6 + y * 0.8]), [left] = flat(turn(box(0, 0, 20, 10)), ["a", turn(box(0, 0, 6, 10))], ["b", turn(box(6, 0, 20, 10))]);
  assert.ok(left.rings[0].every(([x, y]) => [0, 6].some((v) => Math.abs(x * 0.8 + y * 0.6 - v) < 0.1)), `${left.rings[0]}`);
});

test("only what one sees of a roof decides about its color", () => {
  const ring = box(0, 0, 20, 10), [face] = mapOf([4, FLAT, 0, 0, ring]).faces, roofs = [{ kind: "a", rings: [box(0, 0, 12, 10)] }, { kind: "b", rings: [box(12, 0, 20, 10)] }];
  assert.deepEqual(told(partsOf(face, roofs, (x) => x > 11)), [["b", 80]], "and nothing is colored under a higher one");
});

test("a spot that has to stay without a color gets none from beside it", () => {
  const ring = box(0, 0, 60, 10), kept = box(28, 0, 31, 10), all = ["a", ring];
  assert.deepEqual(told(flat(ring, all, ["b", kept])), [["a", 600]], "too small for a color of its own");
  assert.deepEqual(told(flat(ring, all, [null, kept])), [["a", 280], ["a", 290]]);
  assert.deepEqual(flat(ring, [null, ring]), []);
});

test("what the build packs is what the page opens", () => {
  const roofs = opened({ plants: { w2: [32, "2020-05-01"] } });
  assert.deepEqual(roofs.houses, [0, 0, 1]);
  assert.deepEqual(roofs.kinds, [0, 4, 0]);
  assert.deepEqual(roofs.pieces.map((p) => p.roof), [0, 1, 2]);
  for (const p of roofs.pieces) for (const ring of p.rings) for (let i = 0; i < ring.length; i += 2) {
    const [x, y] = [ring[i], ring[i + 1]];
    assert.ok(Math.abs(p.up + p.east * x + p.north * y - (x > 30 ? 4 : 10 - Math.abs(y - 5))) < 0.02, `${x}, ${y}`);
  }
  const { size, ...first } = roofs.cardOf(tap(0)).roof;
  assert.deepEqual(first, { direction: 180, slope: 45, modules: 20, kw: 8.7, year: 8000 });
  assert.deepEqual(roofs.cardOf(tap(1)).roofs.map((r) => r.modules), [20, 18]);
});

test("the card takes the name and the plants of the building that someone tapped", () => {
  const { cardOf } = opened({ plants: { w2: [32, "2020-05-01"] } }), hall = { id: "w2", facts: { name: "Beispielhalle" } };
  assert.deepEqual([cardOf(tap(2, hall)).name, cardOf(tap(2, hall)).plant], ["Beispielhalle", [32, "2020-05-01"]]);
  assert.equal(cardOf(tap(2, { ...hall, edit: { name: "Neue Halle" } })).name, "Neue Halle");
  assert.equal(cardOf(tap(0, { id: "w1", facts: {} })).name, "Haus", "a house without a name of its own is a house");
  assert.deepEqual(cardOf(tap(null, hall)), { scanned: 2019, name: "Beispielhalle", plant: [32, "2020-05-01"] });
});

test("a house whose people don't want it stays out", () => {
  const { file } = lay({ without: [[center[0] + 2 / 111320, center[1] + 5 / 68800]] });
  assert.deepEqual([file.houses, file.facts.map(([, , , modules]) => modules)], [[1], [10]]);
  const beside = [center[0] + 30 / 111320, center[1]];
  assert.deepEqual(lay({ without: [beside, [center[0] + 2 / 111320, center[1] + 5 / 68800]] }).missed, [beside], "a spot without a roof is not passed over");
});

test("a roof that the map doesn't reach or has no house for is left out", () => {
  assert.deepEqual(lay({ reach: 20 }).file.houses, [2]);
  const { file, lost } = lay({ roof: mapOf(gable) });
  assert.deepEqual([file.houses, lost], [[2], 1]);
  // One side of the gable is missing on the map, but the house has the power of both.
  const half = lay({ roof: mapOf([10, SLOPE, 5, 180, box(0, 0, 10, 5)]) }), roofs = openRoofs(half.file);
  assert.deepEqual([half.file.houses, half.lost, roofs.pieces.map((p) => p.roof)], [[2], 2, [0]]);
  assert.equal(roofs.cardOf(tap(0)).roofs.length, 2);
});

test("roofs of a house that share a color on one side become one, with their numbers together", () => {
  const south = { ...HOUSES[0], anzahl: 10, kw: 4.35, str: 4000 }, rows = [{ ...south, rings: [there(box(0, 0, 5, 5))] }, { ...south, rings: [there(box(5, 0, 10, 5))] }, HOUSES[2], { ...HOUSES[1], geb_id: "DENW00SECRET3" }];
  const { file } = lay({ file: fileOf(rows) }), roofs = openRoofs(file);
  assert.deepEqual([file.houses, roofs.pieces.length], [[2, 1], 3]);
  const { size, ...both } = roofs.cardOf(tap(0)).roof;
  assert.deepEqual(both, { direction: 180, slope: 45, modules: 20, kw: 8.7, year: 8000 });
  assert.ok(Math.abs(size - 50 * Math.SQRT2) < 2, `${size}`);
  // The house next door has the same color and stays a house of its own.
  const next = lay({ file: fileOf([rows[0], { ...rows[1], geb_id: "DENW00SECRET3" }]) }).file;
  assert.deepEqual([next.houses, next.pieces.map((p) => p.length)], [[1, 1], [1, 1]]);
});

test("roofs that face another way stay apart, also where the map has only one side for them", () => {
  const { file } = lay({ file: fileOf([HOUSES[0], { ...HOUSES[2], str: 6900 }]), roof: mapOf([5, FLAT, 0, 0, box(0, 0, 10, 10)]) }), roofs = openRoofs(file);
  assert.deepEqual([roofs.kinds, roofs.pieces.map((p) => p.roof)], [[0, 0], [0, 1]]);
  assert.deepEqual([0, 1].map((i) => facingOf(roofs.cardOf(tap(i)).roof)), ["nach Süden, 45° geneigt", "nach Norden, 45° geneigt"]);
});

test("the house next door doesn't color a house that stays out", () => {
  const row = [[0, 6], [6, 9], [9, 40]].map(([a, b], i) => ({ ...HOUSES[0], geb_id: `DENW00SECRET${i}`, rings: [there(box(a, 0, b, 10))] })), one = mapOf([4, FLAT, 0, 0, box(0, 0, 40, 10)]);
  const { file } = lay({ file: fileOf(row), roof: one, without: [[center[0] + 5 / 111320, center[1] + 7.5 / 68800]] }), spans = openRoofs(file).pieces.map(({ rings: [r] }) => r.filter((_, i) => i % 2 === 0));
  assert.equal(file.houses.length, 2);
  for (const xs of spans) assert.ok(Math.max(...xs) < 6.6 || Math.min(...xs) > 8.4, `${xs}`);
});

test("a map with another middle has the roofs at the same places", () => {
  const moved = [center[0] + 100 / 111320, center[1]], { file } = lay({ center: moved, roof: mapOf(...[gable, hall].map((h) => h.with(4, h[4].map(([x, y]) => [x, y - 100])))) }), [x, y] = openRoofs(file).pieces[0].rings[0], [u, v] = opened().pieces[0].rings[0];
  assert.ok(Math.hypot(x - u, y + 100 - v) < 0.3, `${x}, ${y} and ${u}, ${v}`);
});

test("the plants of a building count together, once each, and those that are only planned don't", () => {
  const scene = { buildings: [["w1", 20, 0, 0, 20, 0, 20, 20, 0, 20], ["w2", 20, 80, 0, 100, 0, 100, 20, 80, 20]] }, plants = [{ kw: 40, since: "2021-03-01" }, { kw: 30 }, { kw: 32.5, since: "2019-05-01" }];
  const area = { at: center, turn: 0, pieces: [[10, 10, 50, 50], [50, 50, 90, 90]] }, areas = [{ ...area, plants: [0, 1] }, { ...area, plants: [2, 0] }, { ...area, plants: [2], mount: "table", at: [center[0], center[1] + 40 / 68800] }];
  assert.deepEqual(plantsOn({ plants, areas }, { scene, center }), { w1: [72.5, "2019-05-01"] });
  const wide = { ...area, plants: [0], at: [center[0], center[1] + 40 / 68800] };
  assert.deepEqual(plantsOn({ plants, areas: [...areas, wide] }, { scene, center }), { w1: [72.5, "2019-05-01", true], w2: [40, "2021-03-01", true] }, "a plant on two buildings says so on both");
});

test("the file has every roof once and no hint at who lives there", () => {
  const file = JSON.parse(read("./dachsonne.json")), roofs = file.houses.flat();
  assert.ok(roofs.length > 38_500, `${roofs.length}`);
  for (const [direction, slope, size, modules, year, ...rings] of roofs) {
    assert.ok(direction >= -1 && direction < 360 && slope >= 0 && slope < 90 && size > 0 && modules > 0 && rings.length > 0);
    assert.ok(year / (modules * MODULE) > 300 && year / (modules * MODULE) < 1200, `${modules} modules give ${year} kWh`);
  }
  assert.doesNotMatch(read("./dachsonne.json"), /DENW/);
});

test("the colors only get darker, from the most power to the least", () => {
  const light = YIELDS.map(({ color }) => [1, 3, 5].map((k) => { const c = parseInt(color.slice(k, k + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; })).map(([r, g, b]) => Math.cbrt(0.2126 * r + 0.7152 * g + 0.0722 * b));
  light.slice(1).forEach((l, i) => assert.ok(light[i] - l > 0.05, `${YIELDS[i].label} and ${YIELDS[i + 1].label}`));
  assert.deepEqual([850, 849, 750, 650, 550, 10].map((year) => yieldOf({ year, kw: 1 })), [0, 1, 1, 2, 3, 4]);
});

test("the card says it in plain words and only roughly", () => {
  assert.deepEqual(ringOf([10, 20, 5, -5]), [1, 2, 1.5, 1.5]);
  assert.equal(facingOf({ direction: 181, slope: 45 }), "nach Süden, 45° geneigt");
  assert.equal(facingOf({ direction: 350, slope: 30 }), "nach Norden, 30° geneigt");
  assert.equal(facingOf({ direction: -1, slope: 2 }), "flach");
  assert.deepEqual([8, 87, 1234, 38_765].map(roughly), ["8", "87", "1.200", "39.000"]);
});

test("the card adds the roofs of a house up, and always says that it is no advice", () => {
  const { cardOf } = opened({ plants: { w2: [32, "2020-05-01"] } }), card = dach.card(cardOf(tap(0))), rows = Object.fromEntries(card.rows);
  assert.equal(card.name, "Haus");
  assert.match(card.note, /^Rechnerisch passen hier bis zu 38 Module/);
  assert.equal(rows.Leistung, "bis zu 16,5 Kilowatt");
  assert.equal(rows["Strom im Jahr"], "etwa 12.000 Kilowattstunden");
  assert.match(rows["Diese Fläche"], /^nach Süden, 45° geneigt, 7\d m²$/);
  assert.match(card.foot, /ersetzt keine Beratung/);
  const only = dach.card(cardOf(tap(2)));
  assert.ok(only.rows.some(([k]) => k === "Dachfläche") && !only.rows.some(([k]) => k === "Davon hier"));
  const has = dach.card(cardOf(tap(2, { id: "w2", facts: {} }))), none = dach.card(cardOf(tap(null))), bare = dach.card(cardOf(tap(null, { id: "w2", facts: {} })));
  assert.match(Object.fromEntries(has.rows)["Schon da"], /^32 Kilowatt, seit Mai 2020$/);
  assert.match(Object.fromEntries(dach.card({ ...cardOf(tap(2)), plant: [1035.3, "2025-05-28", true] }).rows)["Schon da"], /^1 Megawatt, seit Mai 2025, zusammen mit anderen Gebäuden$/);
  assert.match(none.note, /zeigt die Karte keine Zahlen.* Messung von 2019/);
  assert.deepEqual([none.rows, bare.rows], [[], has.rows.filter(([k]) => k === "Schon da")], "a plant shows on a roof without numbers too");
  assert.doesNotMatch(JSON.stringify([card, only, has, none, dach.panel(null, {}).note]), /geeignet|lohnt|empfehl/);
  assert.match(dach.panel(null, {}).note, /ersetzt keine Beratung/);
});
