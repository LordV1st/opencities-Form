import * as THREE from "three";
import type { Ground } from "./hills.ts";
import { dotsOf, PLANNED } from "./dots.ts";
import { fittingFragment, fittingVertex, lawnFragment, lawnVertex, panelFragment, panelShadowFragment, panelShadowVertex, panelVertex, postFragment, postVertex } from "./solar-shaders.ts";
import { fittingsOf, framed, lawnOf, lookOf, middleOf, type Owner, ownersOf, panelsOf, postsOf, shadesOf, type SolarArea, type SolarFile, type SolarPiece, type SolarPlant } from "./solar-shapes.ts";
import { HOUSE_GONE } from "./turns.ts";

export type { SolarFile, SolarPlant } from "./solar-shapes.ts";
/** Modules that show what a plant looks like from close by: where they are, how high over the ground in meters, and which way they look, as a compass direction in degrees. */
type Sample = { at: [lat: number, lon: number]; high: number; facing: number };
/** A plant that someone asks about, with the others whose modules lie in the same field, and the modules closest to its spot. */
export type SolarFacts = SolarPlant & { shared: SolarPlant[]; sample: Sample };
export type Solar = ReturnType<typeof solarOf>;
type Host = {
  file: SolarFile; ground: Ground; scene: THREE.Scene; defines: Record<string, number>; uniforms: Record<string, THREE.IUniform>; dense: () => number;
  /** From latitude and longitude to meters east and south of the middle of the map. */
  spot: (at: [lat: number, lon: number]) => [x: number, z: number];
  /** The way back. */
  latLon: (x: number, z: number) => [lat: number, lon: number];
  still: boolean; wake: () => void;
};
/** From this far away, nobody sees the posts under the tables of a solar park. */
const POSTS_FROM = 600;
/** Rails, clamps and the edges of modules are made for squares this wide, once someone comes this near, and go when they are this far away again. Meters. */
const SQUARE = 60, NEAR = 170, GONE = 260;
/** How wide the dot of a plant is on the screen, in pixels. */
const dotOf = (kw: number) => Math.min(26, 9 + Math.sqrt(kw) * 0.26);

