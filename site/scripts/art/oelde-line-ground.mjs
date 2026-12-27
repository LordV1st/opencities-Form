// The ground along the railway through Oelde: its bank, the streets under it and the cut in the east, from the state's 1 m heights. The city's own ground has a height every 16 m, which filled the underpasses and blurred the bank.
// It also lifts the four roads that cross the line on bridges, and opens the passage under the station.
// Run with: NODE_USE_ENV_PROXY=1 node site/scripts/art/oelde-line-ground.mjs, then npm run road-facts -- places/de/oelde --extract .cache/oelde/oelde.osm.pbf, then node site/scripts/art/oelde-rails.mjs. It can run again, because it starts from the city's own ground each time.
import { readFileSync, writeFileSync } from "node:fs";
import { CENTER, FLIGHTS, FOLDER, HALL, inside, KX, KY, nearest, nodes, osm, flat, OVER, PASSAGE, platforms, PLATFORM, platformUp, SCENE, scene, segment, survey } from "./oelde-line.mjs";
import { crossings } from "./oelde-line-under.mjs";
import { treeVariation } from "../../../packages/opencities/src/engine/scenery-format.mjs";

const { abs, floor, hypot, max, min, round } = Math, H = scene.hills, A = H.across, cell = (2 * H.half) / (A - 1), N = 8;
/** Squares beside the line are cut finer where the 16 m heights are this far off, beside the tracks and farther away. */
const OFF = 0.55, FAR_OFF = 1.1, WIDE = 60;

// 1. What the ground should be at a spot.
const edges = platforms.map(({ outer }) => ({ outer, box: [0, 1].flatMap((k) => [min(...outer.map((p) => p[k])), max(...outer.map((p) => p[k]))]) }));
/** How far the walls beside a way lead away from its bridge, and how far a spot lies beyond that bridge. */
const wings = crossings.map((c) => min(6.5, (c.rail - c.low((c.s0 + c.s1) / 2, 0)) * 1.15)), beyond = (c, s) => max(c.s0 - s, s - c.s1, 0);
// Beside a way under the line the bank starts at the edge of its street. The survey's bank reaches over the edge here and there, because the street on the map is as wide as streets of its kind usually are.
const NEAR = 75, streets = [];
for (const [w, ...l] of scene.roads) for (let i = 0; i + 3 < l.length; i += 2) {
  const p = [l[i] / 2, l[i + 1] / 2], q = [l[i + 2] / 2, l[i + 3] / 2], c = crossings.find((c) => segment(c.at((c.s0 + c.s1) / 2, 0), p, q)[0] < NEAR);
  if (c) streets.push({ p, q, half: w / 2, c });
}
const streetAt = ({ p, q, c }, t) => { const spot = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], [s, d] = c.to(spot); return beyond(c, s) < 8 && d > -c.left - 2 && d < c.right + 2 ? c.low(s, d) : survey(...spot); };
const beside = (x, y, up) => {
  // Where streets meet, their heights run into each other.
  const close = [];
  let off = 14, far = 0;
  for (const r of streets) { const [d, t] = segment([x, y], r.p, r.q); if (d - r.half < off + 5) close.push([d - r.half, r, t]); if (d - r.half < off) { off = d - r.half; far = hypot(...r.c.to([x, y])); } }
  if (off >= 14) return up;
  let sum = 0, all = 0;
  for (const [o, r, t] of close) { const w = Math.exp((off - o) * 1.2); sum += streetAt(r, t) * w; all += w; }
  const high = sum / all, room = max(0, off - 2.4) + max(0, far - NEAR + 20) * 0.4;
  return max(high - room, min(high + room, up));
};
const should = (x, y) => {
  // A way under the line. It stays low a little beyond its walls, which are drawn, so that no ground comes through them.
  for (const c of crossings) { const [s, d] = c.to([x, y]); if (s > c.s0 - 1.2 && s < c.s1 + 1.2 && d > -c.left - 2 && d < c.right + 2) return c.low(s, d); }
  // The same between the walls that lead away from the bridge.
  for (const [i, c] of crossings.entries()) { const [s, d] = c.to([x, y]), off = beyond(c, s), more = 2 + (0.42 * off * off) / wings[i]; if (off < wings[i] + 0.5 && d > -c.left - more && d < c.right + more) return c.low(s, d); }
  // The path between the two walls at the northern exit.
  { const [t, d] = PASSAGE.to([x, y]), k = t - PASSAGE.long + 1.4; if (k > -2 && k < 9.5 && abs(d) < PASSAGE.half + 1.9 + max(0, k) * 0.45) return PASSAGE.floor + max(0, k) * 0.012; }
  let up = survey(x, y);
  const track = nearest(x, y, (l) => l.used && !l.bridge);
  if (track.d > 5) up = beside(x, y, up);
  for (const { outer, box } of edges) if (x > box[0] && x < box[1] && y > box[2] && y < box[3] && inside(outer, [x, y])) {
    // Under a platform, which is drawn over it. Its edges stay low, so that the ground never comes up through the tracks.
    const off = min(...outer.map((p, i) => segment([x, y], p, outer[(i + 1) % outer.length])[0]));
    return off > 2.1 ? platformUp(x, y) - 0.06 : platformUp(x, y) - PLATFORM - 0.6;
  }
  // The stones and sleepers are drawn above the ground, so it lies a little lower under them.
  if (track.d < 3.2 && abs(up - track.up) < 1.2) up = min(up, track.up - 0.62 + max(0, track.d - 2.1) * 0.35);
  return up;
};

