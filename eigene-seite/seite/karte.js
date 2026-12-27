// The page around the map: search, places, hints, walking and sharing. It keeps nothing on the visitor's device and
// asks no other site for anything. The privacy page says so, so keep it true.
import { mountCity } from "opencities/engine";
import { SIGHTS } from "./ziele.js";
import { search } from "./suche.js";
import { askCompass, canLocate, follow } from "./ortung.js";
import { squaresOf, TIMES, titleOf, UNKNOWN } from "./alter.js";
import { hinweise as NOTES } from "../korrekturen.json";

const $ = (id) => document.getElementById(id);
const make = (tag, text = "", set = {}) => Object.assign(document.createElement(tag), { textContent: text }, set);
const WAYS = [["walk", "Gehen"], ["coupe", "Auto"], ["broom", "Besen"], ["balloons", "Ballons"], ["carpet", "Teppich"], ["duck", "Ente"], ["bird", "Großer Vogel"]];
const LIGHTS = [["afternoon", "Tag"], ["sunset", "Abend"], ["night", "Nacht"]];
const SEASONS = [["spring", "Mai"], ["summer", "Juli"], [null, "Luftbild"]];
const CROPS = { wheat: "Weizen", barley: "Gerste", rye: "Roggen und Triticale", oats: "Hafer", maize: "Mais", rape: "Raps", beet: "Rüben", potato: "Kartoffeln", bean: "Bohnen und Erbsen", ley: "Ackergras und Klee", meadow: "Wiesen und Weiden", flowers: "Blühflächen", fallow: "Brache und Randstreifen", vegetable: "Gemüse und Erdbeeren", asparagus: "Spargel", orchard: "Obstbäume", berries: "Beeren", nursery: "Baumschulen", firs: "Weihnachtsbäume", coppice: "Schnellwachsende Hölzer" };
/** Villages of Oelde that this map doesn't reach. */
const OUTSIDE = ["Lette", "Sünninghausen"];
// `bauen.mjs` puts the map's id, center and reach here.
const { id: PLACE, center: CENTER, reach: REACH } = KARTE, WIDE = 111320 * Math.cos((CENTER[0] * Math.PI) / 180);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
/** Only something that people carry around needs to show where they are. */
const carried = matchMedia("(pointer: coarse)").matches && canLocate();
let city = null, me = null, flight = 0, light = 0, bound = null, names = {}, lines = false, buses = false, fields = false, mills = false, plants = false, ages = false;

// Messages.
let slow = 0;
const say = (text, { wait = false, retry = false } = {}) => {
  clearTimeout(slow);
  $("msg").hidden = !text;
  $("msg").replaceChildren(...(wait ? [make("span", "", { className: "wheel" })] : []), make("p", text ?? ""));
  if (retry) $("msg").append(make("button", "Neu laden", { className: "main", onclick: () => location.reload() }));
};
const loading = () => {
  say("Oelde wird geladen …", { wait: true });
  slow = setTimeout(() => say("Oelde wird geladen … Mit langsamem Internet dauert es etwas länger.", { wait: true }), 9000);
};
let toasted = 0;
const toast = (text, long = 3500) => { clearTimeout(toasted); $("toast").textContent = text; toasted = setTimeout(() => { $("toast").textContent = ""; }, long); };
let hinted = 0;
const hint = (text, long = 0) => { clearTimeout(hinted); $("hint").textContent = text ?? ""; $("hint").hidden = !text; if (long) hinted = setTimeout(hint, long); };
const canDraw = () => { try { const gl = document.createElement("canvas").getContext("webgl2"); gl?.getExtension("WEBGL_lose_context")?.loseContext(); return Boolean(gl); } catch { return false; } };

// What stands there.
const inform = ({ name, notice, what = "", rows = [], height, source, link }) => {
  leaveCrops(); leaveMills(); leavePlants(); leaveAges();
  $("info").querySelector("h2").textContent = name;
  $("what").replaceChildren(...(notice ? [make("strong", notice)] : []), what);
  $("spread").replaceChildren(...rows);
  const more = [];
  if (height) { more.push(`Höhe: ${height.toLocaleString("de-DE", { maximumFractionDigits: 1 })} m`); if (/^https?:/.test(source ?? "")) more.push(" (", make("a", "Quelle", { href: source, target: "_blank", rel: "noopener" }), ")"); }
  if (/^https?:/.test(link ?? "")) more.push(more.length ? " · " : "", make("a", "Mehr dazu", { href: link, target: "_blank", rel: "noopener" }));
  $("more").replaceChildren(...more);
  $("info").hidden = false;
  hint();
};
const quiet = () => { $("info").hidden = true; };
/** Tells what changed at a building that people may still expect to be open. */
const warn = ({ name, notice, text, source }) => inform({ name, notice, what: text, link: source });
const picked = (it) => {
  const note = it && NOTES.find((n) => n.building === it.id);
  if (note) return warn(note);
  const name = it && (it.edit?.name ?? it.facts?.name ?? it.business?.name);
  if (!name) return quiet();
  const sight = SIGHTS.find((s) => s.ids.includes(it.id)), [address, link, drawn] = names[it.id] ?? [], height = it.edit?.facts?.height;
  inform({ name, what: [address ?? sight?.line, it.edit || drawn ? "nach Fotos nachgebaut" : "vereinfachte Form"].filter(Boolean).join(" · "), height: height?.value, source: height?.source, link: sight?.link ?? link });
};
$("info").querySelector("button").onclick = () => { quiet(); city?.select(null); city?.areas({ choose: null }); };

