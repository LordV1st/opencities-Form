// What stands in the front gardens of Oelde's residential streets, on top of the parts in oelde-schulhof-kit.mjs: beds, board fences, walls of flat stones and small islands with a tree in the roadway.
// Hedges, bushes and lamps aren't here. They are entries in places/de/oelde/extras, and the map draws them leaf by leaf.
// A spot is given in any grid: `q` turns it into the grid of the site.
import { PAINT } from "./oelde-park-kit.mjs";
import { arc, LOOK, stones, turned } from "./oelde-schulhof-kit.mjs";

const { hypot, max, round } = Math;

/** Dark slate and pale sandstone, as flat stones on top of each other. */
export const SLATE = stones("#7d858b", "#565c61"), SANDSTONE = stones("#cfc6b4", "#9f978a");
const paint = (color) => [PAINT, color], POST = paint("#44494d"), GAP = paint("#5f574e"), STAKE = { sides: 6, size: 1.3 };

/** The parts of a garden on the yard `Y`. Nothing smaller than a hedge or a fence shows in the version for far away. */
export function garden(Y, light) {
  /** Posts that hold a young tree, `spots` around it. */
  const stakes = (q, spots, tall) => { if (!light) for (const p of spots) Y.pole(LOOK.timber, ...q(p), tall, 0.035, STAKE); };
  return {
    stakes,
    /** A bed of bare shrubs or tall grass. */
    bed: (q, ring, tall, look, many, k = 1) => light || Y.tufts(ring.map(q), { tall, look, many, k }),
    /** A dry wall of flat stones along `list`, or with `cage` between two posts of steel as a cage that is filled with them. */
    stack: (q, list, tall, look, { cage = false } = {}) => {
      const line = list.map(q), wide = 0.3; if (light) return Y.row(look, line, wide, tall, { long: 40 });
      Y.hedge(line, { wide, tall, look, rough: cage ? 0.02 : 0.03, top: 0, size: 1.6 }); if (cage) for (const p of [line[0], line.at(-1)]) Y.pole(LOOK.steel, ...p, tall + 0.03, 0.03);
    },
    /** A fence of boards between posts, with a dark gap over each board. `color` can be a list, with one for each panel. */
    boards: (q, list, tall, color, { every = 1.8, high: board = 0.18 } = {}) => {
      const colors = [color].flat();
      for (const [i, b] of list.slice(1).entries()) {
        const a = list[i], l = hypot(b[0] - a[0], b[1] - a[1]), n = light ? 1 : max(1, round(l / every)), along = q([(b[0] - a[0]) / l, (b[1] - a[1]) / l]), zero = q([0, 0]), side = [zero[1] - along[1], along[0] - zero[0]], ends = Array.from({ length: n + 1 }, (_, k) => q([0, 1].map((j) => a[j] + ((b[j] - a[j]) * k) / n)));
        for (let k = 0; k < n; k++) Y.row(paint(colors[k % colors.length]), [ends[k], ends[k + 1]], 0.05, tall, { deep: 0, long: light ? 40 : undefined });
        if (light) continue;
        if (board) for (const s of [-0.024, 0.024]) { const face = ends.map((e) => [e[0] + side[0] * s, e[1] + side[1] * s]); for (let z = board; z < tall - 0.05; z += board) for (let k = 0; k < n; k++) Y.rod(GAP, [[...face[k], z], [...face[k + 1], z]], 0.011, { sides: 4, caps: false }); }
        for (const e of ends) Y.box(POST, turned(...e), [-0.05, -0.05, -0.1], [0.05, 0.05, tall + 0.05]);
      }
    },
    /** An island in the roadway with round corners behind a curb, and a young tree that two stakes hold. What grows on it and its beacons are entries in the extras. The street runs north. */
    island: (p) => {
      if (light) return; const q = turned(...p), ring = [[0.35, 0.55], [-0.35, 0.55], [-0.35, -0.55], [0.35, -0.55]].flatMap(([x, y], i) => arc(x, y, 0.4, i * 90, i * 90 + 90, 3)).map(q);
      Y.pit(LOOK.soil, ring, { edge: LOOK.curb, wide: 0.17, tall: 0.12 });
      stakes(q, [[0, -0.42], [0, 0.42]], 1.9); Y.rod(LOOK.timber, [q([0, -0.42, 1.7]), q([0, 0.42, 1.7])], 0.03, STAKE);
    },
  };
}
