// The grid of St. Johannes in Oelde, and its stones, tiles, panes and doors: every picture and every surface that the model shows.
import { boards, bricks, frame, pantiles, relief, smooth } from "./oelde-rathaus-kit.mjs";
import { fromSvg, hash, mix } from "./oelde-park-kit.mjs";
import { quoined, stones } from "./oelde-gotik-kit.mjs";

const { PI, abs, cos, floor, min, sin } = Math;
/** The church's grid: x runs along the nave to the choir, y to the north. The outline on OpenStreetMap lies straight in it. */
export const J = frame(112, -204, 3.56);
/** The ground around the church, and the lowest spot that its walls reach down to. */
export const LOW = 88.2;
/** The window over the main door: its sill, how high the picture of its glass reaches over it, half its width, and the middles of its four lights. */
export const STORY = { sill: 93.12, high: 6.3, half: 1.66, lights: [-1.17, -0.39, 0.39, 1.17] };
const WHITE = { W: 3.2, H: 3.2, high: [0.11, 0.21], long: [0.3, 0.95], tones: ["#d5ccbb", "#d0c6b4", "#d9d0c0", "#ccc2b0", "#d3c8b4", "#c9c1b2", "#beb7a9", "#c5b190"], joint: "#bfb5a3", rough: 1, spread: 0.1, common: 1.7, k: 3 };
const GRAY = { W: 3.2, H: 3.2, high: [0.09, 0.24], long: [0.2, 0.7], tones: ["#d6cab3", "#cbbda3", "#ddd3bf", "#c4b495", "#d0ba92", "#b1a591", "#a4a39d", "#b19265"], joint: "#d9cfbb", gap: 0.024, rough: 1.25, spread: 0.2, common: 1.3, wave: 0.03, k: 11 };
const OCHRE = ["#bfa178", "#c6ad86", "#b29268", "#cdb996", "#c5b69b", "#a68c6b", "#907a61", "#6b5c4e", "#cdc4b3"];

