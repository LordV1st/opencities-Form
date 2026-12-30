// The real sky over a place at night: its stars and constellations with their names, the planets, the moon with the part of it that
// shines, and the space station. The page works out where each of them stands and gives that to `show`. This only draws them, right
// after the sky and as far away as can be, so houses, trees and hills cover them. Loaded only when a page asks for it.
import * as THREE from "three";
import { lineFragment, lineVertex, moonFragment, moonVertex, nameFragment, nameVertex, starFragment, starVertex } from "./firmament-shaders.ts";
import type { Arrow } from "./pane.ts";
import type { skyUniforms } from "./sky.ts";

/** What stays the same for years. Directions count in hundredths of a degree along and beside the sky's equator, as it was in the year 2000. */
export type Chart = {
  /** Where each star is, how bright it is, in tenths of a magnitude, and the place of its color in `COLORS`. */
  stars: [along: number, beside: number, bright: number, color: number][];
  /** Stars that have a name: the name, the constellation and the star's place in the list, the best known first. */
  named: [name: string, figure: string, star: number][];
  /** Constellations with their lines, as pairs of directions one after another, and where the name belongs, or nothing for those without one in the picture. */
  figures: { id: string; name?: string; at?: number[]; lines: number[][] }[];
  /** The address of a picture of the moon's near side, with its north up. */
  face: string;
};
/** Where everything stands at a moment. */
export type Heavens = {
  /** East, north and up at the place, as arrows among the stars of the year 2000. */
  frame: readonly Arrow[];
  /** The way to the moon, and from the moon to the sun and to the north. */
  moon: { at: Arrow; sun: Arrow; pole: Arrow };
  /** Each with a color and with its brightness in magnitudes. */
  planets: { id: string; name: string; color: string; at: Arrow; mag: number }[];
  /** The space station, and whether the sun shines on it, or null while it is below the horizon or nobody knows. */
  station: { at: Arrow; lit: boolean } | null;
  /** The way that it takes over the sky, or null. */
  path?: readonly Arrow[] | null;
};
/** How the sky looks: with lines and `names`, `through` the clouds, and with one thing standing out by its id, which for a star is its name. */
export type Dress = { names: boolean; through: boolean; mark: string | null };
export type Firmament = ReturnType<typeof firmamentOf>;
type Host = {
  chart: Chart; scene: THREE.Scene; sky: ReturnType<typeof skyUniforms>; uniforms: Record<string, THREE.IUniform>; scale: THREE.IUniform<number>;
  /** Pixels of the screen for each pixel of the page. */ dense: () => number; still: boolean; wake: () => void;
};

/** The colors of stars from the hottest to the coolest, a little stronger than people see them. */
const COLORS = ["#9dbcff", "#b4ccff", "#dfe8ff", "#fbf9ff", "#fff0d2", "#ffd2a0", "#ffb184"];
const BLUE = [0.6, 0.72, 1, 0.34], WHITE = [0.95, 0.97, 1], WARM = [1, 0.9, 0.72], PALE = [0.68, 0.79, 1], GOLD = [1, 0.79, 0.3];
/** Half the width of the moon in degrees. It is six times as wide as in the real sky, or a phone would show no more of it than a dot. */
const MOON = 1.6;
/** Names have this many pixels of the page for each line, and their picture is so many pixels wide. */
const LINE = 24, WIDE = 1024;
const RAD = Math.PI / 180;
/** After the sky and before the city. See `sky.renderOrder` in build.ts. */
const ORDER = -9;

/** An arrow as the scene counts it: to the east, up and to the south. */
const into = ([east, north, up]: Arrow, to = new THREE.Vector3()) => to.set(east, up, -north);
const among = (along: number, beside: number) => { const [a, b] = [along, beside].map((v) => (v / 100) * RAD); return [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)]; };

