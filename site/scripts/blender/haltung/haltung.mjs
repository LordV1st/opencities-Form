// Takes one moment out of a model that moves, for Blender.
//   node haltung.mjs model.glb land_idle_A0 0.4 out.glb       # the movement whose name holds "land_idle_A0", after 0.4 seconds
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const [model, clip, at, out] = process.argv.slice(2);
if (!out) { console.error("Name the model, the movement, the second and the new file."); process.exit(1); }
const { outputFiles: [{ contents }] } = await build({ entryPoints: [join(dirname(fileURLToPath(import.meta.url)), "main.js")], bundle: true, format: "esm", target: "es2022", write: false });
const files = { "/": ["text/html", "<!doctype html><script type=module src=app.js></script>"], "/app.js": ["text/javascript", contents], "/model.glb": ["model/gltf-binary", readFileSync(model)] };
const server = createServer(({ url }, answer) => { const file = files[url.split("?")[0]]; answer.writeHead(file ? 200 : 404, { "content-type": file?.[0] ?? "text/plain" }); answer.end(file?.[1]); }).listen(0);
const browser = await chromium.launch({ channel: process.env.CHANNEL }), page = await browser.newPage();
page.on("pageerror", (e) => console.error(e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/?clip=${clip}&at=${at}`);
await page.waitForFunction("window.ready", null, { timeout: 60000 });
writeFileSync(out, Buffer.from(await page.evaluate("ready"), "base64"));
await browser.close();
server.close();
