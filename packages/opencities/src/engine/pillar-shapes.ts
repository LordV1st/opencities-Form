// The shape of a pillar, for a pillar that is NOMINAL wide. Works without a browser, so it can be tested.
import * as THREE from "three";

/** What the shader paints each piece as. */
export const PART = { stone: 0, body: 1, metal: 2, glass: 3, snow: 4 } as const;
/** How wide a pillar is before `wide` makes it larger or smaller, and how deep, in meters. */
export const NOMINAL = 0.27, DEEP = 0.2;
/** From below: the plinth ends, then come the plate with the number, and the layers. The lid begins this far below the top. */
export const PLINTH = 0.08, PLATE = [0.1, 0.45] as const, LID = 0.065;
/** The glass tube beside a pillar: its middle, its radius, and how high it stands. It keeps its height, so that people can read the water in meters. */
export const TUBE = { x: 0.171, r: 0.017, from: 0.05, to: 1.28 };
/** How far the snow draws in toward its top. */
const ROUND = 0.092;

/** One level of a piece: how far it draws in, how high it is, and whether that counts from the ground or from the top of the pillar. */
type Ring = [inset: number, y: number, up?: 0 | 1];

/** Everything one pillar is made of. `aUp` is 1 for what counts from the top, `aPart` says what a corner belongs to, and `aTrue` is 1 for what keeps its height when the pillar is wider. */
export function pillarShape() {
  const position: number[] = [], normal: number[] = [], up: number[] = [], part: number[] = [], real: number[] = [], index: number[] = [];
  const corner = (p: number[], n: number[], u: number, kind: number, keeps: number) => { position.push(...p); normal.push(...n); up.push(u); part.push(kind); real.push(keeps); return up.length - 1; };
  /** A block with slanted edges, from ring to ring, with a lid on the last one. Around `x`. `soft` rounds it, as snow is. */
  const block = (wide: number, deep: number, cut: number, rings: Ring[], kind: number, { x = 0, keeps = 0, soft = false } = {}) => {
    const around = (inset: number) => { const a = wide / 2 - inset, b = deep / 2 - inset, c = Math.min(cut, a, b); return [[a - c, b], [a, b - c], [a, c - b], [a - c, -b], [c - a, -b], [-a, c - b], [-a, b - c], [c - a, b]]; };
    const s = Math.SQRT1_2, sides = [[s, s], [1, 0], [s, -s], [0, -1], [-s, -s], [-1, 0], [-s, s], [0, 1]];
    rings.slice(1).forEach(([inset, y, u = 0], i) => {
      const [before, low, was = 0] = rings[i], a = around(before), b = around(inset), rise = u === was ? y - low : 1, long = Math.hypot(rise, inset - before) || 1;
      sides.forEach(([nx, nz], k) => {
        const j = (k + 1) % 8, lean = (inset - before) / long, flat = rise / long;
        // Snow is round: there each corner looks the way it would on a flat dome.
        const look = (at: number, from: number[]) => { if (!soft) return [nx * flat, lean, nz * flat]; const far = Math.hypot(from[0], from[1]) || 1, h = Math.sqrt(Math.max(0, 1 - at * at)); return [(from[0] / far) * h / ROUND, at, (from[1] / far) * h / ROUND]; };
        const at = [corner([a[k][0] + x, low, a[k][1]], look(low, a[k]), was, kind, keeps), corner([a[j][0] + x, low, a[j][1]], look(low, a[j]), was, kind, keeps), corner([b[j][0] + x, y, b[j][1]], look(y, b[j]), u, kind, keeps), corner([b[k][0] + x, y, b[k][1]], look(y, b[k]), u, kind, keeps)];
        index.push(at[0], at[1], at[2], at[0], at[2], at[3]);
      });
    });
    const [inset, y, u = 0] = rings.at(-1)!, top = around(inset).map(([a, b]) => corner([a + x, y, b], [0, 1, 0], u, kind, keeps));
    for (let k = 1; k < 7; k++) index.push(top[0], top[k], top[k + 1]);
  };
  const pipe = (r: number, from: number, to: number, kind: number, many = 10) => {
    const { x } = TUBE, first = up.length;
    for (let i = 0; i <= many; i++) { const a = (i / many) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); for (const y of [from, to]) corner([x + c * r, y, s * r], [c, 0, s], 0, kind, 1); }
    for (let i = 0; i < many; i++) { const k = first + i * 2; index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
    const top = Array.from({ length: many }, (_, i) => { const a = -(i / many) * Math.PI * 2; return corner([x + Math.cos(a) * r, to, Math.sin(a) * r], [0, 1, 0], 0, kind, 1); });
    for (let i = 1; i < many - 1; i++) index.push(top[0], top[i], top[i + 1]);
  };
  block(NOMINAL + 0.05, DEEP + 0.05, 0.02, [[0, -0.3], [0, PLINTH - 0.012], [0.012, PLINTH]], PART.stone);
  block(NOMINAL, DEEP, 0.012, [[0, PLINTH], [0, -LID, 1]], PART.body);
  block(NOMINAL + 0.018, DEEP + 0.018, 0.016, [[0.008, -LID, 1], [0, 0.008 - LID, 1], [0, -0.01, 1], [0.01, 0, 1]], PART.metal);
  block(NOMINAL, DEEP, 0.03, [0, 0.2, 0.4, 0.6, 0.8, 1].map((t): Ring => [(1 - Math.cos(t * Math.PI / 2)) * ROUND, Math.sin(t * Math.PI / 2), 1]), PART.snow, { soft: true });
  pipe(TUBE.r, TUBE.from, TUBE.to, PART.glass);
  for (const [from, to] of [[TUBE.from - 0.02, TUBE.from + 0.02], [TUBE.to - 0.025, TUBE.to + 0.012]]) pipe(TUBE.r + 0.005, from, to, PART.metal);
  for (const y of [0.4, 1]) block(0.05, 0.014, 0.003, [[0, y], [0, y + 0.014]], PART.metal, { x: NOMINAL / 2 + 0.02, keeps: 1 });
  const shape = new THREE.InstancedBufferGeometry(), give = (name: string, list: number[], size: number) => shape.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  give("position", position, 3); give("normal", normal, 3); give("aUp", up, 1); give("aPart", part, 1); give("aTrue", real, 1);
  return shape.setIndex(index);
}