/** Closes what belongs to the spot people were looking at: its card, its name on the map and the word in the search. */
const clear = () => { quiet(); $("q").value = ""; city.select(null); city.areas({ choose: null }); city.point(null); city.busLines(lines); };

// Glides from the current view to another. A drag on the map takes over.
const HIGH = 40, poseOf = ([lat, lon, facing, distance, rise, lift = HIGH]) => ({ at: [lat, lon], facing, distance, rise, lift });
const glide = (pose, done) => {
  letGo();
  const { at: [lat, lon], facing, distance, rise, lift } = pose, turn = ++flight, { cam, lift: high } = city.gaze();
  bound = { turn, pose };
  const from = { lat: cam.at[0], lon: cam.at[1], facing: (-cam.angle * 180) / Math.PI, d: Math.log(cam.distance), rise: cam.rise };
  const swing = ((facing - from.facing + 540) % 360 + 360) % 360 - 180;
  const far = Math.hypot((lat - from.lat) * 111320, (lon - from.lon) * WIDE), up = Math.max(0, Math.log(Math.max(far * 0.5, 1)) - Math.max(from.d, Math.log(distance)));
  const long = calm ? 0 : Math.min(3200, 900 + far * 0.6), start = performance.now();
  const step = (now) => {
    if (turn !== flight || me) return;
    const t = long ? Math.min(1, Math.max(0, (now - start) / long)) : 1, k = t * t * (3 - 2 * t), arc = Math.sin(Math.PI * k);
    city.setCamera({ at: [from.lat + (lat - from.lat) * k, from.lon + (lon - from.lon) * k], facing: from.facing + swing * k, distance: Math.exp(from.d + (Math.log(distance) - from.d) * k + up * arc), rise: from.rise + (rise - from.rise) * k + arc * Math.min(0.35, up * 0.2), lift: high + (lift - high) * k });
    if (t < 1) requestAnimationFrame(step); else done?.();
  };
  requestAnimationFrame(step);
};
/** Scrolls the list to a place in it, sideways on a phone and down on a computer. */
const reveal = (b) => {
  const to = b.getBoundingClientRect(), box = $("sights").getBoundingClientRect();
  $("sights").scrollBy({ left: to.left - box.left - 60, top: Math.min(0, to.top - box.top) + Math.max(0, to.bottom - box.bottom), behavior: calm ? "auto" : "smooth" });
};
const mark = (i) => [...$("sights").children].forEach((b, k) => { b.setAttribute("aria-pressed", k === i); if (k === i) reveal(b); });
/** Marks a sight in the list and says what it is. */
const introduce = (i) => { const { name, line, link } = SIGHTS[i]; mark(i); inform({ name, what: line, link }); };
const visit = (i) => { clear(); glide(poseOf(SIGHTS[i].camera)); introduce(i); };
SIGHTS.forEach(({ name, line }, i) => { const b = make("button", name, { disabled: true, onclick: () => visit(i) }); b.append(make("small", line)); b.setAttribute("aria-pressed", "false"); $("sights").append(b); });
const taken = () => { flight++; hint(); };

