import * as THREE from "three";
import { barsOf } from "./bars.ts";
import type { Ground } from "./hills.ts";
import { letGo } from "./corners.ts";
import { dotsOf } from "./dots.ts";
import { glowOf } from "./glow.ts";
import { apart } from "./pick.ts";
import { postUnder } from "./posts.ts";
import { far, finer, inksOf, shapeOf, sidesOf, unevenOn, type Point, type Strip } from "./ribbon.ts";
import { CHOSEN, LIGHT, nearby } from "./trail-shaders.ts";

/** Something that holds for a whole area and not for one building in it, such as a number from a census. The color lies over everything there: ground, roofs, walls and trees. Areas may lie over each other and have any shape without holes. */
export type Area = {
  /** Its outline. */ ring: [lat: number, lon: number][]; /** Such as "#8c2981". */ color: string; /** How strongly the color covers the city, from 0 to 1. With 0 nobody sees the area, and a tap still finds it. */ much: number;
  /** The color of a line around it. The chosen one gets a stronger line then, an area that nobody sees shows its line only then, and without this it gets a white frame, which only suits an area that bulges outward everywhere. */ line?: string;
  /** Areas with the same number are parts of one thing, which is chosen as a whole. One without any color or line is only there for taps, and counts for the first of them. */ of?: number;
  /** Light stands on its outline and rises to so many meters, for what is flat or lies under trees. */ glow?: number;
  /** A see-through column stands on it, so many meters high, for a number that should show as a height. It takes the place of the frame, so `much` can be 0. Only for an area that bulges outward everywhere. */ tall?: number;
  /** Its line shows without a color too, and not only while it is chosen. */ outlined?: boolean;
  /** How many meters stay free around the column inside the area, so that neighbors don't look like one wall. Without this, it is 4. */ free?: number;
  /** Its marks give way to whoever comes close to it or chooses it, so that they don't hide what is there. The color of a large one is gone everywhere in it then, and not only near its middle. */ yields?: boolean;
  /** Something small stands in the middle of it, such as a wayside cross. A tap on that or on its light counts for the area. */ holds?: boolean;
  /** A tap never means it, only what lies in it, for a frame around other areas. */ through?: boolean;
  /** A dot over it while it is too small to see from there, with so many pixels across. It has the color of the line. */ dot?: number;
};
export type Overlay = ReturnType<typeof overlayOf>;
type Host = {
  ground: Ground; scene: THREE.Scene; /** With `uFar`, `uNight` and the others that every picture of the city uses. */ uniforms: Record<string, THREE.IUniform>;
  /** From latitude and longitude to meters east and south of the middle of the map. */
  spot: (at: [lat: number, lon: number]) => [x: number, z: number];
  /** For lines that are as wide on the screen from everywhere: the ground with its streets, pixels per meter at one meter, and pixels per point of the screen. */
  surface: Ground; scale: THREE.IUniform<number>; dense: () => number;
  still: boolean; wake: () => void;
};
/** How far a column reaches below and above the ground of its area, in meters, so it holds stream beds, trees and church towers. */
const BELOW = 25, ABOVE = 90;
/** How many meters stay free around a column. */
const FREE = 4;
/** How wide the white frame of the chosen area is, and how far it reaches above the ground, in meters. Houses stand on it instead of turning white. */
const FRAME = 4.5, RAISED = 1.2;
/** How wide the line around an area is, in points of the screen and at least in meters, and how high above the ground. So it may leave the ground a little. */
const LINE = 1.9, LEAST = 0.5, LIFT = 1.2, OFF = 0.3;
/** How far beside an area a tap still counts for it, in meters. */
const GAP = 3;
/** How tall something small that an area holds is at least, in meters. */
const HELD = 4;
/** Between which distances the dot of an area of so many meters across fades in, and how high it stands at least. For a larger area it comes in from farther away. */
const DOTS: [number, number] = [260, 520], SMALL = 25, OVER = 14;
/** After everything that stands in the city, and before the names, dots and lines over it. */
const ORDER = 21.5;

