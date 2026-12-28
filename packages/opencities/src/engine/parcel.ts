import * as THREE from "three";

/** A shape in plain numbers, as one thread sends it to another. */
type Parcel = { corners: [name: string, array: THREE.TypedArray, size: number, normalized: boolean][]; order: THREE.TypedArray | null; groups: THREE.BufferGeometry["groups"]; box: THREE.Box3JSON | null; ball: THREE.SphereJSON | null };

const SHAPE = "shape", BOX = "box";
const isPlain = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype;
/** Outlines are long lists of numbers, and hold no shapes. */
const isNumbers = (list: unknown[]) => typeof list[0] === "number";
const boxFrom = (json: THREE.Box3JSON) => new THREE.Box3().fromJSON(json);

/** Gets a job's result ready for the other thread: shapes and boxes turn into plain numbers, and `moved` lists the memory that goes along, which costs no time. The sender can't use it any more. */
export function packed(value: unknown) {
  const moved = new Set<ArrayBufferLike>();
  const walk = (v: unknown): unknown => {
    if (ArrayBuffer.isView(v)) { moved.add(v.buffer); return v; }
    if (Array.isArray(v)) return isNumbers(v) ? v : v.map(walk);
    if (v instanceof THREE.Box3) return { is: BOX, ...v.toJSON() };
    if (v instanceof THREE.BufferGeometry) {
      const { attributes, index, groups, boundingBox, boundingSphere } = v;
      const corners = (Object.entries(attributes) as [string, THREE.BufferAttribute][]).map(([name, a]): Parcel["corners"][number] => [name, a.array, a.itemSize, a.normalized]);
      return { is: SHAPE, ...(walk({ corners, order: index?.array ?? null }) as object), groups, box: boundingBox && boundingBox.toJSON(), ball: boundingSphere && boundingSphere.toJSON() };
    }
    return isPlain(v) ? Object.fromEntries(Object.entries(v).map(([k, own]) => [k, walk(own)])) : v;
  };
  return { value: walk(value), moved };
}

/** The result as it was before `packed`. */
export function unpacked(value: unknown): unknown {
  if (Array.isArray(value)) return isNumbers(value) ? value : value.map(unpacked);
  if (!isPlain(value)) return value;
  if (value.is === BOX) return boxFrom(value as unknown as THREE.Box3JSON);
  if (value.is !== SHAPE) return Object.fromEntries(Object.entries(value).map(([k, own]) => [k, unpacked(own)]));
  const { corners, order, groups, box, ball } = value as unknown as Parcel, shape = new THREE.BufferGeometry();
  for (const [name, array, size, normalized] of corners) shape.setAttribute(name, new THREE.BufferAttribute(array, size, normalized));
  if (order) shape.setIndex(new THREE.BufferAttribute(order, 1));
  shape.groups = groups;
  shape.boundingBox = box && boxFrom(box);
  shape.boundingSphere = ball && new THREE.Sphere().fromJSON(ball);
  return shape;
}