// Where the visitor is, on a phone or a tablet. The map stays with them and turns, so that up is where they look.
/** Null while it is off. `at` stays null until the phone knows where it is, and `follows` says whether the map goes along. */
let mine = null;
const STATES = { off: "Standort zeigen", seeks: "Standort wird gesucht. Antippen zum Ausschalten", follows: "Standort ausschalten", free: "Zurück zum Standort" };
const showMine = () => { const state = !mine ? "off" : !mine.at ? "seeks" : mine.follows ? "follows" : "free"; $("here").dataset.state = state; $("here").setAttribute("aria-label", STATES[state]); };
/** Tells the map what the phone knows by now. */
const tell = () => city.here(mine && { at: mine.at, accuracy: mine.accuracy, facing: mine.facing ?? mine.course }, mine?.follows);
const letGo = () => { if (mine) mine.arrive = null; if (!mine?.follows) return; mine.follows = false; tell(); showMine(); };
const stopHere = (why) => { if (!mine) return; mine.stop?.(); clearTimeout(mine.wait); mine = null; tell(); hint(); showMine(); if (why) toast(why, 7000); };
/** Close enough to see the houses around, or as far away as the reading may be off, in meters. */
const around = (accuracy) => Math.min(2500, Math.max(260, accuracy * 4));
const goHere = () => {
  const self = mine, { cam } = city.gaze(), again = self.shown, facing = self.facing ?? self.course ?? (-cam.angle * 180) / Math.PI, distance = again ? Math.min(900, cam.distance) : around(self.accuracy);
  clear(); mark(-1);
  const arrive = () => {
    if (mine !== self) return;
    Object.assign(self, { follows: true, shown: true, arrive: null, chosen: again ? null : distance });
    bound = null;
    tell(); showMine();
    if (self.facing !== null) return hint("Die Karte dreht sich mit. Verschieben löst sie.", 7000);
    // The compass may need a moment longer than the first spot.
    clearTimeout(self.wait);
    self.wait = setTimeout(() => { if (self.follows) hint(self.facing !== null ? "Die Karte dreht sich mit. Verschieben löst sie." : self.compass ? "Dieses Gerät meldet keine Himmelsrichtung. Die Karte dreht sich nur beim Gehen." : "Ohne Zugriff auf Bewegung und Ausrichtung dreht sich die Karte nur beim Gehen.", 7000); }, 2500);
  };
  glide({ at: self.at, facing, distance, rise: again ? cam.rise : 0.9, lift: 4 }, arrive);
  self.arrive = arrive;
};
/** A button that zooms or tilts works on the way to the spot too: the view is there at once, instead of stopping halfway. */
const hurry = () => { if (mine?.arrive && bound?.turn === flight) { city.setCamera(bound.pose); mine.arrive(); } flight++; };
/** How far outside the map a spot is, in meters, or below 0 on the map. */
const beyond = ([lat, lon]) => Math.max(Math.abs(lat - CENTER[0]) * 111320, Math.abs(lon - CENTER[1]) * WIDE) - REACH;
$("here").onclick = async () => {
  if (!city) return;
  if (mine?.at && !mine.follows) return goHere();
  if (mine) return stopHere();
  const self = (mine = { at: null, accuracy: 0, facing: null, course: null, compass: true, follows: false, shown: false, stop: null, /** Ends the way to the spot early. */ arrive: null, /** The distance that the page chose, until someone zooms. */ chosen: null, wait: 0 });
  showMine();
  hint("Standort wird gesucht …");
  self.compass = await askCompass();
  if (mine !== self) return;
  self.stop = follow({
    onSpot: ({ at, accuracy, course }) => {
      const past = beyond(at), first = !self.at;
      if (past > accuracy) return stopHere("Dieser Standort liegt außerhalb der Karte. Sie reicht etwa sechs Kilometer um die Innenstadt.");
      // A rough first reading may lie outside although the person doesn't. The next one is better.
      if (past > 0) { if (first) hint("Der Standort ist noch zu ungenau …"); return; }
      Object.assign(self, { at, accuracy, course: course ?? self.course });
      tell(); showMine();
      if (first) {
        goHere();
        setTimeout(() => { if (mine === self && self.accuracy > 400) toast(`Der Standort ist nur auf etwa ${number(self.accuracy / 1000, 1)} km genau. Mehr erlaubt „Genauer Standort“ in den Einstellungen des Geräts.`, 7000); }, 10_000);
      }
      // The first reading is often rough. Once a better one comes, the view comes closer, unless someone has zoomed.
      else if (self.follows && self.chosen && around(accuracy) < self.chosen / 1.5 && Math.abs(city.gaze().goal.distance / self.chosen - 1) < 0.02) { city.zoom(around(accuracy) / self.chosen); self.chosen = around(accuracy); }
    },
    onFacing: (facing) => { self.facing = facing; if (self.at) tell(); },
    onError: (what) => stopHere(what === "denied" ? "Der Browser darf den Standort nicht nutzen. Die Hilfe sagt, wo sich das ändern lässt." : "Der Standort lässt sich gerade nicht bestimmen. Bitte noch einmal versuchen."),
  });
};
$("here").hidden = $("where").hidden = !carried;
showMine();
/** Fingers that push or turn the map take it away from the spot. Zooming and tilting don't. */
const touch = { down: new Set(), most: 0, x: 0, y: 0, angle: 0 };
$("city").addEventListener("pointerdown", (e) => { if (e.target.tagName !== "CANVAS") return; if (!touch.down.size) Object.assign(touch, { most: 0, x: e.clientX, y: e.clientY, angle: city?.gaze().goal.angle }); touch.down.add(e.pointerId); touch.most = Math.max(touch.most, touch.down.size); });
$("city").addEventListener("pointermove", (e) => { if (touch.most === 1 && touch.down.has(e.pointerId) && Math.hypot(e.clientX - touch.x, e.clientY - touch.y) > 10) letGo(); });
for (const name of ["pointerup", "pointercancel"]) $("city").addEventListener(name, (e) => { if (touch.down.delete(e.pointerId) && touch.most > 1 && !touch.down.size && mine?.follows && Math.abs(city.gaze().goal.angle - touch.angle) > 0.35) letGo(); });
$("city").addEventListener("pointerdown", taken);
$("city").addEventListener("wheel", taken, { passive: true });
$("city").addEventListener("keydown", (e) => { if (/^Arrow|^[+=-]$/.test(e.key)) taken(); if (/^Arrow/.test(e.key)) letGo(); });

$("in").onclick = () => { hurry(); city?.zoom(0.7); };
$("out").onclick = () => { hurry(); city?.zoom(1.4); };
$("turn").onclick = () => { flight++; letGo(); city?.turn(); };
$("tilt").onclick = () => { hurry(); city?.tilt(); };
const shine = () => { const [, now] = LIGHTS[light], [, next] = LIGHTS[(light + 1) % LIGHTS.length]; $("light").querySelector("span").textContent = now; $("light").setAttribute("aria-label", `Licht: ${now}. Umschalten auf ${next}`); };
$("light").onclick = () => { if (!city) return; light = (light + 1) % LIGHTS.length; city.time(LIGHTS[light][0]); shine(); };
shine();