const vertexShader = /* glsl */ `
  attribute vec4 aLeast; attribute vec3 aMost; // two corners of the box around the ground of its area, and the number that the area is chosen by
  uniform float uChosen, uYields; varying float vAway; varying float vSeen;
  void main() {
    vAway = distance(cameraPosition, clamp(cameraPosition, aLeast.xyz, aMost)); // whoever stands in a wide area is close to it, however far away its middle is
    vSeen = mix(1.0, ${nearby(`vAway / (abs(aLeast.w - uChosen) < 0.5 ? ${CHOSEN.toFixed(1)} : 1.0)`, LIGHT)}, uYields);
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
    if (vSeen < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // out of sight, or an area behind it would color what it covers
  }`;
const fragmentShader = /* glsl */ `
  uniform vec3 uColor; uniform float uMuch, uOn, uFar, uNight; varying float vAway; varying float vSeen;
  void main() { gl_FragColor = vec4(uColor * mix(1.0, 0.62, uNight), uMuch * uOn * vSeen * (1.0 - 0.75 * smoothstep(uFar * 0.32, uFar * 1.25, vAway))); }`;

type Flat = { x: number; z: number };
/** Columns that are drawn together: every corner, and for each of them where its area is, as the shader knows it. */
type Columns = { at: number[]; least: number[]; most: number[] };
/** The walls, the floor and the lid of an upright column, with every side facing out. Where the outline bends inward, the triangles of the lid overlap and some face the other way. The stencil counts those the other way too, so the sum is right for any shape. */
function column(ring: Flat[], low: number, high: number, least: number[], most: number[], into: Columns) {
  const turn = ring.reduce((sum, a, i) => { const b = ring[(i + 1) % ring.length]; return sum + a.x * b.z - b.x * a.z; }, 0), r = turn > 0 ? [...ring].reverse() : ring;
  const put = (...corners: [Flat, number][]) => { for (const [p, y] of corners) { into.at.push(p.x, y, p.z); into.least.push(...least); into.most.push(...most); } };
  r.forEach((a, i) => {
    const b = r[(i + 1) % r.length];
    put([a, low], [b, low], [b, high], [a, low], [b, high], [a, high]);
    if (i > 0 && i < r.length - 1) put([r[0], high], [a, high], [b, high], [r[0], low], [b, low], [a, low]);
  });
}

