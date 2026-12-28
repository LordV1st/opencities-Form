// Draws the chapel of St. Georg in Stromberg near Oelde, and puts it on the map as a detailed model. Run it from the main folder:
//   node site/scripts/art/oelde-kapelle-georg.mjs
// The walls follow photos and a 3D mesh that were only looked at and measured: every picture on them is drawn by code.
import { arch, dormer, eave, facet, limewash, panes, slates, window, zigzag } from "./oelde-kirchen-kit.mjs";
import { recess } from "./oelde-gotik-kit.mjs";
import { fromSvg, putOnMap } from "./oelde-park-kit.mjs";
import { arched, frameOn, pen, rad, sandstone, spotOn } from "./oelde-rathaus-kit.mjs";

const { cos, PI, sin } = Math;
/** The chapel has eight equal sides. In its grid one of them looks along x, and the door is in the one that looks to the southeast. */
const K = frameOn(444981.8, 5739522.25, -8.5);
const GROUND = 140.12, LOW = 139.3, EAVE = 144.5, WALL = 4.64;
/** The roof from its edge up to the lantern: how far its eight corners are from the middle, and how high. */
const ROOF = [[5.05, EAVE], [4.2, 145.45], [3, 146.9], [1.9, 148.42], [0.72, 150.4]];
const plate = (w, stone, shade) => fromSvg(640, 240, `<rect width="640" height="240" fill="${stone}"/><rect x="12" y="12" width="616" height="216" fill="none" stroke="${shade}" stroke-width="5"/><path d="M110 24h420q18 0 18 14q58 6 58 82t-58 82q0 14-18 14H110q-18 0-18-14q-58-6-58-82t58-82q0-14 18-14z" fill="none" stroke="${shade}" stroke-width="7"/>${[62, 98].map((y, j) => Array.from({ length: 34 }, (_, i) => `<path d="M${96 + i * 13.4} ${y}v${16 + ((i * 7 + j * 3) % 3) * 4}${i % 3 ? "" : "h7"}${i % 5 ? "" : "m0-9h-7"}" stroke="${shade}" stroke-width="3" fill="none"/>`).join("")).join("")}${[142, 170].map((y) => [92, 430].map((x) => Array.from({ length: 10 }, (_, i) => `<path d="M${x + i * 12.6} ${y}v15${i % 2 ? "h6" : ""}" stroke="${shade}" stroke-width="3" fill="none"/>`).join("")).join("")).join("")}<path d="M284 140h72v40q0 26-36 34q-36-8-36-34z" fill="${stone}" stroke="${shade}" stroke-width="6"/><circle cx="320" cy="160" r="9" fill="${shade}"/><path d="M306 190q14-26 28 0z" fill="${shade}"/>${[-1, 1].map((s) => [0, 1, 2, 3].map((i) => `<path d="M${320 + s * 14} 218q${s * (40 + i * 8)}-${8 + i * 10} ${s * (52 + i * 6)}-${30 + i * 17}" fill="none" stroke="${shade}" stroke-width="6"/>`).join("")).join("")}`);
const sundial = fromSvg(256, 256, `<rect width="256" height="256" fill="#d0a85c"/><path d="M30 46h196" stroke="#a88443" stroke-width="3"/>${Array.from({ length: 11 }, (_, i) => { const a = rad(12 + i * 15.6); return `<path d="M${128 + 60 * cos(a)} ${46 + 60 * sin(a)}L${128 + 170 * cos(a)} ${46 + 170 * sin(a)}" stroke="#a88443" stroke-width="2.6"/>`; }).join("")}`);
const PICTURES = [
  limewash({ base: "#edebe6" }), slates({ tones: ["#4b4e54", "#484b51", "#505359", "#46484e"], lichen: 0.4, k: 11 }), sandstone({ base: "#d2ad66", k: 8 }), panes({ base: [38, 44, 50], across: 4, rows: 8, k: 14 }),
  zigzag({ colors: ["#3f2c26", "#37261f", "#49342c"], turns: 2, n: 15, k: 35 }), sundial, plate(1, "#b8a584", "#86765a"), plate(1, "#cba65d", "#9a7a3e"),
];
const L = {
  white: { kind: 12, color: "#ffffff", picture: 0, size: [4, 4], flat: "#edebe6", under: 4 }, slate: { kind: 12, color: "#ffffff", picture: 1, size: [2, 2.1], flat: "#4b4f57", under: 3 }, ochre: { kind: 12, color: "#ffffff", picture: 2, size: [1.6, 1.6], flat: "#d2ad66", under: 4 },
  glass: { kind: 11, color: "#ffffff", picture: 3, size: [0.72, 1.44], flat: "#2f363c", under: 8 }, door: { kind: 12, color: "#ffffff", picture: 4, flat: "#3b2923", under: 7 }, dial: { kind: 12, color: "#ffffff", picture: 5, flat: "#d0a85c", under: 4 }, plate: { kind: 12, color: "#ffffff", picture: 6, flat: "#b8a584", under: 1 }, golden: { kind: 12, color: "#ffffff", picture: 7, flat: "#cba65d", under: 4 },
  board: { kind: 7, color: "#33353a" }, zinc: { kind: 5, color: "#4a4f55" }, lead: { kind: 3, color: "#3d424b" }, iron: { kind: 5, color: "#2a2c2f" }, gold: { kind: 6, color: "#dcb95e" }, base: { kind: 1, color: "#a29b8c" }, wood: { kind: 7, color: "#77736a" }, bell: { kind: 5, color: "#6d5a3a" }, pipe: { kind: 4, color: "#e6e5e0" },
};
/** One of eight corners, `r` meters from the middle. */
const corner = (i, r, z) => { const a = rad(-22.5 + i * 45); return [r * cos(a), r * sin(a), z]; };
/** Eight flat sides around the middle that follow a list of [radius, height] from below. */
const around = (P, look, list) => { for (let i = 0; i < 8; i++) for (let j = 0; j + 1 < list.length; j++) { const [[r, z], [s, y]] = [list[j], list[j + 1]]; facet(P, K, look, s < 0.01 ? [corner(i, r, z), corner(i + 1, r, z), [0, 0, y]] : [corner(i, r, z), corner(i + 1, r, z), corner(i + 1, s, y), corner(i, s, y)], { step: 2.4 }); } };
/** A flat frame of ochre around an opening. */
const frame = (P, f, outer, inner) => (P.light ? f.sheet(L.ochre, outer, 0.02, { holes: [inner] }) : f.solid(L.ochre, outer, -0.01, 0.03, { holes: [inner] }));

