// Puts files into one zip, without making them smaller, because photos are packed already. Works without the page, so it can be tested.
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
export const crcOf = (bytes) => { let c = 0xffffffff; for (const b of bytes) c = TABLE[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
/** Numbers of two and four bytes, the lowest byte first. */
const row = (...numbers) => { const view = new DataView(new ArrayBuffer(numbers.reduce((n, [, size]) => n + size, 0))); let at = 0; for (const [n, size] of numbers) { if (size === 2) view.setUint16(at, n, true); else view.setUint32(at, n, true); at += size; } return new Uint8Array(view.buffer); };
/** `files` are pairs of a name and bytes or text, and `time` is what all of them say they were made at, in the zone of whoever packs them. */
export function zipOf(files, time) {
  const day = new Date(time), clock = (day.getHours() << 11) | (day.getMinutes() << 5) | (day.getSeconds() >> 1), date = ((day.getFullYear() - 1980) << 9) | ((day.getMonth() + 1) << 5) | day.getDate();
  const parts = [], list = [];
  let at = 0;
  for (const [title, what] of files) {
    const name = new TextEncoder().encode(title), bytes = typeof what === "string" ? new TextEncoder().encode(what) : what;
    // What both entries of a file say: version, names in UTF-8, not packed, when, the check, and its size twice.
    const facts = [[20, 2], [0x0800, 2], [0, 2], [clock, 2], [date, 2], [crcOf(bytes), 4], [bytes.length, 4], [bytes.length, 4], [name.length, 2], [0, 2]];
    parts.push(row([0x04034b50, 4], ...facts), name, bytes);
    list.push(row([0x02014b50, 4], [20, 2], ...facts, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]), name);
    at += 30 + name.length + bytes.length;
  }
  const size = list.reduce((n, p) => n + p.length, 0);
  return new Blob([...parts, ...list, row([0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [at, 4], [0, 2])], { type: "application/zip" });
}
