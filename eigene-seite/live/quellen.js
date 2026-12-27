// Everything the map shows live, by its address under /live/. Each source is a file of its own, with
//   every  seconds between two questions to the provider, for all visitors together
//   keep   seconds after which an answer is too old to show, when no new one comes
//   about  what the privacy page says about it, in German and as HTML
//   optional  whether `bauen.mjs --ohne` may leave it out, because nothing else needs it
//   credit what the page of sources says about it, unless places/de/oelde/place.json does: name, url, license and what it is used for
//   load   (get, now) => the few things the page needs, as plain data. It runs at Cloudflare, with 10 ms of computing time and
//          at most 40 questions. `get(url)` gives JSON, and `get(url, { as: "text" })` text. When it throws, the source has failed.
import { a2 } from "./a2.js";
import { laden } from "./laden.js";
import { wetter } from "./wetter.js";

/** `bauen.mjs --ohne=a2` leaves one out. */
const without = typeof OHNE === "undefined" ? [] : OHNE;
export const SOURCES = Object.fromEntries(Object.entries({ laden, a2, wetter }).filter(([id]) => !without.includes(id)));