/** How a word lies in its cell: the size of its font and the line that it stands on, counted from below, as shares of the cell, and how tall a capital letter is, as a share of the font. */
export const FONT = 0.8, LINE = 0.22, CAPITAL = 0.72;
/** Words on one picture, white on black, each in a cell of its own. `cell` gives a word its cell, or -1 for no word, and says at which end of it the word stands. `picture` draws all of them once every word is known, and says how wide the widest one at the left and at the right end is, for a font of 1. `wide` and `high` are the size of a cell in pixels. */
export function wordsOf([wide, high] = [160, 55]) {
  const all: { word: string; side: CanvasTextAlign }[] = [], spot = new Map<string, number>();
  return {
    cell(word?: string, side: CanvasTextAlign = "center") { if (!word) return -1; const key = `${side} ${word}`; if (!spot.has(key)) spot.set(key, all.push({ word, side }) - 1); return spot.get(key)!; },
    picture() {
      // About as wide as tall, because phones can't take a very tall one.
      const cols = Math.max(1, Math.ceil(Math.sqrt((all.length * high) / wide))), rows = Math.max(1, Math.ceil(all.length / cols)), made = { grid: new THREE.Vector2(cols, rows), aspect: wide / high, widest: new THREE.Vector2() }, font = high * FONT;
      const canvas = typeof document === "undefined" ? null : document.createElement("canvas"), g = canvas?.getContext("2d");
      if (!canvas || !g) return { ...made, texture: Object.assign(new THREE.DataTexture(new Uint8Array([0]), 1, 1, THREE.RedFormat), { needsUpdate: true }), again() {} };
      const draw = () => {
        Object.assign(canvas, { width: cols * wide, height: rows * high });
        g.fillRect(0, 0, canvas.width, canvas.height); g.fillStyle = "#fff"; g.font = `650 ${font}px "Avenir Next", "Segoe UI", Roboto, Arial, sans-serif`;
        all.forEach(({ word, side }, i) => { g.textAlign = side; g.fillText(word, (i % cols) * wide + (side === "left" ? 3 : side === "right" ? wide - 3 : wide / 2), Math.floor(i / cols) * high + high * (1 - LINE), wide - 6); });
      };
      draw();
      const most = (end: CanvasTextAlign) => Math.min(wide - 6, Math.max(0, ...all.filter(({ side }) => side === end).map(({ word }) => g.measureText(word).width))) / font;
      made.widest.set(most("left"), most("right"));
      // One number for each spot is enough. The graphics chip has a copy of its own, so the canvas lets go of its pixels.
      const texture = Object.assign(new THREE.CanvasTexture(canvas), { format: THREE.RedFormat, flipY: false, anisotropy: 8, onUpdate: () => { canvas.width = canvas.height = 0; } });
      return { ...made, texture, /** Draws the words once more, after the graphics chip lost its copy. */ again() { draw(); texture.needsUpdate = true; } };
    },
  };
}