/** The side with the door, and above it an oval window, a stone with the name of the founder and a sundial. */
function front(P, f) {
  const c = f.long / 2, inner = arched(c, 1.06, GROUND + 0.1, GROUND + 1.78, GROUND + 1.92, 10), outer = arched(c, 1.4, LOW, GROUND + 1.86, GROUND + 2.1, 10), n = P.phone ? 14 : 30;
  // Two half circles with straight pieces between them.
  const oval = (h, w) => Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * 2 * PI; return [c + (w - h) * Math.sign(cos(a)) * (i % (n / 2) === n / 4 ? 0 : 1) + h * cos(a), GROUND + 2.9 + h * sin(a)]; });
  if (P.light) { f.field(L.white, 0, f.long, LOW, EAVE); f.sheet(L.door, inner, 0.03); return; }
  f.sheet(L.white, [[0, LOW], [f.long, LOW], [f.long, EAVE], [0, EAVE]], 0, { holes: [arched(c, 1.06, LOW + 0.01, GROUND + 1.78, GROUND + 1.92, 10), oval(0.2, 0.32)] });
  frame(P, f, outer, arched(c, 1.06, LOW + 0.01, GROUND + 1.78, GROUND + 1.92, 10));
  recess(P, f, L.white, inner, 0.32); f.sheet(L.door, inner, -0.28, { uv: (u, z) => [(u - c + 0.53) / 1.06, 1 - (z - GROUND - 0.1) / 1.84] });
  f.box(L.base, c - 0.6, c + 0.6, LOW, GROUND + 0.1, -0.32, 0.1);
  if (!P.phone) { f.box(L.iron, c - 0.47, c - 0.42, GROUND + 0.86, GROUND + 1.12, -0.28, -0.262); f.box(L.iron, c - 0.46, c - 0.33, GROUND + 1, GROUND + 1.025, -0.245, -0.22); }
  recess(P, f, L.white, oval(0.2, 0.32), 0.24); f.sheet(L.glass, oval(0.19, 0.31), -0.215); frame(P, f, oval(0.31, 0.43), oval(0.2, 0.32));
  f.box(L.plate, c - 0.41, c + 0.41, GROUND + 2.16, GROUND + 2.47, 0, 0.02); f.pane(L.plate, c - 0.41, c + 0.41, GROUND + 2.16, GROUND + 2.47, 0.04, { part: [0, 0, 1, 1] });
  const z = GROUND + 3.33; f.box(L.dial, c - 0.25, c + 0.25, z, z + 0.5, 0, 0.012); f.pane(L.dial, c - 0.25, c + 0.25, z, z + 0.5, 0.032, { part: [0, 0, 1, 1] });
  // The rod that throws the shadow, and the one that holds it.
  const at = ([u, d, h]) => f.at(u, d, h); P.rod(at, L.iron, [[c + 0.01, 0.03, z + 0.41], [c - 0.13, 0.34, z + 0.02]], 0.007, { sides: 4 }); P.rod(at, L.iron, [[c - 0.1, 0.03, z + 0.3], [c - 0.1, 0.27, z + 0.11]], 0.006, { sides: 4 });
}

