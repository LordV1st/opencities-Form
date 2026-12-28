// How the sharp photos of the ground are cut and packed. The builder writes them and the viewer reads them.

/** Pixels along one side of a tile. */
export const SHARP_TILE = 512;
/** The levels: meters for each pixel, and how many tiles a file is wide. The finest has the photo's own detail and covers only where people live. */
export const SHARP_LEVELS = [{ size: 0.1, across: 4 }, { size: 0.4, across: 4 }, { size: 1.6, across: 2 }];
/** Where plants grow, from an infrared photo: meters for each pixel, pixels along one side of a tile, and how many tiles a file is wide. The files are those of level `level`, after its own tiles, because they cover the same ground. From `lawn` on, a pixel is green ground. */
export const GREEN = { size: 0.8, side: 256, across: 4, level: 1, lawn: 128 };
/** @typedef {{ size: number, across: number }} SharpLevel */
/** How much of a level's width fades into the coarser one at its edge. */
export const BLANK_EDGE = 0.06;

/**
 * The first tile of a window that is `wide` tiles across, with the spot near its middle. It stays where it was (`before`) until the spot is clearly past the next tile, so nothing loads twice at an edge.
 * @param {{ x: number, z: number }} at @param {{ size: number }} level @param {number} wide @param {{ x: number, z: number } | null} before
 */
export function tilesAround({ x, z }, { size }, wide, before = null) {
  const step = size * SHARP_TILE;
  /** @param {number} at @param {number | undefined} was */
  const first = (at, was) => {
    const exact = at / step - wide / 2;
    return was !== undefined && Math.abs(exact - was) < 0.65 ? was : Math.round(exact);
  };
  return { x: first(x, before?.x), z: first(z, before?.z) };
}

/** Where `n` stands in a row of `m` that starts again at its end. A window of tiles moves over the ground this way, and each tile keeps its place in the picture. @param {number} n @param {number} m */
export const wrap = (n, m) => ((n % m) + m) % m;

/** Several tiles in one file: how long each one is, and then all of them, row by row from the northwest. A tile of length 0 isn't there. @param {(Buffer | null)[]} tiles */
export function packTiles(tiles) {
  const head = Buffer.alloc(4 + tiles.length * 4);
  head.writeUInt32LE(tiles.length, 0);
  tiles.forEach((t, i) => head.writeUInt32LE(t?.length ?? 0, 4 + i * 4));
  return Buffer.concat([head, ...tiles.filter(Boolean)]);
}

/** @param {ArrayBuffer} buffer @returns {Blob[]} */
export function unpackTiles(buffer) {
  const view = new DataView(buffer), count = buffer.byteLength < 4 ? 0 : view.getUint32(0, true);
  if (!count || count > 1024 || buffer.byteLength < 4 + count * 4) throw new Error("Incomplete ground file");
  const out = [];
  let from = 4 + count * 4;
  for (let i = 0; i < count; i++) {
    const long = view.getUint32(4 + i * 4, true);
    if (from + long > buffer.byteLength) throw new Error("Incomplete ground file");
    out.push(new Blob([new Uint8Array(buffer, from, long)], { type: "image/webp" }));
    from += long;
  }
  return out;
}
