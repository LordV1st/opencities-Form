// The ground and the trees of the Bewegungspark in Oelde: the pump track with its banks, the hill beside the shelter and the mounds of the parkour area.
// The city's own ground has a height every 16 m, and the state's ground model of 2024 leaves the pump track out. These heights come from the state's surface model of March 2026 (oelde-park.json).
// Run with: node site/scripts/art/oelde-park-ground.mjs, then node site/scripts/art/oelde-park.mjs. It can run again. Run it after oelde-line-ground.mjs, which keeps only its own fine squares.
import { readFileSync, writeFileSync } from "node:fs";
import { OVAL, shapeIn, tallOf, USUAL, withShape } from "../../../packages/opencities/src/engine/tree-shapes.mjs";
import { AREAS, BIRCHES, DATA, FLOORS, FOLDER, heights, mapOf, parkOf, PUMP, SCENE, within, YOUNG } from "./oelde-park-data.mjs";

const { abs, floor, max, round } = Math, scene = JSON.parse(readFileSync(SCENE, "utf8")), H = scene.hills, A = H.across, cell = (2 * H.half) / (A - 1), N = H.fine?.across ?? 8;
/** Squares are cut finer where the city's own ground is this far off, in meters. Under the drawn surfaces the ground lies this much lower, a little less under the flat ones and more under the waves of the pump track, so that it never comes up through them. */
const OFF = 0.1, UNDER = 0.05, WAVES = 0.11, FLAT = 0.02;

// 1. The finer squares that are there already.
const coarse = [], fine = new Map();
H.steps.reduce((s, v, i) => (coarse[i] = s + v), 0);
{ let square = 0, sum = 0, at = 0; for (const step of H.fine?.squares ?? []) { square += step; fine.set(square, Array.from({ length: N * N }, () => (sum += H.fine.steps[at++]))); } }

// 2. The squares to cut finer. The measured heights run out toward the edge of the park, and the ditch in the northwest belongs to water.json.
const drawn = [...AREAS, ...FLOORS], spot = (k, i, j) => parkOf([((k % A) + i / N) * cell - H.half, H.half - (floor(k / A) + j / N) * cell]), corners = [[0, 0], [N, 0], [0, N], [N, N]];
const ours = ([x, y]) => x > 35 && x < 171 && y > -26 && y < 112 && (x > 60 || y > 40), want = [];
for (let k = 0; k < A * (A - 1); k++) {
  if (k % A === A - 1 || !corners.every(([i, j]) => ours(spot(k, i, j)))) continue;
  const [a, b, c, d] = [coarse[k], coarse[k + 1], coarse[k + A], coarse[k + A + 1]].map((v) => v / 10);
  let most = 0;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = i / N, v = j / N; most = max(most, abs((a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v - heights(...spot(k, i, j)))); }
  const [[x0, y0], [x1, y1]] = [spot(k, 0, 0), spot(k, N, N)], floors = () => drawn.some((area) => Array.from({ length: 81 }, (_, n) => [x0 + ((x1 - x0) * (n % 9)) / 8, y0 + ((y1 - y0) * floor(n / 9)) / 8]).some((p) => within(area, p)));
  if (most > OFF || fine.has(k) || floors()) want.push(k);
}

// 3. The heights at the corners of all the small squares, in decimeters, by their place in one large grid.
const has = new Set([...want, ...fine.keys()]), wide = A * N, at = new Map(), up = [...coarse], free = (q) => [q, q - 1, q - A, q - A - 1].every((s) => has.has(s));
for (const k of want) for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
  const e = (k % A) * N + i, s = floor(k / A) * N + j, corner = e % N === 0 && s % N === 0, q = (s / N) * A + e / N;
  at.set(s * wide + e, corner && !free(q) ? coarse[q] : heights(...spot(k, i, j)) * 10);
}
// The drawn surfaces are measured twice a meter, and the waves four times. Wherever the ground would come through one, its nearest corners go down a little.
const step = cell / N, [ox, oy] = spot(0, 0, 0);
for (let turn = 0; turn < 40; turn++) {
  let moved = 0;
  for (const [n, area] of drawn.entries()) {
    const xs = area[0].map((p) => p[0]), ys = area[0].map((p) => p[1]), waves = area[0] === PUMP.around, every = waves ? 0.25 : 0.5, under = waves ? WAVES : n < AREAS.length ? UNDER : FLAT;
    for (let x = Math.min(...xs); x < max(...xs); x += every) for (let y = Math.min(...ys); y < max(...ys); y += every) {
      if (!within(area, [x, y])) continue;
      const c = (x - ox) / step, r = (y - oy) / step, i = floor(c), j = floor(r), u = c - i, v = r - j, keys = [j * wide + i, j * wide + i + 1, (j + 1) * wide + i, (j + 1) * wide + i + 1], [a, b, d, e] = keys.map((q) => at.get(q));
      if (a === undefined || e === undefined) continue;
      const now = u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v), over = now - (heights(x, y) - under) * 10;
      if (over > 0.3) { const w = u + v <= 1 ? [1 - u - v, u, v, 0] : [0, 1 - v, 1 - u, u + v - 1], all = w.reduce((s, q) => s + q * q, 0); keys.forEach((q, n) => at.set(q, at.get(q) - (over * w[n]) / all)); moved++; }
    }
  }
  if (!moved) break;
}

// 4. Write them back, as changes from one number to the next.
for (const k of want) {
  const e = (k % A) * N, s = floor(k / A) * N;
  if (free(k)) up[k] = round(at.get(s * wide + e));
  fine.set(k, Array.from({ length: N * N }, (_, n) => (n ? round(at.get((s + floor(n / N)) * wide + e + (n % N))) : up[k])));
}
const squares = [], steps = [], all = [...fine].sort((p, q) => p[0] - q[0]);
all.reduce((was, [k]) => (squares.push(k - was), k), 0);
all.flatMap(([, own]) => own).reduce((was, v) => (steps.push(v - was), v), 0);
let was = 0;
scene.hills = { ...H, steps: up.map((v) => { const s = v - was; was = v; return s; }), fine: { across: N, squares, steps } };
writeFileSync(SCENE, JSON.stringify(scene));
console.log(`${want.length} finer squares in the park, ${all.length} on the whole map. The heights are from ${DATA.checked}.`);

// 5. The trees that belong to the park. The laser scan of 2024 is older than the young ones. The birches wear the usual crowns, because the slender shape has no leaves up close yet.
const file = `${FOLDER}trees.bin`, bytes = readFileSync(file), trees = [...new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length))];
for (const [list, shape, tall, near] of [[YOUNG, OVAL, 6, 1], [BIRCHES, USUAL, 14, 1.5]]) for (const p of list) {
  const [e, n] = mapOf(p).map((v) => round(v * 2));
  let i = 0;
  while (i < trees.length && Math.hypot(trees[i] - e, trees[i + 1] - n) > near * 2) i += 3;
  if (i >= trees.length) trees.push(e, n, withShape(tall * 10, shape)); else if (shapeIn(trees[i + 2]) !== shape) trees[i + 2] = withShape(tallOf(trees[i + 2]), shape);
}
writeFileSync(file, Buffer.from(Int16Array.from(trees).buffer));
