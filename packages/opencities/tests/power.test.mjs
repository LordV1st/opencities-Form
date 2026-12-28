import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import * as THREE from "three";
import { lineOf, numberOf, powerOf as joined, withoutEchoes } from "../src/builder/power.mjs";
import { checkPower } from "../src/check.mjs";
import { powerOf } from "../src/engine/power.ts";
import { armOver, barsOf, halfAt, hanging, hooksOf, kindOf, pulls, wiresOf } from "../src/engine/power-shapes.ts";

const center = [51.8, 8.1], WIDE = 111320 * Math.cos((center[0] * Math.PI) / 180), at = (east, north) => [center[0] + north / 111320, center[1] + east / WIDE];
const types = {
  hang: { shaft: [[-20, 1.5], [0, 0.6], [5, 0.05]], arms: [[0, 6, 1.4]], wires: [[0, 5, 0, "fixed"], [-5, -2, 110, 0.45], [5, -2, 110, 0.45]] },
  pull: { shaft: [[-20, 2], [0, 0.8], [6, 0.05]], arms: [[0, 6, 1.4]], wires: [[0, 6, 0, "fixed"], [-5, 0, 110, "pull"], [5, 0, 110, "pull"]] },
  arms: { shaft: [], arms: [[0, 6, 1.4]], wires: [[-5, 0, 110, "pull"]] },
};
/** Three pylons in a row to the north, 200 meters apart, with an arm for a line to the east on the second, and one nobody drew a line to. */
const scan = {
  source: "Example Scan", license: "CC0", url: "https://example.org/scan", flown: [{ on: "2024-03-16" }], types,
  pylons: [
    { id: "n1", type: "pull", at: at(0, 0), turn: 0, foot: 60, arm: 20, tall: 26 }, { id: "n2", type: "hang", at: at(0, 200), turn: 0, foot: 60, arm: 20, tall: 25 }, { id: "n3", type: "pull", at: at(0, 400), turn: 0, foot: 60, arm: 20, tall: 26 },
    { id: "n2-branch", type: "arms", at: at(0, 200), turn: 90, foot: 60, arm: 14, on: "n2" }, { id: "n4", type: "pull", at: at(250, 200), turn: 90, foot: 60, arm: 14, tall: 20 }, { id: "n9", type: "pull", at: at(900, 900), turn: 0, foot: 60, arm: 20, tall: 26 },
  ],
  spans: [["n1", "n2", 3, 1], ["n2", "n3", 3, 1], ["n2-branch", "n4", 4, 0, [[0, 1]]], ["n3", "n9", 3, 1]],
};
const elements = [
  { type: "node", id: 1, lat: 51.8, lon: 8.1, tags: { power: "tower", ref: "4373 M 71" } }, { type: "node", id: 7, lat: 51.801, lon: 8.1, tags: { power: "tower" } },
  { type: "way", id: 10, nodes: [1, 2, 3, 7], tags: { power: "line", voltage: "110000;380000", operator: "Netz GmbH;Strom AG", name: "Adorf - Bestadt Nord" } }, { type: "way", id: 11, nodes: [4, 2], tags: { power: "line", voltage: "110000", frequency: "16.7", operator: "Bahn GmbH" } },
  { type: "relation", id: 20, tags: { route: "power", voltage: "380000", name: "Adorf - Cedorf Süd+Nord", operator: "Netz" }, members: [{ type: "way", ref: 10 }] },
];
const file = () => { const { gone, missing, ...f } = joined(scan, elements, ([lat]) => lat < 51.809); return { source: "OpenStreetMap contributors", license: "ODbL-1.0", scan: scan.source, read: "2026-12-28", flown: scan.flown, ...f }; };

test("the map says whose a line is and where it goes", () => {
  const { gone, missing, lines, pylons, spans } = joined(scan, elements, ([lat]) => lat < 51.809);
  assert.deepEqual(lines[0], { id: "w10", kv: [380, 110], by: ["Netz"], runs: [{ kv: 380, name: "Adorf – Cedorf" }] }, "a circuit knows more than its line");
  assert.deepEqual(lines[1], { id: "w11", kv: [110], rail: true, by: ["Bahn"], runs: [] });
  assert.deepEqual(lineOf(elements[2], []).runs, [{ kv: 380, name: "Adorf – Bestadt" }], "without a circuit the name of the line has to do");
  assert.equal(numberOf("4373 M 71"), "71"); assert.equal(numberOf("7774"), "7774"); assert.equal(numberOf(undefined), undefined);
  assert.deepEqual(gone, ["n3 to n9"], "the map has no line between them"); assert.deepEqual(missing, ["n7"], "nobody measured this one");
  assert.deepEqual(pylons.map((p) => p.id), ["n1", "n2", "n3", "n2-branch", "n4"], "without the one that has no line");
  assert.equal(pylons[0].arm, 80, "above the sea, so it stays right when the map's zero moves"); assert.deepEqual(pylons[1].lines, [0, 1], "with the line on its extra arms"); assert.equal(pylons[3].on, 1); assert.deepEqual(spans[2], [3, 4, 1, 4, 0, [[0, 1]]]);
});

