import * as THREE from "three";
import type { Edges } from "./field-edges.ts";
import { CUT, type Field, inwards, KIND, KINDS, spansOf } from "./field-shapes.ts";
import { ROWS } from "./field-shaders.ts";
import type { Ground } from "./hills.ts";

/** What a corner of a plant belongs to. The shader colors each of them, and hides ears, flowers and pods outside their season. */
export const PART = { leaf: 0, stalk: 1, ear: 2, awn: 3, bloom: 4, pod: 5, tassel: 6, cob: 7 } as const;
type Shape = "maize" | "wheat" | "barley" | "rye" | "oats" | "rape" | "rosette" | "bush" | "bean" | "grass" | "herbs" | "stubble" | "fern";
/** The plant that stands for each kind of crop, with the meters between its rows and between two plants in a row. In rows wide enough to see, every plant keeps its own spot. */
const PLANTS: Partial<Record<(typeof KINDS)[number], [shape: Shape, rows: number, apart: number, inRows?: true]>> = {
  wheat: ["wheat", 0.32, 0.34], barley: ["barley", 0.32, 0.34], rye: ["rye", 0.34, 0.36], oats: ["oats", 0.34, 0.36], cut: ["barley", 0.32, 0.34], maize: ["maize", 0.75, 0.3, true], rape: ["rape", 0.42, 0.42],
  beet: ["rosette", 0.5, 0.3, true], potato: ["bush", 0.75, 0.36, true], bean: ["bean", 0.45, 0.24, true], vegetable: ["rosette", 0.6, 0.45, true], asparagus: ["fern", 2, 0.4, true],
  ley: ["grass", 0.36, 0.38], meadow: ["grass", 0.4, 0.42], fallow: ["herbs", 0.44, 0.46], flowers: ["herbs", 0.36, 0.38],
};
/** What is left of grain and rape after the harvest. */
const STUBBLE: [shape: Shape, rows: number, apart: number, inRows?: true] = ["stubble", 0.3, 0.3];
/** Three circles around the spot. In each one, a plant stands for more of the crop and has fewer parts. */
const LEVELS = 3;

