import * as THREE from "three";
import type { Ground } from "./hills.ts";
import { buildThings } from "./rail-parts.ts";
import { ahead, EDGE, type RoadEvent, type Stretch, stretchesOf, walked } from "./road-events.ts";
import { PICTURES, picturesIn, signs } from "./road-signs.ts";
import { thingsOn } from "./road-things.ts";
import type { Route } from "./routes.ts";
import { nearer } from "./solar-shaders.ts";

export type { RoadEvent } from "./road-events.ts";
type Host = {
  routes: Route[]; ground: Ground; scene: THREE.Scene; skin: { defines: Record<string, number>; uniforms: Record<string, THREE.IUniform> }; scale: THREE.IUniform<number>; dense: () => number;
  /** From latitude and longitude to meters east and north of the middle of the map. */
  spot: (at: [lat: number, lon: number]) => [x: number, y: number];
  /** From meters east and south of the middle to latitude and longitude. */
  from: (x: number, z: number) => [lat: number, lon: number];
  still: boolean; wake: () => void; rest: () => Promise<void>;
};
/** A part of an event that is on this map: on the lanes of a motorway, or along its own line on a ramp. */
type Drawn = { event: RoadEvent; stretch?: Stretch; line: { x: number; y: number; z: number; dx: number; dy: number }[]; long: number };

/** A band over the lanes. From far away it gets as wide as people can see, and moves to the right, so that the two directions stay apart. Up close it gives way to what stands on the road. */
const bandVertex = /* glsl */ `
  attribute vec4 aSide; attribute vec3 aLook; uniform float uScale, uDense; varying float vAlong; varying float vDist; varying float vEdge; flat varying vec2 vLook;
  ${nearer}
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float wide = max(aSide.w, (aLook.z > 0.5 ? 4.6 : 3.4) * uDense * max(1.0, -mv.z) / uScale), off = max(0.0, wide - aSide.w) + (wide > aSide.w ? 1.2 * uDense * -mv.z / uScale : 0.0);
    vec3 right = vec3(aSide.x, 0.0, aSide.y);
    vAlong = aLook.x; vLook = aLook.yz; vEdge = aSide.z;
    mv = modelViewMatrix * vec4(position + right * (aSide.z * wide + off), 1.0);
    vDist = -mv.z; pull(mv, 0.1 + vDist * 0.0008);
  }`;
const bandFragment = /* glsl */ `
  uniform float uTime, uSee, uOn, uFrom; varying float vAlong; varying float vDist; varying float vEdge; flat varying vec2 vLook;
  void main() {
    float kind = floor(vLook.x), planned = step(0.4, fract(vLook.x)), every = clamp(vDist * 0.13, 45.0, 700.0);
    vec3 c = kind < 0.5 ? vec3(0.98, 0.56, 0.05) : kind < 1.5 ? vec3(0.86, 0.10, 0.13) : kind < 2.5 ? vec3(0.45, 0.03, 0.09) : vec3(0.99, 0.80, 0.10);
    // Arrows run the way people drive.
    float at = fract((vAlong + abs(vEdge) * every * -0.16) / every - uTime * (kind == 1.0 ? 0.10 : 0.28));
    c = mix(c, vec3(1.0), (kind == 2.0 ? 0.0 : 0.62) * smoothstep(0.70, 0.74, at) * (1.0 - smoothstep(0.86, 0.90, at)) * (1.0 - planned));
    float edge = 1.0 - smoothstep(0.86, 1.0, abs(vEdge));
    float dash = mix(1.0, step(fract(vAlong / every * 2.0), 0.55), planned);
    c = mix(c, vec3(1.0), vLook.y * 0.25);
    gl_FragColor = vec4(c, uOn * uSee * edge * dash * mix(1.0, 0.75, planned) * smoothstep(90.0, 380.0, vDist) * smoothstep(uFrom * 0.5, uFrom, vDist + 1.0));
    if (gl_FragColor.a < 0.01) discard;
  }`;
