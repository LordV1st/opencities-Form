import { Coachwork, type Form, type Line, type Surface, smooth, surface } from "./coachwork.ts";

/** A kind of car or truck in traffic. */
export type Model = {
  /** Its length, half its width and its height, in meters. */
  long: number; wide: number; tall: number;
  /** How far in front of its middle the front axle is, and how far the back one is behind it. */
  axles: [front: number, back: number]; wheel: number;
  /** Where its red lamps glow at night, if that isn't the usual spot at its very end: to the side, up and back from its middle. */
  tail?: [side: number, up: number, back: number];
  /** Where the people sit, for the view through the windows: half the cabin's width, the lower and upper edge of the windows, and the back and front end of the glass. */
  room: { half: number; low: number; high: number; back: number; front: number; /** Where the first row of seats stands, how far apart the rows are, and how many there are. */ seats: [first: number, apart: number, rows: number] };
  shape(detail: 0 | 1 | 2): Coachwork;
};
const GLASS = "#20272c", TRIM = "#1c1e20", BLACK = "#0e1012", CHROME = "#c4c8cb", LENS = "#39404a", mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** What tells one car from another. Every number is in meters, from the middle of the car and from the street. */
type Car = {
  long: number; wide: number; tall: number; axles: [number, number]; wheel: number; spokes: number;
  /** The bonnet's height at its front and at the windshield. */ bonnet: [number, number];
  /** Where the windshield meets the bonnet, where it meets the roof, and where the roof ends. */ cowl: number; brow: number; stern: number;
  /** The height of the roof where the windshield and the rear window meet it. */ roof: [number, number];
  /** Where the windows begin, at the front and at the back. */ belt: [number, number];
  /** How the back stands: how far in it is at the windows and at the roof, below 0 for a boot that sticks out. */ back: [number, number];
  /** A boot: where the rear window ends, and how high the lid is. */ boot?: [number, number];
  /** The posts between the side windows, from the front to the back, as [at the bottom, at the top]. */ posts: [number, number][];
  /** Where the last side window ends, at the bottom and at the top. */ last: [number, number];
  sill?: number; lean?: number; crown?: number;
  /** Dark plastic around the wheels and along the bottom, and rails on the roof. */ rugged?: boolean; rails?: boolean;
  /** The grille: how wide, and from where to where. */ grille: [number, number, number];
  /** The lamps in front: inner and outer end, lower and upper edge. */ lamps: [number, number, number, number]; /** Behind: the same. */ tails: [number, number, number, number]; /** A strip of light joins them. */ strip?: boolean;
  seats: [number, number, number];
  /** Where the doors end, if not at the posts. */ cuts?: number[];
  /** A van for goods: two doors at the back, and no side windows behind the driver. */ goods?: boolean;
  /** What else a car has, such as the screen of a small bus. */ more?: (k: Coachwork, s: Surface, detail: 0 | 1 | 2) => void;
};

