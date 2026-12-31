// What the programs at Cloudflare remember for a while in its cache, and the sums that stand there in place of names.
export const digest = async (text) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
/** Whether two texts are the same, in the same time wherever they differ. */
export const same = async (a, b) => { const [x, y] = await Promise.all([digest(a), digest(b)]); return x.reduce((off, n, i) => off | (n ^ y[i]), 0) === 0; };
/** The first 12 bytes of the sum of a text, as signs that fit into an address. */
export const sumOf = async (text) => [...(await digest(text)).subarray(0, 12)].map((n) => n.toString(16).padStart(2, "0")).join("");
export const hold = (keep, key, value, seconds) => keep.put(key, new Response(String(value), { headers: { "Cache-Control": `max-age=${seconds}` } }));
export const held = async (keep, key) => (await keep.match(key))?.text();
