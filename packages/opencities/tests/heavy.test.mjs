import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { applyEdits } from "../src/engine/data.ts";
import { checkBuilding } from "../src/check.mjs";
import { HEAVY, lighten, SIMPLE, simpler, trianglesOf, wrong } from "../src/engine/heavy.ts";
import { chosen, looks, ROOM } from "../src/engine/near.ts";
import { partGeometry } from "../src/engine/parts.ts";
import { cut } from "../src/engine/squares.ts";

const places = new URL("../../../places/", import.meta.url), json = (f) => JSON.parse(readFileSync(new URL(f, places), "utf8"));
const partsOf = (place, id) => applyEdits({ buildings: [], parts: [] }, { buildings: { [id]: json(`${place}/buildings/${id}.json`) }, businesses: [] }, json(`${place}/place.json`).center).parts;
const drawn = (parts) => partGeometry(parts, () => 0, () => 0), sum = (parts) => parts.reduce((n, p) => n + trianglesOf(p), 0);
const boxOf = (parts) => { const b = drawn(parts); b.computeBoundingBox(); return b.boundingBox; };
const heaviest = readdirSync(new URL("au/sydney/buildings/", places)).map((f) => f.slice(0, -5)).find((id) => json(`au/sydney/buildings/${id}.json`).name === "Queen Victoria Building");
const HEAVIES = [["au/sydney", "r9596872"], ["us/philadelphia", "r4720912"], ["us/seattle", "w12903132"], ["mx/mexico-city", "w862852010"]];

