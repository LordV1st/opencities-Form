// What stands in the front gardens of Oelde's residential streets, on top of the parts in oelde-schulhof-kit.mjs: hedges, round bushes, beds, board fences and small islands with a tree in the roadway.
// A spot is given in any grid: `q` turns it into the grid of the site.
import { PAINT } from "./oelde-park-kit.mjs";
import { foliage, LOOK, turned } from "./oelde-schulhof-kit.mjs";

const { abs, ceil, hypot, max, round, sign, sqrt } = Math;

/** Clipped evergreen, beech that keeps its brown leaves in winter, a hedge that is half bare, and young leaves. */
export const GREEN = LOOK.hedge, BEECH = foliage("#ff8f8c", "#6a4530"), BARE = foliage("#d4b48a", "#5d5a3a"), FRESH = foliage("#f4ffb0", "#7b8c3c");
const paint = (color) => [PAINT, color], POST = paint("#44494d"), GAP = paint("#5f574e"), STAKE = { sides: 6, size: 1.3 };

/** The parts of a garden on the yard `Y`. Nothing smaller than a hedge or a fence shows in the version for far away. */
export function garden(Y, light) {
  /** A round bush between two heights, such as a clipped one on a stem. With `even`, it stays wide farther toward its foot and its top. */
  const clump = (look, p, r, low, tall, { even = 0 } = {}) => {
    if (light) return; const [n, sides] = r < 0.4 ? [4, 7] : [6, 11], spot = (i) => [...p, low + (tall * i) / n], wide = (i) => r * max(0.12, sqrt(1 - abs((2 * i) / n - 1) ** (2 + even)));
    for (let i = 0; i < n; i++) Y.rod(look, [spot(i), spot(i + 1)], [wide(i), wide(i + 1)], { sides, size: 1.2, around: ceil(r * 5), caps: i === n - 1 });
  };
  /** Posts that hold a young tree, `spots` around it. */
  const stakes = (q, spots, tall) => { if (!light) for (const p of spots) Y.pole(LOOK.timber, ...q(p), tall, 0.035, STAKE); };
  return {
    clump, stakes,
    /** A hedge along `list`. From far away it is a plain block. */
    hedge: (q, list, wide, tall, look = GREEN) => { const line = list.map(q); if (light) Y.row([LOOK.wood[0], look[3]], line, wide, tall, { long: 40 }); else Y.hedge(line, { wide, tall, look }); },
    /** A bed of bare shrubs or tall grass. */
    bed: (q, ring, tall, look, many, k = 1) => light || Y.tufts(ring.map(q), { tall, look, many, k }),
    /** Round bushes that stay green, as [x, y, radius]. */
    bushes: (q, list, look = GREEN) => { for (const [x, y, r] of list) clump(look, q([x, y]), r, -r * 0.3, r * 1.9); },
    /** A clipped ball on a thin stem. */
    ball: (p, r, stem, look = FRESH) => { if (light) return; Y.pole(LOOK.dark, ...p, stem + r * 0.6, 0.035); clump(look, p, r, stem, r * 1.8); },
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
    /** A square of plants in the roadway around a young tree that two stakes hold, with a striped beacon toward each way of the street. The street runs north. */
    island: (p, size = 1.5) => {
      if (light) return; const q = turned(...p); Y.treeSpot(...p, size); for (const [u, v] of [[-0.45, -0.4], [0.4, -0.45], [0, 0.45], [0.45, 0.2], [-0.4, 0.3]]) clump(FRESH, q([u, v]), 0.26, -0.08, 0.44);
      stakes(q, [[0, -0.42], [0, 0.42]], 1.9); Y.rod(LOOK.timber, [q([0, -0.42, 1.7]), q([0, 0.42, 1.7])], 0.03, STAKE);
      for (const v of [-0.42, 0.42]) { const y = v + sign(v) * 0.045; for (const [z, look] of [[0.55, LOOK.white], [0.68, LOOK.red_], [0.81, LOOK.white], [0.94, LOOK.red_]]) Y.box(look, q, [-0.08, y - 0.012, z], [0.08, y + 0.012, z + 0.13]); }
    },
  };
}
