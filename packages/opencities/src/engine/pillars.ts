import * as THREE from "three";
import type { Ground } from "./hills.ts";
import { inlayFragment, inlayVertex, pillarFragment, pillarShadowFragment, pillarShadowVertex, pillarVertex } from "./pillar-shaders.ts";
import { CAPITAL, DEEP, FONT, NOMINAL, pillarShape, wordsOf } from "./pillar-shapes.ts";

/** A plate of colored glass on the front and the back of a pillar, with a few letters at its left end and a few at its right. */
export type Layer = { color: string; name?: string; value?: string };
/** An upright block that says something by its height and its color, such as how warm a year was, and more up close. All sizes are in meters. */
export type Pillar = {
  id: string; at: [lat: number, lon: number]; /** The compass direction in degrees that its front looks at. The back looks the same. */ facing: number; /** How many meters above the ground it stands, for one on a flat roof. */ up?: number;
  /** Less than half a meter leaves no room for the plate with the number. */ tall: number; wide: number; /** Such as "#2171b5". */ color: string;
  /** A whole number that stands on its plate, such as a year. At most four digits. */ number?: number; /** A few letters below the number, such as "7,6 °C". */ text?: string; /** A few more at the foot of its plate, such as "636 mm". */ below?: string;
  /** What to write over it while it is marked. */ name?: string;
  /** Glass plates that share its height, from the bottom to the top, such as the months of a year. All pillars have as many. From far away it only has its own color. */ layers?: Layer[];
  /** Golden studs below the text, one for each thing that they count. There is room for 30. */ dots?: number;
  /** How deep the water is in the glass tube beside it, up to 1.2, such as the rain of a year. Without it there is no tube. */ water?: number;
  /** How thick the snow on its top is. */ snow?: number;
  /** Framed in brass instead of steel, for the few that stand out. */ brass?: boolean;
};
/** A word that lies on the ground, inlaid in brass. `up` is the compass direction in degrees that the top of its letters points to, and `tall` how tall they are, in meters. */
export type Inlay = { text: string; at: [lat: number, lon: number]; up: number; tall: number };
export type Pillars = ReturnType<typeof pillarsOf>;
type Host = {
  list: Pillar[]; inlays?: Inlay[]; ground: Ground; scene: THREE.Scene; uniforms: Record<string, THREE.IUniform>; defines?: Record<string, unknown>;
  /** From latitude and longitude to meters east and south of the middle of the map. */
  spot: (at: [lat: number, lon: number]) => [x: number, z: number];
  still: boolean; wake: () => void;
};

/** How long all of them take to rise and to sink again, in seconds, and which part of that a single one takes. */
const RISE = 3.2, SINK = 0.7, ONE = 0.22;
/** The marked one gets so many times wider than the others, and more so the taller it is, because its layers are taller then and have room for larger letters. Its width as a share of its height, and how far its plate and its frame grow along. */
const MARKED = [1.7, 3], SHARE = 0.15, ALONG = 0.5;
/** How far it steps toward whoever looks at it, in meters, and how long that takes, in seconds. */
const FORWARD = 0.5, STEP = 0.35;

/** How much of a pillar is out of the ground, from 0 to 1, when the whole row has come `far`. They follow each other in the order of the list. */
export const risen = (far: number, i: number, many: number) => { const from = many > 1 ? (i / (many - 1)) * (1 - ONE) : 0; return THREE.MathUtils.smoothstep(far, from, from + ONE); };

/** The digits from 0 to 9 beside each other, white on black. */
function digits() {
  const canvas = typeof document === "undefined" ? null : Object.assign(document.createElement("canvas"), { width: 640, height: 96 }), g = canvas?.getContext("2d");
  if (!canvas || !g) return new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  g.fillRect(0, 0, 640, 96);
  g.fillStyle = "#fff"; g.textAlign = "center"; g.font = '700 96px "Avenir Next", "Segoe UI", Roboto, Arial, sans-serif';
  for (let i = 0; i < 10; i++) g.fillText(String(i), i * 64 + 32, 83, 60);
  return Object.assign(new THREE.CanvasTexture(canvas), { format: THREE.RedFormat, anisotropy: 8 });
}

