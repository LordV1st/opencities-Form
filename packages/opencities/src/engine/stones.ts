import * as THREE from "three";
import { type Dot, dotsOf, type Hit } from "./dots.ts";
import { type Ground, leanOf } from "./hills.ts";
import { PLATE, platesOf, wornFrom } from "./stone-plates.ts";
import { stoneFragment, stoneVertex } from "./stone-shaders.ts";
import { groundShape, REACH, type StoneGroup } from "./stone-shapes.ts";

/** Memorial stones as a page gives them: the places with their groups, what every stone begins with, and the color of the dots. Someone chooses a place or a stone by its id, so no two may be the same. */
export type Memorials = { begins: string; ink: string; places: { id: string; groups: StoneGroup[] }[] };
export type Stones = ReturnType<typeof stonesOf>;
type Host = {
  list: Memorials; ground: Ground; scene: THREE.Scene; uniforms: Record<string, THREE.IUniform>; defines: Record<string, unknown>; small: boolean; dense: () => number;
  /** From latitude and longitude to meters east and south of the middle of the map. */
  spot: (at: [lat: number, lon: number]) => [x: number, z: number];
  still: boolean; wake: () => void;
};
/** From how far away a group is drawn, and from where it is let go again, in meters from the camera. From farther away a stone is smaller than a pixel. */
const SEEN = 34, GONE = 60;
/** How far the paving lies above the ground of the map, in meters, so that the ground never comes through. */
const ABOVE = 0.03;

