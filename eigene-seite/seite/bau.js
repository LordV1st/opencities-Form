// Small helpers that every part of the page uses.
export const $ = (id) => document.getElementById(id);
export const make = (tag, text = "", set = {}) => Object.assign(document.createElement(tag), { textContent: text }, set);
export const icon = (id) => { const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), use = document.createElementNS("http://www.w3.org/2000/svg", "use"); use.setAttribute("href", `#${id}`); svg.setAttribute("aria-hidden", "true"); svg.append(use); return svg; };
/** Fills a box anew. Whoever was on a button in it with the keyboard goes on from the same button, or from what stands in its spot now, or from `rest` when nothing is left. Otherwise they would start at the top of the page again. `parts` may also be a function that fills the box itself. `trim` may take out what finds no room. */
export const refill = (box, parts, rest, trim) => {
  const all = () => [...box.querySelectorAll("a, button:not(:disabled), summary")], said = (el) => el?.getAttribute("aria-label") ?? el?.textContent, i = all().indexOf(document.activeElement), was = said(all()[i]);
  if (typeof parts === "function") parts(); else box.replaceChildren(...parts);
  trim?.();
  if (i < 0) return;
  const now = all(), next = said(now[i]) === was ? now[i] : now.find((el) => said(el) === was) ?? now[Math.min(i, now.length - 1)];
  (next ?? rest)?.focus({ preventScroll: true });
};
/** The sign of a theme: its icon on its own color. */
export const badge = (theme) => { const b = make("i", "", { className: "badge" }); b.style.background = theme.color; b.append(icon(theme.icon)); return b; };

export const number = (n, digits = 0) => n.toLocaleString("de-DE", { maximumFractionDigits: digits });
export const monthOf = (day) => new Intl.DateTimeFormat("de-DE", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));
export const powerOf = (kw, digits = 0) => (kw >= 1000 ? `${number(kw / 1000, 1)} Megawatt` : `${number(kw, digits)} Kilowatt`);
const POINTS = ["Nord", "Nordost", "Ost", "Südost", "Süd", "Südwest", "West", "Nordwest"];
/** A direction in degrees as a point of the compass, such as "Südost". */
export const wayOf = (direction) => POINTS[Math.round(direction / 45) % 8];
/** A day in words, such as "30. Dezember 2026". */
export const inWords = (day) => new Intl.DateTimeFormat("de-DE", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));
/** The day in Oelde, such as "2026-12-30", wherever the visitor's own clock is. */
export const dayOf = (time) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(time);
/** A distance the way people say it. */
export const farOf = (meters) => (meters < 950 ? `${number(Math.max(50, Math.round(meters / 50) * 50))} m` : `${number(meters / 1000, 1)} km`);
/** Since when a plant runs, or that it is only planned. The month that the register names for some of those may be over by now, so this never says that a plant doesn't run yet. */
export const runs = ({ since, planned }) => (since ? `seit ${monthOf(since)}` : `laut Register geplant${planned === true ? "" : ` für ${monthOf(planned)}`}`);
export const mouse = Boolean(globalThis.matchMedia?.("(hover: hover) and (pointer: fine)").matches);
/** What people do to open something on the map. */
export const TAP = mouse ? "anklicken" : "antippen";
/** Whether the page is higher than wide, as on a phone held upright. Then less fits beside each other, so a view needs more distance. */
export const upright = () => globalThis.innerWidth < globalThis.innerHeight;
/** Says for a spot how many meters it lies outside of what the map draws. Inside, the number is below 0. `box` holds the meters west, south, east and north of `center`. */
export const beyondOf = ({ center, box }) => {
  const wide = 111320 * Math.cos((center[0] * Math.PI) / 180);
  return ([lat, lon]) => { const x = (lon - center[1]) * wide, y = (lat - center[0]) * 111320; return Math.max(box[0] - x, box[1] - y, x - box[2], y - box[3]); };
};
/** Where a link leads, such as "potts.de". */
export const hostOf = (link) => new URL(link).hostname.replace(/^www\./, "");
