// The one part of this page that runs at Cloudflare. It asks the providers of live data, keeps each answer for a while and gives
// it to every visitor, so that no provider sees who looks at the map. The privacy page says so, so keep it true: nothing about a
// visitor may ever go into a question. What visitors send themselves comes in under /post/, see post.js. `bauen.mjs` makes it
// `_worker.js`, and `_routes.json` lets it run for these two alone, because Cloudflare's free plan counts only those requests, up
// to 100,000 a day. Everything else stays a plain file.
import { foreign, reply } from "./antwort.js";
import { letters } from "./post.js";
import { SOURCES } from "./quellen.js";

/** Says that a program asks, and nothing about who runs it. */
const AGENT = "live-map-cache/1.0";
/** After a failure it waits this long, or as long as usual if that is shorter. Milliseconds. */
const PAUSE = 60_000;
/** How long one question to a provider may take at most, with all its parts. Milliseconds. */
const ASKING = 20_000;

/** Asks a provider. Every question is the same for all visitors, and none of their headers go along. `key` is a header and the name of what the operator stored for it at Cloudflare, and without that, or when the provider refuses it, the question goes out without a key. No source ever holds one. `patience` says how long to wait, in milliseconds. */
const asker = (ask, env) => async (url, { as = "json", key: [header, name] = [], patience = 8000 } = {}) => {
  // What was published together with the page lies at Cloudflare itself.
  const from = url.startsWith("/") ? (path, more) => env.ASSETS.fetch(new Request(new URL(path, "https://page"), more)) : ask;
  const secret = env[name], put = (known) => from(url, { headers: { "User-Agent": AGENT, ...(known && { [header]: known }) }, signal: AbortSignal.timeout(patience) });
  let answer = await put(secret);
  // A key can run out or be refused. That must not leave the page with less than it gets without one. Cloudflare's log says why.
  if (secret && [401, 403].includes(answer.status)) {
    console.warn(`${name}: ${answer.status} ${(await answer.text()).replaceAll(secret, "…").slice(0, 200)}`);
    answer = await put();
  }
  if (!answer.ok) { await answer.body?.cancel(); throw new Error(`${answer.status} from ${new URL(url, "https://page").host}`); }
  return answer[as]();
};

/**
 * Answers one request for live data. `keep` holds the last answer of each source: `match` and `put`, as Cloudflare's cache has them.
 * The answer has the time `at` which the provider was asked, the time `now`, and how many seconds until it is worth asking again.
 * When a provider has no answer, the last one goes out again with `failed` and its old time, and the page decides how old is too old.
 * With each answer it keeps the notes of its source, which never go out.
 * `env` holds what the operator stored at Cloudflare, such as a key.
 */
export async function answer(request, { sources = SOURCES, keep, env = {}, ask = fetch, now = Date.now(), later = () => {} }) {
  const url = new URL(request.url), name = url.pathname.replace(/^\/live\//, ""), source = Object.hasOwn(sources, name) ? sources[name] : null;
  if (source?.local && !env.VRR_TEST) return reply({ error: "VRR test access is local only" }, 503);
  if (!source) return reply({ error: "Unknown" }, 404);
  if (request.method !== "GET") return reply({ error: "Only GET" }, 405);
  // Other sites can ask the providers themselves. Browsers that don't say where a question comes from still get their answer.
  if (foreign(request)) return reply({ error: "Only for this page" }, 403);
  const key = `${url.origin}/live/${name}`, kept = await keep.match(key), last = kept ? await kept.json() : null;
  const give = ({ at, next, failed, data }) => reply({ at, now, next: Math.max(1, Math.ceil((next - now) / 1000)), keep: source.keep, failed, data });
  if (last && now < last.next) return give(last);
  // The old answer stays as long as it may still be shown.
  const store = (it) => keep.put(key, new Response(JSON.stringify(it), { headers: { "Cache-Control": `max-age=${Math.max(source.keep, source.every) + 60}` } }));
  // Whoever comes while the provider thinks about it gets the last answer again, so that not everyone asks at once.
  if (last) await store({ ...last, next: now + ASKING });
  const notes = last?.notes ?? {};
  let made;
  try {
    const data = await source.load(asker(ask, env), now, notes, env);
    made = { at: data?.oldest ?? now, next: now + source.every * 1000, failed: false, data, notes };
  }
  catch (error) { console.warn(`${name}: ${error.message}`); made = { at: last?.at ?? 0, next: now + Math.min(PAUSE, source.every * 1000), failed: true, data: last?.data ?? null, notes }; }
  later(store(made));
  return give(made);
}

export default {
  async fetch(request, env, context) {
    const { pathname } = new URL(request.url), keep = caches.default, later = (work) => context.waitUntil(work);
    if (pathname.startsWith("/post/")) return letters(request, { env, keep, later });
    if (!pathname.startsWith("/live/")) return env.ASSETS.fetch(request);
    return answer(request, { env, keep, later });
  },
};
