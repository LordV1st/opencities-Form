// Shows the finished page at http://localhost:4100, the way Cloudflare Pages serves it: addresses without .html, the
// rules in _headers, and 404.html for what isn't there.
//   node eigene-seite/zeigen.mjs
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".txt": "text/plain; charset=utf-8", ".glb": "model/gltf-binary" };
export function serve(folder, port) {
  const rules = [];
  for (const line of (existsSync(join(folder, "_headers")) ? readFileSync(join(folder, "_headers"), "utf8") : "").split("\n")) {
    if (/^\S/.test(line)) rules.push([new RegExp(`^${line.trim().replace(/[.+?^${}()|[\]\\]/g, "\\$&").replaceAll("*", ".*")}$`), []]);
    else if (line.trim()) { const [, name, value] = line.match(/^\s+([^:]+):\s*(.*)$/); rules.at(-1)[1].push([name, value]); }
  }
  const isFile = (f) => existsSync(f) && statSync(f).isFile();
  return new Promise((ready) => {
    const server = createServer((req, res) => {
      const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
      if (path.endsWith(".html")) return res.writeHead(308, { Location: path.replace(/(index)?\.html$/, "") }).end();
      let file = join(folder, normalize(path === "/" ? "/index.html" : path)), code = 200;
      if (!isFile(file)) file += ".html";
      if (!isFile(file) || path === "/_headers") { file = join(folder, "404.html"); code = 404; }
      const type = TYPES[extname(file)] ?? "application/octet-stream", raw = readFileSync(file), small = /text|json|javascript|svg/.test(type) && /gzip/.test(req.headers["accept-encoding"] ?? "") ? gzipSync(raw, { level: 5 }) : null, body = small ?? raw;
      const headers = { "Content-Type": type, "Content-Length": body.length, "Cache-Control": "public, max-age=0, must-revalidate", ...(small && { "Content-Encoding": "gzip" }) };
      for (const [rule, set] of rules) if (rule.test(path)) for (const [name, value] of set) headers[name] = value;
      res.writeHead(code, headers).end(body);
    }).listen(port, () => ready(server));
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await serve(join(dirname(fileURLToPath(import.meta.url)), "../.cache/eigene-seite/oelde"), 4100);
  console.log("http://localhost:4100");
}
