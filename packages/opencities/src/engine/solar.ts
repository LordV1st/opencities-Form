import * as THREE from "three";
import type { Ground } from "./hills.ts";
import { dotFragment, dotVertex, panelFragment, panelShadowFragment, panelShadowVertex, panelVertex, postFragment, postVertex } from "./solar-shaders.ts";
import { lookOf, type Owner, ownersOf, panelsOf, postsOf, type SolarFile, type SolarPlant } from "./solar-shapes.ts";

export type { SolarFile, SolarPlant } from "./solar-shapes.ts";
/** A plant that someone asks about, with the others whose modules lie in the same field. */
export type SolarFacts = SolarPlant & { shared: SolarPlant[] };
export type Solar = ReturnType<typeof solarOf>;
type Host = {
  file: SolarFile; ground: Ground; scene: THREE.Scene; defines: Record<string, number>; uniforms: Record<string, THREE.IUniform>; dense: () => number;
  /** From latitude and longitude to meters east and south of the middle of the map. */
  spot: (at: [lat: number, lon: number]) => [x: number, z: number];
  still: boolean; wake: () => void;
};
/** From this far away, nobody sees the posts under the tables of a solar park. */
const POSTS_FROM = 600;
/** How wide the dot of a plant is on the screen, in pixels. */
const dotOf = (kw: number) => Math.min(26, 9 + Math.sqrt(kw) * 0.26);