/** The side toward the road: a deep niche with an arch, where a picture stood during processions, a stone below it and a walled-up arch near the ground. */
function niche(P, f) {
  const c = f.long / 2, inner = arched(c, 1.27, GROUND + 2.17, GROUND + 3.22, GROUND + 3.45, 12), outer = arched(c, 1.93, GROUND + 2.05, GROUND + 3.45, GROUND + 3.76, 12), low = arched(c, 1.12, LOW + 0.02, GROUND + 1.18, GROUND + 1.36, 10);
  if (P.light) { f.field(L.white, 0, f.long, LOW, EAVE); return frame(P, f, outer, inner); }
  f.sheet(L.white, [[0, LOW], [f.long, LOW], [f.long, EAVE], [0, EAVE]], 0, { holes: [inner, low] });
  recess(P, f, L.white, inner, 0.55); recess(P, f, L.white, low, 0.07); frame(P, f, outer, inner);
  f.box(L.ochre, c - 0.98, c + 0.98, GROUND + 1.99, GROUND + 2.09, 0, 0.08); f.box(L.ochre, c - 0.94, c + 0.94, GROUND + 1.91, GROUND + 1.99, 0, 0.05);
  f.box(L.golden, c - 0.41, c + 0.41, GROUND + 1.57, GROUND + 1.88, 0, 0.02); f.pane(L.golden, c - 0.41, c + 0.41, GROUND + 1.57, GROUND + 1.88, 0.04, { part: [0, 0, 1, 1] });
}

