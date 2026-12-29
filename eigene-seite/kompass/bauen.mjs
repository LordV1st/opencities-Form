// Builds the page that checks a phone's compass, as a folder of its own for a preview. See README.md in the folder above.
//   node eigene-seite/kompass/bauen.mjs
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const here = dirname(fileURLToPath(import.meta.url)), out = join(here, "../../.cache/eigene-seite/kompass");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const name of ["index.html", "kompass.css"]) cpSync(join(here, name), join(out, name));
await build({ entryPoints: [join(here, "kompass.js")], bundle: true, minify: true, format: "esm", target: "es2022", logLevel: "warning", outdir: out });
writeFileSync(join(out, "_headers"), "/*\n  Content-Security-Policy: default-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n  Referrer-Policy: no-referrer\n  X-Content-Type-Options: nosniff\n  X-Robots-Tag: noindex\n");
console.log(out);
