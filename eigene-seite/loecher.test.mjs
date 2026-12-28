// Phones and tablets draw a lighter shape of each building that was rebuilt by hand. Once two slopes of a roof were missing in it, and people looked into the house.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { gunzipSync } from "node:zlib";
import { readNear } from "../packages/opencities/src/engine/near.ts";

const PLACE = new URL("../places/de/oelde/", import.meta.url), CELL = 0.3, NONE = -1000;
/** How high a shape is from above, in cells of a grid. Without a grid it makes one that holds the shape. */
function above(file, grid) {
  const bytes = gunzipSync(readFileSync(file)), { head: { low, step, corners }, place, index } = readNear(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  const at = (i, j) => low[j] + place[i * 4 + j] * step;
  if (!grid) {
    let east = 0, south = 0;
    for (let i = 0; i < corners; i++) { east = Math.max(east, at(i, 0) - low[0]); south = Math.max(south, at(i, 2) - low[2]); }
    grid = { x: low[0], z: low[2], wide: Math.ceil(east / CELL) + 1, long: Math.ceil(south / CELL) + 1 };
  }
  const { x: x0, z: z0, wide, long } = grid, high = new Float32Array(wide * long).fill(NONE);
  for (let t = 0; t < index.length; t += 3) {
    const [[ax, ay, az], [bx, by, bz], [cx, cy, cz]] = [0, 1, 2].map((k) => [0, 1, 2].map((j) => at(index[t + k], j))), area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    if (Math.abs(area) < 1e-7) continue;
    const cells = (start, most, ...v) => [Math.max(0, Math.ceil((Math.min(...v) - start) / CELL)), Math.min(most - 1, Math.floor((Math.max(...v) - start) / CELL))], [i0, i1] = cells(x0, wide, ax, bx, cx), [j0, j1] = cells(z0, long, az, bz, cz);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const x = x0 + i * CELL - ax, z = z0 + j * CELL - az, u = (x * (cz - az) - (cx - ax) * z) / area, v = ((bx - ax) * z - x * (bz - az)) / area;
      if (u > -1e-3 && v > -1e-3 && u + v < 1.001) high[i * long + j] = Math.max(high[i * long + j], ay + u * (by - ay) + v * (cy - ay));
    }
  }
  return { grid, high };
}
/** How many square meters the lighter shape lies more than two meters lower, without the thin edges where both only end a little differently. */
function holesIn(full, small) {
  const { grid, high } = above(full), low = above(small, grid).high, { long } = grid, open = high.map((h, k) => (h > NONE && h - low[k] > 2 ? 1 : 0));
  return open.reduce((n, o, k) => n + (o && open[k - 1] && open[k + 1] && open[k - long] && open[k + long] ? 1 : 0), 0) * CELL * CELL;
}

test("no roof has a hole on phones", () => {
  const houses = readdirSync(new URL("models/", PLACE)).map((f) => JSON.parse(readFileSync(new URL(`models/${f}`, PLACE)))).filter((m) => m.near && m.building);
  assert.ok(houses.length > 20, `Only ${houses.length} buildings`);
  const holes = houses.map(({ id }) => [id, holesIn(new URL(`near/${id}.bin`, PLACE), new URL(`near/${id}-small.bin`, PLACE))]).filter(([, area]) => area > 1);
  assert.deepEqual(holes, []);
});
