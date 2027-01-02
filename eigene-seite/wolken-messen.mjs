// Misst, was die Wolkenschatten je Bild kosten, im schnellen Wechsel mit und ohne. Aufruf: node eigene-seite/wolken-messen.mjs [Adresse] [Runden] [Bilder je Block]
import { chromium } from "playwright-core";
const [home = "https://wolkenschatten.oelde-in-3d.pages.dev", rounds = 8, frames = 60, soft] = process.argv.slice(2);
const VIEWS = { "weit weg, 14 km": "51.8251,8.1452,215,14000,0.55,0", "ueber der Stadt, 2 km": "51.8262,8.1437,235,2000,0.8,30", "Startblick, 420 m": "51.8262,8.1437,30,420,0.12,30", "nah, 60 m": "51.8262,8.1437,235,60,0.5,10" };
const DEVICES = { handy: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, computer: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 } };
const b = await chromium.launch(soft ? { executablePath: "/opt/pw-browsers/chromium", args: ["--no-sandbox"] } : { channel: "chrome", headless: false, args: ["--disable-frame-rate-limit", "--disable-gpu-vsync", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"] });
const hook = () => {
  const P = WebGL2RenderingContext.prototype, shade = new WeakSet(), fine = new WeakSet(), m = (window.messung = { off: false, on: false, times: [], drawn: 0, calls: 0, once: [], w: 0, gl: null });
  const get = P.getUniformLocation; P.getUniformLocation = function (p, n) { const l = get.call(this, p, n); if (l && n === "uCloudShade") shade.add(l); if (l && n === "uFine") fine.add(l); return l; };
  const u4 = P.uniform4f; P.uniform4f = function (l, x, y, z, w) { if (l && shade.has(l)) { m.w = w; if (m.off) w = 0; } return u4.call(this, l, x, y, z, w); };
  let cloud = false; for (const f of ["uniform1i", "uniform1f"]) { const o = P[f]; P[f] = function (l, v) { if (l && fine.has(l)) cloud = v === -1; return o.call(this, l, v); }; }
  const px = new Uint8Array(4), done = (g) => g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px);
  for (const f of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) { const o = P[f]; P[f] = function (...a) {
    if (!(this.canvas instanceof HTMLCanvasElement)) return o.apply(this, a);
    m.gl ??= this; m.drawn++;
    if (!cloud) return o.apply(this, a);
    done(this); const t = performance.now(); o.apply(this, a); done(this); m.once.push(performance.now() - t); cloud = false;
  }; }
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) => raf((t) => {
    const before = m.drawn, start = performance.now(); f(t);
    if (!m.on || m.drawn - before < 20 || !m.gl) return;
    const g = m.gl, was = g.getParameter(g.FRAMEBUFFER_BINDING); g.bindFramebuffer(g.FRAMEBUFFER, null); done(g); g.bindFramebuffer(g.FRAMEBUFFER, was);
    m.calls = m.drawn - before; m.times.push(performance.now() - start);
  });
};
const mid = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; }, at = (a, q) => [...a].sort((x, y) => x - y)[Math.floor(a.length * q)];
const out = [];
for (const [device, options] of Object.entries(DEVICES)) for (const [name, view] of Object.entries(VIEWS)) {
  const c = await b.newContext(soft ? { viewport: { width: 200, height: 300 } } : options), p = await c.newPage(); p.on("pageerror", (e) => console.log("FEHLER", e.message));
  await p.addInitScript(hook); await p.goto(`${home}/#blick=${view}`); await p.waitForFunction(() => window.oelde, null, { timeout: 90000 }); await p.waitForTimeout(soft ? 5000 : 15000);
  /** Die Bildzeiten eines Blocks. Die ersten fuenf Bilder nach einem Wechsel zaehlen nicht. */
  const block = async (off) => { await p.evaluate((o) => { messung.off = o; messung.times = []; messung.on = true; window.oelde.pace(Infinity); }, off); await p.waitForFunction((n) => messung.times.length >= n + 5, +frames, { timeout: 60000 }); return p.evaluate(() => { messung.on = false; return messung.times.slice(5); }); };
  const mit = [], ohne = [], pairs = [];
  for (let i = 0; i < rounds; i++) { const first = i % 2 === 1, x = await block(first), y = await block(!first), [a, o] = first ? [y, x] : [x, y]; mit.push(...a); ohne.push(...o); pairs.push(mid(a) - mid(o)); }
  const info = await p.evaluate(() => { const g = messung.gl, e = g.getExtension("WEBGL_debug_renderer_info"); return { karte: g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER), staerke: +messung.w.toFixed(2), aufrufe: messung.calls, pixel: `${g.drawingBufferWidth}x${g.drawingBufferHeight}`, einmal: messung.once.map((t) => +t.toFixed(1)) }; });
  // Der echte Knopf: schoenes Wetter ohne Schatten, mit neuem Himmel.
  await p.evaluate(() => window.oelde.weather(null)); await p.waitForTimeout(soft ? 3000 : 10000); const schoen = await block(false);
  const r = { geraet: device, blick: name, mit: +mid(mit).toFixed(2), ohne: +mid(ohne).toFixed(2), mehr: +mid(pairs).toFixed(2), paare: pairs.map((x) => +x.toFixed(2)), mit95: +at(mit, 0.95).toFixed(2), ohne95: +at(ohne, 0.95).toFixed(2), schoen: +mid(schoen).toFixed(2), ...info };
  out.push(r); console.log(JSON.stringify(r)); await c.close(); if (soft) break;
}
await b.close();
