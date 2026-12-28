// The surfaces and signs of the Schwarze distillery in Oelde. Every picture is drawn by the code below, and none is a photo.
import { readFileSync } from "node:fs";
import { bricks, chances, grid, pantiles, pavers, relief, rgb, tone } from "./oelde-rathaus-kit.mjs";
import { cloud, EMPTY, fromSvg, hash, mix, painted } from "./oelde-park-kit.mjs";
import { rough, twigs } from "./oelde-rathaus-things.mjs";
import { step as smooth } from "./sculpt.mjs";

const { abs, floor, max, min, round, sin } = Math, TAU = 2 * Math.PI;

// ---- Letters ----

/** Outlines of the few letters on the signs, from two open fonts: UnifrakturMaguntia and UnifrakturCook. See SOURCES.md. */
const LETTERS = JSON.parse(readFileSync(new URL("oelde-brennerei-letters.json", import.meta.url), "utf8"));
/** A word as one SVG path group that starts at x = 0 on its baseline, with capitals about `size` high. It gives back the drawing and its width. */
export function written(font, word, size) {
  const f = LETTERS[font], k = (size / f.upm) * 1.45; let x = 0;
  const svg = [...word].map((c) => { const [d, w] = f[c], at = x; x += w * k; return `<path transform="translate(${at.toFixed(1)} 0) scale(${k.toFixed(5)} ${(-k).toFixed(5)})" d="${d}"/>`; }).join("");
  return { svg, wide: x };
}
/**
 * The outlines of a word as rings of points, for letters that stand out from a wall. A curve becomes `steps` straight pieces.
 * Each letter is a list of { ring, holes }. The word starts at 0, and `size` is as in `written`.
 */
export function outlined(font, word, size, steps = 3) {
  const f = LETTERS[font], k = (size / f.upm) * 1.45, letters = []; let from = 0;
  for (const c of word) {
    const [d, w] = f[c], rings = []; let p = [0, 0], ring;
    for (const [, cmd, body] of d.matchAll(/([MLHVQCZ])([^MLHVQCZ]*)/g)) {
      const n = (body.match(/-?\d+(\.\d+)?/g) ?? []).map(Number), add = (q) => { ring.push(q); p = q; };
      if (cmd === "M") { ring = []; rings.push(ring); add([n[0], n[1]]); for (let i = 2; i < n.length; i += 2) add([n[i], n[i + 1]]); }
      else if (cmd === "L") for (let i = 0; i < n.length; i += 2) add([n[i], n[i + 1]]);
      else if (cmd === "H") for (const v of n) add([v, p[1]]);
      else if (cmd === "V") for (const v of n) add([p[0], v]);
      else if (cmd !== "Z") { const many = cmd === "Q" ? 2 : 3; for (let i = 0; i < n.length; i += many * 2) { const q = [p, ...Array.from({ length: many }, (_, j) => [n[i + j * 2], n[i + j * 2 + 1]])]; for (let s = 1; s <= steps; s++) { let l = q; while (l.length > 1) l = l.slice(1).map((b, j) => l[j].map((v, e) => v + ((b[e] - v) * s) / steps)); ring.push(l[0]); } p = q.at(-1); } }
    }
    const area = (r) => r.reduce((a, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return a + x * v - u * y; }, 0) / 2, inside = ([x, y], r) => r.reduce((is, [a, b], i) => { const [e, g] = r.at(i - 1); return b > y !== g > y && x < ((e - a) * (y - b)) / (g - b) + a ? !is : is; }, false);
    const clean = rings.map((r) => r.filter((q, i) => { const o = r.at(i - 1); return Math.hypot(q[0] - o[0], q[1] - o[1]) > f.upm * 0.004; })).filter((r) => r.length > 2 && abs(area(r)) > f.upm ** 2 * 5e-5).map((r) => r.map(([x, y]) => [from + x * k, y * k])), outer = clean.filter((r) => clean.filter((o) => o !== r && inside(r[0], o)).length % 2 === 0);
    letters.push(...outer.map((r) => ({ ring: area(r) > 0 ? r : [...r].reverse(), holes: clean.filter((h) => h !== r && !outer.includes(h) && inside(h[0], r)).map((h) => (area(h) < 0 ? h : [...h].reverse())) })));
    from += w * k;
  }
  return { letters, wide: from };
}

