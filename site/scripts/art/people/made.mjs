// Reads what people.py made, for the scripts that pack it.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const PEOPLE = join(process.env.PEOPLE ?? "/tmp/people-made", "made");
/** The lists of one shape, as people.py writes them: where each corner is, which way it looks, its spot on the picture, and the joints that hold it. */
export const LISTS = [[Int16Array, 4], [Int8Array, 4], [Uint16Array, 2], [Uint8Array, 4], [Uint8Array, 4]];

/** A figure as the viewer knows it, and the lists and the index of each of its shapes. */
export function read(name, made = PEOPLE) {
  const { shapes, ...figure } = JSON.parse(readFileSync(join(made, `${name}.json`), "utf8")), file = readFileSync(join(made, `${name}.bin`));
  let at = 0;
  const take = (List, n) => { const long = n * List.BYTES_PER_ELEMENT, list = new List(file.buffer.slice(file.byteOffset + at, file.byteOffset + at + long)); at += long; return list; };
  return { figure: { ...figure, shapes }, shapes: shapes.map(([corners, count]) => ({ corners, lists: LISTS.map(([List, wide]) => take(List, corners * wide)), index: take(Uint16Array, count) })) };
}
/** Its skin and clothes as a WebP picture, so many pixels wide. */
export const sheet = (name, side, quality) => sharp(join(PEOPLE, `${name}.png`)).resize(side, side).webp({ quality, alphaQuality: 60, effort: 6, exact: true }).toBuffer();
