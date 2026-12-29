// Takes the letters of visitors, keeps them for the operator and gives them to nobody else. They lie in a storage of Cloudflare
// (Workers KV) that the operator connects under the name BRIEFKASTEN, and only whoever knows the password in EINGANG_PASSWORT can
// read them, on the page /eingang. Without both, and while it is full, the box stays closed and the form names the address for
// e-mails instead. README.md says how to set it up.
//
//   GET    /post/       whether the box is open
//   POST   /post/       puts a letter in, packed as seite/brief.js does it
//   GET    /post/alle   what lies in the box, only with the password
//   GET    /post/<id>   one letter, only with the password
//   DELETE /post/<id>   takes it out, only with the password
//   POST   /post/geraet takes in a device that wants to hear of new letters, only with the password, see melden.js. DELETE leaves it
//                       out again, and GET says whether the one at `endpoint` is in
import { keyOf, KINDS, MOST, unpack } from "../seite/brief.js";
import { foreign, parcel, reply } from "./antwort.js";
import { join, knows, leave, tell } from "./melden.js";
import { digest, held, hold, sumOf } from "./merken.js";

/** After so many seconds a letter goes away by itself, half a year. The privacy notice and the form say so. */
export const KEPT = 180 * 86400;
/** How many letters, and how many bytes of them, the box takes. The free storage ends at a gigabyte and lists a thousand at once. */
export const ROOM = { letters: 500, bytes: 800_000_000 };
/** How often one connection may send a letter or try a wrong password, until an hour has passed without another one. Only roughly: every data center counts for itself, and who asks many times at once is counted too late. So the password has to hold by itself. */
export const TRIES = { letters: 10, passwords: 10 };
/** A shorter password would be guessed too soon. */
const LONG = 12;
/** So many seconds the program counts for, and remembers that there is room, because the free plan looks into the box only a thousand times a day. A full box is looked at sooner. */
export const HOUR = 3600;
const SOON = 300;

/** Whether two texts are the same, in the same time wherever they differ. */
const same = async (a, b) => { const [x, y] = await Promise.all([digest(a), digest(b)]); return x.reduce((off, n, i) => off | (n ^ y[i]), 0) === 0; };
/** Where the program counts what one connection does. It keeps no address, only a sum that nobody can turn back without the password. A home gets many addresses of the new kind, which begin alike. */
const counter = async (origin, what, request, env) => {
  const ip = request.headers.get("CF-Connecting-IP") ?? "", home = ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip;
  return `${origin}/post/${what}/${await sumOf(`${env.EINGANG_PASSWORT}|${home}`)}`;
};
/** What a letter is called. The devices of melden.js lie in the same box and are called something else. */
const LETTER = /^\d{14}-[0-9a-f]{8}$/;
const all = async (box) => (await box.list({ limit: 1000 })).keys.filter(({ name }) => LETTER.test(name));
/** Whether the operator has set up the box. */
const ready = (env) => Boolean(env.BRIEFKASTEN && env.EINGANG_PASSWORT?.length >= LONG);
/** Whether the box is set up and has room. */
const open = async (origin, { env, keep }) => {
  if (!ready(env)) return false;
  const key = `${origin}/post/room`, known = await held(keep, key);
  if (known) return known === "yes";
  const letters = await all(env.BRIEFKASTEN), room = letters.length < ROOM.letters && letters.reduce((n, { metadata }) => n + (metadata?.bytes ?? 0), 0) < ROOM.bytes;
  await hold(keep, key, room ? "yes" : "no", room ? HOUR : SOON);
  return room;
};