// ---- Surfaces ----

/** Old bricks of the distillery: dark red with a few blue ones, laid with gray joints. */
const BRICK = bricks({ w: 1024, h: 768, across: 10, rows: 24, tones: ["#8f5642", "#99624c", "#834e3f", "#a36c53", "#74493d", "#ae7a5f", "#664640"], joint: "#b0a497", gap: 0.13, pits: 0.8, k: 41 });
/** Roof tiles in light gray, so that a tint gives each roof its own color. */
const TILES = pantiles({ tones: ["#cfcac6", "#c4bfba", "#d8d3cf", "#bbb5b0", "#cbc4bd"], across: 8, rows: 6, k: 23 });
/** Plaster with a fine grain, in white, so that a tint gives each house its own color. */
const PLASTER = (() => { const fine = grid(512, (u, v) => cloud(u, v, 150, 61, 2)), wide = grid(128, (u, v) => cloud(u, v, 3, 67, 4)), run = grid(256, (u, v) => cloud(u, v * 0.08, 24, 71, 3)); return relief(512, 512, (u, v) => { const g = fine(u, v) - 0.5, w = wide(u, v) - 0.5, c = 244 + g * 26 + w * 12 - smooth(0.62, 0.85, run(u, v)) * 5; return [c, c - 1, c - 3 - w * 4, 0.55 + g * 0.5]; }); })();
/** Oak boards that run across the picture. */
const oak = (a, b, dark, rows, k) => { const fine = grid(256, (u, v) => cloud(u * 0.12, v, 70, k, 3)); return painted(512, 512, (u, v) => { const y = v * rows, r = floor(y), f = y - r, own = hash(r, 5, k), x = (u + own) % 1, ring = cloud(x * 0.6, (v + own) % 1, 12, k + 7, 3), g = fine(x, v) - 0.5; return mix(mix(rgb(a), rgb(b), own * 0.6 + ring * 0.5 - 0.1), rgb(dark), smooth(0.05, 0, min(f, 1 - f)) * 0.8 + smooth(0.68, 0.8, ring) * 0.25).map((c) => c + g * 36); }); };
/** Oak laid in a herringbone: short boards that meet at right angles. One copy covers 4 by 4 boards' widths of 5 to 1. */
const HERRING = (() => { const L = 5, N = L * 2; return painted(640, 640, (u, v) => {
  // Boards are 1 wide and L long. In every row they move on by one, which makes the steps of the pattern.
  const x = u * N, y = v * N, i = floor(x), j = floor(y), m = (((i - j) % N) + N) % N, across = m < L, a = across ? m + (x - i) : (((j - i - 1) % N) + N) % N + (y - j), b = across ? y - j : x - i, key = across ? [(((i - m) % N) + N) % N, j, 1] : [i, (((j - ((((j - i - 1) % N) + N) % N)) % N) + N) % N, 2], own = hash(...key), g = cloud(across ? (u + own) % 1 : (v + own) % 1, across ? v : u, 9, 83, 4), grain = cloud((across ? u : v) * 0.1, across ? v : u, 90, 87, 2) - 0.5;
  return mix(mix(rgb("#c79f6d"), rgb("#a97f50"), own * 0.7 + g * 0.5 - 0.15), rgb("#5a3f26"), smooth(0.05, 0.01, min(b, 1 - b, a, L - a)) * 0.8).map((c) => c + grain * 34);
}); })();
/** Roofing felt in long dark lanes, with small stones on it. */
const FELT = (() => { const fine = grid(256, (u, v) => cloud(u, v, 110, 91, 2)), wide = grid(128, (u, v) => cloud(u, v, 4, 97, 4)); return relief(512, 512, (u, v) => { const x = u * 4, i = floor(x), f = x - i, y = (v + hash(i, 1, 5)) % 1, seam = smooth(0.05, 0.02, f) + smooth(0.012, 0.004, y), g = fine(u, v) - 0.5, c = 84 + hash(i, floor(v + hash(i, 1, 5)), 9) * 14 + (wide(u, v) - 0.5) * 34 + g * 44 - min(1, seam) * 34; return [c, c + 1, c + 4, 0.4 + g * 0.3 + (f < 0.05 ? 0.35 : 0)]; }); })();
/** Copper that has turned brown over the years, with lighter runs. */
const COPPER = (() => { const wide = grid(128, (u, v) => cloud(u, v, 4, 101, 4)), run = grid(256, (u, v) => cloud(u, v * 0.1, 30, 107, 3)), spot = grid(256, (u, v) => cloud(u, v, 26, 109, 3)); return relief(512, 512, (u, v) => { const w = wide(u, v), r = run(u, v), s = spot(u, v); return [...mix(mix(rgb("#a3694a"), rgb("#744c38"), (0.55 - w) * 2.4), rgb("#d09a74"), (r - 0.52) * 2.2 + (s - 0.66) * 1.4), 0.5 + (s - 0.5) * 0.22]; }); })();