function walls(P) {
  for (let i = 0; i < 8; i++) {
    // 0 looks along x to the east, and the others follow to the north, west and south.
    const f = P.wall(K, corner(i, WALL).slice(0, 2), corner(i + 1, WALL).slice(0, 2)), c = f.long / 2;
    if (i === 7) front(P, f); else if (i === 1) niche(P, f);
    else if (i % 2) f.field(L.white, 0, f.long, LOW, EAVE);
    else {
      const a = arch(c, 0.38, GROUND + 1.5, GROUND + 2.92), hole = a.ring(0, P.phone ? 4 : 8);
      if (P.light) f.field(L.white, 0, f.long, LOW, EAVE); else f.sheet(L.white, [[0, LOW], [f.long, LOW], [f.long, EAVE], [0, EAVE]], 0, { holes: [hole] });
      window(P, f, { trim: L.ochre, glass: L.glass, bar: L.iron }, a, { frame: 0.17, deep: 0.28, slope: 0.05, sill: false });
      if (!P.light) { f.box(L.ochre, c - 0.55, c + 0.55, GROUND + 1.33, GROUND + 1.5, -0.01, 0.03); P.quad(L.ochre, [f.at(c - 0.38, 0.03, GROUND + 1.5), f.at(c + 0.38, 0.03, GROUND + 1.5), f.at(c + 0.33, -0.27, GROUND + 1.56), f.at(c - 0.33, -0.27, GROUND + 1.56)], { uv: [[0, 0], [0.76, 0], [0.7, 0.3], [0.05, 0.3]].map((q) => spotOn(L.ochre, ...q)) }); }
      // A wrought-iron arm for a lamp, beside the door.
      if (i === 6 && !P.phone && !P.light) { const at = ([u, d, h]) => f.at(u, d, h); P.rod(at, L.iron, [[f.long - 0.2, 0, EAVE - 0.35], [f.long - 0.2, 0.42, EAVE - 0.22]], 0.012, { sides: 5 }); P.rod(at, L.iron, [[f.long - 0.2, 0, EAVE - 0.75], [f.long - 0.2, 0.36, EAVE - 0.25]], 0.009, { sides: 5 }); }
    }
    if (P.light) continue;
    if (i !== 7) f.box(L.base, -0.02, f.long + 0.02, LOW, GROUND + 0.1, 0, 0.06, { skip: "lrb" }); else for (const [a, b] of [[-0.02, c - 0.7], [c + 0.7, f.long + 0.02]]) f.box(L.base, a, b, LOW, GROUND + 0.14, 0, 0.08, { skip: "b" });
    const [a, b] = [corner(i, ROOF[0][0]), corner(i + 1, ROOF[0][0])]; eave(P, K, L, a, b, EAVE + 0.01, 0.38, { high: 0.12, pipes: [] });
    // Below the roof's edge the boards are painted like the stone.
    const g = P.wall(K, a, b), l = g.long, z = EAVE - 0.135; P.quad(L.ochre, [g.at(0.16, -0.38, z), g.at(l - 0.16, -0.38, z), g.at(l, -0.03, z), g.at(0, -0.03, z)], { uv: [[0, 0], [l, 0], [l, 0.4], [0, 0.4]].map((q) => spotOn(L.ochre, ...q)) });
  }
  // The pipe from the gutter stands at the corner between two plain sides.
  if (!P.light) { const [q, r, s] = [5.05, 4.75, 4.72].map((v) => corner(5, v)); P.rod(K, L.pipe, [[q[0], q[1], EAVE - 0.1], [q[0], q[1], EAVE - 0.3], [r[0], r[1], EAVE - 0.75], [s[0], s[1], LOW]], 0.045, { sides: P.phone ? 5 : 8 }); }
}