test("odd answers of the map don't break the file", () => {
  const circuit = (voltage) => [{ tags: { route: "power", name: "Adorf - Bestadt", ...(voltage && { voltage }) } }];
  assert.deepEqual(lineOf(elements[2], circuit()).runs, [{ kv: 380, name: "Adorf – Bestadt" }], "a circuit without a voltage has the one of its line"); assert.equal(lineOf(elements[2], circuit("110000;220000")).runs[0].kv, 220);
  assert.deepEqual(lineOf({ id: 1, tags: {} }, circuit("110000")).kv, [110], "and the other way around");
  // The main line is no longer in the map, but the one on its pylon's extra arms is.
  const { pylons, spans } = joined(scan, elements.filter((e) => e.id !== 10), () => true);
  assert.deepEqual(pylons.map((p) => [p.id, p.on, p.lines]), [["n2", undefined, [0]], ["n2-branch", 0, [0]], ["n4", undefined, [0]]], "the pylon stays for its arms"); assert.deepEqual(spans.map((s) => s.slice(0, 3)), [[1, 2, 0]]);
});

test("trees that are echoes of a pylon or a wire go, and the others keep their numbers", () => {
  const f = file(), tree = (east, north, tall) => [east * 2, north * 2, tall * 10 + 2000], trees = Int16Array.from([...tree(1, 1, 15), ...tree(5, 100, 25), ...tree(5, 100, 12), ...tree(30, 100, 25), ...tree(-5.5, 401, 20), ...tree(-5.5, 401, 9)]);
  const left = withoutEchoes(trees, f, () => 60, center);
  assert.equal(left.length, trees.length); assert.ok(trees[2] > 0, "the list it was given stays as it is");
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((i) => left[i * 3 + 2] > 0), [false, false, true, true, false, true], "in a pylon, as high as a wire, under it, beside it, as high as an arm, and under that");
  assert.deepEqual(withoutEchoes(left, f, () => 60, center), left, "nothing is left for a second time");
});

test("every pylon is built from what was measured", () => {
  assert.equal(halfAt(types.hang.shaft, -20), 1.5); assert.equal(halfAt(types.hang.shaft, -10), 1.05); assert.ok(halfAt(types.hang.shaft, -30) > 1.5, "a taller one is wider at its foot");
  assert.equal(armOver(types.hang, -2)[0], 0); assert.equal(pulls(types.hang), false); assert.equal(pulls(types.pull), true);
  const real = JSON.parse(readFileSync(new URL("../../../places/de/oelde/power.json", import.meta.url), "utf8"));
  for (const [name, type] of Object.entries({ ...types, ...real.types })) {
    const [fine, far] = [true, false].map((f) => barsOf(type, f)), reach = Math.max(...type.arms.map(([, r]) => r));
    assert.ok(far.length < fine.length, `${name}: from far away it has fewer bars`); assert.ok(far.every((b) => !b.kind), "and no insulators");
    for (const { a, b, half } of fine) { assert.ok([...a, ...b, half].every(Number.isFinite), name); assert.ok(half > 0 && Math.max(Math.abs(a[0]), Math.abs(b[0])) <= reach + 0.01, name); }
    // Each hanging wire ends at an insulator.
    for (const [across, high, , hold] of type.wires) if (typeof hold === "number") assert.ok(fine.some((b) => b.b[0] === across && Math.abs(b.b[1] - high) < 0.2), name);
  }
});

test("the legs reach the ground, however tall a pylon is", () => {
  const low = (bars) => Math.min(...bars.flatMap((b) => [b.a[1], b.b[1]]));
  assert.equal(low(barsOf(types.hang, true)), -20); assert.equal(low(barsOf(types.hang, false, -26)), -26); assert.equal(low(barsOf(types.hang, true, -10)), -20, "a short one stands in the ground"); assert.equal(barsOf(types.arms, true, -26).length, barsOf(types.arms, true).length);
});

