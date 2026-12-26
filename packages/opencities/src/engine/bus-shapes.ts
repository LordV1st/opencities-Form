import * as THREE from "three";

/** What each piece is made of. The shader draws the rest. */
export const PART = { plain: 0, paint: 1, glass: 2, front: 3, back: 4, display: 5, sign: 7, text: 8, paving: 9, lamp: 10 } as const;
type Point = readonly [number, number, number];
type Piece = [g: THREE.BufferGeometry, color: string, part?: number];

/** Joins colored pieces into one shape. */
export function join(list: Piece[]) {
  const all = { position: [] as number[], normal: [] as number[], uv: [] as number[], aColor: [] as number[], aPart: [] as number[] };
  for (const [g, color, part = PART.plain] of list) {
    const f = g.index ? g.toNonIndexed() : g, rgb = new THREE.Color().setStyle(color, THREE.LinearSRGBColorSpace).toArray(), n = f.attributes.position.count;
    all.position.push(...f.attributes.position.array); all.normal.push(...f.attributes.normal.array); all.uv.push(...f.attributes.uv.array);
    for (let i = 0; i < n; i++) { all.aColor.push(...rgb); all.aPart.push(part); }
    g.dispose(); if (f !== g) f.dispose();
  }
  const g = new THREE.BufferGeometry();
  for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2], ["aColor", 3], ["aPart", 1]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(all[name], size));
  return g;
}

const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
/** A flat piece with four corners: bottom left, bottom right, top right and top left, seen from its front. */
export function quad(a: Point, b: Point, c: Point, d: Point, [u0, v0, u1, v1]: number[] = [0, 0, 1, 1]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  g.computeVertexNormals();
  return g;
}
/** A pane on a side of a bus that drives toward +z. The right side is -x. */
const sidePane = (right: boolean, x: number, y0: number, y1: number, z0: number, z1: number, uv?: number[]) => (right ? quad([-x, y0, z0], [-x, y0, z1], [-x, y1, z1], [-x, y1, z0], uv) : quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], uv));