// The bus lines.
$("lines").onclick = () => { lines = !lines; city?.busLines(lines); $("lines").setAttribute("aria-pressed", lines); };
/** The buttons for what loads a moment after the city. Nobody needs them while roaming. */
const showLayers = () => { for (const [id, there] of [["fields", fields], ["wind", mills], ["sun", plants], ["age", ages], ["lines", buses]]) $(id).hidden = !there || Boolean(me); };

// The fields and what grows on them.
const number = (n, digits = 0) => n.toLocaleString("de-DE", { maximumFractionDigits: digits });
const leaveCrops = () => { $("crops").hidden = true; $("fields").setAttribute("aria-expanded", "false"); };
const showCrops = () => {
  const { year, crops, season } = city.fields(), sums = new Map();
  for (const { kind, area, color } of crops) if (CROPS[kind]) sums.set(kind, { area: (sums.get(kind)?.area ?? 0) + area, color });
  $("crops").querySelector("h2").textContent = `Felder ${year}`;
  $("season").replaceChildren(...SEASONS.map(([key, name]) => { const b = make("button", name, { onclick: () => { city.fields(key); showCrops(); } }); b.setAttribute("aria-pressed", key === season); return b; }));
  $("crops").querySelector("ul").replaceChildren(...(season ? [...sums].sort((a, b) => b[1].area - a[1].area).map(([kind, { area, color }]) => { const li = make("li"), dot = make("i"); dot.style.background = color; li.append(dot, make("span", CROPS[kind]), make("small", `${number(area)} ha`)); return li; }) : []));
  $("info").hidden = true;
  leaveMills(); leavePlants(); dimAges();
  $("crops").hidden = false;
  $("fields").setAttribute("aria-expanded", "true");
  hint();
};
$("fields").onclick = () => { if ($("crops").hidden) showCrops(); else leaveCrops(); };
$("crops").querySelector("#crops > button").onclick = leaveCrops;
/** One football pitch has 0.714 hectares. */
const onField = (f) => {
  if (!f) return quiet();
  const pitches = f.area / 0.714;
  inform({ name: f.crop, what: `${number(f.area, 1)} Hektar${pitches >= 1.5 ? `, etwa ${number(pitches)} Fußballfelder` : ""} · für ${f.year} gemeldet` });
};

// The wind turbines, at work and planned. While their button is on, a dot stands over each one, even after the panel gave way to a card.
const leaveMills = () => { $("mills").hidden = true; $("wind").setAttribute("aria-expanded", "false"); };
const showMills = () => {
  const { all, planned } = city.turbines({ on: true }), built = all.filter((t) => t.since), power = built.reduce((sum, t) => sum + t.kw, 0) / 1000;
  $("mills").querySelector("p").textContent = `${built.length} Windräder stehen auf der Karte, zusammen ${number(power)} Megawatt. Weitere ${all.length - built.length} sind geplant.`;
  $("plan").textContent = planned ? "Geplante ausblenden" : "Geplante zeigen";
  $("plan").setAttribute("aria-pressed", planned);
  $("plan").hidden = built.length === all.length;
  $("info").hidden = true;
  leaveCrops(); dimPlants(); dimAges();
  $("mills").hidden = false;
  $("wind").setAttribute("aria-expanded", "true");
  $("wind").setAttribute("aria-pressed", true);
  hint();
};
const dimMills = () => { leaveMills(); city?.turbines({ on: false }); $("wind").setAttribute("aria-pressed", false); };
$("wind").onclick = () => { if ($("mills").hidden && $("info").hidden) return showMills(); if (city.turbines().on) { quiet(); city.select(null); dimMills(); } else showMills(); };
$("plan").onclick = () => { city.turbines({ planned: !city.turbines().planned }); showMills(); };
$("mills").querySelector("#mills > button").onclick = leaveMills;
// From one turbine to the nearest that hasn't been shown yet. The view looks at the front of its rotor.
let shown = [];
$("mill").onclick = () => {
  const { all, planned } = city.turbines(), there = all.filter((t) => planned || t.since), { at: [lat, lon] } = city.gaze().goal, off = (t) => Math.hypot((t.at[0] - lat) * 111320, (t.at[1] - lon) * WIDE);
  if (there.every((t) => shown.includes(t.id))) shown = [];
  const next = there.filter((t) => !shown.includes(t.id)).sort((a, b) => off(a) - off(b))[0];
  shown.push(next.id);
  glide({ at: next.at, facing: 38, distance: next.tip * 2.6, rise: 0.16, lift: next.tip * 0.5 });
  mark(-1);
  city.turbines({ choose: next.id });
};
const monthOf = (day) => new Intl.DateTimeFormat("de-DE", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));
const onTurbine = (t) => {
  if (!t) return quiet();
  const start = t.since ? `In Betrieb seit ${monthOf(t.since)}` : t.planned === true ? "Erst geplant" : `Erst geplant, Start laut Register ${monthOf(t.planned)}`;
  inform({ name: `Windrad ${t.model ?? ""}`.trim(), what: `${number(t.tip)} m hoch bis zur Flügelspitze, Rotor ${number(t.rotor)} m · ${t.kw >= 1000 ? `${number(t.kw / 1000, 1)} Megawatt` : `${number(t.kw)} Kilowatt`} · ${start}` });
};