/** The sign over the start of each event. It keeps its size on the screen. */
const signVertex = /* glsl */ `
  attribute vec4 aSign; uniform float uScale, uDense, uOn; varying float vShow; flat varying vec2 vSign;
  ${nearer}
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0); float d = length(mv.xyz), big = uDense * mix(38.0, 27.0, smoothstep(1500.0, 9000.0, d)) * (1.0 + 0.22 * aSign.w);
    // Beside the road, so that it hides neither the lanes nor the sign of the other direction.
    mv = modelViewMatrix * vec4(position + vec3(aSign.x, 0.0, aSign.y) * big * 0.8 * d / uScale, 1.0);
    vSign = aSign.zw; vShow = uOn * smoothstep(110.0, 260.0, d);
    pull(mv, 40.0 + d * 0.05);
    gl_PointSize = big;
    if (vShow < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;
const signFragment = /* glsl */ `
  uniform sampler2D uSigns; varying float vShow; flat varying vec2 vSign;
  void main() {
    vec4 c = texture2D(uSigns, vec2((mod(vSign.x, 10.0) + gl_PointCoord.x) / ${PICTURES.toFixed(1)}, 1.0 - gl_PointCoord.y));
    // What hasn't begun yet is paler.
    gl_FragColor = vec4(c.rgb / max(c.a, 0.01), c.a * vShow * (vSign.x > 9.5 ? 0.62 : 1.0));
    if (gl_FragColor.a < 0.02) discard;
  }`;
/** From how far away a sign shows, in meters. Closer than that, the road itself shows it. */
const FROM = 185;

/** What happens on the motorways right now, as a page tells it: roadworks, closed lanes and traffic jams. */
export function roadOf({ routes, ground, scene, skin, scale, dense, spot, from, still, wake, rest }: Host) {
  const group = new THREE.Group(), uDense = { value: 1 }, uOn = { value: 1 }, time = { value: 0 }, picture = signs(), v = new THREE.Vector3();
  scene.add(group);
  const band = (depthTest: boolean, see: number) => new THREE.ShaderMaterial({ vertexShader: bandVertex, fragmentShader: bandFragment, uniforms: { uScale: scale, uDense, uOn, uTime: time, uSee: { value: see }, uFrom: { value: depthTest ? 1 : 1400 } }, transparent: true, depthWrite: false, depthTest, side: THREE.DoubleSide });
  // From far away the band also shows through trees and bridges, but faintly. Up close it stays under the cars.
  const paints = [band(false, 0.3), band(true, 0.8)], post = new THREE.ShaderMaterial({ vertexShader: signVertex, fragmentShader: signFragment, uniforms: { uScale: scale, uDense, uOn, uSigns: { value: picture } }, transparent: true, depthWrite: false });
  let events: RoadEvent[] = [], drawn: Drawn[] = [], pins: { event: RoadEvent; at: THREE.Vector3; right: [number, number] }[] = [], bands: THREE.Mesh[] = [], points: THREE.Points | null = null, stands: Awaited<ReturnType<typeof buildThings>> | null = null, chosen: string | null = null, turn = 0, closed = false;
  const high = (x: number, y: number, h: number) => (Number.isNaN(h) ? ground(x, -y) : h);
  const wipe = () => { for (const m of bands) { m.removeFromParent(); } bands[0]?.geometry.dispose(); bands = []; points?.removeFromParent(); points?.geometry.dispose(); points = null; };
  const place = (event: RoadEvent): Drawn[] => {
    const line = event.line.map(spot), found = event.aside ? [] : stretchesOf(line, routes);
    if (found.length) return found.map((stretch) => { const long = stretch.to - stretch.from, n = Math.max(1, Math.ceil(long / 15)); return { event, stretch, long, line: Array.from({ length: n + 1 }, (_, i) => { const p = ahead(routes[stretch.route], stretch, (long * i) / n, 0); return { x: p.x, y: p.y, z: high(p.x, p.y, p.h), dx: p.dx, dy: p.dy }; }) }; });
    const own = walked(line, 12).map((p) => ({ ...p, z: ground(p.x, -p.y) }));
    return own.length > 1 ? [{ event, line: own, long: own.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - own[i].x, p.y - own[i].y), 0) }] : [];
  };
  const lay = () => {
    wipe();
    pins = [];
    if (!drawn.length) return;
    const xyz: number[] = [], side: number[] = [], look: number[] = [], index: number[] = [];
    // What stops people lies over what only slows them down.
    for (const { event, line, stretch } of [...drawn].sort((a, b) => ["warning", "works", "jam", "closed"].indexOf(a.event.kind) - ["warning", "works", "jam", "closed"].indexOf(b.event.kind))) {
      const first = xyz.length / 3, half = stretch ? EDGE + 0.4 : 3.2, kind = picturesIn(event.kind) + (event.planned ? 0.5 : 0), on = event.id === chosen ? 1 : 0;
      let s = 0;
      line.forEach((p, i) => {
        if (i) s += Math.hypot(p.x - line[i - 1].x, p.y - line[i - 1].y);
        for (const e of [-1, 0, 1]) { xyz.push(p.x, p.z + 0.25, -p.y); side.push(p.dy, p.dx, e, half); look.push(s, kind, on); }
        if (i) for (const k of [0, 1]) { const o = first + i * 3 + k; index.push(o - 3, o - 2, o, o - 2, o + 1, o); }
      });
    }
    const g = new THREE.BufferGeometry();
    for (const [name, list, n] of [["position", xyz, 3], ["aSide", side, 4], ["aLook", look, 3]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
    g.setIndex(index);
    bands = paints.map((m, i) => { const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 20 + i * 0.1; group.add(mesh); return mesh; });
    // One sign for each event, where people reach it first.
    pins = events.flatMap((event) => { const own = drawn.filter((d) => d.event === event).sort((a, b) => b.long - a.long)[0]; if (!own) return []; const p = own.line[0]; return [{ event, at: new THREE.Vector3(p.x, p.z + 16, -p.y), right: [p.dy, p.dx] as [number, number] }]; });
    const dots = new THREE.BufferGeometry().setFromPoints(pins.map((p) => p.at));
    dots.setAttribute("aSign", new THREE.Float32BufferAttribute(pins.flatMap(({ event, right }) => [...right, picturesIn(event.kind) + (event.planned ? 10 : 0), event.id === chosen ? 1 : 0]), 4));
    points = new THREE.Points(dots, post); points.frustumCulled = false; points.renderOrder = 22.5;
    group.add(points);
  };
  const build = async () => {
    const mine = ++turn, plan = thingsOn(drawn.flatMap((d) => (d.stretch ? [{ event: d.event, stretch: d.stretch }] : [])), routes, high), made = plan && (await buildThings(plan, skin, rest));
    if (closed || mine !== turn) return made?.dispose();
    if (stands) { stands.group.removeFromParent(); stands.dispose(); }
    stands = made;
    if (made) { group.add(made.group); made.follow(eye); }
    wake();
  };
  const eye = new THREE.Vector3(0, 1e4, 0);
  return {
    get chosen() { return chosen; },
    /** Shows these events in place of the ones before. It gives the parts of motorways that they are on, for the cars. */
    async tell(next: RoadEvent[]) {
      events = next; drawn = next.flatMap(place);
      if (!drawn.some((d) => d.event.id === chosen)) chosen = null;
      lay(); wake();
      await build();
    },
    /** The parts of motorways where something is going on now. */
    parts: () => drawn.flatMap(({ event, stretch }) => (stretch && !event.planned ? [{ event, stretch }] : [])),
    choose(id: string | null) { chosen = drawn.some((d) => d.event.id === id) ? id : null; lay(); wake(); return chosen; },
    /** The events that are on this map, each with its middle, its length here in meters, and which way people drive there, in degrees clockwise from north. */
    all: () => pins.map(({ event }) => { const own = drawn.filter((d) => d.event === event), most = [...own].sort((a, b) => b.long - a.long)[0], p = most.line[most.line.length >> 1]; return { id: event.id, at: from(p.x, -p.y), long: own.reduce((s, d) => s + d.long, 0), facing: ((Math.atan2(p.dx, p.dy) * 180) / Math.PI + 360) % 360 }; }),
    /** `street` says that someone is down there, where houses and hills hide the signs behind them. */
    step(dt: number, at: THREE.Vector3, street: boolean) {
      post.depthTest = street;
      uDense.value = dense(); time.value += still ? 0 : dt;
      if (eye.distanceToSquared(at) > 4) { eye.copy(at); stands?.follow(eye); }
    },
    /** The event whose sign or band is at a spot on the screen, in pixels from the top left. */
    under(px: number, py: number, camera: THREE.PerspectiveCamera, width: number, height: number, slack: number): string | null {
      const per = height / (2 * Math.tan((camera.fov * Math.PI) / 360)), show = (x: number, y: number, z: number) => { v.set(x, y, z).project(camera); return v.z > 1 ? null : ([(v.x * 0.5 + 0.5) * width - px, (0.5 - v.y * 0.5) * height - py] as const); };
      let best: string | null = null, least = 1;
      for (const { event, at, right } of pins) {
        const far = at.distanceTo(camera.position), push = (30 * far) / per, p = far > FROM ? show(at.x + right[0] * push, at.y, at.z + right[1] * push) : null, off = p ? Math.hypot(...p) / (17 + slack) : 1;
        if (off < least) { least = off; best = event.id; }
      }
      if (best) return best;
      for (const { event, line } of drawn) for (const p of line) {
        const far = v.set(p.x, p.z, -p.y).distanceTo(camera.position), here = far > FROM ? show(p.x, p.z, -p.y) : null;
        if (!here) continue;
        // The middle of the band moves to the right from far away, as in the shader.
        const off = Math.hypot(...here) / (Math.max(9, ((EDGE + 1) * per) / far) + slack);
        if (off < least) { least = off; best = event.id; }
      }
      return best;
    },
    status: () => ({ drawn: drawn.length, pins: pins.map((p) => ({ id: p.event.id, x: p.at.x, y: p.at.y, z: p.at.z })), stands: stands?.group.children.length ?? 0 }),
    dispose() { closed = true; wipe(); stands?.dispose(); group.removeFromParent(); for (const m of paints) m.dispose(); post.dispose(); picture.dispose(); },
  };
}
export type RoadNews = ReturnType<typeof roadOf>;
