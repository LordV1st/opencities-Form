import * as THREE from "three";
import { type Field, holds, KIND } from "./field-shapes.ts";
import { ROWS } from "./field-shaders.ts";
import type { Ground } from "./hills.ts";

/** What a corner of a plant belongs to. */
const PART = { leaf: 0, stalk: 1, top: 2 } as const;
type Shape = "maize" | "grain" | "rape" | "leafy" | "grass";
/** The plant that stands for each kind of crop, with the meters between its rows and between two plants in a row. */
const PLANTS: Partial<Record<keyof typeof KIND, [shape: Shape, rows: number, apart: number]>> = {
  wheat: ["grain", 0.32, 0.34], barley: ["grain", 0.32, 0.34], rye: ["grain", 0.34, 0.36], oats: ["grain", 0.34, 0.36], maize: ["maize", 0.75, 0.32], rape: ["rape", 0.42, 0.42],
  beet: ["leafy", 0.5, 0.36], potato: ["leafy", 0.75, 0.34], bean: ["leafy", 0.45, 0.34], vegetable: ["leafy", 0.6, 0.42], ley: ["grass", 0.36, 0.38], meadow: ["grass", 0.42, 0.44], flowers: ["rape", 0.62, 0.6],
};
const NAMES = Object.keys(KIND) as (keyof typeof KIND)[], SHAPES: Shape[] = ["maize", "grain", "rape", "leafy", "grass"];

/** A plant one meter tall. Everything on it is a flat strip that is seen from both sides. */
function plantOf(shape: Shape) {
  const position: number[] = [], part: number[] = [], index: number[] = [];
  /** A strip through these points, each with half its width, turned `side` degrees around the plant. */
  const strip = (points: [out: number, up: number, half: number][], turn: number, kind: number) => {
    const c = Math.cos(turn), s = Math.sin(turn);
    points.forEach(([out, up, half], i) => {
      const n = position.length / 3;
      position.push(out * c - half * s, up, out * s + half * c, out * c + half * s, up, out * s - half * c);
      part.push(kind, kind);
      if (i) index.push(n - 2, n - 1, n, n - 1, n + 1, n);
    });
  };
  if (shape === "maize") {
    for (const t of [0, Math.PI / 2]) strip([[0, 0, 0.007], [0, 0.95, 0.005]], t, PART.stalk);
    // Leaves on both sides in turn, which rise and then hang over.
    for (let i = 0; i < 9; i++) { const up = 0.12 + i * 0.09, long = 0.16 + 0.14 * Math.sin((i / 8) * Math.PI); strip([[0, up, 0.008], [long * 0.45, up + 0.11, 0.021], [long * 0.85, up + 0.09, 0.017], [long * 1.15, up - 0.03, 0.001]], (i % 2) * Math.PI + (i * 0.35 - 1.2), PART.leaf); }
    for (let i = 0; i < 3; i++) strip([[0, 0.94, 0.005], [0.03, 1.02, 0.006], [0.06, 1.07, 0.001]], i * 2.1, PART.top);
    strip([[0.012, 0.42, 0.014], [0.045, 0.52, 0.015], [0.055, 0.6, 0.004]], 0.4, PART.top);
  } else if (shape === "grain") {
    for (let i = 0; i < 7; i++) { const t = i * 2.4, r = 0.05 + 0.024 * i, tall = 0.88 + ((i * 7) % 5) * 0.03, lean = 0.05 + 0.02 * (i % 3), c = Math.cos(t) * r, s = Math.sin(t) * r, from = position.length; strip([[0, 0, 0.006], [lean * 0.4, tall * 0.8, 0.005]], t, PART.stalk); strip([[lean * 0.4, tall * 0.8, 0.004], [lean * 0.7, tall * 0.9, 0.016], [lean * 1.3, tall, 0.002]], t, PART.top); if (i % 2) strip([[0, 0.3, 0.005], [0.07, 0.55, 0.009], [0.16, 0.5, 0.001]], t + 1, PART.leaf); for (let k = from; k < position.length; k += 3) { position[k] += c; position[k + 2] += s; } }
  } else if (shape === "rape") {
    for (let i = 0; i < 5; i++) { const t = i * 2.5, out = 0.1 + 0.035 * i; strip([[0, 0, 0.007], [out * 0.5, 0.5, 0.006], [out, 0.86, 0.004]], t, PART.stalk); strip([[out * 0.92, 0.8, 0.05], [out, 0.9, 0.06], [out, 1, 0.02]], t, PART.top); strip([[out, 0.82, 0.045], [out, 0.93, 0.055], [out, 1.01, 0.012]], t + 1.6, PART.top); strip([[0.02, 0.2 + i * 0.08, 0.01], [0.12, 0.34 + i * 0.08, 0.035], [0.2, 0.28 + i * 0.08, 0.002]], t + 1, PART.leaf); }
  } else if (shape === "leafy") {
    for (let i = 0; i < 9; i++) { const t = i * 2.4, out = 0.22 + 0.05 * (i % 3), up = 1 - 0.09 * (i % 5); strip([[0, 0, 0.02], [out * 0.45, up * 0.6, 0.06], [out * 0.8, up, 0.11], [out * 1.2, up * 0.86, 0.01]], t, PART.leaf); }
  } else for (let i = 0; i < 9; i++) { const t = i * 2.4, r = 0.13 * ((i * 5) % 4) / 3, from = position.length; strip([[0, 0, 0.007], [0.04, 0.6, 0.006], [0.12, 0.8 + 0.06 * (i % 4), 0.001]], t, PART.leaf); for (let k = from; k < position.length; k += 3) { position[k] += Math.cos(t * 1.7) * r; position[k + 2] += Math.sin(t * 1.7) * r; } }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3)).setAttribute("aPart", new THREE.Float32BufferAttribute(part, 1)).setIndex(index);
  return g;
}

