// Everything the map shows live, by its address under /live/. Each source is a file of its own, with
//   every  seconds between two questions to the provider, for all visitors together
//   keep   seconds after which an answer is too old to show, when no new one comes
//   about  what the privacy page says about it, in German and as HTML
//   local  whether only the preview on one's own computer asks for it, so that the public page never names it
//   optional  whether `bauen.mjs --ohne` may leave it out, because nothing else needs it
//   unconfirmed  why it can't go public yet. As long as that is there, `bauen.mjs --fertig` only builds the page without it
//   credit what the page of sources says about it, unless places/de/oelde/place.json does: name, url, license and what it is used for
//   load   (get, now, notes, env) => the few things the page needs, as plain data. It runs at Cloudflare, with 10 ms of computing time and
//          at most 40 questions. `get(url)` gives JSON, and `get(url, { as: "text" })` text. When it throws, the source has failed.
//          An address that begins with "/" is a file that was published together with the page. `oldest` in the answer says from when its
//          oldest part is, if that isn't now. The page shows it as „Stand“.
//          What a source writes into `notes` it finds there next time, unless nobody asked for some minutes. `get(url, { key: ["x-api-key", "NAME"] })` sends the key that the
//          operator stored under that name at Cloudflare, if there is one, and asks again without it when it is refused. Keys never go into
//          the code. `env` is for what we keep ourselves, such as the database VERLAUF with the measurements of our sensors, see pegel.js. Only read it
import { a2 } from "./a2.js";
import { flug } from "./flug.js";
import { gtfs } from "./gtfs.js";
import { iss } from "./iss.js";
import { laden } from "./laden.js";
import { pegel } from "./pegel.js";
import { vrr } from "./vrr.js";
import { warnung } from "./warnung.js";
import { wetter } from "./wetter.js";

/** `bauen.mjs --ohne=a2` leaves one out. */
const without = typeof OHNE === "undefined" ? [] : OHNE;
export const SOURCES = Object.fromEntries(Object.entries({ laden, a2, flug, iss, pegel, warnung, wetter, fahrplan: gtfs, vrr }).filter(([id]) => !without.includes(id)));
