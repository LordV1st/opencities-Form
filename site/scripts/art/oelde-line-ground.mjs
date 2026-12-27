// The ground along the railway through Oelde: its bank, the streets under it and the cut in the east, from the state's 1 m heights. The city's own ground has a height every 16 m, which filled the underpasses and blurred the bank.
// It also lifts the four roads that cross the line on bridges, and opens the passage under the station.
// Run with: NODE_USE_ENV_PROXY=1 node site/scripts/art/oelde-line-ground.mjs, then npm run road-facts -- places/de/oelde --extract .cache/oelde/oelde.osm.pbf, then node site/scripts/art/oelde-rails.mjs. It can run again, because it starts from the city's own ground each time.
import { readFileSync, writeFileSync } from "node:fs";
import { CENTER, FLIGHTS, FOLDER, inside, KX, KY, nearest, nodes, osm, flat, OVER, PASSAGE, platforms, PLATFORM, platformUp, SCENE, scene, segment, survey } from "./oelde-line.mjs";

const { abs, floor, hypot, max, min, round } = Math, H = scene.hills, A = H.across, cell = (2 * H.half) / (A - 1), N = 8;
/** Squares beside the line are cut finer where the 16 m heights are this far off, beside the tracks and farther away. */
const OFF = 0.55, FAR_OFF = 1.1, WIDE = 60;

// 1. What the ground should be at a spot.
const edges = platforms.map(({ outer }) => ({ outer, box: [0, 1].flatMap((k) => [min(...outer.map((p) => p[k])), max(...outer.map((p) => p[k]))]) }));
const should = (x, y) => {
  let up = survey(x, y);
  const track = nearest(x, y, (l) => l.used && !l.bridge);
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
place.pits = [...(place.pits ?? []).filter((p) => p.name !== name), { name, edge: side([[0.3, w], [0.3, -w], ...stairs.flatMap((s) => s.corners), [last, -w], [last, w]]), floor: [level([[0.3, w], [0.3, -w], [last, -w], [last, w]], P.floor), ...stairs.map((s) => level(s.corners, s.ups))] }];
writeFileSync(file, `${JSON.stringify(place, null, 2)}\n`);
console.log(`${fresh.length} finer squares, ${gone.size} roads became ${decks.length} bridges, ${round(JSON.stringify(scene).length / 1e6 * 10) / 10} MB`);
