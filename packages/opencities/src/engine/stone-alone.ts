import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { chanceOf, seedOf } from "./chance.ts";
import { DEEP, EVEN, type Inscription, PLATE, platesOf, wornFrom } from "./stone-plates.ts";
import { plateShape } from "./stone-shapes.ts";

/** One memorial stone on its own, as if someone had lifted it out of the paving: a cube of concrete with its plate of brass on top. For a page that shows it to turn around, with lights and a mirrored room of its own. */

/** How many pixels wide the pictures are. */
const SIZE = 1024;

type Rule = (x: number, y: number) => number;
/** Soft noise from 0 to 1 that depends only on the seed: `wide` pixels from one spot to the next, with smaller spots in the large ones. */
function cloudsOf(seed: number) {
  const spots = Float32Array.from({ length: 65536 }, chanceOf(seed));
  const one = (x: number, y: number) => {
    const i = Math.floor(x), j = Math.floor(y), s = x - i, t = y - j, a = s * s * (3 - 2 * s), b = t * t * (3 - 2 * t), l = i & 255, r = (i + 1) & 255, up = (j & 255) << 8, low = ((j + 1) & 255) << 8;
    return (spots[up + l] * (1 - a) + spots[up + r] * a) * (1 - b) + (spots[low + l] * (1 - a) + spots[low + r] * a) * b;
  };
  return (x: number, y: number, wide: number) => one(x / wide, y / wide) * 0.5 + one((x * 0.8 - y * 0.6) / wide / 0.47 + 71, (x * 0.6 + y * 0.8) / wide / 0.47) * 0.3 + one(y / wide / 0.21 + 133, x / wide / 0.21) * 0.2;
}
/** The same rule, worked out only at every few pixels and evenly in between. That is enough for what changes slowly, and many times quicker. */
function coarse(rule: Rule, step: number, size = SIZE): Rule {
  const n = size / step + 1, at = new Float32Array(n * n);
  for (let j = 0, i = 0; j < n; j++) for (let k = 0; k < n; k++, i++) at[i] = rule(k * step, j * step);
  return (x, y) => { const k = Math.floor(x / step), i = Math.floor(y / step) * n + k, a = x / step - k, b = (y % step) / step; return (at[i] * (1 - a) + at[i + 1] * a) * (1 - b) + (at[i + n] * (1 - a) + at[i + n + 1] * a) * b; };
}

/** Fills three pictures from a rule that writes for each pixel its color, its roughness from 0 to 1 and its height in meters. `across` is how many meters a picture is wide. */
function picturesOf(rule: (x: number, y: number, to: Float32Array) => void, across: number, size = SIZE) {
  const color = new Uint8Array(size * size * 4).fill(255), rough = new Uint8Array(size * size * 4).fill(255), turned = new Uint8Array(size * size * 4).fill(255), up = new Float32Array(size * size), slope = size / across / 2, to = new Float32Array(5);
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) { rule(x, y, to); color[i * 4] = Math.min(255, to[0]); color[i * 4 + 1] = Math.min(255, to[1]); color[i * 4 + 2] = Math.min(255, to[2]); rough[i * 4 + 1] = Math.min(1, to[3]) * 255; up[i] = to[4]; }
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    const a = (up[x ? i - 1 : i] - up[x < size - 1 ? i + 1 : i]) * slope, b = (up[y ? i - size : i] - up[y < size - 1 ? i + size : i]) * slope, half = 127.5 / Math.sqrt(a * a + b * b + 1);
    turned[i * 4] = a * half + 127.5; turned[i * 4 + 1] = b * half + 127.5; turned[i * 4 + 2] = half + 127.5;
  }
  const [map, roughnessMap, normalMap] = [color, rough, turned].map((data) => Object.assign(new THREE.DataTexture(data, size, size), { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true }));
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, roughnessMap, normalMap };
}