// 2. The squares to cut finer.
let sum = 0;
const coarse = H.steps.map((s) => (sum += s) / 10), want = new Set(), fresh = [];
for (const n of nodes) { const c = floor((n.x + H.half) / cell), r = floor((H.half - n.y) / cell), k = Math.ceil(WIDE / cell); for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) if (c + i > 0 && r + j > 0 && c + i < A - 2 && r + j < A - 2) want.add((r + j) * A + c + i); }
// Corners that an earlier run moved go back to the survey, which the city's own ground came from.
let old = 0;
for (const s of H.fine?.squares ?? []) { old += s; for (const q of [old, old + 1, old + A, old + A + 1]) coarse[q] = survey((q % A) * cell - H.half, H.half - floor(q / A) * cell); }
const at = (k, i, j) => [((k % A) + i / N) * cell - H.half, H.half - (floor(k / A) + j / N) * cell];
for (const k of [...want].sort((a, b) => a - b)) {
  const [x, y] = at(k, N / 2, N / 2), track = nearest(x, y);
  // The wall of earth north of the station's car park stands farther off.
  if (track.d > WIDE) continue;
  let most = 0;
  const [a, b, c, d] = [coarse[k], coarse[k + 1], coarse[k + A], coarse[k + A + 1]];
  for (let j = 0; j <= N; j += 1) for (let i = 0; i <= N; i += 1) { const u = i / N, v = j / N; most = max(most, abs((a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v - should(...at(k, i, j)))); }
  if (most > (track.d < 14 ? OFF : FAR_OFF)) fresh.push(k);
}
const has = new Set(fresh), up = coarse.slice();
for (const k of fresh) for (const q of [k, k + 1, k + A, k + A + 1]) if ([q, q - 1, q - A, q - A - 1].every((s) => has.has(s))) up[q] = round(should(...at(q, 0, 0)) * 10) / 10;
const squares = [], steps = [];
let before = 0, square = 0;
for (const k of fresh) { squares.push(k - square); square = k; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = round((i || j ? should(...at(k, i, j)) : up[k]) * 10); steps.push(v - before); before = v; } }
before = 0;
const packed = up.map((v) => { const n = round(v * 10), s = n - before; before = n; return s; });

// 3. The four roads over the line become bridges. Their pieces leave the list of roads on the ground.
const ways = Object.keys(OVER).map(Number).map((id) => osm.find((w) => w.id === id)), half = (v) => round(v * 2), decks = [], gone = new Set();
for (const w of ways) {
  const line = w.geometry.map(flat), [a, b] = [line[0], line.at(-1)], long = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], OUT = 4;
  const ends = [[a, -1], [b, 1]].map(([p, k]) => { const q = [p[0] + d[0] * k * OUT, p[1] + d[1] * k * OUT]; return [...q, max(survey(...q), survey(q[0] + d[0] * k * 3, q[1] + d[1] * k * 3)) + 0.05]; });
  decks.push([OVER[w.id], ...ends.flatMap(([x, y, z]) => [half(x), half(y), round(z * 20) / 10])]);
  scene.roads.forEach((r, i) => { if (r.length === line.length * 2 + 1 && [[line[0], 1], [line.at(-1), r.length - 2]].every(([p, k]) => hypot(r[k] / 2 - p[0], r[k + 1] / 2 - p[1]) < 1)) gone.add(i); });
}
if (gone.size) {
  const shift = scene.roads.map((_, i) => i - [...gone].filter((g) => g < i).length);
  scene.roads = scene.roads.filter((_, i) => !gone.has(i));
  if (scene.oneWay) scene.oneWay.roads = scene.oneWay.roads.filter((i) => !gone.has(i)).map((i) => shift[i]);
  scene.decks.push(...decks); scene.deckColors.push(...decks.map(() => ""));
}
scene.hills = { ...H, steps: packed, fine: { across: N, squares, steps } };
writeFileSync(SCENE, `${JSON.stringify(scene)}`);