type Ring = { z: number; top: number; wide: number };
/** The body: one rounded section after another from the back to the front, closed at both ends. */
function shell(rings: Ring[], low: number) {
  const round = ({ z, top, wide: w }: Ring): Point[] => { const r = Math.min(0.32, (top - low) / 3); return [[w, low, z], [w, top - r, z], [w - r * 0.3, top - r * 0.3, z], [w - r, top, z], [-w + r, top, z], [-w + r * 0.3, top - r * 0.3, z], [-w, top - r, z], [-w, low, z]]; };
  const position: number[] = [], lines = rings.map(round), tri = (...p: Point[]) => { for (const q of p) position.push(...q); };
  for (let i = 1; i < lines.length; i++) {
    const a = lines[i - 1], b = lines[i];
    for (let k = 0; k < 8; k++) { const n = (k + 1) % 8; tri(a[k], b[n], b[k]); tri(a[k], a[n], b[n]); }
  }
  for (const [l, front] of [[lines[0], false], [lines[lines.length - 1], true]] as const) for (let k = 1; k < 7; k++) front ? tri(l[0], l[k], l[k + 1]) : tri(l[0], l[k + 1], l[k]);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((position.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}
const wheel = (x: number, z: number, r: number): Piece[] => {
  const side = Math.sign(x);
  return [
    [new THREE.CircleGeometry(r + 0.09, 18, 0, Math.PI).rotateY((side * Math.PI) / 2).translate(x + side * 0.004, r - 0.02, z), "#121416"],
    [new THREE.CylinderGeometry(r, r, 0.26, 18).rotateZ(Math.PI / 2).translate(x - side * 0.1, r, z), "#191a1c"],
    [new THREE.CylinderGeometry(r * 0.56, r * 0.56, 0.02, 14).rotateZ(Math.PI / 2).translate(x + side * 0.035, r, z), "#9ea3a7"],
    [new THREE.CylinderGeometry(r * 0.18, r * 0.2, 0.05, 10).rotateZ(Math.PI / 2).translate(x + side * 0.05, r, z), "#6d7276"],
  ];
};

export type Body = { long: number; wide: number; tall: number; /** Meters from the front to each axle. */ axles: [number, number]; shape: () => THREE.BufferGeometry };
const WHITE = "#f3f3f0", DARK = "#15191c", TRIM = "#23282c";

/** A low-floor city bus of twelve meters, with doors on the right. */
function cityBus() {
  const w = 1.265, list: Piece[] = [[shell([{ z: -6, top: 2.9, wide: 1.16 }, { z: -5.88, top: 3, wide: w }, { z: 5.7, top: 3, wide: w }, { z: 5.92, top: 2.97, wide: 1.2 }, { z: 6, top: 2.9, wide: 1.1 }], 0.32), WHITE, PART.paint]];
  const doors: [number, number][] = [[4.42, 5.62], [-0.42, 0.9]];
  for (const right of [false, true]) {
    const free = right ? [[-5.55, -0.5], [0.98, 4.34]] : [[-5.55, 5.5]];
    for (const [a, b] of free) {
      list.push([sidePane(right, w + 0.004, 1.12, 2.5, a, b), DARK]);
      const n = Math.max(1, Math.round((b - a) / 1.55));
      for (let i = 0; i < n; i++) { const z0 = a + ((b - a) * i) / n + 0.03, z1 = a + ((b - a) * (i + 1)) / n - 0.03; list.push([sidePane(right, w + 0.009, 1.16, 2.46, z0, z1), "#2c363d", PART.glass], [sidePane(right, w + 0.012, 2.1, 2.115, z0 + 0.04, z1 - 0.04), "#0e1113"]); }
    }
    for (const z of [3.3, -2.6]) list.push(...wheel((right ? -1 : 1) * w, z, 0.48));
    list.push([sidePane(right, w + 0.003, 0.32, 0.44, -5.8, 5.6), TRIM], [sidePane(right, w + 0.003, 0.98, 1.0, -5.8, 5.6), "#c9cbca"]);
    // Side markers in amber.
    for (const z of [-4.6, -0.9, 2.1]) list.push([sidePane(right, w + 0.006, 0.72, 0.77, z, z + 0.14), "#d98a1c"]);
  }
  for (const [a, b] of doors) {
    const m = (a + b) / 2;
    list.push([sidePane(true, w + 0.005, 0.36, 2.56, a, b), DARK]);
    for (const [c, d] of [[a + 0.05, m - 0.02], [m + 0.02, b - 0.05]]) list.push([sidePane(true, w + 0.011, 0.46, 2.46, c, d), "#33404a", PART.glass]);
    for (const z of [m - 0.09, m + 0.09]) list.push([box(0.025, 0.9, 0.025, -w - 0.03, 1.35, z), "#e3b21c"]);
  }
  // The front: windshield, display, lights and wipers.
  list.push(
    [quad([-1.1, 0.98, 6.004], [1.1, 0.98, 6.004], [1.04, 2.86, 6.004], [-1.04, 2.86, 6.004]), DARK], [quad([-1.05, 1.04, 6.01], [1.05, 1.04, 6.01], [1.02, 2.46, 6.01], [-1.02, 2.46, 6.01]), "#34424b", PART.glass],
    [quad([-0.92, 2.51, 6.014], [0.92, 2.51, 6.014], [0.92, 2.81, 6.014], [-0.92, 2.81, 6.014]), "#0b0b0a", PART.display],
    [box(0.02, 0.9, 0.02, -0.35, 1.42, 6.03).rotateZ(0), "#0c0e10"], [box(0.02, 0.9, 0.02, 0.45, 1.42, 6.03), "#0c0e10"],
    [quad([-1.12, 0.32, 6.006], [1.12, 0.32, 6.006], [1.12, 0.5, 6.006], [-1.12, 0.5, 6.006]), TRIM], [quad([-0.26, 0.54, 6.012], [0.26, 0.54, 6.012], [0.26, 0.65, 6.012], [-0.26, 0.65, 6.012]), "#eef0ef"],
  );
  for (const s of [-1, 1]) list.push(
    [quad([s * 0.86 - 0.2, 0.62, 6.014], [s * 0.86 + 0.2, 0.62, 6.014], [s * 0.86 + 0.2, 0.84, 6.014], [s * 0.86 - 0.2, 0.84, 6.014]), "#dfe3e2", PART.front],
    [box(0.04, 0.04, 0.42, s * 1.2, 2.72, 6.1), DARK], [box(0.22, 0.44, 0.1, s * 1.26, 2.42, 6.3), DARK],
    [quad([s * 1.03 + 0.09, 0.8, -6.008], [s * 1.03 - 0.09, 0.8, -6.008], [s * 1.03 - 0.09, 1.42, -6.008], [s * 1.03 + 0.09, 1.42, -6.008]), "#8f1712", PART.back],
  );
  // The back: window, engine cover and number.
  list.push(
    [quad([0.98, 1.72, -6.006], [-0.98, 1.72, -6.006], [-0.95, 2.5, -6.006], [0.95, 2.5, -6.006]), "#2c363d", PART.glass], [quad([0.82, 0.72, -6.006], [-0.82, 0.72, -6.006], [-0.82, 1.5, -6.006], [0.82, 1.5, -6.006]), "#d9dad7"],
    ...[0.86, 1.0, 1.14, 1.28].map((y): Piece => [quad([0.7, y, -6.01], [-0.7, y, -6.01], [-0.7, y + 0.05, -6.01], [0.7, y + 0.05, -6.01]), TRIM]),
    [quad([1.12, 0.32, -6.007], [-1.12, 0.32, -6.007], [-1.12, 0.5, -6.007], [1.12, 0.5, -6.007]), TRIM], [quad([0.26, 0.55, -6.01], [-0.26, 0.55, -6.01], [-0.26, 0.66, -6.01], [0.26, 0.66, -6.01]), "#eef0ef"],
    [quad([0.3, 2.56, -6.01], [-0.3, 2.56, -6.01], [-0.3, 2.82, -6.01], [0.3, 2.82, -6.01]), "#0b0b0a"], [quad([0.28, 2.57, -6.014], [-0.28, 2.57, -6.014], [-0.28, 2.81, -6.014], [0.28, 2.81, -6.014], [0, 0, 0.27, 1]), "#0b0b0a", PART.display],
    [sidePane(true, w + 0.016, 2.2, 2.44, 2.72, 4.22), "#0b0b0a", PART.display],
    // On the roof: air conditioning and two hatches.
    [box(1.7, 0.24, 2.3, 0, 3.1, 2.4), "#dfe0dd"], [box(1.3, 0.05, 1.9, 0, 3.24, 2.4), "#b8bcbb"], [box(1.5, 0.2, 1.5, 0, 3.08, -4.5), "#d3d5d2"], [box(0.8, 0.07, 0.8, 0, 3.03, -0.3), "#c3c7c6"], [box(0.8, 0.07, 0.8, 0, 3.03, -2.6), "#c3c7c6"],
  );
  return join(list);
}

/** A van, or the longer and taller one that volunteers drive as a small bus. */
function van(long: number, w: number, tall: number, small: boolean) {
  const f = long / 2, nose = small ? 1.18 : 1.02, foot = f - (small ? 0.95 : 1.02), head = foot - (small ? 0.72 : 0.82), list: Piece[] = [[shell([{ z: -f, top: tall - 0.1, wide: w - 0.08 }, { z: -f + 0.1, top: tall, wide: w }, { z: head, top: tall, wide: w }, { z: foot, top: nose + 0.12, wide: w }, { z: f - 0.18, top: nose - 0.06, wide: w - 0.04 }, { z: f, top: nose - 0.28, wide: w - 0.14 }], 0.3), WHITE, PART.paint]];
  const sill = nose + 0.06, lid = tall - 0.26;
  list.push([quad([-w + 0.14, nose + 0.16, foot + 0.02], [w - 0.14, nose + 0.16, foot + 0.02], [w - 0.24, lid + 0.06, head + 0.06], [-w + 0.24, lid + 0.06, head + 0.06]), "#34424b", PART.glass]);
  for (const right of [false, true]) {
    // The front side window follows the windshield.
    const x = w + 0.008, z0 = head - 0.72, corners: Point[] = [[x, sill, foot - 0.12], [x, sill, z0], [x, lid, z0], [x, lid, head - 0.02]];
    list.push([right ? quad([-x, sill, z0], [-x, sill, foot - 0.12], [-x, lid, head - 0.02], [-x, lid, z0]) : quad(corners[0], corners[1], corners[2], corners[3]), "#2c363d", PART.glass]);
    const n = small ? 4 : 2, back = -f + 0.25;
    for (let i = 0; i < n; i++) list.push([sidePane(right, x, sill, lid, back + ((z0 - 0.08 - back) * i) / n + 0.04, back + ((z0 - 0.08 - back) * (i + 1)) / n - 0.04), "#2c363d", PART.glass]);
    for (const z of [f - 0.95, -f + (small ? 1.55 : 0.98)]) list.push(...wheel((right ? -1 : 1) * w, z, 0.35));
    list.push([sidePane(right, w + 0.003, 0.3, 0.42, -f + 0.1, f - 0.4), TRIM], [box(0.16, 0.2, 0.1, (right ? -1 : 1) * (w + 0.12), nose + 0.22, foot - 0.12), DARK]);
  }
  if (small) list.push([sidePane(true, w + 0.004, 0.4, lid + 0.04, head - 1.95, head - 0.82), DARK], [sidePane(true, w + 0.011, 0.5, lid, head - 1.88, head - 1.4), "#33404a", PART.glass], [sidePane(true, w + 0.011, 0.5, lid, head - 1.36, head - 0.88), "#33404a", PART.glass]);
  const shown = small ? 0.72 : 0.56, bottom = lid - 0.1;
  list.push(
    // The line stands behind the top of the windshield.
    [quad([-shown, bottom, head + 0.2], [shown, bottom, head + 0.2], [shown, bottom + 0.2, head + 0.075], [-shown, bottom + 0.2, head + 0.075]), "#0b0b0a", PART.display],
    [quad([w - 0.2, sill, -f - 0.006], [-w + 0.2, sill, -f - 0.006], [-w + 0.26, lid, -f - 0.006], [w - 0.26, lid, -f - 0.006]), "#2c363d", PART.glass],
    [quad([0.26, 0.62, -f - 0.008], [-0.26, 0.62, -f - 0.008], [-0.26, 0.73, -f - 0.008], [0.26, 0.73, -f - 0.008]), "#eef0ef"], [quad([-0.26, 0.42, f + 0.006], [0.26, 0.42, f + 0.006], [0.26, 0.53, f + 0.006], [-0.26, 0.53, f + 0.006]), "#eef0ef"],
    [quad([-w + 0.2, 0.3, f + 0.005], [w - 0.2, 0.3, f + 0.005], [w - 0.2, 0.42, f + 0.005], [-w + 0.2, 0.42, f + 0.005]), TRIM],
  );
  for (const s of [-1, 1]) list.push(
    [quad([s * (w - 0.33) - 0.15, 0.6, f + 0.012], [s * (w - 0.33) + 0.15, 0.6, f + 0.012], [s * (w - 0.33) + 0.15, 0.74, f + 0.012], [s * (w - 0.33) - 0.15, 0.74, f + 0.012]), "#dfe3e2", PART.front],
    [quad([s * (w - 0.16) + 0.06, 0.75, -f - 0.008], [s * (w - 0.16) - 0.06, 0.75, -f - 0.008], [s * (w - 0.16) - 0.06, 1.25, -f - 0.008], [s * (w - 0.16) + 0.06, 1.25, -f - 0.008]), "#8f1712", PART.back],
  );
  if (small) list.push([box(1.1, 0.14, 1.2, 0, tall + 0.06, -0.6), "#dfe0dd"]);
  return join(list);
}

export const BODIES: Record<"bus" | "small" | "van", Body> = {
  bus: { long: 12, wide: 2.55, tall: 3.2, axles: [2.7, 8.6], shape: cityBus },
  small: { long: 7.2, wide: 2.06, tall: 2.8, axles: [0.95, 5.65], shape: () => van(7.2, 1.03, 2.75, true) },
  van: { long: 5.1, wide: 1.94, tall: 1.95, axles: [0.95, 4.12], shape: () => van(5.1, 0.97, 1.94, false) },
};

/** A stop's pole: the round sign, a board with the name and the lines, and the timetable behind glass. It looks toward +z. */
export function poleShape() {
  const GREY = "#8d9497", list: Piece[] = [
    [new THREE.CylinderGeometry(0.032, 0.036, 3, 8).translate(0, 1.5, 0), GREY], [new THREE.CylinderGeometry(0.12, 0.14, 0.05, 10).translate(0, 0.025, 0), "#6f7679"], [new THREE.CylinderGeometry(0.23, 0.23, 0.02, 28).rotateX(Math.PI / 2).translate(0, 2.76, 0.045), "#0f7a43"],
    [box(0.56, 0.4, 0.022, 0, 2.28, 0.045), "#dfe2e0"], [box(0.46, 0.68, 0.05, 0, 1.42, 0.055), "#5d6569"],
  ];
  for (const s of [1, -1]) {
    const face = (w: number, y0: number, y1: number, z: number, uv: number[], color: string, part: number): Piece => [quad([-s * w, y0, z], [s * w, y0, z], [s * w, y1, z], [-s * w, y1, z], uv), color, part];
    list.push(face(0.225, 2.535, 2.985, 0.045 + s * 0.0115, [-1, -1, 1, 1], "#f3d21b", PART.sign), face(0.27, 2.09, 2.47, 0.045 + s * 0.0125, [0, 0.66, 1, 1], "#f6f6f2", PART.text), face(0.21, 1.1, 1.74, 0.055 + s * 0.0265, [0, 0, 1, 0.64], "#f6f6f2", PART.text));
  }
  return join(list);
}

/** The sign "only buses may drive in": a red ring, and a small plate with a bus below it. It looks toward +z. */
export function onlyBusesShape() {
  const disc = (r: number, z: number) => new THREE.CylinderGeometry(r, r, 0.012, 28).rotateX(Math.PI / 2).translate(0, 2.42, z), plate = (w: number, h: number, x: number, y: number, z: number, color: string): Piece => [box(w, h, 0.012, x, y, z), color];
  return join([
    [new THREE.CylinderGeometry(0.03, 0.034, 2.75, 8).translate(0, 1.375, 0), "#8d9497"], [disc(0.3, 0.04), "#c1121f"], [disc(0.215, 0.048), "#f5f5f1"],
    plate(0.5, 0.28, 0, 1.92, 0.04, "#1d1f20"), plate(0.48, 0.26, 0, 1.92, 0.044, "#f5f5f1"), plate(0.34, 0.12, 0, 1.935, 0.048, "#1d1f20"), ...[-0.1, 0, 0.1].map((x) => plate(0.07, 0.045, x, 1.955, 0.052, "#f5f5f1")),
    ...[-0.1, 0.1].map((x): Piece => [new THREE.CylinderGeometry(0.028, 0.028, 0.012, 12).rotateX(Math.PI / 2).translate(x, 1.87, 0.048), "#1d1f20"]),
  ]);
}

/** A shelter with a flat roof, open toward +z, `w` meters long and `d` deep. The glass is a shape of its own, because it is see-through. */
export function shelterShape(w: number, d: number, tall: number) {
  const METAL = "#878e92", x = w / 2 - 0.06, z = d / 2 - 0.08, bays = Math.max(2, Math.round(w / 1.6)), list: Piece[] = [], panes: Piece[] = [], pane = (a: Point, b: Point, c: Point, e: Point) => panes.push([quad(a, b, c, e), "#cfe2e6"]);
  const post = (px: number, pz: number) => list.push([box(0.08, tall, 0.08, px, tall / 2, pz), METAL]);
  for (let i = 0; i <= bays; i++) post(-x + (2 * x * i) / bays, -z);
  post(-x, z); post(x, z);
  if (w > 5) post(0, z);
  list.push([box(w + 0.3, 0.1, d + 0.45, 0, tall + 0.05, 0.05), "#a9afb1"], [box(w + 0.34, 0.16, 0.05, 0, tall + 0.03, d / 2 + 0.29), METAL], [box(w + 0.34, 0.16, 0.05, 0, tall + 0.03, -d / 2 - 0.17), METAL], [box(w - 0.4, 0.03, 0.12, 0, tall - 0.02, 0), "#f4efe2", PART.lamp]);
  for (const y of [0.16, 1.05, tall - 0.12]) { list.push([box(2 * x, 0.05, 0.04, 0, y, -z), METAL]); for (const s of [-1, 1]) list.push([box(0.04, 0.05, 2 * z, s * x, y, 0), METAL]); }
  for (let i = 0; i < bays; i++) { const a = -x + (2 * x * i) / bays + 0.05, b = -x + (2 * x * (i + 1)) / bays - 0.05; pane([a, 0.19, -z], [b, 0.19, -z], [b, tall - 0.15, -z], [a, tall - 0.15, -z]); }
  for (const s of [-1, 1]) pane([s * x, 0.19, -z + 0.05], [s * x, 0.19, z - 0.05], [s * x, tall - 0.15, z - 0.05], [s * x, tall - 0.15, -z + 0.05]);
  // Wire seats along the back wall, and the timetable at one side.
  const seats = Math.max(2, Math.floor((w * 0.55) / 0.55));
  list.push([box(seats * 0.55, 0.05, 0.05, -w * 0.12, 0.4, -z + 0.28), "#5e666a"]);
  for (let i = 0; i < seats; i++) { const sx = -w * 0.12 + (i - (seats - 1) / 2) * 0.55; list.push([box(0.46, 0.04, 0.4, sx, 0.46, -z + 0.34), "#3f6f9e"], [box(0.46, 0.42, 0.04, sx, 0.72, -z + 0.14), "#3f6f9e"]); }
  for (const s of [-1, 1]) list.push([box(0.05, 0.4, 0.05, -w * 0.12 + s * (seats * 0.55 * 0.4), 0.2, -z + 0.28), "#5e666a"]);
  list.push([box(0.9, 1.15, 0.05, w * 0.34, 1.45, -z + 0.06), "#5d6569"], [quad([w * 0.34 - 0.4, 0.93, -z + 0.09], [w * 0.34 + 0.4, 0.93, -z + 0.09], [w * 0.34 + 0.4, 1.97, -z + 0.09], [w * 0.34 - 0.4, 1.97, -z + 0.09], [0, 0, 1, 0.64]), "#f6f6f2", PART.text]);
  return { solid: join(list), glass: join(panes) };
}
/** A bench of slats, for a stop without a shelter. */
export const benchShape = () => join([...[0, 0.13, 0.26].map((z): Piece => [box(1.6, 0.04, 0.1, 0, 0.46, z - 0.13), "#8a6a47"]), ...[0.66, 0.8].map((y): Piece => [box(1.6, 0.1, 0.035, 0, y, -0.24), "#8a6a47"]), ...[-0.62, 0.62].flatMap((x): Piece[] => [[box(0.06, 0.45, 0.36, x, 0.225, 0), "#565d61"], [box(0.05, 0.45, 0.05, x, 0.66, -0.23), "#565d61"]])]);
/** A round litter bin on a foot, white at the station and grey elsewhere through its instance. */
export const binShape = () => join([[new THREE.CylinderGeometry(0.2, 0.17, 0.62, 14).translate(0, 0.52, 0), "#e6e8e6"], [new THREE.CylinderGeometry(0.21, 0.21, 0.05, 14).translate(0, 0.85, 0), "#4e565a"], [new THREE.CylinderGeometry(0.04, 0.09, 0.22, 8).translate(0, 0.11, 0), "#4e565a"]]);

/** The raised pavement of a platform, with a light curb toward the lane and the ribbed strip that blind people feel. `ring` and `edge` are in the scene's meters. */
export function platformShape(ring: [number, number][], edge: [number, number][], ground: (x: number, z: number) => number, height: number) {
  // A corner every two meters, so the pavement follows the ground as closely as the lane beside it.
  const flat = ring.flatMap(([x, z], i) => { const [u, v] = ring[(i + 1) % ring.length], n = Math.max(1, Math.round(Math.hypot(u - x, v - z) / 2)); return Array.from({ length: n }, (_, k) => new THREE.Vector2(x + ((u - x) * k) / n, -(z + ((v - z) * k) / n))); });
  if (THREE.ShapeUtils.isClockWise(flat)) flat.reverse();
  const top = (x: number, z: number, up = height) => ground(x, z) + up, list: Piece[] = [], at = (v: THREE.Vector2, up?: number): Point => [v.x, top(v.x, -v.y, up), -v.y], around = new THREE.Box2().setFromPoints(flat);
  /** The part of a shape on one side of a line of the grid. */
  const cut = (shape: THREE.Vector2[], axis: "x" | "y", value: number, side: 1 | -1) => shape.flatMap((a, i) => {
    const b = shape[(i + 1) % shape.length], from = (a[axis] - value) * side, to = (b[axis] - value) * side, out = from >= 0 ? [a] : [];
    return from >= 0 !== to >= 0 ? [...out, a.clone().lerp(b, from / (from - to))] : out;
  });
  for (let x = around.min.x; x < around.max.x; x += 2) for (let y = around.min.y; y < around.max.y; y += 2) {
    const cell = cut(cut(cut(cut(flat, "x", x, 1), "x", x + 2, -1), "y", y, 1), "y", y + 2, -1);
    if (cell.length < 3) continue;
    const g = new THREE.BufferGeometry(), p = cell.slice(2).flatMap((c, k) => [cell[0], cell[k + 1], c]);
    g.setAttribute("position", new THREE.Float32BufferAttribute(p.flatMap((v) => at(v)), 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(p.flatMap((v) => [v.x, v.y]), 2)); g.computeVertexNormals();
    list.push([g, "#b9b3a8", PART.paving]);
  }
  flat.forEach((a, i) => { const b = flat[(i + 1) % flat.length]; list.push([quad(at(a, -0.3), at(b, -0.3), at(b), at(a)), "#a8a59d"]); });
  // Along the lane, from the curb inward.
  for (let i = 1; i < edge.length; i++) {
    const [ax, az] = edge[i - 1], [bx, bz] = edge[i], l = Math.hypot(bx - ax, bz - az);
    if (l < 0.3) continue;
    const nx = (bz - az) / l, nz = -(bx - ax) / l, n = Math.max(1, Math.round(l / 2));
    for (let k = 0; k < n; k++) for (const [from, to, up, color] of [[0, 0.2, 0.018, "#d8d6cf"], [0.62, 0.92, 0.02, "#f0efe9"]] as const) {
      const p = (t: number, off: number): Point => { const x = ax + ((bx - ax) * t) / 1 + nx * off, z = az + ((bz - az) * t) / 1 + nz * off; return [x, top(x, z, height + up), z]; };
      const q = quad(p(k / n, from), p((k + 1) / n, from), p((k + 1) / n, to), p(k / n, to));
      if (q.attributes.normal.getY(0) < 0) { q.dispose(); list.push([quad(p((k + 1) / n, from), p(k / n, from), p(k / n, to), p((k + 1) / n, to)), color]); } else list.push([q, color]);
    }
  }
  return join(list);
}
