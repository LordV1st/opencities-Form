import * as THREE from "three";
import { letGo } from "./corners.ts";
import { holds } from "./islets.ts";
import { apart, type Solid } from "./pick.ts";
import type { Plane } from "./roof-planes.ts";
import { fog } from "./shaders.ts";
import { nearer } from "./solar-shaders.ts";

/** A flat piece of a roof with a color of its own: which roof it belongs to, by number, how high it is over a spot, and its outline with any holes behind it, each as x east and y north of the middle of the map. Meters. */
export type PaintedPiece = Plane & { roof: number; rings: number[][] };
/** The colors of roofs, for a page that shows what holds for a single roof, such as how much sun it gets. A roof can have several pieces, and a house several roofs. */
export type PaintedRoofs = { pieces: PaintedPiece[]; /** The house of each roof, by its number. */ houses: ArrayLike<number>; /** The color of each roof, such as "#fde725", or null where nobody should see it. A tap still finds it. */ colors: ArrayLike<string | null> };
export type RoofPaint = ReturnType<typeof roofPaintOf>;
type Host = { scene: THREE.Scene; /** With `uSun`, `uFar`, `uNight` and the others that every picture of the city uses. */ uniforms: Record<string, THREE.IUniform>; still: boolean; wake: () => void };

/** Pieces are drawn in squares this wide, in meters, so what is out of sight costs nothing. Where houses stand close, a square has several shapes of so many pieces, so none takes long to make. */
const SQUARE = 800, MOST = 300;
/** How many milliseconds of a picture the shapes may take while they are made. */
const SLICE = 5;
/** How wide the table of colors is. Every roof has one spot in it. */
const WIDE = 256;
/** How strongly the color covers a roof. */
const MUCH = 0.84;
/** How far beside a building's outline on the map its roof may reach, in meters. */
const EAVES = 1.5;
/** How far the middle of a roof may lie outside the building that it belongs to, in meters, because the outlines of the two never fit exactly. */
const SHIFT = 0.5;

const vertexShader = /* glsl */ `
  attribute float aRoof; attribute vec3 aOut; uniform sampler2D uColors; varying float vDist; varying float vSun; flat varying vec4 vColor;
  uniform vec3 uSun;
  ${nearer}
  void main() {
    int i = int(aRoof + 0.5);
    vColor = texelFetch(uColors, ivec2(i % ${WIDE}, i / ${WIDE}), 0);
    vec4 mv = viewMatrix * vec4(position, 1.0);
    // Solar modules on the same roof lie over the color.
    vDist = -mv.z; vSun = max(dot(aOut, uSun), 0.0); pull(mv, 0.03 + 0.0022 * vDist);
  }`;
const fragmentShader = /* glsl */ `
  ${fog}
  uniform float uOn; varying float vDist; varying float vSun; flat varying vec4 vColor;
  void main() {
    if (vColor.a < 0.01) discard;
    // The sun only shades it a little, so the color stays the one of the legend.
    gl_FragColor = vec4(haze(vColor.rgb * (0.86 + 0.14 * vSun) * mix(1.0, 0.62, uNight), vDist), vColor.a * uOn);
  }`;
/** A line around the chosen roof, and a thinner one around the others of its house. `aSide` says which way it is wide. */
const lineVertex = /* glsl */ `
  attribute vec4 aSide;
  ${nearer}
  void main() {
    float d = distance(cameraPosition, position);
    vec4 mv = viewMatrix * vec4(position + aSide.xyz * max(0.16, d * 0.0022) * aSide.w, 1.0);
    pull(mv, 0.08 - 0.004 * mv.z);
  }`;
const lineFragment = /* glsl */ `
  uniform float uOn, uNight;
  void main() { gl_FragColor = vec4(vec3(mix(1.0, 0.8, uNight)), uOn); }`;

type Square = { /** What the pieces cover, as x east and y north. */ box: THREE.Box2; pieces: PaintedPiece[]; mesh: THREE.Mesh | null };
const heightOf = ({ up, east, north }: Plane, x: number, y: number) => up + east * x + north * y;
const cornersOf = (ring: number[]) => Array.from({ length: ring.length / 2 }, (_, i) => new THREE.Vector2(ring[i * 2], ring[i * 2 + 1]));
/** Whether a spot is inside the outline of a piece and outside its holes. */
const covers = (rings: number[][], x: number, y: number) => rings.reduce((on, r) => on !== holds(r, x, y), false);

/** The middle of the corners of an outline. */
const middleOf = (ring: { x: number; y: number }[]) => ({ x: ring.reduce((sum, p) => sum + p.x, 0) / ring.length, y: ring.reduce((sum, p) => sum + p.y, 0) / ring.length });