/** The solar plants of a place: their modules on roofs and in fields, each where the aerial photo shows it. */
export function solarOf({ file, ground, scene, defines, uniforms, dense, spot, still, wake }: Host) {
  const group = new THREE.Group(), trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(t: T) => { trash.push(t); return t; };
  scene.add(group);
  const uOn = { value: 0 }, uDense = { value: 1 }, uShow = { value: 0 }, full = { value: 1 }, paint = { ...uniforms, uOn, uDense };
  const owners = ownersOf(file), isPlan = (o: Owner) => o.plants.every((i) => !file.plants[i].since), look = (o: Owner) => ({ owner: o, look: lookOf(file.plants[Math.min(...o.plants)]) });

  const sheet = (list: Owner[], planned: boolean) => {
    const { geometry, ranges } = panelsOf(list.map(look), spot, null), mesh = new THREE.Mesh(keep(geometry), keep(new THREE.ShaderMaterial({ defines: { ...defines, ...(planned && { GHOST: 1 }) }, vertexShader: panelVertex, fragmentShader: panelFragment, uniforms: { ...paint, uShow: planned ? uShow : full }, transparent: planned, side: THREE.DoubleSide })));
    mesh.frustumCulled = false; mesh.renderOrder = planned ? 12 : 10.5; mesh.visible = !planned;
    group.add(mesh);
    return { list, mesh, ranges };
  };
  const built = sheet(owners.filter((o) => !isPlan(o)), false), plans = owners.filter(isPlan), planned = plans.length ? sheet(plans, true) : null, sheets = planned ? [built, planned] : [built];

  // Tables in a field stand on posts and throw a shadow.
  const raised = owners.filter((o) => !isPlan(o)).flatMap((o) => { const pieces = o.pieces.filter(([a]) => a.mount === "table" || a.mount === "carport"); return pieces.length ? [{ ...o, pieces }] : []; });
  if (raised.length) {
    const shadow = new THREE.Mesh(keep(panelsOf(raised.map(look), spot, ground).geometry), keep(new THREE.ShaderMaterial({ vertexShader: panelShadowVertex, fragmentShader: panelShadowFragment, uniforms: paint, transparent: true, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp })));
    shadow.frustumCulled = false; shadow.renderOrder = 6.1;
    group.add(shadow);
  }
  const post = keep(new THREE.BoxGeometry(0.12, 1, 0.12).translate(0, 0.5, 0)), steel = keep(new THREE.ShaderMaterial({ vertexShader: postVertex, fragmentShader: postFragment, uniforms: paint })), m = new THREE.Matrix4();
  const posts = file.areas.filter((a) => (a.mount === "table" || a.mount === "carport") && file.plants[a.plants[0]].since).map((area) => {
    const all = postsOf(area, spot, ground), mesh = new THREE.InstancedMesh(post, steel, all.length), box = new THREE.Box3();
    all.forEach(({ x, y, z, high }, i) => { mesh.setMatrixAt(i, m.makeScale(1, high, 1).setPosition(x, y, z)); box.expandByPoint(new THREE.Vector3(x, y, z)); });
    mesh.computeBoundingSphere(); mesh.renderOrder = 10.4; mesh.visible = false;
    group.add(mesh); trash.push(mesh);
    return { mesh, box };
  });

  // A plant's dot stands over its spot, a little above the roof.
  const spots = file.plants.map((p) => { const [x, z] = spot(p.at); return new THREE.Vector3(x, ground(x, z) + 12, z); }), dots = keep(new THREE.BufferGeometry().setFromPoints(spots));
  const mark = new THREE.BufferAttribute(new Float32Array(file.plants.flatMap((p) => [dotOf(p.kw), 0, p.since ? 0 : 1])), 3);
  dots.setAttribute("aDot", mark);
  const points = new THREE.Points(dots, keep(new THREE.ShaderMaterial({ vertexShader: dotVertex, fragmentShader: dotFragment, uniforms: { ...paint, uShow }, transparent: true, depthWrite: false })));
  points.frustumCulled = false; points.renderOrder = 22; points.visible = false;
  group.add(points);

  let chosen: number | null = null, on = false, wanted = false;
  const v = new THREE.Vector3(), near = new THREE.Vector3(), toward = (u: { value: number }, to: number, by: number) => { u.value += Math.sign(to - u.value) * Math.min(by, Math.abs(to - u.value)); };
  const facts = (i: number): SolarFacts => ({ ...file.plants[i], shared: [...new Set(owners.filter((o) => o.plants.includes(i)).flatMap((o) => o.plants))].filter((j) => j !== i).map((j) => file.plants[j]) });
  const light = () => {
    for (const { list, mesh, ranges } of sheets) {
      const a = mesh.geometry.getAttribute("aLook") as THREE.BufferAttribute;
      list.forEach((o, i) => { for (let k = ranges[i][0]; k < ranges[i][1]; k++) a.setZ(k, chosen !== null && o.plants.includes(chosen) ? 1 : 0); });
      a.needsUpdate = true;
    }
    file.plants.forEach((_, i) => mark.setY(i, i === chosen ? 1 : 0));
    mark.needsUpdate = true;
  };
  return {
    get chosen() { return chosen === null ? null : file.plants[chosen].id; },
    get on() { return on; },
    get planned() { return wanted; },
    choose(id: string | null) { const i = file.plants.findIndex((p) => p.id === id); chosen = i < 0 ? null : i; light(); if (chosen !== null && !file.plants[chosen].since) this.plan(true); wake(); return chosen === null ? null : facts(chosen); },
    /** Makes the plants stand out, with a dot over each one, while people look at them. */
    show(next: boolean) { on = next; if (still) uOn.value = Number(on); wake(); },
    /** Shows or hides the plants that aren't built yet. */
    plan(next: boolean) { wanted = next && Boolean(planned); if (still) uShow.value = Number(wanted); if (!wanted && chosen !== null && !file.plants[chosen].since) this.choose(null); wake(); },
    all: () => file.plants.map((_, i) => facts(i)),
    step(dt: number, eye: THREE.Vector3) {
      uDense.value = dense();
      toward(uOn, Number(on), dt * 3); toward(uShow, Number(wanted), dt * 2.5);
      points.visible = uOn.value > 0.01;
      if (planned) planned.mesh.visible = uShow.value > 0.01;
      for (const { mesh, box } of posts) mesh.visible = box.distanceToPoint(eye) < POSTS_FROM;
    },
    /** The plant under a ray, and how far away it is. `slack` is how far beside it still counts, in meters for each meter away. Its dot counts while it shows, at a spot on the screen in pixels. */
    under(ray: THREE.Ray, slack: number, camera: THREE.PerspectiveCamera, [px, py, width, height]: [number, number, number, number]): { id: string; far: number; ground: boolean; dot?: true } | null {
      let best: { id: string; far: number; ground: boolean; dot?: true } | null = null;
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
      if (best || uOn.value < 0.5) return best;
      let least = Infinity;
      spots.forEach((s, i) => {
        const p = file.plants[i], far = near.copy(s).distanceTo(camera.position);
        if (far < 600 || (!p.since && !wanted)) return;
        v.copy(s).project(camera);
        if (v.z > 1) return;
        const off = Math.hypot((v.x * 0.5 + 0.5) * width - px, (0.5 - v.y * 0.5) * height - py) - dotOf(p.kw) / 2;
        if (off < 6 && off < least) { least = off; best = { id: p.id, far, ground: Boolean(p.ground), dot: true }; }
      });
      return best;
    },
    /** For tests: how many triangles its modules have, and where its dots are. */
    status: () => ({ triangles: sheets.reduce((n, s) => n + s.mesh.geometry.index!.count / 3, 0), posts: posts.reduce((n, p) => n + p.mesh.count, 0), on: uOn.value, planned: uShow.value }),
    dispose() { group.removeFromParent(); for (const t of trash) t.dispose(); },
  };
}
