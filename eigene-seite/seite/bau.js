// Small helpers that every part of the page uses.
export const $ = (id) => document.getElementById(id);
export const make = (tag, text = "", set = {}) => Object.assign(document.createElement(tag), { textContent: text }, set);
/** A link to another site, which opens beside the map. */
export const link = (text, href) => make("a", text, { href, target: "_blank", rel: "noopener" });
export const icon = (id) => { const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), use = document.createElementNS("http://www.w3.org/2000/svg", "use"); use.setAttribute("href", `#${id}`); svg.setAttribute("aria-hidden", "true"); svg.append(use); return svg; };
/** Fills a box anew. Whoever was on a button in it with the keyboard goes on from the same button, or from what stands in its spot now, or from `rest` when nothing is left. Otherwise they would start at the top of the page again. */
export const refill = (box, fill, rest) => {
  const all = () => [...box.querySelectorAll("a, button:not(:disabled), select, summary")], said = (el) => el?.getAttribute("aria-label") ?? el?.textContent, i = all().indexOf(document.activeElement), was = said(all()[i]);
  fill();
  if (i < 0) return;
  const now = all(), next = said(now[i]) === was ? now[i] : now.find((el) => said(el) === was) ?? now[Math.min(i, now.length - 1)];
  (next ?? rest)?.focus({ preventScroll: true });
};
/** Whether this device can hand a file to another app, and the sheet for it. To close the sheet is no failure. */
export const canPass = (file) => Boolean(navigator.canShare?.({ files: [file] }));
export const pass = (file, failed) => navigator.share({ files: [file] }).catch((error) => { if (error.name !== "AbortError") failed(error); });
/** Waits until people see what the page has just changed, before something starts that lets nothing else move. */
export const seen = () => new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
/** Puts the keyboard on the first of these that people can see and use. */
export const focusOn = (list) => list.find((el) => el?.getClientRects().length && !el.disabled)?.focus({ preventScroll: true });
/** The sign of a theme: its icon on its own color. */
export const badge = (theme) => { const b = make("i", "", { className: "badge" }); b.style.background = theme.color; b.append(icon(theme.icon)); return b; };

