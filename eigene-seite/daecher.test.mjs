// node --test eigene-seite/daecher.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { toGrid } from "../packages/opencities/src/builder/nrw.mjs";
import { calm, layOn, layRoofs, plantsOn, readRoofs } from "./daecher.mjs";
import { facingOf, MODULE, openRoofs, ringOf, roughly, YIELDS, yieldOf } from "./seite/dach.js";
import { dach } from "./seite/themen/dach.js";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8"), center = [51.8258, 8.1436];
const area = (ring) => Math.abs(ring.reduce((sum, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return sum + x * v - u * y; }, 0)) / 2;
const sizeOf = ([ring, ...holes]) => area(ring) - holes.reduce((sum, h) => sum + area(h), 0);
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
/** The roofs that the map has there: a gable from west to east, and a flat one. */
const gable = (x, y) => (x < -1 || x > 11 || y < -1 || y > 11 ? null : y < 5 ? { up: 5, east: 0, north: 1 } : { up: 15, east: 0, north: -1 }), roof = (x, y) => (x > 39 && x < 51 && y > -1 && y < 11 ? { up: 4, east: 0, north: 0 } : gable(x, y));
const fileOf = (rows) => ({ scanned: 2019, edition: "2024-09", center, houses: readRoofs(...files(rows), center) });
const lay = (more) => layRoofs({ file: fileOf(HOUSES), center, reach: 1000, roof, ...more }), opened = (more) => openRoofs(JSON.parse(JSON.stringify(lay(more).file)));
/** What the map says about a tap. */
const tap = (roof, building = null) => ({ roof, building });

test("the state's file becomes houses with their roofs, without the numbers of the land register", () => {
  const { houses } = fileOf(HOUSES);
  assert.deepEqual(houses.map((h) => h.length), [2, 1]);
  const [direction, slope, big, modules, kw, year] = houses[0][0];
  assert.deepEqual([direction, slope, modules, kw, year], [180, 45, 20, 8.7, 8000]);
  assert.ok(Math.abs(big - 50 * Math.SQRT2) < 1, `${big} m² along the slope`);
  assert.equal(houses[1][0][0], -1, "a flat roof faces nowhere");
  assert.doesNotMatch(JSON.stringify(houses), /SECRET/);
});

test("a number that is missing in the state's file is not taken as nothing", () => {
  assert.throws(() => fileOf([{ ...HOUSES[0], str: "****" }]), /str isn't a number in row 1/);
});

test("the noise in the state's outlines goes, but the size stays", () => {
  const jagged = [[0, 0], [10, 0], [10, 4], [9.5, 4], [9.5, 4.5], [10, 4.5], [10, 10], [5, 10], [5, 9], [4.5, 9], [4.5, 10], [0, 10]], chimney = box(3, 3, 3.5, 3.5).reverse();
  const smooth = calm([jagged, chimney]);
  assert.equal(smooth.length, 1, "a hole of one cell is filled");
  assert.ok(Math.abs(area(smooth[0]) - 100) < 3, `${area(smooth[0])} m²`);
  const [ring, hole] = calm([box(0, 0, 12, 12), box(4, 4, 8, 8).reverse()]);
  assert.ok(area(ring) > 140 && Math.abs(area(hole) - 16) < 2, "a wide hole stays");
  assert.equal(area(calm([box(0, 0, 8, 0.5)])[0]), 4, "a roof that is only a thin strip doesn't vanish");
});

test("a roof that lies on one side of the map's roof stays as it is", () => {
  const rings = [box(0, 0, 10, 4.5)], pieces = layOn(rings, gable);
  assert.deepEqual(pieces, [{ up: 5, east: 0, north: 1, rings }]);
});

test("a roof across the ridge is cut there, and what has no roof below is left out", () => {
  const pieces = layOn([box(1, 0, 9, 14)], gable);
  assert.deepEqual(pieces.map((p) => p.north).sort(), [-1, 1]);
  assert.ok(Math.abs(pieces.reduce((sum, p) => sum + sizeOf(p.rings), 0) - 8 * 11) < 6);
  for (const { north: n, rings } of pieces) for (const [, y] of rings[0]) assert.ok(n > 0 ? y < 5.6 : y > 4.4 && y < 11.6, `${y}`);
  assert.deepEqual(layOn([box(200, 0, 210, 10)], gable), []);
});

test("a wide hole in a roof stays open", () => {
  const [{ rings }] = layOn([box(0, 0, 10, 10), box(3, 3, 7, 7).reverse()], () => ({ up: 5, east: 0, north: 0 }));
  assert.ok(rings.length === 2 && Math.abs(sizeOf(rings) - 84) < 1);
});

test("what the build packs is what the page opens", () => {
  const roofs = opened({ plants: { w2: [32, "2020-05-01"] } });
  assert.deepEqual(roofs.houses, [0, 0, 1]);
  assert.deepEqual(roofs.kinds, [0, 4, 0]);
  assert.deepEqual(roofs.pieces.map((p) => p.roof), [0, 1, 2]);
  // Two modules have 0.87 kW, which the file rounds to 0.9.
  assert.deepEqual(openRoofs({ houses: [1], facts: [[190, 41, 13, 2, 0.9, 663]], pieces: [[]], plants: {} }).kinds, [1]);
  for (const p of roofs.pieces) for (const ring of p.rings) for (let i = 0; i < ring.length; i += 2) {
    const [x, y] = [ring[i], ring[i + 1]], under = roof(x, y);
    // The sides meet at the ridge, where the plane of either one is right.
    assert.ok(Math.abs(p.up + p.east * x + p.north * y - (under.up + under.east * x + under.north * y)) < 0.6, `${x}, ${y}`);
  }
  const { size, ...first } = roofs.cardOf(tap(0)).roof;
  assert.deepEqual(first, { direction: 180, slope: 45, modules: 20, kw: 8.7, year: 8000 });
  assert.deepEqual(roofs.cardOf(tap(1)).roofs.map((r) => r.kw), [8.7, 7.8]);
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
  const { file, lost } = lay({ roof: gable });
  assert.deepEqual([file.houses, lost], [[2], 1]);
  // One side of the gable is missing on the map, but the house has the power of both.
  const half = lay({ roof: (x, y) => (y < 4.5 ? gable(x, y) : null) }), roofs = openRoofs(half.file);
  assert.deepEqual([half.file.houses, half.lost, roofs.pieces.map((p) => p.roof)], [[2], 2, [0]]);
  assert.equal(roofs.cardOf(tap(0)).roofs.length, 2);
});

test("a map with another middle has the roofs at the same places", () => {
  const moved = [center[0] + 100 / 111320, center[1]], { file } = lay({ center: moved, roof: (x, y) => roof(x, y + 100) }), [x, y] = openRoofs(file).pieces[0].rings[0], [u, v] = opened().pieces[0].rings[0];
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
  assert.ok(roofs.length > 38_000, `${roofs.length}`);
  for (const [direction, slope, size, modules, kw, year, ...rings] of roofs) {
    assert.ok(direction >= -1 && direction < 360 && slope >= 0 && slope < 90 && size > 0 && modules > 0 && rings.length > 0);
    assert.ok(year / kw > 300 && year / kw < 1200, `${year / kw}`);
    assert.ok(Math.abs(kw - modules * MODULE) < 0.2, `${modules} modules have ${kw} kW`);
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