/** Builds the stone. Its plate looks up, and its writing is read from the front, which is toward +z. */
export function stoneAlone(what: Inscription, { begins, brass, patina }: { begins: string; brass: string; patina: number }): THREE.Group {
  const seed = seedOf(what.name.join()), clouds = cloudsOf(seed), { data } = platesOf([what], begins, SIZE), [r, g, b] = new THREE.Color().setStyle(brass, THREE.LinearSRGBColorSpace).toArray().map((v) => v * 255), from = wornFrom(patina), { smoothstep } = THREE.MathUtils;
  // The same look as on the map, in `stoneFragment`: spots that tarnished, with ragged edges, and scratches in two directions, long, thin and never quite straight.
  const cloud = coarse((x, y) => clouds(x + 90 * clouds(x + 900, y, 180) + 26 * clouds(x, y + 900, 43), y + 90 * clouds(x, y + 1900, 180) + 26 * clouds(x + 1900, y, 43), 320), 4), fleck = coarse((x, y) => clouds(x + 5000, y, 54), 2), sway = coarse((x, y) => 14 * clouds(x, y, 260), 4), bump = coarse((x, y) => clouds(x, y, 210), 4);
  const ways = [0, 1].map((i) => { const a = seed * 0.37 + i * 1.3; return [Math.cos(a), Math.sin(a), i] as const; });
  const scratch: Rule = (x, y) => { const aside = sway(x, y); let much = 0; for (const [c, s, i] of ways) { const u = x * c + y * s, v = y * c - x * s + aside, thin = clouds(u / 90 + i * 400, v / 3.2, 1); if (thin > 0.7) much += smoothstep(thin, 0.70, 0.86) * smoothstep(clouds(u + 900 * i, v, 130), 0.42, 0.62); } return much; };
  const plate = new THREE.Mesh(plateShape(what), new THREE.MeshStandardMaterial({
    metalness: 1,
    ...picturesOf((x, y, to) => {
      const metal = data[y * SIZE + x], spot = fleck(x, y), speck = clouds(x, y + 5000, 12), edge = 1 - smoothstep(Math.min(x, y, SIZE - 1 - x, SIZE - 1 - y) - 16 * spot, 4, 50), worn = Math.max(edge * 0.9, smoothstep(cloud(x, y) + (spot - 0.5) * 0.3 + (speck - 0.5) * 0.12, from - 0.17, from + 0.15));
      const ink = 1 - smoothstep(metal / 255, 0.24, EVEN / 255 - 0.02), line = scratch(x, y), light = (0.88 + 0.36 * worn) * (0.86 + 0.20 * spot + 0.08 * speck) * (1 - 0.9 * ink) + 0.1 * line;
      to[0] = r * light; to[1] = g * light * (0.93 + 0.07 * worn); to[2] = b * light * (0.86 + 0.14 * worn); to[3] = 0.50 - 0.20 * worn + 0.10 * (spot - 0.5) + 0.4 * ink; to[4] = (metal / EVEN) * DEEP + bump(x, y) * 0.00028 + spot * 0.00002 - line * 0.000012;
    }, PLATE),
  }));
  const lump = coarse((x, y) => clouds(x + 3000, y, 70), 4, 512), cube = PLATE - 0.0015, body = new THREE.Mesh(new RoundedBoxGeometry(cube, cube, cube, 4, 0.004), new THREE.MeshStandardMaterial({
    ...picturesOf((x, y, to) => {
      const grain = clouds(x, y, 9), broad = lump(x, y), hole = smoothstep(clouds(x, y + 7000, 26), 0.70, 0.78), v = (150 + 26 * (broad - 0.5) + 60 * (grain - 0.5)) * (1 - 0.35 * hole);
      to[0] = v; to[1] = v * 0.985; to[2] = v * 0.95; to[3] = 0.95; to[4] = grain * 0.00025 + broad * 0.0005 - hole * 0.0008;
    }, PLATE, 512),
  }));
  body.position.y = cube / 2;
  plate.position.y = cube + 0.0015;
  return new THREE.Group().add(body, plate);
}
