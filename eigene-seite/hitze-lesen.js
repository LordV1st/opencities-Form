// Cuts the land around Oelde out of the climate model of the state, for hitze.mjs. Its files cover the whole state and are up to 360 MB large, so nobody has to keep them: this reads each one as a stream and keeps only the rows of Oelde.
// Run it in the console of a browser at https://www.opengeodata.nrw.de/produkte/umwelt_klima/klima/klimaanalyse/, and call `await lesen()`. It gives what belongs into raster.json, and the values of each picture as base64.

const HOME = "https://www.opengeodata.nrw.de/produkte/umwelt_klima/klima/klimaanalyse/", TAG = "analyse-tag/Klimaanalyse-Karte-Tag_2026_EPSG25832_TIFF.zip", NACHT = "analyse-nacht/Klimaanalyse-Karte-Nacht_2026_EPSG25832_TIFF.zip";
/** Which pictures hitze.mjs needs, each with the archive that it lies in. */
const FILES = { PL_KY_TAG_TYP: TAG, PL_KY_TAG_EXT: TAG, PL_KY_NACHT_LT_TYP: NACHT, PL_KY_NACHT_LT_EXT: NACHT, PL_KY_NACHT_KVSD_TYP: NACHT, PL_KY_NACHT_Stroemungsrichtung_100m_TYP: NACHT };
/** One of them holds two numbers for each field: how fast the air is, and then the direction that it flows to, which is the one that counts here. */
const SECOND = "PL_KY_NACHT_Stroemungsrichtung_100m_TYP";
/** A little more than the map draws, in meters (EPSG:25832): west, south, east and north. */
const BOX = [431600, 5732500, 450400, 5751300];

const part = async (url, from, to) => { const r = await fetch(url, { headers: { Range: `bytes=${from}-${to}` } }); if (r.status !== 206) throw new Error(`${url}: ${r.status} instead of a part`); return r; };
const viewOf = async (r) => new DataView(await r.arrayBuffer());

/** The files in an archive, by their names: where each begins and how long it is, packed. */
async function filesIn(url) {
  const size = Number((await part(url, 0, 0)).headers.get("content-range").split("/")[1]), tail = await viewOf(await part(url, Math.max(0, size - 65_557), size - 1));
  let end = tail.byteLength - 22;
  while (end >= 0 && tail.getUint32(end, true) !== 0x06054b50) end--;
  const count = tail.getUint16(end + 10, true), long = tail.getUint32(end + 12, true), from = tail.getUint32(end + 16, true), list = await viewOf(await part(url, from, from + long - 1)), all = {};
  for (let i = 0, at = 0; i < count; i++) {
    const [name, extra, note] = [28, 30, 32].map((k) => list.getUint16(at + k, true));
    all[new TextDecoder().decode(new Uint8Array(list.buffer, at + 46, name)).split("/").pop().replace(/\.tif$/, "")] = { method: list.getUint16(at + 10, true), packed: list.getUint32(at + 20, true), size: list.getUint32(at + 24, true), at: list.getUint32(at + 42, true) };
    at += 46 + name + extra + note;
  }
  return all;
}
/** Reads a file of an archive from its start. `want(from, to)` gives these bytes of it, in the order in which they lie there, and `stop` ends the reading. */
async function streamOf(url, { method, packed, at }) {
  const head = await viewOf(await part(url, at, at + 29)), start = at + 30 + head.getUint16(26, true) + head.getUint16(28, true), stop = new AbortController();
  const raw = await fetch(url, { headers: { Range: `bytes=${start}-${start + packed - 1}` }, signal: stop.signal }), reader = (method ? raw.body.pipeThrough(new DecompressionStream("deflate-raw")) : raw.body).getReader();
  let held = new Uint8Array(0), first = 0;
  return {
    async want(from, to) {
      const out = new Uint8Array(to - from);
      for (;;) {
        const a = Math.max(from, first), b = Math.min(to, first + held.length);
        if (a < b) out.set(held.subarray(a - first, b - first), a - from);
        if (first + held.length >= to) return out;
        const { done, value } = await reader.read();
        if (done) throw new Error("The file ends too early.");
        first += held.length; held = value;
      }
    },
    stop() { reader.cancel().catch(() => {}); stop.abort(); },
  };
}

/** The numbers and words at the head of a TIFF file, or null if they don't all lie in these bytes. */
function headOf(bytes) {
  const v = new DataView(bytes.buffer), little = v.getUint16(0) === 0x4949, u16 = (at) => v.getUint16(at, little), u32 = (at) => v.getUint32(at, little), tags = {}, at = u32(4);
  if (u16(2) !== 42) throw new Error("This is no plain TIFF file.");
  if (at + 2 > bytes.length) return null;
  for (let i = 0; i < u16(at); i++) {
    const e = at + 2 + i * 12, type = u16(e + 2), many = u32(e + 4), size = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 11: 4, 12: 8 }[type] ?? 1, from = many * size > 4 ? u32(e + 8) : e + 8;
    if (from + many * size > bytes.length) return null;
    tags[u16(e)] = type === 2 ? new TextDecoder().decode(bytes.subarray(from, from + many - 1)) : Array.from({ length: many }, (_, k) => (type === 3 ? u16(from + k * 2) : type === 4 ? u32(from + k * 4) : type === 11 ? v.getFloat32(from + k * 4, little) : type === 12 ? v.getFloat64(from + k * 8, little) : bytes[from + k]));
  }
  return { tags, little };
}
/** Unpacks LZW as TIFF writes it. */
function unLzw(bytes, size) {
  const out = new Uint8Array(size), from = new Int32Array(4097), long = new Int32Array(4097);
  let at = 0, bit = 0, width = 9, next = 258, last = -1;
  while (at < size) {
    let code = 0;
    for (let k = 0; k < width; k++, bit++) code = (code << 1) | ((bytes[bit >> 3] >> (7 - (bit & 7))) & 1);
    if (code === 257) break;
    if (code === 256) { width = 9; next = 258; last = -1; continue; }
    const begin = at;
    if (code > next) throw new Error("LZW is broken.");
    // The newest entry isn't in the list yet: the piece before, and its first letter once more.
    if (code < 256) out[at++] = code; else { const [s, n] = code < next ? [from[code], long[code]] : [last, begin - last + 1]; for (let k = 0; k < n && at < size; k++) out[at++] = out[s + k]; }
    // Each new entry is the piece before and the first letter of this one, which lie one after the other in `out`.
    if (last >= 0) { from[next] = last; long[next] = begin - last + 1; next++; }
    last = begin;
    if (next + 1 >= 1 << width && width < 12) width++;
  }
  return out;
}
const inflate = async (bytes) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());