/** What each pillar has on its layers: a line of colors, and where their words stand on the picture. */
function layersOf(list: Pillar[], { cell }: ReturnType<typeof wordsOf>) {
  const many = Math.max(0, ...list.map((p) => p.layers?.length ?? 0)), color = new THREE.Color(), wide = Math.max(1, many * 2), data = new Float32Array(wide * list.length * 4);
  list.forEach(({ layers = [] }, row) => layers.forEach(({ color: paint, name, value }, i) => { const at = (row * wide + i * 2) * 4; color.setStyle(paint, THREE.LinearSRGBColorSpace).toArray(data, at); data[at + 3] = cell(name, "left"); data[at + 4] = cell(value, "right"); }));
  return { many, texture: Object.assign(new THREE.DataTexture(data, wide, list.length, THREE.RGBAFormat, THREE.FloatType), { needsUpdate: true }) };
}
/** The words on the ground, as pieces that follow its slope. */
function inlaid({ inlays = [], ground, spot, uniforms, defines = {} }: Host, uShown: THREE.IUniform<number>) {
  const words = wordsOf([256, 88]), cells = inlays.map((w) => words.cell(w.text)), { texture, aspect, grid, again } = words.picture(), position: number[] = [], uv: number[] = [], index: number[] = [], [COLS, ROWS] = [8, 3], { x: cols, y: rows } = grid;
  for (const [i, { at, up, tall }] of inlays.entries()) {
    const [x, z] = spot(at), high = tall / (FONT * CAPITAL), wide = high * aspect, a = (up * Math.PI) / 180, cell = cells[i], first = position.length / 3;
    for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) {
      const right = (c / COLS - 0.5) * wide, ahead = (r / ROWS - 0.5) * high, px = x + Math.cos(a) * right + Math.sin(a) * ahead, pz = z + Math.sin(a) * right - Math.cos(a) * ahead;
      position.push(px, ground(px, pz) + 0.03, pz); uv.push(((cell % cols) + c / COLS) / cols, (Math.floor(cell / cols) + 1 - r / ROWS) / rows);
      if (r < ROWS && c < COLS) { const k = first + r * (COLS + 1) + c; index.push(k, k + 1, k + COLS + 2, k, k + COLS + 2, k + COLS + 1); }
    }
  }
  const shape = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(position, 3)).setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)).setIndex(index);
  const mesh = Object.assign(new THREE.Mesh(shape, new THREE.ShaderMaterial({ defines, vertexShader: inlayVertex, fragmentShader: inlayFragment, uniforms: { ...uniforms, uWords: { value: texture }, uShown }, transparent: true, depthWrite: false })), { renderOrder: 6.05, frustumCulled: false });
  return { mesh, again, dispose() { mesh.removeFromParent(); shape.dispose(); mesh.material.dispose(); texture.dispose(); } };
}

