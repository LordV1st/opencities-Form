import type { SceneData } from "./build.ts";
import { numbersOf, packHeights, type SmallHeights, unpackHeights, writable, written } from "./heights.ts";
import type { Hills } from "./hills.ts";
import type { Rows, Spot } from "./squares.ts";

/** Lists of outlines and lines, and how many numbers each row has before its first corner. */
const LISTS = { green: 0, fields: 1, water: 0, roads: 1 } as const;
type Name = keyof typeof LISTS;
/** A map whose corners in these lists are written as changes from the one before. `heights` are those of its ground, where they are written smaller too. */
export type Packed<T> = T & { packed?: Name[]; heights?: SmallHeights };

const walk = (rows: number[][], from: number, back: boolean) => {
  let x = 0, y = 0;
  return rows.map((row) => {
    const out = row.slice();
    for (let i = from; i + 1 < row.length; i += 2) {
      if (back) { x = out[i] += x; y = out[i + 1] += y; } else { out[i] -= x; out[i + 1] -= y; x = row[i]; y = row[i + 1]; }
    }
    return out;
  });
};

/** Writes corners as changes from the one before, across the whole list. The numbers are the same after unpacking, and compress to about half. A list with anything but whole numbers stays as it is. `ground` writes the heights of the ground smaller as well. Pages with an older viewer can't read those, so only a place that needs it asks for it. */
export function pack<T extends Partial<Pick<SceneData, Name | "hills">>>(data: T, ground = false): Packed<T> {
  const out: Packed<T> = { ...data }, done: Name[] = [];
  for (const name of Object.keys(LISTS) as Name[]) {
    const rows = data[name] as number[][] | undefined, from = LISTS[name];
    if (!rows?.length || !rows.every((r) => (r.length - from) % 2 === 0 && r.slice(from).every(Number.isSafeInteger))) continue;
    (out as Record<Name, unknown>)[name] = walk(rows, from, false);
    done.push(name);
  }
  if (done.length) out.packed = done;
  const { hills } = data, heights = ground && done.length && hills && writable(hills.fine?.steps ?? []) ? packHeights(hills.steps, hills.across) : null;
  if (hills && heights) Object.assign(out, { hills: { ...hills, steps: [], ...(hills.fine && { fine: { ...hills.fine, steps: [] } }) }, heights: { ...heights, ...(hills.fine && { finer: written(hills.fine.steps) }) } });
  return out;
}

/** The ground with the heights that `pack` wrote apart from it. */
export const withHeights = (hills: Hills, heights?: SmallHeights): Hills => (heights ? { ...hills, steps: unpackHeights(heights, hills.across), ...(hills.fine && { fine: { ...hills.fine, steps: Array.from(numbersOf(heights.finer ?? "")) } }) } : hills);

/** The map as it was before `pack`. With `later`, the heights of its ground stay as they were written, for whoever calls `withHeights`. */
export function unpack<T extends Partial<Pick<SceneData, Name | "hills">>>(data: Packed<T>, later = false): Packed<T> {
  if (!data?.packed) return data;
  const { packed, heights, ...rest } = data, out = rest as unknown as Packed<T>;
  if (later) out.heights = heights; else if (out.hills) out.hills = withHeights(out.hills, heights);
  for (const name of packed) if (name in LISTS) (out as Record<Name, unknown>)[name] = walk(data[name] as number[][], LISTS[name], true);
  return out;
}

/** A square whose outlines, and the corners of its landmarks' triangles, are written as changes from the one before. `packed` says which of its lists are. */
export type PackedRows = Rows & { packed?: ("b" | "t" | "m" | "p")[] };
/** How many numbers a building and a pitched roof have before their first corner. */
const OUTLINES = { b: 3, t: 10 } as const;
type Outlines = Record<"b" | "t", number[][]>;

/** Where the corners of a detailed house's section begin. They are written in whole hundredths of half a meter, which is as fine as the map has them. */
const SECTION = 10, FINE = 100;
const whole = (v: unknown) => typeof v === "number" && Math.round(v * FINE) / FINE === v;

/** Writes one square in about two thirds of the space. */
export function packRows(rows: Rows): PackedRows {
  const out: PackedRows = { ...rows }, done: NonNullable<PackedRows["packed"]> = [];
  for (const name of ["b", "t"] as const) {
    const list = (rows as unknown as Outlines)[name], from = OUTLINES[name];
    if (!list.length || !list.every((r) => r.slice(from).every(Number.isSafeInteger))) continue;
    (out as unknown as Outlines)[name] = walk(list, from, false);
    done.push(name);
  }
  if (rows.m?.length && rows.m.every(([, m]) => m.faces.every(([, , ...c]) => c.every(Number.isSafeInteger)))) {
    out.m = rows.m.map(([index, m]) => {
      let last = 0;
      return [index, { ...m, faces: m.faces.map(([color, kind, ...c]) => [color, kind, ...c.map((v) => { const step = v - last; last = v; return step; })]) as typeof m.faces }];
    });
    done.push("m");
  }
  if (rows.p.length && rows.p.every((r) => (r.length - SECTION) % 2 === 0 && r.slice(SECTION).every(whole))) {
    out.p = walk((rows.p as unknown as number[][]).map((r) => r.map((v, i) => (i < SECTION ? v : Math.round(v * FINE)))), SECTION, false) as unknown as Rows["p"];
    done.push("p");
  }
  if (done.length) out.packed = done;
  return out;
}

/** The square as it was before `packRows`. It changes the list it was given, which is quicker than a copy. */
export function unpackRows(rows: PackedRows): Rows {
  if (!rows?.packed) return rows;
  for (const name of rows.packed) {
    if (name === "m") for (const [, m] of rows.m ?? []) {
      let last = 0;
      for (const face of m.faces as unknown as number[][]) for (let i = 2; i < face.length; i++) last = face[i] += last;
    } else if (name === "p") {
      let x = 0, y = 0;
      for (const row of rows.p as unknown as number[][]) for (let i = SECTION; i + 1 < row.length; i += 2) { row[i] = (x += row[i]) / FINE; row[i + 1] = (y += row[i + 1]) / FINE; }
    } else if (name in OUTLINES) {
      let x = 0, y = 0;
      for (const row of (rows as unknown as Outlines)[name]) for (let i = OUTLINES[name]; i + 1 < row.length; i += 2) { x = row[i] += x; y = row[i + 1] += y; }
    }
  }
  delete rows.packed;
  return rows;
}

/** Reads squares by name, each from its smaller file where it has one. `get` learns the name of the file and of the square. */
export function squaresFrom(spots: Spot[], get: (file: string, key: string) => Promise<PackedRows>) {
  const small = new Map(spots.flatMap((s) => (s.tight ? [[s.key, `${s.key}-tight`]] : s.packed ? [[s.key, `${s.key}-packed`]] : [])));
  return (key: string): Promise<Rows> => get(small.get(key) ?? key, key).then(unpackRows);
}
