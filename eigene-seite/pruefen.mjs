// Opens the finished page in a browser, uses it like a visitor and takes pictures. It fails when the page asks another
// site for something, keeps anything on the device, breaks its own rules or shows an error.
//   node eigene-seite/pruefen.mjs handy     a phone
//   node eigene-seite/pruefen.mjs quer      a phone held sideways
//   node eigene-seite/pruefen.mjs computer
//   node eigene-seite/pruefen.mjs standort  a phone that says where it is and which way it points
//   node eigene-seite/pruefen.mjs saeulen [ionity,rathaus] [30] [6] [night]   only takes a picture of charging stations up close, one of each make if
//                                           none are named, from so many degrees beside their front and so many meters away. With "seite" instead
//                                           of the degrees, only the first post of each, from where the page looks at it
//   node eigene-seite/pruefen.mjs tastatur  a computer that someone uses with the keyboard alone, and GERAET=handy a phone. Nobody may lose their place
//   node eigene-seite/pruefen.mjs falten    the menu of a computer as a narrow strip and folded away, with what opens meanwhile, on foot, in the photo mode and in
//                                           windows that are too small for it
//   node eigene-seite/pruefen.mjs anhalten  a phone in a small window: whether everything stands still when someone asks for it, and whether taps are enough
//                                           to walk and to look around
//   node eigene-seite/pruefen.mjs schonen [pause,neustart,fuss,tafel]   a phone that nobody touches, until the map stops, and one that takes the memory for the graphics back: whether the page
//                                           starts again at the same spot, with its theme, and on foot
//   node eigene-seite/pruefen.mjs strassen  the names of the streets: switched on with the button, under "Mehr" and in the search, by day and at night, from close by and
//                                           far away, and what the page says when they can't be loaded. GERAET=computer does it on a computer
//   node eigene-seite/pruefen.mjs laden     a phone that asks which charging stations are free, with answers that stay the same
//   node eigene-seite/pruefen.mjs strom     only the power lines, which the long runs also look at, and GERAET=computer on a computer
//   node eigene-seite/pruefen.mjs wetter    the map in made-up weather: gray, half cloudy, clear, rain, snow, fog and without an answer.
//                                           Names behind it take only those, such as regen,nebel, and jetzt as the last one takes the real weather. GERAET=handy does it on a phone, and
//                                           BLICK=51.8,8.1,0,900,0.2,20 looks from there
//   node eigene-seite/pruefen.mjs warnung   made-up warnings of the weather service: none, one, two, one that runs out and no answer. With the strip below the
//                                           map, the page with the words, the way back, the photo mode, the keyboard and the trees. GERAET=computer does it on a computer
//   node eigene-seite/pruefen.mjs tageszeit the slider for the time of day, at a quarter past twelve on a day in December, and GERAET=handy on a phone
//   node eigene-seite/pruefen.mjs sonne [tag,viertel,themen]   where the sun stands: the search, other days and the slider, then the new quarter, one of its plots
//                                           and a walk there, and then themes with a light of their own, an old map, the TV mode and the way back.
//                                           GERAET=computer does it on a computer
//   node eigene-seite/pruefen.mjs foto      takes photos of the map and in the street, on a computer, and with GERAET=handy or quer on a phone. The finished
//                                           ones land beside the pictures of the page, and are compared with what the page showed
//   node eigene-seite/pruefen.mjs post [karte]  a letter with photos and a spot on the map, from the form to the inbox and out of it again. With "karte" only the
//                                           way there from the card of a plain house, and a box that is closed. GERAET=computer does it on a computer
//   node eigene-seite/pruefen.mjs eingang   the notifications of the inbox, with a made-up maker of the device. It takes seconds
//   node eigene-seite/pruefen.mjs zeit [1840,1962]  the old maps and photos, all of them if no year is named. GERAET=computer does it on a computer, and
//                                           BLICK=51.8,8.1,0,900,1,20 looks from there
//   node eigene-seite/pruefen.mjs regen     the water of heavy rain, the evening of 2015 and a walk through the water. GERAET=computer does it on a computer
//   node eigene-seite/pruefen.mjs himmel    a phone, with the events of an iPhone, that someone holds up to look for made-up aircraft
//   node eigene-seite/pruefen.mjs nachthimmel  a phone that someone holds up on a night in December 2026: a constellation, a planet, the moon that isn't up yet, the
//                                           space station and the way back
//   node eigene-seite/pruefen.mjs tiefe     the lift into the ground, from stop to stop, and every way out of it. GERAET=computer does it on a computer, and
//                                           FAHRT=1 lets it move instead of jump, which takes longer
//   node eigene-seite/pruefen.mjs laerm     the noise of the roads and the railway by day and at night, a tap, the sound on the map and on foot. GERAET=computer does it on a computer
//   node eigene-seite/pruefen.mjs hitze     a hot summer day at both times of the day, taps on the map and a cool place. GERAET=computer does it on a computer
//   node eigene-seite/pruefen.mjs einwohner the columns that say how many people live where, and taps on them. GERAET=computer does it on a computer
//   node eigene-seite/pruefen.mjs titel     long titles stay clear of the bar that a finger pulls: two real cards, and then the names of all plans and monuments
//   node eigene-seite/pruefen.mjs ziehen    the sheet of a phone under a finger: it follows, glides to the next stop, stays or goes away. It takes a minute
//   node eigene-seite/pruefen.mjs bauland   the new quarter with its model houses: the search, other colors, a free plot, the rules, the room for a house on
//                                           each plot, and someone who walks against a wall. GERAET=computer does it on a computer
//   node eigene-seite/pruefen.mjs schulen   how many learn at each school: the search, the list, the card of every school and of each of its houses, and the page of
//                                           sources. GERAET=computer does it on a computer
//   node eigene-seite/pruefen.mjs pendler   the lights of everybody who comes for work and who leaves, taps on them, the evening and the light of the day.
//                                           GERAET=computer does it on a computer
//   node eigene-seite/pruefen.mjs tiere     the animals: the search, the list of pictures, a tap on a square, the way to one that lives on the map, a tap on a deer without the theme, and one of them in the window that turns it.
//                                           GERAET=computer does it on a computer
//   node eigene-seite/pruefen.mjs schliessen [Müllabfuhr,Tiere]   opens the themes one after the other and closes them again, as handy and computer do near
//                                           their end. GERAET=computer does it on a computer
//   node eigene-seite/pruefen.mjs klima     the pillars on the market square, one for each year: the slider, a tap, the way to a pillar and a walk along them.
//                                           GERAET=computer does it on a computer
//   node eigene-seite/pruefen.mjs pegel     the sign of a gauge beside its stream: a message that the collector keeps, the button "Sensoren", the page, the sign, the card, an old value,
//                                           none, no answer and a walk to the sign. GERAET=computer does it on a computer
//   node eigene-seite/pruefen.mjs muell     the tours of the dustcarts: the search, another district, a ride along, and one that is broken off. GERAET=computer
//                                           does it on a computer
//   node eigene-seite/pruefen.mjs mitfahren a ride in a train, in a bus and in a car on the motorway, from behind and out of the front, and how each ends.
//                                           GERAET=computer does it on a computer
//   node eigene-seite/pruefen.mjs figur [walk,broom]    whoever roams the map: standing, from the front, running and jumping, and on everything there is to ride
//                                           or fly with, on the ground and in the air. GERAET=computer does it on a computer
//   node eigene-seite/pruefen.mjs gehen     how well someone on foot can be steered: a thumb pushed a little, all the way, for long and let go, and a flight
//                                           close to the ground. GERAET=quer does it on a phone held sideways, and GERAET=computer with the arrow keys
//   node eigene-seite/pruefen.mjs tv        the TV mode: words, themes and light of some stops, a ride, the buttons, the keys and the way back. GERAET=handy or
//                                           quer does it on a phone. Themes behind it, such as klima,muell, only take pictures of their stops
//   node eigene-seite/pruefen.mjs flug      made-up aircraft: the list, their cards, taps in the sky, one that flies out of reach, a walk below them and no
//                                           answer. GERAET=computer does it on a computer
//   node eigene-seite/pruefen.mjs baeume [folder]   only takes the same pictures of trees every time and counts what is drawn, to
//                                           compare two versions. The folder is a finished page, if not the newest one
//   node eigene-seite/pruefen.mjs messen [folder] [polterkuhle,wald]   how fast a finished page opens and moves, to compare two versions: what it loads, how long it
//                                           is busy, and what each view costs in triangles and time. A phone with a slow processor, and
//                                           GERAET=computer as this computer. Only on a quiet computer, in turns, and more than once.
//                                           viertel,garten,fuss shows the model houses of the new quarter from above, up close and on foot, and only when named.
//                                           Without a graphics card, only the shadows and the ground are really drawn until a view is measured. So the
//                                           first line then says what the page itself does. GRAFIK=metal uses the graphics card of a Mac for everything.
//                                           FARBEN=1 says what each kind of paint takes, BILD=1 takes a picture of each view, and DATEIEN=20 lists the largest files
//   node eigene-seite/pruefen.mjs zoom [folder]     only takes 40 pictures on the way closer to the park, to see whether trees jump.
//                                           AB and BIS name the first and the last
//   node eigene-seite/pruefen.mjs naeher [ionity,rathaus]    looks at charging stations from close by, moves away with the button and back again, and
//                                           says from where a house or trees hide them. All of them if none are named, and "2/3" takes
//                                           the second of three parts. Pictures only of those that are named. "hand" comes close to a bench, a letter
//                                           box, a sign and a charging station with the mouse wheel, and with GERAET=handy with two fingers
//   node eigene-seite/pruefen.mjs nah [wind|solar|strom] [2/3]     presses „Heranzoomen“ on the card of each wind turbine, solar plant or pylon and says
//                                           whether it is in sight then. Pictures of those whose names or numbers are given instead of a part
//   node eigene-seite/pruefen.mjs tempo     only presses the button of the page that vergleich.mjs makes. Its times say little
//                                           without a graphics card
//   node eigene-seite/pruefen.mjs vorschau  only takes the picture that waits behind the map and stands on shared links
//   node eigene-seite/pruefen.mjs blick 51.8279,8.1458,0,260,0.9,5 kreisel    one view, as in a shared link, with a name for the picture. Several with ";"
//                                           between them, to compare them quickly, and GERAET=handy on a phone
//   node eigene-seite/pruefen.mjs blick 51.8279,8.1458,0,260,0.9,5 kreisel ohne    the same without the painted streets. With "fuss", someone walks there and looks along the street, "dreh=90" turns them to the right and "geh=20" lets them walk for 20 seconds, with "nacht" it is dark, with "grenze" the city's border shows, "tippen" taps in the middle until a card opens, "thema=dach" turns a theme on, and "13:10" holds the clock there, for a picture with buses
//   node eigene-seite/pruefen.mjs rundum [16,131]   finds the listed monuments that people can turn around, all of them if no number is named, and takes a
//                                           picture of each on the map and in its window. GERAET=computer does it on a computer
//   node eigene-seite/pruefen.mjs orte [rathaus,lette] [fuss]    opens the sights in the list of places, all of them if none are named, and takes a picture of
//                                           each. With "fuss", someone starts walking at each of them. GERAET=computer does it on a computer
//   node eigene-seite/pruefen.mjs ortsteile whether trees stand in every town and village on the map, on a phone, where some once had none. GERAET=computer does
//                                           it on a computer
// SEITE=vorher takes another finished page beside the newest one, to compare the two.
// Pictures land in .cache/eigene-seite/bilder, twice as sharp with SCHARF=2. Without a graphics card, each run takes some minutes.
// For a slow computer, SCHARF=0.5 draws a quarter of the pixels, and GEDULD=2 waits twice as long for everything.
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { busyHour } from "./pruefplan.mjs";
import { closed as gone, moved, renamed } from "./korrigieren.mjs";
import { directionOf } from "../packages/opencities/src/engine/light.ts";
import { tallOf } from "../packages/opencities/src/engine/tree-shapes.mjs";
import { schoolsOf } from "./schulen.mjs";
import { beyondOf } from "./seite/bau.js";
import { keyOf, pack, unpack } from "./seite/brief.js";
import { open as toFind } from "./seite/denkmale.js";
import { cornersOf } from "./seite/gitter.js";
import { draftOf, frameOf, plotsOf, QUARTERS, ZONES } from "./seite/bauland.js";
import { minutesAt, STEP, sunAt, wordOf } from "./seite/licht.js";
import { wordsOf } from "./seite/natur.js";
import { titleOf } from "./seite/plaene.js";
import { PROGRAM, viewsOf } from "./seite/programm.js";
import { shownOf, streamsOf } from "./seite/pendler.js";
import { onDay } from "./seite/sonnenbahn.js";
import { areasOf, closeOf, squaresOf } from "./seite/tiere.js";
import { SIGHTS } from "./seite/ziele.js";
import { stepAt } from "./seite/ziehen.js";
import { PASSWORD, serve } from "./zeigen.mjs";
import { DEVICES } from "./live/pegel.js";
import { keyOf as collectorKey, take as collect } from "./sammler/sammler.js";
import { exampleAt, GAUGES, percentOf, readingOf, signOf } from "./seite/pegel.js";

const { chromium } = (() => { const need = createRequire(import.meta.url); try { return need("playwright"); } catch { return need("playwright-core"); } })();
const root = join(dirname(fileURLToPath(import.meta.url)), ".."), pictures = join(root, ".cache/eigene-seite/bilder"), what = process.argv[2] ?? "handy";
const PATIENCE = Number(process.env.GEDULD ?? 1);
/** Chrome opens no page on these, because other programs use them. */
const REFUSED = new Set([6000, 6566, 6665, 6666, 6667, 6668, 6669, 6679, 6697]);
const PORTS = { pegel: 10700 + (process.pid % 90), schonen: 10600 + (process.pid % 90), falten: 10500 + (process.pid % 90), ortsteile: 10400 + (process.pid % 90), nachthimmel: 10300 + (process.pid % 90), ziehen: 10200 + (process.pid % 90), titel: 8510 + (process.pid % 90), bauland: 6700 + (process.pid % 190), schulen: 9000 + (process.pid % 90), eingang: 8600 + (process.pid % 90), post: 8800 + (process.pid % 90), gehen: 8710 + (process.pid % 90), strassen: 8900 + (process.pid % 90), schliessen: 9700 + (process.pid % 90), tiere: 9500 + (process.pid % 90), figur: 9400 + (process.pid % 90), himmel: 9300 + (process.pid % 90), mitfahren: 9100 + (process.pid % 90), tv: 9200 + (process.pid % 90), rundum: 6580 + (process.pid % 20), orte: 6400 + (process.pid % 180), muell: 9900 + (process.pid % 90), flug: 7790 + (process.pid % 90), messen: 8000 + (process.pid % 1900), einwohner: 7600 + (process.pid % 90), klima: 7700 + (process.pid % 90), hitze: 7900 + (process.pid % 90), tiefe: 7500 + (process.pid % 200), foto: 6900 + (process.pid % 100), nah: 7000 + (process.pid % 300), regen: 7300 + (process.pid % 200), tageszeit: 5310 + (process.pid % 200), naeher: 6100 + (process.pid % 400), zeit: 5900 + (process.pid % 200), saeulen: 5600 + (process.pid % 300), wetter: 5510 + (process.pid % 200), warnung: 9810 + (process.pid % 90), strom: 6600 + (process.pid % 200), tastatur: 4116 + (process.env.GERAET ? 1 : 0), standort: 4110, laden: 4109, anhalten: 4108, zoom: 4515 + (process.pid % 200), handy: 4111, quer: 4112, computer: 4113, vorschau: 4114, tempo: 4314, baeume: 4115 + (process.pid % 200), laerm: 6800 + (process.pid % 90), pendler: 10000 + (process.pid % 80), blick: 4800 + (process.pid % 700), sonne: 9600 + (process.pid % 90) }, port = PORTS[what] + (REFUSED.has(PORTS[what]) ? 20 : 0), home = `http://localhost:${port}`;
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, userAgent: "Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36" };
const SCREENS = { pegel: PHONE, schonen: { ...PHONE, viewport: { width: 320, height: 568 } }, ortsteile: PHONE, sonne: PHONE, nachthimmel: PHONE, ziehen: PHONE, titel: PHONE, bauland: PHONE, schulen: PHONE, eingang: PHONE, post: PHONE, gehen: PHONE, strassen: PHONE, schliessen: PHONE, tiere: PHONE, figur: PHONE, himmel: PHONE, mitfahren: PHONE, tv: { viewport: { width: 800, height: 450 } }, rundum: PHONE, orte: PHONE, muell: PHONE, flug: PHONE, messen: PHONE, einwohner: PHONE, klima: PHONE, hitze: PHONE, laerm: PHONE, foto: { viewport: { width: 1200, height: 750 } }, nah: PHONE, tageszeit: { viewport: { width: 1200, height: 750 } }, naeher: { viewport: { width: 600, height: 450 } }, zeit: PHONE, regen: PHONE, tiefe: PHONE, saeulen: { viewport: { width: 480, height: 560 } }, wetter: { viewport: { width: 1200, height: 750 } }, warnung: PHONE, tastatur: { viewport: { width: 1000, height: 640 } }, standort: { viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true }, laden: PHONE, strom: PHONE, anhalten: { viewport: { width: 360, height: 480 }, hasTouch: true, isMobile: true }, zoom: PHONE, handy: PHONE, quer: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }, computer: { viewport: { width: 1440, height: 900 } }, vorschau: { viewport: { width: 1600, height: 1000 } }, baeume: { viewport: { width: 1200, height: 750 } }, tempo: { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }, blick: { viewport: { width: 1200, height: 750 } }, pendler: PHONE, stelle: { viewport: { width: 480, height: 560 } } };
mkdirSync(pictures, { recursive: true });
const server = await serve(join(root, ".cache/eigene-seite", what === "tempo" ? "vergleich" : ["baeume", "zoom", "messen"].includes(what) && process.argv[3] ? process.argv[3] : process.env.SEITE ?? "oelde"), port), wrong = [];
/** Only the whole Chromium shows notifications. The light one for scripts takes a yes for a no. */
const channel = process.env.CHANNEL ?? (what === "eingang" ? "chromium" : null);
const browser = await chromium.launch({ ...(channel && { channel }), args: process.env.GRAFIK ? [`--use-angle=${process.env.GRAFIK}`, "--enable-gpu", "--ignore-gpu-blocklist"] : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const context = await browser.newContext({ ...SCREENS[process.env.GERAET ?? what], deviceScaleFactor: Number(process.env.SCHARF ?? (["zoom", "schonen"].includes(what) ? 2 : 1)), locale: "de-DE", timezoneId: "Europe/Berlin",
  // Without movement, a new sky is there at once instead of after minutes, the camera is where it is going, and the keyboard gets its answers in time.
  // The map also rests as soon as nothing changes. Someone who holds up the phone would otherwise have it drawn without a pause, and the computers of GitHub then never get to a picture of the night sky.
  ...(["wetter", "warnung", "schulen", "tageszeit", "sonne", "tastatur", "falten", "naeher", "nah", "regen", "hitze", "laerm", "einwohner", "pendler", "bauland", "klima", "pegel", "tiere", ...(process.env.FAHRT ? [] : ["tiefe"]), ...(PATIENCE > 1 ? ["himmel", "nachthimmel"] : [])].includes(what) && { reducedMotion: "reduce" }) }), page = await context.newPage();
let loaded = 0, /** Whether anything asked for the file with the solar power of the roofs. */ roofs = false, /** The same for the ways to the shops. */ ways = false, /** And for the calendar of nature. */ nature = false;
page.on("request", (r) => { if (!/^(blob|data):/.test(r.url()) && !r.url().startsWith(home)) wrong.push(`asks another site: ${r.url()}`); });
page.on("request", (r) => { roofs ||= /\/daecher[^/]*\.json$/.test(r.url()); ways ||= /\/wege-[^/]*\.js$/.test(r.url()); nature ||= /\/naturkalender-[^/]*\.js$/.test(r.url()); });
page.on("response", (r) => { loaded += Number(r.headers()["content-length"] ?? 0); if (r.status() >= 400 && !r.url().endsWith("/gibt-es-nicht")) wrong.push(`${r.status()}: ${r.url()}`); });
page.on("console", (m) => { if (m.type() === "error" && !/gibt-es-nicht|404/.test(m.text() + m.location().url)) wrong.push(`error: ${m.text()}`); });
page.on("pageerror", (e) => wrong.push(`error: ${e.message}`));
// Playwright gives up after 30 seconds. The computers of GitHub have no graphics card and can be busy for longer while the map opens.
page.setDefaultTimeout(120_000);
// On a phone the map rests after five minutes without a touch, and a slow computer needs longer than that for some steps. So someone seems to touch the page now and then. Only "schonen" looks at the rest itself.
if (what !== "schonen") await page.addInitScript(() => { setInterval(() => dispatchEvent(new PointerEvent("pointercancel", { pointerId: -1 })), 30_000); });
// Waiting longer costs nothing when all is well, and some computers of GitHub are half as fast as the others. So here the patience counts twice.
for (const name of ["waitForFunction", "waitForSelector"]) { const plain = page[name].bind(page); page[name] = (...given) => plain(...given.map((g) => (g?.timeout ? { ...g, timeout: g.timeout * PATIENCE ** 2 } : g))); }
// The map opens in the light that Oelde has right now. In the light of the button's "Tag" the pictures are alike, so every other run goes on in it.
// The two that hold the clock still have a light of their own. With such a clock, this would also never stop to click.
// Whoever holds the phone up to the sky sees little of the light between the houses, and a gauge needs none. Without a graphics card, working it out takes up to 20 seconds for each picture of the map, so a slow computer leaves it out there.
await page.addInitScript(([stay, plain]) => { const look = setInterval(() => { const light = document.querySelector("#light span"); if (!window.oelde || !light) return; clearInterval(look); if (plain) window.oelde.deepen(false); window.opened = light.textContent; if (!stay) do light.parentElement.click(); while (light.textContent !== "Tag"); }, 20); }, [["tageszeit", "nachthimmel", "sonne"].includes(what), PATIENCE > 1 && ["himmel", "nachthimmel", "pegel"].includes(what)]);
// Without a graphics card, a map that moves on leaves no time for a picture. So it holds still for as long as one is taken.
await page.addInitScript(() => {
  const next = window.requestAnimationFrame.bind(window), stop = window.cancelAnimationFrame.bind(window), held = new Map(), later = new Map();
  let id = 0;
  window.requestAnimationFrame = (f) => { if (!window.poses) return next(f); held.set(--id, f); return id; };
  window.cancelAnimationFrame = (n) => { held.delete(n); stop(later.get(n) ?? n); };
  window.pose = (on) => { window.poses = on; if (on) return; for (const [n, f] of held) later.set(n, next(f)); held.clear(); };
});
/** Waits until the map has been drawn so many times. */
const drawn = (times) => page.evaluate((n) => new Promise((done) => { const next = () => (n-- ? requestAnimationFrame(next) : done()); next(); }), times);
/** Takes a picture of what shows. */
const snap = async (options) => { const held = await page.evaluate(() => { const was = Boolean(window.poses); window.pose(true); return was; }); try { return await page.screenshot({ timeout: 120_000, ...options }); } finally { await page.evaluate((was) => window.pose(was), held); } };
/** How long the map takes for a picture, and whether it still works out the light between the houses. That says why something is late on a slow computer. */
const pace = async () => { const began = performance.now(); await drawn(3).catch(() => {}); return `The map takes ${((performance.now() - began) / 3000).toFixed(1)} s for each, light ${JSON.stringify(await page.evaluate(() => window.oelde?.depth()))}`; };
const shot = async (name) => {
  // Nobody misses one of these pictures on a slow computer, and what the page should do is looked at without them.
  await snap({ path: join(pictures, `${what}-${name}.png`), ...(PATIENCE > 1 && { timeout: 60_000 }) }).catch(async (error) => { if (PATIENCE === 1 || error.name !== "TimeoutError") throw error; console.log(`No picture in time: ${name}. ${await pace()}`); });
  console.log(`${((performance.now() - start) / 1000).toFixed(0)} s: ${name}, ${(loaded / 1048576).toFixed(1)} MB so far`);
};
const start = performance.now(), expect = (ok, text) => { if (!ok) wrong.push(text); };
/** Waits so long. The map moves on with every picture and not with the clock, so on a slow computer it waits for some of those too. After twelve, the view is where it was going. */
const wait = async (ms) => { await page.waitForTimeout(ms * PATIENCE); if (PATIENCE > 1) await drawn(Math.min(12, Math.ceil(ms / 100))).catch(() => {}); };
/** Waits until the camera is where it was going to. It comes closer with every picture, so from far away that takes more of them than `wait` waits for. */
const arrived = () => page.waitForFunction(() => { const { cam, goal } = window.oelde.gaze(); return Math.abs(cam.distance / goal.distance - 1) + Math.abs(cam.angle - goal.angle) + Math.abs(cam.rise - goal.rise) < 0.01 && Math.hypot((cam.at[0] - goal.at[0]) * 111320, (cam.at[1] - goal.at[1]) * 68800) < goal.distance / 100; }, null, { timeout: 60_000 }).catch(() => wrong.push("The camera never comes to where it was going"));
/** How many of these spots are out of the picture or below the sheet of a phone. Each is so many meters east and south of the middle of the city, and above the ground. */
const cutOff = (spots) => page.evaluate((all) => {
  const map = document.querySelector("#city").getBoundingClientRect(), sheet = document.querySelector("#sheet"), low = innerWidth < 900 && !sheet.hidden ? sheet.getBoundingClientRect().top : innerHeight;
  return all.filter((spot) => { const { x, y } = window.oelde.inFront(...spot); return Math.abs(x) > 1 || Math.abs(y) > 1 || map.top + (0.5 - y / 2) * map.height > low; }).length;
}, spots);
const press = (id) => page.evaluate((s) => document.querySelector(s).click(), id);
/** Waits until the sheet of a phone has come to rest. A page that is held still draws nothing, so it is asked by the clock. */
const rests = () => page.waitForFunction(() => !document.querySelector("#sheet").getAnimations().length, null, { timeout: 15_000, polling: 50 }).catch(() => wrong.push("The sheet never comes to rest"));
/** Presses the button of the sheet that has this name. */
const named = (name) => page.evaluate((n) => [...document.querySelectorAll("#page button")].find((b) => b.textContent === n).click(), name);
/** Whether a list and the two buttons beside it fit in one row, and whether six colors do. */
const picksFit = () => page.evaluate(() => { const page = document.querySelector("#page"), right = page.getBoundingClientRect().right, all = [...page.querySelectorAll(".picks :is(select, button)")]; return all.length === 3 && all.every((b) => b.offsetHeight >= 44 && b.scrollWidth <= b.offsetWidth && b.getBoundingClientRect().right <= right); });
const swatchesFit = () => page.evaluate(() => { const all = [...document.querySelectorAll("#page .swatches > *")]; return all.length === 6 && all.every((b) => b.scrollWidth <= b.offsetWidth); });
/** Presses the first button of the sheet whose words begin like this. */
const begins = (text) => page.evaluate((t) => [...document.querySelectorAll("#page button")].find((b) => b.textContent.startsWith(t)).click(), text);
/** What the sheet says, and the button of the weather. */
const words = () => page.evaluate(() => document.querySelector("#sheet:not([hidden])")?.innerText ?? ""), sky = () => page.textContent("#weather span");
/** The slider of the wind turbines goes from today to what somebody only applied for, and back. */
const windPlan = async () => {
  const planned = () => page.evaluate(() => { const { all, status } = window.oelde.turbines(), seen = new Set(status().filter((s) => s.shows > 0.5).map((s) => s.id)); return all.filter((t) => seen.has(t.id) && !t.since).map((t) => (t.permit ? "permit" : "asked")); });
  const step = async (to) => {
    expect(await pull(to), "The slider of the wind turbines is made anew under the finger");
    // They fade in over a few pictures, and without a graphics card each of those can take a second. So wait until none is halfway any more.
    await page.evaluate(async () => { for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame); });
    await page.waitForFunction(() => window.oelde.turbines().status().every((s) => s.shows === 0 || s.shows === 1), null, { timeout: 60_000 }).catch(() => wrong.push("Planned wind turbines stop halfway while they fade"));
  };
  expect(!(await planned()).length, "Planned wind turbines show before anyone asks");
  await step(1); const allowed = await planned();
  expect(allowed.length && !allowed.includes("asked") && /genehmigt/.test(await words()), "The first step of the wind turbines doesn't show the ones with a permit");
  await step(await page.evaluate(() => Number(document.querySelector("#sheet input[type=range]").max))); const all = await planned();
  expect(all.length > allowed.length && all.includes("asked") && /ist offen/.test(await words()), "The last step of the wind turbines doesn't show what somebody applied for");
  await wait(3000); await shot("windplan");
  // Close to one of those its ring gets pale. As long as people see it, a tap on it means the turbine and not the field behind.
  await page.evaluate(() => { const { oelde } = window, t = oelde.turbines().all.find((t) => !t.since && !t.permit); oelde.setCamera({ at: t.at, facing: 38, distance: 460, rise: 0.2, lift: oelde.knoll(t.at) + t.tip + 12 }); });
  await wait(1500); await arrived();
  await page.evaluate(() => { const { oelde } = window, { all, status } = oelde.turbines(), t = all.find((t) => !t.since && !t.permit), { x, z } = status().find((s) => s.id === t.id), spot = oelde.inFront(x, z, t.tip + 12); oelde.tap(spot.x, spot.y); });
  await page.waitForFunction(() => /^Windrad /.test(document.querySelector("#title").textContent), null, { timeout: 15_000 }).catch(async () => wrong.push(`A tap on the ring of a turbine that somebody applied for opens "${await page.textContent("#title")}"`));
  await shot("windring"); await press("#back");
  await page.waitForFunction(() => document.querySelector("#title").textContent === "Windräder" && document.querySelector("#sheet input[type=range]"), null, { timeout: 30_000 });
  await step(0); expect(!(await planned()).length, "Planned wind turbines stay after the slider went back to today");
  // From so high over the city nobody sees a bus, so a tap where one drives doesn't open its card. GitHub needs two hours to get here, so the busy hour begins again. The page asks for it within a minute, and nobody rides along right now.
  trips = busyHour(Date.now());
  await page.waitForFunction(() => window.oelde.buses().buses.length, null, { timeout: 90_000 }).catch(() => {});
  const { buses, lines } = await page.evaluate(async () => {
    const { oelde } = window, [lat, lon] = oelde.place.center, card = document.querySelector("#city [role=dialog]"), { angle, ...was } = oelde.gaze().goal, lines = [];
    oelde.buses(Date.now() / 1000, 0); for (let i = 0; i < 3 || (!oelde.buses().buses.length && i < 60); i++) await new Promise(requestAnimationFrame);
    const { buses } = oelde.buses();
    for (const { x, z } of buses.slice(0, 5)) {
      oelde.setCamera({ at: [lat - z / 111320, lon + x / (111320 * Math.cos((lat * Math.PI) / 180))], facing: 0, distance: 14_000, rise: 1.2, lift: 0 });
      for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
      const spot = oelde.inFront(x, z, 1.6); oelde.tap(spot.x, spot.y);
      if (card.childElementCount) lines.push(card.innerText.slice(0, 40));
    }
    oelde.setCamera({ ...was, facing: (-angle * 180) / Math.PI });
    return { buses: buses.length, lines };
  });
  expect(buses && !lines.length, `From high over the city a tap opens ${buses ? `buses that nobody sees: ${lines}` : "nothing, because no bus drives"}`);
  // Another tap may have opened the card of a field or a street.
  await wait(1000); await page.evaluate(() => document.querySelector("#sheet.card:not([hidden]) #back:not([hidden])")?.click());
  await page.waitForFunction(() => document.querySelector("#title").textContent === "Windräder" && document.querySelector("#sheet input[type=range]"), null, { timeout: 30_000 }).catch(() => wrong.push("The theme of the wind turbines doesn't come back from the card of something else"));
};
/** Waits until everything that the view needs is there. */
const calm = () => page.evaluate(() => { window.calm = 0; }).then(() => page.waitForFunction(() => { const s = window.oelde.groundStatus(), trees = JSON.stringify(window.oelde.treeStatus()); window.calm = s && !s.waiting && s.ready[2] && trees === window.trees ? window.calm + 1 : 0; window.trees = trees; return window.calm > 4; }, null, { timeout: 240_000, polling: 500 }));
/** A finger that moves to the side, by so many pixels, over the map, what someone sees on foot or a slider. The browser itself does nothing for it. */
const swipe = (dx, from = 200, on = "#city canvas") => page.evaluate(([from, far, on]) => { const c = document.querySelector(on), go = (type, x) => c.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: "touch", isPrimary: true, bubbles: true, buttons: 1, clientX: x, clientY: 300 })); c.setPointerCapture = () => {}; go("pointerdown", from); for (let i = 1; i <= 5; i++) go("pointermove", from + (far * i) / 5); go("pointerup", from + far); }, [from, dx, on]);
/** Waits until the sheet says something. */
const says = (text, during) => page.waitForFunction((t) => document.querySelector("#sheet:not([hidden])")?.innerText.includes(t), text, { timeout: 60_000 }).catch(async () => wrong.push(`${during}, the page doesn't say "${text}" but ${JSON.stringify(await words())}`));
/** The same for one part of a page without a sheet. */
const saysIn = (id, text) => page.waitForFunction(([s, t]) => document.querySelector(s).textContent.includes(t), [id, text], { timeout: 30_000 }).catch(async () => wrong.push(`${id} says ${await page.textContent(id)} instead of ${text}`));
/** Puts the password into the inbox. */
const unlock = async (password, on = page) => { await on.fill("#key", password); await on.press("#key", "Enter"); };
/** While someone looks through the phone: whether they do, what the page tells, and a wait until it tells something. */
const outside = () => page.evaluate(() => document.body.classList.contains("skies")), told = () => page.evaluate(() => [...document.querySelectorAll("#sky h2, #sky p")].map((el) => el.textContent));
const saysThere = async (should, text) => { await page.waitForFunction((s) => new RegExp(s).test([...document.querySelectorAll("#sky h2, #sky p")].map((el) => el.textContent).join(" | ")), should, { timeout: 30_000 }).catch(async () => wrong.push(`${text}, the page says ${JSON.stringify(await told())} instead of ${should}`)); };
/** What the button for the own spot does right now, and a wait for it. */
const state = () => page.getAttribute("#here", "data-state"), turnsTo = (should, text) => page.waitForFunction((s) => document.querySelector("#here").dataset.state === s, should, { timeout: 60_000 }).catch(async () => wrong.push(`${text}: the button says ${await state()} instead of ${should}`));
/** Taps a spot on the screen, or clicks it with the mouse. */
const tap = (spot) => (what === "computer" || process.env.GERAET === "computer" ? page.mouse.click(...spot) : page.touchscreen.tap(...spot));
/** Pulls the slider like a finger does: it reports each step on the way. Says whether it is still the same one afterwards. */
const pull = (to) => page.evaluate((n) => { const s = document.querySelector("#sheet input[type=range]"); for (let i = Number(s.value); i !== n;) { i += Math.sign(n - i); s.value = i; s.dispatchEvent(new Event("input", { bubbles: true })); } return s === document.querySelector("#sheet input[type=range]"); }, to);
const onFoot = () => page.waitForFunction(() => document.body.classList.contains("roams"), null, { timeout: 600_000 }).catch(async (error) => {
  console.log(`Nobody walks yet. The page says ${JSON.stringify(await page.evaluate(() => ({ says: document.querySelector("#msg").textContent, loads: document.querySelector("#go").disabled })))}, after ${JSON.stringify(wrong)}`);
  throw error;
});
/** The names of all ways to get around, and a tap on one of them. A button whose way the viewer doesn't know goes back to the one before. */
const allWays = () => page.evaluate(() => [...document.querySelectorAll("#ways button")].map((b) => b.dataset.way));
const choose = async (way, ms) => { await press(`#ways [data-way=${way}]`); await wait(ms); expect(await page.evaluate((w) => document.querySelector("#ways [aria-pressed=true]")?.dataset.way === w, way), `"${way}" doesn't work while someone roams`); };
/** How far one direction is from another, in degrees from -180 to 180. */
const apart = (a, b) => ((((a - b) % 360) + 540) % 360) - 180;
/** Where someone on foot is, and which way they look, in degrees counted toward the west. */
const walker = () => page.evaluate(() => { const w = window.oelde.walker(); return { x: w.at.x, z: w.at.z, facing: (w.facing() * 180) / Math.PI }; });
/** Where on the screen the spot is that the view aims at, a little below the middle of the map. */
const aimed = () => page.evaluate(() => { const { left, top, width, height } = document.querySelector("canvas").getBoundingClientRect(); return [left + width / 2, top + height * 0.6]; });
/** Opens the page and waits until everything on it drives. Without a graphics card that takes minutes, and in a small window much less. */
const driving = async () => {
  const size = page.viewportSize();
  await page.setViewportSize({ width: 320, height: 240 });
  await page.goto(home);
  await page.waitForFunction(() => window.oelde?.trains() && window.oelde.buses(), null, { timeout: 240_000 });
  await page.setViewportSize(size);
  await wait(1500);
};
/** Takes everything off the map that lies over it, for a picture of the map alone. */
const bare = () => page.evaluate(() => { for (const id of ["menu", "over", "tools", "hint", "sheet"]) document.getElementById(id).hidden = true; });
/** Says what went wrong, of what counts, and ends. */
const finish = async (counts = () => true) => { await browser.close(); server.close(); const list = [...new Set(wrong.filter(counts))]; console.log(`\n${list.join("\n") || "Nothing wrong."}`); process.exit(list.length ? 1 : 0); };
/** Taps down the middle of the map until a card opens, and gives its words. Some answers come a moment after the tap and only the last tap counts, so each one waits. */
const tapDown = (from, to) => page.evaluate(async ([from, to]) => {
  const open = () => document.querySelector("#sheet.card:not([hidden])");
  for (let y = from; y > to && !open(); y -= 0.02) { window.oelde.tap(0, y); await new Promise((done) => setTimeout(done, 200)); }
  return open()?.textContent;
}, [from, to]);
/** Switches a theme on, the way people do it. */
const theme = async (name) => {
  await press("#t-themen");
  await page.waitForFunction((n) => [...document.querySelectorAll(".tiles button:not(.soon) span")].some((b) => b.firstChild.textContent === n), name, { timeout: 120_000 });
  await page.evaluate((n) => [...document.querySelectorAll(".tiles button")].find((b) => b.querySelector("span").firstChild.textContent === n).click(), name);
};
/** The names of all themes, from the page that lists them. */
const tiles = async () => { await press("#t-themen"); return page.evaluate(() => [...document.querySelectorAll(".tiles button:not(.soon) span")].map((b) => b.firstChild.textContent)); };
/** Opens one theme after the other, closes its sheet with the × and switches it off with the one beside its name. */
const closing = async (names) => {
  for (const name of names) {
    await theme(name);
    await wait(name === "Autobahn A2" ? 1500 : 500);
    for (const [id, done, text] of [["#close", () => matchMedia("(min-width:900px)").matches ? document.querySelector("#title").textContent === "Orte" : document.querySelector("#sheet").hidden, "The × doesn't close"], ["#chips .on button + button", () => !document.querySelector("#chips .on"), "The × beside its name doesn't turn off"]]) {
      // The sheet comes up from below, which takes a while without a graphics card.
      await rests();
      // It also grows when the numbers of a theme come in, and the × goes up with it. So it is tapped once it stays where it is.
      const place = () => page.evaluate((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r?.width ? [r.left + r.width / 2, r.top + r.height / 2] : null; }, id);
      let spot = await place(), before = null;
      // Without a graphics card a picture can take longer than that, so two of them have to pass, too.
      for (let i = 0; i < 20 && String(spot) !== String(before); i++) { await wait(400); await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))); before = spot; spot = await place(); }
      if (!spot) { wrong.push(`${id} is missing for ${name}`); continue; }
      for (let tries = 0; ; tries++) {
        await tap(spot);
        const closes = (timeout) => page.waitForFunction(done, null, { timeout }).then(() => true, () => false), at = Date.now();
        if (await closes(8000)) break;
        // The numbers came in just then, so the tap met what was there before. Whoever sees that taps again, where it is now.
        const now = await place();
        if (tries === 2 || !now || String(now) === String(spot)) {
          // Without a graphics card a picture with much that is new can take longer than that. Then the tap still counts, only late.
          const met = await page.evaluate(([x, y]) => { const el = document.elementFromPoint(x, y); return el?.closest("[id]")?.id ?? el?.tagName; }, spot);
          if (await closes(40_000)) console.log(`${id} for ${name} took ${((Date.now() - at) / 1000).toFixed(0)} s`);
          else wrong.push(`${text} ${name}. ${tries + 1} taps, the last one at ${spot.map(Math.round)}, where ${met} is`);
          break;
        }
        spot = now;
      }
    }
  }
};

// The weather is the same in every run, so that pictures can be compared. Those that are only pictures have none.
const AIR = { at: Date.now() - 900_000, temperature: 7.4, humidity: 78, clouds: 40, sight: 24000, fall: 0, kind: "dry", wind: 14, gusts: 25, direction: 230, from: { temperature: { name: "Ennigerloh-Ostenfelde", far: 6 }, fall: { name: "Ennigerloh-Ostenfelde", far: 6 }, wind: { name: "Gütersloh", far: 16 }, clouds: { name: "Werl", far: 33 } } };
let air = ["baeume", "zoom", "messen", "tempo", "vorschau", "blick"].includes(what) ? null : AIR;
// A weather retry every two to five seconds would restart the three seconds of network quiet that messen waits for.
await page.route("**/live/wetter", (r) => (air === "jetzt" ? r.continue() : air ? r.fulfill({ json: { at: Date.now(), now: Date.now(), next: what === "wetter" ? 1 : 600, keep: 2700, failed: false, data: air } }) : r.fulfill({ status: 200, json: { at: Date.now() - 9e6, now: Date.now(), next: what === "messen" ? 600 : 1, keep: 2700, failed: true, data: AIR } })));
/** Trains and buses of a busy hour, whenever a check runs. After two hours hardly a bus is left. */
let trips = busyHour(Date.now());
await page.route("**/live/fahrplan", (r) => r.fulfill({ json: { at: Date.now(), now: Date.now(), next: 60, keep: 240, failed: false, data: trips } }));
/** The warnings of the weather service. No other run has any, and none asks for real ones. */
let warns = { data: [] };
await page.route("**/live/warnung", (r) => r.fulfill({ json: { at: Date.now(), now: Date.now(), next: what === "warnung" ? 1 : 300, keep: 7200, failed: false, ...warns } }));

/** The power lines: their colors, a card for each pylon, and what a tap finds with their theme and without it. */
const lines = async () => {
  await page.waitForFunction(() => window.oelde?.power(), null, { timeout: 240_000 });
  await theme("Hochspannung");
  expect(await page.evaluate(() => document.querySelector("#title").textContent === "Hochspannung" && document.querySelector("#chips .on")?.textContent === "Hochspannung" && document.querySelectorAll("#page .legend li").length === 3), "The theme of the power lines doesn't name its three kinds");
  await wait(4000);
  await shot("strom");
  await press("#page .pair button");
  await wait(6000);
  await shot("strommast");
  expect(/^(Mast |Strommast$)/.test(await page.textContent("#title")), "The view of a pylon does not open its card");
  const card = () => page.evaluate(() => /^(Mast |Strommast$)/.test(document.querySelector("#sheet.card:not([hidden]) #title")?.textContent)), away = () => page.evaluate(() => window.oelde.select(null));
  /** Looks at the middle of the longest span, or at one of its pylons, and taps there. */
  const at = async (middle, distance) => {
    await away();
    expect(!(await card()), "The card of a pylon stays after someone let go of it");
    await page.evaluate(([middle, distance]) => {
      const { all } = window.oelde.power(), [far, a, id] = all.flatMap((p) => p.next.map((n) => [n.far, p, n.id])).sort((x, y) => y[0] - x[0])[0], b = all.find((p) => p.id === id), t = middle ? 0.5 : 0;
      // The dot stands over the pylon, and close by its shaft is what the tap has to hit.
      window.oelde.setCamera({ at: a.at.map((v, i) => v + (b.at[i] - v) * t), facing: (a.turn + 90) % 360, distance, rise: 0.4, lift: a.tall * 0.55 });
    }, [middle, distance]);
    await wait(3000);
    await tap(await aimed());
    await wait(1500);
  };
  await at(false, 2500); await shot("strompunkt");
  expect(await card(), "A tap on the dot of a pylon does not open its card");
  await press("#chips .on button + button");
  expect(await page.evaluate(() => !window.oelde.power().on && !document.querySelector("#chips .on") && !document.querySelector("#sheet.card:not([hidden])")), "The colors of the power lines stay after their theme is off");
  await at(false, 120); await shot("mast-nah");
  expect(await card(), "A tap on a pylon does not open its card");
  await at(true, 900);
  expect(!(await card()), "A tap between two pylons opens a card although nobody looks at the power lines");
  await away();
};
if (what === "strom") {
  await page.goto(home);
  await lines();
  await finish();
}

if (what === "wetter") {
  const KINDS = {
    bedeckt: { clouds: 100, sight: 14000 }, wolkig: { clouds: 50 }, klar: { clouds: 0, temperature: 18, wind: 4, gusts: 9 }, regen: { clouds: 100, fall: 4.2, kind: "rain", sight: 7000, wind: 32, gusts: 55 },
    niesel: { clouds: 100, fall: 0.3, kind: "rain", sight: 6000 }, schnee: { clouds: 100, fall: 1.5, kind: "snow", sight: 2500, temperature: -1.2, wind: 18, gusts: 30 }, nebel: { clouds: 100, sight: 300, kind: "fog", wind: 3, gusts: 6 }, ausfall: null,
  };
  const only = process.argv[3]?.split(",") ?? Object.keys(KINDS), words = () => page.textContent("#weather span");
  air = only[0] === "jetzt" ? "jetzt" : KINDS[only[0]] && { ...AIR, ...KINDS[only[0]] };
  await page.goto(`${home}/#blick=${process.env.BLICK ?? "51.8262,8.1437,30,420,0.12,30"}`);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  await wait(15_000);
  await press("#weather");
  expect(await page.textContent("#sheet:not([hidden]) #title") === "Tageszeit und Wetter", "The button of the weather opens no page");
  for (const kind of only) {
    air = KINDS[kind] && { ...AIR, ...KINDS[kind], at: AIR.at - 60_000 * only.indexOf(kind) };
    if (kind === "jetzt") air = kind;
    const title = air && air !== kind && `Wetter um ${new Date(air.at).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" })} Uhr`;
    await page.waitForFunction((t) => (t ? document.querySelector("#page h3")?.textContent === t : t === false ? document.querySelector("#page h3") : !document.querySelector("#page h3")), title, { timeout: 60_000 }).catch(() => wrong.push(`${kind}: the page still shows ${title} differently`));
    console.log(`${kind}: ${await words()}`);
    await wait(5000);
    for (const time of process.env.ZEIT?.split(",") ?? ["afternoon"]) {
      await page.evaluate((t) => window.oelde.time(t), time);
      await wait(3000);
      await shot(`${kind}-${time}`);
    }
    if (!air) { expect(/^Keine aktuellen Wetterdaten/.test(await words()), "Nobody hears that the weather is missing"); expect(!/km\/h/.test(await page.textContent("#page")), "The page still shows old weather"); continue; }
    if (kind !== only[0]) continue;
    await shot("karte");
    await press("#page .pair button:last-child");
    expect(await page.getAttribute("#page .pair button:last-child", "aria-pressed") === "true", "The button for fair weather doesn't stay down");
    await wait(3000);
    await shot("schoen");
    await press("#page .pair button:last-child");
  }
  await finish();
}

if (what === "warnung") {
  const HOUR = 3_600_000, from = Date.now() - HOUR, until = Date.now() + 8 * HOUR;
  const WIND = { head: "Amtliche WARNUNG vor WINDBÖEN", text: "Es treten Windböen mit Geschwindigkeiten um 55 km/h (15 m/s, 30 kn, Bft 7) aus südwestlicher Richtung auf.", advice: "Hinweis auf: umherfliegende leichte Gegenstände. \nHandlungsempfehlungen: \nlose Gegenstände sichern; z.B. Zelte und Abdeckungen befestigen", from, until, sent: from - HOUR, level: 1, color: "#ffeb3b", gusts: 55 };
  const STORM = { ...WIND, head: "Amtliche UNWETTERWARNUNG vor ORKANARTIGEN BÖEN", text: "Es treten orkanartige Böen mit Geschwindigkeiten zwischen 100 km/h (28 m/s, 55 kn, Bft 10) und 115 km/h (31 m/s, 62 kn, Bft 11) aus südwestlicher Richtung auf.", level: 3, color: "#e53935", gusts: 115 };
  const strip = () => page.evaluate(() => document.querySelector("#warn").innerText), onStrip = (text, when) => page.waitForFunction((t) => (t ? document.querySelector("#warn").textContent.includes(t) : !document.querySelector("#warn").firstChild), text, { timeout: 75_000 }).catch(async () => wrong.push(`${when}, the strip says "${await strip()}" instead of "${text}"`));
  const closed = () => page.waitForFunction(() => document.querySelector("#sheet").hidden || document.querySelector("#title").textContent !== "Wetterwarnung", null, { timeout: 15_000 }).then(() => true, () => false), focused = () => page.evaluate(() => document.activeElement?.closest("[id]")?.id);
  await page.goto(home);
  await page.waitForFunction(() => window.oelde && !document.querySelector("#weather").hidden, null, { timeout: 240_000 });
  await page.evaluate(() => { const { weather } = window.oelde; window.oelde.weather = (w) => { window.told = w; weather(w); }; });
  /** How fast the gusts are that the trees feel, in kilometers an hour. */
  const gusts = () => page.evaluate(() => Math.round((window.told?.wind?.gusts ?? 0) * 3.6));
  await press("#weather");
  await says("Keine amtliche Wetterwarnung für Oelde, Stand", "Without a warning");
  await onStrip("", "Without a warning");
  await press("#close");

  warns = { data: [WIND] };
  await onStrip(WIND.head, "With one warning");
  expect(/bis (heute|morgen), \d\d:\d\d Uhr/.test(await strip()), `The strip doesn't say until when: ${await strip()}`);
  expect(await gusts() === WIND.gusts, `The trees feel gusts of ${await gusts()} km/h with one warning`);
  await shot("streifen");
  // A real tap where the strip is, so nothing may lie over it.
  const spot = await page.evaluate(() => { const { left, top, width, height } = document.querySelector("#warn button").getBoundingClientRect(); return { at: [left + width / 2, top + height / 2], small: Math.min(width, height) }; });
  expect(spot.small >= 44, `The strip is only ${spot.small} pixels high`);
  await tap(spot.at);
  await says("lose Gegenstände sichern", "After a tap on the strip");
  expect((await words()).includes(WIND.text), "The words of the warning aren't all there");
  await shot("wortlaut");
  await page.goBack();
  expect(await closed(), "The way back of the browser doesn't close the warning");

  warns = { data: [STORM, WIND] };
  await onStrip("eine weitere Warnung", "With two warnings");
  expect((await strip()).startsWith(STORM.head) && await gusts() === STORM.gusts, `Of two warnings, the strip shows ${await strip()}, and the trees feel ${await gusts()} km/h`);
  await shot("zwei");
  await press("#weather");
  await says(WIND.head, "With two warnings, the page about the weather");
  await page.evaluate((n) => [...document.querySelectorAll("#page .items button")].find((b) => b.textContent.startsWith(n)).click(), STORM.head);
  await says(WIND.text, "From the weather to the warnings");
  await press("#close");
  await page.fill("#q", "Sturmwarnung");
  await page.waitForSelector("#hits li");
  await page.press("#q", "Enter");
  await says(STORM.text, "After a search");
  await press("#close");

  // With the keyboard alone. New words in the strip take nobody's place away.
  await page.focus("#warn button");
  warns = { data: [WIND] };
  await onStrip(WIND.head, "After the storm was called off");
  expect(!(await strip()).includes(STORM.head) && await focused() === "warn", `With another warning, the keyboard is on ${await focused()}`);
  await page.keyboard.press("Enter");
  await says(WIND.text, "With the Enter key");
  expect(await focused() === "title", `After Enter, the keyboard is on ${await focused()}`);
  await page.keyboard.press("Escape");
  expect(await closed(), "Escape doesn't close the warning");
  await wait(300);
  // On a computer the sheet stays open with the themes, and so does the keyboard.
  const back = process.env.GERAET === "computer" ? "title" : "warn";
  expect(await focused() === back, `After Escape, the keyboard is on ${await focused()}`);

  await press("#photos");
  await page.waitForFunction(() => document.body.classList.contains("shoots"), null, { timeout: 60_000 });
  expect(!(await page.isVisible("#warn button")), "The strip stands below a photo");
  await press("#ready");
  await page.waitForFunction(() => !document.body.classList.contains("shoots"), null, { timeout: 60_000 });

  // Nobody has an answer, but what was known still holds.
  warns = { data: [WIND], failed: true, at: Date.now() - HOUR };
  await wait(8000);
  await onStrip(WIND.head, "Without a new answer");
  warns = { data: [], failed: true, at: Date.now() - HOUR };
  await onStrip("", "With an old answer");
  await press("#weather");
  await says("lassen sich gerade nicht abrufen", "With an old answer");
  warns = { data: null, failed: true, at: 0 };
  await wait(8000);
  await says("lassen sich gerade nicht abrufen", "Without any answer");
  expect(!/Keine amtliche/.test(await words()), "Without an answer, the page says that there is no warning");
  await press("#close");
  // This one runs out while nobody asks again.
  warns = { data: [{ ...WIND, until: Date.now() + 15_000 }], next: 600 };
  await onStrip(WIND.head, "With a warning that is about to end");
  await onStrip("", "After a warning ended");
  expect(await gusts() === AIR.gusts, `After the warning, the trees still feel ${await gusts()} km/h`);

  // Without a station, the trees still follow the warning, and people can still choose fair weather.
  warns = { data: [STORM] };
  await page.route("**/live/wetter", (r) => r.fulfill({ json: { at: 0, now: Date.now(), next: 600, keep: 2700, failed: true, data: null } }));
  await page.reload();
  await page.waitForFunction(() => window.oelde && !document.querySelector("#weather").hidden, null, { timeout: 240_000 });
  await page.evaluate(() => { const { weather } = window.oelde; window.oelde.weather = (w) => { window.told = w; weather(w); }; });
  await onStrip(STORM.head, "Without a station");
  await press("#weather");
  await says("nur der Wind weht so wie in der Warnung", "Without a station");
  const fair = () => page.evaluate(() => [...document.querySelectorAll("#page button")].find((b) => b.textContent === "Schönes Wetter").click());
  await fair();
  expect(await gusts() === 0, `In fair weather the trees feel gusts of ${await gusts()} km/h`);
  await fair();
  expect(await gusts() === STORM.gusts, `Without a station, the trees feel ${await gusts()} km/h`);
  await finish();
}

if (what === "sonne") {
  const device = process.env.GERAET ?? "handy", NOW = Date.parse("2026-12-30T12:15:00+01:00"), asked = [], title = () => page.textContent("#title"), live = () => page.evaluate(() => !/ Uhr$/.test(document.querySelector("#weather span").textContent));
  page.on("request", (r) => { if (/\/sunpath-[^/]*\.js$/.test(r.url())) asked.push(r.url()); });
  await page.clock.setFixedTime(new Date(NOW));
  await page.goto(home);
  await page.waitForFunction(() => window.oelde && window.opened, null, { timeout: 240_000 });
  await page.waitForFunction(() => /°C/.test(document.querySelector("#weather span").textContent), null, { timeout: 30_000 });
  expect(!asked.length, "The way of the sun loads before anybody asks for it");
  const center = await page.evaluate(() => window.oelde.place.center);
  /** Waits until the map shows the sun of this day and time, or with null until it shows none. */
  const stands = async (day, clock, after) => {
    const sunOf = () => { const [hour, minute] = clock.split(":").map(Number), { up, toward } = sunAt(center, onDay(day, hour * 60 + minute, NOW)); return directionOf(up, toward); };
    await page.waitForFunction((want) => { const now = window.oelde.sunpathStatus(); return want ? now && Math.hypot(...now.sun.map((v, i) => v - want[i])) < 0.01 : !now; }, day && sunOf(), { timeout: 30_000 }).catch(async () => wrong.push(`${after}, the map shows ${JSON.stringify(await page.evaluate(() => window.oelde.sunpathStatus()))} instead of ${day ? `the sun of ${clock} on ${day}` : "nothing"}`));
    const button = await sky();
    if (day) expect(button.startsWith(`${day[1]}. `) && button.endsWith(` · ${clock} Uhr`), `${after}, the button of the weather says "${button}"`);
    else expect(!/^\d+\. (März|Juni|September|Dezember) · \d\d:\d\d Uhr$/.test(button), `${after}, the button of the weather still says "${button}"`);
  };
  /** Whether the ring of the winds shows as a whole, beside the panel or above the sheet. */
  const whole = async (after) => {
    await rests(); await wait(1500); await arrived(); await wait(500);
    const cut = await cutOff(await page.evaluate(() => window.oelde.sunpathStatus().winds));
    expect(!cut, `${after}, the ring of the winds is cut off in ${cut} of its four directions`);
  };
  const find = async (text) => { await page.fill("#q", text); await page.waitForSelector("#hits li[id]"); await page.press("#q", "Enter"); }, parts = process.argv[3]?.split(",") ?? ["tag", "viertel", "themen"];
  if (parts.includes("tag")) {
    await find("Terrasse");
    await says("Am 21. Juni um 17:00 Uhr steht die Sonne im Westen, 41 Grad hoch.", "After a search for a terrace");
    await stands([6, 21], "17:00", "After the search"); await whole("After the search");
    expect(asked.length === 1, `The file for the way of the sun has another name now (${asked}), so nothing says any more that it loads too early`);
    expect(await page.evaluate(() => matchMedia("(min-width:900px)").matches || document.querySelector("#sheet").classList.contains("low")), "The page of the sun covers the map");
    const cut = await page.evaluate(() => { const low = Math.min(innerHeight, document.querySelector("#sheet").getBoundingClientRect().bottom); return [...document.querySelectorAll("#page .buttons, #page .pair, #page .step, #page .slider")].slice(0, 3).filter((e) => e.getBoundingClientRect().bottom > low).length; });
    expect(!cut, "The sheet cuts off the days or the time");
    await shot(`${device}-juni`);
    // In December the sun has set at 17:00. The map then shows it an hour before, and goes back to 17:00 in June.
    await named("Dez."); await says("Am 21. Dezember um 15:15 Uhr", "On the shortest day"); await stands([12, 21], "15:15", "On the shortest day");
    await wait(2000); await shot(`${device}-dezember`);
    await named("Juni"); await stands([6, 21], "17:00", "Back in June");
    expect(await pull((9 * 60) / STEP), "The slider is made anew under the finger");
    await says("Am 21. Juni um 09:00 Uhr steht die Sonne im Osten", "After pulling the slider"); await stands([6, 21], "09:00", "After pulling the slider");
    await pull((23 * 60) / STEP); await says("geht die Sonne um 21:5", "After the set of the sun"); await stands([6, 21], "23:00", "After the set of the sun");
    await wait(2000); await shot(`${device}-nacht`);
    await named("Sonnenstand ausschalten"); await stands(null, null, "After switching it off"); expect(await live(), "After switching it off, the map doesn't go back to now");
    // It comes back as people left it, from the page of the weather too, and the button on the map leads to it then.
    await press("#weather"); await named("Sonnenstand zeigen"); await stands([6, 21], "23:00", "From the page of the weather");
    await pull((18 * 60) / STEP); await press("#close"); await stands([6, 21], "18:00", "After closing the page");
    // Whoever takes a photo chooses the same days and times there.
    await press("#photos"); await page.waitForFunction(() => document.body.classList.contains("shoots"), null, { timeout: 60_000 });
    if (await page.evaluate(() => !matchMedia("(min-width:900px)").matches)) await press("#adjust");
    await named("Dez."); await stands([12, 21], "15:15", "In the photo mode"); await wait(3000); await shot(`${device}-foto`); await named("Juni"); await stands([6, 21], "18:00", "Back in June in the photo mode");
    await press("#ready"); await stands([6, 21], "18:00", "After the photo mode");
    await press("#weather"); await says("Am 21. Juni um 18:00 Uhr", "After the button on the map");
    // The page keeps the time, and the parts below start at 17:00.
    await pull((17 * 60) / STEP); await stands([6, 21], "17:00", "After pulling the slider again");
    await press("#light"); await stands(null, null, "After the button for the light"); expect(!/^Sonnenstand/.test(await title()) || await page.evaluate(() => document.querySelector("#sheet").hidden), "After the button for the light, the page of the sun stays");
  }
  if (parts.includes("viertel")) {
    // The new quarter, for whoever plans a terrace there. Its page is complete once all houses stand, which takes a busy computer without a graphics card more than a minute.
    await theme("Neubaugebiet"); await page.waitForFunction(() => !/werden geladen/.test(document.querySelector("#page").textContent), null, { timeout: 240_000 }); await says("So könnte das neue Viertel aussehen", "In the new quarter");
    await named("Sonne"); await stands([6, 21], "17:00", "In the new quarter"); await whole("In the new quarter");
    expect(await page.evaluate(() => !document.querySelector("#hint").textContent), "The hint about moving the map lies over the way of the sun");
    await wait(4000); await shot(`${device}-viertel`);
    await press("#back"); await says("So könnte das neue Viertel aussehen", "On the way back"); await stands([6, 21], "17:00", "On the way back to the new quarter");
    await find("Grundstück 6");
    await page.waitForFunction(() => /^Grundstück/.test(document.querySelector("#title").textContent), null, { timeout: 60_000 }); await arrived();
    await begins("Sonnenstand"); await says("Am 21. Juni um 17:00 Uhr", "On the card of a plot"); await whole("At a plot"); await wait(3000); await shot(`${device}-garten`);
    // Where someone walks, it is at the sky around them, and they look toward it first.
    await press("#go"); await onFoot(); await wait(3000);
    const { at, far, facing } = await page.evaluate(() => { const { at, far, sun: [x, , z] } = window.oelde.sunpathStatus(), off = window.oelde.walker().facing() + Math.atan2(x, -z); return { at, far, facing: Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) }; });
    expect(far > 1000 && at[1] < 200, `On foot the way of the sun isn't at the sky but at ${at}, ${far} m wide`);
    expect(facing < 0.2, `Someone who sets out looks ${(facing * 57.3).toFixed()} degrees past the sun`);
    await shot(`${device}-fuss`);
    await press("#away"); await page.waitForFunction(() => !document.body.classList.contains("roams"), null, { timeout: 30_000 });
    await stands([6, 21], "17:00", "After the walk");
  }
  if (parts.includes("themen")) {
    // A theme that shows the light of another day takes over, and gives back the light of now.
    const heat = async () => { await theme("Hitzetag"); await page.waitForFunction(() => /15:00 Uhr$/.test(document.querySelector("#weather span").textContent), null, { timeout: 60_000 }).catch(async () => wrong.push(`The day of the heat doesn't show its light but "${await sky()}"`)); };
    await find("Sonnenstand"); await stands([6, 21], "17:00", "After a search for the sun"); await heat(); await page.waitForFunction(() => !window.oelde.sunpathStatus(), null, { timeout: 15_000 }).catch(() => wrong.push("The way of the sun stays over a theme with a light of its own"));
    await press("#chips .on button + button"); await page.waitForFunction(() => /°C/.test(document.querySelector("#weather span").textContent), null, { timeout: 30_000 }).catch(async () => wrong.push(`After the day of the heat, the map doesn't go back to now but says "${await sky()}"`));
    // The other way around, the sun takes over from the theme.
    await heat(); await find("Sonnenstand"); await stands([6, 21], "17:00", "Over a theme with a light of its own");
    await press("#chips .on button + button"); await stands([6, 21], "17:00", "After that theme ends");
    // Over the land of an old map it stays, because the sun went the same way then.
    await theme("Zeitreise"); await stands([6, 21], "17:00", "Over an old map"); await wait(5000); await shot(`${device}-damals`);
    // The TV mode shows its own light, and the map goes on with now afterwards.
    await press("#t-mehr"); await begins("TV-Modus"); await page.waitForFunction(() => document.body.classList.contains("watches"), null, { timeout: 120_000 }); await stands(null, null, "In the TV mode");
    await page.keyboard.press("Escape"); await page.waitForFunction(() => !document.body.classList.contains("watches"), null, { timeout: 60_000 }).catch(() => wrong.push("Escape doesn't end the TV mode"));
    await stands(null, null, "After the TV mode");
    // The way back of a phone and of a browser ends it like everything else.
    await find("Sonnenstand"); await stands([6, 21], "17:00", "Before the way back");
    // On a phone nothing else is open. Beside the map of a computer the page of the sun goes first, because it opened last.
    await wait(1500); await page.goBack(); await stands(null, null, "After going back");
    expect(!/^Sonnenstand/.test(await words()), "After going back, the page of the sun stays");
  }
  await finish();
}

if (what === "tageszeit") {
  const at = (clock) => Date.parse(`2026-12-28T${clock}:00+01:00`), stepOf = (clock) => minutesAt(at(clock)) / STEP, LAST = 1440 / STEP - 1, device = process.env.GERAET ?? "computer";
  await page.clock.setFixedTime(new Date(at("12:15")));
  await page.goto(`${home}/#blick=${process.env.BLICK ?? "51.8262,8.1437,235,420,0.2,30"}`);
  await page.waitForFunction(() => window.oelde && window.opened, null, { timeout: 240_000 });
  expect(await page.evaluate(() => window.opened) === "Tag", "At noon the map doesn't open in daylight");
  // What the map is told, beside what the page says.
  await page.evaluate(() => { const { time } = window.oelde; window.oelde.time = (t) => { window.sun = t; time(t); }; });
  const center = await page.evaluate(() => window.oelde.place.center);
  /** Whether the slider, both buttons on the map and the sun all show this time. "live" means that they follow the clock. */
  const shows = async (clock, word, live, after) => {
    const sun = sunAt(center, at(clock)), when = `${after}, at ${clock}`;
    // The map gets a new sun only a few times a second, and without a graphics card a picture takes longer than that.
    await page.waitForFunction((s) => !window.sun || Math.hypot(window.sun.up - s.up, window.sun.toward - s.toward) < 0.1, sun, { timeout: 60_000 }).catch(async () => wrong.push(`${when}: the sun stands at ${JSON.stringify(await page.evaluate(() => window.sun))} instead of ${JSON.stringify(sun)}`));
    const now = await page.evaluate(() => { const text = (q) => document.querySelector(q).textContent, input = document.querySelector("#page input"); return { step: text("#page .step b"), said: input.getAttribute("aria-valuetext"), value: Number(input.value), weather: text("#weather span"), light: text("#light span"), live: document.querySelector("#page .pair button").getAttribute("aria-pressed") === "true" }; });
    expect(now.step === `${clock} Uhr` && now.said === now.step && now.value === stepOf(clock), `${when}: the slider shows ${now.step}, says ${now.said} and stands at ${now.value}`);
    expect(now.weather.endsWith(` · ${clock} Uhr`) !== live && now.live === live, `${when}: the button of the weather says "${now.weather}"`);
    expect(now.light === word, `${when}: the button of the light says "${now.light}"`);
  };
  await page.waitForFunction(() => /°C/.test(document.querySelector("#weather span").textContent), null, { timeout: 30_000 });
  await press("#weather");
  await shows("12:15", "Tag", true, "When it opens");
  // The search leaves it open, and opens it again after someone pulled it up and closed it. On a phone it is low then, so the map stays in view.
  for (const before of [[], ["#pull", "#close"]]) {
    for (const button of before) await press(button);
    await page.fill("#q", "Uhrzeit");
    await page.waitForSelector("#hits li");
    await page.press("#q", "Enter");
    expect(await page.evaluate(() => { const sheet = document.querySelector("#sheet"); return !sheet.hidden && document.querySelector("#title").textContent === "Tageszeit und Wetter" && (matchMedia("(min-width:900px)").matches || sheet.classList.contains("low")); }), "The search doesn't open the slider for the time of day, or not low enough to see the map");
  }
  await wait(6000);
  await shot(`${device}-jetzt`);
  for (const [clock, word] of [["08:30", "Morgen"], ["14:00", "Tag"], ["16:15", "Abend"], ["16:45", "Abend"], ["22:00", "Nacht"]]) {
    expect(await pull(stepOf(clock)), "The slider is made anew under the finger");
    await shows(clock, word, false, "After pulling the slider");
    await wait(5000);
    await shot(`${device}-${clock.replace(":", "")}`);
  }
  // The keyboard moves it too, and stays on it. So do the arrows beside the time.
  await page.focus("#page input");
  await page.keyboard.press("ArrowLeft");
  await shows("21:45", "Nacht", false, "After the left arrow key");
  expect(await page.evaluate(() => document.activeElement === document.querySelector("#page input")), "The keyboard loses the slider");
  await press("#page .step button:last-child");
  await shows("22:00", "Nacht", false, "After the arrow for later");
  // Between two quarters of an hour, the arrows go to the next one and the last one, and skip none.
  for (const [button, clock] of [["last", "12:30"], ["first", "12:15"]]) {
    await page.clock.setFixedTime(new Date(at("12:20")));
    await press("#page .pair button");
    await press(`#page .step button:${button}-child`);
    await shows(clock, "Tag", false, "After an arrow at 12:20");
  }
  await page.clock.setFixedTime(new Date(at("12:15")));
  await pull(LAST);
  expect(await page.evaluate(() => document.querySelector("#page .step button:last-child").disabled), "The arrow for later goes on after the last step");
  // The button for the light moves the slider along, and fair weather leaves it alone.
  await press("#light");
  await shows("14:00", "Tag", false, "After the button for the light");
  await press("#page .pair button:last-child");
  await shows("14:00", "Tag", false, "After the button for fair weather");
  // A theme doesn't change a time that someone chose.
  await pull(stepOf("22:00"));
  await theme("Solaranlagen");
  expect(await page.textContent("#light span") === "Nacht", "A theme changes the time that someone chose");
  await press("#weather");
  await press("#page .pair button");
  await shows("12:15", "Tag", true, "After going back to now");
  // On a phone the slider shows as a whole without pulling the sheet up, even with the way back to the themes above it.
  const cut = await page.evaluate(() => { const low = document.querySelector("#sheet").getBoundingClientRect(); return [...document.querySelectorAll("#page .step, #page .slider")].filter((e) => { const r = e.getBoundingClientRect(); return r.bottom > Math.min(low.bottom, innerHeight) || r.top < low.top || r.right > low.right || r.left < low.left; }).map((e) => e.className); });
  expect(!cut.length, `The sheet cuts ${cut.join(", ")}`);
  // A real finger on it pulls the sun along and not the sheet.
  if (SCREENS[device].hasTouch) {
    const finger = await context.newCDPSession(page), [x, y, long] = await page.evaluate(() => { const r = document.querySelector("#page input").getBoundingClientRect(); return [r.left + 15, r.top + r.height / 2, r.width - 30]; }), touch = (type, step) => finger.send("Input.dispatchTouchEvent", { type, touchPoints: step === undefined ? [] : [{ x: x + (long * step) / LAST, y }] });
    await touch("touchStart", stepOf("12:15"));
    for (let step = stepOf("12:30"); step <= stepOf("18:00"); step++) await touch("touchMove", step);
    await touch("touchEnd");
    await shows("18:00", "Nacht", false, "After a finger pulled the slider");
    expect(await page.evaluate(() => document.querySelector("#sheet").classList.contains("low")), "A finger on the slider pulls the sheet up");
  }
  await finish();
}

if (what === "saeulen") {
  const { stations } = JSON.parse(readFileSync(join(root, "places/de/oelde/charging.json"), "utf8")), [, , , named, beside = "28", away = "5", time = "afternoon"] = process.argv, made = new Set(), now = Date.now();
  // One free point after a taken one, so both lights are to be seen.
  const data = Object.fromEntries(stations.flatMap((s) => s.posts.flatMap((p) => p.points)).filter((p) => p.live).map((p, i) => [p.live, { said: i % 2 ? "busy" : "free", at: now }]));
  await page.route("**/live/laden", (r) => r.fulfill({ json: { at: now, now, next: 60, keep: 600, failed: false, data } }));
  const wanted = stations.flatMap((s) => s.posts.map((post, i) => ({ id: s.id, post, i }))).filter(({ id, post }) => { if (named && named !== "alle") return named.split(",").includes(id); const look = `${post.model}-${post.look}`; return !made.has(look) && made.add(look); }).filter(({ i }) => beside !== "seite" || !i);
  await page.goto(`${home}/#blick=51.8262,8.1420,20,300,0.55,10`);
  await page.waitForFunction(() => window.oelde?.charging(), null, { timeout: 240_000 });
  await theme("Ladesäulen");
  await page.evaluate(() => { for (const el of document.querySelectorAll("body > *")) if (!el.querySelector("canvas")) el.style.display = "none"; });
  await page.evaluate((t) => window.oelde.time(t), time);
  for (const { id, post, i } of wanted) {
    await page.evaluate(([at, facing, distance]) => { const city = window.oelde; city.setCamera({ at, facing, distance, rise: 0.12, lift: city.knoll(at) + 1.1 }); }, [post.at, (beside === "seite" ? (stations.find((s) => s.id === id).view ?? post.facing - 28) + 180 : post.facing - Number(beside) + 540) % 360, Number(away)]);
    await wait(3500);
    await shot(`${id}${i ? `-${i + 1}` : ""}`);
  }
  console.log([...new Set(wrong)].join("\n") || "Nothing wrong.");
  process.exit(wrong.length ? 1 : 0);
}
if (what === "laden") {
  // Everything is free, apart from the town hall, where all is taken, and Miele, which says nothing.
  const { stations } = JSON.parse(readFileSync(join(root, "places/de/oelde/charging.json"), "utf8")), now = Date.now(), asked = [];
  let answer = { at: now, now, next: 1, keep: 600, failed: false, data: Object.fromEntries(stations.filter((s) => s.id !== "miele").flatMap((s) => s.posts.flatMap((p) => p.points).filter((p) => p.live).map((p) => [p.live, { said: s.id === "rathaus" ? "busy" : "free", at: now - 60_000 }]))) };
  await page.route("**/live/laden", (r) => { asked.push(new URL(r.request().url()).pathname); return r.fulfill({ json: answer }); });
  const card = () => page.evaluate(() => (document.querySelector("#sheet").hidden ? "" : document.querySelector("#sheet").innerText.trim())), until = (text, test) => page.waitForFunction(test, null, { timeout: 30_000 }).catch(() => wrong.push(text));
  await page.goto(`${home}/#blick=51.8262,8.1420,20,1500,0.55,10`);
  await page.waitForFunction(() => window.oelde?.charging(), null, { timeout: 240_000 });
  await wait(3000);
  expect(!asked.length, "The page asks for live data before anyone wants to see it");
  await theme("Ladesäulen");
  await until("The panel of the charging stations never says how many are free", () => document.querySelectorAll("#page .legend li").length === 3);
  await wait(3000);
  await shot("tafel");
  expect(asked.length > 1 && asked.every((a) => a === "/live/laden"), `The page asks for ${asked.join(", ")}`);
  const [free, busy, silent] = await page.evaluate(() => [...document.querySelectorAll("#page .legend li small")].map((s) => Number(s.textContent)));
  expect(free > 20 && busy === 1 && silent > 0 && free + busy + silent === stations.length, `The panel counts ${free}, ${busy} and ${silent} of ${stations.length} stations`);
  // What people unfolded stays open when a new answer comes.
  await page.evaluate(() => { document.querySelector("#page details").open = true; window.kept = document.querySelector("#page"); });
  await wait(6000);
  expect(await page.evaluate(() => document.querySelector("#page details").open), "The text about the data folds up again when a new answer comes");
  await named("Nächste freie Säule");
  await wait(9000);
  await shot("frei");
  expect(/^Ladesäule /m.test(await card()) && /\bfrei\b/.test(await card()) && /Meldung/.test(await card()), `The next free station shows ${await card()}`);
  await page.fill("#q", "Ladestation Rathaus");
  await page.waitForSelector("#hits li");
  await page.press("#q", "Enter");
  await wait(9000);
  await shot("rathaus");
  expect(/^Ladesäule Rathaus/m.test(await card()) && /belegt/.test(await card()), `The charging station at the town hall shows ${await card()}`);
  // Someone taps the post itself, after closing its card. The houses behind it stand higher on the screen and open first.
  await press("#close");
  await wait(3000);
  expect(!(await card()) && !(await page.evaluate(() => window.oelde.charging().chosen)), "The card of a charging station comes back after someone closed it");
  await page.evaluate(() => { for (let y = 0.15; y < 0.75 && (document.querySelector("#sheet").hidden || !/^Ladesäule/.test(document.querySelector("#title").textContent)); y += 0.02) window.oelde.tap(0, 1 - 2 * y); });
  await wait(1000);
  expect(/^Ladesäule Rathaus/m.test(await card()), `A tap on a charging station opens ${await card()}`);
  // When nobody answers, nothing old stays on the map.
  answer = { at: 0, now, next: 1, keep: 600, failed: true, data: null };
  await until("Without an answer, the card doesn't say so", () => /lässt sich gerade nicht abrufen/.test(document.querySelector("#page").innerText) && !/belegt/.test(document.querySelector("#page").innerText));
  await shot("ohne-daten");
  await theme("Windräder");
  await wait(1500);
  const many = asked.length;
  expect(await page.evaluate(() => { const c = window.oelde.charging(); return !c.on && !c.chosen && /^Wind/.test(document.querySelector("#title").textContent); }), "The charging stations stay when the wind turbines take their place");
  await wait(7000);
  expect(asked.length === many, "The page goes on asking for live data that nobody sees");
  // Without a theme, the card of a station asks too, until people go somewhere else in the menu or put the weather away that they opened on top of it.
  await press("#chips .on button + button");
  for (const away of [async () => press("#t-mehr"), async () => { await press("#weather"); await wait(500); await press("#close"); }]) {
    await page.evaluate(() => window.oelde.charging({ choose: "rathaus" }));
    await wait(2500);
    const before = asked.length;
    expect(/^Ladesäule Rathaus/m.test(await card()) && before > many, `Without a theme, a charging station shows ${await card()} after ${before - many} more questions`);
    await away();
    await wait(1500);
    const after = asked.length;
    await wait(5000);
    expect(asked.length === after && !(await page.evaluate(() => window.oelde.charging().chosen)), "A charging station stays chosen, or asks for live data, after its card is gone");
    if (await card()) await press("#close");
  }
  await finish();
}

if (what === "tastatur") {
  const key = (name) => page.keyboard.press(name), wide = !SCREENS[process.env.GERAET]?.isMobile;
  /** What the keyboard is on: an id, or the words of a button. */
  const on = () => page.evaluate(() => { const at = document.activeElement; return at === document.body ? "nothing" : at.tagName === "CANVAS" ? "map" : at.id || (at.getAttribute("role") ?? at.getAttribute("aria-label") ?? at.textContent); });
  const is = async (should, text) => {
    const right = (now) => (should instanceof RegExp ? should.test(now) : now === should);
    let now;
    // A slow computer takes some seconds for a picture, and the keyboard follows after that.
    for (let i = 0; i < 20 && !right(now ?? ""); i++) { await wait(400); now = await on(); }
    expect(right(now), `${text}: the keyboard is on "${now}" instead of ${should}`);
  };
  /** Presses Enter on something, the way people do it who don't use a mouse. */
  const enter = async (selector) => { await page.focus(selector); await key("Enter"); };
  const title = () => page.evaluate(() => (document.querySelector("#sheet").hidden ? "" : document.querySelector("#title").textContent));
  const find = async (text, kind) => { await page.fill("#q", text); await page.waitForSelector("#hits li"); await wait(300); const i = await page.evaluate((k) => [...document.querySelectorAll("#hits li")].findIndex((li) => li.lastChild.textContent === k), kind); for (let n = 0; n < i; n++) await key("ArrowDown"); await key("Enter"); };
  await page.goto(`${home}/#blick=51.8262,8.1437,60,260,0.7,5`);
  await page.waitForFunction(() => window.oelde?.buses(), null, { timeout: 240_000 });
  const way = [];
  for (let i = 0; i < 40 && way.at(-1) !== "nothing"; i++) { await key("Tab"); way.push(await on()); }
  for (const id of ["skip", "map", "q", ...(wide ? ["in", "out"] : ["look"]), "t-orte", "t-themen", "go", "t-mehr"]) expect(way.includes(id), `The Tab key never comes to "${id}"`);
  await enter("#skip");
  await is("t-orte", "Going straight to the menu");
  // The sheet, and back to where people came from.
  await enter("#t-themen");
  await is("title", "Opening the themes");
  await key("Escape");
  await is(wide ? "title" : "t-themen", "Closing the themes");
  await theme("Busse und Bahn");
  await enter("#page .legend li:nth-child(3) button");
  await is(/^277/, "Choosing a line");
  await enter("#chips .on button + button");
  await is(/^(?!nothing)/, "Switching a theme off");
  await enter("#weather");
  await is("title", "Opening the weather");
  await page.focus("#page input");
  await key("ArrowRight");
  await is("Uhrzeit", "Pulling the slider for the time of day");
  await enter("#page .pair button:last-child");
  await is("Schönes Wetter", "Switching to fair weather");
  await enter("#close");
  await is(wide ? "title" : "weather", "Closing the weather");
  // The search. What it found goes away with Escape and with Tab.
  await page.fill("#q", "xyzzy");
  await page.waitForSelector("#hits li.none");
  await page.waitForFunction(() => /^Nichts gefunden/.test(document.querySelector("#found").textContent), null, { timeout: 5000 }).catch(() => wrong.push("Nobody hears that the search found nothing"));
  await key("Escape");
  await is("q", "Leaving what the search found");
  await page.fill("#q", "Rathaus");
  await page.waitForSelector("#hits li");
  await key("Tab");
  expect(await page.evaluate(() => document.querySelector("#hits").hidden), "What the search found stays open after someone went on");
  await find("Marienhospital", "Krankenhaus");
  await is("title", "Choosing a place from the search");
  await find("Innenstadt", "Ziel");
  await enter("#page button:last-of-type");
  await wait(400);
  expect(await page.evaluate(() => document.querySelector("#sheet").contains(document.activeElement)), "Going on to the next sight, the keyboard leaves the sheet");
  await enter("#close");
  await is(wide ? "title" : "map", "Closing the card of a sight");
  await find("Lange Straße", "Straße");
  await is("map", "Choosing a street from the search");
  // A stop: its card, one of its lines and back to the map.
  await find("Olympiahalle", "Haltestelle");
  await page.waitForFunction(() => document.activeElement.getAttribute("role") === "dialog", null, { timeout: 30_000 }).catch(() => wrong.push("The keyboard doesn't come to the card of a stop"));
  expect(await page.evaluate(() => document.activeElement.getAttribute("aria-label")) === "Olympiahalle", "The card of a stop doesn't say its name");
  await shot("haltestelle");
  const line = await page.textContent("#city [role=dialog] button[aria-pressed]");
  await enter("#city [role=dialog] button[aria-pressed]");
  await is(line, "Choosing a line at a stop");
  await key("Escape");
  await is("map", "Closing the card of a stop");
  // Two villages have a stop of this name, and each opens its own card.
  await find("Haltestelle Schule", "Haltestelle, Samtholzstraße");
  // The keyboard comes to the card with the next picture of the map, and only then does Escape close it.
  await page.waitForFunction(() => document.activeElement.getAttribute("role") === "dialog" && /276/.test(document.activeElement.textContent), null, { timeout: 30_000 }).catch(() => wrong.push("The search opens the stop of this name in another village"));
  await key("Escape");
  await is("map", "Closing the card of a stop found by its street");
  // Enter opens what stands in the ring in the middle of the map.
  await page.evaluate(() => window.oelde.setCamera({ at: [51.82193, 8.14285], facing: 0, distance: 200, rise: 1.4, lift: 0 }));
  await wait(2500);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector("#city"), "::after").content !== "none"), "The ring in the middle of the map is missing");
  await shot("ring");
  await key("Enter");
  await wait(1000);
  expect(await title() === "Marienhospital", `Enter on the hospital opens "${await title()}"`);
  await is("map", "Opening something on the map");
  await key("Escape");
  await wait(400);
  expect(await title() === (wide ? "Orte" : ""), "Escape on the map leaves the card open");
  // On foot and back.
  await enter("#go");
  await onFoot();
  await is(/^(walk|away)$/, "Starting to walk");
  const was = await walker();
  await key("KeyE");
  await wait(1000);
  expect(Math.abs(apart((await walker()).facing, was.facing) + 30) < 2, "The E key doesn't turn the view 30 degrees to the right");
  await key("Escape");
  await is("go", "Coming back to the map");
  // As large as 400 % on a computer, there is still something to read.
  await page.setViewportSize({ width: 360, height: 225 });
  await page.evaluate(() => { if (!document.querySelector("#sheet").hidden) document.querySelector("#close").click(); });
  await press("#t-themen");
  await wait(500);
  expect(await page.evaluate(() => document.querySelector("#page").offsetHeight > innerHeight / 2), "Zoomed in to 400 %, the sheet has no room for its text");
  await shot("gross");
  await finish();
}

if (what === "falten") {
  const seen = (...ids) => page.evaluate((all) => all.filter((id) => { const el = document.querySelector(id), r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(el).visibility !== "hidden"; }), ids);
  /** Whether just these of all that belongs to the menu show, and how wide the map leaves it. */
  const shows = async (text, side, ...should) => {
    const all = ["#folds", "#unfold", "#menu", "#ways", "#sheet", "#photo"], now = await seen(...all), left = await page.evaluate(() => document.querySelector("#city canvas").getBoundingClientRect().left);
    expect(String(now) === String(all.filter((id) => should.includes(id))), `${text}: these show: ${now}`);
    expect(left === side, `${text}: the map begins at ${left} instead of ${side}`);
  };
  const on = () => page.evaluate(() => document.activeElement.id), title = () => page.textContent("#title"), name = () => page.getAttribute("#narrow", "aria-label");
  /** What lies over something else that people read or press, and what reaches out of the window. */
  const overlaps = async (text) => {
    const wrongs = await page.evaluate(() => {
      const parts = ["#folds", "#unfold", "#menu", "#ways", "#sheet", "#find", "#chips", "#tools", "#weather", "#leave", "#plan", "#moves", "#credit"].map((id) => [id, document.querySelector(id).getBoundingClientRect()]).filter(([id, r]) => r.width > 1 && getComputedStyle(document.querySelector(id)).visibility !== "hidden"), out = [];
      for (const [i, [a, r]] of parts.entries()) {
        if (r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) out.push(`${a} reaches out of the window`);
        for (const [b, q] of parts.slice(i + 1)) if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 0.5 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 0.5) out.push(`${a} lies over ${b}`);
      }
      for (const b of document.querySelectorAll(":is(#folds, #menu, #ways) button, #unfold")) if (b.getClientRects().length && (b.scrollWidth > b.offsetWidth || b.offsetHeight < 44 || b.offsetWidth < 44)) out.push(`${b.textContent.trim() || b.id} is too small`);
      return out;
    });
    expect(!wrongs.length, `${text}: ${wrongs.join(", ")}`);
  };
  await page.goto(`${home}/#blick=51.8262,8.1437,60,700,0.9,5`);
  await page.waitForFunction(() => window.oelde?.buses() && !document.querySelector("#go").disabled, null, { timeout: 240_000 });
  await shows("At first", 340, "#folds", "#menu", "#sheet"); await overlaps("At first"); await wait(1500); await shot("ganz");
  // Every new width of the map empties it. This looks after the map itself has heard of it and before the browser shows anything.
  await page.evaluate(() => {
    const canvas = document.querySelector("#city canvas"), small = Object.assign(document.createElement("canvas"), { width: 16, height: 16 }).getContext("2d", { willReadFrequently: true });
    window.widths = [];
    new ResizeObserver(() => { small.clearRect(0, 0, 16, 16); small.drawImage(canvas, 0, 0, 16, 16); window.widths.push(new Set(new Uint32Array(small.getImageData(0, 0, 16, 16).data.buffer)).size > 1); }).observe(document.querySelector("#city"));
  });
  // A list that people opened waits while the menu is a strip, and comes back with it.
  await press("#t-themen");
  await press("#narrow");
  await shows("As a strip", 92, "#folds", "#menu"); await overlaps("As a strip");
  expect(await name() === "Menü vergrößern" && await on() === "narrow", `As a strip, the button is called "${await name()}", and the keyboard is on "${await on()}"`);
  await wait(1500); await shot("schmal");
  // A button of the strip opens its page over the map, and closes it again. So does the way back.
  await press("#t-mehr"); await shows("With a page over the map", 92, "#folds", "#menu", "#sheet"); await overlaps("With a page over the map");
  expect(await title() === "Mehr" && (await seen("#close")).length, "The page of the strip isn't the one of its button, or has no ×");
  await press("#t-mehr"); await shows("After a second press", 92, "#folds", "#menu");
  // Browsers skip the entries of a page that nobody has really touched.
  await page.click("#t-orte"); await wait(300); await page.goBack(); await wait(600); await shows("After the way back", 92, "#folds", "#menu");
  // The station opens a board of its own over everything, and leaves the map as free as it was.
  await page.fill("#q", "Bahnhof Oelde"); await page.waitForSelector("#hits li"); await wait(300); await page.keyboard.press("Enter");
  await page.waitForSelector(".station-board[open]"); await wait(500); await shot("schmal-tafel");
  await page.click(".station-board header button"); await wait(300); await shows("After the board of the station", 92, "#folds", "#menu");
  await theme("Busse und Bahn"); await wait(1500); await overlaps("With a theme"); await shot("schmal-thema");
  await press("#narrow"); await shows("Whole again", 340, "#folds", "#menu", "#sheet");
  expect(await title() === "Busse und Bahn" && await name() === "Menü verkleinern", `Whole again, the menu shows "${await title()}", and its button is called "${await name()}"`);
  // Whatever frees the map leaves that page waiting: a street from the search, the photo mode and a tap on the map.
  await press("#narrow"); await page.click("#chips .on button"); await shows("With the page of the theme", 92, "#folds", "#menu", "#sheet");
  await page.mouse.click(900, 420); await page.waitForFunction(() => document.querySelector("#sheet").hidden || document.querySelector("#sheet").matches(".card"), null, { timeout: 30_000 }).catch(() => wrong.push("A tap on the map leaves the page of the theme over it"));
  await page.evaluate(() => { if (!document.querySelector("#sheet").hidden) document.querySelector("#close").click(); });
  await press("#narrow"); await press("#t-themen"); await theme("Busse und Bahn"); await press("#narrow");
  await page.fill("#q", "Lange Straße"); await page.waitForSelector("#hits li"); await wait(300); await page.keyboard.press("Enter"); await wait(500); await shows("After the search for a street", 92, "#folds", "#menu");
  await press("#photos"); await page.waitForFunction(() => document.body.classList.contains("shoots")); await press("#ready"); await shows("After a photo with a theme", 92, "#folds", "#menu");
  await press("#narrow"); expect(await title() === "Busse und Bahn", `After a street and a photo, the menu comes back with "${await title()}"`);
  // Folded away, only the button on the map is left. The theme stays on.
  await press("#fold"); await shows("Folded away", 0, "#unfold"); await overlaps("Folded away");
  expect(await on() === "unfold" && (await seen("#chips .on")).length, `Folded away, the keyboard is on "${await on()}", or the theme is gone`);
  await wait(1500); await shot("zu");
  // What stands on the map opens its card over it.
  await page.evaluate(() => document.querySelector("#chips .on button + button").click());
  await page.fill("#q", "Marienhospital"); await page.waitForSelector("#hits li"); await wait(300); await page.keyboard.press("Enter");
  await says("Marienhospital", "Folded away"); await shows("With a card", 0, "#unfold", "#sheet"); await overlaps("With a card"); await wait(1500); await shot("zu-karte");
  await press("#close"); await shows("After the card", 0, "#unfold");
  // The photo mode needs the whole menu, and leaves it as it was.
  await press("#photos"); await page.waitForFunction(() => document.body.classList.contains("shoots"));
  await shows("In the photo mode", 340, "#sheet", "#photo");
  expect(!(await seen("#close")).length, "The light of the photo mode can be closed, and nothing brings it back");
  await press("#ready"); await shows("After the photo mode", 0, "#unfold");
  // On foot.
  await press("#unfold"); await shows("Brought back", 340, "#folds", "#menu", "#sheet"); expect(await on() === "fold", `After the menu is back, the keyboard is on "${await on()}"`);
  await press("#narrow"); await press("#go"); await onFoot(); await wait(1000);
  await shows("On foot", 92, "#folds", "#ways"); await overlaps("On foot"); await shot("schmal-gehen");
  await press("#fold"); await shows("On foot without a menu", 0, "#unfold"); await overlaps("On foot without a menu");
  expect(await on() === "walk", `On foot the arrow keys go to "${await on()}"`);
  await wait(500); await shot("zu-gehen");
  await press("#unfold"); await shows("On foot with the strip again", 92, "#folds", "#ways");
  await press("#fold"); await press("#away"); await wait(500); await shows("Back on the map", 0, "#unfold");
  expect(await on() === "unfold", `Back on the map, the keyboard is on "${await on()}"`);
  await press("#unfold"); await shows("Back on the map with the strip", 92, "#folds", "#menu");
  // Smaller windows have no room for a menu that folds, and the page is as ever there. It is a strip again afterwards.
  await page.setViewportSize({ width: 900, height: 600 }); await wait(500); await overlaps("In a small window");
  await press("#t-themen"); await wait(300); await overlaps("In a small window with the themes"); await shot("klein");
  await press("#fold"); await press("#chips button"); await wait(800); await overlaps("In a small window with a theme"); await press("#unfold"); await press("#t-themen");
  for (const [width, height] of [[390, 844], [844, 390], [932, 430]]) { await page.setViewportSize({ width, height }); await wait(500); expect(!(await seen("#folds", "#unfold")).length && (await seen("#menu")).length && (width < 900 || (await seen("#sheet")).length), `At ${width} x ${height} the menu still folds, or is gone or empty`); }
  await page.setViewportSize({ width: 1280, height: 800 }); await wait(500);
  expect((await page.evaluate(() => document.querySelector("#city canvas").getBoundingClientRect().left)) === 92, "The strip is gone after a small window");
  // The first stop of the Tab key leads to the menu, even if that is folded away.
  await press("#fold"); await press("#skip"); expect(await on() === "t-orte", `The way to the menu leads to "${await on()}"`);
  // The first one is from before anything changed.
  const [, ...widths] = await page.evaluate(() => window.widths);
  expect(widths.length > 10 && widths.every(Boolean), `The map was empty after ${widths.filter((full) => !full).length} of ${widths.length} new widths`);
  expect(!(await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)), "The page keeps something on the device");
  await finish();
}

if (what === "strassen") {
  const device = process.env.GERAET ?? "handy", on = () => page.getAttribute("#names", "aria-pressed"), names = () => page.evaluate(async () => (await window.oelde.streetNames()).shown.map((n) => n.name));
  /** Waits until there are names, or none. */
  const has = async (some) => { for (let i = 0; i < 300; i++) { if (Boolean((await names()).length) === some) return; await wait(200); } wrong.push(`There are ${some ? "no" : "still"} names on the streets`); };
  /** Waits until a notice with these words has come, even if it is gone again: without a graphics card, a picture can take longer than a notice stays. */
  const tells = (words, text) => page.waitForFunction((w) => window.notices.some((n) => n.includes(w)), words, { timeout: 30_000 }).catch(() => wrong.push(text));
  let asked = 0, broken = true;
  await page.route("**/road-facts.json", (r) => { asked++; return broken ? r.fulfill({ status: 500 }) : r.continue(); });
  await page.goto(home);
  await page.waitForFunction(() => window.oelde?.buses(), null, { timeout: 240_000 });
  await page.evaluate(() => { const toast = document.querySelector("#toast"); window.notices = []; new MutationObserver(() => window.notices.push(toast.textContent)).observe(toast, { childList: true }); });
  expect(!asked, "The names of the streets load before anybody asks for them");
  await press("#names");
  await tells("konnten nicht geladen werden", "The page doesn't say that the names couldn't be loaded");
  expect(await on() === "false", "The button stays on although there are no names");
  broken = false;
  await press("#names");
  await has(true);
  expect(await on() === "true", "The button doesn't say that the names are there");
  expect(await page.evaluate(() => window.oelde.gaze().goal.rise > 0.5), "The view stays so low that houses hide the streets");
  await wait(6000);
  await shot(`${device}-start`);
  await press("#t-mehr");
  expect(await page.getAttribute("#signs", "aria-pressed") === "true", '"Mehr" doesn\'t say that the names are there');
  await press("#signs");
  await has(false);
  expect(await on() === "false" && await page.getAttribute("#signs", "aria-pressed") === "false", "The two buttons don't agree");
  await press("#close");
  await page.fill("#q", "Straßennamen");
  await page.waitForSelector("#hits li[role=option]");
  await page.evaluate(() => document.querySelector("#hits li[role=option]").click());
  await has(true);
  for (const [name, view, some, night] of [["wohngebiet", "51.8330,8.1500,0,400,0.9,5", ["Rubensweg", "Albrecht-Dürer-Straße"]], ["nacht", "51.8330,8.1500,0,400,0.9,5", ["Rubensweg"], true], ["nah", "51.8330,8.1500,0,200,0.9,2", ["Rubensweg"]], ["weit", "51.8255,8.1435,0,1600,0.8,5", ["Warendorfer Straße"]]]) {
    await page.evaluate(([view, night]) => { window.oelde.time(night ? "night" : "afternoon"); location.hash = `blick=${view}`; }, [view, night]);
    await wait(1500); await calm(); await wait(3000);
    const all = await names();
    expect(some.every((n) => all.includes(n)), `From "${name}", ${some.join(" or ")} is missing among ${all.join(", ")}`);
    await shot(`${device}-${name}`);
  }
  // They stay with a theme. An old map covers them, and the page says so.
  await page.evaluate(() => { window.oelde.time("afternoon"); location.hash = "blick=51.8330,8.1500,0,400,0.9,5"; });
  await wait(1500);
  await theme("Alter der Häuser"); await calm(); await has(true);
  await shot(`${device}-thema`);
  if ((await tiles()).includes("Zeitreise")) {
    await theme("Zeitreise");
    for (let i = 0; i < 300 && !(await page.evaluate(async () => (await window.oelde.past()).year)); i++) await wait(200);
    await press("#names"); await press("#names");
    await tells("Auf alten Karten", "The page doesn't say that an old map has no names on its streets");
    await shot(`${device}-zeitreise`);
  } else console.log("The old maps aren't here, so nobody can see that they have no names on their streets.");
  await press("#chips .on button + button");
  // From very far away there is no street wide enough, and the page says so.
  await press("#names"); await has(false);
  await page.evaluate(() => { location.hash = "blick=51.8255,8.1435,0,9000,0.9,5"; });
  await wait(1500); await calm();
  await press("#names");
  await tells("Näher heran", "From far away, the page doesn't say why there are no names");
  await finish((w) => !/^500: .*road-facts|status of 500|road-facts\.json could not be loaded/.test(w));
}

if (what === "anhalten") {
  // Along the main street from low above it, with cars, buses and the sky.
  await page.goto(`${home}/#blick=51.8262,8.1437,60,300,0.12,30`);
  await page.waitForFunction(() => window.oelde?.buses() && window.oelde.trains() && window.oelde.turbines(), null, { timeout: 240_000 });
  await page.waitForFunction(() => window.oelde.groundStatus().waiting === 0, null, { timeout: 120_000 });
  // The light between the houses takes about 50 pictures for each of its two squares. That is a second or two on a phone, and minutes without a graphics card.
  await page.waitForFunction(() => { const light = window.oelde.depth(); return !light || (light.on === 1 && !light.busy); }, null, { timeout: 300_000, polling: 500 });
  await wait(12_000);
  // With a time of their own, buses and trains don't catch up with the clock every half minute while everything stands. On a slow computer one of those moments falls into every look.
  await page.evaluate(() => { window.oelde.buses(window.oelde.buses().clock); window.oelde.trains(window.oelde.trains().clock); });
  const clocks = () => page.evaluate(() => [window.oelde.buses().clock, window.oelde.trains().clock]);
  const { default: sharp } = await import("sharp");
  /** Whether something moved between two pictures. Without a graphics card, the computers of GitHub draw a few single pixels a little lighter or darker each time, about one in a thousand and by 13 of 255 at most, which nobody sees. */
  const moved = async (a, b) => {
    const [one, two] = await Promise.all([a, b].map((picture) => sharp(picture).removeAlpha().raw().toBuffer()));
    let many = 0, most = 0;
    for (let i = 0; i < one.length; i += 3) { const by = Math.max(...[0, 1, 2].map((k) => Math.abs(one[i + k] - two[i + k]))); many += by > 0; most = Math.max(most, by); }
    return most > 20 || many > one.length / 3 / 200;
  };
  /** Looks whether the picture changes within some seconds, and whether buses and trains go on. A slow computer still lays the last trees and streets for a while, so a picture that should stand has a few tries. Cars and clouds never pass one. */
  const is = async (should, text, tries = should ? 1 : 10) => {
    const before = await snap(), was = await clocks();
    await wait(3000);
    const now = await clocks(), after = await snap(), moves = { picture: should ? !before.equals(after) : await moved(before, after), buses: now[0] !== was[0], trains: now[1] !== was[1] };
    if (should) console.log(`While everything may move, ${await moved(before, after) ? "a picture shows it clearly" : "a picture hardly shows it"}`);
    if (tries > 1 && Object.values(moves).some(Boolean)) return is(should, text, tries - 1);
    // Whoever reads that something moves wants to see what.
    if (!should && moves.picture) for (const [name, picture] of [["vorher", before], ["nachher", after]]) writeFileSync(join(pictures, `${what}-${name}.png`), picture);
    if (!Object.values(moves).every((m) => m === should)) wrong.push(`${text}: ${JSON.stringify(moves)}. ${await pace()}`);
  };
  /** Presses the button under "Mehr", and puts the sheet away again. */
  const hold = async (should) => { await press("#t-mehr"); await press("#hold"); expect(await page.getAttribute("#hold", "aria-pressed") === String(should), `The button to hold everything still doesn't say ${should}`); await press("#close"); await wait(2000); };
  await is(true, "At first not everything moves");
  await hold(true);
  await is(false, "Something still moves after someone held everything still");
  await shot("steht");
  await hold(false);
  await is(true, "Not everything goes on again");
  // On foot, taps are enough to go on and to look around.
  await press("#go");
  await onFoot();
  await wait(4000);
  /** What a tap on an arrow does: how many meters they go, and how many degrees they turn to the left. With each picture they move on by 0.05 seconds at most, so it waits for some of them too. */
  const tap = async (way, click) => { const a = await walker(); await click(`#pad [data-way=${way}]`); await wait(1500); await drawn(20); const b = await walker(); return { went: Math.hypot(b.x - a.x, b.z - a.z), turned: Math.round(apart(b.facing, a.facing)) }; };
  for (const [name, click] of [["A finger", (s) => page.tap(s)], ["A screen reader", press]]) {
    const ahead = await tap("up", click), left = await tap("left", click), right = await tap("right", click);
    console.log(name, JSON.stringify({ ahead, left, right }));
    // One step of about 0.6 m in the 400 ms of a tap, and only a few centimeters on a slow computer, which draws one or two pictures meanwhile. Without a graphics card it may draw none.
    expect((ahead.went > 0.02 || PATIENCE > 1) && ahead.went < 1.5 && !ahead.turned, `${name} on the arrow ahead: ${JSON.stringify(ahead)}`);
    expect(Math.abs(left.turned - 30) < 3 && Math.abs(right.turned + 30) < 3, `${name} on the arrows to the sides: ${JSON.stringify([left, right])}`);
  }
  await shot("pfeile");
  await finish();
}

if (what === "schonen") {
  // The clock of the page can jump ahead, and it counts the pictures and what the page asks of the map.
  await page.addInitScript(() => {
    const clock = performance.now.bind(performance), { drawElements } = WebGL2RenderingContext.prototype, next = window.requestAnimationFrame.bind(window);
    let fresh = true;
    Object.assign(window, { ahead: 0, pictures: 0, paces: [] });
    performance.now = () => clock() + window.ahead;
    WebGL2RenderingContext.prototype.drawElements = function (...all) { if (fresh && this.canvas.closest?.("#city")) { fresh = false; window.pictures++; next(() => { fresh = true; }); } return drawElements.apply(this, all); };
  });
  const opens = async () => {
    await page.waitForFunction(() => window.oelde && window.oelde.turbines() && !document.querySelector("#go").disabled, null, { timeout: 240_000 });
    await page.evaluate(() => { const { oelde, paces } = window, { pace } = oelde; oelde.pace = (fps) => { paces.push(fps ?? null); pace(fps); }; });
  };
  /** Opens an address on a new page. Without the empty one between, another view would load nothing. */
  const anew = async (hash) => { await page.goto("about:blank"); await page.goto(`${home}/${hash}`); await opens(); };
  /** Sets the clock ahead, and says what the page asked of the map until then. It waits inside the page: whatever a slow machine is still drawing holds up the page's own look at the clock, once a second, just as long. */
  const later = (seconds) => page.evaluate(async (s) => { window.ahead += s * 1000; await new Promise((done) => setTimeout(done, 1500)); return window.paces.map(String).join(); }, seconds);
  const counts = (ms) => page.evaluate(async (ms) => { const was = window.pictures; await new Promise((done) => setTimeout(done, ms)); return window.pictures - was; }, ms);
  /** Whether the same page draws again soon. Slow machines need some time for the first picture. */
  const goesOn = async () => { const was = await page.evaluate(() => { window.stays = true; return window.pictures; }); return page.waitForFunction((n) => window.stays && window.pictures > n, was, { timeout: 10_000 }).then(() => true, () => false); };
  /** How many pixels a map has for each of the page's, which is less on a screen that is no sharper. */
  const SHARP = Number(process.env.SCHARF ?? 2), sharp = (most) => Math.min(SHARP, most);
  const view = () => page.evaluate(() => { const { goal } = window.oelde.gaze(); return [...goal.at, goal.distance, goal.rise]; }), same = (a, b) => a.every((n, i) => Math.abs(n - b[i]) < (i < 2 ? 1e-4 : b[i] * 0.02));
  const wide = () => page.evaluate(() => document.querySelector("#city canvas").width / innerWidth);
  /** Takes the memory of the map away, and says what the page tells people then. With `back`, the browser returns it a moment later. */
  const lose = (back) => page.evaluate(async (back) => { const gl = document.querySelector("#city canvas").getContext("webgl2").getExtension("WEBGL_lose_context"); gl.loseContext(); if (back) setTimeout(() => gl.restoreContext(), 300); await new Promise((done) => setTimeout(done, 150)); const box = document.querySelector("#msg"); return box.hidden ? "" : box.innerText; }, back);
  const message = () => page.evaluate(() => (document.querySelector("#msg").hidden ? "" : document.querySelector("#msg").innerText)), started = async () => { await page.waitForFunction(() => !window.old, null, { timeout: 30_000 }); await opens(); }, mark = () => page.evaluate(() => { window.old = true; });

  const parts = process.argv[3]?.split(",") ?? ["pause", "neustart", "fuss", "tafel"];
  await page.goto(`${home}/#blick=51.8262,8.1437,60,300,0.5,20&thema=wind`);
  await opens();
  const first = await view();
  expect(await wide() === sharp(2), "At first the map isn't as sharp as the phone");
  if (parts.includes("pause")) {
    // Nobody touches it. What someone opened before would lie over the words.
    await press("#look"); await page.focus("#q");
    expect(await page.isVisible("#looks") && await page.isVisible("#hits"), "The search or the button for the view opens nothing");
    const slow = await later(61);
    expect(slow === "30", `After a minute the page asks for ${slow} pictures a second`);
    // The real time counts too, and a slow machine has needed a while to get here.
    const early = await later(100);
    expect(early === "30" && await page.isHidden("#rest"), `The map stops before five minutes are over: ${early}`);
    const stops = await later(140);
    expect(stops === "30,0" && await page.isVisible("#rest"), `After five minutes the map goes on: ${stops}`);
    // The last squares may still arrive, because only the clock of the page is five minutes ahead. Each of them draws its shadow once.
    let more = 1; for (let i = 0; i < 10 && more; i++) more = await counts(2000);
    expect(!more, `A map that has stopped still draws ${more} pictures in two seconds`);
    /** What lies over the words of a map that has stopped. */
    const covers = () => page.evaluate(() => { const words = document.querySelector("#rest span"), { left, top, width, height } = words.getBoundingClientRect(); return [0.05, 0.35, 0.65, 0.95].flatMap((x) => [0.1, 0.5, 0.9].map((y) => document.elementFromPoint(left + x * width, top + y * height))).filter((el) => !words.contains(el) && el !== words.parentElement).map((el) => el?.id || el?.tagName || "nothing"); });
    const over = await covers();
    expect(!over.length, `This lies over the words of a map that has stopped: ${over}`);
    await shot("pause");
    await page.touchscreen.tap(160, 330); await page.waitForTimeout(600);
    expect(await later(0) === "30,0,Infinity" && await page.isHidden("#rest") && await goesOn(), "A touch doesn't wake the map");
    expect(same(await view(), first) && !/card/.test(await page.getAttribute("#sheet", "class") ?? ""), "The touch that wakes the map does something else too");
    await page.evaluate(() => window.oelde.pace(1)); await page.waitForTimeout(1500);
    const few = await counts(5000);
    expect(few >= (PATIENCE > 1 ? 1 : 3) && few <= 6, `With one picture a second the map draws ${few} in five`);
    await page.evaluate(() => window.oelde.pace());
    // On a tablet with a folded menu, the sheet lies over the map.
    await page.setViewportSize({ width: 1024, height: 700 }); await press("#narrow"); await press("#t-themen"); await wait(1000);
    await later(301);
    expect(await page.isVisible("#rest") && await page.isVisible("#sheet"), "On a tablet with a folded menu, the map doesn't stop or the sheet is gone");
    const beside = await covers();
    expect(!beside.length, `On a tablet with a folded menu, this lies over the words of a map that has stopped: ${beside}`);
    await shot("tablet");
    await page.setViewportSize(PHONE.viewport);
    // What follows needs a map that draws. The sheet is still open there, so a finger would choose something.
    await page.keyboard.press("Shift");
    // The words go a moment later, and a slow machine may be busy with its first picture just then.
    const gone = await page.waitForFunction(() => document.querySelector("#rest").hidden, null, { timeout: 10_000 }).then(() => true, () => false);
    expect(gone && await goesOn(), "A key doesn't wake the map");
  }
  if (parts.includes("neustart")) {
    // The browser takes the map away and brings it back by itself.
    await page.evaluate(() => { document.querySelector("#sheet").hidden = true; }); await wait(1500);
    await shot("vorher");
    const told = await lose(true);
    expect(/startet gleich neu/.test(told), `Without its memory the page says "${told}"`);
    await shot("ausfall");
    await page.waitForTimeout(3000);
    expect(await goesOn() && !(await message()), "The map doesn't go on after the browser brought it back");
    await wait(3000); await shot("zurueck");
    // It happens again, so the page starts anew.
    await mark(); await lose(true); await started();
    expect(same(await view(), first), `The page starts again somewhere else: ${await view()} instead of ${first}`);
    expect(await wide() === sharp(1.25) && !(await page.evaluate(() => window.oelde.depth()?.on)), `The page starts again with ${await wide()} pixels for each of its own`);
    expect(await page.evaluate(() => !history.state?.again && !localStorage.length && !sessionStorage.length && !document.cookie), "The page keeps where people were");
    await page.waitForFunction(() => document.querySelector("#chips .on")?.textContent.includes("Wind"), null, { timeout: 60_000 }).catch(() => wrong.push("The theme is gone after the page started again"));
    await shot("neustart");
    // Once more, so soon, and people decide themselves.
    await lose(); await page.waitForSelector("#msg button", { timeout: 30_000 });
    expect(/an derselben Stelle/.test(await message()), `After the second time the page says "${await message()}"`);
    await shot("frage");
    // Once the map has shown where someone is, no spot is kept, and the page doesn't promise one.
    await context.grantPermissions(["geolocation"], { origin: home }); await context.setGeolocation({ latitude: 51.8262, longitude: 8.1437, accuracy: 8 });
    await mark(); await page.click("#msg button"); await started();
    expect(same(await view(), first), `The button starts the page somewhere else: ${await view()} instead of ${first}`);
    await press("#here"); await turnsTo("follows", 'After "Standort"');
    await lose(); await page.waitForSelector("#msg button", { timeout: 30_000 });
    expect(/von vorn/.test(await message()), `After "Standort" the page says "${await message()}"`);
    await shot("frage-standort");
  }
  if (parts.includes("fuss")) {
    if (parts.includes("neustart")) { await anew("#blick=51.8262,8.1437,60,300,0.5,20"); }
    await press("#go"); await onFoot(); await wait(2500);
    await page.evaluate(() => window.oelde.walker().look(-300, 0)); await wait(2500);
    const stood = await walker();
    await mark(); await lose(); await page.waitForFunction(() => !window.old, null, { timeout: 30_000 });
    await onFoot(); await wait(2500);
    const stands = await walker(), far = Math.hypot(stands.x - stood.x, stands.z - stood.z), turned = apart(stands.facing, stood.facing);
    expect(far < 2 && Math.abs(turned) < 5, `On foot people start again ${far.toFixed(1)} m and ${turned.toFixed(0)} degrees from where they were`);
    await shot("zufuss");
  }
  if (parts.includes("tafel")) {
    // The board of the station covers everything, so it makes room for the message, and doesn't come back by itself.
    await anew("#bahnhof-oelde"); await page.waitForSelector(".station-board[open]");
    const there = await view();
    await mark(); const told = await lose();
    expect(/startet gleich neu/.test(told) && !(await page.$("dialog[open]")), "The board of the station hides why the page starts again");
    await page.waitForFunction(() => !window.old && /neu gestartet/.test(document.querySelector("#toast")?.textContent), null, { timeout: 60_000 }).catch(() => wrong.push("After a restart at the station, nothing says why"));
    await started(); await wait(1500);
    expect(!(await page.$("dialog[open]")) && same(await view(), there), `After a restart at the station, its board hides the map, or it is somewhere else: ${await view()} instead of ${there}`);
    await shot("tafel");
    // The TV mode goes on, and the address says so, for a screen that nobody looks after.
    await anew("");
    await press("#t-mehr"); await begins("TV-Modus");
    await page.waitForFunction(() => document.body.classList.contains("watches"), null, { timeout: 30_000 });
    await mark(); await lose(); await started();
    await page.waitForFunction(() => document.body.classList.contains("watches") && location.hash === "#tv", null, { timeout: 30_000 }).catch(async () => wrong.push(`After a restart, the TV mode is off or the address says ${await page.evaluate(() => location.hash)}`));
  }
  // To lose the map is what this is about.
  await finish((w) => !/CONTEXT_LOST|Context Lost|context lost/i.test(w));
}

if (what === "foto") {
  const device = process.env.GERAET ?? "computer", finger = device !== "computer", view = `#blick=${process.env.BLICK ?? "51.8262,8.1437,60,300,0.3,20"}`, name = (kind) => `${device}-${kind}`;
  let paved = false;
  page.on("requestfinished", (r) => { paved ||= /\/app\/(small|large)-/.test(r.url()); });
  await page.goto(`${home}/${view}`);
  await page.waitForFunction(() => window.oelde?.buses() && window.oelde.trains() && window.oelde.turbines(), null, { timeout: 600_000 });
  await page.waitForFunction(() => window.oelde.groundStatus().waiting === 0, null, { timeout: 60_000 }).catch(() => console.log("The sharp ground is still on its way"));
  await wait(8000);
  const seen = (...ids) => page.evaluate((all) => all.filter((s) => { const el = document.querySelector(s); return el?.getClientRects().length && getComputedStyle(el).visibility === "visible"; }), ids);
  const choose = (word) => page.evaluate((w) => [...document.querySelectorAll("#photo button, #page button, #shot button")].find((b) => b.textContent === w).click(), word);
  /** On a phone, the light opens and closes with a button. Elsewhere it stays open. */
  const adjust = () => device === "handy" && press("#adjust");
  const frame = () => page.evaluate(() => { const { x, y, width, height } = document.querySelector("#frame").getBoundingClientRect(); return { x, y, width, height }; });
  /** Presses the shutter and keeps the finished photo. Compared with the page it must show the same, without seams between its tiles. */
  const take = async (kind) => {
    // What lies over the frame isn't on the photo.
    const clip = await frame(), began = performance.now(), cover = (how) => page.evaluate((v) => { for (const id of ["tools", "hint"]) document.getElementById(id).style.visibility = v; }, how);
    await cover("hidden");
    const shown = (await snap({ clip })).toString("base64");
    await cover("");
    await press("#shoot");
    await page.waitForSelector("#shot[open]", { timeout: 200_000 });
    const [file] = await Promise.all([page.waitForEvent("download"), choose("Herunterladen")]), path = join(pictures, `${what}-${name(kind)}.jpg`);
    await file.saveAs(path);
    const found = await page.evaluate(async (before) => {
      const print = document.querySelector("#print"), old = Object.assign(new Image(), { src: `data:image/png;base64,${before}` });
      await Promise.all([print.decode(), old.decode()]);
      const w = 240, h = Math.round((w * print.naturalHeight) / print.naturalWidth), [a, b] = [old, print].map((image) => { const g = Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(image, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; });
      let off = 0, most = 0;
      for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { let sum = 0, n = 0; for (let j = y; j < Math.min(h, y + 8); j++) for (let i = x; i < Math.min(w, x + 8); i++) for (let c = 0; c < 3; c++) { sum += a[(j * w + i) * 4 + c] - b[(j * w + i) * 4 + c]; n++; } off += Math.abs(sum / n); most = Math.max(most, Math.abs(sum / n)); }
      return { width: print.naturalWidth, height: print.naturalHeight, off: off / (Math.ceil(h / 8) * Math.ceil(w / 8)), most };
    }, shown);
    console.log(kind, JSON.stringify(found), `${(readFileSync(path).length / 1048576).toFixed(1)} MB in ${((performance.now() - began) / 1000).toFixed(0)} s, ${file.suggestedFilename()}`);
    expect(Math.abs((found.width * found.height) / (3840 * 2160) - 1) < 0.01, `${kind}: the photo has ${found.width} x ${found.height} pixels`);
    expect(Math.abs(found.width / found.height / (clip.width / clip.height) - 1) < 0.01, `${kind}: the photo has another shape than the frame`);
    expect(found.off < 4 && found.most < 40, `${kind}: the photo shows something else than the page, by ${found.off.toFixed(1)} on average and ${found.most.toFixed(0)} at most`);
    expect(/^oelde-\d{4}(-\d\d){5}\.jpg$/.test(file.suggestedFilename()), `The photo is called ${file.suggestedFilename()}`);
    await shot(name(`${kind}-fertig`));
    await choose("Noch ein Foto");
    expect(!(await seen("#shot")).length, "The finished photo doesn't go away");
  };
  if (device === "handy") { await press("#look"); await shot(name("ansicht")); }
  const light = await page.evaluate(() => document.querySelector("#light span").textContent), hidden = ["#menu", "#over", "#weather", "#light", "#here", "#photos"], own = ["#photo", "#frame", "#shoot", "#ready"];
  await page.focus("#photos");
  await press("#photos");
  await page.waitForFunction(() => document.body.classList.contains("shoots"), null, { timeout: 30_000 });
  expect(!(await seen(...hidden)).length, `In the photo mode these still show: ${await seen(...hidden)}`);
  expect((await seen(...own)).length === own.length, `The photo mode shows only ${await seen(...own)}`);
  expect(await page.evaluate(() => document.activeElement.id) === "shoot", "The keyboard doesn't start on the shutter");
  await wait(1500);
  await shot(name("voll"));
  // A tap moves nothing into the picture.
  const { x, y, width, height } = await frame();
  if (finger) await page.touchscreen.tap(x + width / 2, y + height * 0.45); else await page.mouse.click(x + width / 2, y + height * 0.45);
  await wait(1500);
  expect(!(await seen("#sheet.card")).length, "A tap opens a card in the photo mode");
  await adjust();
  await choose("Bewegung anhalten");
  await wait(2500);
  await shot(name("licht"));
  await adjust();
  for (const [word, ratio] of device === "handy" ? [["Voll"], ["Hoch", 9 / 16]] : [["Quer", 16 / 9], ["Quadrat", 1]]) {
    await choose(word);
    const { width: w, height: h } = await frame();
    expect(!ratio || Math.abs(w / h / ratio - 1) < 0.02, `${word}: the frame is ${w} x ${h}`);
    await wait(500);
    if (ratio) await shot(name(word.toLowerCase()));
    await take(word.toLowerCase());
  }
  // The way out: first the light on a phone, then the photo mode, and the map is as it was.
  await page.keyboard.press("Escape");
  await wait(600);
  expect(!(await seen(...own)).length && (await seen("#menu", "#over", "#weather")).length === 3, `After the photo mode these show: ${await seen(...own, "#menu", "#over", "#weather")}`);
  expect(await page.evaluate(() => document.querySelector("#light span").textContent) === light, "The light is another one after the photo mode");
  await press("#t-mehr");
  expect(await page.getAttribute("#hold", "aria-pressed") === "false", "Everything still stands after the photo mode");
  if (device === "handy") await press("#close");
  await shot(name("danach"));
  // In the street, with and without the figure.
  await press("#go");
  await onFoot();
  // The paving stones come only now. If they came after the page's picture and before the photo, the two would differ.
  for (let i = 0; i < 600 && !paved; i++) await wait(200);
  // The paving arrives a while after the first step. On its way between the page and the photo, it would count as a difference.
  await page.waitForFunction(() => { const { floor } = window.oelde.groundStatus(); return floor?.on && floor.whole; }, null, { timeout: 90_000 }).catch(() => console.log("The paving is still on its way"));
  await wait(5000);
  await shot(name("fuss-vorher"));
  await press("#snap");
  await page.waitForFunction(() => document.body.classList.contains("shoots"), null, { timeout: 30_000 });
  await wait(1500);
  await adjust();
  await choose("Ohne Figur");
  await choose("Bewegung anhalten");
  await wait(3000);
  await shot(name("fuss-licht"));
  // The arrow keys move the slider, and not the person.
  const stood = await walker(), time = () => page.evaluate(() => document.querySelector("#sheet input[type=range]").value), was = await time();
  await page.focus("#sheet input[type=range]");
  await page.keyboard.press("ArrowRight");
  await wait(600);
  const stands = await walker();
  expect(await time() !== was && Math.hypot(stands.x - stood.x, stands.z - stood.z) < 0.1, `An arrow key on the slider moves the person by ${Math.hypot(stands.x - stood.x, stands.z - stood.z).toFixed(1)} m, and the time from ${was} to ${await time()}`);
  await page.keyboard.press("ArrowLeft");
  await adjust();
  await take("fuss");
  await page.keyboard.press("Escape");
  await wait(600);
  expect(await page.evaluate(() => document.body.classList.contains("roams") && !document.body.classList.contains("shoots")), "Escape in the photo mode ends the walk too");
  await shot(name("fuss-danach"));
  await finish();
}

if (what === "eingang") {
  const { default: sharp } = await import("sharp"), picture = new Blob([await sharp({ create: { width: 900, height: 600, channels: 3, background: "#a5583f" } }).jpeg().toBuffer()]), post = (text) => fetch(`${home}/post/`, { method: "POST", headers: { Origin: home }, body: pack({ kind: "fehler", text, own: true }, [picture]) });
  // A browser that is steered gets no address from its maker. So the page finds a made-up one, and this program answers for it.
  const knocks = [], real = globalThis.fetch;
  let answer = 201;
  globalThis.fetch = async (url, how) => { if (!String(url).startsWith("https://push.example/")) return real(url, how); knocks.push(how); return new Response(null, { status: answer }); };
  const maker = () => {
    const mine = () => (localStorage.address ? { endpoint: localStorage.address, unsubscribe: async () => { delete localStorage.address; return true; } } : null);
    PushManager.prototype.getSubscription = async () => mine();
    PushManager.prototype.subscribe = async ({ applicationServerKey: key, userVisibleOnly }) => { if (key.byteLength !== 65 || !userVisibleOnly) throw new Error("not like this"); localStorage.address = `https://push.example/${crypto.randomUUID()}`; return mine(); };
  };
  const enter = async (on = page) => { await on.goto(`${home}/eingang`); await unlock(PASSWORD, on); await on.waitForSelector("#bell:not([hidden])"); return on.textContent("#bell"); };
  await page.addInitScript(maker);
  await context.grantPermissions(["notifications"], { origin: home });
  const cdp = await context.newCDPSession(page), waiting = new Promise((done) => cdp.on("ServiceWorker.workerRegistrationUpdated", ({ registrations }) => registrations.forEach((r) => r.scopeURL === `${home}/eingang` && done(r.registrationId))));
  await cdp.send("ServiceWorker.enable");
  await post("Der erste");
  expect(/einschalten/.test(await enter()), "Notifications are on before anyone asked for them");
  const { url, errors } = await cdp.send("Page.getAppManifest");
  expect(url.endsWith("/eingang.webmanifest") && !errors.length, `The inbox is no app: ${url} ${JSON.stringify(errors)}`);
  await shot("aus");
  // When the maker says no, nothing may stay half on.
  answer = 403;
  await page.click("#bell button");
  await saysIn("#told", "nimmt dieses Gerät");
  expect(!(await page.evaluate(() => localStorage.address)), "The device keeps an address that nobody knows");
  answer = 201;
  await page.click("#bell button");
  await saysIn("#bell", "Eingeschaltet");
  expect(!(await page.textContent("#told")), `The old trouble still stands there: ${await page.textContent("#told")}`);
  expect(await page.evaluate(() => document.activeElement.textContent) === "Mitteilungen ausschalten", "The keyboard loses its place at the switch");
  await shot("an");
  knocks.length = 0;
  await post("Der zweite");
  await wait(500);
  expect(knocks.length === 1 && !knocks[0].body, `${knocks.length} knocks for one letter`);
  // What the maker does then.
  await cdp.send("ServiceWorker.deliverPushMessage", { origin: home, registrationId: await waiting, data: "" });
  const shown = () => page.evaluate(async () => (await (await navigator.serviceWorker.getRegistration("/eingang")).getNotifications()).map((n) => `${n.title} ${n.body}`));
  for (let i = 0; i < 30 && !(await shown()).length; i++) await wait(100);
  expect((await shown()).join() === "Neue Nachricht im Eingang Zum Lesen antippen.", `The notification says ${await shown()}`);
  // Whoever comes back finds the new letter on top, and the one that was open still open.
  await page.click("#letters button");
  await page.waitForSelector(".shots img");
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await page.waitForFunction(() => document.querySelectorAll("#letters>li").length === 2, null, { timeout: 15_000 }).catch(() => wrong.push("The new letter isn't in the list"));
  expect(/zweite/.test(await page.textContent("#letters>li")) && await page.locator(".shots img").count() === 1, "The new letter isn't on top, or closes the open one");
  await page.click(".shots button");
  await shot("offen");
  // A tap on the notification goes to the inbox that is open already, and it finds the next letter without being asked. Only a real finger may move windows, so this one writes down where it would go.
  await post("Der dritte");
  const [waker] = context.serviceWorkers(), went = await waker.evaluate(async () => {
    const [notification] = await self.registration.getNotifications(), e = new NotificationEvent("notificationclick", { notification }), went = [];
    WindowClient.prototype.focus = async function () { went.push(`back to ${this.url}`); };
    Clients.prototype.openWindow = async (url) => { went.push(`a new ${url}`); };
    let done;
    e.waitUntil = (job) => { done = job; };
    self.dispatchEvent(e);
    await done;
    return went.join();
  });
  expect(went === `back to ${home}/eingang`, `A tap on the notification leads to ${went}`);
  await page.waitForFunction(() => /dritte/.test(document.querySelector("#letters>li").textContent), null, { timeout: 15_000 }).catch(() => wrong.push("A tap on the notification doesn't bring the new letter"));
  expect(/ausschalten/.test(await enter()), "The switch forgets that it is on");
  // When the storage was emptied, the switch may not go on saying that this device hears of letters.
  await fetch(`${home}/post/geraet`, { method: "DELETE", headers: { Authorization: keyOf(PASSWORD) }, body: JSON.stringify({ endpoint: await page.evaluate(() => localStorage.address) }) });
  expect(/einschalten/.test(await enter()), "The switch says that it is on, though nobody knows the device");
  await page.click("#bell button");
  await saysIn("#bell", "Eingeschaltet");
  await page.click("#bell button");
  await saysIn("#bell", "Ausgeschaltet");
  knocks.length = 0;
  await post("Der vierte");
  await wait(500);
  expect(!knocks.length, "A device that left still hears of letters");
  // In Safari on an iPhone there is no switch, only the way to it.
  const phone = await browser.newContext({ ...PHONE, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1" }), safari = await phone.newPage();
  await safari.addInitScript(() => { delete window.PushManager; });
  expect(/Zum Home-Bildschirm/.test(await enter(safari)) && !(await safari.locator("#bell button").count()), `On an iPhone the inbox says ${await safari.textContent("#bell")}`);
  await safari.screenshot({ path: join(pictures, "eingang-safari.png") });
  // From the Home Screen the zip goes to the sheet for sharing.
  await safari.addInitScript(() => { const media = window.matchMedia.bind(window); window.matchMedia = (q) => (/standalone/.test(q) ? { matches: true } : media(q)); navigator.canShare = () => true; navigator.share = async ({ files }) => { window.shared = files[0].name; }; });
  await enter(safari);
  await safari.click("#letters button");
  await safari.click("text=Herunterladen");
  await safari.waitForFunction(() => /^oelde-post-.*\.zip$/.test(window.shared), null, { timeout: 15_000 }).catch(() => wrong.push("From the Home Screen nobody gets the photos"));
  await finish((text) => !/502/.test(text));
}

if (what === "post") {
  const { default: sharp } = await import("sharp"), view = "#blick=51.8262,8.1437,60,300,0.5,20", open = (id) => page.waitForSelector(`${id}[open]`, { timeout: 60_000 }), told = () => page.textContent("#post-told");
  const placing = (on) => page.waitForFunction((o) => document.body.classList.contains("places") === o && document.querySelector("#post").open !== o, on, { timeout: 60_000 }), rests = () => page.evaluate(async () => { for (let calm = 0, last = ""; calm < 8; ) { await new Promise(requestAnimationFrame); const now = JSON.stringify(window.oelde.gaze().cam); calm = now === last ? calm + 1 : 0; last = now; } });
  const inside = (id) => page.evaluate((s) => [...document.querySelectorAll(`${s} :is(button, label:not(:has(input)), input:not(.vh, [type=radio], [type=checkbox]), textarea, img)`)].filter((el) => el.getClientRects().length).filter((el) => { const { left, right, width, height } = el.getBoundingClientRect(); return left < 0 || right > innerWidth || (el.tagName === "BUTTON" && (width < 44 || height < 44)); }).map((el) => el.id || el.textContent), id);
  await page.goto(`${home}/${view}`);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  if (process.argv[3] === "karte") {
    // The card of a plain house leads to the form too, and the pin already stands on the house.
    for (const [width, height] of process.env.GERAET === "computer" ? [[1200, 750]] : [[320, 568], [393, 659], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => { document.querySelector("#t-orte").click(); document.querySelector("#close").click(); window.oelde.setCamera({ at: [51.8205, 8.1405], facing: 0, distance: 220, rise: 0.8, lift: 5 }); });
      await wait(2500);
      const card = await tapDown(0.3, -0.7);
      expect(/vereinfacht/.test(card), `No plain house at the test spot, but ${card}`);
      await wait(600);
      await shot(`karte-${width}`);
    }
    await named("Fotos zum Nachbauen schicken");
    await open("#post");
    await press("#post-place");
    await placing(true);
    await rests();
    await shot("haus");
    await page.keyboard.press("Escape");
    await placing(false);
    // The letter names the house below the pin.
    await press("#post-place");
    await placing(true);
    await rests();
    const { building } = await page.evaluate(() => window.oelde.aimsAt());
    await press("#place-here");
    await placing(false);
    await page.click("#post-kinds label:has([value=fehler])");
    await page.fill("#post-text", "Test");
    await press("#post-send");
    await page.waitForSelector("#post-end:not([hidden])", { timeout: 30_000 }).catch(async () => wrong.push(`The letter doesn't arrive: ${await told()}`));
    const key = { headers: { Authorization: keyOf(PASSWORD) } }, [it] = (await (await fetch(`${home}/post/alle`, key)).json()).letters, { words } = unpack(new Uint8Array(await (await fetch(`${home}/post/${it.id}`, key)).arrayBuffer()));
    expect(building && words.spot.building === building, `The letter names the house ${words.spot.building}, and the pin stands on ${building}`);
    // Photos that come while others are still being prepared arrive too, and none of them gets into the letter about another house.
    await press("#post-does button:last-child");
    for (const name of ["a.png", "b.png"]) await page.setInputFiles("#post-file", { name, mimeType: "image/png", buffer: await sharp({ create: { width: 3000, height: 2000, channels: 3, background: "#a5583f" } }).png().toBuffer() });
    await page.waitForFunction(() => document.querySelectorAll("#post-photos li").length === 2, null, { timeout: 30_000 }).catch(() => wrong.push("A photo that came while another was prepared is missing"));
    await press("#post-shut");
    await page.evaluate(() => { document.querySelector("#t-orte").click(); document.querySelector("#close").click(); window.oelde.setCamera({ at: [51.8216, 8.1392], facing: 0, distance: 220, rise: 0.8, lift: 5 }); });
    await wait(2500);
    const other = await tapDown(0.3, -0.7);
    expect(/vereinfacht/.test(other), `No other plain house at the second test spot, but ${other}`);
    await named("Fotos zum Nachbauen schicken");
    await open("#post");
    expect(!(await page.locator("#post-photos li").count()) && /davor/.test(await told()), `Photos of one house stay in the letter about another, and the form says ${await told()}`);
    // Before anyone writes in vain, the form says that the box is closed.
    await press("#post-shut");
    await page.route("**/post/", (r) => r.fulfill({ json: { open: false } }));
    await press("#t-mehr"); await press("#write");
    await page.waitForSelector("#post-end:not([hidden])", { timeout: 30_000 }).catch(() => wrong.push("Nobody hears that the box is closed"));
    await shot("pause");
    await finish();
  }
  await press("#t-mehr");
  await shot("mehr");
  await press("#write");
  await open("#post");
  await shot("formular");
  // What is missing is said, and the keyboard is on it.
  await press("#post-send");
  expect(/Foto/.test(await told()) && await page.evaluate(() => document.activeElement.id) === "post-file", `Without a photo, the form says ${await told()}`);
  // A photo as a phone takes it, with the spot where it was taken, a small one, and something that is no picture.
  const noise = (width, height) => sharp({ create: { width, height, channels: 3, background: "#a5583f", noise: { type: "gaussian", mean: 120, sigma: 40 } } });
  const large = await noise(4000, 3000).jpeg({ quality: 95 }).withExif({ IFD0: { Make: "Testkamera" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "51/1 49/1 34/1" } }).toBuffer(), small = await noise(300, 200).png().toBuffer();
  await page.setInputFiles("#post-file", [{ name: "haus.jpg", mimeType: "image/jpeg", buffer: large }, { name: "tor.png", mimeType: "image/png", buffer: small }, { name: "brief.heic", mimeType: "image/heic", buffer: Buffer.from("nichts") }]);
  await page.waitForFunction(() => /brief\.heic lässt sich/.test(document.querySelector("#post-told").textContent), null, { timeout: 60_000 }).catch(async () => wrong.push(`Nobody hears that a file is no picture: ${await told()}`));
  expect(await page.locator("#post-photos li").count() === 2, "The form doesn't show both photos");
  await press("#post-send");
  expect(/Stelle/.test(await told()), `Without a spot, the form says ${await told()}`);
  await press("#post-place");
  await placing(true);
  await rests();
  await shot("nadel");
  expect(await page.evaluate(([x, y]) => { const { left, top, width, height } = document.querySelector("#aim svg").getBoundingClientRect(); return Math.hypot(left + width / 2 - x, top + (height * 21.5) / 24 - y) < 1.5; }, await aimed()), "The tip of the pin isn't where the map aims");
  expect(!(await inside("#place")).length, `Beside the edge or too small while someone points: ${await inside("#place")}`);
  // The way back of the browser leads into the form, and the search only knows places here.
  await wait(1200);
  await page.goBack();
  await placing(false).catch(() => wrong.push("The way back of the browser doesn't lead from the pin into the form"));
  await press("#post-place");
  await placing(true);
  await page.fill("#q", "Stromberg");
  await page.waitForSelector("#hits li[id]");
  expect(!(await page.locator("#hits .badge").count()), "The search offers themes while someone points at a spot");
  await page.fill("#q", "Overbergschule");
  await page.waitForSelector("#hits li[id]");
  await page.press("#q", "Enter");
  await rests();
  const goal = await page.evaluate(() => window.oelde.gaze().goal), house = await page.inputValue("#q");
  await shot("gesucht");
  await press("#place-here");
  await placing(false);
  await page.waitForFunction(() => document.querySelector("#post-map").naturalWidth, null, { timeout: 30_000 });
  await page.evaluate(() => document.querySelector("#post-place").scrollIntoView({ block: "end" }));
  await shot("stelle");
  await page.fill("#post-text", `Das Haus mit dem Tor <b>links</b>.\nDach mit "Gauben" & Ziegeln.`);
  await page.fill("#post-mail", "jemand@");
  await press("#post-send");
  expect(/Häkchen/.test(await told()), `Without a yes for the photos, the form says ${await told()}`);
  await press("#post-own");
  await press("#post-send");
  expect(/E-Mail/.test(await told()), `With half an address, the form says ${await told()}`);
  await page.fill("#post-mail", "jemand@example.org");
  expect(!(await inside("#post")).length, `Beside the edge or too small in the form: ${await inside("#post")}`);
  await page.evaluate(() => document.querySelector("#post-send").scrollIntoView({ block: "end" }));
  await shot("fertig");
  await press("#post-send");
  await page.waitForSelector("#post-end:not([hidden])", { timeout: 60_000 }).catch(async () => wrong.push(`The letter doesn't arrive: ${await told()}`));
  await shot("danke");
  await page.evaluate(() => document.querySelector("#post-does button").click());
  expect(await page.evaluate(() => !document.querySelector("#post").open && document.querySelector("#post-text").value === ""), "The form stays full after the letter arrived");
  // The inbox.
  await page.goto(`${home}/eingang`);
  await unlock("falsch");
  await saysIn("#told", "stimmt nicht");
  await unlock(PASSWORD);
  await page.waitForSelector("#letters li");
  await shot("eingang");
  await page.click("#letters button");
  await page.waitForFunction(() => { const all = [...document.querySelectorAll(".shots img")]; return all.length === 3 && all.every((i) => i.naturalWidth); }, null, { timeout: 30_000 });
  await shot("brief");
  expect(await page.textContent(".text") === `Das Haus mit dem Tor <b>links</b>.\nDach mit "Gauben" & Ziegeln.`, `The letter says ${await page.textContent(".text")}`);
  const [zip] = await Promise.all([page.waitForEvent("download"), page.click("text=Herunterladen")]), file = join(pictures, "post.zip"), folder = join(pictures, "post");
  await zip.saveAs(file);
  rmSync(folder, { recursive: true, force: true });
  execFileSync("unzip", ["-q", file, "-d", folder]);
  const note = readFileSync(join(folder, "Angaben.txt"), "utf8"), [, lat, lon] = note.match(/Stelle: ([\d.]+), ([\d.]+)/) ?? [];
  console.log(note);
  expect(!note.includes("jemand@"), "The zip gives away the address of the sender");
  expect(Math.hypot((lat - goal.at[0]) * 111320, (lon - goal.at[1]) * 68800) < 8, `The letter names ${lat}, ${lon} instead of ${goal.at}`);
  expect(note.includes(house), `The letter doesn't name ${house}`);
  for (const [name, wide] of [["foto-1.jpg", 2000], ["foto-2.jpg", 300], ["karte.jpg"]]) { const { width, exif } = await sharp(join(folder, name)).metadata(); console.log(name, width, readFileSync(join(folder, name)).length); expect((!wide || width === wide) && !exif, `${name} is ${width} wide${exif ? " and still says what the camera wrote" : ""}`); }
  await page.click("text=Löschen"); await page.click("text=Wirklich löschen?");
  await saysIn("#told", "Gelöscht");
  expect(!(await page.locator("#letters li").count()), "A deleted letter stays in the list");
  // The run asks with a wrong password on purpose.
  await finish((text) => !/401/.test(text));
}

if (what === "vorschau") {
  await page.goto(home);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  await bare();
  // Trees come last. In a small window they are there within seconds, even without a graphics card.
  await page.setViewportSize({ width: 400, height: 250 });
  await wait(25_000);
  await page.setViewportSize(SCREENS.vorschau.viewport);
  await wait(15_000);
  await page.screenshot({ path: join(root, "eigene-seite/bilder/vorschau.jpg"), type: "jpeg", quality: 88, timeout: 120_000 });
  process.exit(0);
}

if (what === "tempo") {
  await page.addInitScript(() => { sessionStorage.bilder = 5; });
  await page.goto(`${home}/index.html`);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  await press("#messen");
  await page.waitForSelector("#tempo table", { timeout: 280_000 });
  console.log(await page.evaluate(() => localStorage.tempo));
  await shot("ergebnis");
  await press("#tempo button");
  await wait(3000);
  await shot("karte");
  await finish();
}

if (what === "baeume") {
  // Latitude, longitude, compass direction, meters away, how far the view looks down, and meters above the ground.
  const VIEWS = { park: [51.8188, 8.1424, 125, 60, 0.25, 8], siedlung: [51.8225, 8.1535, 40, 160, 0.45, 6], innenstadt: [51.8255, 8.1435, 62, 270, 0.2, 40], burg: [51.8011, 8.2028, 150, 110, 0.28, 20], wald: [51.7985, 8.209, 200, 420, 0.5, 20], weit: [51.822, 8.15, 20, 2200, 0.6, 20], oben: [51.8188, 8.1424, 0, 260, 1.4, 5], nah: [51.8184, 8.1418, 200, 45, 0.12, 6], abend: [51.8188, 8.1424, 125, 60, 0.25, 8], nacht: [51.8188, 8.1424, 125, 60, 0.25, 8], buchen: [51.81051, 8.16407, 60, 300, 0.45, 10], fichten: [51.78751, 8.19197, 30, 260, 0.45, 10], mischwald: [51.82344, 8.2036, 0, 420, 0.5, 10], pappeln: [51.85184, 8.19569, 0, 90, 0.2, 9], kiefern: [51.87143, 8.22009, 0, 30, 0.12, 8], strasse: [51.8192, 8.1432, 200, 60, 0.25, 2] };
  const only = process.argv[4]?.split(","), name = process.argv[3] ?? "oelde";
  await page.addInitScript(() => {
    const m = (window.drawn = { triangles: 0, calls: 0 }), GL = WebGL2RenderingContext.prototype;
    for (const [call, at, many] of [["drawElements", 1], ["drawArrays", 2], ["drawElementsInstanced", 1, 4], ["drawArraysInstanced", 2, 3]]) { const old = GL[call]; GL[call] = function (...a) { m.calls++; m.triangles += (a[at] * (many ? a[many] : 1)) / 3; return old.apply(this, a); }; }
  });
  for (const [view, camera] of Object.entries(VIEWS)) {
    if (only && !only.includes(view)) continue;
    if (page.url() === "about:blank") {
      await page.goto(`${home}/#blick=${camera.join(",")}`);
      await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
      await bare();
    }
    await page.evaluate(([lat, lon, facing, distance, rise, lift]) => window.oelde.setCamera({ at: [lat, lon], facing, distance, rise, lift }), camera);
    await page.evaluate((time) => window.oelde.time(time), { abend: "sunset", nacht: "night" }[view] ?? "afternoon");
    await wait(Number(process.env.WARTEN ?? 9000));
    // The last one is on foot, right under the trees.
    if (view === "strasse") {
      await page.waitForFunction(() => !document.getElementById("go").disabled, null, { timeout: 120_000 });
      await page.evaluate(() => document.getElementById("go").click());
      // Without a graphics card, the rest of the town takes two minutes to arrive.
      await onFoot();
      await wait(6000);
    }
    const count = await page.evaluate(async () => { const m = window.drawn; m.triangles = m.calls = 0; let n = 0; const t = performance.now(); do { window.oelde.zoom(1); await new Promise(requestAnimationFrame); n++; } while (n < 4 && performance.now() - t < 8000); return { triangles: m.triangles / n, calls: m.calls / n, close: window.oelde.treeStatus?.()?.close }; });
    console.log(`${view}: ${(count.triangles / 1e6).toFixed(2)} million triangles in ${Math.round(count.calls)} calls${count.close === undefined ? "" : `, ${count.close} trees with leaves`}`);
    await page.screenshot({ path: join(pictures, `baeume-${view}-${name}.png`), timeout: 120_000 });
  }
  await finish();
}

if (what === "messen") {
  // Latitude, longitude, compass direction, meters away, how far the view looks down, and meters above the ground.
  const VIEWS = { start: null, rathaus: [51.8272, 8.1446, 200, 180, 0.35, 10], siedlung: [51.8225, 8.1535, 40, 160, 0.45, 6], polterkuhle: [51.81834, 8.12768, 335, 60, 0.3, 4], park: [51.8188, 8.1424, 125, 60, 0.25, 8], wald: [51.7985, 8.209, 200, 420, 0.5, 20], weit: [51.822, 8.15, 20, 2200, 0.6, 20], /** Among the people in the pedestrian street. */ lange: [51.82453, 8.1441, 352, 25, 0.2, 1], /** The model houses of the new quarter, from above and among their gardens. Only when named, because they stay for the views after them. */ viertel: [51.8286, 8.1682, 0, 700, 0.6, 4], garten: [51.8286, 8.1682, 0, 45, 0.3, 3], /** On foot, where the view before looked. */ fuss: null }, NEW = ["viertel", "garten"];
  const name = process.argv[3] ?? "oelde", only = process.argv[4]?.split(","), round = (n, by = 1) => Math.round(n / by) * by, phone = process.env.GERAET !== "computer", wire = await context.newCDPSession(page), files = [], from = new Map();
  await wire.send("Network.enable");
  wire.on("Network.responseReceived", (e) => from.set(e.requestId, e.response.url));
  wire.on("Network.loadingFinished", (e) => { const url = from.get(e.requestId); if (url?.startsWith(home)) files.push({ at: performance.now(), name: url.slice(home.length), bytes: e.encodedDataLength }); });
  await page.addInitScript((empty) => {
    const m = (window.drawn = { triangles: 0, calls: 0, programs: 0, tasks: [], gl: null, empty, screen: true, each: null, px: new Uint8Array(4) }), GL = WebGL2RenderingContext.prototype;
    new PerformanceObserver((l) => l.getEntries().forEach((e) => m.tasks.push([e.startTime, e.duration]))).observe({ type: "longtask", buffered: true });
    for (const [call, at, many] of [["drawElements", 1], ["drawArrays", 2], ["drawElementsInstanced", 1, 4], ["drawArraysInstanced", 2, 3]]) { const old = GL[call]; GL[call] = function (...a) { m.calls++; m.gl = this; const three = (a[at] * (many ? a[many] : 1)) / 3; m.triangles += three; if (m.empty && m.screen) return; const since = performance.now(); old.apply(this, a); if (m.each) m.count(this, since, three); }; }
    m.count = (gl, since, triangles) => { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, m.px); const p = gl.getParameter(gl.CURRENT_PROGRAM), e = m.each.get(p) ?? { ms: 0, calls: 0, triangles: 0 }; e.ms += performance.now() - since; e.calls++; e.triangles += triangles; m.each.set(p, e); };
    const link = GL.linkProgram; GL.linkProgram = function (...a) { m.programs++; return link.apply(this, a); };
    const target = GL.bindFramebuffer; GL.bindFramebuffer = function (t, f) { if (t !== this.READ_FRAMEBUFFER) m.screen = !f; return target.call(this, t, f); };
    m.bound = {}; m.sizes = new WeakMap(); m.buffers = 0;
    const bind = GL.bindBuffer, data = GL.bufferData, away = GL.deleteBuffer;
    GL.bindBuffer = function (t, b) { m.bound[t] = b; return bind.call(this, t, b); };
    GL.bufferData = function (t, d, ...a) { const b = m.bound[t], n = d?.byteLength ?? d ?? 0; if (b) { m.buffers += n - (m.sizes.get(b) ?? 0); m.sizes.set(b, n); } return data.call(this, t, d, ...a); };
    GL.deleteBuffer = function (b) { m.buffers -= m.sizes.get(b) ?? 0; m.sizes.delete(b); return away.call(this, b); };
  }, !process.env.GRAFIK);
  if (phone) await wire.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const began = performance.now();
  await page.goto(`${home}/`);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  const open = performance.now();
  // Until nothing has come for three seconds.
  while (performance.now() - Math.max(open, files.at(-1)?.at ?? 0) < 3000 || performance.now() - open < 8000) await wait(200);
  const sum = (list) => +(list.reduce((n, f) => n + f.bytes, 0) / 1e6).toFixed(2), busy = await page.evaluate(() => ({ opened: performance.now(), tasks: window.drawn.tasks, triangles: window.drawn.triangles, programs: window.drawn.programs })), block = busy.tasks.reduce((n, [, long]) => n + Math.max(0, long - 50), 0);
  console.log(JSON.stringify({ page: name, opens: round(open - began), all: round(files.at(-1).at - began), before: sum(files.filter((f) => f.at < open)), after: sum(files.filter((f) => f.at >= open)), blocked: round(block), longest: round(Math.max(0, ...busy.tasks.map(([, long]) => long))), drawn: round(busy.triangles / 1e6), programs: busy.programs, twice: files.map((f) => f.name).filter((name, i, all) => all.indexOf(name) !== i) }));
  if (process.env.DATEIEN) for (const f of files.sort((a, b) => b.bytes - a.bytes).slice(0, Number(process.env.DATEIEN))) console.log(`  ${(f.at - began).toFixed(0)} ms ${(f.bytes / 1e6).toFixed(2)} MB ${f.name}`);
  await wire.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  for (const [view, camera] of Object.entries(VIEWS)) {
    if (only ? !only.includes(view) : NEW.includes(view)) continue;
    const many = files.length;
    if (NEW.includes(view) && !await page.evaluate(() => window.oelde.draftStatus())) {
      await page.fill("#q", "Bauplatz"); await page.waitForSelector("#hits li[id]"); await page.press("#q", "Enter");
      await page.waitForFunction(() => { const s = window.oelde.draftStatus(); return s && s.houses === s.of && s.shown === 1; }, null, { timeout: 240_000 });
    }
    if (camera) { await page.evaluate(([lat, lon, facing, distance, rise, lift]) => { window.oelde.time("afternoon"); window.oelde.setCamera({ at: [lat, lon], facing, distance, rise, lift }); }, camera); await wait(2000); }
    if (view === "fuss") { await press("#go"); await onFoot(); await wait(2000); }
    // Until everything that belongs into this view stands, and nothing more has come for a while.
    for (let names = null, since = performance.now(); performance.now() - Math.max(since, files.at(-1).at) < 3500; await wait(250)) { const now = await page.evaluate(() => window.oelde.closeStatus().map((s) => s.name).join()); if (now !== names) { names = now; since = performance.now(); } }
    // The map's own pictures run one after another without waiting for the screen, and each one ends when the graphics chip has finished it. `own` is the page's own share of that.
    const cost = await page.evaluate(async ([turns, apart]) => {
      const m = window.drawn, real = window.requestAnimationFrame, px = new Uint8Array(4), line = new MessageChannel(), next = () => new Promise((r) => { line.port1.onmessage = r; line.port2.postMessage(0); }), own = [], whole = [];
      let queue = [];
      window.requestAnimationFrame = (f) => queue.push(f);
      await new Promise((r) => setTimeout(r, 400));
      const empty = m.empty; m.empty = false;
      for (let i = 0; i < 4 + turns; i++) {
        if (i === 4) m.triangles = m.calls = 0;
        if (!queue.length) window.oelde.zoom(1);
        const now = queue, t = performance.now(); queue = [];
        for (const f of now) f(t);
        const mid = performance.now();
        m.gl.bindFramebuffer(m.gl.READ_FRAMEBUFFER, null); m.gl.readPixels(0, 0, 1, 1, m.gl.RGBA, m.gl.UNSIGNED_BYTE, px);
        if (i >= 4) { own.push(mid - t); whole.push(performance.now() - t); }
        await next();
      }
      const { triangles, calls } = m;
      let each = null;
      if (apart) {
        // Once more, and after every single call the page waits until it is drawn. So each kind of paint shows what it takes.
        m.each = new Map();
        for (let i = 0; i < 4; i++) { if (!queue.length) window.oelde.zoom(1); const now = queue; queue = []; for (const f of now) f(performance.now()); await next(); }
        each = [...m.each].sort((a, b) => b[1].ms - a[1].ms).slice(0, 14).map(([p, e]) => ({ ms: +(e.ms / 4).toFixed(1), calls: e.calls / 4, triangles: Math.round(e.triangles / 4), uniforms: [...new Set([...m.gl.getShaderSource(m.gl.getAttachedShaders(p)[1]).matchAll(/uniform (?:\w+ )*?\w+ (u[A-Z]\w*)/g)].map((u) => u[1]))].join(" ").slice(-150) }));
        m.each = null;
      }
      m.empty = empty; window.requestAnimationFrame = real; for (const f of queue) real(f);
      const middle = (l) => [...l].sort((a, b) => a - b)[l.length >> 1], near = window.oelde.closeStatus();
      return { triangles: triangles / turns, calls: calls / turns, own: middle(own), whole: middle(whole), near: near.length, nearTriangles: near.reduce((n, s) => n + s.triangles, 0), nearBytes: near.reduce((n, s) => n + s.bytes, 0), buffers: m.buffers, each };
    }, [Number(process.env.BILDER ?? 12), Boolean(process.env.FARBEN)]);
    console.log(JSON.stringify({ page: name, view, triangles: +(cost.triangles / 1e6).toFixed(3), calls: round(cost.calls), own: +cost.own.toFixed(1), whole: round(cost.whole), near: cost.near, nearTriangles: round(cost.nearTriangles, 1000), nearMB: round(cost.nearBytes / 1e6), shapesMB: round(cost.buffers / 1e6), loaded: files.length - many }));
    for (const e of cost.each ?? []) console.log(`  ${e.ms} ms, ${e.calls} calls, ${e.triangles} triangles: ${e.uniforms}`);
    if (process.env.BILD) { await page.evaluate(() => { window.oelde.pause(true); window.drawn.empty = false; }); await wait(3000); }
    if (process.env.BILD) await page.screenshot({ path: join(pictures, `messen-${view}-${name}.png`), timeout: 120_000 });
  }
  await finish();
}

if (what === "zoom") {
  // Comes closer to the park in small steps, to see whether trees jump. The pictures lie in bilder/zoom-<folder>.
  const name = process.argv[3] ?? "oelde", into = join(pictures, `zoom-${name}`), at = (i) => ({ at: [51.8188, 8.1424], facing: 125, distance: 230 * 0.975 ** i, rise: 0.35, lift: 8 });
  mkdirSync(into, { recursive: true });
  await page.goto(`${home}/#blick=51.8188,8.1424,125,230,0.35,8`);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  await bare();
  await wait(9000);
  for (let i = Number(process.env.AB ?? 0); i < Number(process.env.BIS ?? 40); i++) {
    await page.evaluate(async (view) => { window.oelde.setCamera(view); for (let n = 0; n < 3; n++) await new Promise(requestAnimationFrame); }, at(i));
    await page.screenshot({ path: join(into, `${String(i).padStart(2, "0")}.png`), timeout: 120_000 });
  }
  await finish();
}

if (what === "naeher") {
  const only = process.argv[3]?.match(/[a-z]/) ? process.argv[3].split(",") : null, [part, parts] = process.argv[3]?.match(/^\d+\/\d+$/) ? process.argv[3].split("/").map(Number) : [1, 1];
  // Without a panel beside or over it, the map is where the pointer goes.
  await page.goto(`${home}/${process.argv[3] === "hand" ? "#blick=51.8262,8.1420,20,300,0.55,10" : "#thema=charge"}`);
  await page.waitForFunction(() => window.oelde?.charging() && window.oelde.treeStatus()?.squares, null, { timeout: 240_000 });
  const stations = (await page.evaluate(() => window.oelde.charging().all.map(({ id, name }) => ({ id, name })))).filter(({ id }, i) => (only ? only.includes(id) : i % parts === part - 1));
  /** Waits until the camera is where it is going, and says how a spot, or the first post of a station, shows there. */
  const look = (what) => page.evaluate(async (what) => {
    const off = () => { const { cam, goal } = window.oelde.gaze(); return Math.abs(cam.distance / goal.distance - 1) + Math.abs(cam.angle - goal.angle) + Math.abs(cam.rise - goal.rise); };
    do await new Promise(requestAnimationFrame); while (off() > 0.004);
    const { x, z } = typeof what === "string" ? window.oelde.charging().status().posts.find((p) => p.id === what) : what;
    return { ...window.oelde.inFront(x, z, what.high ?? 1.2), ...window.oelde.gaze().goal };
  }, what);
  // The pictures show the map alone, while its buttons still work.
  if (only) await page.evaluate(() => { for (const id of ["menu", "over", "tools", "hint", "sheet", "credit", "weather"]) document.getElementById(id).style.opacity = 0; });
  if (process.argv[3] === "hand") {
    const fingers = process.env.GERAET === "handy" && await context.newCDPSession(page), by = fingers ? "finger" : "maus";
    const things = JSON.parse(readFileSync(join(root, "places/de/oelde/street-things.json"))), { center } = JSON.parse(readFileSync(join(root, "places/de/oelde/place.json")));
    const trees = new Int16Array(Uint8Array.from(readFileSync(join(root, "places/de/oelde/trees.bin"))).buffer), shaded = ({ x, z }) => { for (let i = 0; i < trees.length; i += 3) if (Math.hypot(trees[i] / 2 - x, -trees[i + 1] / 2 - z) < 9) return true; return false; };
    // Under a tree, people would point at its leaves.
    const nearby = (list) => list.map(([x, y]) => ({ x: x / 10, z: -y / 10 })).filter((spot) => Math.hypot(spot.x, spot.z) < 1500 && !shaded(spot)).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)).slice(0, 12);
    const TARGETS = { bank: [nearby(things.benches), 0.4], briefkasten: [nearby(things.letters), 1], schild: [nearby(things.signs), 1.5], ladesaeule: [await page.evaluate(() => window.oelde.charging().status().posts.slice(0, 8).map(({ x, z }) => ({ x, z }))), 1] };
    /** Moves both fingers or turns the wheel over a spot of the page, until things there are about `by` times as large. */
    const come = async (x, y, by) => {
      if (!fingers) { await page.mouse.move(x, y); for (let k = 1; k < Math.abs(Math.log(by)) / 0.21; k++) await page.mouse.wheel(0, -60 * Math.sign(Math.log(by))); return; }
      const [from, to] = by > 1 ? [30, Math.min(30 * by, 170)] : [170, Math.max(170 * by, 30)], at = (gap) => [y - gap, y + gap].map((y, id) => ({ x, y: Math.min(top + height - 1, Math.max(top + 1, y)), id }));
      await fingers.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(from) });
      for (let k = 1; k <= 8; k++) await fingers.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(from + ((to - from) * k) / 8) });
      await fingers.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    };
    await bare();
    const { x: left, y: top, width, height } = await page.locator("canvas").first().boundingBox(), middle = [left + width / 2, top + height / 2];
    for (const [name, [spots, high]] of Object.entries(TARGETS)) {
      let spot = null, now;
      for (const s of spots) {
        const at = [center[0] - s.z / 111320, center[1] + s.x / (111320 * Math.cos((center[0] * Math.PI) / 180))];
        await page.evaluate((at) => window.oelde.setCamera({ at, facing: 20, distance: 150, rise: 0.9, lift: 20 }), at);
        now = await look((spot = { ...s, high }));
        // Not one that only shows through a gap between leaves.
        if (now.hidden < 1 && await page.evaluate(({ x, z, high }) => [-1, 1].every((k) => window.oelde.inFront(x + k, z, high).hidden < 1 && window.oelde.inFront(x, z + k, high).hidden < 1), spot)) break;
      }
      for (let i = 0; i < 7 && now.away > 2.6; i++) { await come(left + ((now.x + 1) / 2) * width, top + ((1 - now.y) / 2) * height, 2.6); await wait(450); now = await look(spot); }
      await shot(`${by}-${name}-nah`);
      console.log(`${name}: ${now.away.toFixed(1)} m away, ${now.hidden.toFixed(1)} m behind something, at ${now.x.toFixed(2)}, ${now.y.toFixed(2)}`);
      expect(now.away < 3.2 && Math.abs(now.x) < 0.95 && Math.abs(now.y) < 0.95, `${name}: people come no closer than ${now.away.toFixed(1)} m`);
      for (let i = 0; i < 4; i++) { await come(...middle, 1 / 2.6); await wait(450); now = await look(spot); console.log(`  then ${now.away.toFixed(0)} m away, ${now.hidden.toFixed(1)} m behind something, at ${now.x.toFixed(2)}, ${now.y.toFixed(2)}`); if (i === 1 || i === 3) await shot(`${by}-${name}-weg-${i}`); expect(now.hidden < 3 && Math.abs(now.x) < 0.95 && Math.abs(now.y) < 0.95, `${name}: gone from sight ${now.away.toFixed(0)} m away`); }
    }
    await finish();
  }
  for (const { id, name } of stations) {
    await page.fill("#q", `Ladesäule ${name}`);
    await page.evaluate(() => document.getElementById("find").requestSubmit());
    await page.waitForFunction((id) => { const { goal } = window.oelde.gaze(); return window.oelde.charging().chosen === id && goal.distance < 7.5; }, id, { timeout: 60_000 });
    const said = [], first = await look(id);
    for (let i = 0; i <= 10; i += 2) {
      if (i) { await press("#out"); await press("#out"); }
      const { x, y, away, hidden, rise } = await look(id), lost = Math.abs(x) > 0.95 || Math.abs(y) > 0.95;
      if (only) await shot(`${id}-${i}`);
      if (lost || hidden > 2) said.push(`${away.toFixed(0)} m away, ${((rise * 180) / Math.PI).toFixed(0)}° down, ${lost ? "off the screen" : `${hidden.toFixed(0)} m behind something`}`);
    }
    for (let i = 0; i < 10; i++) await press("#in");
    const back = await look(id);
    // Once out and in again is a little closer than before, because 1.4 times 0.7 isn't quite 1.
    if (Math.hypot(back.x - first.x, back.y - first.y) > 0.1 || Math.abs(back.away / first.away / 0.98 ** 10 - 1) > 0.03 || Math.abs(back.rise - first.rise) > 0.02) said.push(`back at ${JSON.stringify(back)} instead of ${JSON.stringify(first)}`);
    console.log(`${id}: ${said.join(", ") || "in sight all the way"}`);
  }
  await finish();
}

if (what === "nah") {
  const [, , , kind = "wind", which = ""] = process.argv, [part, parts] = which.match(/^\d+\/\d+$/)?.[0].split("/").map(Number) ?? [1, 1], only = parts === 1 && which ? which.split(",") : null;
  const layer = { wind: "turbines", solar: "solar", strom: "power" }[kind];
  await page.goto(`${home}/#thema=${kind}`);
  await page.waitForFunction((layer) => window.oelde && window.oelde[layer]() && window.oelde.treeStatus()?.squares, layer, { timeout: 240_000 });
  if (kind === "wind" && part === 1) await windPlan();
  const all = await page.evaluate((layer) => window.oelde[layer]().all.map(({ id, model, number }) => ({ id, name: model ?? number ?? id })), layer);
  /** Presses a button of the open card, waits until the view is there and says how a spot shows, and whether the page covers it. */
  const come = (name, spot) => page.evaluate(async ({ name, spot }) => {
    const button = [...document.querySelectorAll("#page button")].find((b) => b.textContent === name);
    if (!button) return null;
    button.click();
    for (let calm = 0, last = ""; calm < 8; ) { await new Promise(requestAnimationFrame); const now = JSON.stringify(window.oelde.gaze().cam); calm = now === last ? calm + 1 : 0; last = now; }
    const { left, top, width, height } = document.querySelector("#city canvas").getBoundingClientRect(), seen = window.oelde.inFront(spot.x, spot.z, spot.high);
    return { ...seen, covered: document.elementFromPoint(left + ((seen.x + 1) / 2) * width, top + ((1 - seen.y) / 2) * height)?.tagName !== "CANVAS" };
  }, { name, spot });
  let views = 0;
  for (const [i, { id, name }] of all.entries()) {
    if (only ? !only.includes(name) && !only.includes(String(id)) : i % parts !== part - 1) continue;
    // Each button with the spot it leads to and how far the thing itself may reach in front of that, in meters, such as the next row of modules or the stairs to the door.
    const spots = await page.evaluate(({ kind, layer, id }) => {
      const city = window.oelde, { all, status } = city[layer]({ choose: id }), thing = all.find((t) => t.id === id);
      if (kind === "wind") { const { x, z } = status().find((t) => t.id === id); return [["Heranzoomen", { x, z, high: thing.hub }, thing.house], ["Zum Turmfuß", { x, z, high: 1.5 }, thing.foot + 3]]; }
      const { at: [lat, lon], high } = thing.sample ?? { at: thing.at, /* Its lowest arm, which a card covers first. */ high: thing.head.high - thing.head.tall / 2 }, [a, b] = city.place.center;
      return [["Heranzoomen", { x: (lon - b) * 111320 * Math.cos((a * Math.PI) / 180), z: (a - lat) * 111320, high }, thing.head?.wide ?? 2]];
    }, { kind, layer, id });
    for (const [button, spot, own] of spots) {
      const now = await come(button, spot), say = (text) => wrong.push(`${name} (${id}), „${button}“: ${text}`);
      if (++views % 10 === 0) console.log(`${views} views`);
      if (!now) { say("no such button"); continue; }
      if (Math.abs(now.x) > 0.9 || Math.abs(now.y) > 0.9 || now.covered) say("off the screen or below the card");
      if (now.hidden > own) say(`${(now.hidden - own).toFixed(1)} m behind something, seen from ${now.away.toFixed(0)} m`);
      if (only) { await wait(4000); await shot(`${kind}-${name}-${button}`.replaceAll(/[^\p{L}\d]+/gu, "-")); }
    }
  }
  await finish();
}

if (what === "blick") {
  const [, , , at, name = "blick", ...more] = process.argv;
  if (more.includes("ohne")) await page.route("**/paving.json", (r) => r.fulfill({ status: 404 }));
  const clock = more.find((m) => /^\d\d:\d\d$/.test(m));
  if (clock) await page.clock.setFixedTime(new Date(`2027-01-12T${clock}:00+01:00`));
  const about = more.find((m) => m.startsWith("thema="));
  const [first, ...others] = at.split(";");
  await page.goto(`${home}/#blick=${first}${about ? `&${about}` : ""}`);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  // A theme needs the page around it, with what its colors mean.
  if (!about) await bare();
  if (more.includes("nacht")) await page.evaluate(() => window.oelde.time("night"));
  if (more.includes("grenze")) await page.evaluate(() => window.oelde.border({ on: true }));
  // The list of what is still to come is empty at first, and whenever the view has just moved. The colors of a theme may still be on their way too.
  const calm = () => page.evaluate(() => { window.calm = 0; }).then(() => page.waitForFunction(() => { const s = window.oelde.groundStatus(), roofs = window.oelde.roofStatus(), draft = window.oelde.draftStatus(); window.calm = s && !s.waiting && s.ready[2] && roofs?.made === roofs?.squares && draft?.houses === draft?.of ? window.calm + 1 : 0; return window.calm > 7; }, null, { timeout: 480_000, polling: 1000 }));
  await calm();
  console.log(await page.evaluate(() => JSON.stringify(window.oelde.groundStatus())));
  if (more.includes("fuss")) {
    await press("#go");
    await onFoot();
    await wait(6000);
    // Each step in its order. Turning is a drag of 200 pixels for each radian, in parts that fit on a phone.
    for (const [, what, much] of more.map((m) => m.match(/^(dreh|geh)=(-?\d+)$/)).filter(Boolean)) {
      const { width, height } = page.viewportSize(), far = (much * Math.PI * 200) / 180, parts = Math.ceil(Math.abs(far) / (width * 0.6));
      if (what === "geh") { await page.keyboard.down("ArrowUp"); await wait(much * 1000); await page.keyboard.up("ArrowUp"); }
      else for (let i = 0; i < parts; i++) { const x = far / parts / 2; await page.mouse.move(width / 2 - x, height * 0.35); await page.mouse.down(); await page.mouse.move(width / 2 + x, height * 0.35, { steps: 4 }); await page.mouse.up(); }
      await wait(4000);
    }
    await wait(5000);
  }
  if (more.includes("tippen")) {
    await tapDown(0.3, -0.7);
    await wait(1500);
  }
  const picture = (n) => page.screenshot({ path: join(pictures, `${[name, ...n, ...more].join("-").replace(":", "")}.png`), timeout: 120_000 });
  await picture([]);
  for (const [i, view] of others.entries()) {
    await page.evaluate((view) => { location.hash = `blick=${view}`; }, view);
    await calm();
    await picture([i + 2]);
  }
  // Without the streets, that one file is missing on purpose.
  await finish((w) => !(more.includes("ohne") && w.includes("paving.json")));
}

if (what === "figur") {
  const device = process.env.GERAET ?? "handy", picture = (name) => shot(`${device}-${name}`);
  /** Goes ahead for a moment and takes the picture on the way. */
  const going = async (name) => { await page.evaluate(() => window.oelde.walker().push(0, 0.9)); await wait(1500); await picture(name); await page.evaluate(() => window.oelde.walker().push(0, 0)); await wait(1500); };
  /** Looks from another side, in degrees. */
  const around = (much) => page.evaluate((far) => window.oelde.walker().look(far, 0), (much * Math.PI) / 180 / 0.005);
  await page.goto(`${home}/#blick=${process.env.BLICK ?? "51.8262,8.1437,60,300,0.3,20"}`);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  await press("#go");
  await onFoot();
  await wait(9000);
  for (const way of process.argv[3]?.split(",") ?? await allWays()) {
    await choose(way, 2500);
    await picture(way);
    for (const [side, much] of [["vorn", 160], ["seite", -75]]) { await around(much); await wait(700); await picture(`${way}-${side}`); }
    await around(-85);
    await going(`${way}-unterwegs`);
    await press("#hover");
    await wait(3500);
    await picture(`${way}-schwebt`);
    await press("#hover");
    await page.waitForFunction(() => document.querySelector("#hover").getAttribute("aria-pressed") === "false", null, { timeout: 60_000 });
    await wait(4000);
  }
  await finish();
}

if (what === "gehen") {
  const device = process.env.GERAET ?? "handy";
  // A straight road between fields, with nothing in the way for a while.
  await page.goto(`${home}/#blick=${process.env.BLICK ?? "51.9055,8.13148,175,300,0.3,20"}`);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  await press("#go");
  await onFoot();
  await wait(4000);
  await shot(`${device}-steht`);
  // A slow computer draws few pictures, so everything counts in the seconds of the map.
  await page.evaluate(() => { const w = window.oelde.walker(), { step } = w; window.way = [{ t: 0, x: w.at.x, z: w.at.z }]; w.step = (dt, ...more) => { const eye = step(dt, ...more); window.way.push({ t: window.way.at(-1).t + dt, x: w.at.x, z: w.at.z }); return eye; }; });
  const pad = await page.evaluate(() => { const r = document.querySelector("#pad").getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }), fingers = await context.newCDPSession(page);
  const finger = (type, x = 0, y = 0) => fingers.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: pad[0] + x, y: pad[1] - y }] });
  /** Lets so many seconds go by on the map, after `act` if there is one, and gives where they have been meanwhile. */
  const pass = async (seconds, act) => { const from = await page.evaluate(() => window.way.length - 1); await act?.(); await page.waitForFunction(([i, s]) => window.way.at(-1).t - window.way[i].t >= s, [from, seconds], { timeout: 240_000 }); return page.evaluate((i) => window.way.slice(i), from); };
  const far = (a, b) => Math.hypot(b.x - a.x, b.z - a.z), whole = (way) => far(way[0], way.at(-1)), paceOf = (way) => way.slice(1).reduce((sum, p, i) => sum + far(way[i], p), 0) / (way.at(-1).t - way[0].t), told = {};
  const says = (name, value, least, most) => { told[name] = Number(value.toFixed(2)); expect(value >= least && value <= most, `${name}: ${value.toFixed(2)}, and not between ${least} and ${most}`); };
  /** Starts to go with `on`, waits until they are up to speed, and lets go again with `off`. A slow computer draws a few more pictures before it hears of that. */
  const goes = async (name, on, off, least, most, { after = 1, stops = 2 } = {}) => { await on(); await pass(after); says(`${name}, m/s`, paceOf(await pass(1)), least, most); await shot(`${device}-${name.replaceAll(" ", "-")}`); says(`${name}, let go, m`, whole(await pass(1, off)), 0, stops); };
  const keys = (name, list, ...more) => { const all = (act) => async () => { for (const key of list) await page.keyboard[act](key); }; return goes(name, all("down"), all("up"), ...more); };
  const pushes = (name, x, y, ...more) => goes(name, async () => { await finger("touchStart"); await finger("touchMove", x, y); }, () => finger("touchEnd"), ...more);
  if (device === "computer") {
    await keys("a key", ["ArrowUp"], 1.6, 2);
    await keys("two keys", ["ArrowUp", "ArrowLeft"], 1.6, 2);
    await keys("a key for long", ["ArrowUp"], 1.6, 2, { after: 9 });
    await keys("a key and Shift", ["ShiftLeft", "ArrowUp"], 6, 8.5);
    await keys("a key and Shift for long", ["ShiftLeft", "ArrowUp"], 12, 14.5, { after: 9, stops: 4 });
  } else {
    await pushes("a little", 0, 14, 1.2, 1.6);
    await pushes("half", 0, 30, 1.6, 2);
    await pushes("three quarters", 0, 44, 2.5, 5);
    await pushes("all the way", 0, 60, 6, 8.5);
    await pushes("to the side", 60, 0, 6, 7.5);
    await pushes("all the way for long", 0, 60, 12, 14.5, { after: 9, stops: 4 });
  }
  // As high as the first jump, and slow enough to land where one wants to.
  await press("#hover"); await pass(4);
  const low = [10, 40, { stops: 9 }];
  await (device === "computer" ? keys("just above the ground", ["ArrowUp"], ...low) : pushes("just above the ground", 0, 60, ...low));
  console.log(JSON.stringify(told));
  await finish();
}

if (what === "ortsteile") {
  const { orte } = JSON.parse(readFileSync(join(root, "eigene-seite/orte.json"), "utf8")), towns = orte.filter(([, kind]) => ["Stadt", "Ort"].includes(kind));
  const file = join(root, ".cache/eigene-seite", process.env.SEITE ?? "oelde", "places/de/oelde/trees.bin"), trees = new Int16Array(Uint8Array.from(readFileSync(file)).buffer);
  await page.goto(home);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  await bare();
  const { center } = await page.evaluate(() => window.oelde.place), wide = 111320 * Math.cos((center[0] * Math.PI) / 180);
  for (const [name, , lat, lon] of towns) {
    let best = null;
    for (let i = 0; i < trees.length; i += 3) {
      const at = [center[0] + trees[i + 1] / 2 / 111320, center[1] + trees[i] / 2 / wide], tall = tallOf(trees[i + 2]) / 10;
      if (tall > (best?.tall ?? 0) && Math.hypot((at[0] - lat) * 111320, (at[1] - lon) * wide) < 400) best = { at, tall };
    }
    if (!best) { wrong.push(`The map has no tree in ${name}`); continue; }
    // From twice its height away, a tree has leaves of its own on any screen. Before two pictures, the number is still that of the last town.
    await page.evaluate(({ at, tall }) => window.oelde.setCamera({ at, facing: 20, distance: tall * 2, rise: 0.4, lift: tall / 2 }), best);
    await drawn(2);
    await page.waitForFunction(() => window.oelde.treeStatus()?.close > 0, null, { timeout: 60_000 }).catch(() => wrong.push(`No trees in ${name}`));
    await shot(name);
  }
  await finish();
}

if (what === "ziehen") {
  /** What a finger does, `at` in seconds, so that a slow computer doesn't make it slower. */
  const hand = await context.newCDPSession(page), touch = (type, x, y, at) => hand.send("Input.dispatchTouchEvent", { type, touchPoints: y === undefined ? [] : [{ x, y }], ...(at && { timestamp: at }) });
  const now = () => page.evaluate(() => { const el = document.querySelector("#sheet"), { top, bottom, height } = el.getBoundingClientRect(); return { top, bottom, height, open: !el.hidden, tall: document.querySelector("#pull").getAttribute("aria-expanded") === "true", glides: el.getAnimations().some((a) => !(a instanceof CSSAnimation)) }; });
  const still = async () => { await rests(); return now(); };
  const box = (of) => page.locator(of).boundingBox(), middleOf = async (of) => { const { x, y, width, height } = await box(of); return [x + width / 2, y + height / 2]; };
  const scroll = (to) => page.evaluate((y) => { document.querySelector("#page").scrollTop = y; }, to);
  /** A finger that moves up or down by so many pixels within 0.2 seconds, from the bar of the sheet or another spot. Unless it throws the sheet, it holds still before it lets go. */
  const drag = async (by, { spot, throws, during = () => {} } = {}) => {
    const [x, y] = spot ?? [195, (await now()).top + 8], before = await now(), start = Date.now() / 1000 - 1;
    await touch("touchStart", x, y, start);
    for (let i = 1; i <= 10; i++) await touch("touchMove", x, y + (by * i) / 10, start + i / 50);
    await page.waitForFunction((to) => Math.abs(window.finger - to) < 1, y + by, { timeout: 15_000, polling: 50 }).catch(() => wrong.push("The finger never arrives"));
    await during(before, await now());
    await touch("touchEnd", x, undefined, start + (throws ? 0.21 : 0.5));
    return still();
  };
  /** Whether the sheet has followed the finger, apart from the few pixels that tell a pull from a tap. */
  const follows = (by, less = 8) => (before, then) => { const moved = then.top - before.top; expect(Math.abs(moved - by) <= less && Math.abs(then.bottom - before.bottom) < 1, `A finger pulls the sheet by ${by} px, and its top moves by ${moved.toFixed(0)} px and its end by ${(then.bottom - before.bottom).toFixed(0)} px`); };
  await page.goto(home);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  await theme("Neubaugebiet");
  await says("Musterhäuser", "In the new quarter"); await arrived();
  await page.evaluate(() => addEventListener("pointermove", (e) => { window.finger = e.clientY; }));
  // The map would leave a computer without a graphics card no time for the finger.
  await page.evaluate(() => window.pose(true));
  await shot("niedrig");
  const low = await still();
  expect(!low.tall && low.height < 270, `The sheet of a theme opens ${low.height} px high`);
  const tall = await drag(-120, { during: async (...both) => { follows(-120)(...both); await shot("am-finger"); } });
  expect(tall.tall && tall.height > low.height + 150, `Pulled up by 120 px, the sheet is ${tall.height} px high`);
  await shot("hoch");
  const back = await drag(40, { during: follows(40) });
  expect(back.tall && back.height === tall.height, "A sheet that someone pulls down a little doesn't go back up");
  await drag(-150, { during: (before, then) => expect(then.height > before.height && then.height < before.height + 33, `Pulled beyond its end, the sheet gives way by ${(then.height - before.height).toFixed(0)} px`) });
  const thrown = await drag(60, { throws: true });
  expect(!thrown.tall && thrown.height === low.height, `Thrown down, the sheet is ${thrown.height} px high and not ${low.height} px`);
  // What people read further down makes room for the first lines.
  await press("#pull");
  expect((await now()).glides, "The arrow doesn't let the sheet glide");
  expect((await still()).height === tall.height, "The arrow doesn't pull the sheet all the way up");
  await scroll(200);
  await press("#pull");
  expect((await still()).height === low.height && await page.evaluate(() => document.querySelector("#page").scrollTop === 0), "The low sheet doesn't show its first lines");
  // A pull that starts on a button isn't a tap on it, and new things on the page don't take the sheet away from the finger.
  const chosen = () => page.evaluate(() => [...document.querySelectorAll("#page [aria-pressed=true]")].map((b) => b.textContent).join());
  const was = await chosen(), other = await middleOf('#page button:text-is("Baufelder")');
  await drag(-140, { spot: other, during: async (before, then) => { follows(-140, 16)(before, then); expect(await chosen() === was, "A pull on a button presses it"); await named("Baufelder"); expect((await now()).height === then.height, "A page that changes takes the sheet away from the finger"); await named("Musterhäuser"); } });
  expect((await now()).tall && await chosen() === was, "A pull that starts on a button doesn't open the sheet, or presses the button");
  await press("#pull"); await still();
  // An unsteady finger still presses a button.
  const pressed = await middleOf('#page button:text-is("Baufelder")');
  await touch("touchStart", ...pressed); await touch("touchMove", pressed[0], pressed[1] - 9); await touch("touchEnd");
  await page.waitForFunction((before) => ![...document.querySelectorAll("#page [aria-pressed=true]")].map((b) => b.textContent).join().startsWith(before), was, { timeout: 15_000, polling: 50 }).catch(() => wrong.push("A tap that slips by 9 px doesn't press the button"));
  expect((await now()).height === low.height, "A tap that slips by 9 px moves the sheet"); await named("Musterhäuser");
  // Someone catches the sheet on its way.
  await press("#pull"); await still();
  await press("#pull");
  const [x, y] = [195, (await now()).top + 20]; await touch("touchStart", x, y); await touch("touchMove", x, y - 20); await page.waitForTimeout(500);
  expect(!(await now()).glides, "The sheet glides on although a finger holds it"); await touch("touchCancel");
  expect((await still()).height === low.height, "The sheet doesn't come to rest after the phone has taken the finger away");
  expect(!(await drag(110, { during: follows(110) })).open, "Pulled down, the low sheet doesn't go away");
  expect(await page.evaluate(() => Boolean(document.querySelector("#chips .on"))), "The theme ends when someone pulls its sheet away");
  // Whoever ends the theme while its sheet still glides away doesn't get another page instead.
  await theme("Neubaugebiet"); await still();
  const top = (await now()).top + 8; await touch("touchStart", 195, top); await touch("touchMove", 195, top + 60); await touch("touchMove", 195, top + 120); await touch("touchEnd"); await press("#chips .on button + button");
  expect(!(await still()).open, "The end of a theme brings back a sheet that someone has just pulled away");
  await theme("Neubaugebiet"); await press("#close");
  // A list has no low stop.
  await press("#t-orte"); const list = await still();
  expect((await drag(50, { during: follows(50) })).height === list.height, "A list that someone pulls down a little doesn't go back up");
  // A tap stays a tap.
  await tap(await middleOf("#title")); expect((await still()).height === list.height, "A tap on the title moves the sheet");
  expect(!(await drag(250)).open, "A list that someone pulls down stays open");
  await press("#t-orte"); await still(); await tap(await middleOf("#close")); expect(!(await now()).open, "The × does nothing after someone has pulled the sheet");
  // No spot of the sheet is dead for a finger. While people read, the page scrolls, and from its start on the way down the sheet comes along.
  await press("#chips .on button"); await press("#pull"); await still();
  const inside = async () => { const { x, y, height } = await box("#page"); return [x + 60, y + height * 0.4]; };
  expect(!(await drag(110, { spot: await inside(), during: follows(110, 16) })).tall, "A finger that pulls an open page down from its start doesn't bring the sheet down");
  await press("#pull"); await still(); await scroll(120);
  const [px, py] = await inside(), goes = async (...ways) => { await touch("touchStart", px, py); for (const by of ways) await touch("touchMove", px, py + by); }, stays = async (words) => { const { height } = await now(); expect(Math.abs(height - tall.height) < 1, `${words}: the sheet is ${height} px high and not ${tall.height} px`); };
  await goes(20, 40, 60); await stays("Someone scrolls back to the start of a page"); await touch("touchEnd");
  await scroll(0); await goes(-20, -40, -60); await stays("Someone reads on"); await touch("touchEnd");
  await page.waitForFunction(() => document.querySelector("#page").scrollTop > 10, null, { timeout: 15_000, polling: 50 }).catch(() => wrong.push("An open page doesn't scroll under a finger"));
  await scroll(0); await goes(20, 40, 10, -30, -60); await stays("Someone turns around on a page"); expect(await page.evaluate(() => document.querySelector("#page").scrollTop > 20), "Whoever turns around on a page can't read on"); await touch("touchEnd"); await still(); await scroll(0);
  expect(!(await drag(110, { spot: await middleOf("#pull"), during: follows(110, 16) })).tall, "A pull that starts on the arrow doesn't bring the sheet down, or presses the arrow");
  // Safari may keep the click of a finger that slipped, and then the page presses the button by itself. Unlike that, this browser says nothing of so short a way.
  await press("#pull"); await still();
  const third = await middleOf('#page button:text-is("Baufelder")');
  await page.evaluate(() => addEventListener("click", (e) => { e.stopImmediatePropagation(); e.preventDefault(); }, { capture: true, once: true }));
  await touch("touchStart", ...third); await page.evaluate(([x, y]) => { const target = document.elementFromPoint(x, y), at = new Touch({ identifier: 1, target, clientX: x, clientY: y + 3 }); target.dispatchEvent(new TouchEvent("touchmove", { touches: [at], targetTouches: [at], changedTouches: [at], bubbles: true, cancelable: true })); }, third); await touch("touchEnd");
  await page.waitForFunction((before) => ![...document.querySelectorAll("#page [aria-pressed=true]")].map((b) => b.textContent).join().startsWith(before), was, { timeout: 15_000, polling: 50 }).catch(() => wrong.push("A tap that slips by 3 px on an open page doesn't press the button if the phone keeps the click"));
  await named("Musterhäuser");
  /** Two fingers that spread, from two spots. */
  const spread = async (...spots) => { for (const far of [0, 30, 60, 90]) await hand.send("Input.dispatchTouchEvent", { type: far ? "touchMove" : "touchStart", touchPoints: spots.map(([x, y], id) => ({ id, x, y: y + (id ? -far : far) })) }); await touch("touchEnd"); };
  await press("#pull"); await still();
  // A thumb often starts sideways.
  const [tx, ty] = [150, (await now()).top + 12]; await touch("touchStart", tx, ty); for (const [dx, dy] of [[9, -2], [14, -9], [20, -40], [22, -80], [22, -120]]) await touch("touchMove", tx + dx, ty + dy);
  await page.waitForFunction((least) => document.querySelector("#sheet").offsetHeight > least, low.height + 80, { timeout: 15_000, polling: 50 }).catch(() => wrong.push("A thumb that starts sideways doesn't pull the sheet up")); await touch("touchCancel"); await still();
  const gazed = () => page.evaluate(() => JSON.stringify(window.oelde.gaze().goal)), view = await gazed();
  expect((await drag(-120, { spot: [195, (await now()).top - 10], during: follows(-120) })).tall && await gazed() === view, "A finger just above the sheet doesn't pull it up, or moves the map");
  // Until then such a finger belongs to the map, for a tap and for two of them.
  await press("#pull"); await still();
  const edge = (await now()).top - 10; await spread([195, edge], [195, edge - 120]);
  expect((await still()).height === low.height && await gazed() !== view, "Two fingers on the map, one of them just above the sheet, pull the sheet, or don't move the map");
  const title = await page.textContent("#title"); await tap([195, edge]);
  await page.waitForFunction((t) => document.querySelector("#sheet").hidden || document.querySelector("#title").textContent !== t, title, { timeout: 15_000, polling: 50 }).catch(() => wrong.push("A tap on the map just above the sheet does nothing"));
  // The slider takes a finger that goes sideways from any spot, also where the browser itself moves it only by its thumb. A finger that goes up means the sheet.
  await press("#weather"); await still();
  const pulled = "#page .slider input", track = await box(pulled), value = async () => Number(await page.inputValue(pulled)), spotOf = (part) => track.x + track.width * part, heightOf = async () => (await middleOf(pulled))[1];
  const stepOf = (part) => stepAt(track.width * part, { width: track.width, thumb: 30, last: 1440 / STEP - 1 }), before = await now();
  await swipe(0, spotOf(0.2), pulled); expect(await value() === stepOf(0.2), "A tap on the slider doesn't bring its thumb there");
  await swipe(spotOf(0.6) - spotOf(0.8), spotOf(0.8), pulled); expect(await value() === stepOf(0.6), "A finger beside the thumb of the slider doesn't pull it along");
  /** A finger on the slider that goes from spot to spot, each a part of its width and so many pixels lower than the first. */
  const along = async (...spots) => { const y = await heightOf(); for (const [i, [part, down]] of spots.entries()) await touch(i ? "touchMove" : "touchStart", spotOf(part), y + down); };
  await along([0.9, 0], [0.8, 5], [0.7, 5], [0.4, 30]);
  expect(await value() === stepOf(0.4) && (await now()).height === before.height, "A finger that goes sideways doesn't pull the slider, or moves the sheet"); await touch("touchEnd");
  // Whichever way it goes first, one of the two comes along.
  await along([0.7, 0], [0.702, 5], [0.706, 9], [0.8, 40]); expect((await now()).height < before.height && await value() === stepOf(0.4), "A finger that starts steep on the slider and then turns aside moves nothing"); await touch("touchCancel"); await still();
  expect((await drag(-120, { spot: [spotOf(0.7), await heightOf()], during: follows(-120, 16) })).tall && await value() === stepOf(0.4), "A finger that goes up from the slider doesn't pull the sheet, or moves the slider");
  await tap([spotOf(0.8), await heightOf()]); expect(await value() === stepOf(0.8), "A finger that taps the slider doesn't bring its thumb there");
  expect(!(await drag(110, { spot: [spotOf(0.3), await heightOf()], during: follows(110, 16) })).tall && await value() === stepOf(0.8), "A finger that goes down from the slider of an open page doesn't bring the sheet down");
  await press("#close");
  // Whoever wants less motion gets none, but the sheet still follows the finger.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await press("#chips .on button");
  await press("#pull"); expect(!(await now()).glides && (await now()).height === tall.height, "The sheet glides although someone wants less motion");
  await drag(130, { during: follows(130) }); expect((await now()).height === low.height, "Without motion, the sheet doesn't go down");
  // Last, because the page then stays larger.
  await press("#pull");
  const reach = await inside(); await spread(reach, [reach[0] + 80, reach[1] - 60]);
  expect((await now()).height === tall.height && await page.evaluate(() => visualViewport.scale > 1.2), "Two fingers on an open page pull the sheet, or can't make the page larger");
  await page.evaluate(() => window.pose(false));
  await finish();
}

if (what === "titel") {
  const [{ plans }, { all }] = ["plaene", "denkmale"].map((name) => JSON.parse(readFileSync(join(root, `eigene-seite/${name}.json`), "utf8"))), device = process.env.GERAET ?? "handy";
  const longest = (names) => names.reduce((a, b) => (b.length > a.length ? b : a)), plan = longest(plans.filter((p) => p.kind === "b" && p.state === "valid" && !p.change).map(titleOf)), monument = longest(all.filter(toFind).map((m) => m.name));
  /** How far each name stays below the bar, and in how many lines it stands. */
  const rooms = (names) => page.evaluate((names) => {
    const top = document.querySelector("#top"), bar = getComputedStyle(top, "::before"), low = parseFloat(bar.top) + parseFloat(bar.height);
    if (bar.display === "none") return [];
    // The mark of the theme beside the words stays.
    const words = document.createTreeWalker(document.querySelector("#title"), NodeFilter.SHOW_TEXT).nextNode(), was = words.data, range = document.createRange();
    const out = (names ?? [was]).map((name) => {
      words.data = name;
      range.selectNodeContents(words);
      const lines = [...new Set([...range.getClientRects()].map((r) => r.top))];
      return { name, lines: lines.length, room: Math.min(...lines) - top.getBoundingClientRect().top - low };
    });
    words.data = was;
    return out;
  }, names);
  await page.goto(home);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  for (const [kind, name] of [["plan", plan], ["denkmal", monument], ["ort", "Rathaus"]]) {
    await page.fill("#q", name);
    await page.waitForFunction((n) => { const hit = [...document.querySelectorAll("#hits li")].find((li) => li.innerText.includes(n)); hit?.click(); return hit; }, name, { timeout: 60_000 });
    await page.waitForFunction((n) => document.querySelector("#title").textContent.includes(n), name, { timeout: 30_000 }).catch(async () => wrong.push(`The search for ${name} opens ${await page.textContent("#title")}`));
    await wait(6000);
    console.log(JSON.stringify(await rooms()));
    await shot(`${device}-${kind}`);
  }
  const every = await rooms([...new Set([...plans.map(titleOf), ...all.map((m) => m.name)])]), close = every.filter((n) => n.room < 3);
  console.log(`${every.filter((n) => n.lines > 1).length} of ${every.length} names need two lines or more, at most ${Math.max(0, ...every.map((n) => n.lines))}`);
  expect(!close.length, `${close.length} titles touch the bar above them, such as "${close[0]?.name}" with ${close[0]?.room.toFixed(1)} pixels`);
  await finish();
}

if (what === "orte") {
  const only = process.argv[3]?.split(",") ?? SIGHTS.map((s) => s.slug), device = process.env.GERAET ?? "handy";
  await page.goto(home);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  await press("#t-orte");
  for (const { name, slug, line, text = line } of only.map((slug) => SIGHTS.find((s) => s.slug === slug))) {
    if (slug === only[0]) await shot(`${device}-liste`);
    await page.evaluate((n) => [...document.querySelectorAll("#page .list.two button")].find((b) => b.firstChild.textContent === n).click(), name);
    await page.evaluate(() => { window.calm = 0; });
    await page.waitForFunction(() => { const s = window.oelde.groundStatus(); window.calm = s && !s.waiting ? window.calm + 1 : 0; return window.calm > 5; }, null, { timeout: 480_000, polling: 1000 });
    if (slug === "bahnhof-oelde") {
      const dialog = page.getByRole("dialog", { name });
      await dialog.getByRole("button", { name: /folgen/ }).first().waitFor();
      await shot(`${device}-${slug}`);
      await dialog.getByRole("button", { name: "Busse" }).click();
      await dialog.getByRole("button", { name: /folgen/ }).first().waitFor();
      // It says where the times come from, and people can do here what they can do at every other place.
      const board = await dialog.innerText();
      expect(/gtfs\.de · Stand \d\d:\d\d/.test(board), `The board doesn't say where its times come from: ${board}`);
      for (const way of [/^Zurück: /, "Teilen", "Loslaufen", /^Weiter: /]) expect(await dialog.getByRole("button", { name: way }).count() === 1, `The board has no button ${way}`);
      await dialog.getByRole("button", { name: /^Weiter: / }).click();
      const next = SIGHTS[(SIGHTS.findIndex((s) => s.slug === slug) + 1) % SIGHTS.length].name;
      await page.waitForFunction((n) => document.querySelector("#title").textContent === n, next, { timeout: 30_000 }).catch(() => wrong.push(`The board leads to no card of ${next}`));
      await press("#close");
      if (!(await page.locator("#page .list.two").first().isVisible())) await press("#t-orte");
      continue;
    }
    expect(await page.textContent("#title") === name && (await words()).includes(text), `The card of ${name} says ${await words()}`);
    await shot(`${device}-${slug}`);
    if (process.argv[4] === "fuss") {
      await press("#go");
      await onFoot();
      await wait(12_000);
      await shot(`${device}-${slug}-fuss`);
      await press("#away");
    }
    await press("#t-orte");
    // Whoever walked may have gone elsewhere, so the list marks nothing then.
    if (process.argv[4] === "fuss") continue;
    expect(await page.evaluate((n) => [...document.querySelectorAll("#page .list.two button")].find((b) => b.firstChild.textContent === n).getAttribute("aria-pressed") === "true", name), `The list doesn't mark ${name}`);
  }
  await finish();
}

if (what === "rundum") {
  const [{ texts }, models] = ["denkmal-texte", "rundum"].map((name) => JSON.parse(readFileSync(join(root, `eigene-seite/${name}.json`), "utf8"))), device = process.env.GERAET ?? "handy";
  const only = process.argv[3]?.split(",") ?? Object.keys(models), says = () => page.textContent("#round-told");
  const window3d = (text) => page.waitForFunction((t) => document.querySelector("#round").open && document.querySelector("#round-told").textContent.includes(t), text, { timeout: 60_000 }).then(() => true, () => false);
  // The card of a whole Way of the Cross has a list of its stations instead of one button.
  const turnable = () => page.evaluate(() => { const all = [...document.querySelectorAll("#page button")], b = all.find((b) => b.textContent.endsWith("undum ansehen")) ?? all.find((b) => b.textContent.startsWith("Station 1")); b?.click(); return Boolean(b); });
  await page.goto(home);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  for (const id of only) {
    const { name } = texts[id];
    await page.fill("#q", name);
    await page.waitForFunction((n) => { const hit = [...document.querySelectorAll("#hits li")].find((li) => li.innerText.includes(n)); hit?.click(); return hit; }, name, { timeout: 60_000 });
    await page.waitForFunction((n) => document.querySelector("#title")?.textContent === n, name, { timeout: 30_000 }).catch(async () => wrong.push(`The search for ${name} opens ${await page.textContent("#title")}`));
    await calm();
    await shot(`${device}-${id}-karte`);
    if (id === only[0]) {
      // Some devices give a page only one picture in 3D, and the map has it.
      await page.evaluate(() => { const get = window.getContext = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...more) { return kind.startsWith("webgl") ? null : get.call(this, kind, ...more); }; });
      await turnable();
      expect(await window3d("kein weiteres 3D-Bild"), `Without a second picture in 3D the window says ${await says()}`);
      await page.evaluate(() => { HTMLCanvasElement.prototype.getContext = window.getContext; });
      await press("#round-shut");
    }
    expect(await turnable(), `Nobody can turn ${name}`);
    expect(await window3d("Ziehen dreht"), `The window of ${name} says ${await says()}`);
    await wait(2500);
    await shot(`${device}-${id}-rundum`);
    await press("#round-shut");
    await wait(500);
  }
  await finish((w) => !/WebGL context|Error creating/.test(w));
}

if (what === "zeit") {
  const only = process.argv[3]?.split(","), device = process.env.GERAET ?? "handy", past = () => page.evaluate(() => window.oelde.past());
  /** Waits until the map shows a year. waitForFunction would take the promise itself for a yes. */
  const shows = async (year, text) => { let now; for (let i = 0; i < 300; i++) { ({ year: now } = await past()); if (now === year) return; await wait(200); } wrong.push(`${text}: the map shows ${now} instead of ${year}`); };
  await page.goto(process.env.BLICK ? `${home}/#blick=${process.env.BLICK}` : home);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  // Without a graphics card, all of today takes minutes on the large view of a computer, so only the phone compares it.
  if (device === "handy") await calm();
  const asked = [], /** The tiles of the two wider levels. The finest shows only from closer by than the theme looks. */ textures = () => page.evaluate(() => window.oelde.groundStatus().ready.slice(1).join());
  page.on("request", (r) => { const m = r.url().match(/\/past\/\w+\/(\d{4})\//); if (m) asked.push(m[1]); });
  const today = device === "handy" && (await textures());
  expect(!loaded || !asked.length, "An old picture loads before anybody asks for one");
  // Whoever changes their mind while the code for old pictures is still on its way gets today.
  await page.evaluate(() => Promise.all([window.oelde.past({ year: "1840" }), window.oelde.past({ year: null })]));
  expect((await past()).year === null, "An old map stays although nobody wants it any more");
  asked.length = 0;
  await theme("Zeitreise");
  await shows("1840", "The journey opens with the oldest map");
  const { years } = await past();
  for (const y of (only ?? years).filter((n) => years.includes(n))) {
    expect(await pull(years.indexOf(y)), "The slider is made anew under the finger");
    await shows(y, "After pulling the slider");
    await calm();
    await wait(1200);
    await shot(`${device}-${y}`);
  }
  // Pulled back and forth quickly, the map ends where the slider does, and what lies between isn't loaded.
  asked.length = 0;
  await pull(0); await pull(years.length - 2); await pull(2);
  await shows(years[2], "After pulling back and forth");
  await calm();
  expect(asked.every((y) => [years[2], years[0], years[1]].includes(y)), `Years between two stops are loaded: ${[...new Set(asked)].join(", ")}`);
  await page.evaluate(() => [...document.querySelectorAll("#sheet button")].find((b) => b.textContent === "Häuser von heute").click());
  await wait(1500);
  await shot(`${device}-haeuser`);
  await pull(years.length);
  await shows(null, "After the last step");
  if (today) {
    await calm();
    expect((await textures()) === today, `The ground of today comes back with ${await textures()} tiles instead of ${today}`);
    await wait(1200);
    await shot(`${device}-heute`);
  }
  await finish();
}

if (what === "regen") {
  const device = process.env.GERAET ?? "handy", water = () => page.evaluate(() => window.oelde.flood()), asked = [];
  page.on("request", (r) => { if (/\/flood\b/.test(r.url())) asked.push(r.url()); });
  const settled = async (level) => { let now; for (let i = 0; i < 150; i++) { now = await water(); if (now.now === level && (!level || now.full)) return; await wait(200); } wrong.push(`The water stays at ${JSON.stringify(now)} instead of ${level}`); };
  const button = (text) => page.evaluate((t) => [...document.querySelectorAll("#sheet button")].find((b) => b.textContent.startsWith(t) || b.title === t).click(), text);
  /** Beside the park, where the maps have more than a meter of water. */
  await page.goto(`${home}/#blick=51.8250,8.1462,20,300,0.95,3`);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  await wait(1500);
  expect(!asked.length, `Water loads before anybody asks for it: ${asked[0]}`);
  await theme("Starkregen");
  await settled(1);
  await wait(4000);
  await shot(`${device}-jahrhundert`);
  expect(await pull(2), "The slider is made anew under the finger");
  await settled(2);
  await wait(500);
  await shot(`${device}-neunzig`);
  const { width, height } = page.viewportSize();
  // Open water that no tree, house or sheet covers.
  for (const [x, y] of device === "computer" ? [[0.16, 0.62], [0.42, 0.15]] : [[0.38, 0.26], [0.35, 0.47]]) { await (device === "computer" ? page.mouse.click(340 + (width - 340) * x, height * y) : page.touchscreen.tap(width * x, height * y)); if (await page.waitForFunction(() => /Wasser .* hoch/.test(document.querySelector("#sheet").innerText), null, { timeout: 8000 }).catch(() => null)) break; }
  expect(/Wasser .* hoch[^]*Tempo\s[^]* m\/s[^]*erste Orientierung/.test(await words()), `A tap on the water opens ${JSON.stringify(await words())}`);
  await shot(`${device}-tipp`);
  await press("#back");
  // On a phone the button lies at the end of the page, and the time and the glasses at its start.
  await page.evaluate(() => { document.querySelector("#page").scrollTop = 9999; });
  await button("10. August 2015");
  expect((await page.evaluate(() => document.querySelector("#page").scrollTop)) === 0, "The evening begins above what the page shows");
  await page.waitForFunction(() => /Innenstadt\s+[1-9]\d*\smm/.test(document.querySelector("#sheet").innerText), null, { timeout: 40_000 }).catch(async () => wrong.push(`The glasses stay empty: ${JSON.stringify(await words())}`));
  expect((await sky()).startsWith("10. August 2015"), `During the evening the button of the weather says ${await sky()}`);
  expect((await water()).level === 0, "During the evening there is water on the map");
  await button("Anhalten");
  const held = await words();
  await wait(2500);
  expect((await words()) === held, "The evening goes on although someone holds it");
  await shot(`${device}-abend`);
  // Whoever wants other light ends the evening.
  await press("#light");
  await wait(500);
  expect(/Mehr Regen|90 mm/.test(await words()) && !(await sky()).startsWith("10. August"), `After another light was chosen, the page says ${JSON.stringify(await words())} and ${await sky()}`);
  await settled(2);
  while ((await page.textContent("#light span")) !== "Tag") await press("#light");
  await press("#go");
  await onFoot();
  await wait(3000);
  await shot(`${device}-zu-fuss`);
  expect((await water()).level === 2, "The water is gone when someone walks");
  await press("#away");
  await page.evaluate(() => document.querySelector("#chips [aria-label='Starkregen ausschalten']").click());
  await settled(0);
  expect(!/August/.test(await sky()), `The weather doesn't come back: ${await sky()}`);
  await finish();
}

// The aircraft in the sky, with answers that are made up, so that every kind is there.
if (what === "flug") {
  const device = process.env.GERAET ?? "handy";
  let asked = 0, hears = true, gone = null;
  const over = (north, east) => [51.8256 + north / 111.32, 8.1443 + east / 68.8], port = (name, code, lat, lon) => ({ name, code, at: [lat, lon] });
  // All but the first stay where they are, so that a tap finds them.
  const one = (id, [north, east], high, way, climb, shape, more) => ({ id, at: over(north, east), ago: 0, high, speed: 0, way, climb, shape, ...more });
  const sky = [
    one("lh", [5, 6], 5600, 174, 14, "jet", { speed: 760, line: "Lufthansa", call: "DLH2V", type: "Airbus A319", from: port("Hannover", "HAJ", 52.461, 9.685), to: port("Frankfurt", "FRA", 50.033, 8.57) }),
    one("tk", [14, 18], 11300, 118, 0, "wide", { line: "Turkish Airlines", call: "THY3PJ", type: "Airbus A330-300", from: port("Edinburgh", "EDI", 55.95, -3.37), to: port("Istanbul", "IST", 41.27, 28.75) }),
    one("cv", [16, 5], 10200, 90, 0, "four", { line: "Cargolux", call: "CLX6PK", type: "Boeing 747-8" }), one("lg", [9, 9], 6900, 41, -7, "prop", { line: "Luxair", call: "LGL35EK", type: "Dash 8-400" }),
    one("d1", [-2.5, 2], 900, 70, 0, "light", { name: "Kleinflugzeug" }), one("d2", [2, -1], 700, 250, 0, "helicopter", { name: "Hubschrauber" }), one("d3", [3, -5], 1200, 10, 0, "glider", { name: "Segelflugzeug" }), one("d4", [4, 3], 9000, 300, 0, "small", { name: "Flugzeug" }), one("d5", [3, 4], 800, 90, 0, "balloon", { name: "Ballon oder Luftschiff" }),
  ], began = Date.now();
  // It is heard again every two seconds, farther to the south.
  const heard = () => sky.filter((p) => p.id !== gone).map((p) => (p.speed ? { ...p, at: [p.at[0] - ((Date.now() - began) / 3.6e6) * (p.speed / 111.32), p.at[1]] } : p));
  await page.route("**/live/flug", async (r) => { asked++; await page.waitForTimeout(300); await r.fulfill({ json: { at: Date.now(), now: Date.now(), next: 2, keep: 150, failed: !hears, data: hears ? heard() : null } }); });
  const status = () => page.evaluate(() => window.oelde.planeStatus());
  /** Whether an aircraft is on the part of the map that the sheet leaves free: its name hangs over it. */
  const inSight = (name) => page.evaluate((n) => {
    const tag = [...document.querySelector("canvas").parentElement.querySelectorAll("button")].find((b) => b.textContent === n)?.getBoundingClientRect(), sheet = document.querySelector("#sheet").getBoundingClientRect(), map = document.querySelector("canvas").getBoundingClientRect();
    return Boolean(tag?.width) && tag.top > 0 && tag.bottom < map.bottom && tag.left > map.left - tag.width / 2 && tag.right < map.right + tag.width / 2 && (sheet.right <= map.left || tag.bottom < sheet.top);
  }, name);
  /** Looks at one from the side and taps it. */
  const tapPlane = async (id) => {
    // A previous glide can still overwrite setCamera until its final animation frame.
    await drawn(4);
    // The previous card can cover the spot of the next tap on a phone.
    if (device === "handy") await press("#close");
    const p = (await status()).all.find((p) => p.id === id), { at } = sky.find((one) => one.id === id);
    await page.evaluate(([at, lift]) => window.oelde.setCamera({ at, facing: 0, distance: 700, rise: 0.12, lift }), [at, p.y]);
    await wait(2500);
    await arrived();
    await tap(await aimed());
    await wait(1500);
  };
  await page.goto(home);
  await page.waitForFunction(() => window.oelde?.planes, null, { timeout: 240_000 });
  await wait(1500);
  expect(!asked, "The page asks for aircraft before anybody wants to see them");
  await theme("Flugzeuge");
  await says("9 Flugzeuge im Umkreis von 60 km", "With the theme on");
  await wait(4000);
  await shot(`${device}-thema`);
  expect((await status())?.all.length === 9, "The map doesn't show nine aircraft");
  expect((await Promise.all(["DLH2V nach Frankfurt", "THY3PJ nach Istanbul", "LGL35EK"].map(inSight))).some(Boolean), "The first view doesn't look to where most aircraft are");
  expect(/Fluggesellschaften[^]*Lufthansa nach Frankfurt[^]*Kleine und private Flugzeuge[^]*Hubschrauber[^]*adsb\.lol[^]*ODbL/.test(await words()), `The list says ${JSON.stringify(await words())}`);
  // From the list.
  await begins("Lufthansa");
  await says("Lufthansa DLH2V", "After a tap in the list");
  await wait(4000);
  // The target keeps moving, so wait for rendered frames instead of a stationary camera.
  await drawn(5);
  expect(/Von\s+Hannover \(HAJ\)\s+Nach\s+Frankfurt \(FRA\), noch etwa \d+ km\s+Höhe\s+etwa 5\.600 m, steigt\s+Tempo\s+760 km\/h\s+Richtung\s+Süd\s+Gerade\s+\d+ km [a-zäöü]+lich von Oelde\s+Flugzeug\s+Airbus A319[^]*Rufzeichen[^]*adsb\.lol/.test(await words()), `The card of a flight says ${JSON.stringify(await words())}`);
  expect((await status()).chosen === "lh", "The map doesn't mark the flight whose card is open");
  expect(await inSight("DLH2V nach Frankfurt"), "The flight that someone chose isn't in sight beside its card");
  expect(await page.evaluate(() => window.oelde.gaze().follows), "The map doesn't say that it goes along with an aircraft");
  await shot(`${device}-flug`);
  // The passenger sees from the aircraft's full height and can turn back to the town.
  const boardFlight = async () => {
    await named("Einsteigen");
    await page.waitForSelector("#center-flight:visible");
    // Nothing glides here. Without a graphics card, each picture from up there takes seconds, so this waits for a few only.
    await wait(300);
  };
  await boardFlight();
  expect((await status()).all.find((p) => p.id === "lh").y > 5000, "The passenger is still at map height");
  // The horizon stays level to the side too.
  await page.evaluate(() => { for (let i = 0; i < 5; i++) document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true })); });
  await wait(300);
  await shot(`${device}-seitenblick`);
  await press("#center-flight");
  await wait(300);
  await shot(`${device}-fensterblick`);
  expect(await page.evaluate(() => document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", altKey: true, bubbles: true, cancelable: true }))), "The window of an aircraft takes the browser's keys for the way back");
  await press("#land");
  await says("Lufthansa DLH2V", "After leaving the aircraft");
  await wait(4000);
  expect((await status()).all.find((p) => p.id === "lh").y < 2000, "Map height was not restored");
  // While the card is open, news keeps coming, it stays the same card, and the view turns with the aircraft.
  const before = asked;
  await wait(12_000);
  expect(asked > before && /Lufthansa DLH2V/.test(await words()), `After ${asked - before} more answers, the open card says ${JSON.stringify(await words())}`);
  expect(await inSight("DLH2V nach Frankfurt"), "The flight whose card is open flies out of the picture");
  await named("Nächstes Flugzeug");
  await wait(4000);
  expect(!/Lufthansa/.test(await words()) && /Höhe/.test(await words()), `The next aircraft is ${JSON.stringify(await words())}`);
  // Up in the sky.
  await tapPlane("d2");
  await says("Hubschrauber", "After a tap on a helicopter");
  expect(/Wer hier fliegt/.test(await words()) && !/Von|Nach\b|Rufzeichen/.test(await words()), `The card of a helicopter says ${JSON.stringify(await words())}`);
  await shot(`${device}-hubschrauber`);
  await tapPlane("tk");
  await says("Turkish Airlines THY3PJ", "After a tap on an airliner");
  await shot(`${device}-airliner`);
  // One that nobody hears any more.
  await boardFlight();
  gone = "tk";
  await page.waitForFunction(() => window.oelde.planeStatus()?.all.length === 8, null, { timeout: 60_000 }).catch(() => wrong.push("An aircraft that flew out of reach stays on the map"));
  await wait(1000);
  await page.waitForSelector("#center-flight", { state: "hidden" });
  expect((await status()).chosen === null && !/Turkish/.test(await words()), `The card of an aircraft that is gone stays open: ${JSON.stringify(await words())}`);
  // One that lands: its last message is a minute old and would lead it below the ground.
  sky.push(one("ld", [-4, 4], 70, 170, -4, "jet", { ago: 60, line: "Eurowings", call: "EWG7LD", type: "Airbus A320" }));
  await says("Eurowings", "Once another aircraft is heard");
  await begins("Eurowings");
  await says("Eurowings EWG7LD", "After a tap in the list");
  await boardFlight();
  // The zero of the map is its lowest ground.
  const eye = await page.evaluate(() => window.oelde.outlook({ id: "ld", yaw: 0, pitch: 0 }).y);
  expect(eye > 0, `Someone in an aircraft that lands is ${(-eye).toFixed(0)} m below the lowest ground`);
  await shot(`${device}-landung`);
  // A link that someone opens there leads to its place, and not back to the flight.
  await page.evaluate(() => { location.hash = "#rathaus"; });
  await page.waitForSelector("#center-flight", { state: "hidden" });
  await says("Rathaus", "After a link from the seat of an aircraft");
  await wait(1500);
  expect(/Rathaus/.test(await words()) && !/Eurowings EWG7LD/.test(await words()), `A link from the seat of an aircraft leads to ${JSON.stringify(await words())}`);
  expect(!(await page.evaluate(() => window.oelde.gaze().follows)), "The map still says that it goes along with an aircraft that nobody looks at");
  // Below them, where they are as high as they really are.
  await press("#go");
  if (device === "computer") {
    // Nobody can board while the street loads, and nothing may claim that the flight is gone.
    await theme("Flugzeuge"); await begins("Eurowings"); await named("Einsteigen"); await wait(500);
    expect(await page.evaluate(() => document.querySelector("#center-flight").hidden && !/Positionsdaten/.test(document.querySelector("#toast").textContent)), "Someone who is about to walk can still board an aircraft, or reads that it is gone");
  }
  await onFoot();
  await page.waitForFunction(() => window.oelde.planeStatus()?.all.find((p) => p.id === "lh")?.y > 5000, null, { timeout: 60_000 }).catch(() => wrong.push("Over someone who walks, the aircraft aren't at their real height"));
  await shot(`${device}-fuss`);
  await press("#away");
  await page.waitForFunction(() => !document.body.classList.contains("roams"), null, { timeout: 60_000 });
  // Nobody answers.
  hears = false;
  await theme("Flugzeuge");
  await says("Die Flugzeuge lassen sich gerade nicht abrufen", "Without an answer");
  expect((await status()) === null, "Without an answer, old aircraft stay on the map");
  expect(!(await words()).includes("Nächstes Flugzeug"), "Without an answer, a button leads to an aircraft that isn't there");
  await page.evaluate(() => document.querySelector("#chips [aria-label='Flugzeuge ausschalten']").click());
  await wait(1000);
  const last = asked;
  await wait(6000);
  expect(asked === last, "The page still asks for aircraft after the theme is off");
  await finish();
}

if (what === "tiefe") {
  const device = `${process.env.GERAET ?? "handy"}${process.env.FAHRT ? "-fahrt" : ""}`, asked = [], shaft = () => page.evaluate(async () => { const s = await window.oelde.shaft(); return s && { depth: s.depth, inside: s.inside, riding: s.riding }; });
  page.on("request", (r) => { if (/bore\.json|\/(tiefe|globus|descent|shaft)-|\/shaft\//.test(r.url())) asked.push(r.url()); });
  const until = async (ok, text) => { let now; for (let i = 0; i < 300; i++) { now = await shaft(); if (ok(now)) return; await wait(200); } wrong.push(`${text}: ${JSON.stringify(now)}`); };
  const button = () => page.evaluate(() => document.querySelector("#gauge button").getAttribute("aria-label")), push = () => page.evaluate(() => document.querySelector("#gauge button").click());
  /** Whether the words stand beside the button and not below it, and on a phone the whole text above the end of the low sheet. */
  const fits = () => page.evaluate(() => {
    const ends = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); }, b = document.querySelector("#gauge button").getBoundingClientRect(), sheet = document.querySelector("#sheet").getBoundingClientRect();
    return [...["strong", "div > span"].flatMap((s) => { const r = ends(document.querySelector(`#gauge ${s}`)); return r.right > b.left - 2 && r.bottom > b.top + 3 && r.top < b.bottom - 3 ? [`"${document.querySelector(`#gauge ${s}`).textContent}" runs into the button`] : []; }), ...(ends(document.querySelector("#page > p")).bottom > sheet.bottom - 8 ? ["the text ends below the sheet"] : [])];
  });
  const open = async () => { await theme("Fahrstuhl in die Tiefe"); await page.waitForSelector("#gauge", { timeout: 60_000 }); };
  /** Presses a button of the open sheet by its name. */
  const choose = (name) => page.evaluate((n) => { const b = [...document.querySelectorAll("#page button")].find((b) => b.textContent.trim().startsWith(n)); b?.click(); return Boolean(b); }, name);
  /** Waits for the window that holds a find or the globe, takes its picture and closes it again. */
  const inWindow = async (title, says, name) => {
    const there = await page.waitForFunction(([t, s]) => { const w = document.querySelector("#round"); return w.open && document.querySelector("#round-h").textContent === t && w.innerText.includes(s) && document.querySelector("#round-stage canvas"); }, [title, says], { timeout: 60_000 }).then(() => true, () => false);
    expect(there, `The window "${title}" doesn't say "${says}" but ${JSON.stringify(await page.evaluate(() => document.querySelector("#round").innerText))}`);
    await wait(2500);
    await shot(`${device}-${name}`);
    await press("#round-shut");
    await page.waitForFunction(() => !document.querySelector("#round").open, null, { timeout: 10_000 }).catch(() => wrong.push(`The window "${title}" stays open`));
  };
  await page.goto(home);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  await wait(1500);
  expect(!asked.length && (await shaft()) === null, `The shaft loads before anybody asks for it: ${asked[0]}`);
  // Without a connection the view comes back, and people can try again.
  if (!process.env.FAHRT) {
    await page.route("**/shaft/kit*", (r) => r.abort());
    await open();
    await wait(1500);
    await push();
    await page.waitForFunction(() => document.querySelector("#toast").innerText.includes("Der Schacht konnte nicht geladen werden"), null, { timeout: 30_000 }).catch(() => wrong.push("Nobody says that the shaft can't be loaded"));
    await until((s) => !s.inside && !s.riding, "After a failed start the view stays at the cabin");
    expect((await button()).startsWith("Zum nächsten"), `After a failed start the button says ${await button()}`);
    await page.unroute("**/shaft/kit*");
  } else await open();
  await wait(process.env.FAHRT ? 12_000 : 5000);
  await shot(`${device}-oben`);
  expect((await button()).startsWith(process.env.FAHRT ? "Nach unten" : "Zum nächsten"), `Above the ground the button says ${await button()}`);
  if (process.env.FAHRT) {
    await push();
    await until((s) => s.inside && s.depth > 2.4, "The cabin doesn't leave");
    await shot(`${device}-abtauchen`);
    await until((s) => s.depth > 60, "The cabin stays at its first stop");
    await push();
    const { depth } = await shaft();
    await wait(1500);
    expect(Math.abs((await shaft()).depth - depth) < 0.5 && (await button()) === "Weiterfahren", `The cabin goes on although someone holds it, and the button says ${await button()}`);
    await shot(`${device}-gehalten`);
    // Whoever has all movement stopped gets to the next stop at once.
    await page.evaluate(() => window.oelde.pause(true));
    await push();
    await until((s) => s.depth === 110 && !s.riding, "With all movement stopped the cabin doesn't get to the next stop");
    await page.evaluate(() => window.oelde.pause(false));
  } else {
    const seen = [];
    for (let i = 0; i < 20 && (await button()) !== "Nach oben"; i++) {
      const { depth: from } = await shaft();
      await push();
      await until((s) => s.depth > from && s.inside, `The cabin stays at ${from} m`);
      await wait(700);
      const { depth } = await shaft(), name = await page.evaluate(() => document.querySelector("#gauge strong").textContent);
      for (const bad of await fits()) wrong.push(`At ${depth} m ${bad}`);
      seen.push(depth);
      if ([905, 1161.7, 1605, 1734.6].includes(depth)) await shot(`${device}-${Math.round(depth)}-${name.toLowerCase().replace(/[^a-zäöü]+/g, "-")}`);
    }
    expect(seen.length === 14 && seen.at(-1) === 1734.6, `The stops are ${seen.join(", ")}`);
    await push();
    await until((s) => s.depth === 0 && !s.inside, "The cabin doesn't come up");
  }
  expect(await pull(600), "The slider is made anew under the finger");
  await until((s) => Math.abs(s.depth - 600) < 0.5 && s.inside, "The slider doesn't take the cabin along");
  // Rock isn't a house: a tap down there opens nothing. A tap on the ammonite in its middle does.
  const [left, middle] = device.startsWith("computer") ? [470, [(await page.evaluate(() => document.querySelector("#sheet").getBoundingClientRect().right) + page.viewportSize().width) / 2, page.viewportSize().height / 2]] : [36, [195, 250]];
  await wait(5000);
  await shot(`${device}-600`);
  await tap([left, 340]);
  await wait(500);
  expect(await page.evaluate(() => document.querySelector("#title").textContent === "Fahrstuhl in die Tiefe" && !document.querySelector("#round").open), "A tap on the rock opens something else");
  // On a phone that tap frees the view, like any tap on the map.
  if (await page.evaluate(() => document.querySelector("#sheet").hidden)) await press("#chips .on button");
  await tap(middle);
  await inWindow("Ammonit Hoplites dentatus", "Troyes", "ammonit");
  expect(await page.evaluate(() => !document.querySelector("#sheet").hidden), "A tap on a find puts the sheet away");
  expect(await choose("Wo lag Oelde damals?"), "The button to the globe is missing");
  await inWindow("Wo lag Oelde damals?", "Kreidezeit", "globus");
  expect(await choose("Alle Schichten"), "The button to all layers is missing");
  await wait(500);
  await shot(`${device}-schichten`);
  expect(await page.evaluate(() => document.querySelector("#title").textContent === "Alle 70 Schichten" && document.querySelectorAll("#page .items button").length === 70), "The list doesn't hold all 70 layers");
  expect(await choose("Schieferton, gebändert"), "The list lacks a layer of the record");
  await until((s) => s.depth > 1500 && !s.riding, "A layer in the list doesn't take the cabin along");
  expect(await page.evaluate(() => document.querySelector("#title").textContent === "Fahrstuhl in die Tiefe" && !document.querySelector("#sheet").hidden), "After choosing a layer the sheet doesn't come back");
  // Whoever goes to a place leaves the shaft.
  await press("#t-orte");
  await page.evaluate(() => [...document.querySelectorAll("#page .list button")][0].click());
  await until((s) => !s || !s.inside, "A place doesn't take people out of the shaft");
  await wait(3500);
  await shot(`${device}-weg`);
  expect(await page.evaluate(() => { const { at } = window.oelde.gaze().goal; return Math.hypot((at[0] - 51.835) * 111320, (at[1] - 8.17) * 68800) > 500; }), "The view stays at the shaft");
  await page.evaluate(() => document.querySelector("#chips [aria-label='Fahrstuhl in die Tiefe ausschalten']").click());
  await until((s) => s === null, "The ground stays open");
  // Whoever starts walking from down there stands on the ground, and it closes.
  await open();
  await push();
  let deepest = 0;
  for (let i = 0; i < 300 && !(await shaft()).inside; i++) await wait(100);
  for (let i = 0; i < 20; i++) { deepest = Math.max(deepest, (await shaft()).depth); await wait(100); }
  expect(deepest < 20, `The next ride begins at ${deepest} m`);
  // The first layer is thinner than the way into the cabin.
  await pull(1);
  await until((s) => Math.abs(s.depth - 1) < 0.1, "The cabin doesn't stop in the first layer");
  await shot(`${device}-1`);
  await pull(300);
  await until((s) => s.inside && s.depth > 250, "The shaft doesn't open again");
  await press("#go");
  await onFoot();
  await until((s) => s === null, "The ground stays open while someone walks");
  await wait(1500);
  await shot(`${device}-zu-fuss`);
  // The connection was cut on purpose at the beginning.
  await finish((w) => !/ERR_FAILED|Failed to fetch/.test(w));
}

if (what === "hitze") {
  const device = process.env.GERAET ?? "handy", asked = [];
  page.on("request", (r) => { if (/\/(hitze|wash)-[^/]*\.js$/.test(r.url())) asked.push(r.url().match(/(hitze|wash)-/)[1]); });
  const settled = async (on, blows) => { let now; for (let i = 0; i < 150; i++) { now = await page.evaluate(() => window.oelde.washStatus()); if (on ? now?.on && now.turned === 1 && now.blows === blows : !now) return; await wait(200); } wrong.push(`The colors stay at ${JSON.stringify(now)}, although they should be ${on ? "there" : "gone"}`); };
  /** Moves the view over a spot and taps the middle of it. */
  const tapAt = async (at) => { await page.evaluate((spot) => window.oelde.setCamera({ at: spot, facing: 0, distance: 500, rise: 1.3, lift: 0 }), at); await wait(2500); await page.evaluate(() => window.oelde.tap(0, 0)); };
  await page.goto(home);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  await wait(1500);
  expect(!asked.length, `The heat loads before anybody asks for it: ${asked}`);
  await theme("Hitzetag");
  await says("fühlt es sich um 15 Uhr an wie 41 Grad", "In the afternoon");
  await settled(true, 0);
  expect(asked.includes("hitze") && asked.includes("wash"), `The files of the heat have other names now (${asked}), so nothing says any more that they load too early`);
  expect((await sky()) === "21. Juni · 15:00 Uhr", `In the afternoon the button of the weather says ${await sky()}`);
  expect(await picksFit(), "The day and its two times don't fit beside each other");
  await wait(1500);
  await shot(`${device}-tag`);
  await tapAt([51.825687, 8.143786]);
  await says("Fühlt sich an wie", "After a tap in the afternoon");
  expect(/Wärmebelastung an einem typischen Sommertag[^]*nicht für ein einzelnes Haus/.test(await words()), `A tap on the map opens ${JSON.stringify(await words())}`);
  await wait(1000);
  await shot(`${device}-tipp`);
  await press("#back");
  await named("5 Uhr");
  await says("am Marktplatz noch 18 Grad", "At night");
  await settled(true, 1);
  expect((await sky()) === "21. Juni · 05:00 Uhr", `At night the button of the weather says ${await sky()}`);
  expect(await swatchesFit(), "The six colors of the night don't fit beside each other");
  await page.selectOption("#page select", "Extrem");
  await says("noch 22 Grad", "In an extreme night");
  await wait(1500);
  await shot(`${device}-nacht`);
  // In a wood the state gives no temperature for the night.
  await tapAt([51.80953, 8.16544]);
  await says("nur dort berechnet", "After a tap in a wood at night");
  await press("#back");
  await named("Nächster kühler Ort");
  await says("an einem extremen Sommertag", "At a cool place");
  expect((await sky()) === "21. Juni · 15:00 Uhr", `At a cool place the button of the weather says ${await sky()}`);
  await wait(1500);
  await shot(`${device}-kuehl`);
  // Whoever wants other light gets it, and the colors stay.
  await press("#light");
  await wait(500);
  expect(!/Juni/.test(await sky()), `After another light was chosen, the button of the weather says ${await sky()}`);
  await settled(true, 0);
  while ((await page.textContent("#light span")) !== "Tag") await press("#light");
  await page.evaluate(() => document.querySelector("#chips [aria-label='Hitzetag ausschalten']").click());
  await settled(false);
  await page.evaluate(() => window.oelde.tap(0, 0));
  await wait(1000);
  expect(!/Sommertag/.test(await words()), "A tap still tells the heat after the theme is off");
  await finish();
}

if (what === "laerm") {
  const device = process.env.GERAET ?? "handy", asked = [];
  page.on("request", (r) => { if (/\/(laerm|wash)-[^/]*\.js(on)?$/.test(r.url())) asked.push(r.url().match(/(laerm|wash)-/)[1]); });
  const settled = async (on) => { let now; for (let i = 0; i < 150; i++) { now = await page.evaluate(() => window.oelde.washStatus()); if (on ? now?.on && now.turned === 1 : !now) return; await wait(200); } wrong.push(`The colors stay at ${JSON.stringify(now)}, although they should be ${on ? "there" : "gone"}`); };
  /** How strong the two sounds are right now, the road first, and where the ring in the middle is. */
  const heard = () => page.evaluate(() => ["road", "rail"].map((kind) => (window.gains ?? []).reduce((sum, g) => sum + (g.kind === kind ? g.gain.value : 0), 0))), ring = () => page.evaluate(() => { const b = document.querySelector("#ear").getBoundingClientRect(); return b.width ? [b.left + b.width / 2, b.top + b.height / 2].map(Math.round) : null; });
  const sounds = async (fits, text) => { let now; for (let i = 0; i < 60; i++) { now = await heard(); if (fits(...now)) return; await wait(250); } wrong.push(`${text}, but the sounds are ${JSON.stringify(now)} strong`); };
  // A browser without a loudspeaker still says how strong it would play.
  await page.addInitScript(() => {
    const Source = window.AudioBufferSourceNode, Gain = window.GainNode;
    let kind;
    window.AudioBufferSourceNode = class extends Source { constructor(...all) { super(...all); kind = this.buffer.duration > 20 ? "rail" : "road"; } };
    window.GainNode = class extends Gain { constructor(...all) { super(...all); this.kind = kind; (window.gains ??= []).push(this); } };
  });
  await page.goto(home);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  await wait(1500);
  expect(!asked.length, `The noise loads before anybody asks for it: ${asked}`);
  await theme("Lärm");
  await says("mit 55 dB(A) oder mehr", "Over the whole day");
  await settled(true);
  expect(asked.includes("laerm") && asked.includes("wash"), `The files of the noise have other names now (${asked}), so nothing says any more that they load too early`);
  expect(await picksFit(), "The source and the two times don't fit beside each other");
  await wait(1500);
  await shot(`${device}-tag`);
  // Whoever listens right away hears something. Where the ring lies beside the colors, the map goes on to a place for that.
  await named("Anhören");
  await sounds((road, rail) => road + rail > 0.01, "Right after the theme opened, people who listen should hear something");
  // The page of the theme can close while something plays, and a button for the end of it stays in sight.
  await press("#close");
  await wait(1500);
  const plays = () => page.evaluate(() => { const b = document.querySelector("#chips .plays"), r = b?.getBoundingClientRect(); return r?.width ? { words: b.textContent, fits: r.right <= document.querySelector("#over").getBoundingClientRect().right + 0.5 && b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)) } : null; });
  expect((await plays())?.words === "Ton aus" && (await plays()).fits, `With its page closed, the button for the end of the sound is ${JSON.stringify(await plays())}`);
  await shot(`${device}-zu`);
  await press("#chips .plays");
  await sounds((road, rail) => road < 0.002 && rail < 0.002, "The sound goes on after the button above the map");
  expect(!await plays() && !await ring(), "The button above the map or the ring stays after the sound is off");
  await theme("Lärm");
  await page.evaluate(() => window.oelde.setCamera({ at: [51.8129, 8.15], facing: 0, distance: 900, rise: 1.4, lift: 0 }));
  await wait(3000);
  // The ring stands in the middle of what nothing covers, and people hear what lies in it.
  await named("Anhören");
  const at = await ring(), free = await page.evaluate(() => { const c = document.querySelector("#city").getBoundingClientRect(), sheet = document.querySelector("#sheet").getBoundingClientRect(); return { middle: c.left + c.width / 2, end: matchMedia("(min-width:900px)").matches ? c.bottom : sheet.top }; });
  expect(at && Math.abs(at[0] - free.middle) < 2 && at[1] < free.end - 22, `The ring stands at ${at}, and the free part is ${JSON.stringify(free)}`);
  const under = await page.evaluate((y) => { const { height, top } = document.querySelector("#city").getBoundingClientRect(); return window.oelde.aimsAt((y - top) / height)?.at; }, at?.[1]);
  expect(under && Math.hypot((under[0] - 51.8129) * 111320, (under[1] - 8.15) * 68800) < 400, `The ring lies over ${under}`);
  await sounds((road, rail) => road > 0.03 && rail < 0.002, "Near the motorway people should hear only the road");
  await shot(`${device}-ring`);
  await named("Ton aus");
  expect(!await ring(), "The ring stays after the sound is off");
  await named("Nacht");
  await says("oder mehr in der Nacht", "At night");
  await settled(true);
  expect(/22 bis 6 Uhr/.test(await sky()), `At night the button of the weather says ${await sky()}`);
  expect(await swatchesFit(), "The six colors of the night don't fit beside each other");
  await page.selectOption("#page select", "Bahn");
  await says("in der Nacht: an der Bahn etwa 1.600", "With only the railway");
  await settled(true);
  await wait(1500);
  await shot(`${device}-nacht`);
  await named("24 Stunden");
  await page.selectOption("#page select", "Beides");
  // At a place, people hear that place, wherever the map goes.
  await named("Bahnhof70 bis 74 dB(A)");
  await says("vor allem von der Bahn", "At the station");
  await wait(2500);
  await named("Anhören");
  await sounds((road, rail) => rail > 0.1 && road > 0.01 && road < rail / 3, "At the station people should hear a train, and the street behind it");
  expect(!await ring(), "There are two rings, one around the chosen place and one in the middle");
  await shot(`${device}-ort`);
  // A tap on the map tells about that spot.
  await page.evaluate(() => window.oelde.setCamera({ at: [51.8395, 8.1625], facing: 0, distance: 500, rise: 1.3, lift: 0 })); await wait(2500);
  await page.evaluate(() => window.oelde.tap(0, 0));
  await says("Unter 55 dB(A)", "After a tap where nothing is mapped");
  await sounds((road, rail) => road < 0.002 && rail < 0.002, "Where nothing is mapped, there is nothing to hear");
  // On foot, the button for the sound stands beside the small map and leaves room for everything else.
  await press("#go");
  await page.waitForSelector("body.roams", { timeout: 120_000 });
  await wait(2500);
  const crowd = await page.evaluate(() => { const seen = ["#away", "#snap", "#hear", "#plan", "#street", "#pad", "#moves"].map((id) => [id, document.querySelector(id).getBoundingClientRect()]).filter(([, b]) => b.width); return seen.flatMap(([a, p], i) => seen.slice(i + 1).filter(([, q]) => p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom).map(([b]) => `${a} and ${b}`)); });
  expect(!crowd.length, `On foot, these lie over each other: ${crowd}`);
  expect((await page.textContent("#hear")) === "Ton aus" && !await ring(), `On foot, the button says ${await page.textContent("#hear")}, and the ring is ${await ring()}`);
  await shot(`${device}-zu-fuss`);
  await press("#hear");
  expect((await page.textContent("#hear")) === "Anhören", "The sound goes on after someone on foot turned it off");
  await press("#hear");
  expect(/wird es lauter/.test(await page.textContent("#hint")), `Someone on foot who starts to listen reads ${await page.textContent("#hint")}`);
  await press("#away");
  await wait(1000);
  expect(await page.evaluate(() => document.querySelector("#hear").getClientRects().length === 0), "The button for whoever walks stays on the map");
  await page.evaluate(() => document.querySelector("#chips [aria-label='Lärm ausschalten']").click());
  await settled(false);
  await sounds((road, rail) => road < 0.002 && rail < 0.002, "The sound goes on after the theme is off");
  expect(!await ring(), "The ring stays after the theme is off");
  await finish();
}

if (what === "schliessen") {
  await driving();
  await closing(process.argv[3]?.split(",") ?? await tiles());
  await finish();
}

if (what === "tiere") {
  const device = process.env.GERAET ?? "handy", asked = [], { grid, cells, squares: kinds } = JSON.parse(readFileSync(join(root, "eigene-seite/tiermeldungen.json"), "utf8")), withHedgehogs = cells.filter((c) => c[2 + kinds.indexOf("igel")]);
  page.on("request", (r) => { const file = r.url().match(/\/(tiermeldungen-[^/]*\.js|[^/]*\.webp|[^/]*\.glb)$/)?.[1]; if (file && /app\//.test(r.url())) asked.push(file); });
  const settled = (many) => page.waitForFunction((n) => (window.oelde.areaStatus()?.areas ?? 0) === n, many, { timeout: 60_000 }).catch(async () => wrong.push(`${many} squares should lie on the map, but it says ${JSON.stringify(await page.evaluate(() => window.oelde.areaStatus()))}`));
  await page.goto(home);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  await wait(1500);
  // At night, the picture of the moon comes a few seconds after the map.
  expect(!asked.some((f) => !f.startsWith("mond-")), `Something of the animals loads before anybody asks for it: ${asked}`);
  await theme("Tiere");
  await says("Hornisse", "With the theme on");
  await settled(cells.length);
  await wait(2500);
  await shot(`${device}-liste`);
  // Every name fits below its picture, and every kind on its button.
  expect(await page.evaluate(() => [...document.querySelectorAll("#page .pictures button, #page .pair button")].every((b) => b.scrollWidth <= b.offsetWidth)), "A name doesn't fit");
  await named("Igel");
  await says("28 Meldungen, zuletzt", "After a picture was chosen");
  await settled(withHedgehogs.length);
  await wait(2500);
  await shot(`${device}-igel`);
  // A tap on a square says what was reported there. The card says how to go on to the animal, or to the next one.
  await page.evaluate((at) => window.oelde.setCamera({ at, facing: 0, distance: 3000, rise: 1.2, lift: 0 }), cornersOf(grid)(withHedgehogs[0][0] + 5, withHedgehogs[0][1] + 5));
  await wait(2500);
  await page.evaluate(() => window.oelde.tap());
  await says("In diesem Feld", "After a tap on a square");
  await shot(`${device}-feld`);
  await press("#back");
  expect(await page.evaluate(() => document.querySelector("#page .pictures [aria-pressed=true]")?.textContent === "Igel"), "The list doesn't show which animal was chosen");
  await shot(`${device}-gewaehlt`);
  // The animals also live on the map, in made-up places. The theme leads to the nearest one of the kind that people chose.
  await named("Zum nächsten Igel");
  await says("ist ausgedacht", "At a hedgehog on the map");
  await wait(4000);
  await shot(`${device}-begegnung`);
  const near = await page.evaluate(() => window.oelde.gaze().goal.distance);
  expect(near < 2, `The hedgehog is seen from ${near.toFixed(1)} m away`);
  // The color of a square gives way everywhere in it, so an animal looks the same with it and without, also far from the middle of the square.
  const everywhere = { center: [0, 0], box: [-Infinity, -Infinity, Infinity, Infinity] }, squares = areasOf(squaresOf({ grid, cells, squares: kinds }, everywhere), [{ id: "igel" }]).map(({ ring, color, much, yields }) => ({ ring, color, much, yields }));
  const off = ({ at }) => Math.min(...withHedgehogs.map(([i, j]) => beyondOf({ center: cornersOf(grid)(i + 5, j + 5), box: [0, 0, 0, 0] })(at))), { id } = (await page.evaluate(() => window.oelde.animals(["igel"]))).filter((a) => off(a) < 450).sort((a, b) => off(b) - off(a))[0];
  const [far, ground] = await page.evaluate((id) => { const animal = window.oelde.animal({ id }); return [animal, window.oelde.knoll(animal.at)]; }, id);
  await page.evaluate((pose) => window.oelde.setCamera(pose), closeOf(far, ground, device === "handy"));
  // The grass may still be on its way, so what counts is the mean color, which has to lie between those of a picture before and one after.
  const { default: sharp } = await import("sharp"), mean = async (list) => { await page.evaluate((list) => window.oelde.areas({ list }), list); await wait(1500); return (await sharp(await page.screenshot({ clip: device === "handy" ? { x: 40, y: 150, width: 260, height: 260 } : { x: 600, y: 250, width: 500, height: 450 }, timeout: 120_000 })).stats()).channels.slice(0, 3).map((c) => c.mean); };
  await wait(6000);
  const [before, during, after] = [await mean(null), await mean(squares), await mean(null)], tint = Math.max(...during.map((v, k) => Math.max(v - Math.max(before[k], after[k]), Math.min(before[k], after[k]) - v)));
  expect(tint < 3, `The color of a square changes a hedgehog on the map by ${tint.toFixed(0)} of 255`);
  await press("#back");
  // One that keeps its place to itself shows the border, and the search finds it by another word.
  await page.fill("#q", "Eule");
  await page.waitForFunction(() => { const hit = [...document.querySelectorAll("#hits li")].find((li) => /Schleiereule/.test(li.innerText)); hit?.click(); return hit; }, null, { timeout: 30_000 });
  await says("nur „im Stadtgebiet“", "After the search for an owl");
  await settled(0);
  await wait(2500);
  await shot(`${device}-eule`);
  expect(!asked.some((f) => f.endsWith(".glb")), "A model loads before anybody opens it");
  await named("Rundum ansehen");
  await page.waitForFunction(() => document.querySelector("#round").open && /^Schleiereule[^]*7 Besonderheiten/.test(document.querySelector("#round").innerText.replace(/^×\s*/, "")), null, { timeout: 60_000 }).catch(() => wrong.push("The owl can't be turned around"));
  await wait(2500);
  await shot(`${device}-rundum`);
  expect(asked.filter((f) => f.endsWith(".glb")).length === 1, `The window loads ${asked.filter((f) => f.endsWith(".glb"))}`);
  await press("#round-shut");
  // On a small phone the card gives way, so that the city still shows above it.
  if (device === "handy") {
    await page.setViewportSize({ width: 360, height: 600 });
    await press("#back");
    await named("Turmfalke");
    await says("Turmfalke", "On a small phone");
    await wait(2500);
    await shot(`${device}-klein`);
    const [far, free] = await page.evaluate(() => [window.oelde.gaze().goal.distance, document.querySelector("#sheet").getBoundingClientRect().top - document.querySelector("#over").getBoundingClientRect().bottom]);
    expect(far < 60_000 && free > 120, `On a small phone, the city is seen from ${Math.round(far / 1000)} km away, in ${Math.round(free)} pixels above the card`);
  }
  await press("#chips [aria-label='Tiere ausschalten']");
  await settled(0);
  // A tap on a deer opens the same card without the theme. It keeps still, and lets people come closer.
  await page.evaluate(() => { const here = window.oelde.gaze().goal.at, away = ({ at }) => Math.hypot(at[0] - here[0], (at[1] - here[1]) * 0.6), { at, high, facing } = window.oelde.animal({ id: window.oelde.animals(["reh"]).sort((a, b) => away(a) - away(b))[0].id }); window.oelde.setCamera(window.oelde.clear({ at, facing: facing - 45, distance: 9, rise: 0.3, lift: window.oelde.knoll(at) + high })); });
  await wait(4000);
  await page.evaluate(() => window.oelde.tap());
  await says("ist ausgedacht", "After a tap on a deer");
  expect(await page.evaluate(() => document.querySelector("#title").textContent === "Reh" && !document.querySelector("#chips .on")), "A tap on a deer doesn't open its card, or turns the theme on");
  await named("Heranzoomen");
  await wait(3000);
  await shot(`${device}-reh`);
  expect(await page.evaluate(() => window.oelde.gaze().goal.distance) < 6, "The button of a deer doesn't lead closer to it");
  await press("#close");
  // Whoever wants less movement sees a robin at rest. For everybody else it breathes and looks around, but holds still while someone reads about its beak.
  if (device === "handy") {
    const robin = async () => {
      await theme("Tiere");
      await says("Rotkehlchen", "With the theme on again");
      await named("Rotkehlchen");
      await says("In Oelde", "After the robin was chosen");
      await named("Rundum ansehen");
      await page.waitForFunction(() => document.querySelectorAll("#round .pins button").length === 7, null, { timeout: 60_000 });
      await page.evaluate(() => { document.querySelector("#round .pins").style.opacity = 0; });
      await wait(2000);
    };
    /** Whether the picture of the robin changes within some seconds. */
    const moves = async () => { const look = () => page.locator("#round-stage").screenshot({ timeout: 60_000 }), was = await look(); for (let i = 0; i < 4; i++) { await wait(700); if (!was.equals(await look())) return true; } return false; };
    await page.setViewportSize({ width: 320, height: 420 });
    await robin();
    expect(!await moves(), "The robin moves, although the device asks for less movement");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.reload();
    await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
    await robin();
    await press("#round .pair [aria-pressed]");
    await wait(3000);
    expect(await moves(), "The robin doesn't move");
    await press("#round .pins button:nth-child(5)");
    await wait(8000);
    expect(!await moves(), "The robin doesn't hold still while someone reads about its beak");
    await shot(`${device}-bewegt`);
  }
  await finish();
}

if (what === "pendler") {
  const device = process.env.GERAET ?? "handy", asked = [], file = JSON.parse(readFileSync(join(root, "eigene-seite/pendler.json"), "utf8")), { center } = JSON.parse(readFileSync(join(root, "places/de/oelde/place.json"), "utf8")), beckum = file.places.find((p) => p.name === "Beckum");
  page.on("request", (r) => { if (/\/pendler-[^/]*\.js$/.test(r.url())) asked.push(r.url()); });
  const status = () => page.evaluate(() => window.oelde.streamStatus()), until = async (right, text) => { let now; for (let i = 0; i < 100; i++) { now = await status(); if (right(now)) return; await wait(200); } wrong.push(`${text}: ${JSON.stringify(now)?.slice(0, 300)}`); };
  const all = (now) => now?.lights === shownOf(file) && now.all.every((s) => s.seen === 1);
  await page.goto(home);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  await wait(1500);
  expect(!asked.length, `The numbers load before anybody asks for them: ${asked}`);
  await theme("Morgens um 7");
  await says("auf dem Weg zur Arbeit", "With the theme on");
  await until(all, "Not every light is on the map");
  expect(asked.length === 1, `The file with the numbers has another name now (${asked}), so nothing says any more that it loads too early`);
  expect(/^Novembertag · 07:00 Uhr$/.test(await sky()), `The button of the weather says ${await sky()}`);
  await wait(2500);
  await shot(`${device}-morgens`);
  // Every sign can be read as a whole, whichever way the map is turned. Only the sheet of a phone may hide one, but then all of it, and a message that goes away again.
  const signs = () => page.evaluate(() => {
    const over = (a, b) => a.right > b.left + 1 && a.left < b.right - 1 && a.bottom > b.top + 1 && a.top < b.bottom - 1, seen = (e) => { const { visibility, opacity } = getComputedStyle(e); return visibility !== "hidden" && opacity > 0; };
    const box = document.querySelector("#city").getBoundingClientRect(), sheet = document.querySelector("#sheet").getBoundingClientRect(), covers = [...document.querySelectorAll("[data-covers]:not(#sheet, #tells)")].filter(seen).map((e) => e.getBoundingClientRect()).filter((r) => r.width);
    const all = [...document.querySelectorAll("#city button")].filter((b) => b.style.transform && b.style.visibility === "visible").map((b) => [b.textContent, b.getBoundingClientRect()]);
    return { many: all.length, cut: all.filter(([, r]) => r.left < box.left || r.right > box.right || (over(r, sheet) && r.top < sheet.top - 1) || covers.some((c) => over(r, c))).map(([name]) => name) };
  });
  for (let turn = 0; turn < 8; turn++) {
    const { many, cut } = await signs();
    expect(many > 1 && !cut.length, `After ${turn} turns, ${many} signs of places are there, and these are cut off or lie under something: ${cut.join(", ")}`);
    await page.evaluate(() => window.oelde.turn());
    await wait(1200);
    if (!turn) await shot(`${device}-gedreht`);
  }
  // Close to the middle of a place, its own people are most of those on the road.
  const net = JSON.parse(readFileSync(join(root, "eigene-seite/pendlerwege.json"), "utf8")), last = streamsOf(file, net).roads.find((r) => [r.from, r.to].includes(net.places[file.places.indexOf(beckum)]));
  await page.evaluate((at) => window.oelde.setCamera({ at, facing: 312, distance: 5000, rise: 1.2, lift: 0 }), last.line[last.line.length >> 1]);
  await wait(2000);
  const card = await tapDown(0.1, -0.4);
  expect(/Beckum[^]*1\.433/.test(card), `A tap on the road to Beckum says ${card}`);
  await until((now) => now.chosen === "Beckum" && now.all.every((s) => (s.id === "Beckum" ? s.seen === 1 : s.seen < 0.2)), "The stream to Beckum doesn't stand out");
  await shot(`${device}-tipp`);
  await named("Nächster Ort");
  await says("Rund 9 km nordwestlich", "After the button for the next place");
  await wait(2500);
  await shot(`${device}-naechster`);
  await press("#back");
  await until(all, "Lights stay dim after the card is closed");
  await named("Abends um 5");
  await says("auf dem Weg nach Hause", "In the evening");
  await until((now) => now.back && all(now), "The lights don't turn around in the evening");
  expect(/17:00/.test(await sky()), `In the evening the button of the weather says ${await sky()}`);
  await wait(2500);
  await shot(`${device}-abends`);
  // Whoever chooses another light keeps the lights of the people.
  await page.evaluate(() => { const light = document.querySelector("#light span"); do light.parentElement.click(); while (light.textContent !== "Tag"); });
  await wait(2500);
  expect(!/Novembertag/.test(await sky()) && all(await status()), "Another light doesn't take the November day off the map");
  await shot(`${device}-tag`);
  // The roads of the town are close together, and a tap on a house still means the house. These are five large ones.
  for (const at of [[51.82624, 8.14712], [51.83106, 8.1347], [51.82953, 8.13561], [51.82825, 8.13466], [51.82965, 8.1344]]) {
    await page.evaluate((to) => window.oelde.setCamera({ at: to, facing: 0, distance: 3500, rise: 1.3, lift: 0 }), at);
    await wait(1200);
    await page.evaluate(() => window.oelde.tap());
    await says("Höhe", `After a tap on the house at ${at.join(", ")}`);
    expect((await status()).chosen === null, `A tap on the house at ${at.join(", ")} chooses the stream to ${(await status()).chosen}`);
  }
  // Whoever comes closer finds no sign in the way.
  await page.evaluate((at) => window.oelde.setCamera({ at, facing: 0, distance: 700, rise: 1, lift: 0 }), center);
  await wait(3500);
  for (const [x, y] of [[0, 0], [0.3, 0.2], [-0.3, 0.3], [0.2, -0.2]]) { await page.evaluate((spot) => window.oelde.tap(...spot), [x, y]); await wait(300); expect((await status()).chosen === null, `A tap on the town at ${x}, ${y} chooses the stream to ${(await status()).chosen}`); }
  expect((await signs()).many === 0, "Signs of places stand over the houses");
  await shot(`${device}-stadt`);
  await press("#chips [aria-label='Morgens um 7 ausschalten'], #chips [aria-label='Abends um 5 ausschalten']");
  await until((now) => !now, "The lights stay after the theme is off");
  await finish();
}

if (what === "schulen") {
  const device = process.env.GERAET ?? "handy", folder = join(root, ".cache/eigene-seite", process.env.SEITE ?? "oelde"), built = (name) => JSON.parse(readFileSync(join(folder, "places/de/oelde", name), "utf8"));
  const { houses, places, total } = schoolsOf(JSON.parse(readFileSync(join(root, "eigene-seite/schulen.json"), "utf8")));
  // Every house of a school says the same as the school, and which one it is.
  const { default: cards } = await import(pathToFileURL(join(folder, "app", readdirSync(join(folder, "app")).find((f) => /^namen-.*\.js$/.test(f))))), facts = built("facts.json"), { buildings: edits } = built("edits.json");
  for (const [id, card] of Object.entries(houses)) {
    const { lines, rows, foot } = cards[id] ?? {}, title = edits[id]?.name ?? facts[id]?.name;
    expect(isDeepStrictEqual({ lines, rows, foot }, { lines: card.lines, rows: card.rows, foot: card.foot }), `The card of the house ${id} says ${JSON.stringify(cards[id])}`);
    expect(/schule|gymnasium/i.test(title), `The card of a school's house ${id} is called ${title}`);
  }
  await page.goto(home);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  await page.fill("#q", "Schülerzahlen");
  await page.waitForSelector("#hits li[id]");
  await page.press("#q", "Enter");
  await says(total, "After a search for how many learn at the schools");
  const told = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll("#page .list.many button")].map((b) => [b.querySelector("span").textContent, b.querySelector("small").textContent])));
  for (const [name, { short = "Schule" }] of Object.entries(places)) expect(told[name]?.includes(short), `The list says ${told[name]} about ${name} instead of ${short}`);
  expect(!Object.entries(told).some(([name, line]) => !places[name] && /etwa/.test(line)), "The list says how many learn at a place that is no school");
  await page.evaluate(() => [...document.querySelectorAll("#page .list.many small")].find((s) => /etwa/.test(s.textContent)).scrollIntoView({ block: "center" }));
  await wait(800);
  await shot(`${device}-liste`);
  /** Taps a roof in the middle of the view, which the open card would hide on a phone. */
  const tapped = async (name, at) => {
    await press("#close");
    await page.evaluate((at) => window.oelde.setCamera({ at, facing: 0, distance: 220, rise: 1.4, lift: 0 }), at);
    await calm();
    await tap(await aimed());
    await says(places[name].lines[0], `After a tap on ${name}`);
    await wait(800);
    await shot(`${device}-tipp-${name.split(/\W/)[0].toLowerCase()}`);
  };
  // One school alone, one of two sites, a building whose pupils count elsewhere, and one beyond the border.
  for (const name of ["Thomas-Morus-Gymnasium", "Von-Ketteler-Schule - Standort Lette", "Gesamtschule Oelde (Ganztagszentrum)", "Kardinal-von-Galen-Schule"]) {
    await page.evaluate((n) => [...document.querySelectorAll("#page .list.many button")].find((b) => b.querySelector("span").textContent === n).click(), name);
    const { lines, rows, foot } = places[name];
    for (const text of [...lines, ...rows.flat(), foot]) await says(text, `On the card of ${name} from the list`);
    await wait(800);
    await shot(`${device}-ort-${name.split(/\W/)[0].toLowerCase()}`);
    await press("#back");
    await says(total, `Back from the card of ${name}`);
  }
  await tapped("Thomas-Morus-Gymnasium", [51.82328, 8.15076]);
  // The map itself doesn't name this one.
  await tapped("Erich Kästner-Schule", [51.841, 8.15883]);
  expect(await page.textContent("#title") === "Erich Kästner-Schule", `The school without a name on the map is called ${await page.textContent("#title")}`);
  await page.goto(`${home}/quellen`);
  expect(/IT\.NRW\), Schulkarte: Wie viele Kinder/.test(await page.evaluate(() => document.body.innerText)), "The page of sources doesn't name where the numbers of the schools come from");
  await finish();
}
if (what === "einwohner") {
  const device = process.env.GERAET ?? "handy", asked = [], { grid, cells } = JSON.parse(readFileSync(join(root, "eigene-seite/einwohner.json"), "utf8")), [i, j] = cells.find(([, , people]) => !people);
  page.on("request", (r) => { if (/\/einwohner-[^/]*\.js$/.test(r.url())) asked.push(r.url()); });
  const settled = async (many) => { let now; for (let i = 0; i < 150; i++) { now = await page.evaluate(() => window.oelde.areaStatus()); if (many ? now?.bars.many === many && now.bars.risen === 1 && now.on === 1 : !now?.on) return; await wait(200); } wrong.push(`The columns stay at ${JSON.stringify(now)}, although ${many} should stand there`); };
  const look = async (pose) => { await page.evaluate((to) => window.oelde.setCamera({ lift: 0, ...to }), pose); await wait(2500); };
  await page.goto(home);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  await wait(1500);
  expect(!asked.length, `The numbers of people load before anybody asks for them: ${asked}`);
  await theme("Wo Oelde wohnt");
  await says("auf etwa 3 Prozent der Stadtfläche", "With the theme on");
  await settled(cells.length);
  expect(asked.length === 1, `The file with the people has another name now (${asked}), so nothing says any more that it loads too early`);
  expect(await swatchesFit(), "The six colors don't fit beside each other");
  await wait(1500);
  await shot(`${device}-stadt`);
  // A column that stands in front of the spot on the ground is what people tap.
  await look({ at: [51.8262, 8.1437], facing: 0, distance: 1500, rise: 0.45 });
  await page.evaluate(() => window.oelde.tap(0, 0));
  await says("Im Vergleich", "After a tap in the middle of the town");
  await wait(800);
  await shot(`${device}-tipp`);
  await press("#back");
  // Out in the country the map never says how few they are. The view aims a little below the middle of the screen.
  await look({ at: cornersOf(grid)(i + 0.5, j + 0.5), facing: 0, distance: 900, rise: 1.3 });
  await page.evaluate(() => window.oelde.tap());
  await says("Höchstens 10 Menschen", "After a tap on a farm");
  await wait(800);
  await shot(`${device}-hof`);
  await press("#back");
  await look({ at: [51.8262, 8.1437], facing: 20, distance: 420, rise: 0.6 });
  await shot(`${device}-nah`);
  // People look through the columns, so they come down to the street and don't stop at a wall in the air.
  await look({ at: [51.8262, 8.1437], facing: 0, distance: 1500, rise: 0.8 });
  for (let k = 0; k < 24; k++) { await page.evaluate(() => window.oelde.zoom(1 / 1.2)); await wait(80); }
  await wait(1500);
  const { distance, lift } = await page.evaluate(() => { const { goal, lift } = window.oelde.gaze(); return { distance: goal.distance, lift }; });
  expect(distance < 80 && lift < 40, `Coming closer to the town ends ${distance.toFixed(0)} m away from a spot ${lift.toFixed(0)} m above the ground`);
  await shot(`${device}-strasse`);
  await press("#chips [aria-label='Wo Oelde wohnt ausschalten']");
  await settled(0);
  await page.evaluate(() => window.oelde.tap(0, 0));
  await wait(1000);
  expect(!/in diesem Feld/.test(await words()), "A tap still tells how many people live there after the theme is off");
  await finish();
}

if (what === "bauland") {
  const device = process.env.GERAET ?? "handy", asked = [], read = (name) => JSON.parse(readFileSync(join(root, "eigene-seite", `${name}.json`), "utf8")), { at, free: day, ...rest } = read("bauland"), plots = plotsOf({ at, ...rest }), built = read("bauland-haeuser"), { houses } = built, free = plots.filter((p) => p.euro), { KINDS } = await import("../site/scripts/art/oelde-musterhaeuser.mjs"), other = read("hammelmann"), others = { plots: plotsOf(other), houses: read("hammelmann-haeuser").houses }, flat = 111320 * Math.cos((at[0] * Math.PI) / 180);
  /** A spot on the grid of a model house, in latitude and longitude. */
  const onHouse = (nr, spot) => { const { kinds: [kind], at: [east, north], turn, flip } = houses.find((h) => h.nr === nr), [x, y] = spot(KINDS[kind]), a = (turn * Math.PI) / 180, side = flip ? -x : x; return [at[0] + (north + side * Math.sin(a) + y * Math.cos(a)) / 111320, at[1] + (east + side * Math.cos(a) - y * Math.sin(a)) / flat]; };
  /** Taps a spot so many meters above the ground. */
  const tapOn = (spot, high) => page.evaluate(([[lat, lon], high]) => { const [a, b] = window.oelde.place.center, s = window.oelde.inFront((lon - b) * 111320 * Math.cos((a * Math.PI) / 180), (a - lat) * 111320, high); window.oelde.tap(s.x, s.y); }, [spot, high]);
  /** The same for a plot, and gives the title of what opens. */
  const tapAt = async (spot, high) => {
    await tapOn(spot, high);
    await page.waitForFunction(() => /^Grundstück/.test(document.querySelector("#title").textContent), null, { timeout: 20_000 }).catch(() => {});
    return page.textContent("#title");
  };
  page.on("request", (r) => { const [, name] = r.url().match(/\/((?:bauland|hammelmann)(?:-haeuser|-strassen)?|draft)-[^/]*\.js$/) ?? []; if (name) asked.push(name); });
  /** Waits for the streets with so many model houses, or with `null` until neither is there. */
  const stand = async (many) => {
    // A computer without a graphics card may need two minutes for all of them. So this gives up only when a while went by without one more.
    for (let last = null; ;) {
      if (await page.waitForFunction((n) => { const s = window.oelde.draftStatus(); return n === null ? !s : s?.houses === n && s.of === n && s.shown === 1; }, many, { timeout: 60_000 }).catch(() => null)) return;
      const now = JSON.stringify(await page.evaluate(() => window.oelde.draftStatus()));
      if (now === last) return void wrong.push(`The model houses stay at ${now} instead of ${many}`);
      last = now;
    }
  };
  const blades = () => page.evaluate(() => window.oelde.draftStatus().blades);
  const areas = (list, bars) => page.waitForFunction(([n, m]) => { const s = window.oelde.areaStatus(); return n ? s?.areas === n && s.bars.many === m && s.on === 1 : !s?.on; }, [list, bars], { timeout: 60_000 }).catch(async () => wrong.push(`The plots stay at ${JSON.stringify(await page.evaluate(() => window.oelde.areaStatus()))} instead of ${list}`));
  const find = async (text) => { await page.fill("#q", text); await page.waitForSelector("#hits li[id]"); await page.press("#q", "Enter"); };
  await page.goto(home);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  await wait(1500);
  expect(!asked.length, `The new quarter loads before anybody asks for it: ${asked}`);
  await page.fill("#q", "Grundstück 6"); await page.waitForSelector("#hits li[id]");
  expect(!asked.some((name) => /-/.test(name)), "The search already loads all model houses or streets");
  // Beside the panel of a small computer the map is higher than wide in a window that is wider than high.
  const size = page.viewportSize(); if (device === "computer") await page.setViewportSize({ width: 1024, height: 768 });
  await find("Bauplatz");
  await says("So könnte das neue Viertel aussehen", "After a search for a plot to build on");
  await stand(houses.length); await areas(plots.length + 1, 0);
  expect(new Set(asked).size === 5, `The files of the new quarters have other names now (${asked}), so nothing says any more that they load too early`); expect(!asked.some((name) => /^hammelmann-/.test(name)), `The houses of the other quarter load before anybody asks for them: ${asked}`);
  await says(`${free.length}`, "In the legend");
  expect(await page.evaluate(() => { const all = [...document.querySelectorAll("#page .swatches > *")]; return all.length === 6 && all.every((b) => b.scrollWidth <= b.offsetWidth); }), "The six colors don't fit beside each other");
  await wait(1500); await arrived(); await shot(`${device}-viertel`);
  expect(await blades() === 0, `${await blades()} blades of grass are drawn for someone who sees the whole quarter from above`);
  /** Whether the frame around a quarter shows as a whole, beside the panel or above the sheet. */
  const framed = async (quarter) => {
    const cut = await cutOff(await page.evaluate((ring) => { const [a, b] = window.oelde.place.center; return ring.map(([lat, lon]) => [(lon - b) * 111320 * Math.cos((a * Math.PI) / 180), (a - lat) * 111320, 1]); }, frameOf(quarter)));
    expect(!cut, `${cut} corners of the frame around the quarter at ${quarter.at} are out of view`);
  };
  await framed({ at, ...rest });
  await page.setViewportSize(size); await wait(600);
  // The green strip in the south lies in the frame and belongs to no plot, and the frame is no answer to a tap.
  await tapOn([at[0] - 98 / 111320, at[1] - 100 / flat], 0.1); await wait(600);
  expect((await page.textContent("#title")) === "Neubaugebiet", `A tap on the green strip of the new quarter opens ${await page.textContent("#title")}`);
  // Other walls stand in the same places. From far above only roofs show, so the view goes down to them.
  const goal = () => page.evaluate(() => window.oelde.gaze().goal), overview = await goal();
  await press("#page .swatches > :nth-child(4)"); await wait(300); await stand(houses.length); await arrived(); const low = await goal(); await wait(1500); await shot(`${device}-rot`);
  expect(overview.distance > 500 && low.distance < 300 && low.rise < 0.5, `Whoever picks a color looks from ${low.distance.toFixed(0)} m and with ${low.rise.toFixed(2)}, from where roofs hide the walls`);
  await named("Nächstes freies Grundstück");
  await page.waitForFunction(() => /^Grundstück \d+$/.test(document.querySelector("#title").textContent), null, { timeout: 30_000 });
  const nr = Number((await page.textContent("#title")).match(/\d+/)[0]); expect(free.some((p) => p.nr === nr), `Plot ${nr} isn't free, but the button leads there`);
  await says("€ je m²", "On the card of a free plot"); await says("Beispiel", "On the card of a plot with a model house"); await says("nicht verbindlich", "On the card of a plot"); await says("nachdem der Mutterboden weg ist", "On the card of a free plot");
  await arrived(); await wait(1500); await shot(`${device}-grundstueck`);
  // The plot stands where people see it, and a tap on its house means the plot too.
  await press("#back"); await says("So könnte das neue Viertel aussehen", "Back on the page of the quarter");
  const tapped = await tapAt(plots.find((p) => p.nr === nr).at, 2); expect(tapped === `Grundstück ${nr}`, `A tap on plot ${nr} opens ${tapped}`);
  await press("#back");
  // From low above the street, a tap on a roof still means the house under it and not the one behind.
  const steep = plots.find((p) => p.kind === "sattel" && p.nr !== nr);
  await page.evaluate((to) => window.oelde.setCamera(to), { at: steep.at, facing: steep.facing, distance: 60, rise: 0.3, lift: 2 }); await wait(1500);
  const roof = await tapAt(onHouse(steep.nr, ({ wide, deep }) => [wide / 2, deep / 2]), 7); expect(roof === `Grundstück ${steep.nr}`, `A tap on the roof of plot ${steep.nr} opens ${roof}`);
  await press("#back");
  const near = await goal(); await press("#page .swatches > :nth-child(2)"); await wait(300); expect((await goal()).distance === near.distance, "Another color moves the view of someone who sees the walls already");
  await page.evaluate((to) => window.oelde.setCamera(to), { at: steep.at, facing: 0, distance: 200, rise: 1.4, lift: 2 }); await press("#page .swatches > :nth-child(3)"); await wait(300); expect((await goal()).rise < 0.9, "Someone who looks at roofs from straight above picks a color and still sees only roofs");
  await named("Baufelder"); await says("Jeder Kasten zeigt", "With the room for houses"); await stand(0); await areas(plots.length * 2 + 1, plots.length);
  await wait(1500); await shot(`${device}-baufelder`);
  await begins("Häuser mit Satteldach");
  await says("35 bis 40 Grad", "On the page with the rules of a zone"); await shot(`${device}-regeln`); await press("#back");
  await begins("Für alle Grundstücke");
  await says("Merkblatt der Stadt", "On the page with the rules for every plot"); await says("drückendes Wasser", "On the page with the rules for every plot"); await shot(`${device}-alle`); await press("#back");
  // A second line of the title would touch the handle of the sheet.
  const titles = async ({ zones }) => { for (const name of new Set(["Für alle Grundstücke", ...zones.map((z) => ZONES[z].name)])) { await begins(name); expect(await page.evaluate(() => document.querySelector("#title").offsetHeight <= 44), `The title of the rules under "${name}" takes two lines`); await press("#back"); } };
  await titles(QUARTERS.weitkamp);
  // The list leads to the other quarter, in whichever of the two views people are.
  await page.selectOption("#page .picks select", { label: QUARTERS.hammelmann.short }); await areas(others.plots.length * 2 + 1, others.plots.length); await stand(0); await titles(QUARTERS.hammelmann);
  await arrived(); await wait(1500); await framed(other); await shot(`${device}-hammelmann-baufelder`);
  // The search leads back from there, and the list follows. Here no houses have to be built each time.
  const shows = () => page.evaluate(() => document.querySelector("#page .picks select").selectedOptions[0].text), room = ({ plots }) => areas(plots.length * 2 + 1, plots.length);
  await find("Grundstück 626"); await room({ plots }); await press("#back"); expect(await shows() === QUARTERS.weitkamp.short, "The list names the other quarter after a search");
  await find("Hammelmann"); await room(others); await says("Jeder Kasten zeigt", "After a search for the other quarter"); expect(await shows() === QUARTERS.hammelmann.short, "The list stays at the first quarter after a search for the other");
  await named("Musterhäuser"); await stand(others.houses.length); await says("Gebaut wird dort seit 2026", "On the page of the other quarter");
  expect(await page.evaluate(() => { const [select, ...buttons] = document.querySelectorAll("#page .picks :is(select, button)"), pen = document.createElement("canvas").getContext("2d"), { font, paddingLeft, paddingRight } = getComputedStyle(select); pen.font = font; return pen.measureText(select.selectedOptions[0].text).width <= select.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight) && buttons.every((b) => b.scrollWidth <= b.offsetWidth && b.offsetTop === buttons[0].offsetTop); }), "The name of the quarter is cut off, or the buttons don't fit beside each other");
  await wait(1500); await shot(`${device}-hammelmann`);
  const corner = others.plots.find((p) => p.kind === "ecke"), opened = await tapAt(corner.at, 0.5); expect(opened === `Grundstück ${corner.nr}`, `A tap on the corner of the other quarter opens ${opened}`);
  await press("#back"); await named("Nächstes Grundstück"); await page.waitForFunction(() => /^Grundstück \d+$/.test(document.querySelector("#title").textContent), null, { timeout: 30_000 }); await says("Alpha 1984", "On the card of a plot that the town doesn't sell"); await arrived(); await wait(1500); await shot(`${device}-hammelmann-grundstueck`);
  // Whoever sets out there starts beside its houses too, and the light of its frame goes out.
  await press("#close"); await arrived(); await press("#go"); await onFoot(); await areas(others.plots.length, 0);
  const [a1, b1] = await page.evaluate(() => window.oelde.place.center), start = await walker(), beside = Math.min(...others.plots.map(({ walk: [lat, lon] }) => Math.hypot((lon - b1) * 111320 * Math.cos((a1 * Math.PI) / 180) - start.x, (a1 - lat) * 111320 - start.z)));
  expect(beside < 5, `Whoever sets out in the other quarter starts ${beside.toFixed(0)} m from the nearest plot`);
  await page.waitForFunction(() => window.oelde.draftStatus().blades > 5000, null, { timeout: 60_000 }).catch(async () => wrong.push(`Only ${await blades()} blades of grass grow around someone who walks in the other quarter`));
  await wait(1500); await shot(`${device}-hammelmann-fuss`); await press("#away"); await areas(others.plots.length + 1, 0);
  await find("Grundstück 626"); await stand(houses.length); await says("Zur Alten Eiche", "After a search for a plot"); expect(new Date(day) < new Date(), "The list of free plots is from tomorrow");
  // Someone who walks stops at the wall of a model house, although the map knows nothing of it. The houses come while the figure is still loading, as for whoever sets out at once.
  await press("#close"); await arrived();
  const door = onHouse(626, ({ door }) => [door, 0]), before = onHouse(626, ({ door }) => [door, -7]);
  await page.evaluate((to) => window.oelde.setCamera(to), { at: before, facing: plots.find((p) => p.nr === 626).facing, distance: 60, rise: 0.6, lift: 2 }); await wait(1500);
  await page.evaluate(() => window.oelde.draft({ plan: null })); await stand(null);
  await press("#go"); await page.evaluate((plan) => { void window.oelde.draft({ plan }); }, draftOf(read("bauland-strassen"), built)); await onFoot(); await stand(houses.length); await wait(3000);
  // Blades of grass grow around whoever stands in a garden.
  await page.waitForFunction(() => window.oelde.draftStatus().blades > 5000, null, { timeout: 60_000 }).catch(async () => wrong.push(`Only ${await blades()} blades of grass grow around someone who walks between the gardens`));
  // The light of the frame would shine through the walls.
  await areas(plots.length, 0);
  const [a0, b0] = await page.evaluate(() => window.oelde.place.center), metersOf = ([lat, lon]) => [(lon - b0) * 111320 * Math.cos((a0 * Math.PI) / 180), (a0 - lat) * 111320], [doorX, doorZ] = metersOf(door), away = ({ x, z }) => Math.hypot(x - doorX, z - doorZ), first = away(await walker());
  expect(first < 12, `Whoever sets out in the new quarter starts ${first.toFixed(0)} m from the door of the house in the middle of the map`);
  // From the path to the door straight toward it, until something stops them. Whoever comes from the side slides along the wall and past the house. A slow computer needs its time for that.
  await page.evaluate(([x, z]) => window.oelde.walker().go(x, z, true), metersOf(onHouse(626, ({ door }) => [door, -6]))); await wait(1000);
  await page.evaluate(([x, z]) => { const w = window.oelde.walker(), off = Math.atan2(w.at.x - x, w.at.z - z) - w.facing(); w.look(-Math.atan2(Math.sin(off), Math.cos(off)) / 0.005, 0); }, [doorX, doorZ]);
  await page.waitForFunction(([x, z]) => { const w = window.oelde.walker(); return Math.cos(Math.atan2(w.at.x - x, w.at.z - z) - w.facing()) > 0.999; }, [doorX, doorZ], { timeout: 60_000 }).catch(() => wrong.push("Whoever stands on the path to the door doesn't turn toward it"));
  await page.evaluate(() => { window.oelde.walker().push(0, 0.9); window.steps = []; });
  // Counted in pictures and not in seconds, because a slow computer may need seconds for each.
  await page.waitForFunction(() => { const { x, z } = window.oelde.walker().at, before = window.steps[window.steps.length - 12]; window.steps.push({ x, z }); return before && Math.hypot(x - before.x, z - before.z) < 0.02; }, null, { timeout: 300_000, polling: "raf" });
  await page.evaluate(() => window.oelde.walker().push(0, 0)); await wait(1000);
  const last = away(await walker()); expect(last < 3, `Someone who walks to the door of a model house stops ${last.toFixed(1)} m before it, or behind it`);
  await shot(`${device}-fuss`);
  await press("#away"); await areas(plots.length + 1, 0);
  // On a phone the middle of the first view lies on a field south of the quarter, because the sheet covers it. Whoever sets out there wants to see the houses too.
  await page.evaluate(({ at, angle, distance, rise }) => window.oelde.setCamera({ at, facing: (-angle * 180) / Math.PI, distance, rise }), overview); await wait(1500);
  await press("#go"); await onFoot();
  const from = await walker(), off = Math.min(...plots.map((p) => { const [x, z] = metersOf(p.walk); return Math.hypot(x - from.x, z - from.z); }));
  expect(off < 12, `Whoever sets out while the whole new quarter shows starts ${off.toFixed(0)} m from the nearest plot`);
  await shot(`${device}-los`);
  await finish();
}

if (what === "pegel") {
  const device = process.env.GERAET ?? "handy", id = "arena", gauge = GAUGES[id], full = (cm) => `${percentOf(cm, gauge.full)} %`, sign = signOf(gauge), { device: name } = DEVICES[id], HOUR = 3_600_000, asked = [], signs = () => page.evaluate(() => window.oelde.pillarStatus()?.all ?? null);
  page.on("request", (r) => { if (/\/(live\/pegel|instruments-[^/]*\.js)$/.test(r.url())) asked.push(r.url()); });
  // First everything is real: a message goes through the program that keeps them, and the page reads it from the same database.
  const SECRET = "nur-zum-Ausprobieren-Sammler", send = (level) => collect(new Request("https://example.org/", { method: "POST", headers: { Authorization: collectorKey(SECRET) }, body: JSON.stringify({ end_device_ids: { device_id: name }, uplink_message: { f_port: 2, decoded_payload: { Water_deep_cm: level } } }) }), { ...server.env, SAMMLER_PASSWORT: SECRET });
  expect((await (await send(43)).json()).taken, "The message of the sensor isn't taken");
  // The answer stays as it is, but the page asks again soon instead of after some minutes.
  await page.route("**/live/pegel", async (r) => { const answer = await r.fetch(); await r.fulfill({ json: { ...(await answer.json()), next: 1 } }); });
  await page.goto(home);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  await wait(1500);
  expect(!asked.length, `The gauge loads before anybody asks for it: ${asked}`);
  // The button puts signs over the map that show from far away, without a theme.
  const signed = (there, during) => page.waitForFunction(([id, on]) => window.oelde.readings().includes(id) === on, [id, there], { timeout: 30_000 }).catch(() => wrong.push(`${during}, the sign of the sensor is ${there ? "not " : ""}on the map`)), signText = () => page.evaluate((name) => [...document.querySelectorAll("#city button")].find((b) => b.getAttribute("aria-label")?.startsWith(name))?.textContent, gauge.name);
  if (await page.evaluate(() => Boolean(document.querySelector("#look").getClientRects().length))) await press("#look");
  // Where no place is in the picture, all of them wait at the edge.
  await page.evaluate(() => window.oelde.setCamera({ at: [51.8256, 8.12], facing: 270, distance: 300, rise: 0.8, lift: 0 })); await arrived();
  await press("#sensors");
  await page.waitForFunction((n) => window.oelde.readings().length === n, Object.keys(GAUGES).length, { timeout: 30_000 }).catch(async () => wrong.push(`Beside the places only ${await page.evaluate(() => window.oelde.readings())} show`));
  await shot(`${device}-rand`);
  await page.waitForFunction((said) => [...document.querySelectorAll("#city button")].some((b) => b.textContent.startsWith(said)), `${gauge.short} ${full(43)}`, { timeout: 30_000 }).catch(async () => wrong.push(`The sign of the sensor says ${await signText()} instead of ${gauge.short} ${full(43)}`));
  expect((await page.getAttribute("#sensors", "aria-pressed")) === "true", "The button doesn't say that it is on");
  await wait(1500);
  await shot(`${device}-schalter`);
  const lookFrom = async (distance, rise) => { await page.evaluate(([at, distance, rise]) => window.oelde.setCamera({ at, facing: 0, distance, rise, lift: 0 }), [sign.at, distance, rise]); await arrived(); await wait(1500); };
  await lookFrom(5000, 0.6);
  await signed(true, "From 5 km away");
  await shot(`${device}-fern`);
  if (await page.evaluate(() => document.querySelector("#tools").classList.contains("open"))) await press("#look");
  // A tap on it opens its card, and the card leads there.
  // A page that covers the whole map also hides the signs, and then a tap would mean the house below.
  const tapSign = async () => { await signed(true, "Before a tap on it"); await page.evaluate((name) => { const map = document.querySelector("#city").getBoundingClientRect(), b = [...document.querySelectorAll("#city button")].find((b) => b.getAttribute("aria-label")?.startsWith(name)).getBoundingClientRect(); window.oelde.tap((((b.left + b.right) / 2 - map.left) / map.width) * 2 - 1, 1 - (((b.top + b.bottom) / 2 - map.top) / map.height) * 2); }, gauge.name); };
  await tapSign();
  await says("Niedrigster", "After a tap on the sign from far away");
  await wait(1500);
  // None of the signs may lie below the card, also on a slow device, where it comes up late.
  const hides = await page.evaluate(() => { const card = document.querySelector("#sheet").getBoundingClientRect(); return [...document.querySelectorAll("#city button[aria-label]")].filter((b) => { const r = b.getBoundingClientRect(); return b.style.visibility === "visible" && r.bottom > card.top && r.top < card.bottom && r.right > card.left && r.left < card.right; }).map((b) => b.getAttribute("aria-label")); });
  expect(!hides.length, `The card covers ${hides}`);
  await shot(`${device}-fern-karte`);
  await named("Heranzoomen");
  await page.waitForFunction(() => window.oelde.gaze().goal.distance < 40, null, { timeout: 30_000 }).catch(() => wrong.push("The card of the sensor doesn't lead there"));
  // Beside one sensor, the signs of all others make room for what is written there.
  await page.waitForFunction(([name, others]) => { const all = [...document.querySelectorAll("#city button[aria-label]")].filter((b) => b.style.visibility === "visible" && !b.getAttribute("aria-label").startsWith(name)); return all.length === others && all.every((b) => b.offsetWidth < 40); }, [gauge.name, Object.keys(GAUGES).length - 1], { timeout: 30_000 }).catch(() => wrong.push("Beside a sensor, the signs of others still show their numbers"));
  // Without the theme and the button, nothing would keep the card up to date, so it closes.
  await page.evaluate(() => document.querySelector("#chips [aria-label='Sensoren ausschalten']")?.click());
  // On a phone, whoever leaves from the page of the theme is back at the list of all themes. It covers the whole map, and no sign shows there.
  await page.evaluate(() => { if (document.body.classList.contains("reads")) document.querySelector("#t-themen").click(); }); await lookFrom(2000, 0.6);
  await tapSign(); await says("Niedrigster", "After a tap without the theme");
  await page.evaluate(() => document.querySelector("#sensors").click());
  await signed(false, "After the button was pressed again");
  // A sheet that was put away keeps its last words out of sight, so only an open one counts.
  expect(!(await page.evaluate(() => /Niedrigster/.test(document.querySelector("#sheet:not([hidden]) #page")?.innerText ?? ""))), "The card of the sensor stays open although nothing updates it any more");
  await theme("Sensoren");
  await says(full(43), "After the first message");
  expect(!/Beispiel/.test(await words()), "A real value is called an example");
  await says("Mit freundlicher Genehmigung der Stadt Oelde", "Under real values");
  expect((await page.evaluate(() => document.querySelectorAll("#page .curve").length)) === 1, "The page has no line for the last day");
  // From here on the answers are made up: a whole day, an old one, an empty one and none.
  let data = null;
  await page.route("**/live/pegel", (r) => r.fulfill({ json: { at: Date.now(), now: Date.now(), next: 1, keep: data ? 900 : 0, failed: !data, data } }));
  data = exampleAt(Date.now());
  const last = full(data[id].at(-1)[1]);
  await says(last, "With a whole day");
  await says("In den letzten 24 Stunden", "With a whole day");
  expect((await signs())?.length === Object.keys(GAUGES).length, `The map has ${(await signs())?.length ?? "no"} devices instead of one for each gauge`);
  // The theme puts up the small signs too, so its button is on, and it takes them off and brings them back.
  expect((await page.getAttribute("#sensors", "aria-pressed")) === "true", "The theme shows the signs, but their button is off");
  for (const on of [false, true]) {
    await page.evaluate(() => document.querySelector("#sensors").click());
    await signed(on, `With the theme and the button ${on ? "on" : "off"}`);
    expect((await page.getAttribute("#sensors", "aria-pressed")) === String(on), `With the theme, the button for the signs isn't ${on ? "on" : "off"}`);
  }
  // The list leads to a place with rain and wind, and back.
  const open = (kind) => page.evaluate((name) => [...document.querySelectorAll("#page .items button")].find((b) => b.textContent.includes(name)).click(), Object.values(GAUGES).find((g) => g.kind === kind).name);
  await open("stream");
  await says("Amtliche Pegel und Warnungen", "The card of the water that can rise");
  expect(await page.evaluate(() => [...document.querySelectorAll("#page a")].some((a) => a.hostname === "www.hochwasserportal.nrw")), "The link to the official gauges is missing");
  await shot(`${device}-teich`);
  await press("#back");
  await says(last, "After the way back from the pond");
  // Over the map the sign of a station is short, and an arrow says that there is more. The mouse shows it, and a sign with only one number has no arrow.
  if (device === "computer") {
    await page.evaluate((at) => window.oelde.setCamera({ at, facing: 0, distance: 1500, rise: 0.8, lift: 0 }), Object.values(GAUGES).find((g) => g.kind === "weather").at); await arrived(); await wait(1500);
    const chip = () => page.evaluate((name) => { const b = [...document.querySelectorAll("#city button[aria-label]")].find((b) => b.getAttribute("aria-label").startsWith(name)), r = b.getBoundingClientRect(); return { x: r.left + 20, y: r.top + r.height / 2, wide: r.width, says: b.innerText }; }, Object.values(GAUGES).find((g) => g.kind === "weather").name);
    const measure = () => page.evaluate((name) => { const b = [...document.querySelectorAll("#city button[aria-label]")].find((b) => b.getAttribute("aria-label").startsWith(name)); window.widths = []; const look = () => { window.widths.push(b.getBoundingClientRect().width); requestAnimationFrame(look); }; look(); }, Object.values(GAUGES).find((g) => g.kind === "weather").name);
    const short = await chip(), until = (long) => page.waitForFunction(([w, long]) => { const now = window.widths.at(-1); return (long ? now > w + 80 : Math.abs(now - w) < 2) && window.widths.at(-4) === now; }, [short.wide, long], { timeout: 30_000 }).catch(() => wrong.push(`The sign ${long ? "doesn't grow under" : "stays long without"} the mouse`));
    await measure(); await page.mouse.move(short.x, short.y); await until(true); const long = await chip(); await shot(`${device}-maus`); await page.mouse.move(short.x, short.y + 150); await until(false); const again = await chip();
    // This check asks for less motion, as some people do on their device. Then the sign doesn't grow softly.
    expect(await page.evaluate(([a, b]) => !window.widths.some((w) => w > a + 10 && w < b - 10), [short.wide, long.wide]), "The sign moves although the device asks for less motion");
    expect(!/km\/h/.test(short.says) && /°C[^]*mm\/h[^]*km\/h/.test(long.says) && long.wide > short.wide + 80 && Math.abs(again.wide - short.wide) < 2, `Under the mouse the sign says ${JSON.stringify([short, long, again])}`);
  }
  await open("weather");
  // The cups turn in the wind, and the vane points into it. This check asks for less motion, so the cups hold still here.
  const mast = await page.evaluate((id) => window.oelde.pillarStatus().all.find((it) => it.id === id), Object.entries(GAUGES).find(([, g]) => g.kind === "weather")[0]);
  expect(Number.isFinite(mast?.cups) && Number.isFinite(mast?.vane) && Math.abs(mast.vane) > 0.001, `The weather mast has no wind: ${JSON.stringify(mast)}`);
  // Each number of a station can be chosen, and then its last day shows below them.
  for (const said of ["letzte Stunde", "aus ", "Luftfeuchte", "°C in 24 Stunden"]) await says(said, "The card of the weather");
  const small = device === "handy" && (await page.evaluate(() => document.querySelector("#sheet").classList.contains("low")));
  const look = async (name, said) => { await page.evaluate((name) => [...document.querySelectorAll("#page .values button")].find((b) => b.textContent.startsWith(name)).click(), name); await says(said, `After a tap on ${name}`); expect((await page.evaluate(() => [...document.querySelectorAll("#page .values [aria-pressed=true]")].map((b) => b.querySelector("span").textContent).join())) === name, `${name} isn't the one that is chosen`); };
  await look("Wind", "stärkste des Tages"); if (small) await page.waitForFunction(() => !document.querySelector("#sheet").classList.contains("low"), null, { timeout: 10_000 }).catch(() => wrong.push("The low sheet hides the line of what people chose")); await shot(`${device}-wind`); await look("Luftdruck", "auf dieser Höhe"); await look("Regen", "in 24 Stunden"); await shot(`${device}-regen`); await look("Temperatur", "°C in 24 Stunden");
  // Every number fits into its tile with the unit, also where the sheet is narrow.
  const was = page.viewportSize();
  for (const [width, height] of [[320, 568], [844, 390], [was.width, was.height]]) {
    await page.setViewportSize({ width, height }); await wait(1000);
    const cut = await page.evaluate(() => [...document.querySelectorAll("#page .values button")].filter((b) => b.scrollWidth > b.clientWidth).map((b) => b.textContent));
    expect(!cut.length, `At ${width} × ${height} these don't fit: ${cut}`);
  }
  await shot(`${device}-wetter`);
  await press("#back");
  await says(last, "After the way back");
  await calm();
  await shot(device);
  // A finger on the line tells the value of another time.
  const reads = (test, during) => page.waitForFunction(([t, big]) => (document.querySelector("#page .curve strong").textContent === big) === t, [test, last], { timeout: 15_000 }).catch(async () => wrong.push(`${during} the page says ${JSON.stringify(await page.textContent("#page .curve figcaption"))}`));
  // An answer comes every second here, much more often than on the real page, and one that arrives right then draws the line anew under the mouse.
  // So what counts is that it was there once, and not that it still is a moment later.
  let there = last;
  for (let i = 0; i < 20 && there === last; i++) { await page.locator("#page .curve svg").hover({ position: { x: 150 + i, y: 40 } }); there = await page.textContent("#page .curve strong"); }
  expect(there !== last, `In the middle of the line the page still says ${there}`);
  await shot(`${device}-linie`);
  await page.mouse.move(5, 5);
  await reads(true, "Beside the line");
  await named("Zum Sensor");
  await says("Niedrigster", "On the card"); await says(`rund ${readingOf(id, data, Date.now()).liters.toLocaleString("de-DE")} Liter`, "On the card");
  await arrived();
  await calm();
  await shot(`${device}-karte`);
  // The sign is in sight, as far as it can be behind itself, and free of the search and the card.
  const seen = await page.evaluate(() => { const { x, z, tall } = window.oelde.pillarStatus().all[0], box = (s) => document.querySelector(s).getBoundingClientRect(), map = box("#city"), at = (h) => { const spot = window.oelde.inFront(x, z, h); return { ...spot, y: map.top + (0.5 - spot.y / 2) * map.height }; }; return { head: at(tall), foot: at(0), free: [box("#chips").bottom, innerWidth < 900 ? box("#sheet").top : innerHeight] }; });
  expect(Math.max(seen.head.hidden, seen.foot.hidden) < 1.5 && seen.head.y > seen.free[0] && seen.foot.y < seen.free[1], `The sign isn't in sight: ${JSON.stringify(seen)}`);
  await press("#back");
  await page.evaluate(() => { const { x, z, tall } = window.oelde.pillarStatus().all[0], spot = window.oelde.inFront(x, z, tall * 0.7); window.oelde.tap(spot.x, spot.y); });
  await says("Niedrigster", "After a tap on the sign");
  // From beside one sensor, the card of another leads there.
  expect(!/Heranzoomen|Zum Sensor/.test(await words()), "Beside a sensor its card still wants to lead there");
  const other = Object.values(GAUGES).find((g) => g.kind === "stream");
  await page.evaluate((name) => { const map = document.querySelector("#city").getBoundingClientRect(), b = [...document.querySelectorAll("#city button")].find((b) => b.getAttribute("aria-label")?.startsWith(name)).getBoundingClientRect(); window.oelde.tap((((b.left + b.right) / 2 - map.left) / map.width) * 2 - 1, 1 - (((b.top + b.bottom) / 2 - map.top) / map.height) * 2); }, other.name);
  await says("Amtliche Pegel und Warnungen", "After a tap on the mark of another sensor");
  await named("Zum Sensor");
  await page.waitForFunction(([lat, lon]) => { const { at, distance } = window.oelde.gaze().goal; return Math.hypot(at[0] - lat, at[1] - lon) < 0.0001 && distance < 40; }, other.at, { timeout: 30_000 }).catch(() => wrong.push("The card of another sensor doesn't lead there"));
  await page.waitForFunction(() => !/Heranzoomen|Zum Sensor/.test(document.querySelector("#page").innerText), null, { timeout: 15_000 }).catch(() => wrong.push("After the way to another sensor its card still wants to lead there"));
  await arrived(); await press("#back"); await named("Zum Sensor"); await arrived();
  data = exampleAt(Date.now() - 5 * HOUR);
  await says(`${new Date(data[id].at(-1)[0]).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" })} Uhr`, "With a value of five hours ago");
  expect(!/Kein aktueller Wert/.test(await words()), "A value of five hours ago doesn't count any more");
  data = exampleAt(Date.now() - 13 * HOUR);
  await says("Kein aktueller Wert", "With an old value");
  await shot(`${device}-alt`);
  // A probe that lies dry can't measure, so the number from before no longer holds.
  data = exampleAt(Date.now());
  await says("Liter", "After a new value");
  data = { [id]: [...exampleAt(Date.now() - 600_000)[id], [Date.now(), null]] };
  await says("Kein aktueller Wert", "While the sensor can't measure");
  // Later the line has a gap there, and the page says so.
  data = { [id]: exampleAt(Date.now())[id].map(([t, n], i) => [t, i > 70 && i < 78 ? null : n]) };
  await page.waitForFunction(() => document.querySelector("#page .curve path").getAttribute("d").match(/M/g).length === 2, null, { timeout: 60_000 }).catch(() => wrong.push("The line goes on where nobody knows the height"));
  await says("Zeitweise konnte der Sensor nichts messen", "After a time without a value");
  await shot(`${device}-luecke`);
  data = { [id]: [] };
  // A draft (`bauen.mjs --ausblick`) fills the gap with made-up numbers, and then it has to say so.
  const EMPTY = "Noch kein Messwert.", EXAMPLE = "Beispielwerte, nicht gemessen.";
  await page.waitForFunction((all) => all.some((t) => document.querySelector("#sheet").innerText.includes(t)), [EMPTY, EXAMPLE], { timeout: 60_000 }).catch(async () => wrong.push(`Without a value the page says ${JSON.stringify(await words())}`));
  const draft = (await words()).includes(EXAMPLE);
  console.log(draft ? "This is a draft with made-up numbers." : "This page shows no made-up numbers.");
  await shot(`${device}-leer`);
  data = null;
  await says(draft ? EXAMPLE : "Die Messwerte lassen sich gerade nicht abrufen.", "Without an answer");
  data = exampleAt(Date.now());
  await says("Niedrigster", "After the next answer");
  await press("#back");
  await page.evaluate(([at, facing]) => window.oelde.setCamera({ at, facing, distance: 60, rise: 0.8, lift: 0 }), [sign.at, (sign.facing + 180) % 360]);
  await arrived();
  await press("#go");
  await onFoot();
  await wait(4000);
  await shot(`${device}-zu-fuss`);
  await press("#away");
  // The button was pressed above, so it keeps the signs beyond the theme until it is pressed again.
  await press("#chips [aria-label='Sensoren ausschalten']");
  await signed(true, "After the theme, with the button on");
  await page.evaluate(() => document.querySelector("#sensors").click());
  await wait(1500);
  const count = asked.length;
  await wait(4000);
  expect(!(await signs())?.length && asked.length === count, "The sign stays or the page still asks after the theme is off");
  await finish();
}
if (what === "klima") {
  const { first, last } = JSON.parse(readFileSync(join(root, "eigene-seite/klima.json"), "utf8")), device = process.env.GERAET ?? "handy", asked = [], ring = () => page.evaluate(() => window.oelde.pillarStatus());
  page.on("request", (r) => { if (/\/(klima|pillars)-[^/]*\.js$/.test(r.url())) asked.push(r.url().match(/(klima|pillars)-/)[1]); });
  /** The name over the marked pillar, if people can see it. */
  const label = () => page.evaluate(() => [...document.querySelectorAll("#city span")].find((s) => / · [\d,]+ Grad$/.test(s.textContent) && s.style.visibility !== "hidden")?.textContent ?? null);
  /** How many pixels a month on a pillar takes on the screen from its bottom to its top. Its letters fill at least half of that. */
  const monthOn = (year) => page.evaluate((id) => { const { x, z, tall } = window.oelde.pillarStatus().all.find((p) => p.id === id), [low, high] = [0.7, 0.7 + (tall - 0.7) / 12].map((h) => window.oelde.inFront(x, z, h).y); return Math.round(((high - low) / 2) * document.querySelector("#city").clientHeight); }, year);
  await page.goto(home);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  await wait(1500);
  expect(!asked.length, `The climate loads before anybody asks for it: ${asked}`);
  await theme("Klima seit 1881");
  await says(`Zur Stele von ${last}`, "At first");
  expect(asked.includes("klima") && asked.includes("pillars"), `The files of the climate have other names now (${asked}), so nothing says any more that they load too early`);
  await calm();
  const above = (await page.evaluate(() => window.oelde.gaze())).goal;
  await shot(device);
  const all = await ring();
  expect(all?.all.length === last - first + 1 && all.risen === 1 && all.marked === String(last), `The pillars don't stand: ${JSON.stringify({ ...all, all: all?.all.length })}`);
  expect((await label())?.startsWith(`${last} · `), `Over the last pillar stands ${await label()}`);
  // Whoever pulls the slider keeps it under the finger, and the pillar of the year stands out.
  expect(await pull(1940 - 1881), "The slider changes while someone pulls it");
  await says("1940 war 1,1 Grad kälter als das Mittel von 1881 bis 1910", "In the coldest year");
  await wait(1000);
  expect((await ring()).marked === "1940" && (await label()) === "1940 · 7,6 Grad", `The slider marks ${(await ring()).marked}, and over it stands ${await label()}`);
  await shot(`${device}-1940`);
  // Whoever looks at a pillar sees all of it, and the name over it, between the search and the card. The tallest one needs the most room.
  const stele = async (year, ...lines) => {
    await named(`Zur Stele von ${year}`);
    for (const line of lines) await says(line, `On the card of ${year}`);
    await calm();
    await shot(`${device}-stele-${year}`);
    const seen = await page.evaluate((id) => {
      const box = (s) => document.querySelector(s).getBoundingClientRect(), tag = [...document.querySelectorAll("#city span")].find((s) => / · [\d,]+ Grad$/.test(s.textContent)).getBoundingClientRect(), { x, z } = window.oelde.pillarStatus().all.find((p) => p.id === id), map = box("#city");
      return { tag: [tag.top, tag.bottom], foot: map.top + (0.5 - window.oelde.inFront(x, z, 0).y / 2) * map.height, free: [box("#chips").bottom, innerWidth < 900 ? box("#sheet").top : innerHeight], months: document.querySelectorAll("#page .swings li").length };
    }, year);
    const room = await monthOn(year);
    expect(room >= 11, `A month on the pillar of ${year} is only ${room} pixels tall, too little to read it`);
    expect(seen.months === 12 && seen.tag[0] >= seen.free[0] && seen.tag[1] < seen.foot && seen.foot < seen.free[1], `The pillar of ${year} isn't in the free part of the map: ${JSON.stringify(seen)}`);
  };
  await pull(2024 - 1881);
  await stele("2024", "Platz 1 der wärmsten Jahre.");
  await press("#back");
  await pull(1940 - 1881);
  await stele("1940", "Platz 1 der kältesten Jahre.", "Kein Januar seit 1881 war kälter: −7,9 Grad, üblich sind 1,2.");
  // A tap on another pillar takes the slider along.
  const near = await page.evaluate(() => { const { x, z, tall } = window.oelde.pillarStatus().all.find((p) => p.id === "1943"); return window.oelde.inFront(x, z, tall * 0.7); });
  expect(near.hidden < 1, `The pillar of 1943 is ${near.hidden} m behind something`);
  await page.evaluate(({ x, y }) => window.oelde.tap(x, y), near);
  await says("1943 · ", "After a tap on the pillar of 1943");
  expect(/Klima 1943/.test(await page.textContent("#chips")), `After a tap on the pillar of 1943, the button below the search says ${await page.textContent("#chips")}`);
  await press("#back");
  await says("Zur Stele von 1943", "Back from the card");
  await press("#go");
  await onFoot();
  // The words that say how to walk leave the year free, which stands below the months.
  const words = await page.evaluate(() => { const { x, z } = window.oelde.pillarStatus().all.find((p) => p.id === "1943"), map = document.querySelector("#city").getBoundingClientRect(), hint = document.querySelector("#hint"); return { said: hint.textContent, ends: hint.getBoundingClientRect().bottom, starts: hint.getBoundingClientRect().top, year: [0.7, 0].map((h) => map.top + (0.5 - window.oelde.inFront(x, z, h).y / 2) * map.height) }; });
  expect(words.said && (words.ends <= words.year[0] || words.starts >= words.year[1]), `The words lie over the year on the pillar: ${JSON.stringify(words)}`);
  await shot(`${device}-hinweis`);
  await wait(6000);
  expect((await ring())?.marked === "1943", `When someone walks, ${(await ring())?.marked ?? "no pillar"} stands out instead of 1943`);
  // They start right before it and can read it, and nobody stands in the way. Whoever turns to the side reads another one.
  expect((await monthOn("1943")) >= 30, `On foot, a month on the chosen pillar is only ${await monthOn("1943")} pixels tall`);
  await shot(`${device}-zu-fuss`);
  await press("#pad [data-way=right]");
  await wait(2500);
  const { marked: aside } = await ring();
  expect(Number(aside) < 1943, `Whoever turns to the right still reads ${aside}`);
  await press("#away");
  expect((await page.textContent("#chips")).includes(`Klima ${aside}`), `After reading ${aside} on foot, the button below the search says ${await page.textContent("#chips")}`);
  await page.evaluate(() => document.querySelector("#chips [aria-label='Klima seit 1881 ausschalten']").click());
  await wait(1500);
  expect(!(await ring()) && !(await label()), "The pillars or the year over them stay after the theme is off");
  // A link that names only the theme leads to the pillars, as the menu does.
  await page.evaluate(() => { location.hash = "thema=klima"; });
  await page.waitForFunction(() => window.oelde.pillarStatus()?.risen === 1, null, { timeout: 60_000 }).catch(() => wrong.push("The link to the climate shows no pillars"));
  const far = await page.evaluate(([lat, lon]) => { const { goal } = window.oelde.gaze(); return [Math.hypot((goal.at[0] - lat) * 111320, (goal.at[1] - lon) * 68800), goal.distance]; }, above.at);
  expect(far[0] < 15 && Math.abs(far[1] / above.distance - 1) < 0.2, `The link to the climate shows something else than the menu does: ${far.map(Math.round)} m instead of 0,${Math.round(above.distance)}`);
  await finish();
}

if (what === "muell") {
  const device = process.env.GERAET ?? "handy", asked = [], status = () => page.evaluate(() => window.oelde.roundStatus());
  page.on("request", (r) => { if (/\/(muell|muell-fahrten|rounds)-[^/]*\.js$/.test(r.url())) asked.push(r.url().match(/\/(muell-fahrten|muell|rounds)-/)[1]); });
  /** Waits until the tours are as `test` wants them. It runs in the page. */
  const until = (test, during, given) => page.waitForFunction(test, given, { timeout: 90_000, polling: 200 }).catch(async () => wrong.push(`${during}, the tours are at ${JSON.stringify(await status())}`));
  await page.goto(home);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  await wait(1500);
  expect(!asked.length, `The tours load before anybody asks for them: ${asked}`);
  // Whoever only looks for a street gets its dates without the tours.
  await page.fill("#q", "Müllabfuhr Bultstraße");
  await page.waitForSelector("#hits li", { timeout: 30_000 });
  expect(asked.includes("muell") && !asked.includes("muell-fahrten"), `The search loads ${asked}`);
  await page.evaluate(() => document.querySelector("#hits li").click());
  await until(() => window.oelde.roundStatus()?.carts[0]?.district === 0, "After a street of district 1 was chosen");
  await page.waitForFunction(() => /Bezirk 1 ·[^]*Restmüll[^]*Verbindlich/.test(document.querySelector("#sheet:not([hidden])")?.innerText), null, { timeout: 30_000 }).catch(async () => wrong.push(`The card of a street says ${JSON.stringify(await words())}`));
  expect(asked.includes("muell-fahrten") && asked.includes("rounds"), `The files of the tours have other names now (${asked}), so nothing says any more that they load too early`);
  await wait(3500);
  await shot(`${device}-strasse`);
  await named("Hier mitfahren");
  await until(() => { const now = window.oelde.roundStatus(); return now?.playing && now.pace === 1; }, "During a ride");
  await wait(4000);
  const off = await page.evaluate(() => { const { at } = window.oelde.gaze().goal, cart = window.oelde.roundStatus().carts[0].at; return Math.hypot((at[0] - cart[0]) * 111320, (at[1] - cart[1]) * 68800); });
  expect(off < 6, `The view is ${off.toFixed(0)} m away from the cart that it rides with`);
  expect(device !== "handy" || !(await words()), "On a phone the sheet lies over the ride");
  await shot(`${device}-mitfahrt`);
  // Two bins later, the crew is at work behind the cart. The tour goes on by itself too slowly for this without a graphics card.
  const before = (await status()).carts[0].emptied;
  await until((n) => { const { at, carts } = window.oelde.roundStatus(); if (carts[0].emptied > n + 1) return true; window.oelde.rounds({ at: at + 4 }); }, "While riding along, the crew empties no bin:", before);
  await press("#in");
  await wait(1500);
  await shot(`${device}-arbeit`);
  await page.evaluate(() => { const button = [...document.querySelectorAll("#chips button")].find((b) => b.textContent.trim() === "Müllabfuhr"); if (document.querySelector("#sheet").hidden) button.click(); });
  // Another district has another tour. The slider and the list stay the same ones, and reach to the end of it.
  await page.waitForSelector("#page select");
  await page.evaluate(() => { window.kept = [...document.querySelectorAll("#page :is(select, input[type=range])")]; });
  expect(await page.evaluate(() => { const all = [...document.querySelectorAll("#page .swatches button")]; return all.length === 4 && all.every((b) => b.offsetTop === all[0].offsetTop && b.scrollWidth <= b.offsetWidth); }), "The four bins don't fit beside each other");
  await page.selectOption("#page select", { index: 8 });
  await until(() => window.oelde.roundStatus()?.carts[0]?.district === 7, "After another district was chosen");
  await wait(2500);
  expect(await page.evaluate(() => window.kept.length === 2 && window.kept.every((el) => el.isConnected)), "The slider or the list of districts was replaced under people's fingers");
  await page.evaluate(() => { const slider = document.querySelector("#page input[type=range]"); slider.value = slider.max; slider.dispatchEvent(new Event("input")); });
  await until(() => { const { at, long, carts } = window.oelde.roundStatus(); return at === long && carts.every((c) => c.emptied === c.bins); }, "At the end of the slider");
  await page.evaluate(() => { const slider = document.querySelector("#page input[type=range]"); slider.value = slider.max / 2; slider.dispatchEvent(new Event("input")); });
  await wait(1500);
  await shot(`${device}-bezirk`);
  // Whoever moves the map on the way to a cart stays where they are, and the tours go on.
  await page.evaluate(() => window.oelde.rounds({ play: true }));
  await named("Mitfahren");
  await wait(500);
  await page.dispatchEvent("#city", "pointerdown", { pointerId: 9 }); await page.dispatchEvent("#city", "pointerup", { pointerId: 9 });
  await until(() => window.oelde.roundStatus()?.playing, "After a flight to a cart was broken off");
  await page.evaluate(() => document.querySelector("#chips [aria-label='Müllabfuhr ausschalten']").click());
  await until(() => !window.oelde.roundStatus(), "After the theme was switched off");
  await finish();
}

if (what === "mitfahren") {
  const device = process.env.GERAET ?? "handy", asked = [], bar = () => page.evaluate(() => (document.querySelector("#ride").hidden ? "" : document.querySelector("#ride").innerText)), goal = () => page.evaluate(() => window.oelde.gaze().goal);
  page.on("request", (r) => { if (/\/aboard-[^/]*\.js$/.test(r.url())) asked.push(r.url()); });
  const until = (test, text, given) => page.waitForFunction(test, given, { timeout: 90_000, polling: 200 }).then(() => true, async () => { wrong.push(`${text}. The bar says ${JSON.stringify(await bar())}`); });
  const button = (name) => page.evaluate((n) => [...document.querySelectorAll("#ride button")].find((b) => b.textContent === n).click(), name);
  /** Gets into the first ride of the list whose words fit. On a phone the list is closed after the first one. */
  const into = async (fits) => {
    await page.evaluate(() => { if (document.querySelector("#sheet").hidden) document.querySelector("#chips .on button").click(); });
    await page.evaluate((f) => [...document.querySelectorAll("#page .items button")].find((b) => new RegExp(f).test(b.textContent)).click(), fits);
    await until((f) => !document.querySelector("#ride").hidden && new RegExp(f).test(document.querySelector("#ride").textContent), `Nobody gets into ${fits}`, fits);
    expect(device === "computer" || !(await words()), `On a phone the sheet lies over the ride in ${fits}`);
  };
  await driving();
  expect(!asked.length, "The rides load before anybody asks for them");
  await theme("Mitfahren");
  await wait(3500);
  const list = await words();
  expect(/Zug ab Bahnhof Oelde[^]*Abfahrt \d\d:\d\d Uhr[^]*Bus ab Bahnhof Oelde[^]*Abfahrt \d\d:\d\d Uhr[^]*Auto auf der A2[^]*Hannover[^]*Dortmund[^]*verfügbaren Prognosen/.test(list) && !/undefined|null|NaN|HC-/.test(list), `The list says ${list}`);
  await shot(`${device}-liste`);
  await into("^RE 6");
  expect(/Gleich geht es los/.test(await bar()), `Nobody knows that the train is about to leave: ${await bar()}`);
  await wait(1500);
  await shot(`${device}-zug`);
  await until(() => /Position geschätzt/.test(document.querySelector("#ride").textContent), "The train is always about to leave");
  // Some way down the line. The view goes along, also while people look out of the front.
  const from = await goal();
  await page.evaluate(() => { const { oelde } = window; oelde.trains(oelde.trains().clock + 60); });
  await wait(1500);
  const to = await goal(), far = Math.hypot((to.at[0] - from.at[0]) * 111320, (to.at[1] - from.at[1]) * 68800);
  expect(far > 400, `A minute after it left, the train is only ${far.toFixed(0)} m away`);
  await button("Blick nach vorn");
  expect(await page.evaluate(() => document.querySelector("#ride [aria-pressed=true]")?.textContent === "Blick nach vorn"), "Nobody sees that they look out of the front");
  await wait(1500);
  await shot(`${device}-zug-vorn`);
  // Looking around isn't getting off.
  await page.evaluate(() => { const c = document.querySelector("#city canvas"), go = (type, x) => c.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: "touch", isPrimary: true, bubbles: true, buttons: 1, clientX: x, clientY: 300 })); c.setPointerCapture = () => {}; go("pointerdown", 200); for (let i = 1; i <= 5; i++) go("pointermove", 200 + i * 12); go("pointerup", 260); });
  await wait(600);
  expect(/^RE 6/.test(await bar()), "Whoever looks around gets off the train");
  // Neither is a look at a house beside the track, nor closing its card again.
  await button("Blick nach vorn");
  await page.evaluate(() => { for (let y = 0.5; y > -0.7; y -= 0.1) for (const x of [-0.7, -0.4, 0.4, 0.7]) if (window.oelde.tap(x, y)) return; });
  await wait(1500);
  const card = await page.evaluate(() => document.querySelector("#sheet.card:not([hidden]) #title")?.textContent);
  expect(card && /^RE 6/.test(await bar()), `Whoever looks at ${card ?? "nothing"} gets off the train`);
  await press("#close");
  await wait(1000);
  expect(/^RE 6/.test(await bar()), "Whoever closes a card gets off the train");
  // Another one from the list, without getting off first.
  await into("^A2 Richtung Hannover");
  const car = await goal();
  await until((at) => { const now = window.oelde.gaze().goal.at; return Math.hypot((now[0] - at[0]) * 111320, (now[1] - at[1]) * 68800) > 25; }, "The car on the motorway doesn't move", car.at);
  await shot(`${device}-auto`);
  await button("Blick nach vorn");
  await wait(1500);
  await shot(`${device}-auto-vorn`);
  await button("Aussteigen");
  expect(!(await bar()) && (await page.evaluate(() => document.querySelector("#chips .on").textContent === "Mitfahren")), "Nobody can get off");
  // A ride that is over says so. The bus is at its last stop by then.
  await into("^\\S+ nach|eine Runde");
  await page.evaluate(() => { const { oelde } = window; oelde.buses(oelde.buses().clock + 3 * 3600); });
  await until(() => document.querySelector("#ride").hidden && /endet die Fahrt|Rand der Karte/.test(document.querySelector("#toast").textContent), "Nobody hears that the ride is over");
  // A bus that is on its way has a button on its card. It has only just set out: the first one on the map could be at its last stop before a slow computer shows the card. Whoever held the map still wants to see things move then.
  await press("#t-mehr");
  await press("#hold");
  await page.evaluate(async () => { const { oelde } = window, bus = oelde.rides([51.82905, 8.1433], 150).buses[0].trip; oelde.buses(Number(bus.split(":")[1]) + 30); while (!oelde.buses().buses.some((b) => b.key === bus)) await new Promise((done) => setTimeout(done, 150)); oelde.buses().open({ bus }); });
  // The card is there even if its bus is out of view. Waiting until it is to be seen took so long that a bus could be at its last stop by then.
  await page.waitForSelector("#city [role=dialog] button", { state: "attached", timeout: 30_000 }).catch(() => {});
  await wait(1500);
  await shot(`${device}-buskarte`);
  await page.evaluate(() => [...document.querySelectorAll("#city [role=dialog] button")].find((b) => b.textContent === "Mitfahren")?.click());
  if (await until(() => /Unterwegs/.test(document.querySelector("#ride:not([hidden])")?.textContent), "The card of a bus takes nobody along")) await shot(`${device}-bus`);
  await press("#t-mehr");
  expect((await page.getAttribute("#hold", "aria-pressed")) === "false", "Everything stands still during a ride");
  await page.evaluate(() => document.querySelector("#chips [aria-label='Mitfahren ausschalten']").click());
  await until(() => document.querySelector("#ride").hidden, "The ride goes on without its theme");
  await finish();
}

if (what === "tv") {
  const device = process.env.GERAET ?? "computer", said = () => page.evaluate(() => (document.querySelector("#tv").classList.contains("tells") ? document.querySelector("#tells").innerText : "")), key = (name) => page.keyboard.press(name);
  const until = (test, text, given) => page.waitForFunction(test, given, { timeout: 120_000, polling: 200 }).catch(async () => wrong.push(`${text}. The words are ${JSON.stringify(await said())}`));
  /** Waits for the words of a stop. */
  const stop = (name) => until((n) => document.querySelector("#tv.tells #tells")?.innerText.includes(n), `The stop ${name} doesn't come`, name);
  const asked = [];
  page.on("request", (r) => { if (/\/tv-[^/]*\.js$/.test(r.url())) asked.push(r.url()); });
  await driving();
  expect(!asked.length, "The TV mode loads before anybody asks for it");
  const light = await sky();
  await press("#t-mehr");
  await page.evaluate(() => [...document.querySelectorAll("#page button")].find((b) => /^TV-Modus/.test(b.textContent)).click());
  await until(() => document.body.classList.contains("watches"), "The TV mode doesn't open");
  expect(asked.length, "The file of the TV mode has another name now, so nothing says any more that it loads too early");
  await stop("Oelde");
  // Named themes get a picture when their stop begins and one when it is nearly over, and nothing else is tried.
  const looks = process.argv[3]?.split(",") ?? [];
  let on = 0;
  for (const at of looks.map((theme) => PROGRAM.findIndex((p) => p.theme === theme))) {
    if (at < 0) throw new Error(`The TV mode has no stop for one of these themes: ${looks}`);
    for (; on < at; on++) await key("ArrowRight");
    for (; on > at; on--) await key("ArrowLeft");
    await stop(PROGRAM[at].name);
    await wait(3000);
    await shot(`${device}-${PROGRAM[at].theme}`);
    await wait((PROGRAM[at].long - 8) * 1000);
    await shot(`${device}-${PROGRAM[at].theme}-ende`);
  }
  if (looks.length) await finish();
  await wait(1500);
  expect(await page.evaluate(() => ["#head", "#menu", "#over", "#tools", "#sheet"].every((s) => !document.querySelector(s).getClientRects().length) && document.querySelector("#credit").getClientRects().length > 0), "Something lies over the TV mode, or the credit is missing");
  await shot(`${device}-anfang`);
  // The keys go from stop to stop. The time travel says which year it shows, and no slider of it stays behind.
  await key("ArrowRight"); await key("ArrowRight");
  await stop("1840");
  await wait(3000);
  await shot(`${device}-zeitreise`);
  await key("ArrowLeft");
  await until(() => !window.oelde.past?.()?.year && !/Zeitreise/.test(document.querySelector("#tells").innerText), "The old map stays");
  for (let i = 0; i < 5; i++) await key("ArrowRight");
  await until(() => /^Mitfahren/.test(document.querySelector("#tv.tells #tells")?.innerText) && /(RE|RB) \d+ nach/.test(document.querySelector("#tells").innerText), "The train doesn't come");
  await shot(`${device}-zug`);
  const at = await page.evaluate(() => window.oelde.gaze().goal.at);
  await page.evaluate(() => { const { oelde } = window; oelde.trains(oelde.trains().clock + 50); });
  await wait(1500);
  expect(await page.evaluate((from) => Math.hypot((window.oelde.gaze().goal.at[0] - from[0]) * 111320, (window.oelde.gaze().goal.at[1] - from[1]) * 68800) > 200, at), "The view doesn't go along with the train");
  await shot(`${device}-fahrt`);
  // Held still, nothing moves, and the buttons stay in sight.
  await key("ArrowRight");
  await stop("Axtbach-Arena");
  await key(" ");
  const held = await page.evaluate(() => JSON.stringify(window.oelde.gaze().goal));
  await wait(6000);
  expect(await page.evaluate((was) => JSON.stringify(window.oelde.gaze().goal) === was && document.querySelector("#tv").classList.contains("awake") && document.querySelector("#remote [aria-label=Weiter]"), held), "The TV mode doesn't stand still, or its buttons go");
  await shot(`${device}-angehalten`);
  await key(" ");
  await until((was) => JSON.stringify(window.oelde.gaze().goal) !== was, "The TV mode doesn't go on", held);
  // Whoever ends it on the way to the next stop still gets there, instead of standing high up somewhere in between.
  const ahead = viewsOf(PROGRAM[PROGRAM.findIndex((s) => s.name === "Axtbach-Arena") + 1], device === "handy")[0];
  await key("ArrowRight");
  await wait(700);
  await key("Escape");
  await until(() => !document.body.classList.contains("watches") && document.querySelector("#tv").hidden, "Escape doesn't end the TV mode");
  await wait(1500);
  expect((await sky()) === light, `The light stays that of the TV mode: ${await sky()} instead of ${light}`);
  expect(await page.evaluate(() => !document.querySelector("#chips .on") && document.activeElement !== document.body && document.querySelector("#menu").getClientRects().length > 0), "After the TV mode a theme stays on, the menu is missing or the keyboard has lost its place");
  await until(({ at, distance }) => { const { goal } = window.oelde.gaze(); return Math.hypot((goal.at[0] - at[0]) * 111320, (goal.at[1] - at[1]) * 68800) < 60 && Math.abs(goal.distance - distance) < distance / 4; }, "After the TV mode the view hangs between two stops", ahead);
  await shot(`${device}-danach`);
  // A screen on a wall opens it with the address alone. A small one is quicker here.
  await page.setViewportSize({ width: 320, height: 240 });
  await page.goto("about:blank");
  await page.goto(`${home}/#tv`);
  await until(() => document.body.classList.contains("watches"), "The address of the TV mode doesn't open it");
  await finish();
}

if (what === "himmel") {
  // On the market square, with an iPhone that counts its own angle from anywhere and measures its needle from its upper end.
  const SQUARE = { latitude: 51.8259, longitude: 8.1437, accuracy: 14 }, over = (north, east) => [51.8256 + north / 111.32, 8.1443 + east / 68.8], port = (name, code) => ({ name, code, at: [52, 8] });
  const one = (id, at, high, shape, more) => ({ id, at, ago: 0, high, speed: 0, way: 118, climb: 0, shape, ...more });
  const sky = [one("tk", over(-14, 18), 11300, "wide", { line: "Turkish Airlines", call: "THY3PJ", type: "Airbus A330-300", from: port("Edinburgh", "EDI"), to: port("Istanbul", "IST") }), one("lg", over(20, 0), 6900, "prop", { line: "Luxair", call: "LGL35EK" }), one("d2", over(2, -2), 900, "helicopter", { name: "Hubschrauber" })];
  await page.route("**/live/flug", (r) => r.fulfill({ json: { at: Date.now(), now: Date.now(), next: 60, keep: 150, failed: !hears, data: hears ? sky : null } }));
  let held = null, hears = false;
  /** One word from a phone that is held like that. */
  await page.addInitScript(() => {
    window.holds = (facing, rise) => { const turn = (d) => ((d % 360) + 360) % 360; dispatchEvent(Object.assign(new Event("deviceorientation"), { alpha: turn(77 - facing), beta: 90 + rise, gamma: 0, webkitCompassAccuracy: 10, webkitCompassHeading: turn(facing - 3.7 + (rise > 0 ? 180 : 0)) })); };
  });
  /** Holds the phone in a direction, so many degrees over the horizon, and goes on telling it for a while, as a phone does. */
  const point = async (facing, rise) => {
    const from = held ?? [facing, -45];
    held = [facing, rise];
    await page.evaluate(async ([[f0, r0], [f1, r1]]) => {
      for (let i = 1; i <= 25; i++) {
        const k = i / 25;
        window.holds(f0 + (f1 - f0) * k, r0 + (r1 - r0) * k);
        await new Promise((done) => setTimeout(done, 16));
      }
    }, [from, held]);
    await wait(1500);
  };
  /** The way from the square to one of them, in degrees. */
  const way = async (id) => page.evaluate(([id, lat, lon]) => { const { y, at } = window.oelde.planeStatus().all.find((p) => p.id === id), east = (at[1] - lon) * 68800, north = (at[0] - lat) * 111320; return [(Math.atan2(east, north) * 180) / Math.PI, (Math.atan2(y - 110, Math.hypot(east, north)) * 180) / Math.PI]; }, [id, SQUARE.latitude, SQUARE.longitude]);
  const chosen = () => page.evaluate(() => window.oelde.planeStatus()?.chosen ?? null);
  /** How far the name of an aircraft hangs from the ring, in pixels. */
  const fromRing = (name) => page.evaluate((n) => { const tag = [...document.querySelector("canvas").parentElement.querySelectorAll("button")].find((b) => b.textContent === n)?.getBoundingClientRect(), ring = document.querySelector("#ring").getBoundingClientRect(); return tag?.width ? Math.hypot(tag.left + tag.width / 2 - ring.left - ring.width / 2, tag.bottom - ring.top - ring.height / 2) : null; }, name);
  const hold = () => page.locator("#page button", { hasText: "Himmel" }).click();
  /** Opens the look at the sky with a phone that points there. The page gives up after five seconds without a word from the phone, and GitHub may need longer for the next step. So the phone answers by itself, as soon as the page waits for it. */
  const holdAt = async (facing, rise = -45) => {
    await page.evaluate((way) => {
      const seen = document.querySelector("#seen");
      window.asked = false;
      const look = new MutationObserver(() => { if (seen.textContent !== "Richtung wird gesucht …") return; look.disconnect(); window.asked = true; window.holds(...way); });
      look.observe(seen, { childList: true });
    }, [facing, rise]);
    await hold();
    await page.waitForFunction(() => window.asked, null, { timeout: 30_000 }).catch(() => wrong.push("The page doesn't say that it waits for the phone to tell where it points"));
  };
  await page.goto(home);
  await page.waitForFunction(() => window.oelde?.planes, null, { timeout: 240_000 });
  await context.grantPermissions(["geolocation", "accelerometer", "gyroscope", "magnetometer"], { origin: home });
  await context.setGeolocation(SQUARE);
  await theme("Flugzeuge");
  // Also without aircraft, someone may look around.
  await says("lassen sich gerade nicht abrufen", "Without an answer");
  await holdAt(128);
  await point(128, 27);
  await saysThere("^Blick nach Südosten, 27 Grad hoch \\| Die Flugzeuge lassen sich gerade nicht abrufen", "Without aircraft");
  await shot("leer");
  await press("#land");
  hears = true; held = null;
  await says("lassen sich gerade nicht abrufen", "After the look at an empty sky");
  await named("Noch einmal versuchen");
  await says("3 Flugzeuge im Umkreis von 60 km", "With the theme on");
  await holdAt(100);
  await point(100, 10);
  const [facing, rise] = await way("tk");
  await point(facing, rise);
  await saysThere("Turkish Airlines THY3PJ \\| Von Edinburgh nach Istanbul \\| 11.300 m hoch, 25 km entfernt", "Pointing at an airliner");
  expect((await chosen()) === "tk", "The aircraft in the ring doesn't stand out");
  const off = await fromRing("THY3PJ nach Istanbul");
  expect(off !== null && off < 45, `The aircraft that the phone points at is ${off} pixels from the middle of the ring`);
  await shot("flugzeug");
  await point(facing - 60, 8);
  await saysThere("Nach .* (drehen|halten) \\| Dort fliegt: Hubschrauber", "Pointing at nothing");
  expect((await chosen()) === null && await page.evaluate(() => document.querySelector("#flight").hidden), "An aircraft stands out although the phone points elsewhere");
  await shot("pfeil");
  // A finger puts the direction right, here by a good part of the picture.
  await point(facing - 25, rise);
  const before = await page.evaluate(() => getComputedStyle(document.querySelector("#ring")).getPropertyValue("--to"));
  await swipe(-250, 350);
  await saysThere("^Turkish Airlines THY3PJ", `After pushing the sky, with the arrow at ${before} before`);
  await page.click("#flight");
  await says("Istanbul (IST)", "After asking for more about the flight");
  expect(!(await outside()) && (await chosen()) === "tk", "The card opens, but the phone still looks at the sky or the aircraft doesn't stand out");
  // On the map the airliner flies at a fifth of its height, so the view may not look for it where it was in the sky.
  await wait(4000);
  const looks = await page.evaluate(() => window.oelde.gaze().lift);
  expect(looks < 3200, `After the look at the sky, the map looks at a spot ${Math.round(looks)} meters up`);
  await shot("karte");
  // From its card, the phone leads to it, whatever else is on the way.
  await holdAt(facing, rise);
  // An iPhone that is held up already can't say yet which way is north.
  await point(facing, rise);
  await saysThere("Handy kurz flach halten", "Opened with the phone held up");
  await point(facing, -45); await point(-45, 14);
  await saysThere("Dort fliegt: Turkish Airlines THY3PJ", "On the way to a certain one");
  await point(facing, rise);
  await saysThere("^Turkish Airlines THY3PJ", "Once it is found");
  await press("#land");
  await says("3 Flugzeuge im Umkreis von 60 km", "After the look at the sky");
  expect(!(await outside()) && (await chosen()) === null && await page.evaluate(() => document.querySelector("#sky").hidden && document.querySelector("#ring").hidden && document.querySelector("#menu").getClientRects().length > 0), "Something of the look at the sky stays");
  await wait(2500);
  await shot("danach");
  await context.setGeolocation({ latitude: 51.96, longitude: 7.63, accuracy: 20 });
  await hold();
  await page.waitForFunction(() => /außerhalb der Karte/.test(document.querySelector("#toast").textContent) && !document.body.classList.contains("skies"), null, { timeout: 30_000 }).catch(() => wrong.push("Nobody hears that Münster isn't on the map"));
  await context.setGeolocation(SQUARE);
  // The page is content with a spot from the last five seconds, which would still be Münster.
  await page.waitForTimeout(5500);
  // The button beside the map says which aircraft is there too, as long as their theme is on.
  await press("#here");
  await page.waitForFunction(() => !document.querySelector("#peek").hidden, null, { timeout: 30_000 });
  held = null;
  await point(facing, -45);
  await press("#peek");
  await point(facing, rise);
  await saysThere("^Turkish Airlines THY3PJ", "With the button for looking around");
  await press("#land");
  await turnsTo("follows", "After looking around");
  expect((await chosen()) === null, "After looking around, an aircraft still stands out");
  // The phone still points at the sky, so its needle points behind the person.
  await wait(3000);
  const behind = await page.evaluate((f) => Math.abs((((-window.oelde.gaze().goal.angle * 180) / Math.PI - f) % 360 + 540) % 360 - 180), facing);
  expect(behind < 5, `After looking up at the sky, the map is turned away by ${Math.round(behind)} degrees`);
  await press("#here");
  await hold();
  await page.waitForFunction(() => /meldet nicht, wohin/.test(document.querySelector("#toast").textContent) && !document.body.classList.contains("skies"), null, { timeout: 30_000 }).catch(() => wrong.push("Nobody hears that the device doesn't say where it points"));
  const stored = await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length);
  expect(!stored, "keeps something on the device");
  await finish();
}

if (what === "nachthimmel") {
  // On the market square in a night of December 2026, while the station is on its way over Oelde. The clock stands still.
  const SQUARE = { latitude: 51.8259, longitude: 8.1437, accuracy: 14 }, NOW = Date.parse("2026-12-30T22:27:00Z"), { from, spots } = JSON.parse(readFileSync(join(root, "eigene-seite/iss-probe.json"), "utf8"));
  const { skyOf } = await import("./seite/sternkunde.js"), { spotOf } = await import("./seite/gestirne.js"), real = skyOf(JSON.parse(readFileSync(join(root, "eigene-seite/sterne.json"), "utf8")), [51.8256, 8.1443]);
  const asked = [];
  await page.route("**/live/iss", (r) => { asked.push(r.request().url()); return r.fulfill({ json: { at: NOW, now: NOW, next: 600, keep: 86_400, failed: false, data: { from, spots } } }); });
  await page.clock.setFixedTime(new Date(NOW));
  /** Turns the phone to a spot in the sky, and stays there until the view has come along. */
  const point = async (toward, rise) => { await page.evaluate(([alpha, beta]) => dispatchEvent(new DeviceOrientationEvent("deviceorientationabsolute", { alpha, beta, gamma: 0, absolute: true })), [(((3.7 - toward) % 360) + 360) % 360, 90 + rise]); await wait(1200); };
  /** Where something really stands over Oelde at a moment, in degrees. */
  const where = (id, when = NOW) => { const { up, toward } = spotOf(real.things(real.at(when, { from, spots })).find((t) => t.id === id).to); return [toward, up]; };
  const finds = () => page.evaluate(() => [...document.querySelectorAll("#finds button")].map((b) => `${b.querySelector("span").textContent} ${b.querySelector("small").textContent}`)), find = (name) => page.evaluate((n) => [...document.querySelectorAll("#finds button")].find((b) => b.firstChild.textContent === n).click(), name);
  const ring = () => page.evaluate(() => { const r = document.querySelector("#ring"); return r.hidden ? "" : r.className || "empty"; });
  await page.goto(home);
  await page.waitForFunction(() => window.oelde?.outlook, null, { timeout: 240_000 });
  await page.waitForFunction(() => document.querySelector("#light span").textContent === "Nacht", null, { timeout: 30_000 });
  await context.grantPermissions(["geolocation", "accelerometer", "gyroscope", "magnetometer"], { origin: home });
  await context.setGeolocation(SQUARE);
  await press("#here");
  await page.waitForFunction(() => !document.querySelector("#peek").hidden, null, { timeout: 30_000 });
  expect(!asked.length, "The page asks for the way of the station before anyone looks around");
  await point(175, -45);
  const before = await sky();
  await press("#peek");
  await point(...where("Ori"));
  await saysThere("^Orion \\| Sternbild \\| 4\\d Grad hoch im Süden", "Pointing at Orion");
  await page.waitForFunction(() => [...document.querySelectorAll("#finds button")].some((b) => b.textContent.startsWith("ISS")), null, { timeout: 30_000 }).catch(() => wrong.push("The station never gets a button"));
  const first = await finds();
  expect(/^Sonne ab \d\d:\d\d Uhr,Mond ab 02:50 Uhr,ISS jetzt,/.test(first.join()) && ["Jupiter jetzt", "Großer Wagen jetzt", "Orion jetzt", "Venus ab 06:10 Uhr"].every((f) => first.includes(f)), `The sky offers ${first.join(", ")}`);
  expect((await ring()) === "", "A ring lies over a whole constellation");
  await wait(1500); await shot("orion");
  // The arrow leads to a planet.
  await find("Jupiter");
  await saysThere("Nach links drehen.* \\| Dort: Jupiter", "On the way to Jupiter");
  expect((await ring()) === "lost", `On the way to Jupiter the ring is "${await ring()}"`);
  await shot("pfeil");
  await point(...where("jupiter"));
  await saysThere("^Jupiter \\| Planet, 691 Millionen km entfernt", "Pointing at Jupiter");
  expect((await ring()) === "hit" && await page.evaluate(() => !document.querySelector("#finds [aria-pressed=true]")), "Jupiter is found, but the ring or its button doesn't know");
  await shot("jupiter");
  // The station flies through the shadow of the earth, so it is honest about that.
  await point(...where("iss"));
  await saysThere("^Internationale Raumstation \\| .* km entfernt, 420 km über der Erde \\| Im Erdschatten", "Pointing at the station");
  await shot("iss");
  // The moon isn't up yet, so the page shows it later in the night.
  await find("Mond");
  await saysThere("^Der Mond zeigt sich ab 02:50 Uhr \\| Er geht um 01:17 Uhr im Osten auf, als abnehmender Halbmond", "Asking for the moon");
  await shot("mond-spaeter");
  await press("#later");
  await saysThere("\\| Dort: Mond \\| Der Himmel um 02:50 Uhr", "In the light of the moon");
  await point(...where("mond", Date.parse("2026-12-31T01:50:00Z")));
  await saysThere("^Mond \\| Abnehmender Halbmond \\| Zu 47 Prozent hell, 385.000 km entfernt", "Pointing at the moon");
  await wait(2500); await shot("mond");
  await press("#later");
  await saysThere("^(?!Mond)", "Back to the time that it is");
  // An hour later the station is gone, and its next pass runs ten times as fast.
  const LATER = NOW + 50 * 60_000;
  await page.clock.setFixedTime(new Date(LATER));
  await find("ISS");
  await saysThere("^ISS über Oelde um 01:00 Uhr \\| Von .* nach .*, bis 48 Grad hoch. Im Erdschatten", "Asking for the next pass");
  // The pass goes by the page's own clock. A slow computer draws so few pictures meanwhile that it would be over before anyone looks, so there this clock runs slowly until the pass is stopped.
  if (PATIENCE > 1) await page.evaluate(() => { const own = performance.now, real = own.bind(performance), began = real(); performance.now = () => began + (real() - began) / 30; window.hurry = () => { performance.now = own; }; });
  await press("#later");
  await saysThere("\\| Dort: Internationale Raumstation \\| Der Himmel um \\d\\d:\\d\\d Uhr, 10-mal so schnell", "While the station flies over");
  await page.waitForFunction(() => /^Internat/.test(document.querySelector("#seen").textContent) || !document.querySelector("#ring").hidden, null, { timeout: 30_000 });
  await shot("ueberflug");
  // From there it goes straight on to the moon, and without it back to now.
  await find("Mond");
  await saysThere("^Der Mond zeigt sich ab", "Asking for the moon while the station flies over");
  expect(/^\d\d:\d\d Uhr zeigen$/.test(await page.textContent("#later")), `While the station flies over, the button for the moon says ${await page.textContent("#later")}`);
  await find("Mond");
  await page.waitForFunction(() => document.querySelector("#later").textContent === "Zurück zu jetzt", null, { timeout: 30_000 }).catch(() => wrong.push("Without the moon the button doesn't lead back to now"));
  await press("#later");
  await saysThere("^(?!.*Dort: )", "After the pass was stopped");
  await page.evaluate(() => window.hurry?.());
  await page.waitForSelector("#later", { state: "hidden", timeout: 30_000 }).catch(() => wrong.push("After the pass was stopped, the button still leads back to now"));
  await press("#land");
  await turnsTo("follows", "After looking at the sky");
  expect((await sky()) === before && !(await outside()) && await page.evaluate(() => ["#sky", "#ring", "#finds", "#later"].every((id) => document.querySelector(id).hidden)), `Something of the look at the sky stays: ${await sky()} instead of ${before}`);
  await wait(2500); await shot("danach");
  // In the morning the moon still stands there, pale beside the sun, and no star does.
  const MORNING = Date.parse("2026-12-31T09:00:00Z");
  await page.clock.setFixedTime(new Date(MORNING));
  await press("#weather"); await named("Jetzt"); await press("#close");
  await press("#peek");
  await point(...where("mond", MORNING));
  await saysThere("^Mond", "Pointing at the moon by day");
  expect(!(await finds()).some((f) => /^(Orion|Jupiter) jetzt/.test(f)), `By day the sky offers ${(await finds()).join(", ")}`);
  await wait(2500); await shot("tag");
  // The sun stands there too, and the arrow says to take care before anyone looks up at it.
  await find("Sonne");
  await saysThere("drehen.* \\| Dort: Sonne \\| Nie ohne Schutz", "On the way to the sun");
  await point(...where("sonne", MORNING));
  await saysThere("^Sonne \\| \\d+ Grad hoch im Südosten \\| Nie ohne Schutz", "Pointing at the sun");
  await wait(2500); await shot("sonne");
  await press("#land");
  // Whoever chose the night by day looks at the sky of that evening. The buttons say which time that is, and one leads back to now.
  await page.evaluate(() => { const light = document.querySelector("#light"); for (let i = 0; i < 3 && light.textContent.trim() !== "Nacht"; i++) light.click(); });
  await press("#peek");
  await point(200, -40);
  await saysThere("^Blick nach .*\\| Der Himmel um \\d\\d:\\d\\d Uhr\\.", "In a night that someone chose");
  expect(!/jetzt/.test((await finds()).join()) && (await finds()).some((f) => /^Orion um \d\d:\d\d Uhr$/.test(f)), `In a night that someone chose the sky offers ${(await finds()).join(", ")}`);
  await press("#later");
  await page.waitForFunction(() => document.querySelector("#light span").textContent === "Tag" && document.querySelector("#later").hidden, null, { timeout: 30_000 }).catch(() => wrong.push("„Zurück zu jetzt“ doesn't bring the day back"));
  await press("#land");
  // Whoever walks through the town at night has the same sky over them, with its names only while they look through the phone.
  await page.clock.setFixedTime(new Date(NOW));
  await press("#weather"); await named("Jetzt"); await press("#close");
  await press("#go");
  await onFoot();
  await press("#gaze"); await page.waitForFunction(() => document.querySelector("#gaze").getAttribute("aria-pressed") === "true", null, { timeout: 30_000 });
  // Toward the bull, because no house and no tree of the square stands there.
  await point(...where("Tau"));
  await wait(4000); await shot("gehen");
  await press("#gaze");
  await press("#away");
  expect(asked.length <= 4, `The page asks ${asked.length} times where the station is`);
  const stored = await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length);
  expect(!stored, "keeps something on the device");
  await finish();
}

if (what === "standort") {
  // On the market square, then a little to the east, then in Münster. The events are those of an Android phone.
  const SQUARE = { latitude: 51.8259, longitude: 8.1437, accuracy: 14 }, NEEDLE = 3.7;
  const at = (spot) => context.setGeolocation(spot);
  /** Turns the phone, and says how many degrees over the horizon its back points. */
  const point = (facing, rise = -50) => page.evaluate(([alpha, beta]) => dispatchEvent(new DeviceOrientationEvent("deviceorientationabsolute", { alpha, beta, gamma: 0, absolute: true })), [(((NEEDLE - facing) % 360) + 360) % 360, 90 + rise]);
  const peeks = () => page.evaluate(() => document.querySelector("#peek").getClientRects().length > 0);
  /** How far the view is from a spot, in meters, and from a direction, in degrees. */
  const off = (spot, facing) => page.evaluate(([lat, lon, f]) => { const { at, angle } = window.oelde.gaze().cam; return [Math.hypot((at[0] - lat) * 111320, (at[1] - lon) * 68800), Math.abs((((-angle * 180) / Math.PI - f) % 360 + 540) % 360 - 180)]; }, [spot.latitude, spot.longitude, facing]);
  // Without a graphics card there are only a few pictures a second, so the view takes a while.
  const there = async (spot, facing, text) => { let [meters, degrees] = [1e9, 1e9]; for (let i = 0; i < 60 && (meters > 2 || degrees > 2); i++) { await wait(500); [meters, degrees] = await off(spot, facing); } expect(meters <= 2 && degrees <= 2, `${text}: the view stays ${meters.toFixed(1)} meters and ${degrees.toFixed(1)} degrees away`); };
  const is = async (should, text) => { const now = await state(); expect(now === should, `${text}: the button says ${now} instead of ${should}`); };
  const far = () => page.evaluate(() => window.oelde.gaze().goal.distance);
  await page.goto(home);
  await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
  await is("off", "At first");
  await context.grantPermissions(["geolocation", "accelerometer", "gyroscope", "magnetometer"], { origin: home });
  // A phone that has just woken up may be wrong by kilometers, even beyond the edge of the map.
  await at({ latitude: 51.92, longitude: 8.1437, accuracy: 9000 });
  await press("#here");
  await wait(2500);
  await is("seeks", "After a rough reading from outside the map");
  expect(!(await peeks()), "The button for looking around shows before the spot is known");
  await at({ ...SQUARE, accuracy: 300 });
  await turnsTo("follows", "After switching it on");
  expect((await far()) > 1000, "A spot that may be 300 meters off is shown from too close");
  await at(SQUARE);
  await point(90);
  for (let i = 0; i < 20 && (await far()) > 270; i++) await wait(500);
  expect((await far()) < 270, "The view stays far away although the spot is known better now");
  await there(SQUARE, 90, "After switching it on");
  await shot("osten");
  await point(200);
  await there(SQUARE, 200, "After turning around");
  const next = { ...SQUARE, longitude: SQUARE.longitude + 0.0006 };
  await at(next);
  await there(next, 200, "After walking on");
  await shot("weiter");
  await press("#out"); await press("#tilt");
  await is("follows", "After zooming and tilting");
  await swipe(120);
  await is("free", "After pushing the map");
  await point(300);
  await wait(3000);
  expect((await off(next, 200))[1] < 4, "The map still turns after someone pushed it away");
  await shot("geloest");
  await press("#here");
  await page.waitForFunction(() => document.querySelector("#here").dataset.state === "follows", null, { timeout: 60_000 });
  await there(next, 300, "Back at the spot");
  // An iPhone's needle is slow, and turns around when the phone leans back past upright. The map goes by its other angles.
  const iphone = (beta, facing = 0, needle = facing, times = 20) => page.evaluate(([e, times]) => { for (let i = 0; i < times; i++) dispatchEvent(Object.assign(new Event("deviceorientation"), e)); }, [{ alpha: (360 - facing) % 360, beta, gamma: 0, webkitCompassAccuracy: needle === null ? -1 : 10, webkitCompassHeading: (needle + 360 - NEEDLE) % 360 }, times]);
  await iphone(50, 40, 40, 300);
  await there(next, 40, "With an iPhone");
  await iphone(100, 40, 220); await iphone(70, 130, 40); await iphone(70, 130, null);
  await there(next, 130, "After an iPhone was turned quicker than its needle");
  await point(300);
  await there(next, 300, "With the first phone again");
  // The phone as a window: the map looks where it points, and afterwards it is as before.
  const before = await far();
  await press("#peek");
  await saysThere("^Blick nach Nordwesten, nach unten \\|", "Right after the button for looking around");
  await point(128, 27);
  await saysThere("^Blick nach Südosten, 27 Grad hoch \\|", "With the phone held up");
  expect(await page.evaluate(() => ["#ring", "#flight", "#sky small"].every((s) => !document.querySelector(s).getClientRects().length)), "Something of the aircraft shows although their theme is off");
  await point(128, -12);
  await saysThere("^Blick nach Südosten \\|", "With the phone held straight ahead");
  await wait(3000);
  await shot("umsehen");
  await swipe(150);
  await page.waitForFunction(() => document.body.classList.contains("skies") && !/Südosten/.test(document.querySelector("#seen").textContent), null, { timeout: 15_000 }).catch(() => wrong.push("A finger doesn't put the direction right"));
  // Higher and lower, with a tap, a long press and the keyboard, which only clicks.
  const height = async () => Number((await page.textContent("#above")).replace(/[^\d,]/g, "").replace(",", "."));
  const hold = async (id, ms) => { const { x, y, width, height } = await page.locator(id).boundingBox(), go = (...types) => page.evaluate(([id, types, x, y]) => { const b = document.querySelector(id); b.setPointerCapture = () => {}; for (const type of types) b.dispatchEvent(new PointerEvent(type, { pointerId: 9, pointerType: "touch", isPrimary: true, bubbles: true, clientX: x, clientY: y })); }, [id, types, x + width / 2, y + height / 2]); if (!ms) return go("pointerdown", "pointerup"); await go("pointerdown"); await wait(ms); await go("pointerup"); };
  expect((await height()) === 28, `Looking around starts ${await height()} meters over the ground`);
  // Down and up at once: between two calls, a slow computer would make a long press of it.
  await hold("#higher", 0);
  expect((await height()) === 42, `A tap goes up to ${await height()} meters`);
  await hold("#higher", 6000);
  const up = await height();
  expect(up > 100, `A long press goes up to only ${up} meters`);
  await wait(1000);
  expect((await height()) === up, "The view goes on rising after the finger is gone");
  await point(128, -25);
  await wait(4000);
  await shot("umsehen-oben");
  for (let i = 0; i < 16; i++) await press("#lower");
  await point(128, -5);
  await wait(4000);
  expect((await height()) < 2 && (await page.getAttribute("#lower", "aria-disabled")) === "true" && (await page.getAttribute("#higher", "aria-disabled")) === "false", `The lowest view is ${await height()} meters over the ground`);
  await shot("umsehen-unten");
  await press("#land");
  await turnsTo("follows", "After looking around");
  await there(next, 128, "After looking around");
  expect(!(await outside()) && Math.abs((await far()) / before - 1) < 0.02, `After looking around the view is ${await far()} meters away and not ${before}`);
  // On the hill of Stromberg the spot stays in the middle too. The picture shows it.
  const HILL = { latitude: 51.8037, longitude: 8.1994, accuracy: 8 };
  await point(300);
  await at(HILL);
  await there(HILL, 300, "On the hill of Stromberg");
  await wait(6000);
  await shot("stromberg");
  await press("#here");
  await is("off", "After switching it off");
  // Zooming on the way there finishes the way.
  await at(SQUARE);
  await press("#here");
  await page.waitForFunction(() => document.querySelector("#here").dataset.state !== "seeks", null, { timeout: 30_000 });
  await press("#in");
  await turnsTo("follows", "After zooming on the way to the spot");
  expect((await far()) < 200, "Zooming on the way to the spot is forgotten");
  // Someone who walks has no use for it, and nothing may pull the map away while the street loads.
  await press("#go");
  await is("off", "After starting to walk");
  expect(await page.evaluate(() => document.querySelector("#here").disabled || document.querySelector("#here").hidden), "The button for the spot works while the street loads");
  await onFoot();
  expect(await page.evaluate(() => !document.querySelector("#here").getClientRects().length), "The button for the spot shows while walking");
  // The phone as a window for the figure, which goes where it points.
  const west = async () => (await walker()).facing, looksTo = async (facing, text) => { let now = 0; for (let i = 0; i < 20; i++) { now = apart(await west(), -facing); if (Math.abs(now) < 2) return; await wait(300); } wrong.push(`${text}, the person looks ${now.toFixed()} degrees beside it`); };
  const lookThrough = async () => { await press("#gaze"); await page.waitForFunction(() => document.querySelector("#gaze").getAttribute("aria-pressed") === "true", null, { timeout: 30_000 }); };
  await lookThrough();
  await point(128, 10);
  await looksTo(128, "With the phone to the southeast");
  await wait(2000);
  await shot("gehen-umsehen");
  await point(40, 0);
  await looksTo(40, "After turning around");
  // The arrows are held until someone has gone a little, because a slow computer draws only a few pictures during a tap.
  const thumb = await context.newCDPSession(page), goes = async (way) => {
    const [x, y] = await page.evaluate((w) => { const r = document.querySelector(`#pad [data-way=${w}]`).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, way), from = await walker();
    let to = from;
    await thumb.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    for (let i = 0; i < 400 && Math.hypot(to.x - from.x, to.z - from.z) < 1; i++) { await wait(100); to = await walker(); }
    await thumb.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await wait(1000);
    return [to.x - from.x, from.z - to.z];
  };
  const way = await goes("up");
  expect(Math.hypot(...way) > 0.5 && Math.abs(apart((Math.atan2(...way) * 180) / Math.PI, 40)) < 40, `The person goes ${way.map((n) => n.toFixed(1))} meters east and north instead of northeast`);
  // An arrow to the side is a step to the side, because the phone turns the view.
  const aside = await goes("right");
  expect(Math.hypot(...aside) > 0.5 && Math.abs(apart((Math.atan2(...aside) * 180) / Math.PI, 130)) < 30, `An arrow to the right goes ${aside.map((n) => n.toFixed(1))} meters east and north instead of southeast`);
  await swipe(100, 100, "#walk");
  expect(apart(await west(), -40) > 5, "A finger doesn't put the direction right while walking");
  await press("#gaze");
  expect((await page.getAttribute("#gaze", "aria-pressed")) === "false", "The button stays on after looking around while walking");
  await point(220, 0);
  await wait(500);
  expect(Math.abs(apart(await west(), -220)) > 60, "The view still follows the phone after looking around");
  // An iPhone that doesn't know north yet says what helps, also after a thumb on the pad has taken the hint away.
  await lookThrough();
  await iphone(95);
  expect(/flach halten/.test(await page.textContent("#hint")), "Nobody hears how an iPhone finds north while walking");
  await page.evaluate(() => document.querySelector("#pad").dispatchEvent(new PointerEvent("pointercancel", { bubbles: true })));
  await page.evaluate(() => { document.querySelector("#hint").textContent = ""; });
  await iphone(95);
  expect(/flach halten/.test(await page.textContent("#hint")), "What helps an iPhone to find north is gone after the first touch");
  await press("#gaze");
  await lookThrough();
  await point(220, 0);
  await looksTo(220, "The second time");
  // In a car the view goes out of its front, wherever the phone points.
  await press("#gaze");
  await choose("coupe", 4000);
  const ahead = async (text) => { for (let i = 0; i < 20; i++) { await point(220, 0); const now = apart(await west(), (await page.evaluate(() => (window.oelde.presence().turn * 180) / Math.PI)) - 180); if (Math.abs(now) < 3) return; await wait(300); if (i === 19) wrong.push(`${text}, the driver looks ${now.toFixed()} degrees beside the road`); } };
  await lookThrough();
  await ahead("With the phone to the southwest");
  await shot("fahren-umsehen");
  await press("#away");
  expect((await page.getAttribute("#gaze", "aria-pressed")) === "false", "The button for looking around stays on after walking");
  expect(await page.evaluate(() => { const b = document.querySelector("#here"); return b.getClientRects().length > 0 && !b.disabled; }), "The button for the spot doesn't come back after walking");
  await at({ ...SQUARE, accuracy: 300 });
  await press("#here");
  await turnsTo("follows", "After walking");
  expect((await far()) > 1000, "After walking, a rough spot is shown from too close");
  await press("#peek");
  await point(128, -12);
  await saysThere("^Blick nach Südosten \\|", "After walking");
  // The spot is known better by the time someone has looked around.
  await at(SQUARE);
  await wait(1000);
  await press("#land");
  await turnsTo("follows", "After looking around from a rough spot");
  // On a slow computer the better spot arrives only now, and the view comes closer after that.
  for (let i = 0; i < 40 && (await far()) >= 270; i++) await wait(500);
  expect((await far()) < 270, `After looking around from a rough spot, the view stays ${await far()} meters away`);
  await press("#peek");
  await at({ latitude: 51.96, longitude: 7.63, accuracy: 20 });
  await turnsTo("off", "In Münster");
  expect(!(await outside()) && !(await peeks()), "In Münster the phone still looks around");
  expect(/außerhalb/.test(await page.textContent("#toast")), "Nobody hears that Münster isn't on the map");
  await context.clearPermissions();
  await press("#here");
  await page.waitForFunction(() => /Browser darf/.test(document.querySelector("#toast").textContent), null, { timeout: 30_000 }).catch(() => wrong.push("Nobody hears that the browser said no"));
  await shot("abgelehnt");
  // On a small phone the last button still stands above the edge of the map.
  await page.setViewportSize({ width: 375, height: 548 });
  await wait(1500);
  expect(await page.evaluate(() => { const b = document.querySelector("#here").getBoundingClientRect(); return b.bottom <= document.querySelector("#view").getBoundingClientRect().bottom && b.height >= 44; }), "The button for the spot doesn't fit on a small phone");
  await shot("klein");
  const stored = await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length);
  expect(!stored, "keeps something on the device");
  await finish();
}

// The other pages, and nothing wider than the screen.
for (const path of ["impressum", "datenschutz", "quellen", "gibt-es-nicht"]) {
  await page.goto(`${home}/${path}`);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `/${path} is wider than the screen`);
  await page.screenshot({ path: join(pictures, `${what}-${path}.png`), fullPage: path !== "quellen" });
}
loaded = 0;
// A shared link that was cut off still opens the page.
await page.goto(`${home}/#100%`);
await wait(400);
await shot("laden");
await page.waitForFunction(() => window.oelde, null, { timeout: 240_000 });
await wait(6000);
await shot("start");
const hour = wordOf(sunAt(await page.evaluate(() => window.oelde.place.center), Date.now()));
expect(await page.evaluate(() => window.opened) === hour, `The map opens in the light of "${await page.evaluate(() => window.opened)}" instead of "${hour}"`);
const small = await page.evaluate(() => [...document.querySelectorAll("button, #page a")].filter((b) => b.offsetParent && (b.offsetHeight < 44 || b.offsetWidth < 44)).map((b) => b.id || b.textContent));
expect(!small.length, `too small for a finger: ${small.join(", ")}`);
expect(await page.evaluate(() => [...document.querySelectorAll("#credit a")].filter((a) => a.offsetParent).every((a) => { const r = a.getBoundingClientRect(); return r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth; })), "The imprint, the privacy page or the sources are out of sight");
await press("#t-mehr");
expect(await page.evaluate(() => ["Quellen", "Impressum", "Datenschutz"].every((name) => [...document.querySelectorAll("#page a")].some((a) => a.textContent.startsWith(name)))), "The menu doesn't lead to the imprint, the privacy page and the sources");
expect(await page.evaluate(() => /Version [\d.]+ · Build \d\d\.\d\d\.\d{4}, \d\d:\d\d · \S/.test(document.querySelector("#page").textContent)), "Nothing says which version of the page this is");
await shot("mehr");
await press("#ask");
await shot("hilfe");
await press("#shut");
// Whoever looks for a way to report a mistake gets to the form.
await page.fill("#q", "Fehler melden");
await page.waitForSelector("#hits li[id]");
await page.press("#q", "Enter");
await page.waitForSelector("#post[open]", { timeout: 30_000 }).catch(() => wrong.push("The search for a way to report a mistake doesn't lead to the form"));
await shot("fehler-melden");
await press("#post-shut");
await page.fill("#q", "Marktplatz");
await page.waitForSelector("#hits li");
await page.press("#q", "Enter");
expect(await page.textContent("#title") === "Innenstadt", "The search doesn't know the market square");
await page.fill("#q", "Lange Str");
await page.waitForSelector("#hits li");
await shot("suche");
// Whoever typed with a phone's own keyboard gets no rings for the keys around the map, and whoever steers it with the keys does.
const rings = async (should, when) => { await wait(300); expect(await page.evaluate(() => ["::before", "::after"].every((part) => getComputedStyle(document.querySelector("#city"), part).content !== "none")) === should, `${when}, the map ${should ? "doesn't show" : "still shows"} its rings for the keys`); };
// Without a graphics card the city center takes a while to answer.
await page.locator("#q")[what === "computer" ? "click" : "tap"]({ timeout: 120_000 });
await page.waitForSelector("#hits li");
await page.press("#q", "Enter");
await rings(false, "After a search");
await page.keyboard.press("ArrowLeft");
await rings(true, "After an arrow key");
await tap(what === "computer" ? [900, 300] : [200, 300]);
await rings(false, "After a tap on the map");
await wait(9000);
await shot("strasse");
// The hospital closed. People hear that from the search and from a tap on the building, and shops that closed are gone.
await page.fill("#q", "Marienhospital");
await page.waitForSelector("#hits li");
await shot("krankenhaus-suche");
await page.press("#q", "Enter");
const closed = () => page.evaluate(() => document.querySelector("#sheet.card:not([hidden]) #title")?.textContent === "Marienhospital" && document.querySelector("#page strong")?.textContent === "Krankenhausbetrieb eingestellt" && document.querySelector("#page a")?.href.startsWith("https://www.marienhospital-oelde.de/"));
expect(await closed(), "The search doesn't say that the hospital closed");
await wait(9000);
await shot("krankenhaus");
await press("#close");
expect(await page.evaluate(() => !document.querySelector("#sheet.card:not([hidden])")), "The card of the hospital doesn't close");
await page.evaluate(() => { window.oelde.setCamera({ at: [51.82193, 8.14285], facing: 0, distance: 200, rise: 1.4, lift: 0 }); });
await wait(3000);
await page.evaluate(() => window.oelde.tap(0, 0));
await wait(3000);
expect(await closed(), "A tap on the hospital doesn't say that it closed");
await shot("krankenhaus-tippen");
await page.evaluate(() => window.oelde.select("w257514880"));
await wait(1000);
expect(await page.evaluate(() => !document.querySelector("#page strong")), "The notice of the hospital stays on the next building");
await page.evaluate(() => window.oelde.select("w1357178817"));
await wait(1000);
expect(/Höhe11,5 mFormnachgebaut/.test(await page.textContent("#page")), "The card of the Axtbach-Arena doesn't say how high it is and that it was rebuilt");
const { shops: signs } = await page.evaluate(async () => (await fetch("./places/de/oelde/street.json")).json());
expect(signs.length > 100 && !signs.some((s) => gone.some((g) => g.id === s.id)), "A shop that closed still has its sign");
expect(renamed.every((r) => (signs.find((s) => s.id === r.id)?.name ?? r.now) === r.now), "A shop has its old name on its sign");
// A house with a typing mistake in its name on the map has the right one on its card.
await page.evaluate(() => window.oelde.select("w380278166"));
await page.waitForFunction(() => document.querySelector("#title").textContent === "Zum Burggrafen", null, { timeout: 10_000 }).catch(() => expect(false, "The hotel Zum Burggrafen still has the wrong name"));
// What people need is found by what it is, also in one of the villages.
for (const [text, kind, picture] of [["Tankstelle", "Tankstelle", "tankstelle"], ["Zahnarzt Stromberg", "Zahnarzt, Stromberg", "zahnarzt"], ["Parkplatz Eickhoff", "Parkplatz", "parkplatz"]]) {
  await page.fill("#q", text);
  await page.waitForFunction((k) => [...document.querySelectorAll("#hits li span")].some((s) => s.textContent === k), kind, { timeout: 10_000 }).catch(() => expect(false, `The search for "${text}" finds no ${kind}`));
  await shot(`${picture}-suche`);
  await page.evaluate((k) => [...document.querySelectorAll("#hits li")].find((li) => li.querySelector("span")?.textContent === k)?.click(), kind);
  await wait(5000);
  await shot(picture);
  expect(await page.evaluate((k) => document.querySelector("#sheet.card:not([hidden]) #page .what")?.textContent.startsWith(k), kind), `The card of "${text}" doesn't say what it is`);
}
// A place with hours says them, where they are from, and how to get there. Only a phone has an app for that.
await page.fill("#q", "Recyclinghof");
await page.waitForFunction(() => document.querySelector("#hits li b")?.textContent === "Recyclinghof Oelde");
await page.press("#q", "Enter");
await wait(5000);
await shot("recyclinghof");
expect(await page.evaluate((phone) => { const said = document.querySelector("#page").textContent, links = [...document.querySelectorAll("#page .pair a")].map((a) => a.textContent).join(); return /Am Landhagen 45/.test(said) && /laut oelde\.de/.test(said) && links === (phone ? "Route,Website" : "Website"); }, what === "handy"), "The card of the recycling yard lacks its address, its hours or the way there");
for (const { building, now } of moved) {
  await page.evaluate((id) => window.oelde.select(id), building);
  await wait(2000);
  expect(await page.evaluate(() => { const card = document.querySelector("#sheet.card:not([hidden])"); return !card || (["Haus", "Gebäude"].includes(card.querySelector("#title").textContent) && !/Adresse/.test(card.textContent)); }), `The house that ${now} left still has its name`);
  await page.fill("#q", now);
  await page.waitForSelector("#hits li");
  await page.press("#q", "Enter");
  await wait(5000);
  await shot("umgezogen");
}
await page.fill("#q", "SØR");
await page.waitForSelector("#hits li.none");
expect(await page.locator("#hits li").count() === 1, "The search for a shop that closed lists something else");
await page.press("#q", "Escape");
await page.evaluate(() => { location.hash = "burg-stromberg"; });
await wait(12000);
await shot("stromberg");
expect(await page.textContent("#title") === "Burg Stromberg", "The link to Burg Stromberg does not open its card");
await press("#page [aria-label^='Weiter: ']");
await wait(1000);
expect(await page.textContent("#title") === "Kreuzkirche" && await page.textContent("#back span") === "Orte", "The card of a sight doesn't lead to the next one, or back to the places");
await page.evaluate(() => { location.hash = "alte-post"; });
await wait(8000);
const [near, still] = await page.evaluate(() => { const far = () => Math.round(window.oelde.gaze().goal.distance), before = far(); document.querySelector("#turn").click(); return [before, far()]; });
expect(near === still, `Turning the map at the Alte Post moves the view from ${near} to ${still} meters away`);
if (what !== "quer") {
  await page.waitForFunction(() => window.oelde.buses(), null, { timeout: 120_000 });
  await page.fill("#q", "Olympiahalle");
  await page.waitForSelector("#hits li");
  // With the arrow keys, as people without a mouse do it.
  const steps = await page.evaluate(() => [...document.querySelectorAll("#hits li span")].findIndex((kind) => /^Haltestelle/.test(kind.textContent)));
  for (let i = 0; i < steps; i++) await page.press("#q", "ArrowDown");
  const chosen = await page.textContent("#hits li[aria-selected=true] b");
  await page.press("#q", "Enter");
  expect(await page.inputValue("#q") === chosen, `The search opens "${await page.inputValue("#q")}" instead of "${chosen}"`);
  await wait(12000);
  await shot("haltestelle");
  // The stops have marks only while the theme of the buses is on. A stop that nobody sees doesn't answer a tap either. At night no bus is in the way.
  const [lat, lon] = await page.evaluate(() => window.oelde.gaze().goal.at), marked = () => page.evaluate(async (at) => {
    const { oelde } = window, card = document.querySelector("#city [role=dialog]");
    oelde.buses(Date.now() / 1000 + 12 * 3600, 0); oelde.setCamera({ at, facing: 0, distance: 320, rise: 1.2, lift: 0 });
    for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
    for (let y = 0; y > -0.4 && !card.childElementCount; y -= 0.02) oelde.tap(0, y);
    const found = card.childElementCount > 0; oelde.select(null); card.querySelector("button[aria-label='Schließen']")?.click();
    return found;
  }, [lat, lon]);
  await press("#city [role=dialog] button[aria-label='Schließen']");
  expect(!await marked(), "The map marks the stops although nobody chose the theme of the buses");
  await page.evaluate(() => window.oelde.setCamera({ at: [51.8255, 8.1435], facing: 62, distance: 270, rise: 0.2 }));
  await theme("Busse und Bahn");
  // On a phone the map keeps most of the screen, the view rises over what the theme shows, and people pull the sheet up for the rest.
  const share = () => page.evaluate(() => document.querySelector("#sheet").offsetHeight / document.querySelector("#view").offsetHeight), before = await share();
  await page.waitForFunction(() => window.oelde.gaze().goal.rise > 0.9 && window.oelde.gaze().goal.distance > 1400, null, { timeout: 30_000 }).catch(() => wrong.push("The view doesn't rise over a theme"));
  if (what === "handy") {
    expect(before < 0.4, `The sheet of a theme takes ${Math.round(before * 100)} % of the map`);
    await shot("thema-busse");
    await press("#pull"); await rests();
    expect(await share() > before + 0.1 && await page.getAttribute("#pull", "aria-expanded") === "true", "The sheet of a theme doesn't open all the way");
    await press("#pull"); await rests();
    expect(Math.abs(await share() - before) < 0.02, "The sheet of a theme doesn't go down again");
  } else expect(await page.evaluate(() => document.querySelector("#pull").hidden), "The sheet beside the map has a button to pull it up");
  expect(await page.locator("#page .legend button").count() > 10, "The theme of the buses lists no lines");
  await page.evaluate(() => { const all = window.oelde.buses(); all.open({ stop: all.stops[0].stop }); });
  await wait(1500);
  await press("#city [role=dialog] button[aria-label='Schließen']");
  await wait(1500);
  await shot("linien");
  expect(await marked(), "The theme of the buses doesn't mark the stops");
  // Someone who taps a bus rides along, until they choose something else.
  await page.evaluate(() => { window.oelde.buses(Date.now() / 1000, 0); });
  await wait(1500);
  const at = await page.evaluate(() => { const { oelde } = window, [bus] = oelde.buses().buses, [lat, lon] = oelde.place.center, spot = [lat - bus.z / 111320, lon + bus.x / (111320 * Math.cos((lat * Math.PI) / 180))]; oelde.setCamera({ at: spot, facing: 0, distance: 220, rise: 1.4, lift: 0 }); return spot; });
  await wait(3000);
  const rides = await page.evaluate(() => { const card = document.querySelector("#city [role=dialog]"); for (let y = 0.5; y > -0.7 && !card.childElementCount; y -= 0.02) window.oelde.tap(0, y); return card.childElementCount > 0; });
  expect(rides, `No tap reaches the bus at ${at}`);
  await wait(1000);
  await page.evaluate(() => window.oelde.select("w257514880"));
  await wait(2000);
  const off = await page.evaluate(() => { const { at: [lat, lon] } = window.oelde.gaze().goal; return Math.hypot((lat - 51.82806) * 111320, (lon - 8.14269) * 68800); });
  expect(off < 60, `The view stays with the bus, ${Math.round(off)} meters from the building someone chose`);
  // A tap on a street that someone counted says how much drives there, and more is on the way at noon than at night.
  await page.evaluate(() => { window.oelde.select(null); window.oelde.setCamera({ at: [51.811, 8.1336], facing: 38, distance: 260, rise: 1.2, lift: 0 }); });
  await wait(5000);
  const street = await tapDown(0.5, -0.7);
  expect(/In der Geist \(L 793\)/.test(street) && /11\.400 Fahrzeuge/.test(street) && /Gezählt\s*2021/.test(street), `A tap on In der Geist says "${street}"`);
  await wait(1500);
  await shot("verkehr");
  const [night, noon] = await page.evaluate(async () => { const many = []; for (const h of [3, 12]) { window.oelde.trafficAt(h * 3600); for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame); many.push(window.oelde.trafficAt().vehicles); } return many; });
  expect(noon > 700 && night > 50 && night < noon / 3, `${noon} vehicles drive at noon and ${night} at night`);
  // How old the homes are: the squares lie over the city, a tap opens one, and a time shows only its own.
  await page.evaluate(() => { window.oelde.select(null); window.oelde.setCamera({ at: [51.8225, 8.1535], facing: 0, distance: 420, rise: 1.2, lift: 0 }); });
  await theme("Alter der Häuser");
  // On a large screen without a graphics card a picture takes over a second, and the colors of all roofs almost a minute.
  const areas = (ok, text, arg = null) => page.waitForFunction(ok, arg, { timeout: 180_000 }).catch(() => wrong.push(text));
  await areas(() => window.oelde.areaStatus()?.on === 1, "The squares with the age of the homes don't appear");
  expect(await page.evaluate(() => window.oelde.fields().season === null), "The crops stay under the squares with the age of the homes");
  expect(await page.evaluate(() => [...document.querySelectorAll("#page .swatches button")].every((b) => b.offsetHeight >= 44 && b.scrollWidth <= b.offsetWidth)), "The times don't fit on their buttons");
  await wait(5000);
  await shot("alter");
  await page.evaluate(() => window.oelde.tap(0, 0));
  await areas(() => document.querySelectorAll("#sheet.card .bars li").length > 0, "A tap on a square doesn't say how old its homes are");
  expect(/^(Meist|Aus vielen)/.test(await page.textContent("#title")) && /Etwa \d+ Wohnhäuser/.test(await page.textContent("#page")), "The card of a square has the wrong words");
  await wait(2000);
  await shot("alter-feld");
  await press("#back");
  const alone = await page.evaluate(() => { document.querySelector("#page .swatches button:nth-child(5)").click(); return new Promise((done) => setTimeout(() => done(window.oelde.areaStatus().layers), 1500)); });
  expect(alone === 1, `One time alone shows ${alone} colors`);
  expect(/1970er Jahren/.test(await page.textContent("#page")), "The theme doesn't name the time someone chose");
  await press("#chips .on button + button");
  await areas(() => window.oelde.areaStatus().on === 0 && window.oelde.fields().season !== null, "The squares stay after their theme is off, or the crops don't come back");
  // The ways to what people need every day: the file only comes with the theme, each goal and each way to get there has its own colors and its own share of people, and a tap opens all of them.
  expect(!ways, "The ways to shops load before someone wants to see them");
  await page.evaluate(() => window.oelde.setCamera({ at: [51.8225, 8.1535], facing: 0, distance: 420, rise: 1.2, lift: 0 }));
  await theme("Wege im Alltag");
  const said = (what) => areas((words) => document.querySelector("#page").textContent.includes(words), `The ways don't say "${what}"`, what);
  await areas(() => window.oelde.areaStatus()?.on === 1, "The squares with the ways don't appear");
  await said("erreichen einen Supermarkt in 10 Minuten zu Fuß");
  expect(await page.evaluate(() => { const all = [...document.querySelectorAll("#page .picks :is(select, button)")], page = document.querySelector("#page").getBoundingClientRect(); return all.length === 5 && all.every((b) => b.offsetHeight >= 44 && b.offsetWidth >= 44 && b.scrollWidth <= b.offsetWidth && b.getBoundingClientRect().right <= page.right); }), "The goals and the ways to get there don't fit beside each other");
  await wait(5000);
  await shot("wege");
  await named("Auto");
  await said("Alle erreichen einen Supermarkt in 10 Minuten mit dem Auto");
  await page.evaluate(() => { window.list = document.querySelector("#page select"); window.list.focus(); });
  await page.selectOption("#page select", "Haltestelle");
  await said("erreichen eine Haltestelle in 10 Minuten zu Fuß");
  expect(await page.evaluate(() => document.activeElement === window.list && window.list.isConnected && [...document.querySelectorAll("#page .picks button")].map((b) => b.disabled).join() === "false,false,true,true"), "Whoever chose a stop loses the list, or can choose a way that nobody counted");
  await page.selectOption("#page select", "Hausarzt");
  await named("Rad");
  await said("erreichen eine Hausarztpraxis in 10 Minuten mit dem Rad");
  await wait(2000);
  await shot("wege-rad");
  await page.evaluate(() => window.oelde.tap(0, 0));
  await areas(() => { const cells = [...document.querySelectorAll("#sheet.card .cross td")].map((c) => c.textContent); return cells.length === 21 && cells.filter((c) => /\d/.test(c)).length === 18 && cells.filter((c) => c === "–").length === 2; }, "A tap on a square doesn't say how long all the ways take");
  expect(await page.evaluate(() => { const box = document.querySelector("#page"); return box.scrollWidth <= box.clientWidth && [...box.querySelectorAll(".cross td")].every((c) => c.offsetHeight < 36); }), "The table with the ways is wider than its card, or breaks a cell into two lines");
  await wait(2000);
  await shot("wege-feld");
  await press("#chips .on button + button");
  await areas(() => window.oelde.areaStatus().on === 0, "The squares with the ways stay after their theme is off");
  const calendar = JSON.parse(readFileSync(join(root, "eigene-seite/naturkalender.json"), "utf8"));
  // The calendar of nature: without it a tap on a field says how large it is. It opens in April, each year has its own day for the same field, and a sign leads to its day.
  expect(!nature, "The calendar loads before someone wants to see it");
  await page.evaluate(() => { window.oelde.setCamera({ at: [51.79111, 8.10004], facing: 0, distance: 700, rise: 1.1, lift: 0 }); window.oelde.tap(); });
  await areas(() => /raps$/.test(document.querySelector("#sheet.card #title")?.textContent) && /Gemeldet/.test(document.querySelector("#page").textContent), "A tap on a field without a theme doesn't open the card of the fields");
  await theme("Naturkalender");
  await areas(() => /25\. April 2026/.test(document.querySelector("#chips .on").textContent) && /früher dran als 1976/.test(document.querySelector("#page").textContent), "The calendar doesn't open in April 2026, or doesn't compare it with 1976");
  expect(nature, "The file of the calendar has another name now, so nothing says any more that it loads too early");
  expect(await page.evaluate(() => [...document.querySelectorAll("#page .step button")].length === 2 && [...document.querySelectorAll("#page .step button")].every((b) => b.offsetHeight >= 44 && b.scrollWidth <= b.offsetWidth)), "The two years don't fit on their buttons");
  await wait(4000);
  await shot("natur");
  await page.evaluate(() => [...document.querySelectorAll("#page .step button")].find((b) => b.textContent === "1976").click());
  await areas(() => /25\. April 1976/.test(document.querySelector("#chips .on").textContent), "The calendar doesn't change to 1976");
  await wait(4000);
  await shot("natur-1976");
  await page.evaluate(() => { const list = [...document.querySelectorAll("#page button")]; list.find((b) => /^Raps blüht/.test(b.textContent))?.click() ?? list.find((b) => /blüht/.test(b.textContent)).click(); });
  await areas(() => !/25\. April/.test(document.querySelector("#chips .on").textContent), "A sign doesn't lead to its day");
  await page.evaluate(() => { window.oelde.setCamera({ at: [51.79111, 8.10004], facing: 0, distance: 700, rise: 1.1, lift: 0 }); window.oelde.tap(); });
  await areas((days) => document.querySelector("#sheet.card #page")?.textContent.includes(days), "The card of a field doesn't name its days in both years", [0, 1].map((y) => `${calendar.years[y]} am ${wordsOf(calendar.signs["rape.bloom"][y])}`).join(", "));
  await wait(1500);
  await shot("natur-feld");
  await press("#chips .on button + button");
  await areas(() => !document.querySelector("#chips .on") && window.oelde.fields().season !== null, "The calendar stays after its theme is off");
  // The land-use plans: where they lie over each other the newest opens and names the others, the list leads to one that the town works on, and the other kind has a button.
  await page.evaluate(() => window.oelde.setCamera({ at: [51.8372, 8.161], facing: 0, distance: 420, rise: 1.05, lift: 5 }));
  await theme("Bauleitpläne");
  await areas(() => window.oelde.areaStatus()?.on === 1 && window.oelde.areaStatus().lined > 1000, "The land-use plans don't appear");
  expect(await page.evaluate(() => [...document.querySelectorAll("#page button")].every((b) => b.offsetHeight >= 44 && b.scrollWidth <= b.offsetWidth)), "The buttons of the land-use plans don't fit");
  await wait(3000);
  await shot("plaene");
  // The map draws the spot it looks at a tenth of its height below the middle.
  await page.evaluate(() => window.oelde.tap());
  await areas(() => document.querySelector("#sheet.card #title")?.textContent.startsWith("Nr. 126"), "A tap on a plan doesn't open the newest one there");
  expect(/nicht verbindlich/.test(await page.textContent("#page")) && /Hier liegen auch.*Axthausen/s.test(await page.textContent("#page")) && await page.evaluate(() => document.querySelector("#page .link a").href.startsWith("https://www.o-sp.de/oelde/plan?pid=")), "The card of a plan doesn't name the other plans there, the town or that it isn't binding");
  await shot("plan");
  await page.fill("#q", "Bebauungsplan 1");
  await page.waitForSelector("#hits li:nth-child(8)");
  expect(await page.evaluate(() => { const list = document.querySelector("#hits").getBoundingClientRect(); return document.elementFromPoint(list.left + 60, list.bottom - 20)?.closest("#hits") !== null; }), "The card lies over what the search found");
  await shot("plan-suche");
  await page.fill("#q", "");
  await press("#back");
  await page.evaluate(() => [...document.querySelectorAll("#page button")].find((b) => b.textContent === "Flächennutzung").click());
  await areas(() => window.oelde.areaStatus().areas < 100, "The changes of the land-use plan don't appear");
  await begins("57. Änderung");
  await areas(() => /57. Änderung/.test(document.querySelector("#sheet.card #title")?.textContent), "The list of the land-use plans doesn't open one");
  await wait(3000);
  await shot("plan-liste");
  await press("#chips .on button + button");
  await areas(() => window.oelde.areaStatus().on === 0, "The land-use plans stay after their theme is off");
  // The monuments: their light rises, a tap opens the church on the market, the old border wall has a button for its 14 pieces, one of them in two parts, and the search knows the last street pump.
  await page.evaluate(() => window.oelde.setCamera({ at: [51.82568, 8.14418], facing: 0, distance: 420, rise: 1.05, lift: 5 }));
  await theme("Denkmäler");
  await areas(() => { const s = window.oelde.areaStatus(); return s?.on === 1 && s.dots > 100 && s.glow.risen === 1; }, "The monuments don't appear");
  expect(await page.evaluate(() => [...document.querySelectorAll("#page button")].every((b) => b.offsetHeight >= 44 && b.scrollWidth <= b.offsetWidth)), "The buttons of the monuments don't fit");
  await page.evaluate(() => window.oelde.setCamera({ at: [51.82568, 8.14418], facing: 0, distance: 220, rise: 1.05, lift: 5 }));
  await wait(3000);
  await shot("denkmaeler");
  await tapDown(0, -0.4);
  await areas(() => document.querySelector("#sheet.card #title")?.textContent === "St. Johannes", "A tap on the church doesn't open its card");
  expect(/Baudenkmal Nr. 8/.test(await page.textContent("#page")) && /Denkmalliste/.test(await page.textContent("#page")), "The card of a monument has the wrong words");
  await shot("denkmal");
  await press("#back");
  await page.evaluate(() => [...document.querySelectorAll("#page button")].find((b) => b.textContent === "Landwehr").click());
  await areas(() => window.oelde.areaStatus().areas === 15 && window.oelde.areaStatus().glow.risen === 1, "The old border wall doesn't stand alone");
  await begins("Landwehr im Sundern");
  await areas(() => /verboten/.test(document.querySelector("#sheet.card #page")?.textContent), "The card of the old border wall doesn't say that nobody may dig there");
  await wait(5000);
  await shot("landwehr");
  await page.fill("#q", "Straßenpumpe Esting");
  await page.waitForSelector("#hits li:first-child b");
  await page.press("#q", "Enter");
  await areas(() => document.querySelector("#sheet.card #title")?.textContent === "Straßenpumpe am Estinghauserhof" && window.oelde.areaStatus().areas > 150, "The search doesn't open a monument");
  // Its flight takes the view along for three seconds, whoever moves it meanwhile.
  await wait(4000);
  await press("#chips .on button + button");
  await areas(() => window.oelde.areaStatus().on === 0, "The monuments stay after their theme is off");
  // A rebuilt cross opens its card without the theme too, although it is thinner than a finger, and „Heranzoomen“ leads right in front of it. The tap that opens the card presses nothing on it.
  await page.evaluate(() => { const at = [51.82721, 8.10986]; window.oelde.setCamera({ at, facing: 0, distance: 60, rise: 0.4, lift: window.oelde.knoll(at) + 1.2 }); });
  await wait(4000);
  await tap(await page.evaluate(() => { const r = document.querySelector("#city canvas").getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.6]; }));
  await areas(() => document.querySelector("#sheet.card #title")?.textContent === "Kruzifix am Haus-Geist-Weg", "A tap on a rebuilt cross doesn't open its card");
  await wait(1000);
  expect(await page.evaluate(() => !document.querySelector("dialog[open]") && [...document.querySelectorAll("#page button")].every((b) => b.offsetHeight >= 44 && b.scrollWidth <= b.offsetWidth)), "The tap on the cross pressed a button too, or the buttons of its card don't fit");
  await named("Heranzoomen");
  await areas(() => window.oelde.gaze().cam.distance < 8 && document.querySelector("#sheet.card #title")?.textContent === "Kruzifix am Haus-Geist-Weg", "The button doesn't lead up to the cross");
  await shot("kruzifix");
  await press("#sheet.card #close");
  // The search leads to the castle that we rebuilt, not only to its place on the map. „Heranzoomen“ brings all of it closer, and on a phone the card leaves room for that. The thin wall of the other castle wins over the ground around it.
  await page.fill("#q", "Haus Geist");
  await areas(() => document.querySelector("#hits li:first-child b")?.textContent === "Haus Geist", "The search doesn't know the castle");
  await press("#hits li:first-child");
  await areas(() => document.querySelector("#sheet.card #title")?.textContent === "Haus Geist" && [...document.querySelectorAll("#page button")].some((b) => b.textContent === "Heranzoomen"), "The search doesn't open the castle as a monument");
  await wait(4000);
  const far = await page.evaluate(() => window.oelde.gaze().goal.distance);
  await named("Heranzoomen");
  await wait(3000);
  expect(await page.evaluate((far) => window.oelde.gaze().goal.distance < far * 0.92 && (matchMedia("(min-width:900px)").matches || document.querySelector("#sheet").offsetHeight <= 264), far), "The button doesn't bring the castle closer, or the card stays in front of it");
  await shot("haus-geist");
  await page.evaluate(() => { const at = [51.79925, 8.203143]; window.oelde.setCamera({ at, facing: 0, distance: 120, rise: 0.5, lift: window.oelde.knoll(at) + 3 }); });
  await wait(4000);
  await tap(await page.evaluate(() => { const r = document.querySelector("#city canvas").getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.6]; }));
  await areas(() => document.querySelector("#sheet.card #title")?.textContent === "Burgmauer Stromberg", "A tap on the castle wall opens the ground around it");
  await press("#chips .on button + button");
  await areas(() => window.oelde.areaStatus().on === 0, "The monuments stay after their theme is off");
  // The solar power of the roofs: its file only comes with the theme, a tap opens the card of the house, and one color shows alone.
  expect(!roofs, "The roofs load before someone wants to see them");
  await page.evaluate(() => { window.oelde.select(null); window.oelde.setCamera({ at: [51.8262, 8.1436], facing: 20, distance: 150, rise: 0.8, lift: 0 }); });
  await theme("Solarpotenzial");
  await areas(() => { const s = window.oelde.roofStatus(); return s?.on === 1 && s.made === s.squares; }, "The colors of the roofs don't appear");
  expect(roofs, "The file of the roofs has another name now, so nothing says any more that it loads too early");
  expect(await page.evaluate(() => [...document.querySelectorAll("#page .swatches button")].every((b) => b.offsetHeight >= 44 && b.scrollWidth <= b.offsetWidth)), "The yields don't fit on their buttons");
  expect(/ersetzt keine Beratung/.test(await page.textContent("#page")), "The theme of the roofs doesn't say that it is no advice");
  await wait(3000);
  await shot("solarpotenzial");
  await tapDown(0.5, -0.7);
  await areas(() => /Module hin/.test(document.querySelector("#sheet.card")?.textContent), "A tap on a roof doesn't say how much power it could give");
  expect(/bis zu [\d.,]+ Kilowatt/.test(await page.textContent("#page")) && /ersetzt keine Beratung/.test(await page.textContent("#page")), "The card of a roof has the wrong words");
  await wait(1500);
  await shot("solarpotenzial-haus");
  await press("#back");
  await page.evaluate(() => document.querySelector("#page .swatches button").click());
  await wait(1500);
  await shot("solarpotenzial-eine-farbe");
  expect(/850 oder mehr/.test(await page.textContent("#page")), "The theme of the roofs doesn't name the yield someone chose");
  await press("#chips .on button + button");
  await areas(() => { const s = window.oelde.roofStatus(); return s.on === 0 && s.made === 0; }, "The colors of the roofs stay after their theme is off");
  // The routes: a list for cycling and one for walking, a junction that people tap on the map, a route from the list and one from the search.
  await theme("Rad und Wandern");
  await wait(3000);
  const { cycled, junctions } = await page.evaluate(() => { const { routes, nodes } = window.oelde.trails(); return { cycled: routes.filter((r) => r.kind !== "foot").length, junctions: nodes.length }; });
  expect(cycled > 4 && junctions > 11 && await page.locator("#page .legend li").count() === cycled && (await page.textContent("#page")).includes(` ${junctions} Knotenpunkte`), "The theme of the routes doesn't list the cycling routes and the junctions");
  await shot("touren");
  await page.evaluate(() => { const { nodes } = window.oelde.trails(); window.oelde.setCamera({ at: nodes.find((n) => n.ref === "73").at, facing: 0, distance: 900, rise: 1, lift: 6 }); if (matchMedia("(max-width:899px)").matches) document.querySelector("#close").click(); });
  await wait(3000);
  const sign = await aimed();
  await tap(sign);
  await wait(1500);
  await shot("knotenpunkt");
  expect(await page.evaluate(() => document.querySelector("#sheet.card:not([hidden]) #title")?.textContent === "Knotenpunkt 73" && window.oelde.trails().chosen === "73"), "A tap on the sign of a junction does not open its card");
  await theme("Rad und Wandern");
  await page.evaluate(() => document.querySelectorAll("#page .pair button")[1].click());
  await press("#page .legend button");
  await wait(3000);
  expect(await page.evaluate(() => /^X22 /.test(document.querySelector("#title").textContent) && window.oelde.trails().on === "foot" && window.oelde.trails().chosen === "x22"), "A walking route from the list does not open its card");
  await shot("wanderweg");
  await press("#chips .on button + button");
  expect(await page.evaluate(() => window.oelde.trails().on === null && !document.querySelector("#sheet.card:not([hidden])")), "The routes stay on the ground after their theme is off");
  // Every theme closes with the ×, tapped where people tap it, and goes off with the × beside its name. The A2 has nothing to say here, only a button to try again.
  await page.route("**/live/a2", (r) => r.fulfill({ json: { at: 0, now: Date.now(), next: 1, keep: 900, failed: true, data: null } }));
  await closing(await tiles());
  // The city's border, and the button that goes up until all of it is in view.
  await theme("Stadtgrenze");
  // Without a graphics card, the first picture of the whole city takes a while on a large screen, and the click waits for it.
  await page.locator("#page button", { hasText: "Ganze Stadt" }).click({ timeout: 120_000 });
  await wait(8000);
  await shot("grenze");
  expect(await page.evaluate(async () => (await window.oelde.border()).on && window.oelde.gaze().goal.distance > 26_000), "The city's border doesn't show as a whole");
  await press("#chips .on button + button");
  expect(await page.evaluate(async () => !(await window.oelde.border()).on), "The city's border stays after its theme is off");
  // The A2 with made-up messages, because mostly nothing is reported so close to Oelde.
  if (await page.evaluate(() => Boolean(document.querySelector("#about-a2")))) {
    await page.route("**/live/a2", (r) => r.fulfill({ json: { at: Date.now(), now: Date.now(), next: 300, keep: 900, failed: false, data: [
      { id: "jam", kind: "jam", from: "Herzebrock-Clarholz", to: "Oelde", toward: "Dortmund", long: 2400, since: "2026-12-27T17:41", delay: 14, still: true, line: [[51.82225, 8.182], [51.82043, 8.17568], [51.81866, 8.16931], [51.81685, 8.16298], [51.81516, 8.15657], [51.81358, 8.15008]] },
      { id: "works", kind: "works", from: "Beckum", to: "Oelde", toward: "Hannover", long: 1600, until: "2027-01-29T20:00", limit: 80, lanes: [true, true, false], free: 2, why: "Fahrbahnerneuerung", line: [[51.80562, 8.12517], [51.80697, 8.13178], [51.80916, 8.13777], [51.81157, 8.14355], [51.81224, 8.14561]] },
      ...["Hamm", "Rhynern", "Herford", "Bad Oeynhausen", "Porta Westfalica"].map((from, i) => ({ id: `far-${i}`, kind: "works", from, to: "Bielefeld", toward: "Hannover", long: 900, until: "2027-03-01T20:00", lanes: [true, true, true], free: 3, at: [51.7, 7.9] })),
    ] } }));
    await theme("Autobahn A2");
    await page.waitForFunction(() => document.querySelectorAll("#page .items button").length === 2, null, { timeout: 60_000 }).catch(() => wrong.push("The made-up messages on the A2 aren't in its theme"));
    await wait(1500);
    await shot("a2");
    expect(await page.locator("#page .items li").count() === 8, "The theme of the A2 doesn't list what is farther away");
    await press("#page .items button");
    await wait(8000);
    await shot("a2-stau");
    expect(/^Stau, 14 Minuten/.test(await page.textContent("#title")), "The view of a jam does not open its card");
    await press("#chips .on button + button");
    await page.waitForFunction(async () => !document.querySelector("#sheet.card:not([hidden])") && !(await window.oelde.road()).length, null, { timeout: 15_000 }).catch(() => wrong.push("The messages of the A2 stay after its theme is off"));
  }
  // One theme takes the place of the other, and a turbine opens its card.
  await theme("Felder");
  expect(await page.locator("#page .legend li").count() > 5, "The theme of the fields lists no crops");
  await theme("Windräder");
  expect(await page.evaluate(() => document.querySelector("#title").textContent === "Windräder" && document.querySelectorAll("#chips .on").length === 1 && document.querySelector("#chips .on").textContent === "Windräder"), "The wind turbines don't take the place of the fields");
  await shot("thema-wind");
  await windPlan();
  await press("#page .pair button");
  await wait(8000);
  await shot("windrad");
  expect(/^Windrad /.test(await page.textContent("#title")), "The view of a wind turbine does not open its card");
  expect(await page.evaluate(() => window.oelde.turbines().on), "No dots stand over the wind turbines while their button is on");
  // From far away the dot is what people tap.
  await page.evaluate(() => { const [t] = window.oelde.turbines().all; window.oelde.select(null); window.oelde.setCamera({ at: t.at, facing: 38, distance: 1500, rise: 0.4, lift: t.tip + 12 }); });
  await wait(3000);
  expect(await page.evaluate(() => !document.querySelector("#sheet.card:not([hidden])")), "The card of a wind turbine stays after someone let go of it");
  const spot = await aimed();
  await tap(spot);
  await wait(1500);
  await shot("windpunkt");
  expect(await page.evaluate(() => /^Windrad /.test(document.querySelector("#sheet.card:not([hidden]) #title")?.textContent)), "A tap on the dot of a wind turbine does not open its card");
  await press("#chips .on button + button");
  expect(await page.evaluate(() => !window.oelde.turbines().on && !document.querySelector("#chips .on") && !document.querySelector("#sheet.card:not([hidden])")), "The dots of the wind turbines stay after their theme is off");
  await lines();
}
// The solar plants come last, because their modules wait for every roof.
await page.waitForFunction(() => window.oelde.solar(), null, { timeout: 120_000 });
// Two quick taps come closer and open nothing. The finger that stays down after the second one goes back out when it moves up. The buttons for that wait behind "Ansicht".
if (what !== "computer") {
  const [before, twice, up, card] = await page.evaluate(async () => {
    const c = document.querySelector("#city canvas"), r = c.getBoundingClientRect(), x = r.left + r.width * 0.4, y = r.top + r.height * 0.6, pause = (ms) => new Promise((done) => setTimeout(done, ms));
    const go = (type, up = 0) => c.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: "touch", isPrimary: true, bubbles: true, buttons: 1, clientX: x, clientY: y - up })), tap = () => { go("pointerdown"); go("pointerup"); }, far = () => window.oelde.gaze().goal.distance;
    const card = () => document.querySelector("#sheet.card:not([hidden]) #title")?.textContent, open = card();
    c.setPointerCapture = () => {};
    window.oelde.setCamera({ at: window.oelde.gaze().goal.at, facing: 0, distance: 900, rise: 0.9, lift: 0 });
    await pause(1500);
    const said = [far()];
    tap(); tap(); said.push(far());
    await pause(1000);
    tap(); go("pointerdown"); for (let i = 1; i <= 10; i++) go("pointermove", i * 10); go("pointerup", 100); said.push(far());
    await pause(1000);
    return [...said, card() !== open];
  });
  expect(twice < before * 0.65 && up > twice * 1.5 && !card, `Two quick taps go from ${before.toFixed(0)} m to ${twice.toFixed(0)} m, and a finger that moves up to ${up.toFixed(0)} m${card ? ", and another card opens" : ""}`);
  expect(await page.evaluate(() => !document.querySelector("#in").offsetParent && document.querySelector("#looks").contains(document.querySelector("#in"))), "The buttons to zoom take room on a phone");
}
// On a phone the map is free now. With "Ansicht" open, and "Umsehen" that comes with the location, there are as many buttons as there can be.
await page.evaluate((phone) => { document.querySelector("#peek").hidden = !phone; const b = document.querySelector("#look"); if (b.offsetParent) b.click(); }, what !== "computer");
const { viewport } = SCREENS[what];
for (const [width, height] of { handy: [[390, 844], [360, 640], [320, 568]], quer: [[844, 390], [667, 375], [568, 320]] }[what] ?? [[viewport.width, viewport.height]]) {
  await page.setViewportSize({ width, height });
  await wait(300);
  // The corners of a chip are round, so there the middle of each edge counts.
  const covered = await page.evaluate(() => [...document.querySelectorAll("#find input, #tools button, #chips button, #menu button")].filter((b) => b.getClientRects().length).flatMap((b) => {
    const r = b.getBoundingClientRect(), spots = b.closest("#chips") ? [[0.1, 0.5], [0.9, 0.5], [0.5, 0.1], [0.5, 0.5], [0.5, 0.9]] : [[0.1, 0.1], [0.9, 0.1], [0.5, 0.5], [0.1, 0.9], [0.9, 0.9]];
    const over = spots.map(([x, y]) => document.elementFromPoint(r.left + r.width * x, r.top + r.height * y)).find((top) => !b.contains(top)), name = b.id || b.textContent;
    return over === undefined ? (b.scrollWidth > b.clientWidth + 1 ? [`${name}, whose words are ${b.scrollWidth - b.clientWidth} pixels too wide`] : []) : [`${name}, with ${over?.id || over?.className || over?.tagName || "the edge of the screen"}`];
  }));
  expect(!covered.length, `On ${width} × ${height}, something covers or cuts ${covered.join(", ")}`);
  if (what !== "computer") expect(await page.evaluate(() => document.querySelector("#credit").offsetHeight < 30), `On ${width} × ${height}, the sources don't fit into one line`);
  // Whoever opens the map in the dark gets a notice and the hint how to move at once. They share a spot, so the hint waits, and both leave the weather free.
  const piled = await page.evaluate(() => {
    const [toast, hint, weather] = ["#toast", "#hint", "#weather"].map((q) => document.querySelector(q)), on = (a, b) => { const [p, q] = [a, b].map((e) => e.getBoundingClientRect()); return p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom; }, wrong = [];
    toast.textContent = "In Oelde ist es gerade dunkel. „Ansicht“ schaltet das Licht um."; hint.textContent = "Ein Finger verschiebt, zwei drehen und zoomen, Doppeltipp holt näher heran";
    if (on(toast, hint) && getComputedStyle(hint).opacity !== "0") wrong.push("the hint");
    if (on(toast, weather)) wrong.push("the weather");
    toast.textContent = "";
    if (getComputedStyle(hint).opacity !== "1") wrong.push("the hint, even when it is gone");
    if (on(hint, weather)) wrong.push("the weather with the hint");
    hint.textContent = "";
    return wrong;
  });
  expect(!piled.length, `On ${width} × ${height}, a notice covers ${piled.join(" and ")}`);
}
await page.setViewportSize(viewport);
await page.evaluate(() => { document.querySelector("#peek").hidden = true; const b = document.querySelector("#look"); if (b.offsetParent) b.click(); });
if (what !== "quer") {
  await theme("Solaranlagen");
  expect(/\d+ größere Anlagen/.test(await page.textContent("#page")), "The theme of the solar plants doesn't say how many there are");
  await press("#page .pair button");
  await wait(8000);
  await shot("solar");
  expect(/^Solar/.test(await page.textContent("#title")), "The view of a solar plant does not open its card");
  await press("#back");
  expect(await page.textContent("#title") === "Solaranlagen", "The way back from the card of a solar plant doesn't lead to its theme");
  await press("#page .pair button");
  await wait(1500);
  await theme("Windräder");
  await wait(1500);
  await shot("solar-dann-wind");
  expect(await page.evaluate(() => !window.oelde.solar().on && window.oelde.turbines().on && document.querySelector("#title").textContent === "Windräder"), "The card of a solar plant stays when the wind turbines take its place");
  await press("#chips .on button + button");
  // A link opens a theme, and the search finds it by another word.
  await page.evaluate(() => { location.hash = "thema=solar"; });
  await wait(500);
  expect(await page.evaluate(() => window.oelde.solar().on), "A link to a theme doesn't open it");
  await page.fill("#q", "Photovoltaik");
  await page.waitForSelector("#hits li");
  expect(await page.textContent("#hits li b") === "Solaranlagen", "The search doesn't know another word for a theme");
  await page.press("#q", "Escape");
  await press("#chips .on button + button");
  // Everything of one kind, the nearest first. From a solar plant far out in the fields, the numbers of the town would lie on top of each other.
  await page.evaluate(() => window.oelde.setCamera({ at: [51.8255, 8.1435], facing: 62, distance: 270, rise: 0.2 }));
  await press("#t-orte");
  await page.evaluate(() => [...document.querySelectorAll("#page .kinds button")].find((b) => b.textContent === "Apotheken").click());
  await page.waitForFunction(() => document.querySelector("#title").textContent === "Apotheken");
  const listed = await page.locator("#page .list button").count(), pins = () => page.evaluate(() => [...document.querySelectorAll("#city button")].filter((b) => /^\d+/.test(b.textContent)).length);
  expect(listed > 3, "The list of pharmacies is empty");
  expect(await pins() === listed, `The map shows ${await pins()} of ${listed} pharmacies`);
  await wait(3000);
  await shot("apotheken");
  // The nearest ones stand between the search and the sheet, and none of them under either.
  const free = await page.evaluate(() => { const box = (s) => document.querySelector(s).getBoundingClientRect(), beside = box("#sheet").width < innerWidth * 0.6; return { top: box("#over").bottom, bottom: beside ? innerHeight : box("#sheet").top, first: [...document.querySelectorAll("#city button")].filter((b) => /^[123]$/.test(b.textContent)).map((b) => b.getBoundingClientRect()).map((r) => [r.top, r.bottom]) }; });
  expect(free.first.length === 3 && free.first.every(([top, bottom]) => top > free.top - 20 && bottom < free.bottom + 4), `The nearest pharmacies aren't all to be seen: ${JSON.stringify(free)}`);
  await press("#page .list button");
  await wait(4000);
  await shot("apotheke");
  expect(await page.evaluate(() => document.querySelector("#sheet").classList.contains("card") && document.querySelector("#back span").textContent === "Apotheken"), "A place from a list opens no card with the way back");
  // A tap on a number opens the same card as the list, and the × of the list takes the numbers off the map. The second one stands south of the first, so with the south up the sheet doesn't cover it.
  const second = await page.evaluate(() => { window.oelde.setCamera({ at: window.oelde.gaze().goal.at, facing: 180, distance: 2600, rise: 1.1, lift: 0 }); document.querySelector("#back").click(); return document.querySelector("#page .list button:nth-child(2) span").textContent; });
  await wait(4000);
  const pin = await page.evaluate(() => { const r = [...document.querySelectorAll("#city button")].find((b) => /^2/.test(b.textContent) && b.style.visibility !== "hidden")?.getBoundingClientRect(); return r && [r.left + r.width / 2, r.top + r.height / 2]; });
  if (!pin) wrong.push("The second pharmacy has no number on the map");
  else {
    await tap(pin);
    await page.waitForFunction((n) => document.querySelector("#sheet.card:not([hidden]) #title")?.textContent === n, second, { timeout: 10_000 }).catch(() => wrong.push(`A tap on the number of ${second} doesn't open its card`));
  }
  await press("#chips .on button + button");
  expect(await pins() === 0 && !(await page.locator("#chips .on").count()), "The numbers stay on the map after their list is off");
  // The way back of the browser closes the card first and then the list, and the page stays.
  await page.fill("#q", "Apotheken");
  await page.waitForSelector("#hits li");
  await page.press("#q", "Enter");
  await page.waitForSelector("#page .list button");
  await press("#page .list button");
  const back = async () => { await wait(2500); await page.goBack({ timeout: 10_000 }).catch(() => {}); await wait(1000); return page.evaluate(() => [Boolean(window.oelde), Boolean(document.querySelector("#sheet.card:not([hidden])")), Boolean(document.querySelector("#chips .on"))].join()); };
  expect(await back() === "true,false,true", "The way back doesn't close the card of a pharmacy, or more than that");
  expect(await back() === "true,false,false", "The way back doesn't close a list, or leaves the page");
  // A house without a name answers too, without saying whose it is.
  const plain = await page.evaluate(async () => { const known = await (await fetch("./places/de/oelde/facts.json")).json(); return Object.entries(known).find(([id, f]) => /^w/.test(id) && !f.name && !f.wikidata)?.[0]; });
  if (plain) { await page.evaluate((id) => window.oelde.select(id), plain); await wait(1500); expect(await page.evaluate(() => /^(Haus|Gebäude)$/.test(document.querySelector("#sheet.card:not([hidden]) #title")?.textContent) && !/Adresse|Teilen/.test(document.querySelector("#page").textContent)), `The house ${plain} doesn't answer a tap, or says too much`); }
}
await page.evaluate(() => { location.hash = "innenstadt"; });
await wait(8000);
await press("#go");
await onFoot();
await wait(3000);
await shot("zu-fuss");
// Whoever walks sees their street and a small map, which grows and takes them somewhere else.
await page.waitForFunction(() => !document.querySelector("#plan").hidden && document.querySelector("#street").textContent, null, { timeout: 60_000 }).catch(() => wrong.push("Nobody on foot sees where they are"));
const stood = await page.textContent("#street");
await press("#grow");
await wait(1500);
await shot("karte-zu-fuss");
expect(await page.evaluate(() => { const r = document.querySelector("#shrink").getBoundingClientRect(); return r.height >= 44 && document.querySelector("#small").offsetWidth > innerWidth * 0.6; }), "The small map doesn't grow, or has no way back");
const place = await page.evaluate(() => { const r = document.querySelector("#small").getBoundingClientRect(); return [r.left + r.width * 0.3, r.top + r.height * 0.6]; });
await tap(place);
await page.waitForFunction((was) => !document.querySelector("#plan").classList.contains("large") && document.querySelector("#street").textContent !== was, stood, { timeout: 60_000 }).catch(() => wrong.push(`A tap on the large map leads nowhere, still "${stood}"`));
// The way back of the browser ends the look through the phone first, and the person still walks.
if (await page.evaluate(() => document.querySelector("#gaze").getClientRects().length > 0)) {
  // This browser has no compass, so the page may read one and hears a phone that someone holds upright.
  await context.grantPermissions(["accelerometer", "gyroscope", "magnetometer"]);
  await page.evaluate(() => { window.held = setInterval(() => dispatchEvent(new DeviceOrientationEvent("deviceorientationabsolute", { alpha: 90, beta: 90, gamma: 0, absolute: true })), 200); });
  await press("#gaze");
  await page.waitForFunction(() => document.querySelector("#gaze").getAttribute("aria-pressed") === "true", null, { timeout: 30_000 }).catch(async () => wrong.push(`Nobody on foot can look through their phone: ${await page.evaluate(() => document.querySelector("#toast")?.textContent)}`));
  await wait(2500);
  await page.goBack({ timeout: 10_000 }).catch(() => {});
  await wait(1500);
  const left = await page.evaluate(() => [document.querySelector("#gaze").getAttribute("aria-pressed"), document.body.classList.contains("roams")].join());
  expect(left === "false,true", `The way back while someone looks through their phone on foot ends with ${left}`);
  await page.evaluate(() => clearInterval(window.held));
  await context.clearPermissions();
}
// Every way to get around loads.
for (const way of await allWays()) await choose(way, 1500);
expect(await page.evaluate(() => ["#menu", "#chips", "#sheet", "#tools"].every((id) => !document.querySelector(id).offsetParent)), "The menu of the map stays while someone roams");
const kept = await page.evaluate(async () => ({ cookies: document.cookie, local: localStorage.length, session: sessionStorage.length, databases: (await indexedDB.databases()).length }));
expect(!kept.cookies && !kept.local && !kept.session && !kept.databases && !(await context.cookies()).length, `keeps something on the device: ${JSON.stringify(kept)}`);
await finish();