// The solar plants. While their button is on, they stand out and a tap opens them, even after the panel gave way to a card.
const leavePlants = () => { $("plants").hidden = true; $("sun").setAttribute("aria-expanded", "false"); };
const powerOf = (kw) => (kw >= 1000 ? `${number(kw / 1000, 1)} Megawatt` : `${number(kw)} Kilowatt`);
const showPlants = () => {
  const { all, planned } = city.solar({ on: true }), built = all.filter((p) => p.since), fields = built.filter((p) => p.ground).length;
  $("plants").querySelector("p").textContent = `${built.length} größere Anlagen sind eingezeichnet, zusammen ${powerOf(built.reduce((sum, p) => sum + p.kw, 0))}. ${fields} davon stehen auf freiem Feld, die anderen auf Dächern.`;
  $("coming").textContent = planned ? "Geplante ausblenden" : "Geplante zeigen";
  $("coming").setAttribute("aria-pressed", planned);
  $("coming").hidden = built.length === all.length;
  $("info").hidden = true;
  leaveCrops(); dimMills(); dimAges();
  $("plants").hidden = false;
  $("sun").setAttribute("aria-expanded", "true");
  $("sun").setAttribute("aria-pressed", true);
  hint();
};
const dimPlants = () => { leavePlants(); city?.solar({ on: false }); $("sun").setAttribute("aria-pressed", false); };
$("sun").onclick = () => { if ($("plants").hidden && $("info").hidden) return showPlants(); if (city.solar().on) { quiet(); city.select(null); dimPlants(); } else showPlants(); };
$("coming").onclick = () => { city.solar({ planned: !city.solar().planned }); showPlants(); };
$("plants").querySelector("#plants > button").onclick = leavePlants;
// From one plant to the nearest that hasn't been shown yet, seen from the south, where its modules face.
let visited = [];
$("plant").onclick = () => {
  const { all, planned } = city.solar(), there = all.filter((p) => planned || p.since), { at: [lat, lon] } = city.gaze().goal, off = (p) => Math.hypot((p.at[0] - lat) * 111320, (p.at[1] - lon) * WIDE);
  if (there.every((p) => visited.includes(p.id))) visited = [];
  const next = there.filter((p) => !visited.includes(p.id)).sort((a, b) => off(a) - off(b))[0];
  visited.push(next.id, ...next.shared.map((p) => p.id));
  glide({ at: next.at, facing: 12, distance: Math.min(900, 110 + Math.sqrt(next.kw) * 6), rise: 0.72, lift: 5 });
  mark(-1);
  city.solar({ choose: next.id });
};
const onSolar = (p) => {
  if (!p) return quiet();
  const start = p.since ? `In Betrieb seit ${monthOf(p.since)}` : p.planned === true ? "Laut Register erst geplant" : `Laut Register geplant für ${monthOf(p.planned)}`, all = [p, ...p.shared];
  const more = p.shared.length ? ` · Hier liegen ${all.length} Anlagen nebeneinander, zusammen ${powerOf(all.reduce((sum, s) => sum + s.kw, 0))}` : "";
  inform({ name: p.ground ? "Solarpark" : "Solaranlage", what: `${powerOf(p.kw)}${p.modules ? ` aus ${number(p.modules)} Modulen` : ""} · ${start}${more}${p.guess ? " · Lage auf dem Dach geschätzt" : ""}` });
};

