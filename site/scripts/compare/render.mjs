// Opens page.js without a window and lets it draw models. draw.py starts it with a folder for the pictures, the spot on the map
// that everything is measured from, or null, and the models. It answers with a line that says how large they are. After that, each
// line it gets is a list of pictures, { model, camera, light, name }, and it answers with an empty one when they are in the folder.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { basename, dirname, extname, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const [folder, origin, ...models] = process.argv.slice(2), names = models.map((file, i) => `${i}${extname(file)}`);
const { outputFiles: [{ contents }] } = await build({ entryPoints: [join(dirname(fileURLToPath(import.meta.url)), "page.js")], bundle: true, format: "esm", target: "es2022", write: false, logLevel: "error" });
const files = { "/": ["text/html", "<!doctype html><script type=module src=app.js></script>"], "/app.js": ["text/javascript", contents] };
models.forEach((file, i) => { files[`/${names[i]}`] = ["application/octet-stream", readFileSync(file)]; });
const server = createServer(async (ask, answer) => {
  if (ask.method === "POST") {
    writeFileSync(join(folder, basename(ask.url)), Buffer.concat(await ask.toArray()));
    return void answer.end();
  }
  const file = files[ask.url];
  answer.writeHead(file ? 200 : 404, { "content-type": file?.[0] ?? "text/plain" });
  answer.end(file?.[1]);
}).listen(0, "127.0.0.1");

// Cloud containers bring a browser of their own, which isn't the version that playwright-core asks for.
const CLOUD = "/opt/pw-browsers/chromium", own = process.env.CHANNEL ? { channel: process.env.CHANNEL } : existsSync(CLOUD) ? { executablePath: CLOUD } : {};
const browser = await chromium.launch({ ...own, args: ["--enable-gpu", "--ignore-gpu-blocklist", ...(process.platform === "darwin" ? ["--use-angle=metal"] : [])] });
try {
  const page = await browser.newPage(), sizes = [];
  page.on("pageerror", (e) => console.error(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  for (const name of names) sizes.push(await page.evaluate(([n, at]) => window.load(n, at), [name, JSON.parse(origin)]));
  console.log(JSON.stringify(sizes));
  for await (const line of createInterface({ input: process.stdin })) {
    for (const { model, camera, light, name } of JSON.parse(line)) await page.evaluate((what) => window.take(...what), [names[model], camera, light, name]);
    console.log();
  }
} finally {
  await browser.close();
  server.close();
}
