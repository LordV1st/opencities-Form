// Makes each place's card and share pictures from its own 3D view, with the site running.
//   node site/scripts/pictures.mjs [us/chicago ...]
// The pictures come closer than the opening view. ZOOM=0.85 stands further back, for a tower whose top would be cut off.
// VIEW="-33.857,151.2075,165,1500,0.16" pictures another view than the opening one: latitude, longitude, facing, distance and rise.
// With OUT="folder" it leaves the place's own pictures alone, and takes one JPEG of each VIEW, separated by spaces. A sixth number looks that many meters above the ground, TIME=night takes them after dark, and CLOCK sets the timetable of trains and buses, in seconds after midnight. PATIENCE is how many seconds it waits at most for the sharp ground, 40 if not set. SHARP=2 doubles the size.
// WALK="51.829,8.143,75,30.4" adds pictures by someone who stands in the street: latitude, longitude, facing, and height above the map's zero. AVATAR="/avatars,a" names the folder and the figure, and STAY how many milliseconds each spot gets to load.
import { existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";

const site = process.env.SITE ?? "http://localhost:3517", root = join(dirname(fileURLToPath(import.meta.url)), "../../places");
const all = readdirSync(root, { withFileTypes: true }).filter((c) => c.isDirectory()).flatMap((c) => readdirSync(join(root, c.name)).filter((p) => existsSync(join(root, c.name, p, "place.json"))).map((p) => `${c.name}/${p}`));
const wanted = process.argv.slice(2).length ? process.argv.slice(2) : all.filter((id) => !existsSync(join(root, id, "preview.jpg")));
const browser = await chromium.launch({ channel: process.env.CHANNEL, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
if (process.env.OUT) {
  const [id] = wanted, page = await browser.newPage({ viewport: { width: 1200, height: 700 }, deviceScaleFactor: Number(process.env.SHARP) || 1 }), poses = process.env.VIEW.split(" ").filter(Boolean).map((v) => { const [lat, lon, facing, distance, rise, lift] = v.split(",").map(Number); return { at: [lat, lon], facing, distance, rise, ...(lift !== undefined && { lift }) }; });
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") console.log(m.text().slice(0, 600)); });
  page.on("pageerror", (e) => console.log(e.message));
  await page.goto(`${site}/places/index.json`);
  await page.evaluate(async ([place, camera, time]) => {
    document.body.innerHTML = '<div id="city" style="position:fixed;inset:0"></div>';
    const { mountCity } = await import("/opencities.js");
    window.city = await new Promise((done, fail) => mountCity("#city", { place, base: "/places", camera, onReady: done, onError: fail }));
    if (time) window.city.time(time);
  }, [id, poses[0], process.env.TIME]);
  await page.waitForTimeout(Number(process.env.WAIT) || 9000);
  // The clock goes on while a picture loads, so it is set again right before each one. Trains load last, so it waits for them.
  const clock = async () => { if (process.env.CLOCK) await page.waitForFunction((t) => { window.city.buses(t); return window.city.trains(t) || !window.city.place.rails; }, Number(process.env.CLOCK), { timeout: 120_000, polling: 500 }).catch(() => console.log("The trains never came.")); };
  for (const [i, pose] of poses.entries()) {
    await page.evaluate((p) => window.city.setCamera(p), pose);
    await page.waitForTimeout(i ? 5000 : 3000);
    // The sharp ground arrives tile by tile around each new view.
    await page.waitForFunction(() => { const g = window.city.groundStatus?.(); return !g || !g.waiting; }, null, { timeout: Number(process.env.PATIENCE ?? 40) * 1000, polling: 500 }).catch(async () => console.log("The sharp ground was still loading:", JSON.stringify(await page.evaluate(() => window.city.groundStatus()))));
    await clock();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: join(process.env.OUT, `${id.split("/").at(-1)}-${i + 1}.jpg`), type: "jpeg", quality: 88, timeout: 120_000 });
    console.log(`Picture ${i + 1} of ${poses.length}`);
  }
  for (const [i, view] of (process.env.WALK ?? "").split(" ").filter(Boolean).entries()) {
    const [lat, lon, facing, up] = view.split(",").map(Number);
    await page.evaluate(async ([at, facing, up, folder, name]) => {
      if (window.walker) window.city.leave();
      window.walker = await window.city.explore(folder, name, at, facing, undefined, { y: up, facing: (-facing * Math.PI) / 180 });
      const [a, b] = window.city.place.center;
      window.walker.at.set((at[1] - b) * 111320 * Math.cos((a * Math.PI) / 180), up, (a - at[0]) * 111320);
    }, [[lat, lon], facing, up, ...(process.env.AVATAR ?? "/avatars,a").split(",")]);
    await page.waitForTimeout(Number(process.env.STAY) || 6000);
    await clock();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: join(process.env.OUT, `${id.split("/").at(-1)}-street-${i + 1}.jpg`), type: "jpeg", quality: 88, timeout: 120_000 });
    console.log(`Street picture ${i + 1}`);
  }
  await browser.close();
  process.exit();
}
for (const id of wanted) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
  if (process.env.VIEW) await page.route(`**/places/${id}/place.json`, async (route) => {
    const [lat, lon, facing, distance, rise] = process.env.VIEW.split(",").map(Number), response = await route.fetch();
    await route.fulfill({ response, json: { ...(await response.json()), view: { at: [lat, lon], facing, distance, rise } } });
  });
  await page.goto(`${site}/places/index.json`);
  await page.evaluate(async ([place, zoom]) => {
    document.body.innerHTML = '<div id="city" style="position:fixed;inset:0"></div>';
    const { mountCity } = await import("/opencities.js");
    await new Promise((done, fail) => mountCity("#city", { place, base: "/places", onReady: (c) => { c.zoom(zoom); c.complete().then(done); }, onError: fail }));
    document.querySelector("#city a").parentElement.remove();
  }, [id, Number(process.env.ZOOM) || 0.62]);
  await page.waitForTimeout(5000);
  const shot = await page.screenshot();
  await sharp(shot).resize(1200, 630).jpeg({ quality: 80, mozjpeg: true }).toFile(join(root, id, "preview.jpg"));
  await sharp(shot).extract({ left: 240, top: process.env.ZOOM ? 40 : 150, width: 1776, height: 1110 }).resize(480, 300).modulate({ brightness: 1.06, saturation: 1.18 }).webp({ quality: 74 }).toFile(join(root, id, "preview-small.webp"));
  await page.close();
  console.log(`${id} pictured`);
}
await browser.close();