/** Cuts BOX out of one picture. `which` is the place of the number that counts in each field. */
async function cut(url, entry, which) {
  const stream = await streamOf(url, entry);
  // The head mostly comes first. Where it stands at the end, the whole file has to wait for it.
  let bytes = await stream.want(0, Math.min(65_536, entry.size)), head = headOf(bytes);
  if (!head) { const rest = await stream.want(bytes.length, entry.size), all = new Uint8Array(entry.size); all.set(bytes); all.set(rest, bytes.length); bytes = all; head = headOf(bytes); }
  const { tags, little } = head, one = (id, usual) => tags[id]?.[0] ?? usual, wide = one(256), high = one(257), bits = one(258), kind = one(339, 1), /** How many numbers each field has. */ many = one(284, 1) === 1 ? one(277, 1) : 1, packing = one(259, 1), trick = one(317, 1), tiled = Boolean(tags[322]), across = tiled ? one(322) : wide, down = tiled ? one(323) : one(278, high), offsets = tags[tiled ? 324 : 273], counts = tags[tiled ? 325 : 279], cols = Math.ceil(wide / across), size = bits / 8, row = across * many;
  const [cell] = tags[33550], [, , , west, north] = tags[33922], x0 = Math.floor((BOX[0] - west) / cell), x1 = Math.ceil((BOX[2] - west) / cell), y0 = Math.floor((north - BOX[3]) / cell), y1 = Math.ceil((north - BOX[1]) / cell), out = new Float32Array((x1 - x0) * (y1 - y0));
  const pieces = [];
  for (let r = Math.floor(y0 / down); r * down < y1; r++) for (let c = Math.floor(x0 / across); c * across < x1; c++) { const i = r * cols + c; if (counts[i]) pieces.push({ r, c, from: offsets[i], to: offsets[i] + counts[i] }); }
  const nothing = Number(tags[42113] ?? NaN);
  out.fill(nothing);
  for (const { r, c, from, to } of pieces.sort((a, b) => a.from - b.from)) {
    const known = bytes.subarray(from, to), raw = new Uint8Array(to - from);
    raw.set(known);
    if (known.length < raw.length) raw.set(await stream.want(from + known.length, to), known.length);
    const rows = tiled ? down : Math.min(down, high - r * down), full = row * rows * size;
    const plain = packing === 1 ? raw : packing === 5 ? unLzw(raw, full) : packing === 8 || packing === 32946 ? await inflate(raw) : (() => { throw new Error(`Packing ${packing} is new.`); })(), v = new DataView(plain.buffer, plain.byteOffset);
    for (let y = 0; y < rows; y++) {
      const line = y * row * size;
      if (trick === 2) for (let x = many; x < row; x++) { const p = line + x * size, q = p - many * size; if (size === 1) plain[p] += plain[q]; else if (size === 2) v.setUint16(p, v.getUint16(p, little) + v.getUint16(q, little), little); else v.setUint32(p, v.getUint32(p, little) + v.getUint32(q, little), little); }
      if (trick === 3) { for (let k = many; k < row * size; k++) plain[line + k] += plain[line + k - many]; const copy = plain.slice(line, line + row * size); for (let x = 0; x < row; x++) for (let b = 0; b < size; b++) plain[line + x * size + (little ? size - 1 - b : b)] = copy[b * row + x]; }
      const Y = r * down + y;
      if (Y < y0 || Y >= y1) continue;
      for (let x = Math.max(0, x0 - c * across); x < across && c * across + x < x1; x++) { const p = line + (x * many + which) * size; out[(Y - y0) * (x1 - x0) + c * across + x - x0] = kind === 3 ? (size === 4 ? v.getFloat32(p, little) : v.getFloat64(p, little)) : kind === 2 ? (size === 2 ? v.getInt16(p, little) : size === 4 ? v.getInt32(p, little) : v.getInt8(p)) : size === 2 ? v.getUint16(p, little) : size === 4 ? v.getUint32(p, little) : plain[p]; }
    }
  }
  stream.stop();
  return { about: { west: west + x0 * cell, north: north - y0 * cell, cell, wide: x1 - x0, high: y1 - y0, nothing }, values: out };
}
const letters = (values) => { const bytes = new Uint8Array(values.buffer); let text = ""; for (let i = 0; i < bytes.length; i += 32_768) text += String.fromCharCode(...bytes.subarray(i, i + 32_768)); return btoa(text); };

/** Reads all of FILES, or only those that are named. */
globalThis.lesen = async (names = Object.keys(FILES), home = HOME) => {
  const lists = {}, raster = {}, values = {};
  for (const name of names) { const url = home + FILES[name]; lists[url] ??= await filesIn(url); const { about, values: got } = await cut(url, lists[url][name], name === SECOND ? 1 : 0); raster[name] = about; values[name] = letters(got); }
  return { raster, values };
};
