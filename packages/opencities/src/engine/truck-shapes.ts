import { Coachwork, surface, type Form } from "./coachwork.ts";
import type { Model } from "./car-shapes.ts";

const GLASS = "#20272c", BLACK = "#0e1012", TRIM = "#1c1e20", FRAME = "#2a2c2e", STEEL = "#8e9498";
/** A cab that stands over its engine: where its front and its back are, how high it is, and where its front axle is. */
type Cab = { front: number; back: number; wide: number; tall: number; axle: number; wheel: number; /** The lower and upper edge of the windshield. */ screen: [number, number]; /** A spoiler that leads the air over the load, up to this height. */ spoiler?: number; steps: number };

function cab(k: Coachwork, c: Cab, detail: 0 | 1 | 2) {
  const { front: f, back: b, wide: w, tall: t, screen: [y0, y1] } = c, full = detail > 1, low = 0.42, form: Form = {
    top: [[b, t - 0.02], [b + 0.4, t], [f - 0.5, t - 0.01], [f - 0.12, t - 0.12], [f, t - 0.26]], belt: [[b, y0 + 0.1], [f, y0 + 0.02]], half: [[b, w - 0.02], [b + 0.4, w], [f - 0.3, w], [f, w * 0.96]], low: [[b, low + 0.25], [f - 0.4, low + 0.02], [f, low]],
    nose: [[low, f - 0.06], [low + 0.35, f], [y0 - 0.05, f - 0.02], [y1, f - 0.2], [t, f - 0.42]], tail: [[low, b], [t, b]], round: { nose: [0.24, 2.6], tail: [0.05, 3] }, lean: 0.03, crown: 0.14, soft: 0.1, tuck: 0.03, axles: [c.axle], wheel: c.wheel, tire: 0.3, room: 0.09,
  }, s = surface(form);
  k.paint("#ffffff", "paint").body(s, [0.9, 0.5, 0.22][detail], full ? [7, 5, 6] : detail ? [4, 2, 4] : [2, 1, 2]).belly(s);
  // The windshield, and one window in each door.
  const across = w * 0.9, pane = (grow: number, out: number) => k.end(s, 1, [[y0 - grow, -across - grow, across + grow], [y1 + grow, -across * 0.95 - grow, across * 0.95 + grow]], out, 10), z1 = f - 0.3, z0 = f - 1.25, side = (grow: number, out: number) => k.pane(s, [z0 - grow, z1 + grow], [z0 - grow, z1 - 0.12 + grow], () => y0 + 0.06 - grow, () => y1 - 0.04 + grow, out, 4, 2);
  if (full) { k.paint(BLACK, "lens"); pane(0.05, 0.004); side(0.03, 0.003); }
  k.paint(GLASS, "glass"); pane(0, 0.009); side(0, 0.0065);
  if (c.spoiler) { const h = c.spoiler, z = b + 0.1; k.paint("#ffffff", "paint").sheet([0, 0.35, 0.7, 1].map((q) => [-1, -0.6, 0, 0.6, 1].map((x) => [x * w * (0.86 + 0.1 * q), t - 0.1 + (h - t + 0.1) * Math.sin((q * Math.PI) / 2), f - 0.55 - q * (f - 0.55 - z) - x * x * 0.1])), [0, 0.6, 1]); for (const e of [1, -1]) k.sheet([[[e * w * 0.95, t - 0.2, z], [e * w * 0.95, h, z]], [[e * w * 0.9, t - 0.2, f - 0.72], [e * w * 0.9, t + (h - t) * 0.6, (f - 0.55 + z) / 2]]], [e, 0, 0]); }
  if (!detail) { k.paint("#e8ebec", "head").end(s, 1, [[low + 0.2, w * 0.62, w * 0.92], [low + 0.4, w * 0.62, w * 0.92]], 0.02, 2, true); return s; }
  // Grille, bumper, lamps and plate.
  k.paint(BLACK, "plain").end(s, 1, [[low + 0.5, -w * 0.62, w * 0.62], [y0 - 0.2, -w * 0.72, w * 0.72]], 0.004, 8).end(s, 1, [[low + 0.08, -w * 0.5, w * 0.5], [low + 0.36, -w * 0.52, w * 0.52]], 0.004, 8);
  k.paint("#39404a", "lens").end(s, 1, [[low + 0.17, w * 0.58, w * 0.94], [low + 0.44, w * 0.62, w * 0.95]], 0.004, 6, true);
  k.paint("#f2f4f5", "head").end(s, 1, [[low + 0.36, w * 0.66, w * 0.92], [low + 0.39, w * 0.66, w * 0.92]], 0.009, 5, true).end(s, 1, [[low + 0.21, w * 0.68, w * 0.76], [low + 0.31, w * 0.68, w * 0.76]], 0.0085, 2, true).end(s, 1, [[low + 0.21, w * 0.8, w * 0.88], [low + 0.31, w * 0.8, w * 0.88]], 0.0085, 2, true);
  k.paint("#eceeec", "plate").end(s, 1, [[low + 0.16, -0.26, 0.26], [low + 0.27, -0.26, 0.26]], 0.016, 2);
  // Mirrors on long arms, and the visor.
  for (const e of [1, -1]) {
    const x = e * (w + 0.2), z = f - 0.12;
    k.paint("#ffffff", "paint").box(x - 0.09, x + 0.09, y0 + 0.12, y1 - 0.14, z - 0.06, z + 0.08);
    k.paint(TRIM, "plain").bar([e * (w - 0.04), y1 - 0.06, f - 0.32], [x, y1 - 0.12, z], full ? 0.022 : 0.03, full ? 5 : 3);
    if (full) k.bar([e * (w - 0.03), y0 + 0.02, f - 0.3], [x, y0 + 0.14, z], 0.022, 5).paint("#8b969d", "lens").flat([x - 0.08, y0 + 0.15, z - 0.063], [x + 0.08, y0 + 0.15, z - 0.063], [x + 0.08, y1 - 0.17, z - 0.063], [x - 0.08, y1 - 0.17, z - 0.063], [0, 0, -1]);
  }
  k.paint(BLACK, "lens").sheet([[-1, -0.5, 0, 0.5, 1].map((x) => [x * w * 0.86, y1 + 0.12, f - 0.2 - x * x * 0.08]), [-1, -0.5, 0, 0.5, 1].map((x) => [x * w * 0.86, y1 + 0.02, f + 0.02 - x * x * 0.08])], [0, 0.6, 1]);
  if (full) {
    k.paint(STEEL, "metal"); for (let i = 1; i < 5; i++) { const y = low + 0.5 + ((y0 - 0.7 - low) * i) / 5; k.end(s, 1, [[y - 0.012, -w * 0.62, w * 0.62], [y + 0.012, -w * 0.62, w * 0.62]], 0.012, 8); }
    k.paint(BLACK, "seam").lines(s, [[z1 + 0.06, y0], [z1 + 0.04, low + 0.75]]).lines(s, [[z0 - 0.09, y1], [z0 - 0.09, low + 0.75]]).lines(s, [[z0 - 0.09, low + 0.75], [z1 + 0.04, low + 0.75]]);
    k.paint(TRIM, "plain").sides(s, [[y0 - 0.12, z0 - 0.02, z0 + 0.18], [y0 - 0.07, z0 - 0.02, z0 + 0.18]], 0.012, 2);
    for (let i = 0; i < c.steps; i++) k.paint(TRIM, "plain").sides(s, [[low + 0.12 + i * 0.3, z0 + 0.12, z1 - 0.1], [low + 0.2 + i * 0.3, z0 + 0.12, z1 - 0.1]], 0.01, 3);
    for (const x of [0.75, 0.05, -0.65]) k.paint(BLACK, "plain").bar([x, y0 + 0.02, s.front(Math.abs(x), y0 + 0.02) + 0.02], [x - 0.42, y0 + 0.16, s.front(Math.abs(x - 0.42), y0 + 0.16) + 0.02], 0.011, 4);
    k.paint("#d8791d", "amber"); for (const x of [-0.8, 0.8]) k.box(x - 0.07, x + 0.07, t - 0.09, t - 0.03, f - 0.42, f - 0.34);
  }
  return s;
}
const room = (f: number, w: number, y0: number, y1: number) => ({ half: w - 0.08, low: y0, high: y1 + 0.1, back: f - 1.7, front: f - 0.35, seats: [f - 1.15, 1, 1] as [number, number, number] });
/** Two wheels beside each other at each end of an axle, and what covers them. */
const twins = (k: Coachwork, z: number, w: number, r: number, detail: number) => {
  k.axle(z, w - 0.02, r, detail ? 0.27 : 0.55, { spokes: 0, twin: true, rim: 0.56 });
  if (detail > 1) k.axle(z, w - 0.32, r, 0.26, { spokes: 0, twin: true, rim: 0.56 });
};
/** The doors at the back of a box, with their bars, lamps and the plate. `y0` is the floor. */
function stern(k: Coachwork, w: number, y0: number, y1: number, z: number, detail: number) {
  const out: [number, number, number] = [0, 0, -1], at = (x0: number, x1: number, a: number, b: number, d: number) => k.flat([x0, a, z - d], [x1, a, z - d], [x1, b, z - d], [x0, b, z - d], out);
  k.paint(FRAME, "plain").box(-w, w, y0 - 0.3, y0 - 0.12, z - 0.02, z + 0.1);
  for (const e of [1, -1]) { k.paint(detail ? "#5d0f10" : "#8f1712", detail ? "lens" : "tail"); at(e * (w - 0.42), e * (w - 0.03), y0 - 0.28, y0 - 0.14, 0.025); if (detail) { k.paint("#b3191a", "tail"); at(e * (w - 0.28), e * (w - 0.05), y0 - 0.26, y0 - 0.16, 0.03); k.paint("#d8791d", "amber"); at(e * (w - 0.4), e * (w - 0.3), y0 - 0.26, y0 - 0.16, 0.03); } }
  if (!detail) return;
  k.paint("#eceeec", "plate"); at(-0.26, 0.26, y0 - 0.27, y0 - 0.16, 0.03);
  if (detail < 2) return;
  k.paint(STEEL, "metal").box(-w + 0.02, w - 0.02, y0 - 0.06, y0, z - 0.012, z + 0.02);
  for (const e of [1, -1]) for (const x of [0.22, 0.42]) k.bar([e * x, y0 + 0.02, z - 0.035], [e * x, y1 - 0.04, z - 0.035], 0.018, 5).bar([e * x - 0.02, y0 + 0.35, z - 0.05], [e * x + e * 0.28, y0 + 0.35, z - 0.05], 0.014, 4);
  k.paint(BLACK, "seam"); at(-0.006, 0.006, y0, y1 - 0.02, 0.003); for (const e of [1, -1]) for (const y of [0.2, 0.5, 0.8]) at(e * (w - 0.02), e * (w - 0.16), y0 + (y1 - y0) * y - 0.03, y0 + (y1 - y0) * y + 0.03, 0.01);
}
/** The bars along a truck that keep others from getting under it, and boxes and tanks between the axles. */
const rails = (k: Coachwork, w: number, z0: number, z1: number, detail: number) => { if (detail) for (const e of [1, -1]) for (const y of [0.5, 0.78]) { k.paint(STEEL, "metal"); const x = e * (w - 0.04); if (detail > 1) k.box(x - 0.015, x + 0.015, y, y + 0.1, z0, z1); else k.flat([x, y, z0], [x, y, z1], [x, y + 0.1, z1], [x, y + 0.1, z0], [e, 0, 0]); } };

