// The letters of German road signs, drawn for this project: lines of one thickness on a grid where a capital is 7 high and a line 1 thick.
// Each has its width between the middles of its outer lines first.
const LETTERS = {
  F: [3.2, "M0,0 V-7 M0,-6.5 H3.2 M0,-3.6 H2.9"], H: [3.8, "M0,-7 V0 M3.8,-7 V0 M0,-3.6 H3.8"], L: [3, "M0,-7 V-0.5 H3.2"], M: [4.8, "M0,0 V-7 L2.4,-2.4 L4.8,-7 V0"],
  f: [1.9, "M0.7,0 V-5.4 A1.2,1.1 0 0 1 1.9,-6.5 M0,-4.5 H1.9"],
  O: [3.8, "M0,-2.2 V-4.8 A1.9,1.7 0 0 1 3.8,-4.8 V-2.2 A1.9,1.7 0 0 1 0,-2.2 Z"], S: [3.6, "M3.5,-5.2 A1.75,1.5 0 0 0 1.8,-6.5 C-0.5,-6.5 -0.5,-4.1 1.3,-3.7 L2.3,-3.4 C4.2,-2.9 4,-0.5 1.8,-0.5 A1.8,1.5 0 0 1 0,-1.9"], U: [3.8, "M0,-7 V-2.4 A1.9,1.9 0 0 0 3.8,-2.4 V-7"], W: [5.8, "M0,-7 L1.45,-0.5 L2.9,-6.2 L4.35,-0.5 L5.8,-7"],
  a: [3.2, "M0.4,-3.9 A1.5,1.1 0 0 1 3.2,-3.4 V0 M3.2,-2.8 H1.5 A1.3,1.15 0 0 0 1.5,-0.5 C2.5,-0.5 3.2,-1.1 3.2,-1.8"], ä: [3.2, "M0.4,-3.9 A1.5,1.1 0 0 1 3.2,-3.4 V0 M3.2,-2.8 H1.5 A1.3,1.15 0 0 0 1.5,-0.5 C2.5,-0.5 3.2,-1.1 3.2,-1.8 M0.6,-7 V-6 M2.4,-7 V-6"], b: [3.3, "M0,-7 V0 M0,-2 A1.65,1.5 0 0 0 3.3,-2 V-2.95 A1.65,1.5 0 0 0 0,-2.95"], d: [3.3, "M3.3,-7 V0 M3.3,-2 A1.65,1.5 0 0 1 0,-2 V-2.95 A1.65,1.5 0 0 1 3.3,-2.95"],
  e: [3.3, "M0,-2.45 H3.3 V-2.95 A1.65,1.5 0 0 0 0,-2.95 V-2 A1.6,1.5 0 0 0 3.1,-1.4"], g: [3.3, "M3.3,-4.95 V0.1 A1.65,1.5 0 0 1 0.2,0.7 M3.3,-2 A1.65,1.5 0 0 1 0,-2 V-2.95 A1.65,1.5 0 0 1 3.3,-2.95"], h: [3.2, "M0,-7 V0 M0,-2.95 A1.6,1.5 0 0 1 3.2,-2.95 V0"], i: [0.1, "M0,-4.95 V0 M0,-7 V-6"],
  k: [3.1, "M0,-7 V0 M3,-4.95 L0,-1.9 M1.15,-3 L3.1,0"], l: [1.1, "M0,-7 V-1.6 A1.1,1.1 0 0 0 1.1,-0.5"], m: [5.4, "M0,-4.95 V0 M0,-3.1 A1.35,1.35 0 0 1 2.7,-3.1 V0 M2.7,-3.1 A1.35,1.35 0 0 1 5.4,-3.1 V0"], n: [3.2, "M0,-4.95 V0 M0,-2.95 A1.6,1.5 0 0 1 3.2,-2.95 V0"], o: [3.3, "M0,-2 V-2.95 A1.65,1.5 0 0 1 3.3,-2.95 V-2 A1.65,1.5 0 0 1 0,-2 Z"],
  r: [2.1, "M0,-4.95 V0 M0,-2.9 A1.8,1.6 0 0 1 2.1,-4.4"], s: [3, "M2.9,-3.7 A1.5,1 0 0 0 1.5,-4.45 C-0.4,-4.45 -0.3,-2.65 1.5,-2.5 C3.4,-2.3 3.3,-0.5 1.5,-0.5 A1.6,1 0 0 1 0.05,-1.3"], t: [1.9, "M0.7,-6.6 V-1.6 A1.1,1.1 0 0 0 1.9,-0.5 M0,-4.5 H1.9"], u: [3.2, "M0,-4.95 V-2 A1.6,1.5 0 0 0 3.2,-2 M3.2,-4.95 V0"], ü: [3.2, "M0,-4.95 V-2 A1.6,1.5 0 0 0 3.2,-2 M3.2,-4.95 V0 M0.7,-7 V-6 M2.5,-7 V-6"],
  0: [3.2, "M0,-2.1 V-4.9 A1.6,1.6 0 0 1 3.2,-4.9 V-2.1 A1.6,1.6 0 0 1 0,-2.1 Z"], 1: [1.6, "M0.1,-5.2 L1.6,-6.4 V0"], 2: [3.4, "M0.1,-4.9 A1.6,1.6 0 1 1 2.9,-3.9 L0.3,-0.5 H3.4"], 3: [3.5, "M0.2,-5.2 A1.6,1.35 0 1 1 1.6,-3.75 A1.75,1.65 0 1 1 0,-1.7"], 4: [3.9, "M2.3,-7 L0.1,-2 H3.9 M2.9,-3.7 V0"], 5: [3.4, "M3.1,-6.5 H0.6 L0.3,-3.7 A1.7,1.7 0 1 1 0,-1.6"], 6: [3.3, "M2.4,-7 L0.35,-3.1 M0,-2.1 A1.65,1.6 0 1 1 3.3,-2.1 A1.65,1.6 0 1 1 0,-2.1"], 7: [3.4, "M0,-6.5 H3.3 L1.1,0"],
  8: [3.3, "M0.25,-5.1 A1.4,1.4 0 1 1 3.05,-5.1 A1.4,1.4 0 1 1 0.25,-5.1 M0,-2.1 A1.65,1.6 0 1 1 3.3,-2.1 A1.65,1.6 0 1 1 0,-2.1"], 9: [3.3, "M0.9,0 L2.95,-3.9 M0,-4.9 A1.65,1.6 0 1 1 3.3,-4.9 A1.65,1.6 0 1 1 0,-4.9"],
};
/** A shape made narrower or wider, while its lines stay as thick as they are. */
function stretched(d, k) {
  return d.replace(/([MLCVHA])([^MLCVHAZ]*)/g, (_, how, rest) => {
    const n = rest.trim().split(/[\s,]+/).map(Number), wide = (i) => (how === "V" ? false : how === "H" ? true : how === "A" ? i % 7 === 0 || i % 7 === 5 : i % 2 === 0);
    return how + n.map((v, i) => (wide(i) ? Math.round(v * k * 1000) / 1000 : v)).join(" ");
  });
}
/** A line of text from `x0` to `x1`, standing on `y`, with capitals `tall` high. Long words get narrower letters, as on real signs. */
export function writing(text, x0, x1, y, tall, color = "#16160f") {
  const k = tall / 7, gap = 1.8, list = [...text].map((c) => { if (!LETTERS[c]) throw new Error(`road-letters.mjs has no "${c}" yet.`); return LETTERS[c]; }), natural = list.reduce((n, [w]) => n + w, 0) + gap * (list.length - 1), room = (x1 - x0) / k - 1, s = room / natural;
  let at = 0;
  const out = list.map(([w, d]) => { const p = `<path transform="translate(${Math.round(at * s * 1000) / 1000} 0)" d="${stretched(d, s)}"/>`; at += w + gap; return p; });
  return `<g transform="translate(${x0 + k / 2} ${y}) scale(${k})" fill="none" stroke="${color}" stroke-linejoin="round" stroke-linecap="butt">${out.join("")}</g>`;
}