const TURN = 2.399963;
/** A plant one meter tall, or at levels 1 and 2 a wider patch of them. Its leaves are flat strips that are seen from both sides. */
function plantOf(shape: Shape, level: number) {
  const position: number[] = [], part: number[] = [], on: number[] = [], index: number[] = [], fat = [1, 1.7, 3][level];
  let at = [0, 0], size = 1, blooms = 0;
  /** A strip through these points, each with half its width, turned around the plant. `on` says how far a corner is across it, from -1 to 1, and along it, from 0 to 1. */
  const strip = (points: [out: number, up: number, half: number][], turn: number, kind: number, wide = fat) => {
    const c = Math.cos(turn), s = Math.sin(turn);
    points.forEach(([out, up, half], i) => {
      const n = position.length / 3, h = half * wide;
      position.push(at[0] + (out * c - h * s) * size, up * size, at[1] + (out * s + h * c) * size, at[0] + (out * c + h * s) * size, up * size, at[1] + (out * s - h * c) * size);
      part.push(kind, kind); on.push(-1, i / (points.length - 1), 1, i / (points.length - 1));
      if (i) index.push(n - 2, n - 1, n, n - 1, n + 1, n);
    });
  };
  /** A flower: a square that leans to one side, on which the shader draws petals. The fraction of its part tells the flowers of a plant apart. */
  const bloom = (out: number, up: number, turn: number, half: number, lean = 0.5) => {
    const n = position.length / 3, c = Math.cos(turn), s = Math.sin(turn), h = half * (1 + (fat - 1) * 0.5), which = (blooms++ % 10) * 0.04;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const o = out + a * h * Math.cos(lean), w = b * h; position.push(at[0] + o * c - w * s, up - a * h * Math.sin(lean), at[1] + o * s + w * c); part.push(PART.bloom + which); on.push(a, b); }
    index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  /** Puts `count` stems into a patch, evenly and yet not in rows. */
  const stems = (count: number, half: number, one: (i: number, turn: number) => void) => { for (let i = 0; i < count; i++) { const r = Math.sqrt((i + 0.5) / count) * half * 1.12; at = [Math.cos(i * TURN) * r, Math.sin(i * TURN) * r]; one(i, i * TURN * 1.7); } at = [0, 0]; };
  const many = (counts: [number, number, number]) => counts[level], span = (side: number) => (side / 2) * [1, 2, 4][level];

  if (shape === "maize") {
    for (const t of level ? [0.3] : [0, Math.PI / 2]) strip([[0, 0, 0.0065], [0, 0.55, 0.005], [0, 0.95, 0.003]], t, PART.stalk);
    const leaves = many([11, 7, 5]);
    // Leaves on both sides in turn, which rise, hang over and end in a point.
    for (let i = 0; i < leaves; i++) {
      const k = i / (leaves - 1), up = 0.1 + k * 0.76, long = 0.17 + 0.17 * Math.sin(Math.PI * (0.15 + 0.8 * k)), t = (i % 2) * Math.PI + (k * 1.5 - 0.75) + ((i * 7) % 5) * 0.09, hang = 0.1 + 0.1 * (1 - k);
      strip(level === 2 ? [[0, up, 0.01], [long * 0.6, up + 0.1, 0.02], [long * 1.15, up + 0.02 - hang, 0.002]] : [[0, up, 0.009], [long * 0.28, up + 0.075, 0.019], [long * 0.6, up + 0.115, 0.022], [long * 0.92, up + 0.07, 0.016], [long * 1.2, up - hang, 0.001]], t, PART.leaf);
    }
    for (let i = 0; i < many([7, 3, 1]); i++) strip([[0, 0.92, 0.002], [0.01 + 0.008 * (i % 3), 0.99, 0.0032], [0.03 + 0.02 * (i % 3), 1.04 - 0.014 * (i % 4), 0.001]], i * TURN, PART.tassel);
    if (level < 2) for (const [up, t] of [[0.42, 0.4], [0.5, 3.5]].slice(0, 2 - level)) { strip([[0.008, up - 0.02, 0.008], [0.026, up + 0.05, 0.016], [0.04, up + 0.12, 0.011], [0.05, up + 0.15, 0.003]], t, PART.cob); strip([[0.02, up, 0.006], [0.036, up + 0.06, 0.014], [0.044, up + 0.12, 0.009]], t + 1.4, PART.cob); }
  } else if (shape === "wheat" || shape === "barley" || shape === "rye") {
    const [nod, ear, slim] = shape === "wheat" ? [0.03, 0.1, 0.0105] : shape === "barley" ? [0.11, 0.1, 0.0085] : [0.06, 0.105, 0.0075];
    stems(many([9, 15, 26]), span(0.33), (i, t) => {
      const tall = 0.86 + ((i * 7) % 6) * 0.026, lean = 0.02 + 0.014 * (i % 4);
      strip([[0, 0, 0.0028], [lean * 0.5, tall * 0.55, 0.0024], [lean, tall - ear, 0.002]], t, PART.stalk);
      const tip: [number, number] = [lean + nod, tall + (shape === "barley" ? -0.055 : 0)];
      for (const side of level ? [0] : [0, 1.57]) strip([[lean, tall - ear, slim * 0.5], [lean + nod * 0.3, tall - ear * 0.6, slim], [lean + nod * 0.65, tall - ear * 0.25 - (shape === "barley" ? 0.01 : 0), slim * 0.95], [...tip, slim * 0.3]], t + side * (nod < 0.05 ? 1 : 0.001), PART.ear);
      // The long bristles of barley shimmer in the wind. Rye has short ones, and wheat here has none.
      if (shape !== "wheat" && level < 2) for (let k = 0; k < (level ? 2 : 5); k++) strip([[lean + nod * 0.4, tall - ear * 0.5, 0.0012], [lean + nod * 1.1 + 0.02 * (k % 3), tall + (shape === "barley" ? 0.02 - k * 0.022 : 0.045 - k * 0.012), 0.0005]], t + (k - 2) * 0.13, PART.awn);
      if (level < 2 && i % 2 === 0) strip([[lean * 0.6, tall * 0.5, 0.003], [0.055, tall * 0.68, 0.006], [0.13, tall * 0.6, 0.0008]], t + 1.1, PART.leaf);
    });
  } else if (shape === "oats") {
    stems(many([7, 12, 24]), span(0.35), (i, t) => {
      const tall = 0.9 + ((i * 5) % 6) * 0.02;
      strip([[0, 0, 0.0028], [0.02, tall * 0.6, 0.0022], [0.045, tall, 0.001]], t, PART.stalk);
      // Loose grains hang from thin side stems all around.
      for (let k = 0; k < many([9, 4, 2]); k++) { const up = tall - 0.03 - k * (level ? 0.05 : 0.021), out = 0.03 + 0.007 * k; strip([[out + 0.02, up, 0.002], [out + 0.03, up - 0.018, 0.006], [out + 0.034, up - 0.042, 0.001]], t + k * TURN, PART.ear); }
      if (level < 2 && i % 2 === 0) strip([[0.01, tall * 0.4, 0.004], [0.06, tall * 0.6, 0.007], [0.15, tall * 0.52, 0.0008]], t + 1, PART.leaf);
    });
  } else if (shape === "rape") {
    stems(many([4, 6, 12]), span(0.42), (i, t) => {
      strip([[0, 0, 0.005], [0.01, 0.5, 0.004], [0.02, 0.94, 0.002]], t, PART.stalk);
      const twigs = many([5, 3, 2]);
      for (let k = 0; k < twigs; k++) {
        const a = t + k * TURN, foot = 0.42 + k * 0.08, out = 0.1 + 0.02 * (k % 3), top = k ? 0.84 + 0.03 * (k % 4) : 0.99;
        if (k && level < 2) strip([[0.01, foot, 0.003], [out * 0.7, (foot + top) / 2 + 0.05, 0.0025], [out, top - 0.03, 0.0015]], a, PART.stalk);
        // A cluster of four-petaled flowers on every twig in May, and slim pods all the way up in July.
        for (let b = 0; b < many([5, 3, 1]); b++) bloom(k ? out : 0.02, top - b * 0.026, a + b * TURN, level === 2 ? 0.03 : 0.017, 0.35 + 0.25 * (b % 3));
        for (let b = 0; b < many([6, 3, 2]); b++) strip([[k ? out * (1 - b * 0.09) : 0.02, top - 0.04 - b * 0.05, 0.0018], [(k ? out : 0.02) + 0.045, top - 0.005 - b * 0.05, 0.0014]], a + (b - 2) * 1.1, PART.pod);
      }
      if (level < 2) for (let k = 0; k < 3 - level; k++) strip([[0.01, 0.16 + k * 0.13, 0.008], [0.09, 0.26 + k * 0.12, 0.026], [0.17, 0.2 + k * 0.12, 0.003]], t + 1 + k * TURN, PART.leaf);
    });
  } else if (shape === "rosette") {
    const leaves = many([15, 9, 7]);
    for (let i = 0; i < leaves; i++) {
      const k = i / leaves, out = 0.14 + 0.38 * k, up = 1 - 0.5 * k * k, w = level === 2 ? 0.13 : 0.115;
      strip(level ? [[0.01, 0.02, 0.014], [out * 0.55, up * 0.72, w], [out * 1.25, up * 0.86, 0.02]] : [[0.01, 0.02, 0.012], [out * 0.3, up * 0.42, 0.018], [out * 0.52, up * 0.72, 0.075], [out * 0.8, up * 0.96, w], [out * 1.14, up * 0.9, 0.085], [out * 1.36, up * 0.7, 0.012]], i * TURN, PART.leaf, 1);
    }
  } else if (shape === "bush") {
    for (let i = 0; i < many([7, 5, 4]); i++) {
      const t = i * TURN, out = 0.1 + 0.04 * (i % 4), top = 0.95 - 0.07 * (i % 4);
      if (!level) strip([[0, 0, 0.008], [out * 0.6, top * 0.55, 0.007], [out, top * 0.9, 0.004]], t, PART.stalk);
      // Leaflets in pairs, larger toward the end of each stem.
      for (let k = 0; k < many([6, 3, 2]); k++) { const g = (k + 1) / many([6, 3, 2]), o = out * (0.4 + 0.7 * g), u = top * (0.3 + 0.66 * g), w = level ? 0.06 : 0.036; strip([[o, u, 0.006], [o + 0.05, u + 0.035, w], [o + 0.12, u + 0.005, w * 0.8], [o + 0.16, u - 0.045, 0.004]], t + (k % 2 ? 0.9 : -0.9) + g, PART.leaf, 1); }
      if (i < 3) for (let b = 0; b < many([3, 1, 1]); b++) bloom(out + 0.02 * b, top + 0.05, t + b * 2, 0.03, 0.3);
    }
  } else if (shape === "bean") {
    for (let i = 0; i < many([3, 2, 2]); i++) {
      const t = i * TURN, out = 0.05;
      strip([[out * 0.4, 0, 0.007], [out, 0.6, 0.006], [out * 1.2, 0.97, 0.003]], t, PART.stalk);
      for (let k = 0; k < many([10, 6, 4]); k++) { const up = 0.12 + (k / many([10, 6, 4])) * 0.86; strip([[out, up, 0.004], [out + 0.05, up + 0.03, level ? 0.034 : 0.024], [out + 0.12, up + 0.012, 0.004]], t + k * TURN, PART.leaf); if (!level && k > 3 && k < 9) { bloom(out + 0.022, up + 0.02, t + k * TURN + 1.6, 0.013, 1.1); strip([[out + 0.01, up - 0.05, 0.004], [out + 0.035, up + 0.02, 0.006], [out + 0.045, up + 0.06, 0.002]], t + k * 2, PART.pod); } }
    }
  } else if (shape === "fern") {
    // Thousands of needles in reality. Fine strips that all rise from one crown give the same soft look.
    for (let i = 0; i < many([8, 5, 4]); i++) { const t = i * TURN, out = 0.1 + 0.05 * (i % 4), top = 0.98 - 0.06 * (i % 5); strip([[0, 0, 0.005], [out * 0.5, top * 0.6, 0.004], [out, top, 0.001]], t, PART.stalk); for (let k = 0; k < many([9, 5, 3]); k++) { const g = k / many([9, 5, 3]), o = out * (0.4 + 0.6 * g), u = top * (0.32 + 0.64 * g); strip([[o, u, 0.004], [o + 0.05, u + 0.045, level ? 0.03 : 0.016], [o + 0.11, u + 0.05, 0.002]], t + k * TURN, PART.leaf, 1); } }
  } else if (shape === "grass" || shape === "herbs") {
    const tall = shape === "herbs";
    stems(many([tall ? 13 : 15, 18, 26]), span(0.42), (i, t) => {
      const up = 0.55 + ((i * 7) % 9) * 0.045, bend = 0.05 + 0.03 * (i % 4);
      strip(level ? [[0, 0, 0.0045], [bend, up, 0.001]] : [[0, 0, 0.004], [bend * 0.45, up * 0.6, 0.0036], [bend * 1.3, up, 0.0006]], t, PART.leaf);
      // Some blades end in a loose head of seeds.
      if (tall && i % 4 === 1) strip([[bend, up - 0.02, 0.002], [bend * 1.4, up + 0.05, 0.008], [bend * 2, up + 0.11, 0.001]], t, PART.ear);
      if (i % (tall ? 4 : 7) === 0) { strip([[0, 0, 0.0026], [0.02, 0.86, 0.0018]], t + 1, PART.stalk); bloom(0.02, tall ? 0.8 + 0.05 * (i % 5) : 0.9, t, tall ? 0.034 : 0.045, 0.25 + 0.1 * (i % 5)); }
    });
  } else stems(many([16, 22, 30]), span(0.3), (i, t) => {
    strip([[0, 0, 0.0045], [0.012, 0.75 + 0.06 * (i % 5), 0.004]], t, PART.stalk);
    // Chopped straw lies between the stubble.
    if (i % 3 === 0) strip([[-0.05, 0.1, 0.005], [0.07, 0.16, 0.004]], t * 2.1, PART.ear);
  });
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3)).setAttribute("aPart", new THREE.Float32BufferAttribute(part, 1)).setAttribute("aOn", new THREE.Float32BufferAttribute(on, 2)).setIndex(index);
  return g;
}