/** Small memorial stones in the paving. Each group is drawn stone by stone, with its writing, once someone is close to it. */
export function stonesOf({ list, ground, scene, uniforms, defines, small, dense, spot, still, wake }: Host) {
  const uDense = { value: 1 }, uAsked = { value: still ? 1 : 0 }, ray = new THREE.Ray(), back = new THREE.Matrix4();
  let chosen: string | null = null;

  const groups = list.places.flatMap(({ id, groups }) => groups.map((group) => {
    const [x, z] = spot(group.at), h = (group.facing * Math.PI) / 180, [cos, sin] = [Math.cos(h), Math.sin(h)], [w, d] = (group.reach ?? REACH).map((r) => r / 1000);
    // It leans like the ground under it, and lies above its highest bump.
    const [east, south] = leanOf(ground, x, z, Math.max(w, d)), lean = [east * cos + south * sin, south * cos - east * sin];
    const top = Math.max(...[-1, -0.5, 0, 0.5, 1].flatMap((a) => [-1, -0.5, 0, 0.5, 1].map((b) => ground(x + a * w * cos - b * d * sin, z + a * w * sin + b * d * cos) - lean[0] * a * w - lean[1] * b * d)));
    const right = new THREE.Vector3(cos, lean[0], sin).normalize(), up = new THREE.Vector3().crossVectors(new THREE.Vector3(-sin, lean[1], cos), right).normalize(), toward = new THREE.Vector3().crossVectors(right, up), matrix = new THREE.Matrix4().makeBasis(right, up, toward).setPosition(x, top + ABOVE, z);
    return { id, group, matrix, middle: new THREE.Vector3().setFromMatrixPosition(matrix), paint: null as THREE.ShaderMaterial | null, mesh: null as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null };
  }));
  type Group = (typeof groups)[number];

  const places = list.places.map(({ id }) => { const own = groups.filter((g) => g.id === id); return own.reduce((sum, g) => sum.addScaledVector(g.middle, 1 / own.length), new THREE.Vector3()); });
  /** Everything that someone can choose, by its id: which place it belongs to, its middle, and for a stone its group and its spot there. */
  const known = new Map<string, { place: number; middle: THREE.Vector3; g?: Group; at?: [x: number, y: number] }>(places.map((middle, place) => [list.places[place].id, { place, middle }]));
  for (const g of groups) for (const { id, at } of g.group.stones) known.set(id, { place: known.get(g.id)!.place, middle: new THREE.Vector3(at[0] / 1000, 0, at[1] / 1000).applyMatrix4(g.matrix), g, at });
  const dots = dotsOf({ dots: places.map((at): Dot => ({ at: at.clone().add(new THREE.Vector3(0, 1.2, 0)), wide: 17, planned: false, ink: list.ink })), from: [11, 22], dense: uDense, asked: uAsked, show: { value: 0 } });
  dots.points.visible = true;
  scene.add(dots.points);

  const draw = (g: Group) => {
    const size = small ? 384 : 512, { data, across, side } = platesOf(g.group.stones, list.begins, size), sheet = new THREE.DataTexture(data, side, side, THREE.RedFormat);
    Object.assign(sheet, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, unpackAlignment: 1, anisotropy: 8, needsUpdate: true });
    // The paint stays when people walk on, or the next place would have to translate it for the graphics chip again.
    const paint = g.paint ??= new THREE.ShaderMaterial({
      vertexShader: stoneVertex, fragmentShader: stoneFragment, defines, transparent: true, side: THREE.DoubleSide,
      uniforms: { ...uniforms, uPlates: { value: null }, uGrid: { value: new THREE.Vector2(across, size) }, uTurn: { value: new THREE.Matrix3().setFromMatrix4(g.matrix) }, uBrass: { value: new THREE.Color().setStyle(g.group.brass, THREE.LinearSRGBColorSpace) }, uFrom: { value: wornFrom(g.group.patina) }, uShow: { value: 0 }, uReach: { value: new THREE.Vector2(...(g.group.reach ?? REACH)).divideScalar(1000) }, uMark: { value: new THREE.Vector3() } },
    });
    paint.uniforms.uPlates.value = sheet; paint.uniforms.uShow.value = still ? 1 : 0;
    const mesh = g.mesh = new THREE.Mesh(groundShape(g.group, across), paint);
    mesh.matrixAutoUpdate = false; mesh.matrix.copy(g.matrix); mesh.matrixWorldNeedsUpdate = true; mesh.renderOrder = 6.2;
    scene.add(mesh);
    mark();
  };
  const drop = (g: Group) => { if (!g.mesh) return; const { geometry, material } = g.mesh; g.mesh.removeFromParent(); geometry.dispose(); material.uniforms.uPlates.value.dispose(); g.mesh = null; };
  function mark() {
    const own = chosen ? known.get(chosen) : null;
    for (const g of groups) g.paint?.uniforms.uMark.value.set(...(own?.g === g ? [own.at![0] / 1000, own.at![1] / 1000, 1] as const : [0, 0, 0] as const));
  }

  return {
    get chosen() { return chosen; },
    /** Marks a place or one of its stones, or none. */
    choose(id: string | null) { const what = id === null ? null : known.get(id); chosen = what ? id : null; dots.choose(what?.place ?? -1); mark(); wake(); return chosen; },
    /** The spot of what is chosen: its stone, or the middle of its place. */
    get middle() { return chosen ? known.get(chosen)!.middle.clone() : null; },
    step(dt: number, eye: THREE.Vector3) {
      uDense.value = dense();
      uAsked.value = Math.min(1, uAsked.value + dt * 3);
      let drawn = false;
      for (const g of groups) {
        const far = eye.distanceTo(g.middle);
        if (g.mesh && far > GONE) drop(g);
        // One in each picture, because drawing the letters takes a moment.
        else if (!g.mesh && far < SEEN) { if (drawn) wake(); else { draw(g); drawn = true; } }
        const show = g.mesh?.material.uniforms.uShow;
        if (show && show.value < 1) { show.value = Math.min(1, show.value + (still || !dt ? 1 : dt * 4)); wake(); }
      }
    },
    /** The stone that a ray meets, or passes within `slack` meters per meter of the way, or the place whose dot is at that spot on the screen, in pixels from the top left. */
    under(seen: THREE.Ray, slack: number, camera: THREE.PerspectiveCamera, [px, py, width, height]: [number, number, number, number]): Omit<Hit, "off"> | null {
      const dot = dots.under(camera, [px, py, width, height]);
      if (dot) return { id: list.places[dot.i].id, far: dot.far, dot: places[dot.i] };
      let best: Omit<Hit, "off"> | null = null, near = Infinity;
      for (const g of groups) {
        if (!g.mesh) continue;
        ray.copy(seen).applyMatrix4(back.copy(g.matrix).invert());
        const far = -ray.origin.y / ray.direction.y;
        if (!(far > 0)) continue;
        const x = ray.origin.x + ray.direction.x * far, y = ray.origin.z + ray.direction.z * far;
        for (const { id, at } of g.group.stones) { const off = Math.max(Math.abs(x - at[0] / 1000), Math.abs(y - at[1] / 1000)) - PLATE / 2; if (off < Math.min(near, slack * far)) { near = off; best = { id, far }; } }
      }
      return best;
    },
    /** For pictures and tests: what is drawn right now. */
    status: () => ({ on: dots.points.visible ? uAsked.value : 0, places: list.places.length, stones: groups.reduce((n, g) => n + g.group.stones.length, 0), drawn: groups.filter((g) => g.mesh).map((g) => ({ id: g.id, triangles: g.mesh!.geometry.index!.count / 3, show: g.mesh!.material.uniforms.uShow.value as number })) }),
    dispose() { groups.forEach((g) => { drop(g); g.paint?.dispose(); }); dots.points.removeFromParent(); dots.dispose(); },
  };
}
