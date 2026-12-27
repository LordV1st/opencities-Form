import * as THREE from "three";
import type { CarBlock } from "./cars.ts";
import { CARS } from "./car-shapes.ts";
import { fleetOf, type Pose } from "./fleet.ts";
import type { Ground } from "./hills.ts";
import type { Pen, Spot } from "./paving.ts";

/** The file `parked-cars.json`: cars on parking lots, where an aerial photo shows them. */
export type ParkedCarsFile = {
  source: string; license: string; read: string;
  /** Their paints, and the colors of the ground they stand on. */ paints: string[]; grounds: string[];
  /**
   * One car after the other: its kind (a place in `PARKED`), tenths of a meter east and north from the car before it, the compass direction of its nose, its size in percent of its kind, its paint, the ground,
   * and how far its shadow reaches north in the photo, in tenths of a meter. A 1 at the end says that the photo is only sharp to 40 cm there.
   */
  cars: number[][];
};
/** The kinds in the order of the file. */
export const PARKED = ["small", "compact", "estate", "sedan", "suv", "family", "van"] as const;
export type Parked = { kind: number; x: number; z: number; /** Around the upright axis, for a shape that looks toward +z. */ turn: number; size: number; paint: number; ground: number; shade: number; coarse: boolean };
const MODELS = PARKED.map((k) => CARS[k]);

/** Reads the list of the file. */
export function parkedOf(file: Pick<ParkedCarsFile, "cars">): Parked[] {
  let e = 0, n = 0;
  return file.cars.map(([kind, de, dn, way, size, paint, ground, shade, coarse]) => { e += de; n += dn; return { kind, x: e / 10, z: -n / 10, turn: Math.PI - (way * Math.PI) / 180, size: size / 100, paint, ground, shade: shade / 10, coarse: Boolean(coarse) }; });
}

/** Cars are drawn this far from the eye. Closer than that, the ground under them shows no cars of its own. */
const FAR = 1700, FADE = 150;
/** How many of the closest cars may have each of the three detailed shapes. A full lot has hundreds of cars, far more than there are in traffic. */
const BEST = { small: [6, 40, 220], large: [12, 90, 700] };
/** How many shadows are drawn under them. Without one, a car seems to float. */
const SHADES = { small: 700, large: 2000 };
/** Cars further to the side than this can't be seen, as the cosine of the angle, and how far the eye may turn before they are chosen again. */
const SIDE = 0.34, TURN = Math.cos(0.2);
/** Meters along one side of the squares that say what stands where. */
const CELL = 60;
const cellsOf = (cars: Parked[]) => {
  const cells = new Map<string, Parked[]>();
  for (const c of cars) { const k = `${Math.floor(c.x / CELL)},${Math.floor(c.z / CELL)}`, l = cells.get(k); if (l) l.push(c); else cells.set(k, [c]); }
  return cells;
};
const within = (cells: ReturnType<typeof cellsOf>, west: number, north: number, east: number, south: number) => {
  const found: Parked[] = [];
  for (let a = Math.floor(west / CELL); a <= Math.floor(east / CELL); a++) for (let b = Math.floor(north / CELL); b <= Math.floor(south / CELL); b++) for (const c of cells.get(`${a},${b}`) ?? []) found.push(c);
  return found;
};

/**
 * Takes the photographed cars and their shadows off the ground, because real shapes stand there now. It works like the painter of the streets, and goes under it.
 * A car's own spot gets the color of the ground beside it. Where its shadow lay, only what is darker than that ground does, so lines and curbs stay.
 */