function carForm(c: Car): Form {
  const f = c.long / 2, w = c.wide, sill = c.sill ?? 0.19, [low, high] = c.bonnet, top: Line = c.boot
    ? [[-f, c.boot[1] - 0.03], [-f + 0.1, c.boot[1]], [c.boot[0] - 0.04, c.boot[1] + 0.012], [c.boot[0] + 0.05, c.boot[1] + 0.05], [c.stern, c.roof[1]], [mix(c.stern, c.brow, 0.5), c.tall], [c.brow - 0.12, c.roof[0] + 0.024], [c.brow + 0.02, c.roof[0] - 0.02]]
    : [[-f, c.roof[1] - 0.03], [c.stern, c.roof[1]], [mix(c.stern, c.brow, 0.55), c.tall], [c.brow - 0.12, c.roof[0] + 0.024], [c.brow + 0.02, c.roof[0] - 0.02]];
  top.push([c.cowl - 0.03, high + 0.035], [c.cowl + 0.05, high], [mix(c.cowl, f, 0.45), mix(high, low, 0.32)], [f - 0.22, low + 0.02], [f - 0.05, low - 0.07], [f, low - 0.16]);
  const glass = c.belt[1] + 0.02, up = c.roof[1];
  return {
    top, belt: [[-f, c.belt[1]], [c.cowl - 0.1, c.belt[0]], [f, c.belt[0]]],
    half: [[-f, w * 0.915], [-f + 0.45, w * 0.975], [-0.3, w], [f - 0.95, w * 0.99], [f - 0.35, w * 0.95], [f, w * 0.88]],
    low: [[-f, sill + 0.13], [-f + 0.35, sill + 0.05], [-f + 0.9, sill], [f - 0.8, sill], [f - 0.2, sill + 0.02], [f, sill + 0.07]],
    nose: [[sill, f - 0.1], [sill + 0.14, f - 0.015], [0.5, f], [low - 0.14, f - 0.025], [low, f - 0.1], [low + 0.2, f - 0.2]],
    tail: c.boot ? [[sill + 0.1, -f + 0.07], [0.42, -f + 0.005], [0.6, -f], [c.boot[1] - 0.12, -f + 0.03], [c.boot[1], -f + 0.01], [c.boot[1] + 0.3, -f + 0.1]] : [[sill + 0.1, -f + 0.07], [0.42, -f + 0.005], [0.62, -f], [0.72, -f + 0.035], [glass, -f + c.back[0]], [up, -f + c.back[1]], [up + 0.2, -f + c.back[1] + 0.06]],
    round: { nose: [0.36, 2.7], tail: [0.2, 3] }, lean: c.lean ?? 0.5, crown: c.crown ?? 0.075, soft: 0.1, axles: [c.axles[0], -c.axles[1]], wheel: c.wheel, tire: 0.21,
  };
}

