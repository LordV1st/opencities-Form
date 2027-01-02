// Keeps what our own sensors measure, for good. They send over The Things Network, a radio network for sensors, and that hands each
// message on to this program (a webhook). It runs at Cloudflare on its own, apart from the page, and no visitor ever reaches it.
// The page only reads the last day from the same database, see live/pegel.js. README.md says how to set it up.
//
// It keeps the bytes of a sensor as they came and doesn't read them. So a mistake in reading them can be put right later, for all
// the time before. Who received a message and where is left out, and so are the keys of the device.
import { reply } from "../live/antwort.js";
import { digest } from "../live/merken.js";

/** What The Things Network calls itself here. The password is stored as SAMMLER_PASSWORT at Cloudflare. It has at least so many signs, because nothing else stops someone who tries many. */
const NAME = "sammler", LONG = 20;
/** At most so many signs of a message are read, and of what the network's decoder says. A real message has about two thousand. */
const MOST = 50_000, MOST_READ = 5_000;
/** How long to wait before the second try when the database doesn't answer, in milliseconds. The free network sends a message only once. */
const AGAIN = 500;

/** What the network has to say with each message. A header takes no umlauts, so it goes as plain signs. */
export const keyOf = (password) => `Basic ${btoa(String.fromCharCode(...new TextEncoder().encode(`${NAME}:${password}`)))}`;
/** Whether two texts are the same, in the same time wherever they differ. */
async function same(a, b) {
  const [x, y] = await Promise.all([digest(a), digest(b)]);
  return x.reduce((off, n, i) => off | (n ^ y[i]), 0) === 0;
}
const SIGNS = /^Basic ((?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?)$/;
/** The name and password of a header as text. Some programs write signs such as ä with one byte each (Latin-1) instead of two (UTF-8), so both are read. */
function saidIn(header) {
  const [, signs] = SIGNS.exec(header) ?? [];
  if (!signs) return "";
  const plain = atob(signs);
  try { return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(plain, (c) => c.charCodeAt(0))); } catch { return plain; }
}
/** What is wrong with a name and password, for Cloudflare's log. It never holds either of them, and the answer doesn't say any of this. */
function wrongIn(said, password) {
  const at = said.indexOf(":"), name = said.slice(0, at), sent = said.slice(at + 1);
  if (at < 0) return "no name and password came along";
  const off = [...sent].filter((c, i) => c !== [...password][i]).length, alike = sent === password ? "right" : !sent ? "empty"
    : sent.trim() === password.trim() ? "right but for spaces around it" : new Set(sent).size === 1 ? "only one sign again and again, as a hidden field shows it"
    : sent.length !== password.length ? "wrong, and not as long as the stored one" : sent.toLowerCase() === password.toLowerCase() ? "right but for capitals" : `wrong, as long as the stored one, with ${off} of ${sent.length} signs different`;
  return `the name is ${name === NAME ? "right" : name.trim().toLowerCase() === NAME ? "right but for spaces or capitals" : "wrong"}, the password ${alike}`;
}
const whole = (n) => (Number.isSafeInteger(n) ? n : null);

/** The line of the table `messung` for a message, or nothing when it holds no measurement. `now` is the latest time it can have. */
export function lineOf(said, now) {
  const sensor = said?.end_device_ids?.device_id, up = said?.uplink_message;
  if (typeof sensor !== "string" || !sensor || !up) return null;
  const raw = typeof up.frm_payload === "string" && up.frm_payload ? up.frm_payload : null;
  const read = up.decoded_payload && typeof up.decoded_payload === "object" ? JSON.stringify(up.decoded_payload) : null;
  if (!raw && !read) return null;
  const heard = Date.parse(up.received_at ?? said.received_at);
  // The network leaves out a count of 0, as the first message after a restart has it.
  return [sensor, Number.isFinite(heard) ? Math.min(heard, now) : now, whole(up.f_cnt ?? 0), whole(up.f_port), raw, read && read.length <= MOST_READ ? read : null];
}

const PUT = "INSERT INTO messung (sensor, zeit, zaehler, port, roh, gelesen) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING";

/**
 * Takes one message. Whoever knows the password always hears 200, also when nothing was kept, because the network stops sending for
 * a while after a few errors. Why something is missing stands in the answer and in Cloudflare's log.
 */
export async function take(request, env, { now = Date.now(), wait = (ms) => new Promise((done) => setTimeout(done, ms)) } = {}) {
  if (request.method !== "POST") return reply({ error: "Only POST" }, 405);
  if (!env.VERLAUF || !(env.SAMMLER_PASSWORT?.length >= LONG)) return reply({ error: "Not set up" }, 503);
  const key = saidIn(request.headers.get("Authorization") ?? "");
  if (!(await same(key, `${NAME}:${env.SAMMLER_PASSWORT}`))) { console.warn(`sammler: refused, ${wrongIn(key, env.SAMMLER_PASSWORT)}`); return reply({ error: "Wrong password" }, 401); }
  const left = (why) => { console.warn(`sammler: ${why}`); return reply({ taken: false, why }); };
  if (Number(request.headers.get("Content-Length")) > MOST) return left("too large");
  const text = await request.text();
  if (text.length > MOST) return left("too large");
  let said = null;
  try { said = JSON.parse(text); } catch { /* lineOf finds nothing in it */ }
  const line = lineOf(said, now);
  if (!line) return left("no measurement");
  const put = () => env.VERLAUF.prepare(PUT).bind(...line).run();
  try {
    const { meta } = await put().catch(async () => { await wait(AGAIN); return put(); });
    return reply(meta.changes ? { taken: true } : { taken: false, why: "already there" });
  } catch (error) { return left(`${line[0]}: ${error.message}`); }
}

export default { fetch: (request, env) => take(request, env) };
