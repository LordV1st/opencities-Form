// The themes that people can lay over the map, in the order of the menu. Only one is on at a time, so that colors, dots and
// the legend always belong together. README.md says what a theme needs, under "Ein neues Thema".
import { a2 } from "./themen/a2.js";
import { age } from "./themen/age.js";
import { bauland } from "./themen/bauland.js";
import { bplan } from "./themen/bplan.js";
import { bus } from "./themen/bus.js";
import { charge } from "./themen/charge.js";
import { dach } from "./themen/dach.js";
import { denkmal } from "./themen/denkmal.js";
import { einwohner } from "./themen/einwohner.js";
import { felder } from "./themen/felder.js";
import { flug } from "./themen/flug.js";
import { grenze } from "./themen/grenze.js";
import { hitze } from "./themen/hitze.js";
import { laerm } from "./themen/laerm.js";
import { mit } from "./themen/mit.js";
import { klima } from "./themen/klima.js";
import { muell } from "./themen/muell.js";
import { natur } from "./themen/natur.js";
import { pendler } from "./themen/pendler.js";
import { regen } from "./themen/regen.js";
import { solar } from "./themen/solar.js";
import { sonnenplaetze } from "./themen/sonnenplaetze.js";
import { strom } from "./themen/strom.js";
import { tiefe } from "./themen/tiefe.js";
import { tiere } from "./themen/tiere.js";
import { tours } from "./themen/tours.js";
import { wege } from "./themen/wege.js";
import { wind } from "./themen/wind.js";
import { zeit } from "./themen/zeit.js";

/** What people need often comes first, and below it what they look at for fun. */
export const GROUPS = [["alltag", "Im Alltag"], ["erleben", "Erleben"], ["natur", "Natur und Klima"], ["energie", "Energie"], ["stadt", "Stadt"]];
/** What is still being made. Only a draft shows it (`bauen.mjs --ausblick`), so that people see how the menu grows. */
const SOON = [].map((t) => ({ ...t, soon: true }));
/** A page can do without live data, as in `bauen.mjs --ohne=a2`, and then without its theme. The calendar hears the same taps as the fields, which come first and so answer them while neither is on. */
export const THEMES = [bus, muell, charge, wege, sonnenplaetze, bplan, bauland, tours, a2, mit, flug, zeit, tiefe, tiere, felder, natur, hitze, laerm, klima, regen, wind, solar, dach, strom, einwohner, pendler, age, denkmal, grenze].filter((t) => typeof OHNE === "undefined" || !OHNE.includes(t.live));
export const MENU = AUSBLICK ? [...THEMES, ...SOON] : THEMES;

/** Everything on the map whose taps a theme hears, one thing or a list. */
export const hearsOf = ({ taps = [] }) => [taps].flat();
/** The theme that says what someone tapped. Several may hear the same. Then the one that is on answers, and without it the first of the menu. */
export const answering = (taps, active) => (active && hearsOf(active).includes(taps) ? active : THEMES.find((t) => hearsOf(t).includes(taps)));

/** The themes that fit what the map shows right now, in the order of the menu, so that a button doesn't jump when the view moves a little. */
export const fitting = (themes, view, city, most) => {
  const best = themes.map((theme) => [Math.min(1, theme.near?.(view, city) ?? 0), theme]).filter(([fits]) => fits >= 0.5).sort((a, b) => b[0] - a[0]).slice(0, most).map(([, t]) => t);
  return themes.filter((t) => best.includes(t));
};
