// Tells the operator's own devices that a letter came. A device joins in the inbox, see seite/melden.js: it makes a pair of keys,
// asks its maker for an address (Apple, Google, Mozilla or Microsoft), and hands both over. They lie beside the letters, one entry
// for each device. The knock on that address is empty. It says nothing about the letter or who sent it, and seite/wecker.js on the
// device puts the words to it. The rules are RFC 8030 and RFC 8292, and Apple's own at
// https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers
import { held, hold, sumOf } from "./merken.js";

const PREFIX = "geraet-";
/** So many devices hear of a letter. The free plan of Cloudflare lets one visit ask fifty other addresses at most. */
export const DEVICES = 10;
/** For so many seconds the maker keeps a knock for a device that is off. A week. */
const WAITS = 7 * 86400;
/** For so many seconds a pass holds. A day is the most, and Apple wants the same one again within an hour. */
const HOLDS = 12 * 3600, AGAIN = 3600;

/** Text as a pass writes it, where every sign fits into an address, and back. Each sign stands for one byte. */
const packed = (text) => btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), bare = (text) => atob(text.replace(/-/g, "+").replace(/_/g, "/"));
const nameOf = async (endpoint) => PREFIX + (await sumOf(String(endpoint)));
/** The device in its one valid form, or null. `key` is the private key as the browser writes it out, and holds the public one in `x` and `y`. */
const deviceOf = (said) => {
  const { endpoint, key } = said ?? {};
  if (typeof endpoint !== "string" || endpoint.length > 1000 || !URL.canParse(endpoint) || new URL(endpoint).protocol !== "https:") return null;
  const { x, y, d } = key ?? {};
  return [x, y, d].every((n) => typeof n === "string" && /^[\w-]{43}$/.test(n)) ? { endpoint, key: { kty: "EC", crv: "P-256", x, y, d } } : null;
};
/** The pass that shows the maker of the device that this program may knock. `home` is the page that it names as responsible. */
const passOf = async ({ endpoint, key }, { home, now }) => {
  const said = [{ typ: "JWT", alg: "ES256" }, { aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + HOLDS, sub: home }].map((part) => packed(JSON.stringify(part))).join(".");
  const secret = await crypto.subtle.importKey("jwk", key, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const signed = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, secret, new TextEncoder().encode(said));
  return `vapid t=${said}.${packed(String.fromCharCode(...new Uint8Array(signed)))}, k=${packed(`\u0004${bare(key.x)}${bare(key.y)}`)}`;
};
/** Knocks at one device. `ok` says that its maker took the knock, and `gone` that it no longer knows the device. */
const knock = async (name, device, { keep, home, now, ask }) => {
  try {
    const at = `${home}/post/pass/${name}`;
    let pass = await held(keep, at);
    // Only a new one goes into the cache. An old one would start its hour again, and one day it would be out of date there.
    if (!pass) await hold(keep, at, pass = await passOf(device, { home, now }), AGAIN);
    const { ok, status, body } = await ask(device.endpoint, { method: "POST", redirect: "manual", headers: { Authorization: pass, TTL: String(WAITS), Urgency: "high", Topic: "eingang" }, signal: AbortSignal.timeout(10_000) });
    await body?.cancel();
    if (!ok) console.warn(`${name}: ${status}`);
    return { ok, gone: status === 404 || status === 410 };
  } catch (error) { console.warn(`${name}: ${error.message}`); return { ok: false, gone: false }; }
};
const all = async (box) => (await box.list({ prefix: PREFIX })).keys.map(({ name }) => name);

/** Takes a device in, and gives back the status for it: 201, 400 for what is no device, 409 when there are enough, or 502 when its maker says no. It knocks at once, so that nobody waits for news from a device that can't be reached. */
export async function join(box, said, how) {
  const device = deviceOf(said);
  if (!device) return 400;
  const name = await nameOf(device.endpoint), others = (await all(box)).filter((other) => other !== name);
  if (others.length >= DEVICES) return 409;
  if (!(await knock(name, device, how)).ok) return 502;
  await box.put(name, JSON.stringify(device));
  return 201;
}
/** Whether the device at this address hears of letters. */
export const knows = async (box, endpoint) => Boolean(await box.get(await nameOf(endpoint)));
/** Leaves a device out from now on. */
export const leave = async (box, said) => box.delete(await nameOf(said?.endpoint));
/** Knocks at all devices. Nothing that goes wrong here may keep a letter out. One that its maker no longer knows is left out from now on. */
export async function tell(box, how) {
  try {
    await Promise.all((await all(box)).map(async (name) => { if ((await knock(name, await box.get(name, "json"), how)).gone) await box.delete(name); }));
  } catch (error) { console.warn(`melden: ${error.message}`); }
}