/** One shape for all of these pieces. */
function shapeOf(pieces: PaintedPiece[]) {
  const at: number[] = [], out: number[] = [], roof: number[] = [], order: number[] = [], n = new THREE.Vector3();
  for (const p of pieces) {
    const [ring, ...holes] = p.rings.map(cornersOf), first = roof.length;
    n.set(-p.east, 1, p.north).normalize();
    for (const c of [ring, ...holes].flat()) { at.push(c.x, heightOf(p, c.x, c.y), -c.y); out.push(Math.round(n.x * 127), Math.round(n.y * 127), Math.round(n.z * 127), 0); roof.push(p.roof); }
    for (const t of THREE.ShapeUtils.triangulateShape(ring, holes)) order.push(first + t[0], first + t[1], first + t[2]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute("aOut", new THREE.BufferAttribute(new Int8Array(out), 4, true));
  g.setAttribute("aRoof", new THREE.Float32BufferAttribute(roof, 1));
  g.setIndex(order);
  g.computeBoundingSphere();
  return letGo(g);
}

/** Colors on the roofs of a city, each lying flat on its own piece of roof. */
export function roofPaintOf({ scene, uniforms, still, wake }: Host) {
  const group = new THREE.Group(), uOn = { value: 0 }, uColors = { value: null as THREE.DataTexture | null };
  scene.add(group);
  const paint = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...uniforms, uOn, uColors }, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const line = new THREE.ShaderMaterial({ vertexShader: lineVertex, fragmentShader: lineFragment, uniforms: { ...uniforms, uOn }, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  let roofs: PaintedRoofs | null = null, squares: Square[] = [], chosen: number | null = null, on = false, frame: THREE.Mesh | null = null;

  const unframe = () => { frame?.removeFromParent(); frame?.geometry.dispose(); frame = chosen = null; };
  const clear = () => { unframe(); for (const { mesh } of squares) { mesh?.removeFromParent(); mesh?.geometry.dispose(); } squares = []; roofs = null; };
  const sort = (pieces: PaintedPiece[]) => {
    const all = new Map<string, Square>(), list: Square[] = [];
    for (const p of pieces) {
      const [x, y] = [Math.floor(p.rings[0][0] / SQUARE), Math.floor(p.rings[0][1] / SQUARE)], key = `${x},${y}`;
      let s = all.get(key);
      if (!s || s.pieces.length === MOST) { all.set(key, (s = { box: new THREE.Box2(), pieces: [], mesh: null })); list.push(s); }
      s.pieces.push(p);
      for (const c of cornersOf(p.rings[0])) s.box.expandByPoint(c);
    }
    return list;
  };
  const color = (colors: ArrayLike<string | null>) => {
    const high = Math.max(1, Math.ceil(colors.length / WIDE)), data = new Uint8Array(WIDE * high * 4), c = new THREE.Color(), known = new Map<string, number[]>();
    for (let i = 0; i < colors.length; i++) {
      const name = colors[i];
      if (!name) continue;
      let rgb = known.get(name);
      if (!rgb) known.set(name, (rgb = c.setStyle(name, THREE.LinearSRGBColorSpace).toArray().map((v) => Math.round((v as number) * 255))));
      data.set([...rgb, Math.round(MUCH * 255)], i * 4);
    }
    uColors.value?.dispose();
    uColors.value = new THREE.DataTexture(data, WIDE, high);
    uColors.value.needsUpdate = true;
  };
  /** Rings of white around the roofs of the chosen house. */
  const outline = (roof: number) => {
    const at: number[] = [], side: number[] = [], order: number[] = [], house = roofs!.houses[roof], a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), way = new THREE.Vector3();
    for (const p of roofs!.pieces) {
      if (roofs!.houses[p.roof] !== house) continue;
      n.set(-p.east, 1, p.north).normalize();
      const wide = p.roof === roof ? 1 : 0.35;
      for (const ring of p.rings) for (let i = 0; i < ring.length; i += 2) {
        const [x, y, u, v] = [ring[i], ring[i + 1], ring[(i + 2) % ring.length], ring[(i + 3) % ring.length]], first = at.length / 3;
        a.set(x, heightOf(p, x, y), -y); b.set(u, heightOf(p, u, v), -v); way.copy(b).sub(a).normalize();
        // A little longer at both ends, so the corners close.
        a.addScaledVector(way, -0.12 * wide); b.addScaledVector(way, 0.12 * wide); way.cross(n).normalize();
        for (const [q, s] of [[a, 1], [b, 1], [b, -1], [a, -1]] as const) { at.push(q.x, q.y, q.z); side.push(way.x, way.y, way.z, s * wide); }
        order.push(first, first + 1, first + 2, first, first + 2, first + 3);
      }
    }
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(at, 3)).setAttribute("aSide", new THREE.Float32BufferAttribute(side, 4));
    return g.setIndex(order);
  };
  return {
    get on() { return on; },
    get chosen() { return chosen; },
    /** Lays colors on these roofs instead of the ones before, or takes them all off with null. The same pieces in other colors keep their shapes. */
    show(next: PaintedRoofs | null) {
      on = Boolean(next);
      if (next) {
        if (next.pieces !== roofs?.pieces) { clear(); squares = sort(next.pieces); }
        roofs = next;
        color(next.colors);
      } else this.choose(null);
      if (still) uOn.value = Number(on);
      wake();
    },
    /** Puts a white line around a roof and the others of its house, or takes it away with null. */
    choose(roof: number | null) {
      unframe();
      chosen = roofs && roof !== null ? roof : null;
      if (chosen !== null) { frame = new THREE.Mesh(outline(chosen), line); frame.frustumCulled = false; frame.renderOrder = 10.3; group.add(frame); }
      wake();
    },
    /** The roof that someone means who taps along a ray: the one they hit, or else the nearest one of the building in front, `solid`. `parts` are all solids of that building. Null where that has none. */
    under(ray: THREE.Ray, solid: Solid | null, parts: Solid[] = solid ? [solid] : []): number | null {
      if (!on || !roofs) return null;
      const { origin: o, direction: d } = ray, hit = new THREE.Vector3(), near = solid && ray.intersectBox(solid.box, new THREE.Vector3()), house = solid && parts.reduce((all, { box }) => all.expandByPoint(new THREE.Vector2(box.min.x, -box.max.z)).expandByPoint(new THREE.Vector2(box.max.x, -box.min.z)), new THREE.Box2()).expandByScalar(EAVES), middles = parts.map(({ ring }) => middleOf(ring)), corner = new THREE.Vector2();
      /** Whether a piece lies on this building, and not only beside it on the house next door. */
      const own = (p: PaintedPiece, c: { x: number; y: number }) => parts.some(({ ring }, i) => apart(ring, c.x, c.y) < SHIFT || covers(p.rings, middles[i].x, middles[i].y));
      let best: number | null = null, far = Infinity, beside: number | null = null, least = Infinity;
      for (const s of squares) if (!house || s.box.intersectsBox(house)) for (const p of s.pieces) {
        const t = (heightOf(p, o.x, -o.z) - o.y) / (d.y - p.east * d.x + p.north * d.z);
        if (t > 0 && t < far) {
          ray.at(t, hit);
          // A roof behind the building in front is out of sight. Its own roof may reach a little past the walls.
          if (covers(p.rings, hit.x, -hit.z)) {
            const off = solid ? Math.min(...parts.map(({ ring }) => apart(ring, hit.x, -hit.z))) : 0;
            if (off === 0 || (off < EAVES && own(p, middleOf(cornersOf(p.rings[0]))))) { far = t; best = p.roof; }
          }
        }
        if (near && best === null) {
          const c = middleOf(cornersOf(p.rings[0])), off = Math.hypot(near.x - c.x, near.z + c.y);
          if (off < least && (house!.containsPoint(corner.set(c.x, c.y)) || middles.some((m) => covers(p.rings, m.x, m.y))) && own(p, c)) { least = off; beside = p.roof; }
        }
      }
      return best ?? beside;
    },
    /** Makes the shapes of what is nearest to a spot first, a few in every picture, and says whether more is waiting. */
    step(dt: number, x: number, z: number) {
      uOn.value += Math.sign(Number(on) - uOn.value) * Math.min(dt * 3, Math.abs(Number(on) - uOn.value));
      group.visible = uOn.value > 0.01;
      // The shapes of a whole city take a lot of memory, so they go once nobody sees them.
      if (!on) { if (!group.visible && roofs) clear(); return false; }
      const end = performance.now() + SLICE, at = new THREE.Vector2(x, -z), left = squares.filter((s) => !s.mesh).sort((a, b) => a.box.distanceToPoint(at) - b.box.distanceToPoint(at));
      while (left.length && performance.now() < end) {
        const s = left.shift()!;
        s.mesh = new THREE.Mesh(shapeOf(s.pieces), paint);
        s.mesh.renderOrder = 10.2;
        group.add(s.mesh);
      }
      return left.length > 0;
    },
    /** The graphics chip lost everything, so all shapes are made again, a few in every picture. */
    again() { for (const s of squares) { s.mesh?.removeFromParent(); s.mesh?.geometry.dispose(); s.mesh = null; } },
    /** For tests: how many pieces there are, how many of their squares are drawn, and how much of them shows. */
    status: () => ({ pieces: roofs?.pieces.length ?? 0, squares: squares.length, made: squares.filter((s) => s.mesh).length, on: uOn.value }),
    dispose() { clear(); uColors.value?.dispose(); paint.dispose(); line.dispose(); group.removeFromParent(); },
  };
}