test("wires lead from hook to hook", () => {
  const [top, left, right] = hooksOf(types.hang, [10, 30, 20], 90);
  assert.deepEqual(top.map(Math.round), [10, 35, 20]); assert.deepEqual(left.map(Math.round), [10, 28, 15], "whoever looks east has north on the left"); assert.deepEqual(right.map(Math.round), [10, 28, 25]);
  const holder = (type) => ({ type, hooks: hooksOf(type, [0, 0, 0], 0) }), wires = (a, b, pairs) => wiresOf(holder(a), holder(b), [0, 1, 0, 3, 1, ...(pairs ? [pairs] : [])]);
  assert.deepEqual(wires(types.hang, types.pull).map((w) => [w.at, w.sag, w.kv]), [[[0, 0], 1, 0], [[1, 1], 3, 110], [[2, 2], 3, 110]], "the one at the top is pulled tighter");
  assert.deepEqual(wires(types.hang, types.arms).map((w) => w.at), [[0, 0]]); assert.deepEqual(wires(types.arms, types.pull, [[0, 1]]).map((w) => [w.at, w.sag, w.held]), [[[0, 1], 3, ["pull", "pull"]]]);
  assert.deepEqual(hanging([0, 10, 0], [100, 20, 0], 3, 0.5), [50, 12, 0]); assert.deepEqual(hanging([0, 10, 0], [100, 20, 0], 3, 1), [100, 20, 0]);
  assert.deepEqual([{ kv: [380, 110] }, { kv: [110] }, { kv: [110], rail: true }].map(kindOf), ["long", "region", "rail"]);
});

const stand = (still = false, change = (f) => f) => {
  const uniforms = { uSun: { value: new THREE.Vector3(-0.6, 0.6, 0.5).normalize() }, uNight: { value: 0 } }, spot = ([lat, lon]) => [(lon - center[1]) * WIDE, -(lat - center[0]) * 111320], scene = new THREE.Scene();
  return { scene, power: powerOf({ file: change(file()), low: 50, ground: () => 10, scene, uniforms, scale: { value: 900 }, dense: () => 1, spot, still, wake() {} }) };
};
const camera = new THREE.PerspectiveCamera(50, 1, 4, 40_000), look = (x, y, z, far) => { camera.position.set(x + far, y, z); camera.lookAt(x, y, z); camera.updateMatrixWorld(); };

test("a tap finds a pylon, and its card knows its lines and its neighbors", () => {
  const { power } = stand();
  look(0, 25, -200, 150); power.step(0.1, camera.position);
  assert.equal(power.under(400, 400, camera, 800, 800, 4)?.id, "n2"); assert.equal(power.under(700, 100, camera, 800, 800, 4), null);
  const p = power.choose("n2");
  assert.equal(p.pulls, false); assert.deepEqual(p.next.map((n) => [n.id, Math.round(n.far)]), [["n1", 200], ["n3", 200], ["n4", 250]], "with the one that starts at the arms on it");
  assert.deepEqual(p.lines.map((l) => l.id), ["w10", "w11"]); assert.ok(!("on" in p));
  assert.equal(power.all().length, 4, "arms on another pylon are no pylon of their own");
  assert.deepEqual(power.lines().map((l) => [l.kind, l.color, Math.round(l.long)]), [["long", "#cc1754", 400], ["rail", "#ed8005", 250]]);
  power.dispose();
});

test("while people look at the lines, a dot stands over each pylon and a tap on a line finds the nearer one", () => {
  const { power } = stand(), wire = () => power.under(400, 400, camera, 800, 800, 4);
  look(0, 27, -260, 200); power.step(0.1, camera.position); assert.equal(wire(), null, "a wire is no button for whoever only looks around");
  power.show(true); for (let i = 0; i < 20; i++) power.step(0.1, camera.position); assert.equal(power.on, true); assert.equal(wire()?.id, "n2");
  look(0, 41, -200, 9000); assert.ok(wire()?.dot, "from far away the dot takes the tap");
  power.choose("n2"); power.show(false); assert.equal(power.chosen, null, "it is let go with the layer");
  const quiet = stand(true).power; quiet.show(true); quiet.step(0, camera.position); look(0, 27, -260, 200); assert.equal(quiet.under(400, 400, camera, 800, 800, 4)?.id, "n2", "without motion the lines are there at once");
});

test("whoever comes closer ends up in front of a pylon, and not among its bars", () => {
  const { power } = stand();
  look(0, 25, -200, 150); power.step(0.1, camera.position); assert.equal(power.middle(camera.position), null, "nothing is chosen");
  const { head } = power.choose("n2"), middle = power.middle(camera.position), [{ spot, off: right }, { off: beside }] = [400, 406].map((x) => power.under(x, 400, camera, 800, 800, 4)), off = (p) => Math.hypot(p.x, p.z + 200);
  assert.deepEqual([head.tall, head.wide], [5, 6]); assert.ok(Math.abs(head.high - 22.5) < 0.5, "between its lowest arm and its tip");
  assert.ok(off(middle) > 0.2 && off(middle) < 1 && middle.distanceTo(camera.position) < 150); assert.ok(Math.abs(spot.y - 25) < 0.5, "as high as the tap"); assert.ok(right < 0.1 && beside > 0.2 && beside < 1, "and it says how closely the tap met it");
  power.dispose();
});

