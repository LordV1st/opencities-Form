// A photo of the city, sharper than the screen. It is drawn in tiles on the canvas that is there already, one after the other, and put
// together on a flat one. So it needs no larger buffer on the graphics chip, which phones have no room for.
import type * as THREE from "three";

/** A part of the view, in pixels of the page from its top left corner. */
export interface Cutout { x: number; y: number; width: number; height: number }

/** As many pixels as a 4K screen has, unless a page asks for something else. Phones stop at 16 million in one canvas. */
export const PIXELS = 3840 * 2160;
/** How far each tile reaches past what is kept of it, in its own pixels. Lights and dots are single points, which vanish together with their middle. A light is up to 260 of these pixels wide, and a dot up to 48 of the page's. */
export const edgeOf = (scale: number) => Math.ceil(Math.max(131, 24 * scale));

/** How large a photo of a part gets, and how many of its pixels stand for one of the page's. */
export const sizeOf = ({ width, height }: Cutout, pixels = PIXELS) => { const scale = Math.sqrt(pixels / (width * height)); return { scale, width: Math.round(width * scale), height: Math.round(height * scale) }; };

/** Cuts one side of a photo into tiles: where each begins, and which piece of it is kept, from its own first pixel on. The pieces meet without a gap and without covering each other. */
export function tilesOf(size: number, tile: number, edge: number): { at: number; from: number; size: number }[] {
  // What fits into one is drawn in its middle.
  if (size <= tile) { const from = (tile - size) >> 1; return [{ at: -from, from, size }]; }
  const from = Math.min(edge, Math.floor(tile / 3)), step = tile - from * 2;
  return Array.from({ length: Math.ceil(size / step) }, (_, i) => ({ at: i * step - from, from, size: Math.min(step, size - i * step) }));
}

/** Gets a photo of a part of the view ready. `take` draws it with `paint`, which draws the scene once, and leaves the camera as it was. */
export function photoOf(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, view: { width: number; height: number }, part: Cutout, pixels?: number) {
  const { scale, width, height } = sizeOf(part, pixels), sheet = document.createElement("canvas"), from = renderer.domElement;
  Object.assign(sheet, { width, height });
  const flat = sheet.getContext("2d", { alpha: false });
  if (!flat) throw new Error("There is no room for a photo this large.");
  return {
    sheet, scale,
    take(paint: () => void) {
      const was = camera.view?.enabled ? { ...camera.view } : null, left = part.x + (was?.offsetX ?? 0), top = part.y + (was?.offsetY ?? 0), edge = edgeOf(scale);
      try {
        for (const y of tilesOf(height, from.height, edge)) for (const x of tilesOf(width, from.width, edge)) {
          camera.setViewOffset(view.width * scale, view.height * scale, left * scale + x.at, top * scale + y.at, from.width, from.height);
          paint();
          // In the same breath, because a browser forgets the picture afterwards.
          flat.drawImage(from, x.from, y.from, x.size, y.size, x.at + x.from, y.at + y.from, x.size, y.size);
        }
        if (renderer.getContext().isContextLost()) throw new Error("The graphics chip lost the photo.");
      } catch (error) {
        // A phone keeps the room for a canvas until it is empty, and a smaller photo may need it.
        sheet.width = sheet.height = 0;
        throw error;
      } finally {
        if (was) camera.setViewOffset(was.fullWidth, was.fullHeight, was.offsetX, was.offsetY, was.width, was.height); else camera.clearViewOffset();
      }
    },
  };
}