function car(c: Car): Model {
  const f = c.long / 2, form = carForm(c), s = surface(form);
  const shape = (detail: 0 | 1 | 2) => {
    const k = new Coachwork(detail), full = detail > 1, belt = smooth([[-f, c.belt[1]], [c.cowl - 0.1, c.belt[0]]]), roof = (z: number) => s.top(z) - (form.crown + 0.028), sill = c.sill ?? 0.19;
    k.paint("#ffffff", "paint").body(s, [0.8, 0.34, 0.15][detail], detail ? (full ? [7, 5, 7] : [3, 2, 4]) : [2, 1, 2]).belly(s);
    // The glass. A dark band holds it together, and the front edge runs along the windshield.
    const slant = (y: number) => c.cowl - 0.2 + ((c.brow - c.cowl) * (y - c.bonnet[1])) / (c.roof[0] - c.bonnet[1]), low = (z: number) => belt(z) + 0.022, ends: [number, number] = [slant(belt(c.cowl) + 0.03), slant(c.roof[0] - 0.1)], glass = (a: [number, number], b: [number, number], grow = 0) => k.pane(s, [a[0] - grow, b[0] + grow], [a[1] - grow, b[1] + grow], (z) => low(z) - grow, (z) => roof(z) + grow, grow ? 0.003 : 0.0065, 8, 4);
    if (full) { k.paint(BLACK, "lens"); glass(c.last, ends, 0.016); }
    k.paint(GLASS, "glass");
    if (!detail) glass(c.last, ends); else {
      const edges: [number, number][] = [ends, ...c.posts, c.last];
      for (let i = 0; i + 1 < edges.length; i++) { const gap = 0.032; glass([edges[i + 1][0] + (i + 2 < edges.length ? gap : 0), edges[i + 1][1] + (i + 2 < edges.length ? gap : 0)], [edges[i][0] - (i ? gap : 0), edges[i][1] - (i ? gap : 0)]); }
    }
    const widest = c.wide * 0.84, narrow = c.wide - (c.roof[0] - c.belt[0]) * (c.lean ?? 0.5) - 0.09, rows = full ? 7 : 5, lift = full ? 0.0065 : 0.04, shield = (z0: number, z1: number, a: number, b: number, out: number) => k.lid(s, Array.from({ length: rows }, (_, i) => { const t = i / (rows - 1); return [mix(z0, z1, t), -mix(a, b, t), mix(a, b, t)]; }), out, 8);
    if (full) { k.paint(BLACK, "lens"); shield(c.cowl + 0.015, c.brow + 0.02, widest + 0.03, narrow + 0.03, 0.003); k.paint(GLASS, "glass"); }
    shield(c.cowl - 0.04, c.brow + 0.05, widest, narrow, lift);
    const rear = c.wide - (c.roof[1] - c.belt[1]) * (c.lean ?? 0.5) - 0.13;
    if (c.boot) {
      if (full) { k.paint(BLACK, "lens"); shield(c.boot[0] + 0.03, c.stern - 0.03, c.wide * 0.76, rear + 0.05, 0.003); k.paint(GLASS, "glass"); }
      shield(c.boot[0] + 0.07, c.stern - 0.07, c.wide * 0.73, rear + 0.02, lift);
    } else if (c.goods) {
      // Two doors at the back, each with a small window.
      const a = c.belt[1] + 0.1, b = a + 0.5, two = (x0: number, x1: number, y0: number, y1: number, out: number) => k.end(s, -1, [[y0, x0, x1], [y1, x0, x1]], out, 3, true);
      if (full) { k.paint(BLACK, "seam"); two(0.0, 0.006, form.low[1][1] + 0.2, c.roof[1] - 0.12, 0.004); two(0.09, c.wide * 0.76, a - 0.03, b + 0.03, 0.003); }
      k.paint(GLASS, "glass"); two(0.12, c.wide * 0.73, a, b, 0.008);
    } else {
      const a = c.belt[1] + 0.05, b = c.roof[1] - 0.1, pane = (grow: number, out: number) => k.end(s, -1, Array.from({ length: full ? 5 : 2 }, (_, i, n = full ? 4 : 1) => { const x = mix(c.wide * 0.76, rear + 0.05, i / n) + grow; return [mix(a - grow, b + grow, i / n), -x, x]; }), out, 8);
      if (full) { k.paint(BLACK, "lens"); pane(0.025, 0.004); k.paint(GLASS, "glass"); }
      pane(0, 0.008);
    }
    // Lamps. Behind clear glass sits a strip that is always on, and a round lamp.
    const [x0, x1, y0, y1] = c.lamps, [u0, u1, v0, v1] = c.tails, face = (rows: [number, number, number][], out: number, n = 5) => k.end(s, 1, rows, out, n, true), behind = (rows: [number, number, number][], out: number, n = 5) => k.end(s, -1, rows, out, n, true);
    if (detail) {
      k.paint(LENS, "lens"); face([[y0, x0 + 0.05, x1 - 0.02], [mix(y0, y1, 0.5), x0 + 0.01, x1], [y1, x0, x1 - 0.015]], 0.004, 8);
      k.paint("#f2f4f5", "head"); face([[y1 - 0.03, x0 + 0.03, x1 - 0.03], [y1 - 0.012, x0 + 0.025, x1 - 0.03]], 0.009, 8);
      if (full) for (const t of [0.34, 0.68]) { const x = mix(x0, x1, t), y = mix(y0, y1, 0.42), r = Math.min(0.036, (y1 - y0) * 0.3); face([[y - r, x - r * 0.5, x + r * 0.5], [y - r * 0.5, x - r, x + r], [y + r * 0.5, x - r, x + r], [y + r, x - r * 0.5, x + r * 0.5]], 0.0085, 3); } else face([[mix(y0, y1, 0.25), x0 + 0.08, x1 - 0.08], [mix(y0, y1, 0.6), x0 + 0.07, x1 - 0.08]], 0.008, 3);
    } else { k.paint("#e8ebec", "head"); face([[y0, x0, x1], [y1, x0, x1]], 0.02, 2); }
    k.paint(detail ? "#5d0f10" : "#8f1712", detail ? "lens" : "tail"); behind([[v0, u0 + 0.02, u1], [v1, u0, u1 - 0.01]], detail ? 0.004 : 0.02, 6);
    if (detail) {
      k.paint("#b3191a", "tail"); behind([[mix(v0, v1, 0.52), u0 + 0.02, u1 - 0.02], [v1 - 0.018, u0 + 0.015, u1 - 0.02]], 0.009, 6);
      if (full) { k.paint("#d8791d", "amber"); behind([[v0 + 0.018, u0 + 0.05, mix(u0, u1, 0.5)], [mix(v0, v1, 0.42), u0 + 0.045, mix(u0, u1, 0.5)]], 0.009, 3); k.paint("#dcdedd", "white"); behind([[v0 + 0.018, mix(u0, u1, 0.56), u1 - 0.05], [mix(v0, v1, 0.42), mix(u0, u1, 0.56), u1 - 0.045]], 0.009, 3); }
      if (c.strip) { k.paint("#a01818", "tail"); k.end(s, -1, [[v1 - 0.04, -u0, u0], [v1 - 0.018, -u0, u0]], 0.008, 8); }
      // Brakes also light up over the rear window.
      if (full && !c.boot && !c.goods) { k.paint("#7d1512", "tail"); k.end(s, -1, [[c.roof[1] - 0.1, -0.16, 0.16], [c.roof[1] - 0.085, -0.16, 0.16]], 0.012, 4); }
    }
    // The grille, the bumper and the plates.
    const [g, g0, g1] = c.grille, inlet = sill + 0.1;
    if (detail) {
      k.paint(BLACK, "plain").end(s, 1, [[g0, -g * 0.92, g * 0.92], [g1, -g, g]], 0.004, 8).end(s, 1, [[inlet, -0.52, 0.52], [inlet + 0.05, -0.6, 0.6], [inlet + 0.12, -0.56, 0.56]], 0.004, 8);
      k.paint(TRIM, "plain").end(s, -1, [[sill + 0.13, -c.wide * 0.89, c.wide * 0.89], [sill + 0.25, -c.wide * 0.84, c.wide * 0.84]], 0.004, 8);
      k.paint("#eceeec", "plate").end(s, 1, [[0.41, -0.26, 0.26], [0.52, -0.26, 0.26]], 0.016, 2).end(s, -1, c.boot ? [[0.62, -0.26, 0.26], [0.73, -0.26, 0.26]] : [[0.5, -0.26, 0.26], [0.61, -0.26, 0.26]], 0.016, 2);
    }
    if (full) {
      k.paint("#565b5f", "metal");
      for (let i = 1; i < 4; i++) { const y = mix(g0, g1, i / 4); k.end(s, 1, [[y - 0.005, -g * 0.94, g * 0.94], [y + 0.005, -g * 0.94, g * 0.94]], 0.01, 8); }
      k.paint(CHROME, "metal").end(s, 1, [[g1 - 0.004, -g, g], [g1 + 0.007, -g, g]], 0.009, 8);
      k.paint(BLACK, "plain"); face([[inlet + 0.01, 0.64, 0.75], [inlet + 0.12, 0.62, 0.77]], 0.004, 3);
      k.paint("#8f1712", "tail"); behind([[0.36, 0.56, 0.72], [0.39, 0.56, 0.72]], 0.008, 2);
      // Lines between the panels: doors, bonnet, tailgate and the flap over the tank.
      const cut = 0.012, doors = [c.cowl - 0.12, ...(c.cuts ?? c.posts.slice(0, 2).map((p) => p[0]))], arch = -c.axles[1] + s.arch, slants = doors.length > 2 && !c.cuts, at = (z: number) => s.low(z) + 0.05, foot = Math.min(doors[0] - 0.06, c.axles[0] - s.arch - 0.03);
      k.paint(BLACK, "seam");
      k.lines(s, [[doors[0] - 0.02, belt(doors[0]) - cut], [doors[0] + 0.03, Math.max(0.72, at(doors[0]) + 0.1)], [doors[0], Math.max(0.42, at(doors[0]))], ...(foot < doors[0] - 0.1 ? [] : [[foot, at(0)] as [number, number]])]);
      k.lines(s, [[doors[1], belt(doors[1]) - cut], [doors[1] - 0.01, 0.5], [doors[1], at(0)]]);
      if (slants) k.lines(s, [[doors[2], belt(doors[2]) - cut], [doors[2] + 0.03, 0.78], [arch + 0.07, 0.6], [arch + 0.1, at(0)]]);
      k.lines(s, [[foot, at(0)], [slants ? arch + 0.1 : doors[1], at(0)]]);
      // The sliding door of a van, on the right, with its rail.
      if (c.goods) k.lines(s, [[doors[1] - 0.06, roof(0)], [doors[1] - 0.06, at(0)], [doors[2], at(0)], [doors[2], roof(0)], [doors[1] - 0.06, roof(0)]], 0.008, -1).lines(s, [[doors[2], belt(0) - 0.02], [-c.long / 2 + 0.35, belt(0) - 0.02]], 0.03, -1);
      if (!c.goods) k.lines(s, [[f - 0.42, c.bonnet[0] - 0.03], [mix(c.cowl, f, 0.4), mix(c.bonnet[0], c.bonnet[1], 0.55) - 0.045], [c.cowl + 0.14, belt(c.cowl) - 0.075]], 0.006);
      k.lines(s, [[f - 0.34, 0.6], [f - 0.36, 0.44], [f - 0.38, 0.36]], 0.006).lines(s, [[-f + 0.3, 0.62], [-f + 0.33, 0.36]], 0.006);
      k.lines(s, Array.from({ length: 13 }, (_, i): [number, number] => { const t = (i / 12) * 2 * Math.PI; return [-c.axles[1] - 0.12 + 0.075 * Math.cos(t), 0.83 + 0.07 * Math.sin(t)]; }), 0.005, -1);
      k.end(s, -1, [[c.boot ? 0.56 : 0.47, -0.62, 0.62], [c.boot ? 0.566 : 0.476, -0.62, 0.62]], 0.004, 8);
      if (c.boot) k.seams(s, [[c.wide * 0.76, c.boot[0] - 0.02], [c.wide * 0.8, -f + 0.16]]);
      // A soft crease along the doors, which catches the light, and the handles.
      const handle = belt(0) - 0.1;
      for (const z of c.cuts ? doors.slice(1, 2) : doors.slice(1)) { k.paint("#ffffff", "paint"); for (const e of [1, -1]) k.egg(e * (s.wide(z + 0.13, handle) + 0.012), handle, z + 0.13, 0.014, 0.014, 0.1, 1.6, 8, 6); k.paint(BLACK, "seam").sides(s, [[handle - 0.022, z + 0.05, z + 0.21], [handle + 0.022, z + 0.05, z + 0.21]], 0.0015, 2); }
      // Wipers, and the fin of the antenna.
      k.paint(BLACK, "plain"); const wipe = (x: number, z: number) => [x, s.over(x, z) + 0.018, z] as [number, number, number];
      for (const [a, b] of [[0.62, 0.02], [0.02, -0.52]]) k.bar(wipe(a, c.cowl - 0.03), wipe(b, c.cowl - 0.1), 0.009, 4);
      k.paint("#ffffff", "paint").egg(0, s.top(c.stern + 0.22) + 0.012, c.stern + 0.22, 0.018, 0.045, 0.09, 1, 8, 6);
      // Exhaust.
      k.paint("#55585b", "metal"); if (!c.strip) k.bar([-0.52, sill + 0.1, -f + 0.3], [-0.52, sill + 0.1, -f + 0.07], 0.028, 8);
    }
    if (c.rugged && detail) {
      k.paint("#26282a", "plain").sides(s, [[sill + 0.02, -c.axles[1] + s.arch, c.axles[0] - s.arch], [sill + 0.16, -c.axles[1] + s.arch, c.axles[0] - s.arch]], 0.006, 8);
      for (const a of form.axles) { const ring = (r: number) => Array.from({ length: full ? 15 : 7 }, (_, i, n = full ? 14 : 6): [number, number] => { const t = (i / n) * Math.PI; return [a - r * Math.cos(t), Math.max(sill + 0.03, c.wheel + r * Math.sin(t) * 0.98)]; }); k.on(s, [ring(s.arch + 0.003), ring(s.arch + 0.055)], 0.008); }
    }
    if (c.rails && detail) for (const e of [1, -1]) { const x = c.wide - (c.tall - c.belt[0]) * (c.lean ?? 0.5) - 0.06, at = (z: number, up: number): [number, number, number] => [e * x, s.over(x, z) + up, z]; k.paint("#6f7376", "metal"); k.bar(at(c.stern + 0.15, 0.035), at(mix(c.stern, c.brow, 0.5), 0.045), 0.014, 5).bar(at(mix(c.stern, c.brow, 0.5), 0.045), at(c.brow - 0.25, 0.035), 0.014, 5); for (const z of [c.stern + 0.15, c.brow - 0.25]) k.bar(at(z, 0.035), at(z + (z < 0 ? -0.07 : 0.07), -0.01), 0.014, 5); }
    // Mirrors.
    if (detail) for (const e of [1, -1]) {
      const z = ends[0] - 0.1, y = belt(z) + 0.085, x = s.wide(z, belt(z) - 0.01) + 0.085;
      k.paint("#ffffff", "paint").egg(e * x, y, z, 0.105, 0.068, 0.06, 1.5, full ? 12 : 6, full ? 8 : 4);
      if (full) k.paint(TRIM, "plain").bar([e * (x - 0.13), y - 0.075, z], [e * (x - 0.04), y - 0.05, z], 0.022, 6).paint("#8b969d", "lens").flat([e * (x - 0.08), y - 0.05, z - 0.063], [e * (x + 0.08), y - 0.05, z - 0.063], [e * (x + 0.08), y + 0.045, z - 0.063], [e * (x - 0.08), y + 0.045, z - 0.063], [0, 0, -1]);
    }
    c.more?.(k, s, detail);
    for (const [i, a] of form.axles.entries()) k.axle(a, s.wide(a, c.wheel + s.arch + 0.03) - 0.028, c.wheel, 0.21, { steers: !i, spokes: c.spokes });
    return k;
  };
  return { long: c.long, wide: c.wide, tall: c.tall, axles: c.axles, wheel: c.wheel, room: { half: c.wide - 0.14, low: Math.min(...c.belt), high: c.tall - 0.05, back: c.goods ? c.seats[0] - 0.35 : c.last[0] - 0.1, front: c.cowl - 0.1, seats: c.seats }, shape };
}

