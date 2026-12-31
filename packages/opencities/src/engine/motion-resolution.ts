import { Quaternion, Vector3, type Camera } from "three";

/** Track the rendered pose, so turns, zooms and following a vehicle share the same rule. */
export function motionResolution() {
  const position = new Vector3(), rotation = new Quaternion();
  let first = true, until = -Infinity;
  return (camera: Camera, now: number, full: number) => {
    // Ignore the tiny changes at the end of a camera glide.
    if (!first && (position.distanceToSquared(camera.position) > 0.02 ** 2 || 1 - Math.abs(rotation.dot(camera.quaternion)) > 5e-9)) {
      until = now + 200;
    }
    first = false;
    position.copy(camera.position);
    rotation.copy(camera.quaternion);
    return now < until ? Math.min(full, 1, Math.max(0.75, full / 2)) : full;
  };
}
