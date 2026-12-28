// Cuts the sharpest open photos of a place into small tiles, which the viewer loads around the spot people look at.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import sharp from "sharp";
import { GREEN, packTiles, SHARP_LEVELS, SHARP_TILE, unpackTiles } from "../engine/sharp-format.mjs";
import { drawnIn } from "./drawn.mjs";
import { METERS } from "./geo.mjs";
import { paintRoads, photoKey, PHOTOS } from "./ground.mjs";
import { cacheDir, getBytes } from "./net.mjs";

const [FINE, MIDDLE] = SHARP_LEVELS, PIECE = FINE.across * SHARP_TILE;
/** How wide one piece of the fine and of the middle level is, in meters. */
export const FINE_PIECE = PIECE * FINE.size, MIDDLE_PIECE = PIECE * MIDDLE.size;
/** So many buildings in one fine piece make a village. Fewer are a farm, which the middle level shows well enough. */
const VILLAGE = 10;

/** Which pieces get the finest photos, as "x_y" counted east and north from the center: villages and towns, the parks inside them, and the landmarks with the ground around them. `spots` are in meters east and north. */
export function finePieces(scene, spots = []) {
  const homes = new Map(), put = (id, x, y) => { const k = `${Math.floor(x / 2 / FINE_PIECE)}_${Math.floor(y / 2 / FINE_PIECE)}`; (homes.get(k) ?? homes.set(k, new Set()).get(k)).add(id); };
  for (const b of scene.buildings) put(b[0], b[2], b[3]);
  for (const p of scene.parts ?? []) put(p[9], p[10], p[11]);
  let on = new Set([...homes].filter(([, ids]) => ids.size >= VILLAGE).map(([k]) => k));
  const beside = (k) => { const [x, y] = k.split("_").map(Number); let n = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if ((a || b) && on.has(`${x + a}_${y + b}`)) n++; return n; };
  on = new Set([...on].filter((k) => beside(k) >= 1));
  // A park or a square between houses belongs to the town.
  for (let round = 0; round < 3; round++) {
    const gaps = new Set([...on].flatMap((k) => { const [x, y] = k.split("_").map(Number); return [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => `${x + a}_${y + b}`)); }).filter((k) => !on.has(k) && beside(k) >= 5));
    if (!gaps.size) break;
    for (const k of gaps) on.add(k);
  }
  for (const [x, y] of spots) for (const a of [-110, 0, 110]) for (const b of [-110, 0, 110]) on.add(`${Math.floor((x + a) / FINE_PIECE)}_${Math.floor((y + b) / FINE_PIECE)}`);
  return on;
}

/** How much brighter a shadow in the photo gets, for red, green and blue. Measured on streets that lie half in the sun: shade is blue, because only the sky lights it, so red needs the most. This goes about half of the way to the sunlit side, and leaves it a little cool. */
const SHADE = [0.74, 0.42, 0.16];
const ease = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
/** Gives a photo the scene's afternoon light, and brightens the shadows of the hour it was taken. The scene casts its own shadows, from its own sun. */
export async function relight(photo, lift) {
  const { data, info } = await sharp(photo).removeAlpha().raw().toBuffer({ resolveWithObject: true }), { width, height } = info;
  // Shade is judged by a small area, so cobbles in the shade keep their pattern. It is dark and blue. Grass and soil in the sun can be as dark, but never blue.
  const around = await sharp(data, { raw: info }).resize(Math.ceil(width / 2), Math.ceil(height / 2), { fit: "fill", kernel: "linear" }).blur(1.2).resize(width, height, { fit: "fill", kernel: "linear" }).raw().toBuffer();
  const gain = [lift * 1.03, lift, lift * 0.95], plus = [4, 3, 0], dark = Array.from({ length: 256 }, (_, l) => ease((122 - l) / 46)), blue = Array.from({ length: 256 }, (_, k) => ease((k / 100 - 1.0) / 0.22));
  for (let k = 0; k < data.length; k += 3) {
    const r = around[k], g = around[k + 1], b = around[k + 2], shade = dark[Math.round(r * 0.3 + g * 0.59 + b * 0.11)] * blue[Math.min(255, Math.round((b * 100) / Math.max(1, r)))];
    for (let c = 0; c < 3; c++) { const v = data[k + c] * gain[c] * (1 + SHADE[c] * shade) + plus[c]; data[k + c] = v > 200 ? Math.min(255, 200 + (v - 200) * 0.62) : v; }
  }
  return sharp(data, { raw: info });
}