const spiral = (x, y, r, turns = 2.6) => `<path d="${Array.from({ length: 60 }, (_, i) => { const t = i / 59, a = t * turns * 2 * PI, q = r * (0.12 + 0.88 * t); return `${i ? "L" : "M"}${(x + q * cos(a)).toFixed(1)} ${(y + q * sin(a)).toFixed(1)}`; }).join("")}" fill="none" stroke="#cfdbe6" stroke-width="${(r * 0.11).toFixed(1)}"/>`;
/** The glass over the main door: blue-gray, with fine lines, spirals and one wandering line. */
const portalGlass = fromSvg(512, 972, (() => {
  const X = (u) => ((u / STORY.half + 1) / 2) * 512, Y = (z) => 972 - ((z - STORY.sill) / STORY.high) * 972, out = [`<rect width="512" height="972" fill="#3f4c5f"/>`], shade = ["#4b5b70", "#3e4d61", "#50607a", "#42526a"], dot = (u, z, r, fill = "#cfdbe6") => `<circle cx="${X(u).toFixed(1)}" cy="${Y(z).toFixed(1)}" r="${r}" fill="${fill}"/>`;
  STORY.lights.forEach((c, i) => { const x = X(c - 0.39), w = X(c + 0.39) - x, top = Y(97.3), h = 972 - top; out.push(`<rect x="${x}" y="${top}" width="${w}" height="${h}" fill="${shade[i]}"/>`); for (let k = 0; k < 60; k++) { const y = top + k * 11, s = i % 2 ? 26 : -26; out.push(`<path d="M${x} ${y}L${x + w} ${y + s}" stroke="#8fa3b8" stroke-width="1" opacity="${0.25 + 0.3 * hash(i, floor(k / 9), 4)}"/>`); } });
  for (const z of [94.05, 94.95]) out.push(`<path d="M0 ${Y(z)}H512" stroke="#c3ccd2" stroke-width="4"/>`);
  out.push(`<path d="M${X(-1.1)} ${Y(97)}V${Y(95.8)}q16 24 2 60t6 70V${Y(94.35)}l12 14v18l-16 6v20" fill="none" stroke="#e6edf2" stroke-width="6"/>`, `<path d="M${X(-0.22)} ${Y(96.2)}v60m0 14v66" stroke="#eef2f4" stroke-width="16"/><path d="M${X(-0.55)} ${Y(95.35)}h60" stroke="#cfd9e2" stroke-width="5"/>`, spiral(X(STORY.lights[0]), Y(93.55), 30, 3.2));
  for (const [u, z] of [[0.2, 98.83], [0.42, 98.42], [0.215, 98.085]]) for (const s of [-1, 1]) out.push(dot(s * u, z, 29, "#a9b6c4"), dot(s * u, z, 27, "#1d2633"), spiral(X(s * u), Y(z), 25, 2.8));
  out.push(`<path d="M${X(-0.21)} ${Y(98.61)}H${X(0.21)}V${Y(98.3)}H${X(-0.21)}z" fill="#8797ac" stroke="#a9b8c8" stroke-width="2"/>`, dot(0, 99.12, 13, "#d3dde2"), dot(-0.62, 98.12, 15, "#d3dde2"), dot(0.62, 98.12, 15, "#d3dde2"));
  for (const r of [70, 58, 46, 34]) out.push(`<circle cx="${X(0)}" cy="${Y(97.57)}" r="${r}" fill="none" stroke="#6d7f96" stroke-width="3"/>`); out.push(dot(0, 97.57, 17, "#8ea3bb"));
  for (const s of [-1, 1]) { out.push(dot(s * 0.96, 98.13, 26, "#61758b"), dot(s * 0.96, 98.13, 8, "#e3ecf2")); for (let k = 0; k < 5; k++) { const a = (k / 5) * 2 * PI; out.push(dot(s * 0.96 + 0.09 * cos(a), 98.13 + 0.09 * sin(a), 4, "#b9c9d8")); } for (const [u, z] of [[1.18, 97.88], [1.24, 97.78], [0.84, 98.42], [0.78, 98.55], [0.78, 97.05]]) out.push(dot(s * u, z, 6)); }
  return out.join("");
})());
/** Small panes in lead with iron bars, a little uneven, as in most of the church's windows. One copy covers 0.6 by 1.2 meters. */
const leaded = relief(256, 512, (u, v) => { const x = u * 3, y = v * 8, i = floor(x), j = floor(y), e = min(min(x - i, i + 1 - x) * 0.2, min(y - j, j + 1 - y) * 0.15), lead = smooth(0.009, 0.004, e), bar = v < 0.018 || v > 0.982, own = hash(i, j, 6); return bar ? [88, 84, 78, 1] : [...mix([60 + own * 34, 70 + own * 34, 80 + own * 30], [38, 38, 38], lead), 0.4 + lead * 0.4]; });
/** Stained glass as seen from outside: dark by day, with strips of lead and iron bars, and colors that only show when light falls through. One copy covers 0.9 by 1.8 meters. */
const stained = relief(384, 768, (u, v) => {
  const row = floor(v * 14), x = u * 7 + (hash(row, 3) - 0.5) * 0.9, i = floor(x), fx = x - i, fy = v * 14 - row, slant = (hash(i, row, 2) - 0.5) * 0.5, e = min(min(fx, 1 - fx) * 0.128, min(fy, 1 - fy) * 0.128, abs(fx - 0.5 - slant * (fy - 0.5) * 2) * 0.128 + (hash(i, row, 9) < 0.55 ? 1 : 0));
  const lead = smooth(0.0065, 0.003, e), own = hash(i * 2 + (fx > 0.5 ? 1 : 0), row, 5), base = own < 0.3 ? [38, 58, 92] : own < 0.45 ? [92, 40, 42] : own < 0.6 ? [96, 82, 48] : own < 0.72 ? [44, 76, 62] : [84, 92, 98], bar = v < 0.012 || v > 0.988 || abs(v - 0.5) < 0.007;
  return bar ? [138, 136, 128, 1] : [...mix(mix(base, [58, 66, 76], 0.45), [30, 30, 32], lead), 0.4 + lead * 0.4];
});
/** The dial: black, with golden marks for the hours and dots for the minutes. */
const dial = fromSvg(512, 512, `<rect width="512" height="512" fill="#14161b"/>${Array.from({ length: 60 }, (_, i) => { const a = (i * PI) / 30, [s, c] = [sin(a), -cos(a)], at = (r) => `${(256 + s * r).toFixed(1)} ${(256 + c * r).toFixed(1)}`; return i % 5 ? `<circle cx="${(256 + s * 243).toFixed(1)}" cy="${(256 + c * 243).toFixed(1)}" r="4.6" fill="#e0c784"/>` : `<path d="M${at(168)}L${at(250)}" stroke="#e6cd8a" stroke-width="${i % 15 ? 19 : 24}"/>`; }).join("")}`);