// ---- Shelves and signs ----

/** Colors of bottles: glass and what is in it, the label, and the cap. */
const BOTTLES = [["#e9e6d8", "#f4f1e6", "#33302c"], ["#b86a24", "#f0dfb8", "#7d2a20"], ["#2b231e", "#d8c07a", "#1c1a18"], ["#d9c04a", "#fbf6dc", "#c9a227"], ["#9b2f22", "#f6eee0", "#26211d"], ["#c8d4d0", "#2f4a6d", "#b9bcc0"], ["#8fae4a", "#f7f7ea", "#4c6a24"], ["#d98a3a", "#fff4dc", "#3a2a1e"], ["#5a2f1e", "#e6c98a", "#a5281f"], ["#dfe3e0", "#c8372d", "#222222"], ["#f0c9c4", "#fdf6f3", "#b04a62"], ["#3f5a3a", "#e9dfb4", "#c7a13a"]];
/** One bottle in a drawing, `w` wide and `h` high, with its foot at [x, y]. */
const bottle = (x, y, w, h, [glass, label, cap], i) => { const n = w * 0.3, s = h * (0.56 + (i % 3) * 0.05), e = w / 2; return `<path d="M${x - e} ${y}V${y - s + e * 0.5}Q${x - e} ${y - s - e * 0.2} ${x - n / 2} ${y - s - e * 0.7}V${y - h}H${x + n / 2}V${y - s - e * 0.7}Q${x + e} ${y - s - e * 0.2} ${x + e} ${y - s + e * 0.5}V${y}Z" fill="${glass}" fill-opacity="1"/><rect x="${x - e * 0.8}" y="${y - s * 0.78}" width="${e * 0.28}" height="${s * 0.7}" fill="#fff" opacity=".34"/><rect x="${x - e * 0.92}" y="${y - s * 0.62}" width="${e * 1.84}" height="${s * 0.4}" fill="${label}"/><path d="M${x - e * 0.6} ${y - s * 0.46}h${e * 1.2}M${x - e * 0.45} ${y - s * 0.34}h${e * 0.9}" stroke="${cap}" stroke-width="${max(1, h * 0.022)}"/><rect x="${x - n * 0.62}" y="${y - h}" width="${n * 1.24}" height="${h * 0.16}" fill="${cap}"/>`; };
/** Eight rows of bottles on clear ground, in groups of the same kind. One row is a board of 2 m with 24 bottles, 32 cm high. */
const ROWS = Object.assign((() => { const c = chances(4711), W = 1024, H = 164; return fromSvg(W, H * 8, `<rect width="${W}" height="${H * 8}" fill="#a8763f" fill-opacity="${EMPTY / 255}"/>${Array.from({ length: 8 }, (_, r) => { let kind = 0, left = 0; return Array.from({ length: 24 }, (_, i) => { if (!left) { kind = floor(c() * BOTTLES.length); left = 3 + floor(c() * 4); } left--; return bottle((i + 0.5) * (W / 24), (r + 1) * H - 1, 30 + (kind % 3) * 2, H * (0.72 + (kind % 4) * 0.075), BOTTLES[kind], kind); }).join(""); }).join("")}`); })(), { cutout: true });
/** A wall of shelves with everything in it, for where nobody sees that it is flat. It shows 2 by 3 m: seven boards, each lit from above. */
const SHELVES = (() => { const c = chances(815), W = 640, H = 960, n = 7, h = H / n; return fromSvg(W, H, `<defs><linearGradient id="lit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7b8"/><stop offset=".3" stop-color="#dcae74"/><stop offset="1" stop-color="#9a6c3e"/></linearGradient></defs>${Array.from({ length: n }, (_, r) => { let kind = 0, left = 0; const y = r * h; return `<rect y="${y}" width="${W}" height="${h}" fill="url(#lit)"/><rect y="${y}" width="${W}" height="3" fill="#fffbe9"/>${Array.from({ length: 22 }, (_, i) => { if (!left) { kind = floor(c() * BOTTLES.length); left = 3 + floor(c() * 4); } left--; return bottle((i + 0.5) * (W / 22), y + h - 9, 22, h * (0.62 + (kind % 4) * 0.06), BOTTLES[kind], kind); }).join("")}<rect y="${y + h - 9}" width="${W}" height="9" fill="#7d552e"/><path d="M0 ${y + h - h * 0.3}H${W}" stroke="#b99243" stroke-width="2.5"/>`; }).join("")}${[0, 1].map((i) => `<rect x="${i * W / 2 - 5}" width="10" height="${H}" fill="#8a6035"/>`).join("")}`); })();

