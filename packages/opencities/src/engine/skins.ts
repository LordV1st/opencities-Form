import * as THREE from "three";
import { picture } from "./pictures.ts";

// Shapes with joints, as `site/scripts/art/people/pack.mjs` packs them, and what draws many of them at once: people and animals.

/** Corners and numbers in the index of a shape. */
type Size = readonly [corners: number, index: number];
/** Reads one shape. Its lists are written number by number: the low bytes of all corners, then the high ones, each as the change from the corner before it. */
export function shapeOf(bytes: Uint8Array, from: number, [corners, index]: Size) {
  let at = from;
  const read = <T extends Int16Array | Int8Array | Uint16Array | Uint8Array>(list: T, wide: number, share = false) => {
    const more = list.BYTES_PER_ELEMENT > 1 ? corners : 0;
    for (let j = 0; j < wide; j++) {
      // It starts over beyond its largest number, as the list does by itself.
      for (let i = 0, v = 0; i < corners; i++) { const n = bytes[at + i] | (more && bytes[at + more + i] << 8); v += (n >> 1) ^ -(n & 1); list[i * wide + j] = v; }
      at += corners + more;
    }
    return new THREE.BufferAttribute(list, wide, share);
  };
  const g = new THREE.InstancedBufferGeometry().setAttribute("aAt", read(new Int16Array(corners * 4), 4)).setAttribute("aOut", read(new Int8Array(corners * 4), 4, true)).setAttribute("uv", read(new Uint16Array(corners * 2), 2, true)).setAttribute("aJoints", read(new Uint8Array(corners * 4), 4)).setAttribute("aHold", read(new Uint8Array(corners * 4), 4, true));
  const list = new Uint16Array(index);
  for (let i = 0, next = 0; i < index; i++) { const back = bytes[at + i] | (bytes[at + index + i] << 8); list[i] = next - back; if (!back) next++; }
  return g.setIndex(new THREE.BufferAttribute(list, 1)) as THREE.InstancedBufferGeometry;
}
/** Bytes that a shape takes in the file. */
export const sizeOf = ([corners, index]: Size) => corners * 24 + index * 2;
/** The picture of skins, ready for the graphics chip. */
export const skinOf = async (url: string) => { const t = await picture(url); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t; };

/** A shape for a size on the screen: where it starts in which file. The file is null while it isn't here. */
export type Level = { size: Size; from: number; file: () => Uint8Array | null };
/** One shape and the rows of those who wear it in this picture. */
export type Drawn = { mesh: THREE.Mesh; shape: THREE.InstancedBufferGeometry; list: THREE.InstancedBufferAttribute };

/** Draws many who hold themselves in different ways. Each has a row in a table, `columns` times four numbers wide, and the corners of the shapes read there where they belong. Every picture they are put in again. */
export function drawerOf({ group, columns, most, wake }: { group: THREE.Object3D; columns: number; /** How many there can be at once. */ most: number; wake: () => void }) {
  const trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(t: T) => { trash.push(t); return t; }, drawn: Drawn[] = [], rows = new Float32Array(columns * most * 4), table = keep(new THREE.DataTexture(rows, columns, most, THREE.RGBAFormat, THREE.FloatType));
  let many = 0, /** Whether a shape was made for this picture. One is enough, because each takes a phone some milliseconds. */ made = false, /** Whether another one waits for the next picture. */ more = false;
  const add = (g: THREE.InstancedBufferGeometry, paint: THREE.Material, order: number): Drawn => {
    const list = new THREE.InstancedBufferAttribute(new Float32Array(most), 1).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute, shape = keep(g.setAttribute("aWho", list) as THREE.InstancedBufferGeometry), mesh = new THREE.Mesh(shape, paint), one = { mesh, shape, list };
    shape.instanceCount = 0; mesh.frustumCulled = false; mesh.renderOrder = order; mesh.visible = false; group.add(mesh); drawn.push(one);
    return one;
  };
  return {
    rows, table, keep, add,
    /** Says which shape to draw for a level, from the most detailed to the plainest, or a plainer one while that isn't here. */
    shapes(levels: readonly Level[], paint: THREE.Material) {
      const had: (Drawn | undefined)[] = [], at = (i: number): Drawn => {
        if (had[i]) return had[i];
        const { size, from, file } = levels[i], last = i === levels.length - 1, bytes = file();
        if (bytes && made && !last) more = true;
        if (!bytes || (made && !last)) return at(i + 1);
        made = true;
        const g = shapeOf(bytes, from, size);
        // The page needs no copy of its own once they are on the graphics chip.
        for (const a of [...Object.values(g.attributes), g.index!] as THREE.BufferAttribute[]) a.onUpload(function (this: THREE.BufferAttribute) { (this as { array: unknown }).array = null; });
        return (had[i] = add(g, paint, 12));
      };
      return at;
    },
    begin() { many = 0; made = more = false; for (const { shape } of drawn) shape.instanceCount = 0; },
    /** The row for the next one, or -1 once there are too many. */
    next: () => (many < most ? many++ : -1),
    put({ shape, list }: Drawn, row: number) { list.array[shape.instanceCount++] = row; },
    /** Shows everybody who was put in. */
    end() {
      for (const { mesh, shape, list } of drawn) { const n = shape.instanceCount; mesh.visible = n > 0; if (n) { list.clearUpdateRanges(); list.addUpdateRange(0, n); list.needsUpdate = true; } }
      if (many) table.needsUpdate = true;
      if (more) wake();
    },
    dispose() { for (const t of trash) t.dispose(); for (const { mesh } of drawn) mesh.removeFromParent(); },
  };
}