/** Everyday cars. They follow the usual sizes of their class, and none of them is a real make. */
export const CARS = {
  small: car({ long: 3.68, wide: 0.83, tall: 1.49, axles: [1.17, 1.24], wheel: 0.295, spokes: 6, bonnet: [0.76, 0.96], cowl: 1.0, brow: 0.38, stern: -1.5, roof: [1.42, 1.42], belt: [0.93, 0.99], back: [0.1, 0.3], posts: [[-0.3, -0.33], [-1.02, -0.98]], last: [-1.3, -1.14], grille: [0.36, 0.6, 0.66], lamps: [0.42, 0.74, 0.62, 0.76], tails: [0.56, 0.74, 0.74, 1.0], seats: [0.05, 0.8, 2] }),
  compact: car({ long: 4.28, wide: 0.895, tall: 1.46, axles: [1.3, 1.33], wheel: 0.317, spokes: 5, bonnet: [0.76, 0.95], cowl: 1.02, brow: 0.3, stern: -1.66, roof: [1.39, 1.36], belt: [0.92, 1.0], back: [0.1, 0.42], posts: [[-0.32, -0.36]], last: [-1.36, -1.14], grille: [0.46, 0.62, 0.68], lamps: [0.44, 0.83, 0.62, 0.74], tails: [0.46, 0.81, 0.76, 0.92], seats: [0.02, 0.87, 2] }),
  estate: car({ long: 4.78, wide: 0.915, tall: 1.47, axles: [1.44, 1.42], wheel: 0.325, spokes: 10, bonnet: [0.76, 0.95], cowl: 1.14, brow: 0.36, stern: -2.02, roof: [1.4, 1.37], belt: [0.92, 0.98], back: [0.12, 0.38], posts: [[-0.3, -0.34], [-1.16, -1.12]], last: [-2.06, -1.82], rails: true, grille: [0.5, 0.58, 0.72], lamps: [0.52, 0.85, 0.62, 0.73], tails: [0.42, 0.83, 0.77, 0.9], strip: true, seats: [0.04, 0.9, 2] }),
  sedan: car({ long: 4.75, wide: 0.92, tall: 1.44, axles: [1.46, 1.4], wheel: 0.33, spokes: 5, bonnet: [0.75, 0.94], cowl: 1.12, brow: 0.32, stern: -0.98, roof: [1.38, 1.33], belt: [0.92, 0.98], back: [0, 0], boot: [-1.68, 1.03], posts: [[-0.34, -0.38], [-1.18, -1.08]], last: [-1.46, -1.14], grille: [0.42, 0.52, 0.72], lamps: [0.5, 0.86, 0.63, 0.74], tails: [0.44, 0.83, 0.78, 0.92], seats: [0.02, 0.88, 2] }),
  suv: car({ long: 4.5, wide: 0.935, tall: 1.66, axles: [1.34, 1.34], wheel: 0.36, spokes: 5, bonnet: [0.92, 1.1], cowl: 1.06, brow: 0.42, stern: -1.8, roof: [1.58, 1.56], belt: [1.06, 1.13], back: [0.12, 0.42], posts: [[-0.3, -0.34], [-1.14, -1.08]], last: [-1.74, -1.46], sill: 0.25, lean: 0.46, rugged: true, rails: true, grille: [0.5, 0.7, 0.84], lamps: [0.52, 0.87, 0.77, 0.88], tails: [0.44, 0.84, 0.9, 1.05], strip: true, seats: [0.02, 0.86, 2] }),
  family: car({ long: 4.5, wide: 0.92, tall: 1.8, axles: [1.42, 1.36], wheel: 0.325, spokes: 6, bonnet: [0.86, 1.08], cowl: 1.36, brow: 0.62, stern: -2.0, roof: [1.72, 1.73], belt: [1.02, 1.07], back: [0.05, 0.16], posts: [[-0.12, -0.16], [-1.0, -1.0]], last: [-1.98, -1.9], lean: 0.26, crown: 0.06, grille: [0.46, 0.64, 0.72], lamps: [0.46, 0.84, 0.72, 0.9], tails: [0.7, 0.86, 0.82, 1.28], seats: [0.16, 0.94, 2] }),
  van: car({ long: 5.9, wide: 1.01, tall: 2.56, axles: [1.93, 1.73], wheel: 0.345, spokes: 0, bonnet: [1.0, 1.24], cowl: 2.2, brow: 1.42, stern: -2.72, roof: [2.42, 2.5], belt: [1.26, 1.24], back: [0.015, 0.09], posts: [], cuts: [1.02, -0.32], last: [1.06, 1.06], lean: 0.1, crown: 0.09, sill: 0.26, goods: true, grille: [0.56, 0.72, 0.88], lamps: [0.6, 0.93, 0.78, 1.04], tails: [0.83, 0.95, 0.86, 1.34], seats: [0.98, 1, 1] }),
} satisfies Record<string, Model>;
export { car, type Car, type Surface };