export function firmamentOf({ chart, scene, sky, uniforms, scale, dense, still, wake }: Host) {
  const group = new THREE.Group(), trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(o: T) => { trash.push(o); return o; };
  group.userData.stays = true;
  const uDense = { value: 1 }, uThrough = { value: 0 }, uNames = { value: 0 }, turned = { value: new THREE.Matrix3() }, straight = { value: new THREE.Matrix3() }, shared = { ...uniforms, ...sky, uScale: scale, uDense, uThrough };
  /** Light only adds to the sky. Not being `transparent` puts it among what is drawn first, in the order of `renderOrder`. */
  const paint = (vertexShader: string, fragmentShader: string, own: Record<string, THREE.IUniform>) => keep(new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...shared, ...own }, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
  const add = <T extends THREE.Object3D>(o: T, order: number) => { o.frustumCulled = false; o.renderOrder = ORDER + order; o.userData.stays = true; group.add(o); return o; };

  // ---- Stars, and what moves between them.
  const starry = keep(new THREE.BufferGeometry()), inks = COLORS.map((c) => new THREE.Color(c).toArray());
  starry.setAttribute("position", new THREE.Float32BufferAttribute(chart.stars.flatMap(([a, b]) => among(a, b)), 3));
  starry.setAttribute("aStar", new THREE.Float32BufferAttribute(chart.stars.flatMap(([, , bright, color]) => [...inks[color], bright / 10]), 4));
  starry.setAttribute("aKind", new THREE.Float32BufferAttribute(new Float32Array(chart.stars.length), 1));
  add(new THREE.Points(starry, paint(starVertex, starFragment, { uTurn: turned })), 0.2);
  /** The planets, and the station as the last one. */
  const MOVING = 9, movers = keep(new THREE.BufferGeometry()), moving = ([["position", 3], ["aStar", 4], ["aKind", 1]] as const).map(([name, size]) => { const a = new THREE.BufferAttribute(new Float32Array(MOVING * size), size).setUsage(THREE.DynamicDrawUsage); movers.setAttribute(name, a); return a; });
  add(new THREE.Points(movers, paint(starVertex, starFragment, { uTurn: straight })), 0.4);

  // ---- Lines.
  const ribbons = (lines: { spots: ArrayLike<number>[]; figure: number }[], g: THREE.BufferGeometry) => {
    const from: number[] = [], to: number[] = [], side: number[] = [], figure: number[] = [], index: number[] = [];
    for (const line of lines) for (let i = 1; i < line.spots.length; i++) {
      const first = figure.length;
      for (const [end, across] of [[0, -1], [1, -1], [1, 1], [0, 1]]) { from.push(...Array.from(line.spots[i - 1])); to.push(...Array.from(line.spots[i])); side.push(end, across); figure.push(line.figure); }
      index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
    g.setIndex(index);
    for (const [name, list, size] of [["position", from, 3], ["aEnd", to, 3], ["aSide", side, 2], ["aFigure", figure, 1]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
    return g;
  };
  const pairs = (line: number[]) => Array.from({ length: line.length / 2 }, (_, i) => among(line[i * 2], line[i * 2 + 1])), uMark = { value: new THREE.Vector2(-1, 0) };
  add(new THREE.Mesh(ribbons(chart.figures.flatMap(({ lines }, figure) => lines.map((line) => ({ spots: pairs(line), figure }))), keep(new THREE.BufferGeometry())), paint(lineVertex, lineFragment, { uTurn: turned, uInk: { value: new THREE.Vector4(...BLUE) }, uMark, uApart: { value: 0.014 }, uShow: uNames })), 0.1);
  const track = keep(new THREE.BufferGeometry()), way = add(new THREE.Mesh(track, paint(lineVertex, lineFragment, { uTurn: straight, uInk: { value: new THREE.Vector4(1, 0.96, 0.86, 0.6) }, uMark: { value: new THREE.Vector2(-9, 0) }, uApart: { value: 0 }, uShow: { value: 1 }, uNight: { value: 1 } })), 0.3);
  way.visible = false;
  let drawn: Heavens["path"] = null;

  // ---- The moon.
  const uAt = { value: new THREE.Vector3(0, -1, 0) }, uRight = { value: new THREE.Vector3() }, uHigher = { value: new THREE.Vector3() }, uShines = { value: new THREE.Vector3() }, face = keep(new THREE.Texture());
  const moon = add(new THREE.Mesh(keep(new THREE.PlaneGeometry(2.1, 2.1)), paint(moonVertex, moonFragment, { uAt, uRight, uHigher, uShines, uHalf: { value: Math.tan(MOON * RAD) }, uFace: { value: face } })), 0.5);
  moon.visible = false;
  let gone = false;
  new THREE.ImageLoader().load(chart.face, (image) => { if (gone) return; Object.assign(face, { image, minFilter: THREE.LinearFilter, generateMipmaps: false, needsUpdate: true }); moon.visible = true; wake(); }, undefined, () => { /* The rest of the sky works without it. */ });

  // ---- Names. All of them are in one picture, and each has a row that says where it is right now.
  type Name = { id: string; text: string; at: THREE.Vector3; /** A star or the middle of a constellation, which turn with the sky. */ from?: number[]; ink: number[]; size: number; weight: number; wide: number; /** How far it stands from its thing: 0 for right on it, and otherwise the pixels to its left edge. */ beside: number; below: number; /** From how high up it shows. */ least: number; always: boolean; much: number };
  const nameOf = (id: string, text: string, more: Partial<Name>): Name => ({ id, text, at: new THREE.Vector3(0, -1, 0), ink: WHITE, size: 13, weight: 600, wide: 0, beside: 9, below: 0, least: 0.05, always: false, much: 0, ...more });
  let names: Name[] = [];
  const picture = keep(new THREE.CanvasTexture(document.createElement("canvas"))), rows = keep(new THREE.InstancedBufferGeometry()), lettered = add(new THREE.Mesh(rows, paint(nameVertex, nameFragment, { uNames: { value: picture } })), 0.6);
  Object.assign(picture, { generateMipmaps: false, minFilter: THREE.LinearFilter });
  rows.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3)).setIndex([0, 1, 2, 0, 2, 3]);
  let row: Record<"aAt" | "aCut" | "aBox" | "aInk", THREE.InstancedBufferAttribute>;
  /** Writes the names into the picture. The first ones win where there isn't room for all. */
  const write = (planets: Heavens["planets"]) => {
    names = [
      nameOf("mond", "Mond", { size: 14, weight: 700, beside: 0, below: 30, always: true }), nameOf("iss", "ISS", { size: 14, weight: 700, beside: 13, always: true }),
      ...planets.map(({ id, name }) => nameOf(id, name, { ink: WARM, size: 14 })),
      ...chart.figures.flatMap(({ id, name, at }) => (name && at ? [nameOf(id, name, { from: among(at[0], at[1]), ink: PALE, size: 12, beside: 0, least: 0.1 })] : [])),
      ...chart.named.map(([name, , star]) => nameOf(name, name, { from: among(chart.stars[star][0], chart.stars[star][1]), size: 12.5, weight: 500, least: 0.08 })),
    ];
    const canvas = picture.image as HTMLCanvasElement, g = canvas.getContext("2d")!, fine = 2, tall = LINE * fine, PAD = 5, font = (n: Name) => { g.font = `${n.weight} ${n.size * fine}px "Avenir Next", "Segoe UI", system-ui, sans-serif`; };
    const cut: number[] = [], spots: [x: number, y: number][] = [];
    let x = 0, y = 0;
    for (const n of names) { font(n); n.wide = Math.ceil(g.measureText(n.text).width / fine) + 2 * PAD; if (x + n.wide * fine > WIDE) { x = 0; y += tall; } spots.push([x, y]); x += n.wide * fine; }
    canvas.width = WIDE; canvas.height = y + tall;
    g.fillStyle = "#000"; g.fillRect(0, 0, canvas.width, canvas.height);
    g.textBaseline = "middle"; g.lineJoin = "round"; g.globalCompositeOperation = "lighter";
    names.forEach((n, i) => {
      const [left, top] = spots[i];
      font(n);
      for (const wide of [7, 4]) { g.strokeStyle = "#009000"; g.lineWidth = wide; g.strokeText(n.text, left + PAD * fine, top + tall / 2); }
      g.fillStyle = "#ff0000"; g.fillText(n.text, left + PAD * fine, top + tall / 2);
      cut.push(left / WIDE, 1 - (top + tall) / canvas.height, (left + n.wide * fine) / WIDE, 1 - top / canvas.height);
    });
    picture.needsUpdate = true;
    const many = (size: number, list: number[] = Array(names.length * size).fill(0)) => new THREE.InstancedBufferAttribute(new Float32Array(list), size).setUsage(THREE.DynamicDrawUsage);
    row = { aAt: many(3), aCut: many(4, cut), aBox: many(4), aInk: many(4) };
    for (const [name, attribute] of Object.entries(row)) rows.setAttribute(name, attribute);
    rows.instanceCount = names.length;
  };

  let dress: Dress = { names: false, through: false, mark: null }, now: Heavens | null = null, marked = -1;
  const seen = new THREE.Vector3(), view = new THREE.Matrix3(), turn = new THREE.Matrix3();
  /** Finds room for the names on the picture, and lets them come and go. */
  const settle = (dt: number, camera: THREE.PerspectiveCamera) => {
    view.setFromMatrix4(camera.matrixWorldInverse);
    const e = camera.projectionMatrix.elements, all = (2 * scale.value) / uDense.value, half = [all / e[0] / 2, all / e[5] / 2], taken: number[][] = [], night = uniforms.uNight.value > 0.6, by = still ? 1 : Math.min(1, dt * 5), order = names.map((_, i) => i);
    // Whatever someone aims at has its name, even where another one would be in the way.
    if (dress.mark) order.sort((a, b) => Number(names[b].id === dress.mark) - Number(names[a].id === dress.mark));
    let moves = false;
    for (const i of order) {
      const n = names[i], aimed = n.id === dress.mark;
      seen.copy(n.at).applyMatrix3(view);
      const x = (seen.x / -seen.z) * e[0] * half[0], y = (seen.y / -seen.z) * e[5] * half[1], left = x + (n.beside || -n.wide / 2), low = y - n.below - LINE / 2;
      let shows = dress.names && seen.z < 0 && n.at.y > n.least && (night || n.always) && Math.abs(x) < half[0] + 60 && Math.abs(y) < half[1] + 30;
      if (shows) {
        const box = [left, low + 4, left + n.wide, low + LINE - 4];
        if (!aimed && taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1])) shows = false; else taken.push(box);
      }
      const much = Math.max(0, Math.min(1, n.much + (shows ? by : -by)));
      if (much !== n.much) moves = true;
      n.much = much;
      row.aAt.setXYZ(i, n.at.x, n.at.y, n.at.z);
      row.aBox.setXYZW(i, left - x, low - y, n.wide, LINE);
      const [r, g, b] = aimed ? GOLD : n.ink;
      row.aInk.setXYZW(i, r, g, b, much * (aimed || n.always ? 1 : 0.86));
    }
    for (const name of ["aAt", "aBox", "aInk"] as const) row[name].needsUpdate = true;
    return moves;
  };
  scene.add(group);

  return {
    /** Puts everything where it stands at a moment. */
    show(next: Heavens) {
      if (!names.length) write(next.planets);
      now = next;
      const [east, north, up] = next.frame;
      turned.value.set(east[0], east[1], east[2], up[0], up[1], up[2], -north[0], -north[1], -north[2]);
      // The band of the Milky Way lies among the stars, so it asks the other way around.
      sky.uEquator.value.copy(turn.copy(turned.value).transpose());
      sky.uReal.value = 1;
      const [spots, stars, kinds] = moving, put = (i: number, at: Arrow, color: readonly number[], mag: number, kind: number) => { const v = into(at, seen); spots.setXYZ(i, v.x, v.y, v.z); stars.setXYZW(i, color[0], color[1], color[2], mag); kinds.setX(i, kind); };
      next.planets.slice(0, MOVING - 1).forEach(({ at, color, mag }, i) => put(i, at, new THREE.Color(color).toArray(), mag, 1));
      const count = Math.min(MOVING - 1, next.planets.length), { station } = next;
      if (station) put(count, station.at, station.lit ? WHITE : [1, 0.62, 0.5], -4, station.lit ? 2 : 3);
      movers.setDrawRange(0, count + (station ? 1 : 0));
      for (const a of moving) a.needsUpdate = true;
      // The moon's own north is up on its picture, and its right side is on the right for whoever looks at it.
      const at = into(next.moon.at, uAt.value), higher = into(next.moon.pole, uHigher.value).addScaledVector(at, -uHigher.value.dot(at)).normalize(), right = uRight.value.crossVectors(at, higher), sun = into(next.moon.sun, seen);
      uShines.value.set(sun.dot(right), sun.dot(higher), -sun.dot(at));
      for (const n of names) {
        if (n.from) n.at.fromArray(n.from).applyMatrix3(turned.value);
        else if (n.id === "mond") n.at.copy(at);
        else { const thing = n.id === "iss" ? station : next.planets.find((p) => p.id === n.id); if (thing) into(thing.at, n.at); else n.at.set(0, -1, 0); }
      }
      const path = next.path ?? null;
      if (path !== drawn) {
        drawn = path; way.visible = Boolean(path);
        // Every second piece, so that nobody takes it for something in the sky.
        if (path) { track.dispose(); ribbons(path.slice(1).flatMap((to, i) => (i % 2 ? [] : [{ spots: [into(path[i]).toArray(), into(to).toArray()], figure: 0 }])), track); }
      }
      wake();
    },
    dress(next: Partial<Dress>) { dress = { ...dress, ...next }; wake(); },
    /** Makes the next picture ready. It says whether something still changes. */
    step(dt: number, camera: THREE.PerspectiveCamera) {
      if (!now) return false;
      uDense.value = dense();
      const by = still ? 1 : Math.min(1, dt * 4), figure = dress.mark === null ? -1 : chart.figures.findIndex(({ id }) => id === dress.mark), toward = (u: THREE.IUniform<number>, to: number) => { const was = u.value; u.value += Math.sign(to - was) * Math.min(by, Math.abs(to - was)); return u.value !== was; };
      // The last one fades before the next one lights up.
      const strong = { value: uMark.value.y }, lights = toward(strong, marked === figure && figure >= 0 ? 1 : 0);
      if (marked !== figure && strong.value === 0) marked = figure;
      uMark.value.set(marked, strong.value);
      return [toward(uThrough, dress.through ? 1 : 0), toward(uNames, dress.names ? 1 : 0), lights || marked !== figure, settle(dt, camera)].some(Boolean);
    },
    /** For tests and pictures: which names are on the picture right now. */
    status: () => ({ names: names.filter((n) => n.much > 0.5).map((n) => n.text), marked: dress.mark, station: now?.station ?? null }),
    dispose() { gone = true; group.removeFromParent(); for (const o of trash) o.dispose(); sky.uReal.value = 0; wake(); },
  };
}
