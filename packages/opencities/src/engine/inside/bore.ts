/** The record of one deep public borehole: `bore.json` of a place. Depths are in meters below the ground. */
export type Bore = {
  at: [lat: number, lon: number]; year: number; deep: number;
  /** Degrees Celsius at some depths. A straight line runs between them. */
  heat: [depth: number, degrees: number][];
  /** Where younger rock lies on older rock that was worn down before. */
  gap: number;
  /** How steeply the strata lie, in degrees. `gap` is there twice, first for the rock above it and then for the rock below. */
  dips: [depth: number, degrees: number][];
  /** The compass direction toward which they fall. */
  toward: number;
  /** From the top down: where it ends, the kind of rock (`lost` is where the core was lost), its color, the words of the record, and whether it lies in thin beds (1) or holds some coal (2). */
  layers: [to: number, kind: string, color: string, text: string, special?: 1 | 2][];
  /** Where the cabin stops at something to look at, from the top down. */
  finds: Stop[];
};
/** `facing` is the compass direction of what there is to see on the wall itself. What stands in a hollow is in the north. */
export type Stop = { at: number; items: Find[]; facing?: number };
/** A scan that stands in a hollow of the wall. `wide` is its longest side as it is shown, in meters, `turn` how it stands, in degrees around x, y and z, and `x` how far it is from the middle of the hollow. */
export type Find = { model: string; wide: number; turn?: [number, number, number]; x?: number };

/** Where the cabin is, in meters below the ground, whether it rides from stop to stop by itself, in which layer it is, from 0, how many degrees Celsius it has there, what stands in the wall in front of it, and everything in the wall that is in sight. */
export type Ride = { depth: number; riding: boolean; layer: number; degrees: number; finds: Find[]; seen: Find[] };
/** Up to how many meters away the wall around a stop is in sight. */
export const SEEN = 14;

/** How the scan of each kind of rock is used: how many times it goes around the shaft, how far its bumps reach, in meters, its mean brightness, and how much of its own color stays beside the color of the record. */
export const SCANS: Record<string, [around: number, bumps: number, mean: number, own: number]> = {
  soil: [8, 0.14, 0.086, 0.1], marl: [9, 0.16, 0.069, 0.12], beds: [9, 0.22, 0.11, 0.12], shale: [9, 0.16, 0.031, 0.25], massive: [8, 0.25, 0.158, 0.2],
};
/** The scan for a kind of rock. Where the core was lost, nobody knows the rock, and it looks like the one around it. */
export const kindOf = (kind: string) => (kind === "lost" ? "shale" : kind);
/** The files in `shaft/` that a record needs, each in two sizes. */
export const filesOf = ({ layers, finds }: Pick<Bore, "layers" | "finds">) => [
  "kit.glb", ...[...new Set(layers.map(([, kind]) => kindOf(kind)))].flatMap((kind) => ["color", "normal", "more"].map((what) => `rock-${kind}-${what}.webp`)), ...new Set(finds.flatMap(({ items }) => items.map(({ model }) => `find-${model}.glb`))),
].flatMap((name) => [name, name.replace(".", "-small.")]);

/** What a list of [depth, value] says at a depth. */
export function valueAt(list: [number, number][], depth: number) {
  const i = list.findIndex(([d]) => d >= depth), [b, y] = list[i < 0 ? list.length - 1 : i], [a, x] = list[Math.max(0, (i < 0 ? list.length : i) - 1)];
  return i <= 0 || b === a ? y : x + ((y - x) * (depth - a)) / (b - a);
}
/** The number of the layer at a depth, from 0. */
export const layerAt = ({ layers }: Pick<Bore, "layers">, depth: number) => { const i = layers.findIndex(([to]) => depth < to); return i < 0 ? layers.length - 1 : i; };
/** The stop where a cabin at this depth stands, or null on the way. */
export const stopAt = ({ finds }: Pick<Bore, "finds">, depth: number) => finds.find((s) => Math.abs(s.at - depth) < 0.6) ?? null;
/** Everything that a page hears about a cabin at a depth. */
export const rideAt = (bore: Bore, depth: number, riding: boolean): Ride => ({ depth, riding, layer: layerAt(bore, depth), degrees: valueAt(bore.heat, depth), finds: stopAt(bore, depth)?.items ?? [], seen: bore.finds.flatMap((s) => (Math.abs(s.at - depth) < SEEN ? s.items : [])) });