/** A truck of 7.5 to 12 tonnes with a box behind its cab. */
const lorry: Model = {
  long: 8.4, wide: 1.25, tall: 3.45, axles: [2.95, 1.9], wheel: 0.44, room: room(4.2, 1.12, 1.55, 2.3),
  shape(detail) {
    const k = new Coachwork(detail), w = 1.25, z0 = -4.2, z1 = 2.2, y0 = 1.02, y1 = 3.42;
    cab(k, { front: 4.2, back: 2.42, wide: 1.12, tall: 2.62, axle: 2.95, wheel: 0.44, screen: [1.52, 2.26], steps: 1, spoiler: 3.3 }, detail);
    k.paint(FRAME, "plain").box(-0.42, 0.42, 0.62, 0.9, z0 + 0.1, 2.7).box(-w + 0.06, w - 0.06, 0.88, y0, z0, z1);
    k.paint("#f4f4f1", "white").box(-w, w, y0, y1, z0, z1);
    if (detail) { k.paint("#b9bdbf", "metal"); for (const e of [1, -1]) { for (const y of [y0, y1 - 0.07]) k.box(e * w - 0.012, e * w + 0.012, y, y + 0.07, z0 - 0.01, z1 + 0.01); for (const z of [z0, z1 - 0.06]) k.box(e * w - 0.012, e * w + 0.012, y0, y1, z, z + 0.06); } }
    if (detail) { k.paint(TRIM, "plain").box(0.6, 1.05, 0.5, 0.86, 0.3, 1.2).box(-1.05, -0.6, 0.5, 0.86, 0.5, 1.4); if (detail > 1) for (const e of [1, -1]) k.sheet([-0.2, 0.25, 0.5, 0.75, 1.2].map((q) => [0, 1].map((x) => [e * (w - 0.02 - x * 0.56), 0.44 + 0.52 * Math.sin(q * Math.PI), -1.9 + 0.52 * Math.cos(q * Math.PI)])), (p) => [0, p[1] - 0.44, p[2] + 1.9]); }
    rails(k, w, -1.2, 1.9, detail); stern(k, w, y0, y1, z0, detail);
    k.axle(2.95, 1.1, 0.44, 0.24, { steers: true, spokes: 0, rim: 0.58 }); twins(k, -1.9, w - 0.05, 0.44, detail);
    return k;
  },
};
/** What pulls a trailer. The trailer turns around a pin above the back axle, `pin` meters behind the middle. */
const tractor: Model & { pin: number } = {
  long: 6, wide: 1.25, tall: 3.95, axles: [1.62, 2.05], wheel: 0.51, room: room(3, 1.25, 1.95, 2.8), pin: 1.75,
  shape(detail) {
    const k = new Coachwork(detail);
    cab(k, { front: 3, back: 0.72, wide: 1.25, tall: 3.35, axle: 1.62, wheel: 0.51, screen: [1.92, 2.78], steps: 2, spoiler: 3.92 }, detail);
    k.paint(FRAME, "plain").box(-0.42, 0.42, 0.68, 0.98, -3, 1.4);
    if (detail) {
      k.paint("#a9afb2", "metal").box(0.62, 1.18, 0.45, 0.98, -0.95, 0.4).paint(TRIM, "plain").box(-1.18, -0.62, 0.45, 0.98, -0.75, 0.4).box(-0.5, 0.5, 0.98, 1.1, -2.2, -1.3);
      if (detail > 1) { k.paint(TRIM, "plain"); for (const e of [1, -1]) { k.sheet([0, 0.25, 0.5, 0.75, 1].map((q) => [0, 1].map((x) => [e * (1.23 - x * 0.6), 0.55 + 0.6 * Math.sin(q * Math.PI), -2.05 + 0.6 * Math.cos(q * Math.PI)])), (p) => [0, p[1] - 0.55, p[2] + 2.05]); k.paint("#8f1712", "tail").flat([e * 1.1, 0.75, -3.01], [e * 0.75, 0.75, -3.01], [e * 0.75, 0.88, -3.01], [e * 1.1, 0.88, -3.01], [0, 0, -1]).paint(TRIM, "plain"); } k.box(-0.1, 0.1, 1.0, 2.5, 0.52, 0.66); }
    }
    k.axle(1.62, 1.22, 0.51, 0.3, { steers: true, spokes: 0, rim: 0.58 }); twins(k, -2.05, 1.23, 0.51, detail);
    return k;
  },
};
/** A trailer with a curtain on both sides. Its pin is `pin` meters in front of the middle, and it turns around its middle axle. */
const trailer: Model & { pin: number } = {
  long: 13.6, wide: 1.275, tall: 4, axles: [5.2, 3.2], wheel: 0.5, room: room(0, 1, 0, 0), pin: 5.2,
  shape(detail) {
    const k = new Coachwork(detail), w = 1.275, z0 = -6.8, z1 = 6.8, y0 = 1.22, y1 = 4;
    k.paint(FRAME, "plain").box(-0.5, 0.5, 0.92, 1.1, z0 + 0.1, z1 - 0.3).box(-w + 0.02, w - 0.02, 1.08, y0, z0, z1);
    k.paint("#ffffff", "paint"); for (const e of [1, -1]) k.flat([e * w, y0, z0], [e * w, y0, z1], [e * w, y1 - 0.1, z1], [e * w, y1 - 0.1, z0], [e, 0, 0]);
    k.paint("#e4e6e5", "white").flat([-w, y1, z0], [w, y1, z0], [w, y1, z1], [-w, y1, z1], [0, 1, 0]).flat([-w, y0, z0], [w, y0, z0], [w, y1, z0], [-w, y1, z0], [0, 0, -1]).flat([-w, y0, z1], [w, y0, z1], [w, y1, z1], [-w, y1, z1], [0, 0, 1]);
    for (const e of [1, -1]) k.flat([e * w, y1 - 0.1, z0], [e * w, y1 - 0.1, z1], [e * w, y1, z1], [e * w, y1, z0], [e, 0, 0]);
    if (detail) for (const e of [1, -1]) { k.paint("#b9bdbf", "metal"); k.box(e * w - 0.012, e * w + 0.014, 1.06, y0 + 0.03, z0, z1); for (const z of [z0, z1 - 0.08]) k.box(e * w - 0.012, e * w + 0.012, y0, y1, z, z + 0.08); }
    if (detail > 1) for (const e of [1, -1]) {
      // The straps that hold the curtain down.
      for (let i = 0; i < 22; i++) { const z = z0 + 0.45 + i * 0.605; k.paint("#24272a", "seam").flat([e * (w + 0.005), y0 - 0.02, z], [e * (w + 0.005), y0 - 0.02, z + 0.045], [e * (w + 0.005), y0 + 0.42, z + 0.045], [e * (w + 0.005), y0 + 0.42, z], [e, 0, 0]); }
      k.paint("#d8791d", "amber"); for (let i = 0; i < 6; i++) k.flat([e * (w + 0.016), 1.11, z0 + 0.8 + i * 2.4], [e * (w + 0.016), 1.11, z0 + 0.92 + i * 2.4], [e * (w + 0.016), 1.17, z0 + 0.92 + i * 2.4], [e * (w + 0.016), 1.17, z0 + 0.8 + i * 2.4], [e, 0, 0]);
      k.paint(STEEL, "metal").box(e * 0.85 - 0.06, e * 0.85 + 0.06, 0.25, 1.0, 3.6, 3.74).box(e * 0.85 - 0.12, e * 0.85 + 0.12, 0.2, 0.25, 3.55, 3.8);
    }
    rails(k, w, -1.4, 3.3, detail); stern(k, w, y0, y1, z0, detail);
    for (const z of [-1.9, -3.2, -4.5]) k.axle(z, 1.24, 0.5, 0.36, { spokes: 0, rim: 0.58 });
    return k;
  },
};
export const TRUCKS = { lorry, tractor, trailer };