/** Everything written, on one sheet of 1024 by 1024. `SIGN` says where each piece is. */
export const SIGN = { bridge: [0, 0, 1024, 300], vhs: [0, 304, 320, 420], notice: [328, 304, 488, 484], banner: [496, 304, 760, 484], stele: [768, 304, 896, 804], purple: [0, 428, 320, 484], entrance: [904, 304, 944, 804], number: [952, 304, 1016, 368], plaque: [0, 492, 160, 612], hours: [168, 492, 288, 652], emblem: [296, 492, 456, 692], loading: [464, 492, 760, 552] };
const words = (x, y, size, color, t, more = "") => `<text x="${x}" y="${y}" font-family="Inter, DejaVu Sans, sans-serif" font-size="${size}" fill="${color}" ${more}>${t}</text>`;
/** The oval at both ends of the sign. The company's mark shows a head in profile. No people are drawn here, so it holds a still instead. */
const oval = (x, y, w) => { const k = w / 160; return `<ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="${w * 0.61}" fill="none" stroke="#2c2b2e" stroke-width="${8 * k}"/><g transform="translate(${x} ${y}) scale(${k})" fill="#3a393c"><ellipse cx="-16" cy="22" rx="37" ry="27"/><path d="M-40 34H8V58H-40ZM-25 -30H-7V4H-25ZM24 4H56L52 58H28Z"/><circle cx="-16" cy="-36" r="16"/><path d="M-8 -46Q12 -58 28 -40Q40 -28 40 6" fill="none" stroke="#3a393c" stroke-width="7"/></g>`; };
const SIGNS = (() => {
  const big = written("maguntia", "Schwarze", 84), x = (1024 - big.wide * 1.12) / 2, lines = (x0, y0, w, n, gap, color) => Array.from({ length: n }, (_, i) => `<rect x="${x0}" y="${y0 + i * gap}" width="${w * (i % 3 === 2 ? 0.6 : 0.92)}" height="3" fill="${color}" opacity=".7"/>`).join("");
  return fromSvg(1024, 1024, `<rect width="1024" height="1024" fill="#e9e3d4"/>
  <rect width="1024" height="300" fill="#efe9da"/><g transform="translate(${x} 172) scale(1.12 1)" fill="#38363a" stroke="#38363a" stroke-width="26" stroke-linejoin="round">${big.svg}</g><rect x="${x - 6}" y="204" width="${big.wide * 1.12 + 6}" height="13" fill="#38363a"/><rect x="${x - 6}" y="225" width="${big.wide * 1.12 + 6}" height="4" fill="#38363a"/>${oval(112, 146, 142)}${oval(912, 146, 142)}
  <rect y="304" width="320" height="116" fill="#fbfbfa"/>${words(24, 362, 62, "#23356b", "vhs", 'font-weight="800"')}${[["#e6352b", 178, 330, 13], ["#f3a51c", 206, 342, 11], ["#2f7fb8", 190, 358, 12], ["#7fb23c", 220, 364, 9], ["#23356b", 168, 352, 8]].map(([c, a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}" fill="${c}"/>`).join("")}${words(24, 386, 17, "#3a3a40", "Volkshochschule")}${words(24, 406, 15, "#3a3a40", "Oelde-Ennigerloh", 'font-weight="700"')}
  <rect x="328" y="304" width="160" height="180" fill="#f6f5f1"/><rect x="342" y="320" width="60" height="40" fill="#9fb0bd"/><rect x="410" y="320" width="62" height="40" fill="#c9b48e"/>${lines(342, 374, 130, 12, 8.6, "#55575c")}
  <rect x="496" y="304" width="264" height="180" fill="#6d4a66"/><circle cx="628" cy="352" r="20" fill="none" stroke="#e9d9a5" stroke-width="4"/>${words(628, 416, 21, "#f2ece2", "HERRENSTRASSE 9", 'text-anchor="middle" font-weight="700"')}${words(628, 446, 15, "#d9cfd6", "Praxis und Büros", 'text-anchor="middle"')}
  <rect x="768" y="304" width="128" height="500" fill="#8a5b3c"/><rect x="784" y="324" width="96" height="96" fill="#d9cbb4"/><g fill="#7a5a44"><ellipse cx="826" cy="386" rx="22" ry="16"/><path d="M820 348h12v26h-12zM854 374h18v34h-18z"/><path d="M828 350q26-8 34 26" fill="none" stroke="#7a5a44" stroke-width="5"/></g>${lines(784, 440, 96, 26, 12, "#f3e8d6")}${words(784, 776, 17, "#f3e8d6", "Brennerei", 'font-weight="700"')}
  <rect y="428" width="320" height="56" fill="#5d2a6d"/>${lines(20, 444, 200, 2, 14, "#e6d8ec")}
  <rect x="904" y="304" width="40" height="500" fill="#4d5159"/><g fill="#9a9da2" font-weight="700" font-family="Inter, DejaVu Sans, sans-serif" font-size="46">${[..."EINGANG"].map((c, i) => `<text transform="translate(940 ${790 - i * 66}) rotate(-90)">${c}</text>`).join("")}</g>
  <rect x="952" y="304" width="64" height="64" rx="5" fill="#1d3f70"/>${words(984, 350, 44, "#fff", "9", 'text-anchor="middle" font-weight="700"')}
  <rect y="492" width="160" height="120" fill="#f4f3ee"/><path d="M66 512h28v16l10 12v24h-48v-24l10-12z" fill="none" stroke="#2f2f33" stroke-width="4"/>${words(80, 584, 15, "#2f2f33", "Alte Brennerei", 'text-anchor="middle" font-weight="700"')}${words(80, 602, 13, "#2f2f33", "Oelde", 'text-anchor="middle"')}
  <rect x="168" y="492" width="120" height="160" fill="#3b3e43"/>${lines(182, 514, 92, 9, 14, "#e8e6df")}
  <rect x="296" y="492" width="160" height="200" fill="#efe9da"/>${oval(376, 592, 130)}
  <rect x="464" y="492" width="296" height="60" fill="#454a52"/>${words(612, 530, 25, "#e9e9e6", "Warenannahme", 'text-anchor="middle" font-weight="600"')}`);
})();

/** All pictures, and the number of each. */
const LIST = { brick: BRICK, tiles: TILES, plaster: PLASTER, oak: oak("#b5824a", "#94652f", "#4a3018", 5, 73), herring: HERRING, felt: FELT, copper: COPPER, rows: ROWS, shelves: SHELVES, signs: SIGNS, stone: rough({ base: "#c2ab84", light: "#e2d5b6", dark: "#8a7450", k: 113, spots: 0.3 }), leaves: twigs({ tones: ["#9fbb62", "#87a84c", "#b3cb7c", "#76983f"], dark: "#5c7a30", count: 260, long: 28, thin: 0.3, k: 5 }), herbs: twigs({ tones: ["#a9b892", "#90a37c", "#c1c9ae", "#7b9068"], dark: "#62754f", count: 420, long: 26, thin: 0.14, k: 9 }), pavers: pavers({ colors: ["#8f8d88", "#84827d", "#99978f", "#7c7a76"], joint: "#5a5751", across: 5, rows: 10, k: 17 }) };
export const PICTURES = Object.values(LIST), NUMBER = Object.fromEntries(Object.keys(LIST).map((k, i) => [k, i]));
/** The part of the signs' sheet that shows one of them, as `pane` takes it. */
export const sign = (name) => SIGN[name].map((v) => v / 1024);