// How old the homes are, in squares of 100 meters. While the button is on, the squares lie over the city and a tap opens one.
let squares = null, /** The one time that is on the map, or null for all of them. */ era = null, aged = false, /** The season of the fields before. */ grew = null;
const wantedSquares = () => (squares ??= import("../baualter.json").then(({ default: file }) => squaresOf(file, { center: CENTER, reach: REACH }), (error) => { squares = null; throw error; }));
const leaveAges = () => { $("ages").hidden = true; $("age").setAttribute("aria-expanded", "false"); };
const dimAges = () => { leaveAges(); if (!aged) return; aged = false; era = null; void city.areas({ list: null }); if (grew) city.fields(grew); $("age").setAttribute("aria-pressed", false); };
const swatch = (color) => { const dot = make("i"); dot.style.background = color; return dot; };
const showAges = async () => {
  let all;
  try { all = await wantedSquares(); } catch { return toast("Das Alter der Häuser konnte nicht geladen werden. Bitte noch einmal versuchen."); }
  if (me) return;
  const there = all.filter((s) => s.time === era);
  void city.areas({ list: all.map(({ ring, time }) => ({ ring, color: TIMES[time]?.color ?? UNKNOWN, much: time < 0 ? (era === null ? 0.45 : 0) : era === null || time === era ? 0.66 : 0 })), choose: null });
  const chip = (tag, label, name, color, set) => { const b = make(tag, label, set); b.prepend(swatch(color)); b.setAttribute("aria-label", name); return b; };
  $("times").replaceChildren(
    ...TIMES.map(({ label, name, color }, k) => { const b = chip("button", label, name, color, { onclick: () => { era = era === k ? null : k; void showAges(); } }); b.setAttribute("aria-pressed", era === k); return b; }),
    chip("span", "k. A.", "Grau: keine Angabe", UNKNOWN, { title: "keine Angabe" }),
  );
  $("ages").querySelector("p").textContent = era === null
    ? "Aus dieser Zeit sind die meisten Wohnhäuser im 100-Meter-Feld, nicht jedes einzelne. Feld antippen zeigt mehr."
    : `In ${there.length} Feldern sind die meisten Wohnhäuser ${TIMES[era].from}. Noch einmal antippen zeigt alle Zeiten.`;
  $("info").hidden = true;
  leaveCrops(); dimMills(); dimPlants();
  // Ripe fields are as yellow as the squares of the newest homes, so the plain photo stands there meanwhile.
  if (!aged && (grew = city.fields()?.season ?? null)) city.fields(null);
  aged = true;
  $("ages").hidden = false;
  $("age").setAttribute("aria-expanded", "true");
  $("age").setAttribute("aria-pressed", true);
  hint();
};
$("age").onclick = () => { if ($("ages").hidden && $("info").hidden) { city.select(null); return void showAges(); } if (aged) { quiet(); dimAges(); } else { city.select(null); void showAges(); } };
$("ages").querySelector("#ages > button").onclick = leaveAges;
const onArea = async (i) => {
  if (i === null) return quiet();
  const { homes, times, ...square } = (await wantedSquares())[i], rest = Math.max(0, homes - times.reduce((sum, n) => sum + n, 0)), most = Math.max(...times, rest);
  const row = (name, n, color) => { if (!n) return []; const li = make("li"), bar = make("b"); bar.style.cssText = `width:${(n / most) * 100}%;background:${color}`; li.append(make("span", name), bar, make("small", number(n))); return [li]; };
  inform({
    name: titleOf(square), what: `Etwa ${homes} Wohnhäuser in diesem Feld, Stand Mai 2022`,
    rows: rest < homes ? [...times.flatMap((n, k) => row(TIMES[k].short, n, TIMES[k].color)), ...row("ohne Angabe", rest, UNKNOWN)] : [],
  });
};

// Search.
let list = null, hits = [], at = -1, /** What the open list answers. */ answered = null;
const wanted = () => (list ??= import("../orte.json").then(({ default: { orte } }) => orte.map(([name, kind, lat, lon, far]) => ({ name, kind, lat, lon, far })), (error) => { list = null; throw error; }));
const point = (i) => {
  at = i;
  [...$("hits").children].forEach((li, k) => { if (li.id) li.setAttribute("aria-selected", k === i); if (k === i) li.scrollIntoView({ block: "nearest" }); });
  if (i < 0) $("q").removeAttribute("aria-activedescendant"); else $("q").setAttribute("aria-activedescendant", `hit-${i}`);
};
const shut = () => { answered = null; $("hits").hidden = true; $("q").setAttribute("aria-expanded", "false"); point(-1); };
const look = async () => {
  const text = $("q").value;
  if (!text.trim()) { hits = []; city?.point(null); return shut(); }
  let all;
  try { all = await wanted(); } catch { return toast("Die Suche konnte nicht geladen werden. Bitte noch einmal versuchen."); }
  if (text !== $("q").value) return;
  hits = search(all, text);
  const out = OUTSIDE.find((name) => search([{ name, kind: "Ort" }], text).length && text.trim().length > 2);
  const rows = hits.map((h, i) => { const li = make("li", "", { id: `hit-${i}`, onclick: () => choose(h) }); li.setAttribute("role", "option"); li.append(make("b", h.name), make("span", h.kind)); return li; });
  if (out) rows.push(make("li", `${out} liegt knapp außerhalb dieser Karte.`, { className: "none" }));
  if (!rows.length) rows.push(make("li", "Nichts gefunden. Vielleicht hilft ein Teil des Namens.", { className: "none" }));
  $("hits").replaceChildren(...rows);
  $("hits").hidden = false;
  $("q").setAttribute("aria-expanded", "true");
  point(hits.length ? 0 : -1);
  answered = text;
};
const choose = (h) => {
  clear(); shut(); hint(); mark(-1);
  $("q").value = h.name; $("q").blur();
  const halt = h.kind === "Haltestelle", note = NOTES.find((n) => n.name === h.name && n.kind === h.kind);
  city.point(halt ? null : [h.lat, h.lon], h.name);
  glide({ at: [h.lat, h.lon], facing: 0, distance: h.far, rise: 0.75, lift: 5 }, () => { if (!halt) return; const all = city.buses(), found = all?.stops.find((s) => s.name === h.name); if (found) all.open({ stop: found.stop }); });
  if (note) warn(note);
};
$("q").addEventListener("focus", () => { hint(); wanted().catch(() => {}); if ($("q").value) { $("q").select(); look(); } });
$("q").addEventListener("input", look);
$("q").addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown" || e.key === "ArrowUp") { if (!hits.length) return; e.preventDefault(); point((at + (e.key === "ArrowDown" ? 1 : hits.length - 1) + hits.length) % hits.length); }
  else if (e.key === "Escape") { shut(); $("q").blur(); }
});
$("find").onsubmit = async (e) => { e.preventDefault(); if (answered !== $("q").value) await look(); if (hits.length) choose(hits[Math.max(0, at)]); };
document.addEventListener("pointerdown", (e) => { if (!$("find").contains(e.target)) shut(); });

