// The themes that people can lay over the map, in the order of the menu. Only one is on at a time, so that colors, dots and
// the legend always belong together. README.md says what a theme needs, under "Ein neues Thema".
import { bus } from "./themen/bus.js";
import { felder } from "./themen/felder.js";
import { solar } from "./themen/solar.js";
import { wind } from "./themen/wind.js";

export const GROUPS = [["unterwegs", "Unterwegs"], ["energie", "Energie und Natur"], ["stadt", "Stadt und Geschichte"]];
/** What is still being made. Only a draft shows it (`bauen.mjs --ausblick`), so that people see how the menu grows. */
const SOON = [
  { id: "tours", name: "Rad und Wandern", group: "unterwegs", icon: "i-bike", color: "#2e7d32" },
  { id: "charge", name: "Ladesäulen", group: "unterwegs", icon: "i-plug", color: "#00797a" },
  { id: "a2", name: "Autobahn A2", group: "unterwegs", icon: "i-road", color: "#1d4fa0" },
  { id: "age", name: "Alter der Häuser", group: "stadt", icon: "i-house", color: "#9a4f24" },
  { id: "grenze", name: "Stadtgrenze", group: "stadt", icon: "i-border", color: "#7a3350" },
].map((t) => ({ ...t, soon: true }));
export const THEMES = [bus, wind, solar, felder];
export const MENU = AUSBLICK ? [...THEMES, ...SOON] : THEMES;

/** The themes that fit what the map shows right now, in the order of the menu, so that a button doesn't jump when the view moves a little. */
export const fitting = (themes, view, city, most) => {
  const best = themes.map((theme) => [Math.min(1, theme.near?.(view, city) ?? 0), theme]).filter(([fits]) => fits >= 0.5).sort((a, b) => b[0] - a[0]).slice(0, most).map(([, t]) => t);
  return themes.filter((t) => best.includes(t));
};
