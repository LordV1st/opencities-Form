import * as THREE from "three";
import { quad } from "./bus-shapes.ts";
import { bend, block, bollard, box, disc, flank, flat, frame, front, grip, hose, lamp, louvres, PART, type Piece, plate, plug, prism, put, RUBBER, socket, STEEL, word } from "./charging-kit.ts";
import type { ChargingPoint } from "./charging-shapes.ts";

/** One make of charging post, looking toward +z. `size` is how wide, deep and tall it is in meters. The sources for sizes and looks are in `BUILDING.md`, under "Charging stations". */
export type Make = { size: readonly [wide: number, deep: number, tall: number]; build(points: ChargingPoint[], look?: string): Piece[] };
/** The colors of an operator, or what stands around a post there. A make that has no such look is drawn as its maker sells it. */
export const LOOKS = ["erenja", "mer", "enbw", "westfalen", "wall"] as const;

const NIGHT = "#1b1e21", ANTHRACITE = "#33373b", WHITE = "#eceeed", CONCRETE = "#a7a49c", GLASS = "#0d1013";
const kindOf = (p: ChargingPoint) => (p.socket ? "socket" : p.plugs[0]);
const mix = (a: string, b: string, t: number) => `#${new THREE.Color(a).lerpHSL(new THREE.Color(b), t).getHexString()}`;
/** Bollards in red and white, as they stand at most of the fast ones. */
const red = (x: number, z: number, high = 1.0) => bollard(x, z, high, 0.045, "#e9eaea", [[high * 0.52, high * 0.66, "#c3271f"], [high * 0.8, high * 0.92, "#c3271f"]]);
const yellow = (x: number, z: number) => bollard(x, z, 1.2, 0.07, "#e7b80c", [[0.62, 0.74, NIGHT], [0.96, 1.06, NIGHT]]);
/** A drop of cable from a gland up on a post, down in a loop and up to the plug in its holder. `sway` is how far it swings to the side. */
const drop = (from: readonly [number, number, number], to: readonly [number, number, number], low: number, sway: number, r = 0.018) => hose([from, [from[0] + sway * 0.15, from[1] - 0.22, from[2] + 0.07], [from[0] + sway * 0.7, (from[1] + low) / 2 + 0.15, from[2] + 0.12], [(from[0] + to[0]) / 2 + sway, low + 0.1, to[2] + 0.06], [(from[0] + to[0]) / 2 + sway * 0.6, low, to[2] + 0.09], [to[0] + sway * 0.25, low + 0.14, to[2] + 0.06], to], r);