/** To make a formatter takes longer than to write hundreds of numbers with it. */
const FORMATS = [];
export const number = (n, digits = 0) => (FORMATS[digits] ??= new Intl.NumberFormat("de-DE", { maximumFractionDigits: digits })).format(n);
/** The same for what can lie below 0, with a real minus sign and without "-0". */
export const signed = (n, digits) => number(n, digits).replace(/^-/, "−").replace(/^−0$/, "0");
/** Several things in one breath, such as "Oelde, Lette und Stromberg". */
export const together = (list) => new Intl.ListFormat("de-DE").format(list);
export const monthOf = (day) => new Intl.DateTimeFormat("de-DE", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));
export const powerOf = (kw, digits = 0) => (kw >= 1000 ? `${number(kw / 1000, 1)} Megawatt` : `${number(kw, digits)} Kilowatt`);
const POINTS = ["Nord", "Nordost", "Ost", "Südost", "Süd", "Südwest", "West", "Nordwest"], SIDES = ["nördlich", "nordöstlich", "östlich", "südöstlich", "südlich", "südwestlich", "westlich", "nordwestlich"];
/** A direction in degrees as a point of the compass, such as "Südost". */
export const wayOf = (direction) => POINTS[Math.round(direction / 45) % 8];
/** What lies there, such as "südöstlich". */
export const sideOf = (direction) => SIDES[Math.round(direction / 45) % 8];
/** A day in words, such as "30. Dezember 2026". */
export const inWords = (day) => new Intl.DateTimeFormat("de-DE", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));
const DAYS = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" });
/** The day in Oelde, such as "2026-12-30", wherever the visitor's own clock is. */
export const dayOf = (time) => DAYS.format(time);
/** The day that is so many days after another. Those on which the clocks change don't have 24 hours, so never add them to a time. */
export const dayAfter = (day, by) => new Date(Date.parse(`${day}T12:00:00Z`) + by * 86_400_000).toISOString().slice(0, 10);
/** A distance the way people say it. */
export const farOf = (meters) => (meters < 950 ? `${number(Math.max(50, Math.round(meters / 50) * 50))} m` : `${number(meters / 1000, 1)} km`);
/** Since when a plant runs, or that it is only planned. The month that the register names for some of those may be over by now, so this never says that a plant doesn't run yet. */
export const runs = ({ since, planned }) => (since ? `seit ${monthOf(since)}` : `laut Register geplant${planned === true ? "" : ` für ${monthOf(planned)}`}`);
export const mouse = Boolean(globalThis.matchMedia?.("(hover: hover) and (pointer: fine)").matches);
/** A button that works for as long as a finger holds it: `down` when it begins and `up` when it ends. The keyboard and screen readers only click, which is one `press`. */
export const heldDown = (button, { down, up, press }) => {
  button.onpointerdown = (e) => { button.setPointerCapture(e.pointerId); down(); };
  button.onpointerup = button.onpointercancel = up;
  button.onclick = (e) => { if (!e.detail) press(); };
};
/** Loads the page again, but only if it is there. Offline the browser would show a page of its own instead, and a screen in a hall would never get back from that. `first` runs right before and can stop it with false. The answer is whether it goes. Phones before iOS 16 and old screens know no `timeout`, and wait as long as the browser does. */
export const loadAgain = (first) => fetch(location.pathname, { method: "HEAD", cache: "no-store", signal: AbortSignal.timeout?.(8000) }).then(({ ok }) => { const goes = ok && first?.() !== false; if (goes) location.reload(); return goes; }, () => false);
/** Whether this device asks for less motion. */
export const calm = () => Boolean(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
/** What people do to open something on the map. */
export const TAP = mouse ? "anklicken" : "antippen";
/** Whether the page is higher than wide, as on a phone held upright. Then less fits beside each other, so a view needs more distance. */
export const upright = () => globalThis.innerWidth < globalThis.innerHeight;
/** Of some directions to look in, the one closest to north, so that the sun is behind whoever looks. All are in degrees. */
export const sunny = (ways) => { const north = (deg) => Math.cos((deg * Math.PI) / 180); return ways.reduce((a, b) => (north(b) > north(a) ? b : a)) % 360; };
/** Says for a spot how many meters it lies outside of what the map draws. Inside, the number is below 0. `box` holds the meters west, south, east and north of `center`. */
export const beyondOf = ({ center, box }) => {
  const wide = 111320 * Math.cos((center[0] * Math.PI) / 180);
  return ([lat, lon]) => { const x = (lon - center[1]) * wide, y = (lat - center[0]) * 111320; return Math.max(box[0] - x, box[1] - y, x - box[2], y - box[3]); };
};
/** Numbers from 0 to 1 that are the same on every visit. */
export const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Loads something only when it is asked for, and only once. After an error it can be tried again. */
export const lazy = (load) => { let got = null; return () => (got ??= load().catch((error) => { got = null; throw error; })); };
/** An outline that a file keeps as whole millionths of a degree north and east, or as other parts of it, from the middle of the map and then from corner to corner. */
export const ringOf = (steps, [lat, lon], parts = 1e6) => { const ring = []; let [n, e] = [0, 0]; for (let i = 0; i < steps.length; i += 2) ring.push([lat + (n += steps[i]) / parts, lon + (e += steps[i + 1]) / parts]); return ring; };
/** The same the other way round, without the last corner, which repeats the first. */
export const stepsOf = (ring, [lat, lon]) => {
  const out = [];
  let [a, b] = [0, 0];
  for (const [y, x] of ring.slice(0, -1)) { const n = Math.round((y - lat) * 1e6), e = Math.round((x - lon) * 1e6); if (out.length && n === a && e === b) continue; out.push(n - a, e - b); [a, b] = [n, e]; }
  return out;
};
/** A large number in words, as rough as such numbers are, such as "etwa 2.400". */
export const about = (n) => `etwa ${number(n >= 1000 ? Math.round(n / 100) * 100 : Math.round(n / 10) * 10)}`;
/** The middle of some spots, and how many meters they are apart from side to side. */
export const spanOf = (spots) => { const [s, n, w, e] = [[0, Math.min], [0, Math.max], [1, Math.min], [1, Math.max]].map(([k, pick]) => spots.reduce((m, p) => pick(m, p[k]), spots[0][k])); return { at: [(s + n) / 2, (w + e) / 2], across: Math.max((n - s) * 111320, (e - w) * 111320 * Math.cos((s * Math.PI) / 180)) }; };
/** Where a link leads, such as "potts.de". */
export const hostOf = (link) => new URL(link).hostname.replace(/^www\./, "");