/** From how much more infrared than red light the ground counts as green, as a share of both, and how fast the picture tells the two apart. Paving and bare soil send back about as much of both, and grass far more infrared. Measured on Oelde's lawns, paths and roofs, in the sun and in the shade. */
const LEAFY = 0.06, STEEP = 900;
/** The tiles that tell where plants grow on one middle piece, from its infrared photo, which shows infrared as red and red as green. Unlike the colors of an ordinary photo, it tells a lawn in the shade from a street in the shade. */
export async function plantsOf(photo) {
  const { data, info } = await sharp(photo).removeAlpha().raw().toBuffer({ resolveWithObject: true }), { width, height } = info, plants = Buffer.alloc(width * height), side = GREEN.side * GREEN.across;
  for (let i = 0; i < plants.length; i++) { const far = data[i * 3], red = data[i * 3 + 1]; plants[i] = Math.min(255, Math.max(0, GREEN.lawn + ((far - red) / (far + red + 12) - LEAFY) * STEEP)); }
  // Single leaves and stones don't matter, and a smooth edge takes less room.
  const all = { raw: { width: side, height: side, channels: 1 } }, smooth = await sharp(plants, { raw: { width, height, channels: 1 } }).resize(side, side, { fit: "fill" }).blur(0.8).extractChannel(0).raw().toBuffer();
  return Promise.all(Array.from({ length: GREEN.across ** 2 }, (_, i) => sharp(smooth, all).extract({ left: (i % GREEN.across) * GREEN.side, top: Math.floor(i / GREEN.across) * GREEN.side, width: GREEN.side, height: GREEN.side }).webp({ quality: 40, effort: 5 }).toBuffer()));
}

/** Lays a better picture over a photo, clear wherever the photo should stay. Without one, the photo stays as it is. */
export const layOver = (photo, file) => (file && existsSync(file) ? photo.composite([{ input: file }]).removeAlpha() : photo);

/** Works through a list, a few at a time. */
export async function inTurn(list, many, work) {
  const left = [...list];
  await Promise.all(Array.from({ length: many }, async () => { for (let q; (q = left.shift()) !== undefined; ) await work(q); }));
}

/** The folder with a place's tiles of one kind, such as `ground`, or undefined without any. */
export const savedIn = (kind, codes) => { const into = join(cacheDir, kind, ...codes), made = existsSync(into) && readdirSync(into).find((n) => existsSync(join(into, n, "index.json"))); return made ? join(into, made) : undefined; };
/** Puts all of a place's files of one kind in a folder that is named after what is in them, because browsers keep them for a year. A name without an ending is a file of tiles. `index` is what `index.json` says about them. Answers the folder. */
export function save(kind, files, codes, index) {
  const names = [...files.keys()].sort(), hash = createHash("sha256");
  for (const n of names) hash.update(n).update(files.get(n));
  const made = hash.digest("hex").slice(0, 8), into = join(cacheDir, kind, ...codes), fresh = `${into}-new`;
  rmSync(fresh, { recursive: true, force: true });
  mkdirSync(join(fresh, made), { recursive: true });
  for (const n of names) { const to = join(fresh, made, n.includes(".") ? n : `${n}.bin`); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, files.get(n)); }
  writeFileSync(join(fresh, made, "index.json"), JSON.stringify(index));
  // All of it changes at once, so a place never has half of its ground.
  rmSync(into, { recursive: true, force: true });
  renameSync(fresh, into);
  return join(into, made);
}
/** `plants` says that the middle level's files tell where plants grow. */
const saveGround = (files, codes, plants) => save("ground", files, codes, { levels: SHARP_LEVELS, files: [...files.keys()].sort(), ...(plants && { plants }) });

/** The folder of a place's sharp ground and the names of its files. */
export function groundOf(codes) {
  const into = savedIn("ground", codes);
  if (!into) throw new Error(`There is no sharp ground in ${join(cacheDir, "ground", ...codes)}. Make it first, with \`npm run ground\`.`);
  return { into, names: JSON.parse(readFileSync(join(into, "index.json"), "utf8")).files };
}

/** Adds where plants grow to sharp ground that is there already, and changes nothing else. `from` is a folder with infrared photos. A file that knows it already may go without one. */
export async function addPlants(folder, say, from) {
  const codes = folder.split("/").slice(-2), { into, names } = groundOf(codes), files = new Map(names.map((n) => [n, readFileSync(join(into, `${n}.bin`))]));
  let room = 0;
  await inTurn(names.filter((n) => n.startsWith("1_")), 4, async (name) => {
    const [, x, z] = name.split("_").map(Number), photo = join(from, `c_${x}_${-z - 1}.jpg`), old = files.get(name), all = unpackTiles(old.buffer.slice(old.byteOffset, old.byteOffset + old.length)), tiles = all.slice(0, MIDDLE.across ** 2);
    if (!existsSync(photo)) { if (all.length > tiles.length) return; throw new Error(`${photo} is missing`); }
    const plants = await plantsOf(photo);
    files.set(name, packTiles([...(await Promise.all(tiles.map(async (t) => Buffer.from(await t.arrayBuffer())))), ...plants]));
    room += plants.reduce((n, p) => n + p.length, 0);
  });
  saveGround(files, codes, true);
  say(`The middle level tells where plants grow: ${(room / 1024 ** 2).toFixed(1)} MB more.`);
}