const hash = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/** Plants that stand one by one around someone's feet, or below a low view. `reach` is how many meters each circle goes, `most` how many plants of one shape it holds, and `cut` says whether a kind of crop is stubble now. */
export function plantsOf(ground: Ground, edges: Edges, material: THREE.Material, reach: number[], most: number[], cut: (look: number) => boolean) {
  const group = new THREE.Group(), beds = new Map<string, ReturnType<typeof bedOf>>(), far = reach[LEVELS - 1];
  const bedOf = (shape: Shape, level: number) => {
    const g = plantOf(shape, level), at = new THREE.InstancedBufferAttribute(new Float32Array(most[level] * 4), 4).setUsage(THREE.DynamicDrawUsage), own = new THREE.InstancedBufferAttribute(new Float32Array(most[level] * 3), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("aAt", at).setAttribute("aOwn", own);
    g.instanceCount = 0;
    const mesh = new THREE.Mesh(g, material);
    mesh.frustumCulled = false; mesh.renderOrder = 11.5;
    group.add(mesh);
    return { g, at, own, count: 0, most: most[level], corners: g.index!.count / 3 };
  };
  const bed = (shape: Shape, level: number) => { const key = shape + level; let b = beds.get(key); if (!b) beds.set(key, (b = bedOf(shape, level))); return b; };
  let last = { x: Infinity, z: Infinity };
  return {
    group,
    /** Plants the fields around a spot again, once it is far enough from the last one. Only then does it ask `near` for them. */
    grow(near: () => Field[], x: number, z: number) {
      if (Math.hypot(x - last.x, z - last.z) < 2) return;
      last = { x, z };
      for (const b of beds.values()) b.count = 0;
      for (const f of near()) {
        const name = KINDS[f.look], plan = (f.look === CUT || f.look <= KIND.rape) && cut(f.look) ? STUBBLE : PLANTS[name];
        if (!plan) continue;
        const [shape, rows, apart, inRows] = plan, [, lanes, turn] = ROWS[name], ax = Math.cos(f.rows), az = Math.sin(f.rows), along = x * ax + z * az, across = z * ax - x * az;
        const put = (level: number, px: number, pz: number, a: number, b: number) => {
          const k = bed(shape, level);
          if (k.count >= k.most) return;
          k.at.setXYZW(k.count, px, ground(px, pz), pz, shape === "maize" ? Math.PI / 2 - f.rows + (a - 0.5) * 1.8 : a * 6.283);
          k.own.setXYZ(k.count++, f.look, 0.87 + 0.26 * b, (a * 7.13) % 1);
        };
        /** The circle a spot is in, or -1 outside. Plants get fewer toward the last edge, where the crop's surface takes over. */
        const circle = (away: number, a: number) => (away > far || a < ((away / far) ** 4) * 0.6 ? -1 : away < reach[0] ? 0 : away < reach[1] ? 1 : 2);
        for (let level = 0; level < LEVELS; level++) {
          // In rows one can see, only the last circle leaves out every second plant. Anywhere else a patch simply gets larger.
          const step = inRows ? 1 : 2 ** level, wide = rows * step, long = inRows ? apart * (level === 2 ? 2 : 1) : apart * step, out = reach[level];
          for (let r = Math.ceil((across - out) / wide) - 1; r * wide < across + out; r++) {
            const middle = (r + 0.5) * wide, side = middle - across;
            if (Math.abs(side) >= out) continue;
            const half = Math.sqrt(out * out - side * side);
            for (const [from, to] of spansOf(f, middle)) for (let s = Math.ceil(Math.max(from, along - half) / long); s * long < Math.min(to, along + half); s++) {
              const a = hash(r, s), away = Math.hypot(side, s * long - along);
              if (circle(away, a) !== level) continue;
              const b = hash(s, r), l = (s + (b - 0.5) * 0.7) * long, c = middle + (a - 0.5) * wide * (inRows ? 0.1 : 0.8), px = l * ax - c * az, pz = l * az + c * ax, edge = edges.at(px, pz);
              // The wheels of the tractor keep two tracks free, in the field and once around it.
              if (edge < 0.35 || (turn && inRows && edge < turn)) continue;
              if (lanes && ((edge > lanes / 2 - 1.2 && Math.abs(Math.abs(c / lanes - Math.floor(c / lanes) - 0.5) * lanes - 0.95) < 0.3 + 0.1 * step) || Math.abs(Math.abs(edge - lanes / 2) - 0.95) < 0.3 + 0.1 * step)) continue;
              put(level, px, pz, a, b);
            }
          }
        }
        // Along its edge a field in rows was sown the other way, where the tractor turns.
        if (inRows && turn) for (const [px0, pz0, ux, uz, nx, nz, long] of inwards(f)) {
          const near = (x - px0) * ux + (z - pz0) * uz, off = Math.abs((x - px0) * nx + (z - pz0) * nz);
          if (off > far + turn || near < -far || near > long + far) continue;
          for (let r = 0; (r + 0.5) * rows < turn; r++) for (let s = Math.ceil(Math.max(0, near - far) / apart); s * apart < Math.min(long, near + far); s++) {
            const d = (r + 0.5) * rows, a = hash(r + 40, s), px = px0 + ux * s * apart + nx * d, pz = pz0 + uz * s * apart + nz * d, level = circle(Math.hypot(px - x, pz - z), a);
            if (level < 0 || (level === 2 && s % 2) || Math.abs(edges.at(px, pz) - d) > 0.45) continue;
            put(level, px, pz, a, hash(s, r));
          }
        }
      }
      for (const b of beds.values()) { b.g.instanceCount = b.count; if (!b.count) continue; b.at.needsUpdate = true; b.own.needsUpdate = true; b.at.clearUpdateRanges(); b.own.clearUpdateRanges(); b.at.addUpdateRange(0, b.count * 4); b.own.addUpdateRange(0, b.count * 3); }
    },
    /** Takes all of them away. */
    clear() { last.x = Infinity; for (const b of beds.values()) b.count = b.g.instanceCount = 0; },
    /** Plants again at the next chance, because something about the fields changed. */
    stale() { last.x = Infinity; },
    count: () => [...beds.values()].reduce((n, b) => n + b.count, 0),
    triangles: () => [...beds.values()].reduce((n, b) => n + b.count * b.corners, 0),
    dispose() { for (const b of beds.values()) b.g.dispose(); },
  };
}