test("a simple version keeps the height and the outline, and is much lighter", () => {
  for (const [place, id] of HEAVIES) {
    const parts = partsOf(place, id), few = simpler(parts, 1500), a = boxOf(parts), b = boxOf(few);
    assert.ok(sum(few) <= 1500, `${id} has ${sum(few)}`);
    assert.equal(b.max.y, a.max.y, id);
    for (const k of ["x", "z"]) assert.ok(Math.abs(a.min[k] - b.min[k]) < 6 && Math.abs(a.max[k] - b.max[k]) < 6, `${id} ${k}`);
  }
});
test("the estimate of triangles is close to what is drawn", () => {
  for (const [place, id] of HEAVIES) { const parts = partsOf(place, id), real = drawn(parts).index.count / 3; assert.ok(Math.abs(sum(parts) - real) < real * 0.35, `${id}: ${sum(parts)} and ${real}`); }
});
test("a board is as thick at its upper end as at its lower one, and stays a board in the simple version", () => {
  const board = (base) => ({ outline: [[0, 0], [0, 0.0001], [0.000003, 0.0001], [0.000003, 0]], base, top: 8, roof: "board", roofHeight: 4, slopeToward: 270, wall: "#ffffff", windows: "none" }), file = (base) => ({ id: "w1", name: "A", by: "someone", shapeSources: ["https://example.org/a"], sections: [board(base)] });
  const { parts } = applyEdits({ buildings: [], parts: [] }, { buildings: { w1: file(3.8) }, businesses: [] }, [0, 0]), at = drawn(parts).attributes.position, up = (x) => { const y = []; for (let i = 0; i < at.count; i++) if (Math.abs(at.getX(i) - x) < 0.1) y.push(at.getY(i)); return [Math.min(...y), Math.max(...y)].map((v) => Math.round(v * 10) / 10); };
  assert.deepEqual([up(0), up(11.13)], [[3.8, 4], [7.8, 8]]);
  assert.deepEqual(simpler([...parts, ...partsOf("us/seattle", "w12903132")], 1500).filter((p) => p[2] === 7), parts);
  const says = (base) => checkBuilding(file(base), "w1.json", { center: [0, 0], outlines: new Map() }).filter((m) => /board/.test(m)).length;
  assert.deepEqual([says(3.8), says(4), says(undefined)], [0, 1, 0]);
});
test("an open frame such as a Ferris wheel keeps its shape, and isn't filled in", () => {
  const parts = partsOf("ae/dubai", "w1047288986"), { parts: few } = lighten(parts), a = boxOf(parts), b = boxOf(few);
  const holds = (list) => list.reduce((n, p) => { const at = []; for (let i = 10; i < p.length; i += 2) at.push([p[i] / 2, p[i + 1] / 2]); return n + Math.abs(at.reduce((s, [x, y], i) => { const [u, v] = at[(i + 1) % at.length]; return s + x * v - u * y; }, 0) / 2) * (p[0] - p[1] - p[3] / 2); }, 0);
  assert.ok(sum(parts) > HEAVY && sum(few) <= HEAVY, `it has ${sum(few)}`);
  assert.ok(Math.abs(holds(few) / holds(parts) - 1) < 0.05, `it holds ${holds(few) / holds(parts)} times as much`);
  for (const k of ["x", "y", "z"]) assert.ok(Math.abs(a.min[k] - b.min[k]) < 2 && Math.abs(a.max[k] - b.max[k]) < 2, k);
});
test("a simple version stays close to the real shape, also for towers, colonnades and slanted glass", () => {
  // The most that may change from solid to air or back, as a share of the building: Wat Ratchaburana, the Palace on the Isle, Dom Bez Kantów and Seattle's Central Library. The grid alone gives 0.17, 0.16, 0.17 and 0.15.
  for (const [place, id, most] of [["th/ayutthaya", "w242169849", 0.1], ["pl/warsaw", "w1325609735", 0.08], ["pl/warsaw", "w628930715", 0.06], ["us/seattle", "w37056442", 0.04]]) {
    const parts = partsOf(place, id), few = simpler(parts), off = wrong(parts, few);
    assert.ok(sum(few) <= SIMPLE, `${id} has ${sum(few)}`);
    assert.ok(off < most, `${id} is ${off} off`);
    assert.ok(few.every((p) => p.every((v) => typeof v !== "number" || Number.isFinite(v))), id);
  }
  assert.equal(wrong(partsOf("us/seattle", "w37056442"), partsOf("us/seattle", "w37056442")), 0);
});
test("walls that glow after dark are allowed, and drawn as such", () => {
  const { center } = json("ae/dubai/place.json"), at = (n, e) => [center[0] + n / 111320, center[1] + e / 100000], lit = (windows) => ({ id: "w1", name: "Lit", by: "someone", shapeSources: ["https://example.org/plan"], notes: "Estimated.", sections: [{ outline: [at(0, 0), at(0, 20), at(20, 20), at(20, 0)], top: 30, wall: "#eeeeee", windows }] });
  const drawnWith = (windows) => drawn(applyEdits({ buildings: [], parts: [] }, { buildings: { w1: lit(windows) }, businesses: [] }, center).parts), looks = (g) => Object.values(g.attributes).map((a) => [...a.array].join()).join();
  assert.deepEqual(checkBuilding(lit("lit"), "w1.json", { center, outlines: new Map() }).filter((m) => m.includes("windows")), []);
  assert.equal(checkBuilding(lit("neon"), "w1.json", { center, outlines: new Map() }).filter((m) => m.includes("windows")).length, 1);
  assert.notEqual(looks(drawnWith("lit")), looks(drawnWith("none")));
});
test("a small house gets a lighter simple version than a large building of the same shape", () => {
  const house = (wide) => Array.from({ length: 900 }, (_, k) => { const x = ((k % 30) / 30) * wide, y = (Math.floor(k / 30) / 30) * wide, s = wide / 30; return [40 + (k % 3), 0, 0, 0, 0, 0, "", "", 1_000_009, "w9", x, y, x + s, y, x + s, y + s, x, y + s]; });
  const [small, large] = [house(30), house(300)].map((parts) => lighten(parts).parts);
  assert.ok(sum(small) <= SIMPLE * 0.36 && sum(small) < sum(large) && sum(large) <= SIMPLE, `${sum(small)} and ${sum(large)}`);
  // The map's files hold corners in hundredths.
  assert.ok([...small, ...large].every((p) => p.slice(10).every((v) => Math.round(v * 100) / 100 === v)));
});
test("a small building that would lose its shape gets as much room as a large one", () => {
  // A windmill, whose sails would be filled in, and a water tower.
  for (const [place, id] of [["dk/copenhagen", "w27128534"], ["pl/warsaw", "w25748427"]]) {
    const parts = partsOf(place, id), few = lighten(parts).parts;
    assert.ok(sum(few) <= HEAVY && wrong(parts, few) < 0.1, `${id} has ${sum(few)} and is ${wrong(parts, few)} off`);
  }
});
test("light buildings, and those from the open map, stay whole", () => {
  const ring = [0, 0, 40, 0, 40, 40, 0, 40], light = [[60, 0, 0, 0, 0, 0, "", "", 1_000_005, "w5", ...ring]], many = Array.from({ length: 500 }, () => [60, 0, 0, 0, 0, 0, "", "", 7, "w6", ...ring]);
  assert.ok(sum(many) > HEAVY);
  assert.deepEqual(lighten([...light, ...many]).parts, [...light, ...many]);
});
test("a square holds the simple version, and the details hold every section", () => {
  const place = json("au/sydney/place.json"), id = heaviest, scene = json("au/sydney/scene.json"), data = applyEdits(scene, { buildings: { [id]: json(`au/sydney/buildings/${id}.json`) }, businesses: [] }, place.center);
  const { rows, details } = cut(data, place.center), square = [...rows.values()].find((r) => r.x), full = data.parts.filter((p) => p[9] === id);
  assert.deepEqual(details.get(id), full);
  assert.deepEqual(square.x[0].slice(0, 2), [full[0][8], id]);
  const here = square.p.filter((p) => p[9] === id);
  assert.ok(here.length && sum(here) < sum(full));
});
test("close-up detail stays within its room, nearest first", () => {
  const thing = (far, open = false, triangles = 100_000) => ({ far, open, cost: { triangles, bytes: 1e6 } }), most = { triangles: 250_000, bytes: 10e6 }, [a, b, near, beside, light] = [thing(50, true), thing(400, true), thing(100), thing(380), thing(500, false, 10_000)];
  assert.deepEqual(chosen([near, a], most), [a, near]);
  assert.deepEqual(chosen([b, near, a], most), [a, near]);
  // One that is about as close as an open one waits, and once it took its place, that one waits too.
  assert.deepEqual(chosen([beside, b, a], most), [a, b]);
  assert.deepEqual(chosen([{ ...beside, open: true }, { ...b, open: false }, a], most), [a, { ...beside, open: true }]);
  assert.deepEqual(chosen([a, b, light], most), [a, b, light]);
  // One building always fits, however detailed the checks let it be.
  for (const [k, triangles] of [["small", 130_000], ["large", 260_000]]) assert.equal(chosen([thing(10, false, triangles)], ROOM[k]).length, 1);
});
test("a church counts before the houses in front of it, and a shed after the house beside it", () => {
  const church = { x: 66, y: 43, z: 36 }, house = { x: 36, y: 15, z: 19 }, shed = { x: 5, y: 3, z: 10 };
  assert.ok(looks(280, church) < looks(180, house));
  assert.ok(looks(160, house) < looks(160, shed));
  // Whoever stands at a wall is as close as anyone can be, whatever its size.
  assert.equal(looks(0, shed), 0);
  assert.ok(looks(20, house) < looks(100, church));
});
test("a building with far too many triangles is told to become a 3D model", () => {
  const at = (k, r) => [40 + r * Math.sin(k), -75 + r * Math.cos(k)], outline = Array.from({ length: 200 }, (_, k) => at((k / 200) * 2 * Math.PI, 0.0002)), scene = { center: [40, -75], outlines: new Map([["w1", [outline.map(([a, b]) => [(b + 75) * 111320 * Math.cos((40 * Math.PI) / 180) * 2, (a - 40) * 222640])]]]) };
  const b = { id: "w1", name: "A", by: "someone", shapeSources: ["https://example.com/a"], sections: Array.from({ length: 20 }, () => ({ outline, top: 20, roof: "dome", roofHeight: 5 })) };
  assert.match(checkBuilding(b, "w1.json", scene).join("\n"), /over the limit of 45,000/);
});