/** alpitronic hypercharger HYC 150 and HYC 300. Its two narrow ends lean out over the foot, with slats, a line of light around them and the cables. The screen is on the long side, to the left of the cables. */
function hypercharger(W: number): Make {
  const LOW = 0.05, HIGH = 2.235, half = (y: number) => 0.3315 + 0.0955 * ((y - LOW) / (HIGH - LOW)), mid = (LOW + HIGH) / 2, tall = HIGH - LOW, inner = W - 0.07;
  const leant = (list: Piece[]) => bend(list, (p) => { p.z += half(p.y); });
  const end = (): Piece[] => [
    [frame(W, tall, 0.1, 0.085, 0.035, 0, mid, 0), ANTHRACITE], [box(inner, 0.17, 0.09, 0, 2.115, -0.052), "#2a2d31"],
    [quad([-inner / 2, 1.66, -0.03], [inner / 2, 1.66, -0.03], [inner / 2, 2.035, -0.092], [-inner / 2, 2.035, -0.092]), "#41464b"],
    ...louvres(inner, 1.17, 1.66, -0.01, "#4a4f55"), ...louvres(inner, 0.14, 0.72, -0.01, "#4a4f55"), [plate(inner, 0.45, 0.03, 0.004, 0, 0.945, -0.012), "#303438"],
  ];
  return {
    size: [W, 0.854, W > 0.5 ? 2.42 : 2.36],
    build(points, look) {
      const many = points.length, arms = look !== "westfalen", own = [...points.keys()].sort((a, b) => Number(kindOf(points[b]) === "socket") - Number(kindOf(points[a]) === "socket")), cables = own.filter((i) => kindOf(points[i]) !== "socket"), gap = many > 3 ? 0.17 : many > 2 ? 0.19 : W > 0.5 ? 0.42 : 0.19;
      const list: Piece[] = [[block(W - 0.1, 0.56, -0.25, 0.06, 0.02), "#26292c"], [block(W + 0.24, 0.92, -0.25, 0.015, 0.02), CONCRETE]];
      list.push(...bend([[plate(W - 0.002, tall - 0.002, 1, 0.085, 0, mid, 0.5), ANTHRACITE]], (p) => { p.z *= 2 * (half(p.y) - 0.1); }));
      const face = [...end(), lamp(frame(W - 0.012, tall - 0.012, 0.006, 0.08, 0.013, 0, mid, 0.004), many)];
      own.forEach((i, k) => {
        const x = (k - (many - 1) / 2) * gap, y = 1.0, kind = kindOf(points[i]), ring = lamp(frame(0.105, 0.145, 0.014, 0.035, 0.014, x, y, 0.004), many, i), side = cables.length > 1 && i === cables[0] ? -1 : i === cables.at(-1) ? 1 : Math.sign(x) || 1;
        if (kind === "socket") { face.push(...socket(x, y, 0, ring, 0.034)); return; }
        const top = [x, 2.03, -0.05] as const;
        face.push(...plug(x, y, -0.006, kind, ring), [new THREE.CylinderGeometry(0.018, 0.022, 0.06, 8).translate(x, 2.015, -0.05), STEEL]);
        // With an arm on top, the cable hangs from its end beside the post, so that it never lies on the ground.
        const out = side * (W / 2 + 0.2 + 0.07 * (k % 2)), z = -0.02 - 0.1 * (k % 2);
        face.push(arms && (i === cables[0] || i === cables.at(-1)) ? hose([[x, 2.0, -0.05], [x + side * 0.03, 1.75, 0.03], [side * (W / 2 + 0.05), 1.5, 0.06], [out - side * 0.02, 1.62, z + 0.03], [out, 2.12, z], [out + side * 0.03, 2.26, z - 0.05], [out + side * 0.06, 2.1, z - 0.09], [out + side * 0.07, 1.2, z - 0.05], [out + side * 0.02, 0.4, 0.06], [side * (W / 2 + 0.02), 0.24, 0.16], [x + side * 0.05, 0.45, 0.17], grip(x, y, 0)], 0.018) : drop(top, grip(x, y, 0), 0.2 + 0.05 * k, side * 0.07));
      });
      list.push(...leant(face), ...put(leant(end()), 0, 0, 0, Math.PI));
      // On each side: a panel in the colors of the operator, which narrows with the post.
      const panel = (s: number, more: Piece[]) => flank(s, W / 2 + 0.004, bend(more, (p) => { p.x *= half(p.y) * 0.955; })), area = (corners: [number, number][], color: string, z = 0): Piece => [flat(corners, z), color], bar = (a: number, b: number, color: string, z = 0) => area([[-1, a], [1, a], [1, b], [-1, b]], color, z);
      const spots = (more: Piece[]) => more.map((p) => { p[0].scale(1 / 0.38, 1, 1); return p; });
      for (const s of [-1, 1]) {
        if (look === "mer") {
          const blues = ["#2ec4c8", "#2bb0c4", "#2a92bd", "#2873b0", "#2559a0", "#234c94"], n = 30;
          for (let i = 0; i < n; i++) { const t = (i / (n - 1)) * (blues.length - 1), k = Math.min(blues.length - 2, Math.floor(t)); list.push(...panel(s, [bar(0.3 + (i * 1.79) / n, 0.3 + ((i + 1) * 1.79) / n, mix(blues[k], blues[k + 1], t - k))])); }
          list.push(...panel(s, [area([[-1, 1.66], [-0.25, 2.09], [-1, 2.09]], "#a3d2d2", 0.004), area([[-1, 0.09], [1, 0.09], [1, 0.66], [0.5, 0.56], [0, 0.49], [-0.5, 0.45], [-1, 0.44]], "#1c2023", 0.004), ...spots([...word("mer", 0.24, -0.02, 1.68, 0.006, "#f2f6f7"), ...word("HIGH POWER CHARGER", 0.05, 0.02, 1.86, 0.006, "#dfe9ee"), [disc(0.028, 0.004, -0.23, 1.86, 0.006), "#d8327e"]])]));
        } else if (look === "erenja") {
          list.push(...panel(s, [bar(0.12, 2.06, "#1f45a0"), ...spots([[disc(0.18, 0.006, 0.02, 1.74, 0.005, 28), "#76b82a"], ...word("erenja", 0.105, 0.02, 1.74, 0.012, "#ffffff"), ...[0, 1, 2].map((k): Piece => [flat([[-0.35, 0.3 + k * 0.05], [-0.1, 0.36 + k * 0.055], [0.12, 0.34 + k * 0.07], [0.34, 0.22 + k * 0.11], [0.34, 0.232 + k * 0.11], [0.12, 0.352 + k * 0.07], [-0.1, 0.372 + k * 0.055], [-0.35, 0.312 + k * 0.05]], 0.005), "#76b82a"])])]));
        } else if (look === "enbw") {
          list.push(...panel(s, [bar(0.12, 1.86, "#22329a"), bar(1.86, 2.08, "#e8ebee", 0.001), ...spots([...word("EnBW", 0.07, 0.2, 1.96, 0.006, "#26337f"), [flat([[-0.27, 1.92], [-0.13, 1.92], [-0.2, 2.02]], 0.006), "#2f7fb5"], ...word("car", 0.23, 0, 1.68, 0.006, "#f1f4f8"), ...word("EnBW mobility+", 0.055, 0, 1.52, 0.006, "#f1f4f8")])]));
        }
        list.push(...flank(s, W / 2 - 0.004, bend([[plate(2, 0.09, 0.012, 0.004, 0, 2.115, 0.01), "#2a2d31"]], (p) => { p.x *= half(p.y); })));
      }
      // The screen with its four buttons.
      list.push(...flank(-1, W / 2 + 0.004, [[plate(0.4, 0.4, 0.02, 0.02, 0.06, 1.24, 0.016), GLASS, PART.glass], front(0.3, 1.21, 1.39, 0.02, "#ffffff", PART.screen, 0.06), ...[-0.1, -0.035, 0.03, 0.095].map((x): Piece => [disc(0.012, 0.004, 0.07 + x, 1.16, 0.018, 8), "#c9ced2"]), [disc(0.02, 0.004, 0.06, 1.09, 0.018, 10), "#6fbf4a"]]));
      if (look === "erenja") list.push(...leant([[disc(0.035, 0.03, -W * 0.36, 1.93, -0.045), "#e3b51b"], [disc(0.026, 0.06, -W * 0.36, 1.93, 0), "#c3211b"]]));
      if (arms) {
        list.push([box(0.26, 0.1, 0.5, 0, 2.3, 0.05), "#2f3337"], [box(0.3, 0.02, 0.54, 0, 2.355, 0.05), "#25282b"]);
        for (const s of cables.length > 1 ? [-1, 1] : [1]) list.push([box(W / 2 + 0.16, 0.07, 0.05, s * (W / 4 + 0.13), 2.3, 0.36 - 0.05 * s), "#2f3337"], [box(0.07, 0.05, 0.12, s * (W / 2 + 0.22), 2.265, 0.34 - 0.05 * s), RUBBER]);
        if (W > 0.5) list.push([box(0.32, 0.14, 0.34, 0, 2.35, -0.1), "#2a2d31"]);
      } else list.push([box(0.18, 0.05, 0.3, 0, 2.33, 0), "#2a2d31"], [box(0.1, 0.08, 0.1, 0, 2.27, 0), "#2a2d31"]);
      if (look === "mer") list.push(...red(-W / 2 - 0.2, 0.62), ...red(W / 2 + 0.2, 0.62));
      if (look === "westfalen") list.push(...red(-W / 2 - 0.14, 0.72, 0.95));
      if (look === "enbw") for (const z of [-0.55, 0.62]) list.push(...yellow(-W / 2 - 0.4, z));
      return list;
    },
  };
}