/** Makes the sharp ground of a place, in `.cache/ground/`, because it is too large for the repository. `from` is a folder with photos that were downloaded before, `a_<x>_<y>.jpg` for the fine level, `b_<x>_<y>.jpg` for the middle one, and `w_<x>_<y>.jpg`, 512 pixels wide, for the widest one where a place draws nothing but the ground. `m_<x>_<y>.png`, if there is one, is laid over the fine photo: a better picture of a square, clear wherever the photo should stay. `c_<x>_<y>.jpg`, for every middle piece, is its infrared photo, which tells where plants grow. Without a folder, the photos come from the state's server. */
export async function addSharpGround(folder, say, { from } = {}) {
  const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), scene = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8")), [lat0, lon0] = place.center, kx = METERS * Math.cos((lat0 * Math.PI) / 180);
  const codes = folder.split("/").slice(-2), source = PHOTOS[photoKey(codes[0], place.center)];
  if (!from && !source?.fine) throw new Error("Only North Rhine-Westphalia's photos are known to be this sharp. Others need `--from` with your own.");
  const spotOf = (id) => { const p = scene.parts?.find((q) => q[9] === id), b = scene.buildings.find((q) => q[0] === id); return p ? [p[10] / 2, p[11] / 2] : b ? [b[2] / 2, b[3] / 2] : null; };
  const own = (place.landmarks ?? []).map((l) => spotOf(l.id)).filter(Boolean), more = [place.view?.at, place.walk?.at, ...(place.sharp ?? [])].filter(Boolean).map(([lat, lon]) => [(lon - lon0) * kx, (lat - lat0) * METERS]);
  // Whoever downloaded photos has already chosen where.
  const given = from && readdirSync(from).flatMap((f) => /^a_(-?\d+_-?\d+)\.jpg$/.exec(f)?.[1] ?? []);
  const fine = given ? new Set(given) : finePieces(scene, [...own, ...more]), side = Math.ceil(place.reach / MIDDLE_PIECE), drawn = drawnIn(folder, place), square = [], middle = [], plain = [];
  for (let x = -side; x < side; x++) for (let y = -side; y < side; y++) square.push([x, y]);
  // Where the place draws nothing but the ground, only the widest level is needed.
  for (const [x, y] of square) (!drawn || Array.from({ length: 81 }, (_, k) => [(x + (k % 9) / 8) * MIDDLE_PIECE, (y + Math.floor(k / 9) / 8) * MIDDLE_PIECE]).some(drawn.on) ? middle : plain).push([x, y]);
  // The middle level can stand in for the widest one.
  const fileOf = (letter, x, y) => [letter, ...(letter === "w" ? ["b"] : [])].map((l) => join(from, `${l}_${x}_${y}.jpg`)).find((f) => existsSync(f));
  // Said at once, and not after minutes of work.
  const missing = from ? [...middle.map((p) => ["b", ...p]), ...plain.map((p) => ["w", ...p])].filter((p) => !fileOf(...p)) : [];
  if (missing.length) throw new Error(`${missing.length} photos are missing in ${from}: ${missing.slice(0, 5).map((p) => `${p.join("_")}.jpg`).join(", ")}${missing.length > 5 ? " and more" : ""}`);
  const read = async (letter, x, y, wide, size = PIECE) => {
    const file = from && fileOf(letter, x, y);
    if (from) return file ? readFileSync(file) : null;
    return getBytes(source.at([lon0 + (x * wide) / kx, lat0 + (y * wide) / METERS, lon0 + ((x + 1) * wide) / kx, lat0 + ((y + 1) * wide) / METERS], size), { timeout: 180_000 });
  };
  // One brightness for all of it, or every piece would end in a visible edge. It comes from the middle of the place, so it stays the same when more is drawn around it.
  const means = [], core = Math.ceil((place.draws?.core ?? place.reach) / MIDDLE_PIECE);
  await inTurn(middle.filter(([x, y]) => Math.min(x, y) >= -core && Math.max(x, y) < core), 4, async ([x, y]) => { const { channels } = await sharp(await read("b", x, y, MIDDLE_PIECE)).resize(64).stats(); means.push((channels[0].mean + channels[1].mean + channels[2].mean) / 3); });
  const lift = Math.min(1.25, 118 / (means.reduce((a, b) => a + b, 0) / means.length));
  say(`${place.name}: ${fine.size} pieces with ${FINE.size * 100} cm to a pixel and ${middle.length} with ${MIDDLE.size * 100} cm. Brightness ${lift.toFixed(2)}.`);
  const files = new Map(), wide = new Map(), infrared = Boolean(from) && middle.every(([x, y]) => existsSync(join(from, `c_${x}_${y}.jpg`)));
  const tilesOf = async (image, quality) => { const { data, info } = await image.raw().toBuffer({ resolveWithObject: true }); return Promise.all(Array.from({ length: FINE.across ** 2 }, (_, i) => sharp(data, { raw: info }).extract({ left: (i % FINE.across) * SHARP_TILE, top: Math.floor(i / FINE.across) * SHARP_TILE, width: SHARP_TILE, height: SHARP_TILE }).webp({ quality, effort: 5, smartSubsample: true }).toBuffer())); };
  const roads = (image, x, y, piece, strength) => paintRoads(image, scene.roads, { half: piece / 2, middle: [(x + 0.5) * piece, (y + 0.5) * piece], strength });
  let done = 0;
  await inTurn(middle, 4, async ([x, y]) => {
    const inside = [];
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
      const key = `${x * 4 + a}_${y * 4 + b}`, photo = fine.has(key) && (await read("a", x * 4 + a, y * 4 + b, FINE_PIECE));
      if (!photo) continue;
      const lit = await layOver(await relight(photo, lift), from && join(from, `m_${key}.png`)).png({ compressionLevel: 0 }).toBuffer();
      files.set(`0_${x * 4 + a}_${-(y * 4 + b) - 1}`, packTiles(await tilesOf(sharp(lit), 48)));
      // Made smaller from the finest photo, the middle level is cleaner than the server's own.
      inside.push({ input: await sharp(lit).resize(PIECE / 4, PIECE / 4).png({ compressionLevel: 0 }).toBuffer(), left: (a * PIECE) / 4, top: ((3 - b) * PIECE) / 4 });
    }
    const base = await (await relight(await read("b", x, y, MIDDLE_PIECE), lift)).png({ compressionLevel: 0 }).toBuffer(), all = await sharp(base).composite(inside).removeAlpha().png({ compressionLevel: 0 }).toBuffer();
    files.set(`1_${x}_${-y - 1}`, packTiles([...(await tilesOf(sharp(await roads(all, x, y, MIDDLE_PIECE, 0.2)), 42)), ...(infrared ? await plantsOf(join(from, `c_${x}_${y}.jpg`)) : [])]));
    // From high up a lane is a pixel or two, so the map's own roads help more.
    const far = await roads(await sharp(all).resize(SHARP_TILE, SHARP_TILE).png({ compressionLevel: 0 }).toBuffer(), x, y, MIDDLE_PIECE, 0.5);
    wide.set(`${x}_${-y - 1}`, await sharp(far).webp({ quality: 60, effort: 5, smartSubsample: true }).toBuffer());
    if (++done % 32 === 0) say(`${done} of ${middle.length}`);
  });
  await inTurn(plain, 4, async ([x, y]) => wide.set(`${x}_${-y - 1}`, await sharp(await roads(await (await relight(await read("w", x, y, MIDDLE_PIECE, SHARP_TILE), lift)).resize(SHARP_TILE, SHARP_TILE).png({ compressionLevel: 0 }).toBuffer(), x, y, MIDDLE_PIECE, 0.5)).webp({ quality: 60, effort: 5, smartSubsample: true }).toBuffer()));
  const across = SHARP_LEVELS[2].across;
  for (const k of new Set([...wide.keys()].map((k) => k.split("_").map((n) => Math.floor(Number(n) / across)).join("_")))) {
    const [x, z] = k.split("_").map(Number);
    files.set(`2_${k}`, packTiles(Array.from({ length: across ** 2 }, (_, i) => wide.get(`${x * across + (i % across)}_${z * across + Math.floor(i / across)}`) ?? null)));
  }
  saveGround(files, codes, infrared);
  const names = [...files.keys()];
  const mb = (k) => (names.filter((n) => n[0] === k).reduce((s, n) => s + files.get(n).length, 0) / 1024 ** 2).toFixed(1);
  say(`${names.length} files: ${mb("0")} MB fine, ${mb("1")} MB middle, ${mb("2")} MB wide.`);
}