// 4. The passage under the station, cut open. The platforms and tracks over it are drawn by rails.json.
const spot = ([x, y]) => [round((CENTER[0] + y / KY) * 1e7) / 1e7, round((CENTER[1] + x / KX) * 1e7) / 1e7], sea = (z) => round((z + H.low) * 100) / 100, P = PASSAGE, w = P.half;
const last = P.long + 1.5, side = (list) => list.map((p) => spot(P.at(...p))), level = (list, z) => list.map((p, i) => [...spot(P.at(...p)), sea(Array.isArray(z) ? z[i] : z)]);
const stairs = FLIGHTS.map((f) => { const top = platformUp(...P.at(f.t, -f.to)); return { corners: [[f.t - f.half, -f.from], [f.t - f.half, -f.to], [f.t + f.half, -f.to], [f.t + f.half, -f.from]], ups: [P.floor, top, top, P.floor] }; });
const file = `${FOLDER}place.json`, place = JSON.parse(readFileSync(file, "utf8")), name = "Station passage";
// South of the tracks the passage goes on under the station building, through its hall to the forecourt. See HALL in oelde-line.mjs.
const [into, door] = [HALL.from, HALL.to], hall = [[into, HALL.right], [door, HALL.right], [door, -w], [into, -w]];
place.pits = [...(place.pits ?? []).filter((p) => p.name !== name), { name, edge: side([[into, w], ...hall.slice(0, 3), ...stairs.flatMap((s) => s.corners), [last, -w], [last, w]]), floor: [level([[into, w], [into, -w], [last, -w], [last, w]], P.floor), level(hall, [P.floor, HALL.floor, HALL.floor, P.floor]), ...stairs.map((s) => level(s.corners, s.ups))] }];
// 5. No tree stands on the tracks, on a platform or in a way under the line. The laser scan took masts, wires and lamps for trees.
// The railway cuts everything back to 6.8 m from the middle of a track for more than 100 km/h, and to 6 m elsewhere: https://www.bundestag.de/resource/blob/838950/WD-5-020-21-pdf.pdf
const bytes = readFileSync(`${FOLDER}trees.bin`), trees = new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)), left = [], part = (v) => v - floor(v);
const blocked = (x, y) => nearest(x, y, (l) => l.used && l.main).d < 6.8 || nearest(x, y, (l) => l.used).d < 6 || nearest(x, y).d < 1 || platforms.some((p) => inside(p.outer, [x, y])) || crossings.some((c) => { const [s, d] = c.to([x, y]); return s > c.s0 - 4 && s < c.s1 + 4 && d > -c.left - 3 && d < c.right + 3; });
/** How far a crown reaches over the room that trains need, in meters. The viewer picks a tree's shape and width by its spot, as in shapeOf in engine/trees.ts and sizeOf in tree-shaders.ts. */
const over = (east, north, tall) => {
  const v = treeVariation(east, north), pick = part(v * 7.77), wide = tall < 5.5 ? 0.51 : pick < 0.42 ? 0.56 : pick < 0.74 ? 0.463 : 0.557, track = nearest(east / 2, north / 2, (l) => l.used);
  const foot = survey(east / 2, north / 2);
  return foot + tall < track.up || foot + tall * 0.25 > track.up + 6 ? 0 : max(0, wide * tall * (0.85 + 0.4 * part(v * 17.3)) * 0.9 + 2.2 - track.d);
};
let moved = 0;
for (let i = 0; i < trees.length; i += 3) {
  let [east, north, third] = trees.subarray(i, i + 3);
  if (blocked(east / 2, north / 2)) continue;
  // A crown that would hang over a train gets the nearest spot, within 2 m, where the viewer draws one that doesn't. If there is none, the tree is drawn a little lower.
  let tall = (third % 1000) / 10;
  if (nearest(east / 2, north / 2, (l) => l.used).d < 30 && over(east, north, tall)) {
    const spots = [];
    for (let e = -4; e <= 4; e++) for (let n = -4; n <= 4; n++) if (hypot(e, n) <= 4 && !blocked((east + e) / 2, (north + n) / 2)) spots.push([max(0.3, over(east + e, north + n, tall)), hypot(e, n), east + e, north + n]);
    spots.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    if (spots[0][1]) { [, , east, north] = spots[0]; moved++; }
    while (over(east, north, tall) > 0.31) tall -= 0.1, third--;
  }
  left.push(east, north, third);
}
writeFileSync(`${FOLDER}trees.bin`, Buffer.from(Int16Array.from(left).buffer));
if (place.counts?.trees) place.counts.trees = left.length / 3;
writeFileSync(file, `${JSON.stringify(place, null, 2)}\n`);
console.log(`${fresh.length} finer squares, ${(trees.length - left.length) / 3} trees fewer, ${moved} moved a little, ${gone.size} roads became ${decks.length} bridges, ${round(JSON.stringify(scene).length / 1e6 * 10) / 10} MB`);