/** alpitronic hypercharger HYC50 on its stand: a slab of black glass with a narrow screen and a cable on each side that a spring holds up. */
const hyc50: Make = {
  size: [0.52, 0.3, 2.12],
  build(points) {
    const many = points.length, list: Piece[] = [
      [block(0.4, 0.3, -0.25, 0.02, 0.02), CONCRETE], [block(0.35, 0.17, 0.02, 0.95, 0.02), "#4a4f50"], [plate(0.35, 0.09, 0.02, 0.004, 0, 0.55, 0.1), "#2b2e30"], [plate(0.35, 1.2, 0.05, 0.01, 0, 1.2, -0.06), "#3d4243"],
      [plate(0.52, 1.25, 0.19, 0.035, 0, 1.24, 0.1), "#4a4f50"], [plate(0.51, 1.24, 0.02, 0.035, 0, 1.24, 0.118), GLASS, PART.glass],
      [plate(0.15, 0.44, 0.006, 0.012, 0, 1.13, 0.124), "#262a2d"], front(0.125, 1.1, 1.33, 0.128, "#ffffff", PART.screen), [plate(0.12, 0.15, 0.006, 0.008, 0, 0.99, 0.128), "#3a3f43"], ...word("bolt", 0.05, -0.17, 1.12, 0.122, "#dfe4e6"),
    ];
    points.slice(0, 2).forEach((p, i) => {
      const s = i ? 1 : -1, x = s * 0.3;
      list.push(lamp(plate(0.012, 0.085, 0.004, 0.004, s * 0.14, 0.97, 0.122), many, i), [box(0.06, 0.13, 0.12, s * 0.285, 1.0, 0), "#3d4243"], ...put(plug(0, 0, 0, kindOf(p), null), x + s * 0.02, 1.0, 0.02, s * 0.9));
      // The arm: a straight tube, then a spring, then a bow over the top.
      list.push(hose([[s * 0.24, 1.2, -0.03], [s * 0.3, 1.24, -0.03], [s * 0.31, 1.4, -0.03], [s * 0.31, 1.85, -0.03], [s * 0.32, 2.02, -0.02], [s * 0.38, 2.09, 0], [s * 0.46, 2.04, 0.02]], 0.02, "#565b5d"), [new THREE.CylinderGeometry(0.026, 0.026, 0.3, 10).translate(s * 0.31, 1.45, -0.03), "#8a8f8e"]);
      list.push(hose([[s * 0.46, 2.04, 0.02], [s * 0.53, 1.8, 0.03], [s * 0.56, 1.1, 0.06], [s * 0.53, 0.4, 0.1], [s * 0.45, 0.16, 0.13], [s * 0.36, 0.3, 0.16], [s * 0.38, 0.62, 0.15], [s * 0.42, 0.87, 0.1]], 0.017));
    });
    return list;
  },
};

