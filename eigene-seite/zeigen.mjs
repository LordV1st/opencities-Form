// Shows the finished page at http://localhost:4100, the way Cloudflare Pages serves it: addresses without .html, the
// rules in _headers, 404.html for what isn't there, and _worker.js for the live data under /live/ and the letters under /post/.
//   node eigene-seite/zeigen.mjs
// Letters stay until this program ends. They can be read at http://localhost:4100/eingang with the password that it prints.
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".txt": "text/plain; charset=utf-8", ".webmanifest": "application/manifest+json", ".glb": "model/gltf-binary" };
/** Cloudflare's cache, as far as the program needs it. `all` holds what lies in it. */
export const cache = () => { const all = new Map(); return { all, match: async (key) => all.get(key)?.clone(), put: async (key, answer) => { all.set(key, answer); } }; };
/** Cloudflare's storage for letters, as far as live/post.js needs it. It is empty again when the program ends. */
export const box = () => {
  const all = new Map();
  return {
    put: async (name, value, { metadata } = {}) => { all.set(name, { value: new Blob([value]), metadata }); },
    get: async (name, as) => { const value = all.get(name)?.value; return !value ? null : as === "json" ? JSON.parse(await value.text()) : value.arrayBuffer(); },
    list: async ({ prefix = "", limit = 1000 } = {}) => ({ keys: [...all].filter(([name]) => name.startsWith(prefix)).sort(([a], [b]) => (a < b ? -1 : 1)).slice(0, limit).map(([name, { metadata }]) => ({ name, metadata })) }),
    delete: async (name) => { all.delete(name); },
  };
};
export const PASSWORD = "nur-zum-Ausprobieren", /** What a sensor sends along. */ GAUGE_PASSWORD = "nur-zum-Ausprobieren-Pegel", /** How many centimeters a sensor hangs over the bed while nobody has measured it. */ GAUGE_HANGS = 200;
/** What a sensor that hangs over the water says when it stands so many centimeters high. */
export const saidAt = ({ hangs, scale }, level) => Math.round(((hangs ?? GAUGE_HANGS) - level) / scale);
/** Shows a folder at a port. */
export function serve(folder, port) {
  const rules = [], pattern = (path) => new RegExp(`^${path.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replaceAll("*", ".*")}$`);
  // What the operator sets up at Cloudflare.
  const env = { BRIEFKASTEN: box(), EINGANG_PASSWORT: PASSWORD, PEGEL_PASSWORT: GAUGE_PASSWORD, PEGEL_PROBE: GAUGE_HANGS };
  for (const line of (existsSync(join(folder, "_headers")) ? readFileSync(join(folder, "_headers"), "utf8") : "").split("\n")) {
    if (/^\S/.test(line)) rules.push([pattern(line.trim()), []]);
    else if (line.trim()) { const [, name, value] = line.match(/^\s+([^:]+):\s*(.*)$/); rules.at(-1)[1].push([name, value]); }
  }
  const isFile = (f) => existsSync(f) && statSync(f).isFile(), worker = isFile(join(folder, "_worker.js")) ? import(`${pathToFileURL(join(folder, "_worker.js"))}?${statSync(join(folder, "_worker.js")).mtimeMs}`) : null;
  // Only for these paths Cloudflare asks the program.
  const routes = worker ? JSON.parse(readFileSync(join(folder, "_routes.json"), "utf8")).include.map(pattern) : [];
  globalThis.caches ??= { default: cache() };
  return new Promise((ready) => {
    const server = createServer(async (req, res) => {
      const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
      if (routes.some((route) => route.test(path))) {
        const body = [];
        for await (const part of req) body.push(part);
        const answer = await (await worker).default.fetch(new Request(`http://localhost:${port}${req.url}`, { method: req.method, headers: req.headers, ...(body.length && { body: Buffer.concat(body) }) }), env, { waitUntil() {} });
        return res.writeHead(answer.status, Object.fromEntries(answer.headers)).end(Buffer.from(await answer.arrayBuffer()));
      }
      if (path.endsWith(".html")) return res.writeHead(308, { Location: path.replace(/(index)?\.html$/, "") }).end();
      let file = join(folder, normalize(path === "/" ? "/index.html" : path)), code = 200;
      if (!isFile(file)) file += ".html";
      if (!isFile(file) || ["/_headers", "/_worker.js", "/_routes.json"].includes(path)) { file = join(folder, "404.html"); code = 404; }
      const type = TYPES[extname(file)] ?? "application/octet-stream", raw = readFileSync(file), small = /text|json|javascript|svg/.test(type) && /gzip/.test(req.headers["accept-encoding"] ?? "") ? gzipSync(raw, { level: 5 }) : null, body = small ?? raw;
      const headers = { "Content-Type": type, "Content-Length": body.length, "Cache-Control": "public, max-age=0, must-revalidate", ...(small && { "Content-Encoding": "gzip" }) };
      for (const [rule, set] of rules) if (rule.test(path)) for (const [name, value] of set) headers[name] = value;
      res.writeHead(code, headers).end(body);
    }).listen(port, () => ready(server));
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await serve(join(dirname(fileURLToPath(import.meta.url)), "../.cache/eigene-seite/oelde"), 4100);
  console.log(`http://localhost:4100, and the inbox at http://localhost:4100/eingang with the password ${PASSWORD}`);
}
