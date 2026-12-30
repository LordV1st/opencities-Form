// Cuts the land around Oelde out of the state's noise maps, for laerm.mjs. The state keeps one small grid for each town, all in two large archives, and this reads only those of the towns around Oelde.
// Run it in the console of a browser at https://www.opengeodata.nrw.de/produkte/umwelt_klima/laerm/umgebungslaerm2022/, and call `copy(JSON.stringify(await lesen()))`. Then the file for laerm.mjs lies in the clipboard.

const HOME = "https://www.opengeodata.nrw.de/produkte/umwelt_klima/laerm/umgebungslaerm2022/";
/** The noise of main roads over the whole day and at night, each with its archive. The state also has the noise of railways there, but only of those that the federal agency doesn't map. */
const FILES = { DEN: "2022-Strasse+SchieneRaster24h-Pegel_EPSG25832_ASCII-GRID.zip", NGT: "2022-Strasse+SchieneRasterNachtpegel_EPSG25832_ASCII-GRID.zip" };
/** The districts of Warendorf, Gütersloh and Soest, by the first digits of their towns. */
const NEAR = /\/(05570|05754|05974)\d{3}_STR_/;
/** A little more than the map draws, in meters (EPSG:25832): west, south, east and north. */
const BOX = [431600, 5732500, 450400, 5751300], CELL = 10, WIDE = (BOX[2] - BOX[0]) / CELL, HIGH = (BOX[3] - BOX[1]) / CELL;

const part = async (url, from, to) => { const r = await fetch(url, { headers: { Range: `bytes=${from}-${to}` } }); if (r.status !== 206) throw new Error(`${url}: ${r.status} instead of a part`); return new Uint8Array(await r.arrayBuffer()); };
const viewOf = (bytes) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
/** The files in an archive, from its last bytes. `read(from, to)` gives bytes of it. */
async function filesIn(size, read) {
  const first = Math.max(0, size - 65_557), tail = viewOf(await read(first, size - 1)), all = [];
  let end = tail.byteLength - 22;
  while (end >= 0 && tail.getUint32(end, true) !== 0x06054b50) end--;
  const count = tail.getUint16(end + 10, true), long = tail.getUint32(end + 12, true), from = tail.getUint32(end + 16, true), bytes = await read(from, from + long - 1), list = viewOf(bytes);
  for (let i = 0, at = 0; i < count; i++) {
    const [name, extra, note] = [28, 30, 32].map((k) => list.getUint16(at + k, true));
    all.push({ name: new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + name)), method: list.getUint16(at + 10, true), packed: list.getUint32(at + 20, true), at: list.getUint32(at + 42, true) });
    at += 46 + name + extra + note;
  }
  return all;
}
/** One file of an archive, unpacked. */
async function open({ method, packed, at }, read) {
  const head = viewOf(await read(at, at + 29)), start = at + 30 + head.getUint16(26, true) + head.getUint16(28, true), bytes = await read(start, start + packed - 1);
  return method ? new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer()) : bytes;
}
/** Lays a town's grid into the picture, in tenths of a decibel. Where the grids of two towns meet, the louder number counts, and they differ by less than 1 decibel. */
function lay(text, into) {
  const head = {}, body = /^(?:\s*[a-z_]+\s+\S+\s*\n)+/i.exec(text)[0];
  for (const line of body.trim().split("\n")) { const [name, value] = line.trim().split(/\s+/); head[name.toLowerCase()] = Number(value.replace(",", ".")); }
  const { ncols, nrows, cellsize, nodata_value: nothing } = head, west = head.xllcorner ?? head.xllcenter - cellsize / 2, south = head.yllcorner ?? head.yllcenter - cellsize / 2;
  const x0 = Math.round((west - BOX[0]) / CELL), y0 = Math.round((BOX[3] - south) / CELL) - nrows;
  if (cellsize !== CELL) throw new Error(`A grid has cells of ${cellsize} meters.`);
  if (x0 >= WIDE || y0 >= HIGH || x0 + ncols <= 0 || y0 + nrows <= 0) return false;
  text.slice(body.length).trim().split(/\s+/).forEach((word, i) => {
    const x = x0 + (i % ncols), y = y0 + Math.floor(i / ncols), v = Number(word.replace(",", "."));
    if (v !== nothing && v > 0 && x >= 0 && y >= 0 && x < WIDE && y < HIGH) into[y * WIDE + x] = Math.max(into[y * WIDE + x], Math.round(v * 10));
  });
  return true;
}
const letters = (bytes) => { let text = ""; for (let i = 0; i < bytes.length; i += 32_768) text += String.fromCharCode(...bytes.subarray(i, i + 32_768)); return btoa(text); };

globalThis.lesen = async () => {
  const raster = {}, values = {}, towns = new Set();
  for (const [name, file] of Object.entries(FILES)) {
    const url = HOME + encodeURIComponent(file), size = Number((await fetch(url, { headers: { Range: "bytes=0-0" } })).headers.get("content-range").split("/")[1]), read = (from, to) => part(url, from, to), into = new Uint16Array(WIDE * HIGH);
    for (const town of (await filesIn(size, read)).filter((f) => NEAR.test(f.name))) {
      const zip = await open(town, read), inside = async (from, to) => zip.subarray(from, to + 1), [grid] = (await filesIn(zip.length, inside)).filter((f) => /\.asc$/i.test(f.name));
      if (lay(new TextDecoder().decode(await open(grid, inside)), into)) towns.add(NEAR.exec(town.name) && /\/(\d{8})/.exec(town.name)[1]);
    }
    raster[name] = { west: BOX[0], north: BOX[3], cell: CELL, wide: WIDE, high: HIGH, per: 10 };
    values[name] = letters(new Uint8Array(await new Response(new Blob([into]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer()));
  }
  // The towns say whether all neighbors were there.
  return { raster, values, towns: [...towns].sort() };
};
