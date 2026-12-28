// Cuts old maps and photos of a place into the same tiles as its sharp ground, so the viewer can show the land as it was.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { packTiles, SHARP_LEVELS, SHARP_TILE } from "../engine/sharp-format.mjs";
import { METERS } from "./geo.mjs";
import { getBytes } from "./net.mjs";
import { FINE_PIECE, groundOf, inTurn, save } from "./sharp-ground.mjs";

const [, MIDDLE, WIDE] = SHARP_LEVELS;
/** Pixels along one side of a downloaded photo of the wide level, and how wide that is in meters. */
const SHEET = 2048, SHEET_WIDE = SHEET * WIDE.size;
/** Old maps of North Rhine-Westphalia. They are drawn in lines that are one pixel wide, so they come twice as fine, and then get smooth edges. */
export const MAPS = { uraufnahme: { layer: ["wms_nw_uraufnahme", "nw_uraufnahme_rw"] }, /** This one is in black and white. */ neuaufnahme: { layer: ["wms_nw_neuaufnahme", "nw_neuaufnahme"], plain: true } };
/** The color of land that nobody photographed that year, like old paper. */
const PAPER = [226, 217, 197];
/** A map in black on white looks as if it were printed on this. */
const SHEET_COLOR = [243, 235, 217];
/** From this brightness on, a pixel may be the white that the server sends for what has no picture. Fields and roofs in the sun are as white, so only a hole of at least this many blocks counts. A block is 25.6 m wide. */
const WHITE = 249, BLOCK = 16, HOLE = 60;

/** The address of one picture. `x` and `z` are its northwest corner in meters east and south of the center. */
const addressOf = ([lat, lon], [service, layer], x, z, wide, px) => {
  const kx = METERS * Math.cos((lat * Math.PI) / 180), box = [lat - (z + wide) / METERS, lon + x / kx, lat - z / METERS, lon + (x + wide) / kx].map((n) => n.toFixed(9));
  return `https://www.wms.nrw.de/geobasis/${service}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${layer}&STYLES=&CRS=EPSG:4326&BBOX=${box}&WIDTH=${px}&HEIGHT=${px}&FORMAT=image/jpeg`;
};
const whole = (b) => b[0] === 0xff && b[1] === 0xd8 && b.at(-2) === 0xff && b.at(-1) === 0xd9;

const isWhite = (data, i) => data[i] >= WHITE && data[i + 1] >= WHITE && data[i + 2] >= WHITE;
/** Finds what a flight left out. `blank` says for each block of the whole square, row by row, whether it is white all over. What it gives keeps only the large holes, and the blocks right beside them, whose pixels may be white too. */
export function holesIn(blank, across) {
  const holes = new Uint8Array(blank.length), seen = new Uint8Array(blank.length);
  const around = (i) => { const x = i % across, z = Math.floor(i / across), out = []; for (let b = Math.max(0, z - 1); b <= Math.min(across - 1, z + 1); b++) for (let a = Math.max(0, x - 1); a <= Math.min(across - 1, x + 1); a++) out.push(b * across + a); return out; };
  for (let first = 0; first < blank.length; first++) {
    if (!blank[first] || seen[first]) continue;
    const all = [first];
    seen[first] = 1;
    for (const i of all) for (const n of around(i)) if (blank[n] && !seen[n]) { seen[n] = 1; all.push(n); }
    if (all.length >= HOLE) for (const i of all) for (const n of around(i)) holes[n] = 1;
  }
  return holes;
}
/** Lays `fill` where a photo has a hole, and paper where that has one too. Both are RGB pixels of the same square, and `hole` and `bare` say whether the block at a pixel belongs to a hole in the one or the other. Answers how much of it stays empty, from 0 to 1. */
export function patched(data, side, hole, fill, bare) {
  let left = 0;
  for (let y = 0, i = 0; y < side; y++) for (let x = 0; x < side; x++, i += 3) {
    if (!isWhite(data, i) || !hole(x, y)) continue;
    const open = !fill || (isWhite(fill, i) && bare(x, y));
    for (let c = 0; c < 3; c++) data[i + c] = open ? PAPER[c] : fill[i + c];
    if (open) left++;
  }
  return left / (side * side);
}
/** The server turns each picture of a scanned map a little, and leaves a thin white wedge along its edges. The rows beside it close that. The paper of an old map is never this white. */
export function trimmed(data, side) {
  const EDGE = 24, PALE = 225, /** The first rows beside the wedge are pale from it. */ BESIDE = 2, at = (x, y) => (y * side + x) * 3;
  for (let along = 0; along < side; along++) for (const spot of [(d) => at(along, d), (d) => at(along, side - 1 - d), (d) => at(d, along), (d) => at(side - 1 - d, along)]) {
    let deep = 0;
    for (let d = 0; d < EDGE; d++) { const i = spot(d); if (data[i] >= PALE && data[i + 1] >= PALE && data[i + 2] >= PALE) deep = d + 1 + BESIDE; }
    for (let d = 0; d < deep; d++) data.copyWithin(spot(d), spot(2 * deep - d), spot(2 * deep - d) + 3);
  }
  return data;
}