/** The roof, its three small dormers, and the lantern with its bell, onion and golden flag. */
function roof(P) {
  around(P, L.slate, P.light ? [ROOF[0], ROOF[2], ROOF[4]] : ROOF);
  if (!P.light) for (const deg of [-45, 45, 135]) { const k = 3.02, z = 146.9 - (k / cos(PI / 8) - 3) * 1.21; dormer(P, K, { front: L.wood, slate: L.slate, edge: L.board }, [k * cos(rad(deg)), k * sin(rad(deg)), z - 0.02], deg, { w: 0.5, h: 0.36, tip: 0.26, rise: 1.36, over: 0.14 }); }
  const Z = 150.3;
  if (P.light) return around(P, L.lead, [[0.62, Z], [0.62, Z + 1.2], [0.9, Z + 1.2], [0.55, Z + 1.6], [0.6, Z + 2.2], [0.12, Z + 2.6], [0.22, Z + 3], [0, Z + 4.2]]);
  around(P, L.lead, [[0.74, Z], [0.74, Z + 0.1], [0.68, Z + 0.13], [0.68, Z + 0.32], [0.72, Z + 0.34], [0.72, Z + 0.4], [0.5, Z + 0.42]]); P.plate(K, L.lead, Array.from({ length: 8 }, (_, i) => corner(i, 0.52).slice(0, 2)), Z + 0.42);
  for (let i = 0; i < 8; i++) {
    const [x, y] = corner(i, 0.62), f = P.wall(K, corner(i, 0.66).slice(0, 2), corner(i + 1, 0.66).slice(0, 2)), l = f.long;
    P.turned(K, L.lead, [x, y], [[0.055, Z + 0.4], [0.055, Z + 1.36]], { sides: 4, soft: false });
    // Between the posts the beam below the small roof is cut into an arch.
    const bow = arched(l / 2, l - 0.1, Z + 0.9, Z + 1.1, Z + 1.24, P.phone ? 4 : 8).slice(2); f.sheet(L.lead, [[0, Z + 1.36], [0, Z + 1.08], [0.05, Z + 1.08], ...[...bow].reverse(), [l - 0.05, Z + 1.08], [l, Z + 1.08], [l, Z + 1.36]], 0);
  }
  P.turned(K, L.bell, [0, 0], [[0.25, Z + 0.62], [0.24, Z + 0.66], [0.17, Z + 0.78], [0.14, Z + 0.95], [0.08, Z + 1.02], [0, Z + 1.03]], { sides: P.phone ? 8 : 14 }); P.rod(K, L.lead, [[-0.6, 0, Z + 1.12], [0.6, 0, Z + 1.12]], 0.04, { sides: 4 });
  P.plate(K, L.lead, Array.from({ length: 8 }, (_, i) => corner(i, 0.9).slice(0, 2)), Z + 1.32, { down: true });
  around(P, L.lead, [[0.92, Z + 1.32], [0.92, Z + 1.38]]); around(P, L.slate, [[0.92, Z + 1.38], [0.72, Z + 1.54], [0.6, Z + 1.74], [0.57, Z + 1.84], [0.63, Z + 2], [0.64, Z + 2.2], [0.58, Z + 2.4], [0.42, Z + 2.58], [0.24, Z + 2.66]]);
  around(P, L.lead, [[0.24, Z + 2.66], [0.3, Z + 2.7], [0.3, Z + 2.74], [0.19, Z + 2.8], [0.24, Z + 2.9], [0.27, Z + 3.02], [0.2, Z + 3.2], [0.1, Z + 3.42], [0.07, Z + 3.6], [0.04, Z + 4.1]]);
  P.turned(K, L.lead, [0, 0], [[0.04, Z + 4.08], [0.1, Z + 4.14], [0.115, Z + 4.21], [0.09, Z + 4.29], [0.025, Z + 4.33], [0.018, Z + 5.05], [0, Z + 5.08]], { sides: 8 });
  // The flag turns with the wind. Here it points away from the west wind.
  const a = rad(20), f = P.wall(K, [0, 0], [cos(a), sin(a)]); f.solid(L.gold, [[-0.16, Z + 4.84], [0, Z + 4.76], [0.36, Z + 4.78], [0.62, Z + 4.7], [0.52, Z + 4.86], [0.66, Z + 4.98], [0.36, Z + 4.97], [0, Z + 4.97]], -0.008, 0.008);
}

await putOnMap("kapelle-st-georg-stromberg", {
  name: "Kapelle St. Georg", building: "w520124714", source: "https://commons.wikimedia.org/wiki/Category:Kapelle_St._Georg_(Stromberg)", spot: K.park([0, 0]), phone: true, open: false,
  draw: (m, light, phone) => { const P = pen(m, { light, phone }); walls(P); roof(P); },
  notes: "Drawn by code after photos on Wikimedia Commons by Ath (CC0) and a public 3D mesh of 2019 that were only looked at and measured. No picture of a real wall is used, and the inscriptions are lines that nobody can read. Estimated: the four sides that no photo shows, and the third dormer.",
}, PICTURES);