const hash = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/** Plants that stand one by one around someone's feet, or below a low view. `reach` is how many meters around, and `most` how many of each shape. */
export function plantsOf(ground: Ground, material: THREE.Material, reach: number, most: number) {
  const group = new THREE.Group(), kinds = SHAPES.map((shape) => {
    const g = plantOf(shape), at = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage), own = new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("aAt", at).setAttribute("aOwn", own);
    g.instanceCount = 0;
    const mesh = new THREE.Mesh(g, material);
    mesh.frustumCulled = false; mesh.renderOrder = 11.5;
    group.add(mesh);
    return { shape, g, at, own, count: 0 };
  });
  let last = { x: Infinity, z: Infinity };
  return {
    group,
    /** Plants the fields around a spot again, once it is far enough from the last one. */
    grow(near: Field[], x: number, z: number, anew = false) {
      if (!anew && Math.hypot(x - last.x, z - last.z) < 2.5) return;
      last = { x, z };
      for (const k of kinds) k.count = 0;
      for (const f of near) {
        const plan = PLANTS[NAMES[f.kind]];
        if (!plan) continue;
        const [shape, rows, apart] = plan, [, lanes] = ROWS[NAMES[f.kind]], k = kinds[SHAPES.indexOf(shape)], ax = Math.cos(f.rows), az = Math.sin(f.rows), along = x * ax + z * az, across = z * ax - x * az;
        for (let r = Math.ceil((across - reach) / rows); r * rows < across + reach; r++) {
          const side = r * rows - across, half = Math.sqrt(Math.max(0, reach * reach - side * side));
          for (let s = Math.ceil((along - half) / apart); s * apart < along + half; s++) {
            const a = hash(r, s), away = Math.hypot(side, s * apart - along) / reach;
            // Thinner toward the edge, where the crop's surface takes over.
            if (a < away * away * 0.7 || k.count >= most) continue;
            // The surface has its rows in the middle of each step, so the plants stand there too.
            const l = s * apart + (hash(s, r) - 0.5) * apart * 0.7, c = (r + 0.5) * rows + (a - 0.5) * rows * (shape === "maize" || shape === "leafy" ? 0.12 : 0.8), px = l * ax - c * az, pz = l * az + c * ax;
            // The wheels of the tractor keep two tracks free.
            if (lanes && Math.abs(Math.abs(c / lanes - Math.floor(c / lanes) - 0.5) * lanes - 0.95) < 0.3) continue;
            if (!holds(f, px, pz)) continue;
            k.at.setXYZW(k.count, px, ground(px, pz), pz, shape === "maize" ? Math.PI / 2 - f.rows + (a - 0.5) * 1.6 : a * 6.283);
            k.own.setXYZ(k.count++, f.kind, 0.86 + 0.28 * hash(r + 5, s), a);
          }
        }
      }
      for (const k of kinds) { k.g.instanceCount = k.count; k.at.needsUpdate = true; k.own.needsUpdate = true; k.at.clearUpdateRanges(); k.own.clearUpdateRanges(); k.at.addUpdateRange(0, k.count * 4); k.own.addUpdateRange(0, k.count * 3); }
    },
    /** Takes all of them away. */
    clear() { if (last.x === Infinity) return; last = { x: Infinity, z: Infinity }; for (const k of kinds) { k.count = 0; k.g.instanceCount = 0; } },
    count: () => kinds.reduce((n, k) => n + k.count, 0),
    dispose() { for (const k of kinds) k.g.dispose(); },
  };
}