test("a tap on a wire says how far the wire is there, and a card names real pylons", () => {
  // Written the other way around, the span ends at the extra arms.
  const { power } = stand(true, (f) => { f.spans[2] = [4, 3, 1, 4, 0, [[1, 0]]]; return f; });
  assert.deepEqual(power.choose("n4").next.map((n) => n.id), ["n2"]);
  power.show(true); look(0, 27.03, -90, 60); power.step(0, camera.position);
  const hit = power.under(400, 400, camera, 800, 800, 4); assert.equal(hit?.id, "n1"); assert.ok(Math.abs(hit.far - 60) < 6, `${hit.far} m`);
});

test("where three lines are pulled, each is joined below the arm", () => {
  const loops = (spans) => { const { scene, power } = stand(true, (f) => ({ ...f, types: { ...f.types, hang: f.types.pull }, spans: [...f.spans.slice(0, 2), ...spans] })); look(0, 25, -200, 60); power.step(0, camera.position); let most = 0; scene.traverse((o) => { if (o.geometry?.isInstancedBufferGeometry && o.visible) { const { aForm, aKind } = o.geometry.attributes; let n = 0; for (let i = 0; i < o.geometry.instanceCount; i++) if (Math.abs(aForm.getX(i) - 1.9) < 1e-6 && !aKind.getY(i)) n++; most = Math.max(most, n); } }); return most; };
  assert.equal(loops([]), 2, "two wires go through the one in the middle"); assert.equal(loops([[4, 1, 1, 4, 0]]), 4, "and with a third line two more loops");
});

test("only what is close has every bar and every insulator", () => {
  const { scene, power } = stand(), wires = () => { const out = []; scene.traverse((o) => { if (o.isMesh && o.geometry.isInstancedBufferGeometry && o.visible) out.push(o.geometry.instanceCount); }); return out; }, count = () => { const out = { bars: 0, cords: 0 }; scene.traverse((o) => { if (o.isInstancedMesh && o.visible) out.bars += o.count * o.geometry.index.count; else if (o.isMesh && o.geometry.isInstancedBufferGeometry && o.visible) out.cords += o.geometry.instanceCount; }); return out; };
  look(0, 25, -200, 9000); power.step(0.1, camera.position); assert.ok(wires().every(Number.isFinite), "whoever starts far away gets no empty wires");
  look(0, 25, -200, 100); power.step(0.1, camera.position); const near = count();
  look(0, 25, -200, 5000); power.step(0.1, camera.position); const far = count();
  assert.ok(far.bars < near.bars / 2 && far.bars > 0, `${far.bars} of ${near.bars}`); assert.ok(far.cords > 0 && far.cords < near.cords);
  power.dispose(); assert.equal(scene.children.length, 0);
});

test("the check names what is wrong with a place's power lines", () => {
  const about = { center, reach: 6000, sources: [{ name: "OpenStreetMap contributors", license: "ODbL-1.0" }, { name: "Example Scan and more", license: "CC0" }] }, wrong = (change) => { const f = structuredClone(file()); change(f); return checkPower(f, about)[0] ?? ""; };
  assert.equal(wrong(() => {}), "");
  assert.match(checkPower(file(), { ...about, sources: about.sources.slice(0, 1) })[0], /Example Scan/); assert.match(checkPower(file(), { ...about, sources: about.sources.slice(1) })[0], /credit it/);
  assert.match(wrong((f) => { f.pylons[0].at = [51.4, 8.1]; }), /off the map/); assert.match(wrong((f) => { f.pylons[1].id = "n1"; }), /id of its own/);
  assert.match(wrong((f) => { delete f.pylons[0].tall; }), /"tall"/); assert.match(wrong((f) => { f.pylons[3].on = 77; }), /"on"/);
  assert.match(wrong((f) => { f.pylons[0].type = "wood"; }), /isn't in "types"/); assert.match(wrong((f) => { f.pylons[0].lines = [5]; }), /"lines"/);
  assert.match(wrong((f) => { f.types.hang.shaft.reverse(); }), /"shaft" from the bottom/); assert.match(wrong((f) => { f.types.hang.wires[0][3] = "glue"; }), /"wires"/);
  assert.match(wrong((f) => { f.flown = ["2024-03-16"]; }), /"flown"/); assert.match(wrong((f) => { f.flown = [{ on: "2024-03" }, { on: "2022-12" }]; }), /"flown"/); assert.equal(wrong((f) => { f.flown = [{ on: "2024-03" }, { on: "2022-12-01", where: "north" }]; }), "");
  assert.match(wrong((f) => { f.lines[0].by = [7]; }), /whose it is/); assert.match(wrong((f) => { f.spans[0][3] = -1; }), /hang through/); assert.match(wrong((f) => { f.spans[2][5] = [[4, 4]]; }), /hang through/);
});
