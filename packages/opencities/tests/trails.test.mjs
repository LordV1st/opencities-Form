import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { follow, netOf, trailsOf as fileOf, waysOf, within } from "../src/builder/trails.mjs";
import { checkTrails } from "../src/check.mjs";
import { strandsOf, trailsOf } from "../src/engine/trails.ts";

// The numbers of the junctions are drawn on a canvas, which only a browser has.
const pen = new Proxy({}, { get: () => () => {}, set: () => true });
globalThis.document = { createElement: () => ({ getContext: () => pen, width: 1, height: 1 }) };

const center = [51.8256, 8.1443], KX = 111320 * Math.cos((center[0] * Math.PI) / 180), xy = (lat, lon) => [(lon - center[1]) * KX, (lat - center[0]) * 111320];
const earth = ([x, y]) => [center[1] + x / KX, center[0] + y / 111320], source = "Example Network", about = { center, reach: 1000, sources: [{ name: source }] };
/** A main street to the east, a side street to the north in its middle, and a street 60 meters south of it. */
const ways = [
  { line: [[-900, 0], [0, 0], [900, 0]], nodes: [1, 2, 3] },
  { line: [[0, 0], [0, 900]], nodes: [2, 4] },
  { line: [[-900, -60], [900, -60]], nodes: [5, 6] },
];
const route = (id, kind, line, more = {}) => ({ properties: { id, name: `Route ${id}`, kind, source, ...more }, geometry: { type: "LineString", coordinates: line.map(earth) } });
const junction = (ref, at, next = []) => ({ properties: { kind: "node", ref, next, source }, geometry: { type: "Point", coordinates: earth(at) } });
/** "a" goes east 8 meters beside the street, "b" turns north in the middle, and "walk" is a hike. */
const features = [
  route("a", "bike", [[-1500, 8], [1500, 8]]), route("b", "bike", [[-800, -5], [6, -5], [6, 700]]), route("net", "net", [[-900, 0], [900, 0]]),
  route("walk", "foot", [[-500, 0], [500, 0]], { ref: "X1", whole: true }), junction("7", [0, 0], [["12", 1.4, "Oelde"]]), junction("12", [1400, 0]),
];
const file = () => ({ read: "2026-12-27", ...fileOf({ features, ways, xy, reach: 1000 }) });
const points = ({ line }) => { let x = 0, y = 0; return Array.from({ length: line.length / 2 }, (_, i) => [(x += line[i * 2]) / 10, (y += line[i * 2 + 1]) / 10]); };

test("a line is cut at the edge of the map, and comes back in as a second part", () => {
  assert.deepEqual(within([[-20, 0], [0, 0], [20, 0]], 10), [[[-10, 0], [0, 0], [10, 0]]]);
  assert.deepEqual(within([[0, 0], [20, 0], [20, 5], [0, 5]], 10), [[[0, 0], [10, 0]], [[10, 5], [0, 5]]]);
  assert.deepEqual(within([[20, 20], [30, 20]], 10), []);
});

test("a route beside a street is laid on it, and where there is none it keeps its own line", () => {
  const net = netOf(ways), { path, alone } = follow([[-400, 9], [-8, 9], [-8, 400]], net), at = path.map((n) => net.at[n]);
  assert.equal(alone, 0);
  assert.ok(at.every(([x, y]) => Math.abs(y) < 1e-6 || Math.abs(x) < 1e-6), "every point is on one of the two streets");
  assert.ok(at.some(([x, y]) => !x && !y), "it turns at the corner"); assert.ok(at.at(-1)[1] > 380);
  assert.equal(follow([[300, 300], [600, 300]], net).alone, 1);
});

test("a short branch that the source cut off its lines is dropped", () => {
  const net = netOf(ways), id = (x, y) => net.at.findIndex(([a, b]) => Math.hypot(a - x, b - y) < 0.01), along = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const main = along(41, (i) => id(-200 + i * 10, 0)), side = along(4, (i) => id(0, i * 10));
  assert.ok([...main, ...side].every((i) => i >= 0));
  assert.deepEqual(waysOf([[main, side]], net, 1000).map((w) => w.line.length), [41]);
  assert.equal(waysOf([[main, along(9, (i) => id(0, i * 10))]], net, 1000).length, 3, "a longer one stays, and splits the way");
});

