// Everything the map shows live, by its address under /live/. Each source is a file of its own, with
//   every  seconds between two questions to the provider, for all visitors together
//   keep   seconds after which an answer is too old to show, when no new one comes
//   about  what the privacy page says about it, in German and as HTML
//   optional  whether `bauen.mjs --ohne` may leave it out, because nothing else needs it
//   unconfirmed  why it can't go public yet. As long as that is there, `bauen.mjs --fertig` only builds the page without it
//   credit what the page of sources says about it, unless places/de/oelde/place.json does: name, url, license and what it is used for
//   load   (get, now, notes, stored) => the few things the page needs, as plain data. It runs at Cloudflare, with 10 ms of computing time and
//          at most 40 questions. `get(url)` gives JSON, and `get(url, { as: "text" })` text. When it throws, the source has failed.
//          What a source writes into `notes` it finds there next time, unless nobody asked for some minutes. `get(url, { key: ["x-api-key", "NAME"] })` sends the key that the
//          operator stored under that name at Cloudflare, if there is one, and asks again without it when it is refused. Keys never go into
//          the code. `stored(id)` reads what `take` has put into the storage BRIEFKASTEN as "<name of the source>-<id>", and nothing else.
//   take   only for a source that nobody asks because it sends by itself, such as pegel.js: (request, { env }) => the answer to what comes
//          in under /post/<name of the source>. It has to check by itself who sends
import { a2 } from "./a2.js";
import { flug } from "./flug.js";
import { iss } from "./iss.js";
import { laden } from "./laden.js";
import { pegel } from "./pegel.js";
import { warnung } from "./warnung.js";
import { wetter } from "./wetter.js";

/** `bauen.mjs --ohne=a2` leaves one out. */
const without = typeof OHNE === "undefined" ? [] : OHNE;
export const SOURCES = Object.fromEntries(Object.entries({ laden, a2, flug, iss, pegel, warnung, wetter }).filter(([id]) => !without.includes(id)));
