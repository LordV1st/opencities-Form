import * as THREE from "three";

// Shapes with joints, as `site/scripts/art/people/pack.mjs` packs them: people and animals.

/** Reads one shape. Its lists are written number by number: the low bytes of all corners, then the high ones, each as the change from the corner before it. */
export function shapeOf(bytes: Uint8Array, from: number, [corners, index]: readonly [number, number]) {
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
export const sizeOf = ([corners, index]: readonly [number, number]) => corners * 24 + index * 2;
