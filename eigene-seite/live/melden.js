// Tells the operator's own devices that a letter came. A device joins in the inbox, see seite/melden.js: it makes a pair of keys,
// asks its maker for an address (Apple, Google, Mozilla or Microsoft), and hands both over. They lie beside the letters, one entry
// for each device. The knock on that address is empty. It says nothing about the letter or who sent it, and seite/wecker.js on the
// device puts the words to it. The rules are RFC 8030 and RFC 8292, and Apple's own at
// https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers
const PREFIX = "geraet-";
/** So many devices hear of a letter. The free plan of Cloudflare lets one visit ask fifty other addresses at most. */
const DEVICES = 10;
/** For so many seconds the maker keeps a knock for a device that is off. A week. */
const WAITS = 7 * 86400;
/** For so many seconds a pass holds. A day is the most, and Apple wants the same one again within an hour. */
const HOLDS = 12 * 3600, AGAIN = 3600;

const bytesOf = (text) => new TextEncoder().encode(text);
const plain = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const nameOf = async (endpoint) => PREFIX + [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytesOf(endpoint)))].slice(0, 12).map((n) => n.toString(16).padStart(2, "0")).join("");
/** The device in its one valid form, or null. `key` is the private key as the browser writes it out, and holds the public one in `x` and `y`. */
const deviceOf = (said) => {
  const { endpoint, key } = said ?? {};
  if (typeof endpoint !== "string" || endpoint.length > 1000 || !URL.canParse(endpoint) || new URL(endpoint).protocol !== "https:") return null;
  const { x, y, d } = key ?? {};
  return [x, y, d].every((n) => typeof n === "string" && /^[\w-]{43}$/.test(n)) ? { endpoint, key: { kty: "EC", crv: "P-256", x, y, d } } : null;
};
/** The pass that shows the maker of the device that this program may knock. `home` is the page that it names as responsible. */
const passOf = async ({ endpoint, key }, { home, now }) => {
  const said = [{ typ: "JWT", alg: "ES256" }, { aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + HOLDS, sub: home }].map((part) => plain(bytesOf(JSON.stringify(part)))).join(".");
  const secret = await crypto.subtle.importKey("jwk", key, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const signed = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, secret, bytesOf(said));
  const open = atob(key.x.replace(/-/g, "+").replace(/_/g, "/")) + atob(key.y.replace(/-/g, "+").replace(/_/g, "/"));
  return `vapid t=${said}.${plain(new Uint8Array(signed))}, k=${plain(Uint8Array.from(`\u0004${open}`, (c) => c.charCodeAt(0)))}`;
};
/** Knocks at one device, and gives back what its maker answers. */
const knock = async (name, device, { keep, home, now, ask }) => {
  const at = `${home}/post/pass/${name}`, pass = (await (await keep.match(at))?.text()) ?? (await passOf(device, { home, now }));
  await keep.put(at, new Response(pass, { headers: { "Cache-Control": `max-age=${AGAIN}` } }));
  const { status } = await ask(device.endpoint, { method: "POST", redirect: "manual", headers: { Authorization: pass, TTL: String(WAITS), Urgency: "high", Topic: "eingang" }, signal: AbortSignal.timeout(10_000) });
  return status;
};

/** Takes a device in. It knocks at once, so that nobody waits for news from a device that can't be reached. False when that didn't work. */
export async function join(box, said, how) {
  const device = deviceOf(said);
  if (!device) return false;
  const name = await nameOf(device.endpoint), status = await knock(name, device, how).catch((error) => error.message);
  if (!(status >= 200 && status < 300)) { console.warn(`A device can't be reached: ${status}`); return false; }
  await box.put(name, JSON.stringify(device));
  return true;
}
/** Leaves a device out from now on. */
export const leave = async (box, said) => box.delete(await nameOf(String(said?.endpoint)));
/** Knocks at all devices. Nothing that goes wrong here may keep a letter out. One that its maker no longer knows is left out from now on. */
export async function tell(box, how) {
  try {
    const { keys } = await box.list({ prefix: PREFIX, limit: DEVICES });
    await Promise.all(keys.map(async ({ name }) => {
      const status = await knock(name, await box.get(name, "json"), how).catch((error) => error.message);
      if (status === 404 || status === 410) await box.delete(name);
      else if (!(status >= 200 && status < 300)) console.warn(`${name}: ${status}`);
    }));
  } catch (error) { console.warn(`melden: ${error.message}`); }
}