/** Every picture, by its number. */
export const PICTURES = [
  stones(1024, 1024, WHITE),
  quoined(384, 1152, WHITE, { n: 11, tones: OCHRE, joint: "#cfc5b2", k: 5 }),
  stones(512, 512, { W: 2.4, H: 1.2, high: [1.2, 1.2], long: [0.4, 0.62], tones: ["#b8925f", "#ae8757", "#bf9e70", "#a47d50", "#b29468", "#9c8364"], joint: "#c4b08c", gap: 0.012, rough: 0.35, k: 21 }),
  stones(512, 512, { W: 1.5, H: 1.5, high: [0.28, 0.4], long: [0.3, 0.6], tones: ["#cdc0a8", "#bdaf96", "#d7cbb4", "#ada088", "#94866f", "#c8b28a", "#dfd4bf"], joint: "#eee4d0", gap: 0.013, rough: 0.7, spread: 0.24, common: 1.1, k: 31 }),
  stones(512, 512, { W: 1.6, H: 1.6, high: [0.17, 0.26], long: [0.18, 0.4], tones: ["#b78f5c", "#a27c50", "#c9a877", "#7a6249", "#5a4a3c", "#d2bd98"], joint: "#d5c7ab", gap: 0.015, rough: 0.7, common: 1.1, k: 41 }),
  dial,
  portalGlass,
  leaded,
  boards({ colors: ["#4a2924", "#40231f", "#311b18"], n: 6, groove: 0.05 }),
  stones(1024, 1024, GRAY),
  pantiles({ tones: ["#5b5c5f", "#58595b", "#5e5f61"], patches: 9 }),
  quoined(384, 1152, GRAY, { n: 11, tones: ["#c9b68f", "#a9adac", "#c9c0ae", "#949ca0", "#b3a58c", "#a58a62", "#838b90"], joint: "#d3cab8", k: 9 }),
  stained,
  bricks({ w: 512, h: 512, across: 8, rows: 26, tones: ["#b57d62", "#a86d54", "#c08c6e", "#9b5f4a", "#bd8768", "#8b5a4a", "#c99f7e"], joint: "#d0c4ae", k: 17 }),
];
/** The surfaces, by name. See `pen` in oelde-rathaus-kit.mjs for what each part means. */
export const L = {
  white: { kind: 12, color: "#ffffff", picture: 0, size: [3.2, 3.2], flat: "#d3cbbd", under: 0 }, low: { kind: 12, color: "#f0e0c2", picture: 0, size: [3.2, 3.2], flat: "#cbbd9f", under: 0 },
  quoin: { kind: 12, color: "#ffffff", picture: 1, size: [1, 3.2], flat: "#c4ae8c", under: 0 },
  ochre: { kind: 12, color: "#ffffff", picture: 2, size: [2.4, 1.2], flat: "#c8a26c", under: 1, worn: "#b5ab92" },
  dark: { kind: 12, color: "#ffffff", picture: 3, size: [1.5, 1.5], flat: "#bcae94", under: 1 },
  fill: { kind: 12, color: "#ffffff", picture: 4, size: [1.6, 1.6], flat: "#a5845a", under: 0 },
  cap: { kind: 12, color: "#a4b6c8", picture: 2, size: [2.4, 1.2], flat: "#8f8a74", under: 1 },
  slab: { kind: 12, color: "#d6dce0", picture: 2, size: [2.4, 1.2], flat: "#a5987f", under: 1 }, base: { kind: 12, color: "#f2e7d0", picture: 0, size: [3.2, 3.2], flat: "#c9bfa9", under: 0 },
  dial: { kind: 11, color: "#ffffff", picture: 5, flat: "#14161b", under: 4 },
  story: { kind: 10, color: "#9aa0a8", picture: 6, flat: "#4b5b6f", under: 8 }, leaded: { kind: 11, color: "#ffffff", picture: 7, size: [0.6, 1.2], flat: "#4b545c", under: 8 },
  glass: { kind: 10, color: "#ffffff", picture: 12, size: [0.9, 1.8], flat: "#434c56", under: 8 }, brick: { kind: 12, color: "#ffffff", picture: 13, size: [2.1, 2.08], flat: "#a0634b", under: 2 },
  door: { kind: 12, color: "#ffffff", picture: 8, size: [1.2, 1.6], flat: "#4b2b22", under: 7 },
  gray: { kind: 12, color: "#ffffff", picture: 9, size: [3.2, 3.2], flat: "#bfb5a4", under: 0 }, corner: { kind: 12, color: "#ffffff", picture: 11, size: [1, 3.2], flat: "#b9ab92", under: 0 },
  tiles: { kind: 12, color: "#ffffff", picture: 10, size: [1.9, 2.1], flat: "#53565a", under: 3 },
  pane: { kind: 8, color: "#39434e" }, panel: { kind: 7, color: "#33231f" },
  statue: { kind: 1, color: "#ddd6c8" }, pale: { kind: 1, color: "#c9b48e" }, gold: { kind: 6, color: "#d9b45a" }, black: { kind: 7, color: "#17181b" }, wood: { kind: 7, color: "#4a4640" }, lead: { kind: 3, color: "#6d7174" }, iron: { kind: 5, color: "#3c3f42" }, copper: { kind: 5, color: "#54443c" }, plaster: { kind: 4, color: "#ece4d2" }, lime: { kind: 4, color: "#f1eee7" }, zinc: { kind: 5, color: "#5b5f61" },
};