// Links to a place or to a view, such as #burg-stromberg and #blick=51.82550,8.14350,62,270,0.20,40.
const linked = () => {
  let hash = location.hash.slice(1);
  // A link that was cut off in the middle of a sign, such as "%2", still opens the page.
  try { hash = decodeURIComponent(hash); } catch { return null; }
  const i = SIGHTS.findIndex((s) => s.slug === hash);
  if (i >= 0) return { i, pose: poseOf(SIGHTS[i].camera) };
  const v = hash.match(/^blick=(.+)$/)?.[1].split(",").map(Number);
  if (v?.length !== 6 || !v.every(Number.isFinite)) return null;
  const [lat, lon, facing, distance, rise, lift] = v;
  if (Math.abs(lat - CENTER[0]) * 111320 > REACH + 500 || Math.abs(lon - CENTER[1]) * WIDE > REACH + 500) return null;
  return { i: -1, pose: { at: [lat, lon], facing, distance: Math.min(9000, Math.max(40, distance)), rise: Math.min(1.45, Math.max(0.07, rise)), lift: Math.min(80, Math.max(0, lift)) } };
};
addEventListener("hashchange", () => { const to = linked(); if (!city || !to) return; if (me) leave(); if (to.i >= 0) visit(to.i); else { clear(); mark(-1); glide(to.pose); } });
$("share").onclick = async () => {
  const { goal, lift } = city.gaze(), i = [...$("sights").children].findIndex((b) => b.getAttribute("aria-pressed") === "true"), still = bound?.turn === flight;
  const hash = i >= 0 && still ? SIGHTS[i].slug : `blick=${goal.at[0].toFixed(5)},${goal.at[1].toFixed(5)},${Math.round((((-goal.angle * 180) / Math.PI) % 360 + 360) % 360)},${Math.round(goal.distance)},${goal.rise.toFixed(2)},${Math.round(lift)}`;
  const url = `${location.origin}${location.pathname}#${hash}`;
  if (!mouse && navigator.share) { try { await navigator.share({ title: "Oelde erkunden", url }); return; } catch (error) { if (error.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(url); toast("Link zu dieser Ansicht kopiert"); } catch { prompt("Link zu dieser Ansicht:", url); }
};
$("ask").onclick = () => $("help").showModal();
$("shut").onclick = () => $("help").close();
$("help").onclick = (e) => { if (e.target === $("help")) $("help").close(); };

// Walking.
const roaming = (on) => {
  for (const id of ["walk", "away", "pad", "moves", "ways"]) $(id).hidden = !on;
  for (const id of ["sights", "go", "in", "out", "turn", "tilt", "find", "share"]) $(id).hidden = on;
  $("here").hidden = on || !carried;
  document.body.classList.toggle("roams", on);
  quiet();
  showLayers();
  leaveCrops(); dimMills(); dimPlants(); dimAges();
};
$("go").onclick = async () => {
  stopHere();
  // Whoever is still on the way to a sight starts there, not halfway.
  if (bound?.turn === flight) city.setCamera(bound.pose);
  flight++;
  // Neither works while the street loads, or the map would pull away someone who is about to walk.
  $("go").disabled = $("here").disabled = true;
  hint(); clear();
  say("Die Straße wird geladen …", { wait: true });
  try {
    const { goal } = city.gaze(), walker = await city.explore("./figur", "figur", goal.at, (-goal.angle * 180) / Math.PI);
    if (!walker) throw new Error("No street here.");
    me = walker;
    const near = SIGHTS.map(({ at: [lat, lon] }) => [(lon - CENTER[1]) * WIDE - me.at.x, (CENTER[0] - lat) * 111320 - me.at.z]).sort((a, b) => Math.hypot(...a) - Math.hypot(...b))[0];
    if (Math.hypot(...near) < 400) { const off = Math.atan2(-near[0], -near[1]) - me.facing(); me.look(-Math.atan2(Math.sin(off), Math.cos(off)) / 0.005, 0); }
    pressWay("walk");
    me.watch((now) => { $("hover").setAttribute("aria-pressed", now.hovering); $("down").hidden = !now.high; });
    roaming(true);
    say();
    hint(mouse ? "Mit den Pfeiltasten gehen, mit der Maus ziehen zum Umsehen, Leertaste zum Springen" : "Links steuern, rechts ziehen zum Umsehen", 9000);
    if (mouse) $("walk").focus({ preventScroll: true });
  } catch (error) { console.error(error); say("Hier hat das Loslaufen nicht geklappt. Bitte an einer anderen Stelle versuchen."); setTimeout(() => say(), 3500); }
  $("go").disabled = $("here").disabled = false;
};
const leave = () => { me = null; city.leave(); roaming(false); mark(-1); hint(); };
$("away").onclick = leave;
const pressWay = (way) => [...$("ways").children].forEach((b) => b.setAttribute("aria-pressed", b.dataset.way === way));
WAYS.forEach(([way, name]) => {
  const b = make("button", name);
  b.dataset.way = way;
  b.onclick = async () => { const before = $("ways").querySelector("[aria-pressed=true]")?.dataset.way ?? "walk"; pressWay(way); try { await me?.use(way, "red", "./drive/car.bin"); } catch (error) { console.error(error); pressWay(before); toast("Das ließ sich gerade nicht laden."); } };
  $("ways").append(b);
});
$("jump").onclick = () => me?.jump();
$("hover").onclick = () => me?.hover();
$("down").onpointerdown = (e) => { $("down").setPointerCapture(e.pointerId); me?.dive(true); };
$("down").onpointerup = $("down").onpointercancel = () => me?.dive(false);

let stick = null;
const lean = (e) => {
  const r = $("pad").getBoundingClientRect(), x = e.clientX - r.left - 64, y = e.clientY - r.top - 64, k = Math.min(1, 44 / (Math.hypot(x, y) || 1));
  $("pad").firstElementChild.style.transform = `translate(${x * k}px,${y * k}px)`;
  me?.push((x * k) / 44, (-y * k) / 44);
};
$("pad").onpointerdown = (e) => { hint(); stick = e.pointerId; $("pad").setPointerCapture(e.pointerId); lean(e); };
$("pad").onpointermove = (e) => { if (e.pointerId === stick) lean(e); };
$("pad").onpointerup = $("pad").onpointercancel = () => { stick = null; $("pad").firstElementChild.style.transform = ""; me?.push(0, 0); };

let drag = null;
$("walk").tabIndex = -1;
$("walk").onpointerdown = (e) => { if (drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }; $("walk").setPointerCapture(e.pointerId); };
$("walk").onpointermove = (e) => { if (drag?.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far += Math.hypot(dx, dy); me?.look(dx, dy); drag.x = e.clientX; drag.y = e.clientY; };
$("walk").onpointerup = (e) => { if (drag?.id !== e.pointerId) return; const tap = drag.far < 8, r = $("walk").getBoundingClientRect(); drag = null; if (tap) city.tap(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); };
$("walk").onpointercancel = () => { drag = null; };
const KEYS = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ShiftLeft: "fast", ShiftRight: "fast" };
addEventListener("keydown", (e) => {
  if (!me || $("help").open || e.metaKey || e.ctrlKey || e.altKey) return;
  if (KEYS[e.code]) { e.preventDefault(); hint(); me.held.add(KEYS[e.code]); if (KEYS[e.code] === "fast") me.dive(true); }
  else if (e.code === "Space" && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); if (!e.repeat) me.jump(); }
  else if (e.code === "Escape") leave();
});
addEventListener("keyup", (e) => { if (me && KEYS[e.code]) { me.held.delete(KEYS[e.code]); if (KEYS[e.code] === "fast") me.dive(false); } });
addEventListener("blur", () => { me?.held.clear(); me?.dive(false); });

// The start.
const failed = (error) => {
  console.error(error);
  say(navigator.onLine === false ? "Keine Verbindung zum Internet." : "Die Karte konnte nicht geladen werden. Bitte noch einmal versuchen.", { retry: true });
};
// Phones take the memory of a page back when it runs short.
$("city").addEventListener("webglcontextlost", () => say("Dem Gerät ist der Speicher ausgegangen. Nach dem Neuladen geht es weiter.", { retry: true }), true);
if (!canDraw()) say("Dieser Browser kann die 3D-Karte nicht zeigen. Bitte einen aktuellen Browser nutzen und dort die Hardwarebeschleunigung einschalten.");
else {
  loading();
  const first = linked();
  mountCity("#city", {
    place: PLACE, base: "places", label: "3D-Karte von Oelde. Pfeiltasten verschieben, mit Umschalt drehen und neigen, Plus und Minus zoomen.",
    ownCredit: true, busNote: "Beispielfahrplan, keine Echtzeit", camera: first?.pose, onPick: picked, onField, onTurbine, onSolar, onArea, onError: failed, onBuses: () => { buses = true; showLayers(); },
    onLayer: (layer) => { if (layer === "fields") fields = true; else if (layer === "solar") plants = true; else mills = true; showLayers(); },
    onReady: (view) => {
      city = window.oelde = view;
      say();
      $("poster").classList.add("gone");
      ages = true;
      showLayers();
      for (const b of [$("go"), $("q"), $("share"), ...$("sights").children]) b.disabled = false;
      if (first?.i >= 0) { bound = { turn: flight, pose: first.pose }; introduce(first.i); }
      else { if (!first) mark(0); hint(mouse ? "Ziehen verschiebt die Karte, das Mausrad zoomt" : "Mit einem Finger verschieben, mit zwei Fingern drehen und zoomen"); }
      import("oelde:namen").then(({ default: all }) => { names = all; }, () => {});
    },
  });
}