const raw = (side) => ({ raw: { width: side, height: side, channels: 3 } });

/**
 * Makes the tiles of every year in `past-years.json`, in `.cache/past/`, because they are too large for the repository.
 * `from` is a folder with pictures that you have already, as the state sends them: `<year>/fern_<x>_<z>.jpg` for the wide level and `<year>/nah_<x>_<z>.jpg` for the middle one. The others are downloaded.
 * The middle level covers only the squares where the sharp ground has its finest photos, which is where people live. `reach` cuts a wider square than the map has now.
 */
export async function addPast(folder, say, { from, reach } = {}) {
  const read = (name) => JSON.parse(readFileSync(join(folder, name), "utf8")), { center, reach: own } = read("place.json"), { years } = read("past-years.json"), codes = folder.split("/").slice(-2);
  // A folder that has close pictures already says which squares it covers.
  const known = from ? years.flatMap(({ id }) => (existsSync(join(from, id)) ? readdirSync(join(from, id)) : [])).flatMap((n) => n.match(/^nah_(-?\d+_-?\d+)\.jpg$/)?.[1] ?? []) : [];
  const near = [...new Set(known.length ? known : groundOf(codes).names.filter((n) => n.startsWith("0_")).map((n) => n.slice(2)))];
  const half = Math.ceil((reach ?? own) / SHEET_WIDE), sheets = Array.from({ length: (2 * half) ** 2 }, (_, i) => [(i % (2 * half)) - half, Math.floor(i / (2 * half)) - half]);
  const blocks = (2 * half * SHEET) / BLOCK, files = new Map();
  /** One picture as RGB pixels. `x` and `z` are its northwest corner, `wide` is its width in meters and `side` in pixels. */
  const get = async (year, layer, name, x, z, wide, side) => {
    const file = from && join(from, String(year), `${name}.jpg`), photo = file && existsSync(file) ? readFileSync(file) : await getBytes(addressOf(center, layer, x, z, wide, side), { whole });
    return sharp(photo).removeAlpha().toColourspace("srgb").raw().toBuffer();
  };
  const flight = (year, ...spot) => get(year, ["wms_nw_hist_dop", `nw_hist_dop_${year}`], ...spot);
  /** What a flight left out of the whole square, block by block. */
  const holesOf = async (year) => {
    const blank = new Uint8Array(blocks * blocks).fill(1), per = SHEET / BLOCK;
    await inTurn(sheets, 4, async ([x, z]) => {
      const data = await flight(year, `fern_${x}_${z}`, x * SHEET_WIDE, z * SHEET_WIDE, SHEET_WIDE, SHEET), first = (z + half) * per * blocks + (x + half) * per;
      for (let v = 0, i = 0; v < SHEET; v++) for (let u = 0; u < SHEET; u++, i += 3) if (!isWhite(data, i)) blank[first + Math.floor(v / BLOCK) * blocks + Math.floor(u / BLOCK)] = 0;
    });
    return holesIn(blank, blocks);
  };
  for (const { id, map, fill } of years) {
    const holes = map ? null : await holesOf(id), spare = fill ? await holesOf(fill) : null, before = files.size;
    /** One picture of a year without holes, as pixels, and how much of it is still empty. */
    const picture = async (...spot) => {
      const [name, x, z, wide, side] = spot;
      if (map) {
        // Smaller only after the edges are closed, or they leave a pale line.
        const { layer, plain } = MAPS[map], fine = 2 * side, scan = await get(id, layer, name, x, z, wide, fine), small = sharp(plain ? scan : trimmed(scan, fine), raw(fine)).resize(side, side, { kernel: "lanczos3" });
        return { data: await (plain ? small.linear(SHEET_COLOR.map((c) => c / 255), [0, 0, 0]) : small).raw().toBuffer(), empty: 0 };
      }
      const data = await flight(id, ...spot), block = WIDE.size * BLOCK, step = wide / side / block, column = x / block + blocks / 2, row = z / block + blocks / 2;
      const within = (grid) => (u, v) => grid[Math.floor(row + v * step) * blocks + Math.floor(column + u * step)];
      return { data, empty: holes.includes(1) ? patched(data, side, within(holes), spare && (await flight(fill, ...spot)), spare && within(spare)) : 0 };
    };
    const tile = (data, side, left, top) => sharp(data, raw(side)).extract({ left, top, width: SHARP_TILE, height: SHARP_TILE }).webp({ quality: 58, effort: 5, smartSubsample: true }).toBuffer();
    const small = SHEET / 4, all = [];
    let covered = 0;
    await inTurn(sheets, 4, async ([x, z]) => {
      const { data, empty } = await picture(`fern_${x}_${z}`, x * SHEET_WIDE, z * SHEET_WIDE, SHEET_WIDE, SHEET), per = SHEET / SHARP_TILE / WIDE.across;
      covered += (1 - empty) / sheets.length;
      all.push({ input: await sharp(data, raw(SHEET)).resize(small, small).png().toBuffer(), left: (x + half) * small, top: (z + half) * small });
      // Where nobody took a photo, the picture of the whole map says enough.
      if (empty > 0.999) return;
      for (let b = 0; b < per; b++) for (let a = 0; a < per; a++) files.set(`${id}/2_${x * per + a}_${z * per + b}`, packTiles(await Promise.all(Array.from({ length: WIDE.across ** 2 }, (_, i) => tile(data, SHEET, (a * WIDE.across + (i % WIDE.across)) * SHARP_TILE, (b * WIDE.across + Math.floor(i / WIDE.across)) * SHARP_TILE)))));
    });
    const close = new Map(), { across } = MIDDLE;
    if (!map) await inTurn(near, 4, async (name) => {
      const [x, z] = name.split("_").map(Number), { data, empty } = await picture(`nah_${name}`, x * FINE_PIECE, z * FINE_PIECE, FINE_PIECE, SHARP_TILE), left = Math.floor(x / across), top = Math.floor(z / across), key = `${id}/1_${left}_${top}`;
      if (empty > 0.5) return;
      if (!close.has(key)) close.set(key, Array(across ** 2).fill(null));
      close.get(key)[(z - top * across) * across + x - left * across] = await tile(data, SHARP_TILE, 0, 0);
    });
    for (const [key, tiles] of close) files.set(key, packTiles(tiles));
    const names = [...files.keys()].slice(before), size = names.reduce((n, name) => n + files.get(name).length, 0) / 1024 ** 2, side = small * 2 * half;
    const sheet = await sharp({ create: { width: side, height: side, channels: 3, background: "#fff" } }).composite(all).removeAlpha().raw().toBuffer();
    for (const [name, px, quality] of [["whole", 2048, 66], ["whole-small", 1024, 62]]) files.set(`${id}/${name}.webp`, await sharp(sheet, raw(side)).resize(px).webp({ quality, effort: 5 }).toBuffer());
    files.set(`${id}/index.json`, JSON.stringify({ files: names.map((n) => n.slice(id.length + 1)).sort() }));
    say(`${id}: ${names.length} files, ${size.toFixed(1)} MB, ${Math.round(covered * 100)} percent of the square`);
  }
  say(`${years.length} years are in ${save("past", files, codes, { years: years.map((y) => y.id), reach: half * SHEET_WIDE })}`);
}
