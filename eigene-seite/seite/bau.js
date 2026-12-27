// Small helpers that every part of the page uses.
export const $ = (id) => document.getElementById(id);
export const make = (tag, text = "", set = {}) => Object.assign(document.createElement(tag), { textContent: text }, set);
export const icon = (id) => { const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), use = document.createElementNS("http://www.w3.org/2000/svg", "use"); use.setAttribute("href", `#${id}`); svg.setAttribute("aria-hidden", "true"); svg.append(use); return svg; };
/** The sign of a theme: its icon on its own color. */
export const badge = (theme) => { const b = make("i", "", { className: "badge" }); b.style.background = theme.color; b.append(icon(theme.icon)); return b; };

export const number = (n, digits = 0) => n.toLocaleString("de-DE", { maximumFractionDigits: digits });
export const monthOf = (day) => new Intl.DateTimeFormat("de-DE", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));
/** "27. Dezember 2026" */
export const dayOf = (day) => new Intl.DateTimeFormat("de-DE", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));
export const powerOf = (kw) => (kw >= 1000 ? `${number(kw / 1000, 1)} Megawatt` : `${number(kw)} Kilowatt`);
/** A day in words, such as "30. Dezember 2026". */
export const inWords = (day) => new Intl.DateTimeFormat("de-DE", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));
/** The day in Oelde, such as "2026-12-30", wherever the visitor's own clock is. */
export const dayOf = (time) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(time);
/** A distance the way people say it. */
export const farOf = (meters) => (meters < 950 ? `${number(Math.max(50, Math.round(meters / 50) * 50))} m` : `${number(meters / 1000, 1)} km`);
