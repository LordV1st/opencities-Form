import { type Deck, type Ground, groundOf, type Hills } from "./hills.ts";
import type { SmallHeights } from "./heights.ts";
import { compactOf } from "./corners.ts";
import { type House, housesOn, piecesOn, type Plain, plainOn, type Real, type Town } from "./houses.ts";
import { type PackedRows, unpackRows, withHeights } from "./pack.ts";
import { type Box, groundShapes } from "./relief-patches.ts";
import { gridOf, type ReliefFile, reliefNow, settle } from "./relief.ts";
import type { Rows } from "./squares.ts";
import { terrainGrid } from "./terrain.ts";
import { mirroredTrees, waterPieces } from "./water-pieces.ts";
import { wavePicture } from "./water-waves.ts";
import { dug, type Lake, mended, readWater, sentWater, type WaterFile } from "./water-shapes.ts";

/** What the helper has to know about a map. Everything it makes later stands on this ground. */
export type Site = Omit<Town, "ground"> & { hills: Hills; /** The heights of `hills`, where they are still packed. */ heights?: SmallHeights; relief: ReliefFile; water: WaterFile | null; decks: Deck[]; /** On a phone. */ small: boolean };

const shapesOf = (houses: House[]) => houses.map(({ make }) => compactOf(make()));

/** What the page's helper can do. Each job gives the same numbers as the page would get by itself, because both call the same code. A job must not touch the page, and what it gives has to pass through `packed`, which moves its lists. So it never gives away a list that a later job reads. */
export function workshop() {
  let town: Town, lakes: Lake[] = [], shapes: ReturnType<typeof groundShapes>, water: ReturnType<typeof waterPieces>;
  /** Squares whose small pieces are still to come. */
  const open = new Map<string, Rows>();
  const read = (text: string) => unpackRows(JSON.parse(text) as PackedRows);
  return {
    /** Works out the ground with its finer heights and the beds of its streams. It comes before every other job. */
    land({ hills: sent, heights, relief: file, water: lines, decks, small, ...rest }: Site) {
      const rough = withHeights(sent, heights), relief = reliefNow(lines ? mended(rough, lines) : rough, file);
      if (!relief) throw new Error("The finer heights were made for other ground.");
      settle(decks, relief.ground);
      const hills = { ...rough, relief }, land = groundOf(hills), all = lines && readWater(lines, land), ground: Ground = all ? dug(land, all) : land, { half, across, up, cuts, first, fine, per } = relief;
      town = { ...rest, ground };
      lakes = all?.lakes ?? [];
      shapes = groundShapes(relief, terrainGrid(hills, up), relief.ground);
      water = all ? waterPieces({ water: all, land, ground, grid: gridOf(hills), decks, small }) : [];
      return { relief: { half, across, per, up: up.slice(), cuts: cuts.slice(), first: first.slice(), fine: fine.slice() }, water: all && sentWater(all), squares: water.map(({ x, z, size, reach }) => ({ x, z, size, reach })) };
    },
    /** All of the ground, as it is first shown. */
    laid: () => shapes.all(),
    /** A patch of ground with every height. */
    patch: (at: Box) => shapes.shape(at, true),
    /** Patches that are drawn as one piece, with the ground's own squares. */
    piece: (all: Box[]) => shapes.piece(all),
    /** A piece of the water. */
    water: (nth: number) => water[nth].make(),
    /** The picture of the waves. */
    waves: () => wavePicture(),
    /** The trees that the water mirrors, out of all trees. */
    mirrored: (trees: Int16Array) => mirroredTrees(lakes, town.ground, trees),
    /** The houses of a square, from its file. */
    square(key: string, text: string) { const rows = read(text); if (rows.s) open.set(key, rows); return shapesOf(housesOn(rows, town)); },
    /** The small pieces of a square, once `square` has read the rest of it. */
    small(key: string, text: string) { const rows = open.get(key)!; open.delete(key); return shapesOf(piecesOn(rows, read(text), town)); },
    /** The ordinary houses of a square with the real windows of this file, or with the guessed ones. */
    windows(rows: Plain, text?: string) { const real = text === undefined ? undefined : JSON.parse(text) as Real; return shapesOf(plainOn(rows, town, () => real)); },
  };
}
export type Jobs = ReturnType<typeof workshop>;
/** Jobs that wait for all others. What people look at right now comes before the rest of the city. */
export const LATER = new Set<keyof Jobs>(["square", "small", "windows"]);
