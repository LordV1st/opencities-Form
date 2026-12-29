// When a shop is open today, in words, and the link that shows the way there. Works without the page, so it can be tested.
import { nowIn, openNow, readHours } from "opencities/hours";
import { dayOf } from "./bau.js";

const DAYS = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"], FULL = 24 * 60;
// As shops write it, "8:00" and not "08:00".
const clock = (minute) => { const m = minute > FULL ? minute - FULL : minute; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`; };
const DAY = 86_400_000, noon = (day) => Date.parse(`${day}T12:00:00Z`), later = (day, by) => new Date(noon(day) + by * DAY).toISOString().slice(0, 10);

/** Easter Sunday of a year, after Gauss, Meeus and Jones. */
const easter = (year) => {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return `${year}-${String(Math.floor(n / 31)).padStart(2, "0")}-${String((n % 31) + 1).padStart(2, "0")}`;
};
const FIXED = { "01-01": "Neujahr", "05-01": "der 1. Mai", "10-03": "Tag der Deutschen Einheit", "11-01": "Allerheiligen", "12-25": "erster Weihnachtstag", "12-26": "zweiter Weihnachtstag" };
const MOVING = [[-2, "Karfreitag"], [1, "Ostermontag"], [39, "Christi Himmelfahrt"], [50, "Pfingstmontag"], [60, "Fronleichnam"]];
/** The name of a public holiday in North Rhine-Westphalia, or nothing. */
export const holiday = (day) => { const year = Number(day.slice(0, 4)), first = easter(year); return FIXED[day.slice(5)] ?? MOVING.find(([by]) => later(first, by) === day)?.[1]; };
/** Days on which many shops close early. */
const SHORT = { "12-24": "Heiligabend", "12-31": "Silvester" };

/** Hours that touch or overlap, as one. */
const joined = (spans) => [...spans].sort((a, b) => a[0] - b[0]).reduce((all, [open, shut]) => { const last = all.at(-1); if (last && open <= last[1]) last[1] = Math.max(last[1], shut); else all.push([open, shut]); return all; }, []);
/** What someone who stands there now wants to know: today's hours, or when it opens again. Empty when the map's words are beyond understanding, or say nothing certain about today. */
export function hoursNow(text, now = Date.now()) {
  const week = readHours(text)?.map(joined);
  if (!week) return "";
  const [today, minute] = nowIn("Europe/Berlin", new Date(now)), { open, at } = openNow(week, [today, minute]), day = dayOf(now), feast = holiday(day);
  if (open && at === undefined) return "Rund um die Uhr geöffnet";
  if (feast) return `Heute ist ${feast}. Dann gelten oft andere Zeiten.`;
  // Still open since yesterday evening.
  if (open && !holiday(later(day, -1)) && !week[today].some(([from, shut]) => from <= minute && shut > minute)) return `Noch bis ${clock(at)} Uhr geöffnet`;
  if (week[today].some(([, shut]) => shut > minute)) return `${DAYS[today]} ${week[today].map(([open, shut]) => `${clock(open)} bis ${clock(shut)}`).join(" und ")} Uhr${SHORT[day.slice(5)] ? `. An ${SHORT[day.slice(5)]} schließen viele früher.` : ""}`;
  // A week without any holiday always has a next day. Around Christmas it may be the one after.
  const next = Array.from({ length: 13 }, (_, i) => i + 1).find((by) => week[(today + by) % 7].length && !holiday(later(day, by))), then = (today + (next ?? 0)) % 7;
  return `${week[today].length ? "Jetzt" : "Heute"} geschlossen${next ? `, ${next === 1 ? "morgen" : `${next > 6 ? "nächsten " : ""}${DAYS[then]}`} ab ${clock(week[then][0][0])} Uhr` : ""}`;
}
/** What a card says about opening hours: a line, and the small print on where they come from. `from` is a site if it isn't OpenStreetMap. */
export const opening = ({ hours, from = "OpenStreetMap" }, now) => { const line = hoursNow(hours, now); return line ? { line, foot: `Zeiten laut ${from}, vielleicht veraltet` } : null; };

/** The link that opens the map app of a phone with the way to a spot, or null on devices without one. Since iOS 18.4 Apple has addresses of a new kind, and the old one no longer works there. */
export function routeTo({ at, name }, agent) {
  const spot = at.map((n) => n.toFixed(6)).join();
  if (/Android/.test(agent)) return `geo:${spot}?q=${spot}(${encodeURIComponent(name.replace(/[()]/g, " ").replace(/\s+/g, " ").trim())})`;
  // An iPad says that it is a Mac.
  if (!/iPhone|iPad|iPod|Macintosh/.test(agent)) return null;
  const [, major, minor] = (agent.match(/ OS (\d+)_(\d+) like/) ?? agent.match(/Version\/(\d+)\.(\d+)/) ?? []).map(Number);
  return `https://maps.apple.com/${major < 18 || (major === 18 && minor < 4) ? "?daddr" : "directions?destination"}=${spot}`;
}
