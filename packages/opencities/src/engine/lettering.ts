import * as THREE from "three";
import { quad } from "./bus-shapes.ts";

const CELL = [512, 64] as const, COLS = 2;

/** For a material whose lettering has soft edges. The canvas itself stays solid there, so the page never shines through. */
export const SOFT_EDGES = { alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const;

/** For the shader of such a material: how much of a spot a letter covers, with an edge as wide as a pixel. */
export const inked = /* glsl */ `float inked(sampler2D words, vec2 uv) { float a = texture2D(words, uv).a; return clamp((a - 0.5) / max(fwidth(a), 0.02) + 0.5, 0.0, 1.0); }`;

/** Words for things that stand on the map, on one picture. Each has its width for a height of 1, and the font it is drawn in: an ordinary typeface, and never anyone's logo. `part` tells the shader that a piece is lettering. `signs` are drawn instead of written, around the middle of a field 64 high. */
export function letteringOf(words: Record<string, [wide: number, font: string]>, part: number, signs: Record<string, (g: CanvasRenderingContext2D) => void> = {}) {
  const names = Object.keys(words), rows = Math.ceil(names.length / COLS);
  return {
    /** A word that looks toward +z, with its middle at `x` and `y`. `up` turns it, so that it reads from the bottom to the top. Several colors follow each other along it. */
    word(text: string, high: number, x: number, y: number, z: number, color: string | string[], up = false): [g: THREE.BufferGeometry, color: string, part: number][] {
      const i = names.indexOf(text), [wide] = words[text], list = [color].flat(), share = wide / 8, u = (t: number) => ((i % COLS) + 0.5 + (t - 0.5) * share) / COLS, top = 1 - Math.floor(i / COLS) / rows, w = wide * high;
      return list.map((c, k) => {
        const [a, b] = [k / list.length, (k + 1) / list.length], g = quad([(a - 0.5) * w, -high / 2, 0], [(b - 0.5) * w, -high / 2, 0], [(b - 0.5) * w, high / 2, 0], [(a - 0.5) * w, high / 2, 0], [u(a), top - 1 / rows, u(b), top]);
        return [(up ? g.rotateZ(Math.PI / 2) : g).translate(x, y, z), c, part];
      });
    },
    /** All the words on one picture, white on nothing. */
    sheet() {
      const canvas = typeof document === "undefined" ? null : Object.assign(document.createElement("canvas"), { width: COLS * CELL[0], height: rows * CELL[1] }), g = canvas?.getContext("2d");
      if (!canvas || !g) return new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
      g.fillStyle = g.strokeStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "alphabetic";
      names.forEach((text, i) => {
        const [wide, font] = words[text];
        g.save(); g.translate(((i % COLS) + 0.5) * CELL[0], Math.floor(i / COLS) * CELL[1]);
        if (signs[text]) signs[text](g);
        else { g.font = `${font} 52px "Avenir Next", "Segoe UI", Roboto, Arial, sans-serif`; g.scale((wide * CELL[1] - 8) / g.measureText(text).width, 1); g.fillText(text, 0, 49); }
        g.restore();
      });
      const t = new THREE.CanvasTexture(canvas); t.anisotropy = 4;
      return t;
    },
  };
}