test("the file has every route and junction on the map, and no street twice", () => {
  const f = file();
  assert.deepEqual(checkTrails(f, about), []);
  assert.deepEqual(f.routes.map((r) => [r.id, r.km]), [["a", 2], ["b", 1.5], ["net", 1.8], ["walk", 1]]);
  assert.deepEqual(f.nodes.map((n) => n.ref), ["7"], "a junction beyond the edge is left out");
  assert.ok(f.ways.every((w) => points(w).every((p) => p.every((v) => Math.abs(v) <= 1000))));
  const all = f.ways.reduce((s, w) => s + points(w).reduce((t, p, i, l) => t + (i ? Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0), 0);
  assert.ok(Math.abs(all - 2700) < 40, `${all} m`);
  assert.deepEqual(f.ways.find((w) => points(w).some(([x, y]) => x === 0 && y > 100)).of, [1], "only b turns north");
});

test("the check says what is wrong with a file", () => {
  const bad = (change, word) => { const f = file(); change(f); assert.match(checkTrails(f, about).join("\n"), word); };
  bad((f) => (f.routes[0].source = "Someone"), /credit it/);
  bad((f) => (f.routes[1].id = "a"), /"id" of its own/);
  bad((f) => (f.routes[0].id = "7"), /starts with a letter/);
  bad((f) => (f.routes[0].kind = "horse"), /"kind"/);
  bad((f) => f.nodes.push(f.nodes[0]), /number of its own/);
  bad((f) => (f.nodes[0].at = [52, 8.1]), /off the map/);
  bad((f) => (f.ways[0].line[0] = 20_000), /leaves the map/);
  bad((f) => (f.ways[0].of = [9]), /needs the routes on it/);
  bad((f) => { for (const w of f.ways) w.of = w.of.filter((r) => r) .concat(w.of.length > 1 ? [] : [1]); }, /has no way/);
  assert.match(checkTrails({}, about)[0], /"routes", "nodes" and "ways"/);
});

test("routes on the same street lie beside each other, and a street of the net is only drawn on its own", () => {
  const f = file(), strands = strandsOf(f, "bike"), both = strands.filter((s) => f.ways[s.way].of.includes(0) && f.ways[s.way].of.includes(1));
  assert.deepEqual(new Set(both.map((s) => s.shift[s.shift.length >> 1])), new Set([-0.5, 0.5]));
  assert.ok(strands.filter((s) => s.route === 2).every((s) => !f.ways[s.way].of.some((r) => r < 2)));
  assert.deepEqual(new Set(strandsOf(f, "foot").map((s) => s.route)), new Set([3]));
  // Where one route ends and another goes on, the line is in the same place on both sides.
  const ends = new Map();
  for (const { route: r, line, side, shift } of strands) for (const i of [0, line.length - 1]) { const k = `${r} ${line[i].map(Math.round)}`; (ends.get(k) ?? ends.set(k, []).get(k)).push([side[i][0] * shift[i], side[i][1] * shift[i]]); }
  for (const l of ends.values()) if (l.length === 2) assert.ok(Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]) < 0.75, JSON.stringify(l));
});

test("a strand gets more points only where the ground is uneven", () => {
  const f = file(), long = (u) => strandsOf(f, "foot", u).reduce((s, { line }) => s + line.length, 0), plain = long(), bumpy = long((a) => a[0] > 0 && a[0] < 100);
  assert.ok(bumpy > plain + 20 && bumpy < plain + 40, `${plain} and ${bumpy}`);
});

const stand = (still = true) => trailsOf({ file: file(), ground: () => 0, decks: [], scene: new THREE.Scene(), uniforms: { uFar: { value: 6000 } }, scale: { value: 900 }, dense: () => 1, spot: ([lat, lon]) => { const [x, y] = xy(lat, lon); return [x, -y]; }, from: (x, z) => { const [lon, lat] = earth([x, -z]); return [lat, lon]; }, still, wake() {} });
const above = (x, y) => { const camera = new THREE.PerspectiveCamera(38, 1, 1, 5000); camera.position.set(x, 500, -y + 1); camera.lookAt(x, 0, -y); camera.updateMatrixWorld(); camera.updateProjectionMatrix(); return camera; };

test("nothing shows until someone asks, and everything goes away again", () => {
  const t = stand();
  assert.equal(t.on, null); assert.equal(t.under(300, 300, above(0, 0), 600, 600, 10), null);
  t.show("bike"); t.step(0.1, 500, false);
  assert.equal(t.on, "bike"); assert.deepEqual(t.status().drawn.map((d) => d.kind), ["bike"]);
  t.choose("b"); t.show("foot");
  assert.equal(t.chosen, null, "a route of the other kind is let go");
  t.show(null); assert.equal(t.on, null); t.dispose();
});

test("a tap finds the sign first, then the route, and tells what else runs there", () => {
  const t = stand();
  t.show("bike"); t.step(0.1, 500, false);
  assert.equal(t.under(300, 300, above(0, 0), 600, 600, 6).id, "7");
  assert.equal(t.choose("7").next[0][0], "12");
  const north = t.under(300, 300, above(0, 400), 600, 600, 6);
  assert.equal(north.id, "b"); assert.deepEqual(t.choose("b", north.way).beside, []);
  const west = t.under(300, 300, above(-400, 0), 600, 600, 6);
  assert.ok(["a", "b"].includes(west.id)); assert.equal(t.choose(west.id, west.way).beside.length, 1);
  assert.equal(t.under(300, 300, above(400, 400), 600, 600, 6), null);
  t.show("foot"); t.step(0.1, 500, false);
  assert.equal(t.under(300, 300, above(0, 0), 600, 600, 6).id, "walk", "signs are for cycling only");
  assert.equal(t.choose("nobody"), null);
});

test("a route knows where all of it lies", () => {
  const { routes, nodes, read } = stand().all(), b = routes.find((r) => r.id === "b");
  assert.equal(read, "2026-12-27"); assert.equal(nodes.length, 1);
  assert.ok(Math.abs(b.across - 800) < 15, `${b.across}`); assert.ok(Math.abs(xy(...b.at)[0] + 400) < 10);
  assert.equal(new Set(routes.filter((r) => r.kind === "bike").map((r) => r.color)).size, 2);
});