/** Pillars in the city, for a page that compares things by their height and color. They rise out of the ground one after another. */
export function pillarsOf(host: Host) {
  const { ground, scene, uniforms, defines = {}, spot, still, wake } = host;
  let { list } = host;
  const many = list.length, number = digits(), color = new THREE.Color();
  const shape = pillarShape(), attribute = (name: string, size: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(many * size), size); shape.setAttribute(name, a); return a; };
  shape.instanceCount = many;
  const seats = attribute("aSeat", 3), turns = attribute("aTurn", 3), sizes = attribute("aSize", 4), colors = attribute("aColor", 3), says = attribute("aSays", 4), more = attribute("aMore", 4);
  // The plinth goes on below the ground, so a slope leaves no gap.
  const feet = list.map(({ at, facing, up = 0 }) => { const [x, z] = spot(at); return { x, z, y: ground(x, z) + up, turn: Math.PI - (facing * Math.PI) / 180 }; });
  feet.forEach(({ turn }, i) => turns.setXY(i, Math.sin(turn), Math.cos(turn)));
  /** Writes down what all of them say, on a new picture, and gives that and their layers. */
  const written = () => {
    const words = wordsOf(), layers = layersOf(list, words);
    list.forEach((p, i) => {
      color.setStyle(p.color, THREE.LinearSRGBColorSpace).toArray(colors.array, i * 3);
      says.setXYZW(i, p.number ?? -1, words.cell(p.text), words.cell(p.below), p.dots ?? 0); more.setXYZW(i, p.water ?? 0, p.snow ?? 0, p.brass ? 1 : 0, i);
    });
    colors.needsUpdate = says.needsUpdate = more.needsUpdate = true;
    return { layers, picture: words.picture() };
  };
  let { layers, picture } = written();
  const lettered = () => ({ uWords: { value: picture.texture }, uGrid: { value: new THREE.Vector3(picture.grid.x, picture.grid.y, picture.aspect) }, uWidest: { value: picture.widest }, uLayers: { value: layers.texture }, uMany: { value: layers.many } });
  const solid = new THREE.ShaderMaterial({ defines, vertexShader: pillarVertex, fragmentShader: pillarFragment, uniforms: { ...uniforms, uDigits: { value: number }, ...lettered() } });
  // The stencil is the one of the other shadows, so ground that lies in two of them isn't darker.
  const dark = new THREE.ShaderMaterial({ vertexShader: pillarShadowVertex, fragmentShader: pillarShadowFragment, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
  // Plain blocks of the same size cast the shadows, and a tap finds them.
  const mesh = new THREE.Mesh(shape, solid), plain = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), blocks = new THREE.InstancedMesh(plain, dark, many), seat = new THREE.Object3D();
  mesh.renderOrder = 11; blocks.renderOrder = 6.1;
  mesh.frustumCulled = blocks.frustumCulled = false;
  const shown = { value: 0 }, floor = host.inlays?.length ? inlaid(host, shown) : null;
  scene.add(mesh, blocks, ...(floor ? [floor.mesh] : []));

  let marked = -1, /** The one that someone tapped. */ chosen: string | null = null, up = true, /** How far the row has come, from 0 to 1. */ far = 0;
  /** Which way the marked one steps: 1 is where its front looks, and -1 the other way. */
  let side = 1;
  /** How far each has stepped that way, from 0 to 1, or to -1 on the other side. */
  const out = list.map(() => 0), outOf = (i: number) => (up ? risen(far, i, many) : far);
  const place = () => {
    list.forEach((p, i) => {
      const ahead = THREE.MathUtils.smoothstep(Math.abs(out[i]), 0, 1), more = (THREE.MathUtils.clamp((p.tall * SHARE) / p.wide, MARKED[0], MARKED[1]) - 1) * ahead, wide = p.wide * (1 + more), plate = (p.wide * (1 + more * ALONG)) / NOMINAL, { x, y, z, turn } = feet[i], to = FORWARD * ahead * Math.sign(out[i]);
      seat.position.set(x + Math.sin(turn) * to, y, z + Math.cos(turn) * to); seat.position.toArray(seats.array, i * 3); sizes.setXYZW(i, wide / NOMINAL, p.tall, outOf(i), ahead); turns.setZ(i, plate);
      seat.rotation.set(0, turn, 0); seat.scale.set(wide, Math.max(0.001, p.tall * outOf(i)), plate * DEEP); seat.updateMatrix();
      blocks.setMatrixAt(i, seat.matrix);
    });
    shown.value = up ? THREE.MathUtils.smoothstep(far, 0, 0.6) : far;
    blocks.instanceMatrix.needsUpdate = seats.needsUpdate = sizes.needsUpdate = turns.needsUpdate = true;
    // A tap asks for it, and it grew.
    blocks.boundingSphere = null;
  };
  /** Moves the marked one toward whoever looks at it, and the others back. It gives false when all are where they belong. */
  const settle = (dt: number, eye?: THREE.Vector3) => {
    const foot = feet[marked], before = eye && foot ? (eye.x - foot.x) * Math.sin(foot.turn) + (eye.z - foot.z) * Math.cos(foot.turn) : 0;
    // Within a meter of its line nothing changes, so it doesn't swing back and forth.
    if (Math.abs(before) > 1) side = Math.sign(before);
    let moved = false; out.forEach((was, i) => { const to = i === marked ? side : 0; if (was === to) return; out[i] = still ? to : was < to ? Math.min(to, was + dt / STEP) : Math.max(to, was - dt / STEP); moved = true; }); return moved;
  };
  place();
  const v = new THREE.Vector3(), mark = (id: string | null) => { marked = list.findIndex((p) => p.id === id); wake(); };
  return {
    /** Where they stand, in the scene's meters. */
    feet,
    get chosen() { return chosen; },
    /** Makes one stand out, or none. */
    mark,
    /** Marks the one that someone tapped, by its id, and gives its id. With null it is let go, but still stands out. */
    choose<T extends string | null>(id: T): T { chosen = id; if (id !== null) mark(id); return id; },
    /** The middle of the chosen one. */
    get middle() { const i = list.findIndex((p) => p.id === chosen); return i < 0 ? null : new THREE.Vector3(feet[i].x, feet[i].y + list[i].tall / 2, feet[i].z); },
    /** What stands over the marked one, and where: right above its top, also while it rises. */
    get title() { const p = up ? list[marked] : undefined; return p?.name ? { name: p.name, at: v.set(feet[marked].x, feet[marked].y + p.tall * outOf(marked) + (p.snow ?? 0) + 0.3, feet[marked].z) } : null; },
    /** Lets the same pillars say something else, such as a new number, without rising again. The one that people chose stays chosen. It gives false, and changes nothing, when the list has others, when one has another place or size, or when they are sinking. */
    say(next: Pillar[]) {
      const stands = (all: Pillar[]) => JSON.stringify(all.map(({ id, at, facing, up, tall, wide }) => [id, at, facing, up, tall, wide]));
      if (!up || stands(next) !== stands(list)) return false;
      if (JSON.stringify(next) === JSON.stringify(list)) return true;
      list = next;
      picture.texture.dispose(); layers.texture.dispose();
      ({ layers, picture } = written());
      Object.assign(solid.uniforms, lettered()); wake();
      return true;
    },
    /** Lets them sink into the ground. */
    sink() { up = false; wake(); },
    /** `eye` is where people look from. It gives false once the last one is gone, and then nothing of this is needed. */
    step(dt: number, eye?: THREE.Vector3) {
      const to = up ? 1 : 0, moved = settle(dt, eye);
      if (far !== to) far = still ? to : up ? Math.min(1, far + dt / RISE) : Math.max(0, far - dt / SINK); else if (!moved) return up || far > 0;
      place(); wake();
      return up || far > 0;
    },
    /** The pillar at a spot on the screen, in pixels from the top left, and how far away it is. One that a tap misses by less than `slack` pixels counts too, unless it hits another. */
    under(px: number, py: number, camera: THREE.PerspectiveCamera, width: number, height: number, slack: number): { id: string; far: number } | null {
      if (!up) return null;
      const caster = new THREE.Raycaster(), per = height / (2 * Math.tan((camera.fov * Math.PI) / 360));
      caster.setFromCamera(new THREE.Vector2((px / width) * 2 - 1, 1 - (py / height) * 2), camera);
      const [hit] = caster.intersectObject(blocks, false);
      if (hit) return { id: list[hit.instanceId!].id, far: hit.distance };
      let close: { id: string; far: number } | null = null, near = 1;
      const seen = (x: number, y: number, z: number) => { v.set(x, y, z).project(camera); return v.z > 1 ? null : [(v.x * 0.5 + 0.5) * width - px, (0.5 - v.y * 0.5) * height - py] as const; };
      list.forEach(({ id, tall, wide }, i) => {
        const { x, y, z } = feet[i], top = seen(x, y + tall, z), foot = seen(x, y, z), away = camera.position.distanceTo(v.set(x, y + tall / 2, z));
        if (!top || !foot) return;
        const dx = foot[0] - top[0], dy = foot[1] - top[1], t = Math.min(1, Math.max(0, -(top[0] * dx + top[1] * dy) / (dx * dx + dy * dy || 1))), off = Math.hypot(top[0] + dx * t, top[1] + dy * t) / ((wide / 2) * (per / away) + slack);
        if (off < near) { near = off; close = { id, far: away }; }
      });
      return close;
    },
    /** For pictures and tests: how far they have risen, and where each stands. */
    status: () => ({ marked: list[marked]?.id ?? null, risen: far, all: list.map(({ id, tall }, i) => ({ id, tall, ...feet[i] })) }),
    /** Draws the words again after the graphics chip lost them, because their canvases are empty by then. */
    again() { picture.again(); floor?.again(); },
    dispose() { mesh.removeFromParent(); blocks.removeFromParent(); for (const it of [blocks, shape, plain, solid, dark, number, picture.texture, layers.texture, floor]) it?.dispose(); },
  };
}