const take = async (request, how) => {
  const { env, keep, now, later, home: origin } = how;
  // Only the form of this page sends letters. Browsers always say where a letter comes from.
  if (request.headers.get("Origin") !== origin) return reply({ error: "Only from this page" }, 403);
  if (!(await open(origin, { env, keep }))) return reply({ error: "Closed" }, 503);
  if (Number(request.headers.get("Content-Length")) > MOST.all) return reply({ error: "Too large" }, 413);
  const count = await counter(origin, "letters", request, env), sent = Number((await held(keep, count)) ?? 0);
  if (sent >= TRIES.letters) return reply({ error: "Too many" }, 429);
  // Counted before the letter is read, which takes a while, or many at once would all get through.
  await hold(keep, count, sent + 1, HOUR);
  const bytes = new Uint8Array(await request.arrayBuffer());
  let letter;
  try { letter = unpack(bytes); } catch (error) { return reply({ error: error.message }, 400); }
  const { words: { kind, text, spot }, photos } = letter, id = `${new Date(now).toISOString().replace(/\D/g, "").slice(0, 14)}-${crypto.randomUUID().slice(0, 8)}`;
  // What the list of the inbox shows without opening the letter. The storage allows a kilobyte for it.
  const metadata = { at: now, kind, photos: photos.length, bytes: bytes.length, spot: spot?.name ?? "", start: text.replace(/\s+/g, " ").slice(0, 100) };
  await env.BRIEFKASTEN.put(id, bytes, { expirationTtl: KEPT, metadata });
  later(tell(env.BRIEFKASTEN, how));
  return reply({ taken: true }, 201);
};

/** Answers one request under /post/. `env` holds what the operator set up at Cloudflare, and `keep` is its cache. `later` takes work that nobody has to wait for. */
export async function letters(request, { env, keep, ask = fetch, now = Date.now(), later = () => {} }) {
  const { origin, pathname, searchParams } = new URL(request.url), name = pathname.slice("/post/".length), { method } = request;
  if (foreign(request)) return reply({ error: "Only for this page" }, 403);
  try {
    if (!name) return method === "GET" ? reply({ open: await open(origin, { env, keep }) }) : method === "POST" ? await take(request, { env, keep, ask, now, later, home: origin }) : reply({ error: "Only GET and POST" }, 405);
    if (!ready(env)) return reply({ error: "Not set up" }, 503);
    const count = await counter(origin, "passwords", request, env), wrong = Number((await held(keep, count)) ?? 0);
    if (wrong >= TRIES.passwords) return reply({ error: "Too many" }, 429);
    if (!(await same(request.headers.get("Authorization") ?? "", keyOf(env.EINGANG_PASSWORT)))) { await hold(keep, count, wrong + 1, HOUR); return reply({ error: "Wrong password" }, 401); }
    if (name === "alle" && method === "GET") return reply({ letters: (await all(env.BRIEFKASTEN)).map(({ name: id, metadata }) => ({ id, ...metadata })).filter(({ kind }) => Object.hasOwn(KINDS, kind)) });
    if (name === "geraet") {
      if (method === "GET") return reply({ joined: await knows(env.BRIEFKASTEN, searchParams.get("endpoint")) });
      if (method !== "POST" && method !== "DELETE") return reply({ error: "Only GET, POST and DELETE" }, 405);
      const device = await request.json().catch(() => null);
      if (method === "DELETE") { await leave(env.BRIEFKASTEN, device); return reply({ gone: true }); }
      const status = await join(env.BRIEFKASTEN, device, { keep, ask, now, home: origin });
      return reply({ joined: status === 201 }, status);
    }
    if (!LETTER.test(name)) return reply({ error: "Unknown" }, 404);
    if (method === "DELETE") { await env.BRIEFKASTEN.delete(name); return reply({ gone: true }); }
    if (method !== "GET") return reply({ error: "Only GET and DELETE" }, 405);
    const letter = await env.BRIEFKASTEN.get(name, "stream");
    return letter ? parcel(letter) : reply({ error: "Unknown" }, 404);
  } catch (error) {
    // The storage says no when the free plan has nothing left for today.
    console.warn(`post: ${error.message}`);
    return reply({ error: "The box doesn't answer" }, 503);
  }
}