export function clearedOf(file: Pick<ParkedCarsFile, "cars" | "grounds">) {
  const cells = cellsOf(parkedOf(file));
  return (g: Pen, { west, north, size }: Spot, pixels: number) => {
    if (size > 0.7) return false;
    const across = pixels * size, cars = within(cells, west - 7, north - 7, west + across + 7, north + across + 7).filter((c) => size < 0.25 || c.coarse);
    if (!cars.length) return false;
    const at = (c: Parked, side: number, along: number, up = 0) => [(c.x + Math.cos(c.turn) * side + Math.sin(c.turn) * along - west) / size, (c.z - Math.sin(c.turn) * side + Math.cos(c.turn) * along - up - north) / size] as const;
    /** A car's outline, `grow` meters larger, and moved north from `from` to `to`. */
    const outline = (c: Parked, grow: number, from: number, to: number) => {
      const m = MODELS[c.kind], w = m.wide * c.size + grow, l = (m.long / 2) * c.size + grow, corners = [[w, l], [w, -l], [-w, -l], [-w, l]];
      for (let i = 0; i < 4; i++) {
        // Each side sweeps over a slanted block, and together they cover the whole way.
        const [a, b] = corners[i], [d, e] = corners[(i + 1) % 4], ring = [at(c, a, b, from), at(c, d, e, from), at(c, d, e, to), at(c, a, b, to)];
        g.beginPath(); ring.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
      }
      for (const up of new Set([from, to])) { g.beginPath(); corners.forEach(([a, b], k) => { const [x, y] = at(c, a, b, up); if (k) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); g.fill(); }
    };
    g.save();
    g.globalCompositeOperation = "lighten";
    for (const c of cars) { g.fillStyle = file.grounds[c.ground]; for (const [grow, a] of [[0.7, 0.35], [0.45, 0.6], [0.25, 1]]) { g.globalAlpha = a; outline(c, grow, 0, c.shade); } }
    g.globalCompositeOperation = "source-over";
    for (const c of cars) { g.fillStyle = file.grounds[c.ground]; for (const [grow, a] of [[0.3, 0.4], [0.15, 1]]) { g.globalAlpha = a; outline(c, grow, 0, 0); } }
    g.restore();
    return true;
  };
}

type Host = { file: ParkedCarsFile; ground: Ground; scene: THREE.Scene; uniforms: Record<string, THREE.IUniform>; defines: Record<string, unknown>; /** How large one meter is on the screen from one meter away. */ scale: THREE.IUniform<number>; small: boolean };
export type ParkedCars = ReturnType<typeof parkedCarsOf>;

/** The parked cars around the eye, with the shapes of the cars in traffic. */
export function parkedCarsOf({ file, ground, scene, uniforms, defines, scale, small }: Host) {
  const cars = parkedOf(file), cells = cellsOf(cars), group = new THREE.Group(), counts = MODELS.map((_, k) => cars.filter((c) => c.kind === k).length);
  const fleet = fleetOf(MODELS, { group, uniforms, defines, counts, small, shades: small ? SHADES.small : SHADES.large }), paints = file.paints.map((p) => new THREE.Color().setStyle(p, THREE.LinearSRGBColorSpace).toArray() as [number, number, number]);
  scene.add(group);
  /** Each car on its own slope. */
  const pose = (c: Parked): Pose => {
    const m = MODELS[c.kind], sin = Math.sin(c.turn), cos = Math.cos(c.turn), [fore, aft] = m.axles.map((a) => a * c.size), front = ground(c.x + sin * fore, c.z + cos * fore), back = ground(c.x - sin * aft, c.z - cos * aft);
    return { x: c.x, z: c.z, y: back + ((front - back) * aft) / (fore + aft), turn: c.turn, pitch: -Math.atan2(front - back, fore + aft), size: c.size, tint: paints[c.paint], roll: c.x % 6, steer: 0, brake: -1, door: 0, blink: 0, seed: Math.abs(c.x * 0.37 + c.z * 0.73) % 1, show: 1 };
  };
  let list: { kind: number; pose: Pose; away: number }[] = [], cx = Infinity, cz = Infinity, seen = "", again = true;
  const eye = new THREE.Vector3(Infinity, 0, 0), way = new THREE.Vector3(), looks = new THREE.Vector3(), best = small ? BEST.small : BEST.large;
  return {
    cars,
    /** Shows the cars around the eye. Answers whether a more detailed shape comes with the next picture. */
    step(camera: THREE.Camera) {
      const from = camera.position;
      camera.getWorldDirection(looks);
      if (Math.hypot(from.x - cx, from.z - cz) > CELL) {
        cx = from.x; cz = from.z;
        const r = FAR + CELL;
        list = within(cells, cx - r, cz - r, cx + r, cz + r).map((c) => ({ kind: c.kind, pose: pose(c), away: 0 }));
      }
      const now = `${scale.value.toFixed(0)},${uniforms.uNight.value > 0.05}`;
      // Nothing here moves by itself, so a small step or turn of the eye changes nothing.
      if (!again && now === seen && looks.dot(way) > TURN && from.distanceTo(eye) < Math.max(0.4, nearest(from) * 0.03)) return false;
      eye.copy(from); way.copy(looks); seen = now;
      for (const c of list) c.away = Math.hypot(c.pose.x - from.x, c.pose.y - from.y, c.pose.z - from.z);
      // The closest ones get the most detailed shapes.
      list.sort((a, b) => a.away - b.away);
      fleet.begin(from, from, scale.value, 0, true);
      let many = 0;
      for (const { kind, pose: p, away } of list) {
        if (away > FAR) break;
        if (away > 14 && (p.x - from.x) * way.x + (p.y - from.y) * way.y + (p.z - from.z) * way.z < away * SIDE) continue;
        p.show = Math.min(1, (FAR - away) / FADE);
        const level = best.findIndex((n) => many < n);
        fleet.put(kind, p, null, level < 0 ? 3 : level);
        many++;
      }
      return (again = fleet.end());
    },
    /** The cars close enough to bump into. */
    blocks: (x: number, z: number): CarBlock[] => within(cells, x - 9, z - 9, x + 9, z + 9).map((c) => { const m = MODELS[c.kind]; return { x: c.x, y: ground(c.x, c.z), z: c.z, sin: Math.sin(c.turn), cos: Math.cos(c.turn), wide: m.wide * c.size, long: (m.long / 2) * c.size, tall: m.tall * c.size }; }),
    drawn: fleet.drawn,
    dispose: fleet.dispose,
  };
  function nearest(from: THREE.Vector3) { return list.length ? Math.hypot(list[0].pose.x - from.x, list[0].pose.y - from.y, list[0].pose.z - from.z) : 1e3; }
}
