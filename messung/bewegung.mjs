// Misst auf einem Mac mit echter Grafikkarte, was weniger Pixel während der Bewegung bringen (Idee aus Pull Request 7).
//   node bewegung.mjs            alles, zwei Runden
//   RUNDEN=1 node bewegung.mjs   die halbe Zeit
// Braucht playwright oder playwright-core in einem node_modules daneben oder darüber. CHANNEL=chrome nimmt das eigene Chrome.
// Es öffnet nur einen eigenen Browser ohne Fenster und einen Server auf diesem Rechner. Was nicht im Paket liegt, liest es von der öffentlichen Seite und merkt es sich in „speicher“. Am Projekt ändert es nichts.
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, extname, join } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const need = createRequire(import.meta.url), { chromium } = (() => { try { return need("playwright"); } catch { return need("playwright-core"); } })();
const here = dirname(fileURLToPath(import.meta.url)), FROM = process.env.VON ?? "https://oelde-in-3d.pages.dev", LOCAL = process.env.ORDNER, store = join(here, "speicher"), rounds = Number(process.env.RUNDEN ?? 2), quick = Boolean(process.env.PROBE);
mkdirSync(store, { recursive: true }); mkdirSync(join(here, "bilder"), { recursive: true });
const TYPES = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html; charset=utf-8", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
let asked = Date.now(); const missing = new Set(), lacks = (what) => { if (!missing.has(what)) { missing.add(what); console.log(`NICHT DA: ${what}`); } };
const server = createServer(async (q, r) => {
  asked = Date.now();
  const url = new URL(q.url, "http://x"), path = url.pathname === "/" ? "/index.html" : decodeURIComponent(url.pathname), own = join(here, "seite", path), type = TYPES[extname(path)];
  const send = (status, body, kind) => { asked = Date.now(); r.writeHead(status, { "content-type": kind ?? "application/octet-stream", "cache-control": "no-store" }); r.end(body); };
  if (q.method !== "GET" && q.method !== "HEAD") return send(204, "");
  if (existsSync(own) && extname(path)) return send(200, readFileSync(own), type);
  if (LOCAL && existsSync(join(LOCAL, path)) && extname(path)) return send(200, readFileSync(join(LOCAL, path)), type);
  // Kein Wetter von heute, sonst weht in jeder Runde ein anderer Wind.
  if (path.startsWith("/live/")) return send(200, JSON.stringify({ at: Date.now(), now: Date.now(), next: 600, keep: 2700, failed: true, data: null }), "application/json");
  const key = join(store, createHash("sha256").update(path + url.search).digest("hex").slice(0, 24));
  if (existsSync(key)) { const { status, kind } = JSON.parse(readFileSync(`${key}.json`)); return send(status, readFileSync(key), kind); }
  if (LOCAL) { lacks(path); return send(404, ""); }
  try {
    const got = await fetch(FROM + url.pathname + url.search), body = Buffer.from(await got.arrayBuffer()), kind = got.headers.get("content-type");
    if (got.ok) { writeFileSync(key, body); writeFileSync(`${key}.json`, JSON.stringify({ status: got.status, kind, path })); } else lacks(`${got.status} ${path}`);
    send(got.status, body, kind);
  } catch (e) { lacks(`${e.message} ${path}`); send(502, ""); }
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const home = `http://localhost:${server.address().port}`, wait = (ms) => new Promise((r) => setTimeout(r, ms)), middle = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
const DEVICES = { Computer: { viewport: { width: 1710, height: 985 }, deviceScaleFactor: 2 }, "Handygröße": { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true } };
if (quick) { DEVICES.Computer = { viewport: { width: 400, height: 260 }, deviceScaleFactor: 2 }; }
// Breite, Länge, Blickrichtung, Abstand in Metern, Neigung, Höhe über dem Boden, Tag im Jahr (nur beim Wald im Herbst).
const VIEWS = { "Innenstadt von oben": [51.8255, 8.1435, 62, 270, 0.2, 0], "Marktplatz nah": [51.8255, 8.1435, 62, 60, 0.3, 4], "Marktplatz zu Fuß": "fuss", "Weit weg": [51.8262, 8.1445, 0, 2200, 0.45, 0], "Wald im Herbst": [51.81051, 8.16407, 60, 40, 0.3, 4, 316] };
const RATIOS = [2, 1.5, 1, 0.75], fixed = {}, moves = {}, smooth = {}, add = (to, a, b, v) => ((to[a] ??= {})[b] ??= []).push(v);
const grafik = process.env.GRAFIK ?? "metal", browser = await chromium.launch({ channel: process.env.CHANNEL, args: [`--use-angle=${grafik}`, grafik === "swiftshader" ? "--enable-unsafe-swiftshader" : "--enable-gpu", "--ignore-gpu-blocklist"] });
const began = Date.now(); let chip = "";
for (let round = 0; round < rounds; round++) for (const device of (process.env.GERAETE ?? Object.keys(DEVICES).join()).split(",")) {
  const context = await browser.newContext({ ...DEVICES[device], locale: "de-DE", timezoneId: "Europe/Berlin" }), page = await context.newPage();
  page.on("pageerror", (e) => console.log("FEHLER", e.message));
  await page.addInitScript(() => {
    // Die Uhr der Seite stellt das Licht jede Minute auf jetzt. Beim Messen soll es Nachmittag bleiben.
    const every = window.setInterval; window.setInterval = (f, ms, ...rest) => (ms === 60_000 ? 0 : every(f, ms, ...rest));
    const GL = WebGL2RenderingContext.prototype, old = GL.drawElements; GL.drawElements = function (...a) { window.messGl ??= this.canvas.closest?.("#city") ? this : undefined; return old.apply(this, a); };
  });
  await page.goto(`${home}/`);
  await page.waitForFunction(() => window.oelde, null, { timeout: 180_000, polling: 50 });
  chip ||= await page.evaluate(() => { const gl = document.createElement("canvas").getContext("webgl2"), e = gl.getExtension("WEBGL_debug_renderer_info"); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : "?"; });
  for (const [view, camera] of Object.entries(VIEWS)) {
    if (process.env.ANSICHTEN && !process.env.ANSICHTEN.split("|").includes(view)) continue;
    if (Array.isArray(camera)) {
      if (await page.evaluate(() => document.body.classList.contains("roams"))) { await page.keyboard.press("Escape"); await page.waitForFunction(() => !document.body.classList.contains("roams"), null, { timeout: 30_000 }); }
      await page.evaluate(async ([lat, lon, facing, distance, rise, lift, day]) => { oelde.time("afternoon"); oelde.weather({ clouds: 0.3, wind: { from: 240, speed: 5, gusts: 9 } }); oelde.setCamera({ at: [lat, lon], facing, distance, rise, lift }); await oelde.calendar(day ? { day } : null); }, camera);
    } else { await page.evaluate(() => document.querySelector("#go").click()); await page.waitForFunction(() => document.body.classList.contains("roams"), null, { timeout: 120_000 }); }
    await wait(2500);
    for (let was = "", since = Date.now(), start = since; Date.now() - Math.max(since, asked) < 2500 && Date.now() - start < 25_000; await wait(250)) { const now = await page.evaluate(() => JSON.stringify([oelde.closeStatus().map((s) => s.name).sort(), oelde.treeStatus()])); if (now !== was) { was = now; since = Date.now(); } }
    const got = await page.evaluate(async ({ camera, RATIOS, round, quick }) => {
      const gl = window.messGl, real = window.requestAnimationFrame, px = new Uint8Array(4), line = new MessageChannel(), next = () => new Promise((r) => { line.port1.onmessage = r; line.port2.postMessage(0); }), middle = (l) => [...l].sort((a, b) => a - b)[l.length >> 1], sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      let queue = [];
      const hold = () => { window.requestAnimationFrame = (f) => { queue.push(f); return queue.length; }; }, free = () => { window.requestAnimationFrame = real; const q = queue; queue = []; for (const f of q) real(f); };
      // Ein Bild, ohne auf den Bildschirm zu warten. Es endet, wenn die Grafikkarte damit fertig ist.
      const one = async () => {
        if (!queue.length) oelde.zoom(1);
        const now = queue, t = performance.now(); queue = []; for (const f of now) f(t);
        const mid = performance.now(); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        const end = performance.now(); await next(); return { ms: end - t, own: mid - t, width: gl.drawingBufferWidth };
      };
      const out = { fixed: {}, moves: {}, smooth: {}, size: [] };
      hold(); await sleep(300);
      // 1. Dasselbe Bild mit verschieden vielen Pixeln, hin und zurück, damit ein wärmer werdender Mac nichts verfälscht.
      const times = {}, owns = {};
      for (const r of [...RATIOS, ...[...RATIOS].reverse()]) { oelde.motion(r); for (let i = 0; i < (quick ? 1 : 15); i++) await one(); for (let i = 0; i < (quick ? 1 : 40); i++) { const f = await one(); (times[r] ??= []).push(f.ms); (owns[r] ??= []).push(f.own); if (!i) out.size[RATIOS.indexOf(r)] = f.width; } }
      for (const r of RATIOS) out.fixed[r] = [middle(times[r]), middle(owns[r])];
      if (Array.isArray(camera)) {
        const [lat, lon, facing, distance, rise, lift] = camera, swing = (ms) => { const k = (ms / 1500) % 2; return facing + 12 * (k < 1 ? k : 2 - k); }, turn = (ms) => oelde.setCamera({ at: [lat, lon], facing: swing(ms), distance, rise, lift });
        const modes = round % 2 ? ["pr7", "off"] : ["off", "pr7"];
        // 2. Drehen und anhalten, Bild für Bild: was kostet das Umschalten selbst?
        for (const mode of modes) {
          oelde.motion(mode); for (let i = 0; i < 5; i++) await one(); await sleep(260); await one();
          const first = [], during = [], back = [];
          for (let go = 0; go < (quick ? 1 : 8); go++) {
            const t0 = performance.now();
            for (let i = 0; i < (quick ? 3 : 25); i++) { turn(go * 300 + performance.now() - t0); const f = await one(); (i ? during : first).push(f.ms); if (mode === "pr7" && i === 1) out.low = f.width; }
            for (let i = 0; i < 3; i++) await one();
            await sleep(260); const f = await one(); back.push(f.ms); if (mode === "pr7") out.full = f.width; for (let i = 0; i < 5; i++) await one();
          }
          out.moves[mode] = { first: middle(first), worstFirst: Math.max(...first), during: middle(during), back: middle(back), worstBack: Math.max(...back) };
        }
        free();
        // 3. Vier Sekunden Drehen im echten Takt des Bildschirms: kommen die Bilder gleichmäßig?
        for (const mode of modes) {
          oelde.motion(mode); await sleep(400); const t = [];
          await new Promise((done) => { const t0 = performance.now(), step = (now) => { t.push(now); if (now - t0 > (quick ? 1500 : 4500)) return done(); turn(now - t0); real(step); }; real(step); });
          const gaps = t.slice(1).map((v, i) => v - t[i]).slice(quick ? 0 : 10), sum = gaps.reduce((a, b) => a + b, 0), sorted = [...gaps].sort((a, b) => a - b);
          out.smooth[mode] = { fps: (1000 * gaps.length) / sum, p95: sorted[Math.floor(gaps.length * 0.95)], late: gaps.filter((g) => g > 20).length / gaps.length };
        }
        turn(0);
      } else free();
      oelde.motion("off");
      return out;
    }, { camera, RATIOS, round, quick });
    const key = `${device} | ${view}`;
    for (const r of RATIOS) add(fixed, key, r, got.fixed[r]);
    for (const m of Object.keys(got.moves)) { add(moves, key, m, got.moves[m]); add(smooth, key, m, got.smooth[m]); }
    console.log(`Runde ${round + 1}, ${key}: ${RATIOS.map((r, i) => `${got.size[i]} px ${got.fixed[r][0].toFixed(1)} ms (Seite ${got.fixed[r][1].toFixed(1)})`).join(", ")}${got.low ? `; PR 7 schaltet ${got.full} auf ${got.low}` : ""}`);
    if (!round) for (const r of [2, 1.5, 1]) { await page.evaluate((r) => oelde.motion(r), r); await wait(500); await page.evaluate(() => oelde.pause(true)); await wait(200); await page.screenshot({ path: join(here, "bilder", `${device}-${view.replaceAll(" ", "-")}-${String(r).replace(".", "_")}.jpg`), type: "jpeg", quality: 90, timeout: 120_000 }); await page.evaluate(() => { oelde.pause(false); oelde.motion("off"); }); }
  }
  await context.close(); console.log(`  ${device} fertig, im Ganzen ${Math.round((Date.now() - began) / 1000)} s`);
}
await browser.close(); server.close();
const avg = (l, f) => l.map(f).reduce((a, b) => a + b, 0) / l.length, n = (v, d = 1) => v.toFixed(d), cell = (s) => String(s).padEnd(22);
const out = [`Grafik: ${chip}`, "", "1. Ein Bild in ms, je nach Pixeln für einen Punkt der Seite (Mittel der Runden, in Klammern der Anteil der Seite selbst)", cell("").padEnd(34) + RATIOS.map(cell).join("")];
for (const [k, by] of Object.entries(fixed)) out.push(k.padEnd(34) + RATIOS.map((r) => cell(`${n(avg(by[r], (x) => x[0]))} (${n(avg(by[r], (x) => x[1]))}) ±${n((Math.max(...by[r].map((x) => x[0])) - Math.min(...by[r].map((x) => x[0]))) / 2)}`)).join(""));
out.push("", "2. Drehen und anhalten, in ms: erstes Bild der Bewegung (schlimmstes), während der Drehung, erstes Bild nach dem Anhalten (schlimmstes)");
for (const [k, by] of Object.entries(moves)) for (const m of ["off", "pr7"]) out.push(`${k.padEnd(34)}${(m === "off" ? "ohne" : "mit PR 7").padEnd(10)}${n(avg(by[m], (x) => x.first))} (${n(Math.max(...by[m].map((x) => x.worstFirst)))})   ${n(avg(by[m], (x) => x.during))}   ${n(avg(by[m], (x) => x.back))} (${n(Math.max(...by[m].map((x) => x.worstBack)))})`);
out.push("", "3. Drehen im Takt des Bildschirms: Bilder je Sekunde, 95 von 100 Bildern kamen schneller als, Anteil über 20 ms");
for (const [k, by] of Object.entries(smooth)) for (const m of ["off", "pr7"]) out.push(`${k.padEnd(34)}${(m === "off" ? "ohne" : "mit PR 7").padEnd(10)}${n(avg(by[m], (x) => x.fps))}   ${n(avg(by[m], (x) => x.p95))} ms   ${n(avg(by[m], (x) => x.late) * 100, 0)} %`);
if (missing.size) out.push("", `Nicht da: ${[...missing].slice(0, 20).join(", ")}`);
console.log(`\n${out.join("\n")}`);
writeFileSync(join(here, "ergebnis.txt"), out.join("\n")); writeFileSync(join(here, "ergebnis.json"), JSON.stringify({ chip, fixed, moves, smooth }));