/** Lays colored areas over the whole city. Each one is an upright column, and the stencil finds what stands inside: it counts the far sides of the columns that are hidden behind the city, and takes away the near sides that are hidden too. So it needs nothing from the ground, the houses or the trees. */
export function overlayOf({ ground, surface, scene, uniforms, scale, dense, spot, still, wake }: Host) {
  const group = new THREE.Group(), lines = new THREE.Group(), uDense = { value: 1 }, uChosen = { value: -1 }, uOn = { value: 0 }, { uFar, uNight } = uniforms;
  scene.add(group, lines);
  const inks = inksOf({ uFar, uScale: scale, uDense, uWide: { value: LINE }, uLeast: { value: LEAST }, uLift: { value: LIFT }, uChosen, uShow: uOn }), glow = glowOf({ uFar, uOn, uChosen }), bars = barsOf({ ground, dense: uDense, uFar, uNight, uOn, uChosen });
  scene.add(glow.group, bars.group);
  const count = (side: THREE.Side, op: THREE.StencilOp) => [0, 1].map((value) => new THREE.ShaderMaterial({ vertexShader, fragmentShader: "void main() { gl_FragColor = vec4(0.0); }", uniforms: { uYields: { value }, uChosen }, side, transparent: true, colorWrite: false, depthWrite: false, stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilZFail: op }));
  const add = count(THREE.BackSide, THREE.IncrementWrapStencilOp), take = count(THREE.FrontSide, THREE.DecrementWrapStencilOp);
  const paint = (color: string, much: number, yields = false) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { uColor: { value: new THREE.Color().setStyle(color, THREE.LinearSRGBColorSpace) }, uMuch: { value: much }, uYields: { value: Number(yields) }, uChosen, uOn, uFar, uNight }, side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, stencilWrite: true, stencilRef: 0, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ZeroStencilOp });

  type Own = Area & { flat: Flat[]; middle: [number, number, number]; /** Two corners of the box around its ground. */ least: [number, number, number]; most: [number, number, number] };
  let areas: Own[] = [], shown: Area[] | null = null, chosen: number | null = null, on = false, frame: THREE.Object3D | null = null, dots: ReturnType<typeof dotsOf> | null = null, /** The area under each dot. */ dotted: number[] = [];
  /** One color over any number of columns, in three steps that have to follow each other. */
  const layer = (columns: (into: Columns) => void, color: string, much: number, order: number, yields = false) => {
    const into: Columns = { at: [], least: [], most: [] }, g = new THREE.BufferGeometry(), whole = new THREE.Group();
    columns(into);
    g.setAttribute("position", new THREE.Float32BufferAttribute(into.at, 3));
    g.setAttribute("aLeast", new THREE.Float32BufferAttribute(into.least, 4));
    g.setAttribute("aMost", new THREE.Float32BufferAttribute(into.most, 3));
    [add[Number(yields)], take[Number(yields)], paint(color, much, yields)].forEach((m, i) => { const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = order + i * 0.001; whole.add(mesh); });
    // Shadows and water leave their own marks in the stencil.
    whole.children[0].onBeforeRender = (renderer) => renderer.clearStencil();
    group.add(whole);
    return whole;
  };
  const drop = (o: THREE.Object3D | null) => { if (!o) return; o.removeFromParent(); const [first, , last] = o.children as THREE.Mesh[]; first.geometry.dispose(); (last.material as THREE.Material).dispose(); };
  /** What an area is a part of, as the shader of the lines knows it. */
  const whole = (i: number) => areas[i].of ?? i;
  const uneven = unevenOn(surface, OFF), bare = () => { (lines.children[0] as THREE.Mesh | undefined)?.geometry.dispose(); lines.clear(); };
  /** Where the line of each outline runs on the ground, which takes the longest to find. The same outlines come again whenever people choose one or switch the list. */
  const laid = new WeakMap<Area["ring"], Pick<Strip, "line" | "side" | "up">>();
  const lay = ({ ring, flat }: Own) => {
    let known = laid.get(ring);
    if (!known) {
      const round = flat.map(({ x, z }): Point => [x, -z]), line = finer([...round, round[0]], uneven);
      // The line ends where it starts, so its first point has the last corner before it.
      laid.set(ring, known = { line, side: sidesOf([line[line.length - 2], ...line, line[1]]).slice(1, -1), up: line.map(([x, y]) => surface(x, -y)) });
    }
    return known;
  };
  const draw = () => {
    bare();
    const strips = areas.flatMap((a, i) => (a.line && (a.much || a.outlined || whole(i) === uChosen.value) ? [{ ...lay(a), color: a.line, yields: a.yields, of: whole(i) }] : []));
    if (!strips.length) return;
    const shape = letGo(shapeOf(strips));
    inks.forEach((ink, i) => { const mesh = new THREE.Mesh(shape, ink); mesh.frustumCulled = false; mesh.renderOrder = ORDER + 0.5 + i * 0.001; lines.add(mesh); });
  };
  const stand = () => bars.show(areas.flatMap(({ flat, middle: [x, , z], tall, free = FREE, color }, i) => (tall ? [{ flat, middle: { x, z }, tall, free, color, area: i, of: whole(i) }] : [])), ORDER + 0.3);
  /** What stands over the areas: their columns, their light and their dots. */
  const raise = () => {
    stand();
    glow.show(areas.flatMap((a, i) => {
      if (!a.glow) return [];
      const known = lay(a), { line } = known;
      let along = 0;
      return [{ ...known, shift: line.map((p, k) => (along += k ? far(p, line[k - 1]) : 0)), wide: a.glow, yields: a.yields, color: a.color, of: whole(i) }];
    }));
    dots?.points.removeFromParent(); dots?.dispose(); dots = null;
    dotted = areas.flatMap((a, i) => (a.dot ? [i] : []));
    if (!dotted.length) return;
    dots = dotsOf({ dots: dotted.map((i) => {
      const { flat, middle: [x, y, z], glow = 0, dot, line, color } = areas[i], across = 2 * Math.max(...flat.map((p) => Math.hypot(p.x - x, p.z - z)));
      return { at: new THREE.Vector3(x, y + Math.max(OVER, glow), z), wide: dot!, ink: line ?? color, later: Math.max(1, across / SMALL), of: whole(i) };
    }), from: DOTS, dense: uDense, asked: uOn });
    scene.add(dots.points);
  };
  /** The area that a tap on this one means. */
  const meant = (i: number) => { const { much, line, of } = areas[i]; return much || line || of === undefined ? i : areas.findIndex((a) => a.of === of); };
  const choose = (i: number | null) => {
    drop(frame);
    const a = i === null ? undefined : areas[i], unseen = (a?: Area) => Boolean(a?.line && !a.much && !a.outlined), had = chosen !== null && unseen(areas[chosen]);
    chosen = a ? i : null;
    uChosen.value = a ? whole(i!) : -1;
    dots?.choose(uChosen.value);
    if (had || unseen(a)) draw();
    frame = a && !a.line && !a.tall ? layer((into) => {
      const [mx, , mz] = a.middle, least = [...a.least, whole(i!)];
      a.flat.forEach((p, k) => {
        const q = a.flat[(k + 1) % a.flat.length], off = Math.abs((q.x - p.x) * (p.z - mz) - (p.x - mx) * (q.z - p.z)) / (Math.hypot(q.x - p.x, q.z - p.z) || 1), t = Math.min(0.5, FRAME / (off || 1)), inner = (c: Flat) => ({ x: c.x + (mx - c.x) * t, z: c.z + (mz - c.z) * t });
        // In short pieces, because the ground may rise along the way.
        const step = (t: number) => ({ x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t }), [r, s] = [inner(p), inner(q)], along = (t: number) => ({ x: r.x + (s.x - r.x) * t, z: r.z + (s.z - r.z) * t }), n = Math.max(1, Math.round(Math.hypot(q.x - p.x, q.z - p.z) / 12));
        for (let i = 0; i < n; i++) { const piece = [step(i / n), step((i + 1) / n), along((i + 1) / n), along(i / n)], ups = piece.map((c) => ground(c.x, c.z)); column(piece, Math.min(...ups) - RAISED, Math.max(...ups) + RAISED, least, a.most, into); }
      });
    }, "#ffffff", 0.95, ORDER + 0.4) : null;
    wake();
  };
  /** The numbers of all areas at a spot in meters east and south of the middle, in the order of the list. A tap into the gap between two areas counts for the nearer one. */
  const at = (x: number, z: number) => { const far = areas.map((a) => a.through ? Infinity : apart(a.flat.map((p) => ({ x: p.x, y: -p.z })), x, -z)), near = Math.min(GAP, ...far); return near < GAP ? [...new Set(far.flatMap((d, i) => (d === near ? [meant(i)] : [])))] : []; };
  /** The area whose dot is at a spot on the screen, in pixels from the top left, and where on the ground its middle is. */
  const under = (px: number, py: number, camera: THREE.PerspectiveCamera, width: number, height: number) => { const hit = on ? dots?.under(camera, [px, py, width, height]) : null; return hit ? { area: dotted[hit.i], dot: new THREE.Vector3(...areas[dotted[hit.i]].middle) } : null; };
  return {
    get on() { return on; },
    get chosen() { return chosen; },
    /** Lays these areas over the city instead of the ones before, or takes them all off with null. */
    show(next: Area[] | null) {
      if (next && (!on || next !== shown)) { glow.rise(); bars.rise(); }
      on = Boolean(next);
      // People switch the same areas off and on again.
      if (next && next !== shown) {
        shown = next;
        for (const o of [...group.children]) drop(o);
        frame = null;
        const known = new Map(areas.map((a) => [a.ring, a]));
        areas = next.map((a) => {
          const old = known.get(a.ring);
          if (old) return { ...old, ...a };
          const flat = a.ring.map((at) => { const [x, z] = spot(at); return { x, z }; }), mx = flat.reduce((n, p) => n + p.x, 0) / flat.length, mz = flat.reduce((n, p) => n + p.z, 0) / flat.length;
          const ups = [[mx, mz], ...flat.flatMap((p, i) => { const q = flat[(i + 1) % flat.length]; return [[p.x, p.z], [(p.x + q.x) / 2, (p.z + q.z) / 2], [(p.x + mx) / 2, (p.z + mz) / 2]]; })].map(([x, z]) => ground(x, z));
          const xs = flat.map((p) => p.x), zs = flat.map((p) => p.z);
          return { ...a, flat, middle: [mx, ups[0], mz], least: [Math.min(...xs), Math.min(...ups), Math.min(...zs)], most: [Math.max(...xs), Math.max(...ups), Math.max(...zs)] };
        });
        const looks = new Map<string, number[]>();
        areas.forEach((a, i) => { const look = `${a.color} ${a.much} ${a.yields}`; if (a.much > 0) looks.set(look, [...(looks.get(look) ?? []), i]); });
        // What comes first in the list lies on top.
        [...looks.values()].reverse().forEach((same, k) => { const { color, much, yields } = areas[same[0]]; layer((into) => { for (const i of same) { const { flat, least, most } = areas[i]; column(flat, least[1] - BELOW, most[1] + ABOVE, [...least, whole(i)], most, into); } }, color, much, ORDER + k * 0.01, yields); });
        draw(); raise();
        choose(chosen);
      } else if (!next && chosen !== null) choose(null);
      if (still) uOn.value = Number(on);
      wake();
    },
    choose,
    at,
    under,
    /** The areas that a tap at a spot on the screen means, what counts first at the front: that of a dot, or of the nearest column, or one that holds something small there, or all at the spot that people see there. `ray` goes through it from the eye, `seen` finds what it meets in the city, and how far away, and `slack` is for `held`. */
    tapped(px: number, py: number, camera: THREE.PerspectiveCamera, width: number, height: number, ray: THREE.Ray, seen: (ray: THREE.Ray) => { x: number; z: number; far: number } | null, slack = 0) {
      const dot = under(px, py, camera, width, height);
      if (dot) return [dot.area];
      const p = seen(ray), column = on ? bars.under(ray, p?.far ?? Infinity) : null;
      if (column !== null) return [column];
      // Something small stands in front of what people see behind it, such as a cross before a field.
      const held = this.held(ray, slack);
      return held && (!p || held.far < p.far + 3) ? held.all : p ? at(p.x, p.z) : [];
    },
    /** Does something while the columns are out of the way, such as finding what people see through them. */
    without(act: () => void) { const { visible } = bars.group; bars.group.visible = false; try { act(); } finally { bars.group.visible = visible; } },
    /** The area that holds something small there and is met first by a ray, or its light, and how far away. `slack` is how far beside it still counts, in meters for each meter of distance. */
    held(ray: THREE.Ray, slack: number) {
      const holding = areas.flatMap((a, i) => (a.holds ? [i] : [])), hit = postUnder(ray, holding.map((i) => { const { flat, middle: [x, low, z], glow = 0 } = areas[i], seen = THREE.MathUtils.smoothstep(Math.hypot(ray.origin.x - x, ray.origin.y - low, ray.origin.z - z), ...LIGHT); return { x, z, low, tall: Math.max(HELD, glow * seen), wide: Math.max(...flat.map((p) => Math.hypot(p.x - x, p.z - z))) }; }), slack);
      if (!hit) return null;
      const area = holding[hit.i], [x, , z] = areas[area].middle;
      return { far: hit.far, all: [area, ...at(x, z).filter((i) => i !== area)] };
    },
    /** `flow` is the time for what moves by itself. */
    step(dt: number, flow: number) {
      uDense.value = dense(); uOn.value += Math.sign(Number(on) - uOn.value) * Math.min(dt * 3, Math.abs(Number(on) - uOn.value));
      group.visible = lines.visible = glow.group.visible = bars.group.visible = uOn.value > 0.01;
      if (dots) dots.points.visible = group.visible;
      if (on) { glow.step(dt, flow, still); bars.step(dt, still); }
    },
    /** The graphics chip lost everything, so the lines and the columns are drawn again. The rest still has its shapes. */
    again() { draw(); stand(); },
    /** For tests: how many areas there are, in how many layers, and how much of them shows. */
    status: () => ({ areas: areas.length, layers: group.children.length, lined: ((lines.children[0] as THREE.Mesh | undefined)?.geometry.getAttribute("position").count ?? 0) / 2, dots: dotted.length, glow: glow.status(), bars: bars.status(), on: uOn.value }),
    dispose() { for (const o of [...group.children]) drop(o); bare(); for (const m of [...add, ...take, ...inks]) m.dispose(); glow.dispose(); bars.dispose(); dots?.dispose(); for (const g of [group, lines, glow.group, bars.group, dots?.points]) g?.removeFromParent(); },
  };
}
