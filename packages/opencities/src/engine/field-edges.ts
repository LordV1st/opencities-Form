import * as THREE from "three";
import type { Field } from "./field-shapes.ts";

export type Edges = ReturnType<typeof edgesOf>;
/** How far from an edge the map of edges counts, in meters. Farther inside, it doesn't matter. */
export const INSIDE = 25.5;

/**
 * How far every spot is from the nearest edge of a field, as a picture that the shader reads: 10 for each meter.
 * With it, tractors turn at the end of a field and drive once around it. Inside a field, no edge of another one can be nearer than its own.
 */
export function edgesOf(fields: Field[], reach: number, small: boolean) {
  const cell = small ? 4.5 : 3, across = Math.ceil((2 * reach) / cell), far = new Uint8Array(across * across).fill(255), rest = () => new Promise<void>((r) => setTimeout(r));
  const texture = new THREE.DataTexture(far, across, across, THREE.RedFormat, THREE.UnsignedByteType);
  texture.minFilter = texture.magFilter = THREE.LinearFilter; texture.unpackAlignment = 1; texture.needsUpdate = true;
  /** Notes the distance to a short part of an edge, for the spots around it. */
  const draw = (ax: number, az: number, bx: number, bz: number) => {
    const dx = bx - ax, dz = bz - az, long = dx * dx + dz * dz || 1, to = (v: number) => Math.min(across - 1, Math.max(0, Math.round((v + reach) / cell - 0.5)));
    const x0 = to(Math.min(ax, bx) - INSIDE), x1 = to(Math.max(ax, bx) + INSIDE), z0 = to(Math.min(az, bz) - INSIDE), z1 = to(Math.max(az, bz) + INSIDE);
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) {
      const x = (i + 0.5) * cell - reach - ax, z = (j + 0.5) * cell - reach - az, t = Math.min(1, Math.max(0, (x * dx + z * dz) / long)), u = x - dx * t, v = z - dz * t, off = Math.sqrt(u * u + v * v) * 10, k = j * across + i;
      if (off < far[k]) far[k] = off;
    }
  };
  return {
    texture, cell,
    /** Meters from the center to the edge of the picture. */
    half: (across * cell) / 2,
    /** The middle of the picture, which is a little off the map's when its cells don't fit exactly. */
    shift: (across * cell) / 2 - reach,
    /** Draws all edges, a few at a time so that the page stays quick. `gone` says when to stop. */
    async ready(gone: () => boolean) {
      let since = performance.now();
      for (const f of fields) {
        for (const ring of f.rings) for (let i = 0; i < ring.length; i++) {
          const [x, z] = ring[i], [a, b] = ring[(i + 1) % ring.length], parts = Math.ceil(Math.hypot(a - x, b - z) / 40);
          for (let k = 0; k < parts; k++) draw(x + ((a - x) * k) / parts, z + ((b - z) * k) / parts, x + ((a - x) * (k + 1)) / parts, z + ((b - z) * (k + 1)) / parts);
        }
        if (performance.now() - since > 6) { await rest(); if (gone()) return; since = performance.now(); }
      }
      texture.needsUpdate = true;
    },
    /** Meters to the nearest edge, as the shader sees it. */
    at(x: number, z: number) {
      const c = Math.min(across - 1.001, Math.max(0, (x + reach) / cell - 0.5)), r = Math.min(across - 1.001, Math.max(0, (z + reach) / cell - 0.5)), i = Math.floor(c), j = Math.floor(r), u = c - i, v = r - j, k = j * across + i;
      return ((far[k] * (1 - u) + far[k + 1] * u) * (1 - v) + (far[k + across] * (1 - u) + far[k + across + 1] * u) * v) / 10;
    },
    dispose() { texture.dispose(); },
  };
}