/** The solar plants of a place: their modules on roofs and in fields, each where the aerial photo shows it. */
export function solarOf({ file, ground, scene, defines, uniforms, dense, spot, latLon, still, wake }: Host) {
  const group = new THREE.Group(), trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(t: T) => { trash.push(t); return t; };
  scene.add(group);
  const uOn = { value: 0 }, uDense = { value: 1 }, uShow = { value: 0 }, full = { value: 1 }, paint = { ...uniforms, uOn, uDense };
  const owners = ownersOf(file), isPlan = (o: Owner) => o.plants.every((i) => !file.plants[i].since), look = (o: Owner) => ({ owner: o, look: lookOf(file.plants[Math.min(...o.plants)]) });

  const sheet = (list: Owner[], planned: boolean) => {
    const { geometry, ranges } = panelsOf(list.map(look), spot), mesh = new THREE.Mesh(keep(geometry), keep(new THREE.ShaderMaterial({ defines: { ...defines, ...(planned && { GHOST: 1 }) }, vertexShader: panelVertex, fragmentShader: panelFragment, uniforms: { ...paint, uShow: planned ? uShow : full }, transparent: planned, side: THREE.DoubleSide })));
    mesh.frustumCulled = false; mesh.renderOrder = planned ? 12 : 10.5; mesh.visible = !planned;
    group.add(mesh);
    return { list, mesh, ranges };
  };
  const built = sheet(owners.filter((o) => !isPlan(o)), false), plans = owners.filter(isPlan), planned = plans.length ? sheet(plans, true) : null, sheets = planned ? [built, planned] : [built];

  // Modules throw a shadow on the roof or the ground below them. The one on a roof is thin, so it only shows up close.
  const real = owners.filter((o) => !isPlan(o)), high = ([a]: [SolarArea, SolarPiece]) => a.mount === "table" || a.mount === "carport", all = real.flatMap((o) => o.pieces);
  const shade = (pieces: [SolarArea, SolarPiece][], order: number, pull: [number, number], end: THREE.IUniform<number>) => {
    if (!pieces.length) return null;
    const mesh = new THREE.Mesh(keep(shadesOf(pieces, spot, ground)), keep(new THREE.ShaderMaterial({ vertexShader: panelShadowVertex, fragmentShader: panelShadowFragment, uniforms: { ...paint, uPull: { value: new THREE.Vector2(...pull) }, uEnd: end }, transparent: true, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp })));
    mesh.frustumCulled = false; mesh.renderOrder = order;
    group.add(mesh);
    return mesh;
  };
  shade(all.filter(high), 6.1, [0.4, 0.004], uniforms.uFar as THREE.IUniform<number>);
  shade(all.filter((p) => !high(p)), 6.2, [0.02, 0.0022], { value: 700 });
  // Grass covers the photo in a solar park, because the photo shows the real tables, from another side and with other shadows.
  const parks = file.areas.filter((a) => a.mount === "table" && a.plants.some((i) => file.plants[i].since));
  if (parks.length) {
    const lawn = new THREE.Mesh(keep(lawnOf(parks, spot, ground)), keep(new THREE.ShaderMaterial({ defines, vertexShader: lawnVertex, fragmentShader: lawnFragment, uniforms: paint, ...HOUSE_GONE })));
    lawn.frustumCulled = false; lawn.renderOrder = 5.5;
    group.add(lawn);
  }
  const post = keep(new THREE.BoxGeometry(0.1, 1, 0.14).translate(0, 0.5, 0)), steel = keep(new THREE.ShaderMaterial({ vertexShader: postVertex, fragmentShader: postFragment, uniforms: paint })), m = new THREE.Matrix4();
  const posts = file.areas.filter((a) => (a.mount === "table" || a.mount === "carport") && file.plants[a.plants[0]].since).map((area) => {
    const all = postsOf(area, spot, ground), mesh = new THREE.InstancedMesh(post, steel, all.length), box = new THREE.Box3();
    all.forEach(({ x, y, z, high }, i) => { mesh.setMatrixAt(i, m.makeScale(...(area.mount === "carport" ? [2, high, 1.6] : [1, high, 1]) as [number, number, number]).setPosition(x, y, z)); box.expandByPoint(new THREE.Vector3(x, y, z)); });
    mesh.computeBoundingSphere(); mesh.renderOrder = 10.4; mesh.visible = false;
    group.add(mesh); trash.push(mesh);
    return { mesh, box };
  });

  // What holds the modules is made square by square, because only the few squares close by show it.
  type Square = { x: number; y: number; z: number; pieces: { area: SolarArea; piece: SolarPiece; look: number }[]; mesh: THREE.Mesh | null };
  const squares = new Map<string, Square>(), alloy = keep(new THREE.ShaderMaterial({ vertexShader: fittingVertex, fragmentShader: fittingFragment, uniforms: paint, side: THREE.DoubleSide }));
  for (const o of real) {
    const frames = new Map<SolarArea, ReturnType<typeof framed>>(), { look: style } = look(o);
    for (const [area, piece] of o.pieces) {
      let place = frames.get(area);
      if (!place) frames.set(area, (place = framed(area, spot)));
      const [a, b, c, d, z, du, dv] = piece, p = place((a + c) / 20, (b + d) / 20, (z + (du + dv) / 2) / 100), [x, south] = [Math.floor(p.x / SQUARE), Math.floor(p.z / SQUARE)], key = `${x},${south}`, there = squares.get(key) ?? { x: (x + 0.5) * SQUARE, y: p.y, z: (south + 0.5) * SQUARE, pieces: [], mesh: null };
      there.pieces.push({ area, piece, look: style });
      squares.set(key, there);
    }
  }
  /** Makes what is close by, one square at a time, and says whether more is waiting. */
  const fit = (eye: THREE.Vector3) => {
    let next: Square | null = null, least = NEAR, waiting = 0;
    for (const s of squares.values()) {
      const far = Math.hypot(Math.max(0, Math.abs(eye.x - s.x) - SQUARE / 2), eye.y - s.y, Math.max(0, Math.abs(eye.z - s.z) - SQUARE / 2));
      if (s.mesh) { if (far > GONE) { s.mesh.removeFromParent(); s.mesh.geometry.dispose(); s.mesh = null; } continue; }
      if (far < NEAR) waiting++;
      if (far < least) { least = far; next = s; }
    }
    if (!next) return false;
    next.mesh = new THREE.Mesh(fittingsOf(next.pieces, spot, ground), alloy);
    next.mesh.geometry.computeBoundingSphere(); next.mesh.renderOrder = 10.4;
    group.add(next.mesh);
    return waiting > 1;
  };

  /** The middle of the modules closest to each plant's spot, and the same as someone who asks about the plant gets it. */
  const samples = file.plants.map(({ at }, i) => {
    const [x, z] = spot(at);
    let near = Infinity, found: [SolarArea, SolarPiece] | null = null;
    for (const { plants, pieces } of owners) if (plants.includes(i)) for (const [area, piece] of pieces) {
      const [a, b, c, d] = piece, p = framed(area, spot)((a + c) / 20, (b + d) / 20, 0), far = Math.hypot(p.x - x, p.z - z);
      if (far < near) { near = far; found = [area, piece]; }
    }
    const { middle, facing } = found ? middleOf(...found, spot) : { middle: new THREE.Vector3(x, ground(x, z), z), facing: 180 };
    return { middle, sample: { at: latLon(middle.x, middle.z), high: middle.y - ground(middle.x, middle.z), facing } satisfies Sample };
  });
  // A plant's dot stands over its spot, a little above the modules there.
  const ABOVE = 8;
  const dots = keep(dotsOf({ dots: file.plants.map((p, i) => { const [x, z] = spot(p.at); return { at: new THREE.Vector3(x, samples[i].middle.y + ABOVE, z), wide: dotOf(p.kw), ...(!p.since && { ink: PLANNED }) }; }), from: [420, 900], dense: uDense, asked: uOn }));
  group.add(dots.points);
  /** Shows as much of the dots over plants that aren't built yet as of their modules. */
  const reveal = () => file.plants.forEach((p, i) => { if (!p.since) dots.reveal(i, uShow.value); });
  reveal();

  let chosen: number | null = null, on = false, wanted = false;
  const toward = (u: { value: number }, to: number, by: number) => { u.value += Math.sign(to - u.value) * Math.min(by, Math.abs(to - u.value)); };
  const facts = (i: number): SolarFacts => ({ ...file.plants[i], sample: samples[i].sample, shared: [...new Set(owners.filter((o) => o.plants.includes(i)).flatMap((o) => o.plants))].filter((j) => j !== i).map((j) => file.plants[j]) });
  const light = () => {
    for (const { list, mesh, ranges } of sheets) {
      const a = mesh.geometry.getAttribute("aLook") as THREE.BufferAttribute;
      list.forEach((o, i) => { for (let k = ranges[i][0]; k < ranges[i][1]; k++) a.setZ(k, chosen !== null && o.plants.includes(chosen) ? 1 : 0); });
      a.needsUpdate = true;
    }
    dots.choose(chosen ?? -1);
  };
  return {
    get chosen() { return chosen === null ? null : file.plants[chosen].id; },
    /** The modules of the chosen one that people mean when they come closer. */
    get middle() { return chosen === null ? null : samples[chosen].middle.clone(); },
    get on() { return on; },
    get planned() { return wanted; },
    choose(id: string | null) { const i = file.plants.findIndex((p) => p.id === id); chosen = i < 0 ? null : i; light(); if (chosen !== null && !file.plants[chosen].since) this.plan(true); wake(); return chosen === null ? null : facts(chosen); },
    /** Makes the plants stand out, with a dot over each one, while people look at them. The chosen one is let go with them. */
    show(next: boolean) { on = next; if (!on && chosen !== null) this.choose(null); if (still) uOn.value = Number(on); wake(); },
    /** Shows or hides the plants that aren't built yet. */
    plan(next: boolean) { wanted = next && Boolean(planned); if (still) { uShow.value = Number(wanted); reveal(); } if (!wanted && chosen !== null && !file.plants[chosen].since) this.choose(null); wake(); },
    all: () => file.plants.map((_, i) => facts(i)),
    step(dt: number, eye: THREE.Vector3) {
      uDense.value = dense();
      toward(uOn, Number(on), dt * 3);
      if (uShow.value !== Number(wanted)) { toward(uShow, Number(wanted), dt * 2.5); reveal(); }
      dots.points.visible = uOn.value > 0.01;
      if (planned) planned.mesh.visible = uShow.value > 0.01;
      for (const { mesh, box } of posts) mesh.visible = box.distanceToPoint(eye) < POSTS_FROM;
      if (fit(eye)) wake();
    },
    /** The plant under a ray, and how far away it is. `slack` is how far beside it still counts, in meters for each meter away. Its dot counts while it shows, at a spot on the screen in pixels. */
    under(ray: THREE.Ray, slack: number, camera: THREE.PerspectiveCamera, [px, py, width, height]: [number, number, number, number]): { id: string; far: number; ground: boolean; /** What its dot stands for, when that is what is there. */ dot?: THREE.Vector3 } | null {
      let best: { id: string; far: number; ground: boolean } | null = null;
      for (const { plants, pieces } of owners) {
        const plant = file.plants[plants.includes(chosen ?? -1) && plants.length > 1 ? plants[(plants.indexOf(chosen!) + 1) % plants.length] : plants[0]];
        if (!plant.since && !wanted) continue;
        for (const [area, [a, b, c, d, z, du, dv]] of pieces) {
          const [x, south] = spot(area.at), t = (area.turn * Math.PI) / 180, co = Math.cos(t), si = Math.sin(t), u0 = a / 10, v0 = b / 10, long = (c - a) / 10, deep = (d - b) / 10, kx = du / 100 / long, ky = dv / 100 / deep;
          // The ray and the plane of the piece, both along u and v.
          const [ou, ov] = [(ray.origin.x - x) * co - (ray.origin.z - south) * si, -(ray.origin.x - x) * si - (ray.origin.z - south) * co], [ru, rv] = [ray.direction.x * co - ray.direction.z * si, -ray.direction.x * si - ray.direction.z * co];
          const far = (z / 100 + kx * (ou - u0) + ky * (ov - v0) - ray.origin.y) / (ray.direction.y - kx * ru - ky * rv), u = ou + ru * far - u0, w = ov + rv * far - v0, more = slack * far + 0.4;
          if (far > 0 && far < (best?.far ?? Infinity) && u > -more && u < long + more && w > -more && w < deep + more) best = { id: plant.id, far, ground: Boolean(plant.ground) };
        }
      }
      if (best) return best;
      const dot = dots.under(camera, [px, py, width, height]);
      return dot && { id: file.plants[dot.i].id, far: dot.far, ground: Boolean(file.plants[dot.i].ground), dot: samples[dot.i].middle.clone() };
    },
    /** For tests: how many triangles its modules have, how many posts there are, and in how many squares close by one sees what holds them. */
    status: () => ({ triangles: sheets.reduce((n, s) => n + s.mesh.geometry.index!.count / 3, 0), posts: posts.reduce((n, p) => n + p.mesh.count, 0), fitted: [...squares.values()].filter((s) => s.mesh).length, on: uOn.value, planned: uShow.value }),
    dispose() { group.removeFromParent(); for (const s of squares.values()) s.mesh?.geometry.dispose(); for (const t of trash) t.dispose(); },
  };
}
