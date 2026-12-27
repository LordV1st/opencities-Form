import * as THREE from "three";
import type { Field } from "./field-shapes.ts";

export type Edges = ReturnType<typeof edgesOf>;
/** How far from an edge the map of edges counts, in meters. Farther inside, it doesn't matter. */
export const INSIDE = 25.5;

/** The square of each distance that a spot can have, in meters. Most spots around an edge know a nearer one, and then nobody has to take a root. */
const SQUARES = Float64Array.from({ length: 256 }, (_, tenths) => (tenths / 10) ** 2);

/**
 * How far every spot is from the nearest edge of a field, as a picture that the shader reads: 10 for each meter.
 * With it, tractors turn at the end of a field and drive once around it. Inside a field, no edge of another one can be nearer than its own.
 */
export function edgesOf(fields: Field[], reach: number, small: boolean) {
  const cell = small ? 4.5 : 3, across = Math.ceil((2 * reach) / cell), far = new Uint8Array(across * across).fill(255), rest = () => new Promise<void>((r) => setTimeout(r));
  const texture = new THREE.DataTexture(far, across, across, THREE.RedFormat, THREE.UnsignedByteType);
  texture.minFilter = texture.magFilter = THREE.LinearFilter; texture.unpackAlignment = 1; texture.needsUpdate = true;
  /** Notes the distance to an edge, for the spots around it. */
  const draw = (ax: number, az: number, bx: number, bz: number) => {
    const dx = bx - ax, dz = bz - az, long = dx * dx + dz * dz || 1, to = (v: number) => Math.min(across - 1, Math.max(0, Math.round((v + reach) / cell - 0.5)));
    const west = Math.min(ax, bx) - INSIDE, east = Math.max(ax, bx) + INSIDE, z0 = to(Math.min(az, bz) - INSIDE), z1 = to(Math.max(az, bz) + INSIDE);
    // In each row, only the spots beside the line can be near it.
    const lean = dz ? dx / dz : 0, wide = dz ? (INSIDE * Math.sqrt(long)) / Math.abs(dz) : Infinity;
    for (let j = z0; j <= z1; j++) {
      const z = (j + 0.5) * cell - reach - az, row = j * across, middle = ax + z * lean, x1 = to(Math.min(east, middle + wide));
      for (let i = to(Math.max(west, middle - wide)); i <= x1; i++) {
        const x = (i + 0.5) * cell - reach - ax, along = (x * dx + z * dz) / long, t = along < 0 ? 0 : along > 1 ? 1 : along, u = x - dx * t, v = z - dz * t, off = u * u + v * v;
        if (off < SQUARES[far[row + i]]) far[row + i] = Math.sqrt(off) * 10;
      }
    }
  };
  return {
    texture,
    /** Meters from the center to the edge of the picture. */
    half: (across * cell) / 2,
    /** Draws all edges, a few at a time so that the page stays quick. `gone` says when to stop. */
    async ready(gone: () => boolean) {
      let since = performance.now();
      for (const f of fields) {
        for (const ring of f.rings) for (let i = 0; i < ring.length; i++) {
          const [x, z] = ring[i], [a, b] = ring[(i + 1) % ring.length];
          draw(x, z, a, b);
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