/** The post that Tritium builds for IONITY: white, narrower at the foot, with a ring of light over it. */
const ionity: Make = {
  size: [0.72, 0.5, 2.6],
  build(points) {
    const many = points.length, violet = ["#4b2a8c", "#6b2a90", "#8d2790", "#b0238b", "#cf1f86", "#e0218a"], taper = (y: number) => 0.88 + 0.12 * ((y - 0.2) / 1.95), z = 0.25;
    const bird = (): Piece[] => [[flat([[0, -0.1], [0.03, -0.02], [0.09, 0.02], [0.17, 0.015], [0.27, 0.035], [0.17, 0.05], [0.07, 0.065], [0.015, 0.05], [-0.01, 0.085], [-0.035, 0.045], [-0.09, 0.06], [-0.18, 0.075], [-0.28, 0.06], [-0.18, 0.045], [-0.1, 0.015], [-0.045, -0.02]].map(([x, h]) => [x, 1.88 + h]), z + 0.005), "#e0218a"]];
    const body: Piece[] = [
      [block(0.72, 0.5, 0.2, 2.15, 0.03), "#f0f2f2"], front(0.004, 0.2, 2.15, z + 0.002, "#b9bfc2", undefined, 0.03), ...bird(),
      [plate(0.135, 0.64, 0.02, 0.06, 0, 1.31, z + 0.012), GLASS, PART.glass], [plate(0.1, 0.17, 0.006, 0.02, 0, 1.2, z + 0.016), "#2b3034"], front(0.07, 1.4, 1.54, z + 0.016, "#ffffff", PART.screen), lamp(plate(0.05, 0.008, 0.004, 0.002, 0, 1.36, z + 0.016), many, 0), ...plug(0, 1.06, z + 0.004, kindOf(points[0]), null),
      ...word("IONITY", 0.115, -0.21, 0.58, z + 0.005, violet, true), front(0.09, 0.98, 1.05, z + 0.005, "#2c4fa3", undefined, -0.18), front(0.07, 0.84, 0.96, z + 0.005, "#d5d9db", undefined, -0.18),
    ];
    for (const s of [-1, 1]) body.push(...flank(s, 0.365, word("IONITY", 0.1, 0.12, 1.82, 0, violet, true)));
    body.push(...put([...bird(), ...louvres(0.32, 0.72, 1.68, z + 0.016, "#e4e7e8", 0.05, 0.012), ...word("IONITY", 0.1, 0.27, 1.45, z + 0.005, violet, true)], 0, 0, 0, Math.PI));
    const list: Piece[] = [[block(0.6, 0.42, -0.25, 0.21, 0.02), "#4a4f52"], [block(0.86, 0.66, -0.25, 0.02, 0.02), CONCRETE], ...bend(body, (p) => { p.x *= taper(p.y); p.z *= taper(p.y); })];
    // The ring lies flat over the post and lifts its front edge. Two dark struts carry it from behind.
    const ring = [[frame(0.82, 0.52, 0.035, 0.06, 0.075, 0, 0, 0), "#42474a"] as Piece, lamp(frame(0.824, 0.524, 0.022, 0.06, 0.06, 0, 0, 0.022), many)];
    for (const [g] of ring) g.rotateX(Math.PI / 2 - 0.16).translate(0, 2.52, 0.16);
    list.push(...ring);
    for (const s of [-1, 1]) list.push([new THREE.ExtrudeGeometry(new THREE.Shape([[-0.2, 2.14], [0.04, 2.14], [-0.02, 2.5], [-0.1, 2.49]].map(([a, b]) => new THREE.Vector2(a, b))), { depth: 0.03, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(s * 0.13 + 0.015, 0, 0), "#33383b"]);
    list.push([box(0.29, 0.05, 0.3, 0, 2.17, -0.03), "#33383b"], hose([[0.33, 2.0, 0.06], [0.42, 2.06, 0.1], [0.5, 1.9, 0.14], [0.54, 1.2, 0.2], [0.46, 0.55, 0.3], [0.3, 0.42, 0.37], [0.1, 0.62, 0.38], [0, 0.9, 0.385]], 0.022));
    for (const s of [-1, 1]) list.push(...red(s * 0.5, 0.55));
    return list;
  },
};

/** ABB Terra 53, with cut corners in front, three cables, and a big perforated panel on each side. */
const terra53: Make = {
  size: [0.525, 0.76, 1.9],
  build(points, look) {
    const many = points.length, blue = look === "enbw" ? "#22329a" : "#d9dcdd", w = 0.2625, d = 0.38, list: Piece[] = [];
    const plan = (s: number): [number, number][] => [[-w * s, -d * s], [w * s, -d * s], [w * s, (d - 0.12) * s], [(w - 0.12) * s, d * s], [(0.12 - w) * s, d * s], [-w * s, (d - 0.12) * s]];
    list.push([prism(plan(1.06), -0.25, 0.14), "#8d9396"], [prism(plan(1), 0.14, 1.84), "#e9ecec"], [prism(plan(1.03), 1.84, 1.9), "#9ba1a4"], [box(0.54, 1.7, 0.06, 0, 0.99, -0.36), "#9ba1a4"]);
    for (const s of [-1, 1]) {
      const dots: Piece[] = [[plate(0.44, 1.38, 0.006, 0.006, 0, 0.92, 0.004), blue], [plate(0.31, 1.02, 0.006, 0.004, 0, 0.84, 0.008), "#a9afb2"], ...louvres(0.29, 0.36, 1.32, 0.018, "#b9bfc1", 0.04, 0.006), [plate(0.13, 0.19, 0.012, 0.01, s < 0 ? 0.15 : -0.15, 1.52, 0.01), "#dfe3e4"]];
      if (look === "enbw") dots.push(...word("EnBW", 0.055, s * 0.02, 1.72, 0.004, "#26337f"));
      list.push(...put(flank(s, w, dots), 0, 0, -0.06));
    }
    list.push([plate(0.27, 1.45, 0.006, 0.006, 0, 0.92, d + 0.004), blue], [plate(0.18, 0.2, 0.012, 0.01, 0.01, 1.4, d + 0.01), "#e1e5e6"], front(0.14, 1.33, 1.46, d + 0.014, "#ffffff", PART.screen, 0.01), [disc(0.022, 0.05, -0.085, 1.22, d + 0.02), "#c3211b"], [plate(0.1, 0.09, 0.012, 0.006, 0.05, 1.21, d + 0.012), "#3d454a"], [plate(0.26, 0.26, 0.05, 0.01, 0, 0.98, d + 0.014), "#23272a"], [box(0.27, 0.03, 0.09, 0, 1.115, d + 0.03), "#c9ced0"]);
    points.forEach((p, i) => {
      const x = (i - (many - 1) / 2) * 0.085, s = i < many / 2 && many > 1 ? -1 : 1, blueish = kindOf(p) === "CHAdeMO";
      list.push(lamp(box(0.055, 0.014, 0.006, x, 1.116, d + 0.078), many, i), ...plug(x, 0.99, d + 0.01, kindOf(p), null, blueish ? "#1f64b4" : RUBBER));
      list.push([new THREE.CylinderGeometry(0.022, 0.022, 0.05, 8).rotateZ(Math.PI / 2).translate(s * (w + 0.02), 1.5 + 0.05 * (i % 2), 0.09), RUBBER], hose([[s * (w + 0.02), 1.5 + 0.05 * (i % 2), 0.09], [s * (w + 0.1), 1.42, 0.11], [s * (w + 0.13 + 0.03 * i), 0.7, 0.16], [s * (w + 0.09), 0.12 + 0.03 * i, 0.3], [s * 0.16, 0.1 + 0.03 * i, d + 0.18], [x + s * 0.03, 0.42, d + 0.18], grip(x, 0.99, d + 0.01)], 0.017));
    });
    if (look === "enbw") for (const s of [-1, 1]) list.push(...yellow(s * 0.5, 0.75));
    return list;
  },
};

/** Compleo DUO: a slim white cabinet of three parts with a small screen on top and a socket on each side. */
const duo: Make = {
  size: [0.4, 0.22, 1.441],
  build(points) {
    const many = points.length, list: Piece[] = [[block(0.48, 0.3, -0.25, 0.01, 0.01), CONCRETE], [block(0.375, 0.2, 0.01, 0.17, 0.008), "#565b5e"], [block(0.4, 0.22, 1.415, 1.441, 0.008), "#dfe2e2"]];
    for (const [a, b] of [[0.17, 0.47], [0.476, 0.8], [0.806, 1.41]]) list.push([block(0.4, 0.22, a, b, 0.008), WHITE], [block(0.392, 0.212, b, b + 0.006, 0.008), "#8f9598"]);
    list.push([plate(0.105, 0.075, 0.01, 0.006, 0.05, 1.32, 0.116), "#30363a"], front(0.08, 1.295, 1.345, 0.12, "#ffffff", PART.screen, 0.05), ...word("bolt", 0.045, 0.05, 1.22, 0.115, "#6b7276"), front(0.055, 1.13, 1.16, 0.115, "#aab0b3", undefined, 0.05), [plate(0.022, 0.15, 0.026, 0.008, -0.155, 1.05, 0.134), "#23272a"], [disc(0.012, 0.008, -0.155, 0.94, 0.114, 8), "#8f9598"]);
    points.slice(0, 2).forEach((_, i) => list.push(...flank(i ? 1 : -1, 0.2, [[plate(0.115, 0.17, 0.03, 0.012, 0, 0.97, 0.028), "#33393d"], [plate(0.085, 0.1, 0.012, 0.03, 0, 0.955, 0.036), "#1e2225"], lamp(plate(0.07, 0.01, 0.004, 0.002, 0, 1.035, 0.031), many, i)])));
    return list;
  },
};

/** Compleo CITO 240: a white cabinet that is cut off toward the front, with a tall black panel for one fast cable and a socket on the side. */
const cito: Make = {
  size: [0.721, 0.341, 1.608],
  build(points) {
    const many = points.length, w = 0.36, d = 0.17, list: Piece[] = [], plan = (s: number, cut: number): [number, number][] => [[-w * s, -d * s], [w * s, -d * s], [w * s, (d - cut) * s], [(w - cut) * s, d * s], [(cut - w) * s, d * s], [-w * s, (d - cut) * s]];
    list.push([prism(plan(1.06, 0.1), -0.25, 0.02), CONCRETE], [prism(plan(0.94, 0.09), 0.02, 0.08), "#2c3033"], [prism(plan(1, 0.09), 0.08, 1.52), WHITE], [prism(plan(1.02, 0.09), 1.52, 1.608), "#d9dddd"]);
    for (let k = 0; k < 13; k++) for (const y of [1.55, 1.572]) list.push([disc(0.006, 0.004, (k - 6) * 0.038, y, d * 1.02 + 0.002, 6), "#6f7679"]);
    list.push(...louvres(0.3, 0.32, 0.56, d + 0.01, "#dfe2e2", 0.03, 0.006), [plate(0.3, 0.8, 0.008, 0.006, 0, 1.05, d + 0.006), "#121517", PART.glass], front(0.085, 1.3, 1.35, d + 0.01, "#ffffff", PART.screen), [plate(0.3, 0.1, 0.04, 0.006, 0, 0.69, d + 0.03), "#25292c"], [plate(0.035, 0.17, 0.014, 0.006, 0.225, 0.86, d + 0.012), "#1d2022"]);
    const green = "#4db56a";
    points.forEach((p, i) => {
      if (kindOf(p) === "socket") { list.push(...flank(-1, w, [...socket(-0.03, 0.98, 0.004, lamp(frame(0.12, 0.12, 0.012, 0.02, 0.014, -0.03, 0.98, 0.006), many, i), 0.04)])); return; }
      list.push([frame(0.12, 0.16, 0.014, 0.02, 0.012, 0, 0.84, d + 0.018), green], lamp(plate(0.05, 0.012, 0.004, 0.003, 0, 0.95, d + 0.01), many, i), ...plug(0, 0.84, d + 0.008, kindOf(p), null));
      list.push([new THREE.CylinderGeometry(0.02, 0.024, 0.06, 8).rotateZ(Math.PI / 2).translate(w + 0.02, 1.38, 0), RUBBER], hose([[w + 0.03, 1.38, 0], [w + 0.08, 1.28, 0.02], [w + 0.13, 0.8, 0.06], [w + 0.16, 0.3, 0.12], [w + 0.02, 0.12, 0.24], [0.16, 0.2, 0.34], [0.03, 0.5, 0.33], grip(0, 0.84, d + 0.008)], 0.016));
    });
    return list;
  },
};

/** innogy eStation smart: a dark core between two light shields that are round at the foot, with a socket on each narrow side. */
const estation: Make = {
  size: [0.3, 0.2, 1.46],
  build(points) {
    const many = points.length, list: Piece[] = [[block(0.4, 0.3, -0.25, 0.015, 0.02), "#b3b0a8"], [block(0.25, 0.15, 0.015, 1.4, 0.02), "#3a3d42"]];
    for (const turn of [0, Math.PI]) list.push(...put([[plate(0.3, 1.24, 0.022, 0.03, 0, 0.84, 0.1, 0.15), "#c9cdce"]], 0, 0, 0, turn));
    list.push([box(0.3, 0.02, 0.17, 0, 1.45, 0), "#c9cdce"]);
    points.slice(0, 2).forEach((_, i) => list.push(...flank(i ? 1 : -1, 0.125, [[plate(0.135, 0.42, 0.014, 0.06, 0, 1.15, 0.01), "#eef0ef"], lamp(plate(0.045, 0.012, 0.004, 0.005, 0, 1.325, 0.013), many, i), ...word("bolt", 0.045, 0, 1.28, 0.012, "#3a3d42"), front(0.1, 1.12, 1.235, 0.012, "#c4c9cb"), front(0.03, 1.125, 1.155, 0.014, "#24282b", undefined, 0.03), front(0.035, 1.125, 1.145, 0.014, "#d9822b", undefined, -0.03), [disc(0.045, 0.012, 0, 1.03, 0.012, 18), "#aeb4b7"], [box(0.03, 0.03, 0.02, 0, 0.99, 0.018), "#d5d9da"]])));
    return list;
  },
};

/** Wirelane's own column for streets: a long body with cut corners on a back panel, and a round socket with a ring of light on each side. */
const wirelane: Make = {
  size: [0.42, 0.36, 1.48],
  build(points) {
    const many = points.length, grey = "#a3abaa", silver = "#c6cccb", list: Piece[] = [[block(0.5, 0.44, -0.25, 0.01, 0.01), CONCRETE]];
    // The panel behind, whose upper edge is folded back, and its wider foot.
    const back = (y: number) => (y > 1.38 ? (y - 1.38) * 0.7 : 0);
    list.push(...bend([[plate(0.42, 1.14, 0.1, 0.015, 0, 0.91, -0.06), grey]], (p) => { if (p.z < -0.1) p.z += back(p.y); }), [plate(0.4, 1.08, 0.006, 0.01, 0, 0.92, -0.055), "#b2b9b8"], [box(0.43, 0.34, 0.12, 0, 0.17, -0.115), grey], [box(0.434, 0.006, 0.122, 0, 0.34, -0.115), "#6d7474"], [plate(0.1, 0.1, 0.004, 0.004, -0.1, 0.24, -0.052), "#949c9b"], [plate(0.1, 0.1, 0.004, 0.004, 0.1, 0.24, -0.052), "#949c9b"]);
    // The body: cut off at the top and the foot, toward the middle of its front.
    const shell = (w: number, low: number, high: number, cut: number, deep: number, z: number) => new THREE.ExtrudeGeometry(new THREE.Shape([[-w / 2, low + cut], [-0.05, low], [0.05, low], [w / 2, low + cut], [w / 2, high - 0.08], [w / 2 - 0.08, high], [0.08 - w / 2, high], [-w / 2, high - 0.08]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: deep, bevelEnabled: false }).translate(0, 0, z - deep);
    list.push([shell(0.37, 0.3, 1.33, 0.13, 0.19, 0.135), "#3b4244"], [shell(0.372, 0.3, 1.332, 0.13, 0.012, 0.15), silver], front(0.05, 0.24, 1.33, 0.152, "#8e9493"), [box(0.052, 1.1, 0.014, 0, 0.79, 0.152), STEEL]);
    list.push([plate(0.105, 0.15, 0.008, 0.008, 0.105, 1.13, 0.158), "#dfe3e3"], [plate(0.085, 0.085, 0.004, 0.006, 0.105, 1.15, 0.16), GLASS, PART.glass], front(0.065, 1.125, 1.175, 0.162, "#ffffff", PART.screen, 0.105), front(0.085, 0.88, 1.2, 0.152, "#eef0ef", undefined, -0.1), front(0.03, 1.2, 1.23, 0.152, "#2c3133", undefined, -0.1), front(0.05, 0.47, 0.53, 0.152, "#e8ebea", undefined, -0.12));
    points.slice(0, 2).forEach((_, i) => {
      const ring = lamp(new THREE.TorusGeometry(0.052, 0.011, 6, 22).translate(0.03, 1.13, 0.006), many, i);
      list.push(...flank(i ? 1 : -1, 0.186, [...socket(0.03, 1.13, 0.002, ring, 0.044, "#15181a"), front(0.09, 0.55, 0.68, 0.003, "#b9bfbe", undefined, 0.03), front(0.05, 0.9, 0.93, 0.003, "#dfe3e3", undefined, 0.03)]));
    });
    return list;
  },
};

/** ABL eMH3, a box for a wall with a socket on each side. It needs something to hang on: the wall that it hangs on, or a post. */
const emh3: Make = {
  size: [0.394, 0.192, 1.42],
  build(points, look) {
    const many = points.length, y = 1.17, list: Piece[] = [
      [plate(0.36, 0.46, 0.12, 0.05, 0, y, 0.02), "#23272a"], [plate(0.394, 0.492, 0.06, 0.06, 0, y, 0.075), "#c3c8ca"], [plate(0.366, 0.464, 0.012, 0.05, 0, y, 0.082), GLASS, PART.glass], front(0.06, y + 0.17, y + 0.185, 0.085, "#cfd4d6"), ...[0, 1].slice(0, many).map((i) => lamp(plate(0.05, 0.01, 0.004, 0.003, i ? 0.05 : -0.05, y - 0.19, 0.086), many, i)),
    ];
    points.slice(0, 2).forEach((_, i) => { const s = i ? 1 : -1; list.push(...put(flank(s, 0.18, socket(0, y - 0.03, 0.01, null, 0.045)), 0, 0, -0.04)); });
    if (look === "wall") {
      // The white garden wall of the hotel, with a grey foot, roof tiles on top and the sign beside the box.
      const from = -3.7, to = 5.9, mid = (from + to) / 2, long = to - from, tiles = "#5b4a45";
      list.push([box(long, 1.98, 0.24, mid, 0.79, -0.22), "#e9e9e5"], [box(long + 0.01, 0.75, 0.27, mid, -0.085, -0.22), "#7d8184"]);
      for (const s of [-1, 1]) list.push([quad([from - 0.05, 1.76, -0.22 + s * 0.27], [to + 0.05, 1.76, -0.22 + s * 0.27], [to + 0.05, 1.93, -0.22], [from - 0.05, 1.93, -0.22]), tiles]);
      for (let x = from; x < to; x += 0.2) for (const s of [-1, 1]) list.push([new THREE.CylinderGeometry(0.035, 0.035, 0.33, 6, 1, true).rotateX(s * 1.0).translate(x + 0.05, 1.855, -0.22 + s * 0.135), "#665550"]);
      list.push([plate(0.3, 0.46, 0.006, 0.01, 0.72, 1.2, -0.094), "#f3f5f3"], ...word("Ladestation", 0.05, 0.72, 1.16, -0.09, "#1d8a55"), ...word("car", 0.11, 0.72, 1.31, -0.09, "#1d8a55"), [box(0.03, 0.03, 0.03, 0.2, 1.68, -0.09), "#cfd3d4"], [box(2.4, 0.022, 0.022, -1.0, 1.7, -0.09), "#d9dcdc"], [box(0.022, 0.32, 0.022, 0.1, 1.55, -0.09), "#d9dcdc"]);
    } else list.push([block(0.12, 0.1, -0.25, 1.4, 0.01), "#8d9396"]);
    return list;
  },
};

/** ChargePoint CP4300 on its post, with an orange front and two cables that are held up at the top. */
const cp4300: Make = {
  size: [0.394, 0.31, 1.8095],
  build(points) {
    const many = points.length, list: Piece[] = [
      [block(0.3, 0.3, -0.25, 0.02, 0.01), CONCRETE], [box(0.21, 0.09, 0.2, 0, 0.065, -0.06), "#c2c6c8"], [box(0.13, 1.66, 0.11, 0, 0.9, -0.07), "#b6bbbe"], [box(0.085, 1.64, 0.012, 0, 0.9, -0.012), "#ee7a1a"], [plate(0.24, 0.07, 0.2, 0.03, 0, 1.7745, 0.03, 0.01), "#2b2e31"],
      [plate(0.394, 0.43, 0.13, 0.035, 0, 1.17, 0.12), "#b9bec1"], [plate(0.376, 0.412, 0.02, 0.03, 0, 1.17, 0.13), "#191c1f", PART.glass], front(0.13, 1.18, 1.25, 0.134, "#ffffff", PART.screen), front(0.17, 1.3, 1.315, 0.133, "#e9791d"), ...[-0.04, -0.02, 0, 0.02, 0.04].map((x): Piece => [disc(0.004, 0.003, x, 1.15, 0.132, 6), "#e9a23b"]), [disc(0.02, 0.003, 0, 1.08, 0.132, 12), "#cfd4d6"],
    ];
    points.slice(0, 2).forEach((_, i) => {
      const s = i ? 1 : -1;
      list.push(lamp(plate(0.012, 0.2, 0.006, 0.004, s * 0.18, 1.17, 0.134), many, i), [box(0.05, 0.12, 0.09, s * 0.215, 1.17, 0.05), "#2b2e31"], ...put(plug(0, 0, 0, "Typ 2", null), s * 0.24, 1.17, 0.04, s * 1.35));
      list.push([box(0.012, 0.34, 0.012, s * 0.1, 1.56, -0.02), "#2b2e31"], hose([[s * 0.1, 1.74, -0.03], [s * 0.11, 1.4, -0.03], [s * 0.09, 0.95, -0.02], [s * 0.1, 0.5, 0], [s * 0.18, 0.31, 0.04], [s * 0.36, 0.32, 0.07], [s * 0.43, 0.55, 0.08], [s * 0.42, 0.88, 0.08], [s * 0.38, 1.03, 0.07]], 0.011));
    });
    return list;
  },
};

/** ads-tec ChargePost: a big white cabinet with a battery inside. Two cables are in front, and a screen as tall as a person is on the other side. */
const chargepost: Make = {
  size: [1.2, 0.95, 2.4],
  build(points) {
    const many = points.length, w = 1.2, d = 0.95, z = d / 2, list: Piece[] = [
      [block(1.5, 1.3, -0.25, 0.03, 0.02), CONCRETE], [block(w - 0.1, d - 0.1, 0.03, 0.17, 0.02), NIGHT], [block(w, d, 0.17, 2.24, 0.06), "#eef0f0"], [block(w - 0.05, d - 0.05, 2.24, 2.27, 0.05), "#3a3f42"], [block(w, d, 2.27, 2.35, 0.06), "#eef0f0"], [block(w - 0.24, d - 0.2, 2.35, 2.4, 0.05), "#dfe2e2"],
      front(w - 0.14, 1.79, 1.8, z + 0.003, "#b9bfc1"), front(w - 0.14, 0.32, 0.325, z + 0.003, "#b9bfc1"), ...word("300 kW", 0.17, 0, 1.58, z + 0.005, "#c3271f"), [plate(0.62, 0.62, 0.02, 0.01, 0, 1.1, z + 0.012), "#15181a"], front(0.13, 1.14, 1.35, z + 0.016, "#ffffff", PART.screen), [plate(0.1, 0.11, 0.01, 0.006, 0, 0.98, z + 0.02), "#2f5f3c"],
    ];
    points.slice(0, 2).forEach((p, i) => {
      const s = i ? 1 : -1, x = s * 0.2, top = [s * 0.42, 1.86, z + 0.02] as const;
      list.push(lamp(plate(0.13, 0.014, 0.006, 0.003, x, 1.37, z + 0.018), many, i), ...plug(x, 1.16, z + 0.012, kindOf(p), null), [disc(0.045, 0.05, top[0], top[1], z + 0.03), RUBBER], hose([[top[0], top[1] - 0.02, z + 0.05], [top[0] + s * 0.02, 1.6, z + 0.1], [s * 0.48, 0.9, z + 0.13], [s * 0.45, 0.28, z + 0.17], [s * 0.33, 0.2, z + 0.2], [s * 0.21, 0.4, z + 0.18], grip(x, 1.16, z + 0.012)], 0.024, "#3c4142"));
    });
    // The other side has the screen for advertising. Nobody knows what it shows, so it is dark.
    list.push(...put([[plate(1.06, 1.94, 0.012, 0.01, 0, 1.23, z + 0.008), "#0e1113", PART.glass], [plate(0.93, 1.65, 0.004, 0.004, 0, 1.27, z + 0.012), "#1d2a38", PART.glass]], 0, 0, 0, Math.PI));
    for (const s of [-1, 1]) list.push(...flank(s, w / 2, [front(d - 0.14, 1.79, 1.8, 0.003, "#b9bfc1"), front(d - 0.14, 2.04, 2.05, 0.003, "#b9bfc1"), [plate(0.03, 0.16, 0.02, 0.008, s * -0.32, 1.15, 0.02), "#cfd4d6"]]));
    return list;
  },
};

/** The column of the Stadtwerke Ostmünsterland: a plain gray cabinet with the company's name on its wide front, and a reader, a meter and a socket on each narrow side. */
const so: Make = {
  size: [0.65, 0.27, 1.6],
  build(points) {
    const many = points.length, z = 0.135, lime = "#d3e01f", red = "#c2185f", dark = "#5a1f38", list: Piece[] = [[block(0.75, 0.37, -0.25, 0.01, 0.01), CONCRETE], [block(0.63, 0.25, 0.01, 0.03, 0.004), NIGHT], [block(0.65, 0.27, 0.03, 1.6, 0.004), "#777a7d"]];
    /** A plug with a flash on it, whose cable runs down to `low`. */
    const cable = (w: number, top: number, low: number, at: number): Piece[] => {
      const r = w / 2, body = top - 0.095, line = w * 0.075;
      return [
        ...[-1, 1].map((s) => front(w * 0.17, top - 0.11, top, at, lime, undefined, s * w * 0.27)), front(w, body - r * 0.62, body, at, lime), [new THREE.CircleGeometry(r, 14, Math.PI, Math.PI).scale(1, 0.85, 1).translate(0, body - r * 0.62, at), lime], front(line * 2, low, body - r * 1.3, at, lime),
        ...word("bolt", w * 0.95, 0, body - w * 0.4, at + 0.0015, "#6f7275"),
      ];
    };
    const sticker = (w: number, y: number, at: number): Piece[] => [front(w, y - 0.022, y + 0.022, at, "#f1f3f0"), front(0.022, y - 0.013, y + 0.013, at + 0.0015, "#6cb22e", undefined, -w * 0.36), ...word("Regioladen+", w * 0.125, w * 0.1, y, at + 0.0015, "#3c4144")];
    list.push(...word("SO", 0.17, 0, 1.383, z + 0.003, [lime, red]), ...word("eSTATION", 0.088, 0, 1.247, z + 0.003, "#f2f4f3"), ...bend(word("Ladestation", 0.0435, 0, 1.176, z + 0.003, lime), (p) => { p.y += (p.y - 1.176) * 0.45; }), ...word("für E-Fahrzeuge", 0.064, 0, 1.122, z + 0.003, lime), ...cable(0.146, 0.798, 0.304, z + 0.003), front(0.14, 1.55, 1.597, z + 0.003, "#6cb22e"), ...sticker(0.14, 1.527, z + 0.003));
    points.slice(0, 2).forEach((_, i) => list.push(...flank(i ? 1 : -1, 0.325, [
      [plate(0.117, 0.234, 0.004, 0.004, 0, 1.432, 0.004), "#d9dee0"], ...sticker(0.108, 1.526, 0.006), front(0.07, 1.476, 1.498, 0.006, "#ffffff", PART.screen), lamp(plate(0.07, 0.006, 0.001, 0.002, 0, 1.466, 0.0065), many, i),
      ...[0.012, 0.021, 0.03].map((r): Piece => [new THREE.RingGeometry(r - 0.0025, r, 14).translate(0, 1.42, 0.006), "#4b5358"]), front(0.06, 1.33, 1.366, 0.006, "#5d666b"), front(0.034, 1.334, 1.35, 0.0075, "#aebf9d"),
      front(0.09, 1.245, 1.31, 0.003, NIGHT), front(0.034, 1.26, 1.294, 0.0045, "#e4e7e7", undefined, -0.022), front(0.03, 1.262, 1.29, 0.0045, "#6f767a", undefined, 0.022),
      [plate(0.095, 0.084, 0.014, 0.012, 0, 1.153, 0.014), RUBBER], [disc(0.034, 0.044, 0, 1.153, 0.03), "#22262a"], [box(0.03, 0.03, 0.035, 0, 1.112, 0.026), RUBBER],
      ...word("SO", 0.045, 0.045, 1.014, 0.003, [lime, red]), ...word("STADTWERKE", 0.0215, -0.044, 0.985, 0.003, dark), ...word("OSTMÜNSTERLAND", 0.0215, 0.0015, 0.965, 0.003, dark), ...cable(0.137, 0.812, 0.073, 0.003),
    ])));
    return list;
  },
};

/** Every make that a post can name in `model`. `check.mjs` has the same names, and the tests compare them. */
export const MAKES: Record<string, Make> = { hyc150: hypercharger(0.42), hyc300: hypercharger(0.732), hyc50, ionity, terra53, duo, cito, estation, wirelane, emh3, cp4300, chargepost, so };
