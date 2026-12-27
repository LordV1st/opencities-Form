// A double swing, drawn from its measurements: wooden legs, a steel bar, chains and rubber seats that people can push.
import * as THREE from "three";

const TALL = 2.35, WIDE = 3.3, SPREAD = 0.95, LONG = 1.8, GRAVITY = 9.81, MOST = 0.85;

/** Wood with its grain, painted once. */
const grain = () => {
  const canvas = Object.assign(document.createElement("canvas"), { width: 64, height: 512 }), draw = canvas.getContext("2d");
  let seed = 11;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  draw.fillStyle = "#a8794c";
  draw.fillRect(0, 0, 64, 512);
  for (let i = 0; i < 260; i++) { draw.fillStyle = `rgba(${random() < 0.55 ? "74,46,24" : "214,170,118"},${0.05 + random() * 0.13})`; draw.fillRect(random() * 64, random() * 512 - 60, 0.6 + random() * 1.8, 60 + random() * 260); }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
};

export function swing() {
  const group = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ map: grain(), roughness: 0.85 }), steel = new THREE.MeshStandardMaterial({ color: "#a9b0b5", roughness: 0.42, metalness: 0.35 }), rubber = new THREE.MeshStandardMaterial({ color: "#23262a", roughness: 0.75 }), red = new THREE.MeshStandardMaterial({ color: "#c8362b", roughness: 0.5 });
  const up = new THREE.Vector3(0, 1, 0);
  const rod = (a, b, thick, material, to = group) => {
    const from = new THREE.Vector3(...a), way = new THREE.Vector3(...b).sub(from), mesh = new THREE.Mesh(new THREE.CylinderGeometry(thick, thick, way.length(), 14), material);
    mesh.position.copy(from).addScaledVector(way, 0.5);
    mesh.quaternion.setFromUnitVectors(up, way.normalize());
    mesh.castShadow = true;
    to.add(mesh);
    return mesh;
  };
  // The frame: two legs on each side, a bar between them, and a bolted plate where they meet.
  for (const side of [-1, 1]) {
    const x = (side * WIDE) / 2;
    for (const z of [-1, 1]) rod([x + side * 0.16, -0.1, z * SPREAD], [x, TALL + 0.04, z * 0.05], 0.058, wood);
    rod([x + side * 0.085, 0.95, -0.56], [x + side * 0.085, 0.95, 0.56], 0.036, wood);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.24), red);
    plate.position.set(x, TALL - 0.02, 0);
    plate.castShadow = true;
    group.add(plate);
  }
  rod([-WIDE / 2, TALL, 0], [WIDE / 2, TALL, 0], 0.045, steel);

  // The chains, link by link. Every second link stands across.
  const COUNT = Math.round(LONG / 0.052), link = new THREE.TorusGeometry(0.02, 0.0052, 5, 10).scale(0.72, 1.55, 1), turn = new THREE.Matrix4(), across = new THREE.Matrix4().makeRotationY(Math.PI / 2);
  const seats = [-0.72, 0.72].map((x) => {
    const hang = new THREE.Group();
    hang.position.set(x, TALL - 0.05, 0);
    const chains = new THREE.InstancedMesh(link, steel, COUNT * 2);
    for (const [k, side] of [-0.24, 0.24].entries()) for (let i = 0; i < COUNT; i++) { turn.makeTranslation(side, -(i + 0.5) * (LONG / COUNT), 0); if (i % 2) turn.multiply(across); chains.setMatrixAt(k * COUNT + i, turn); }
    chains.castShadow = true;
    hang.add(chains);
    for (const side of [-0.24, 0.24]) { const eye = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.05), steel); eye.position.set(side, 0.03, 0); hang.add(eye); }
    // The seat sags a little between its chains.
    const shape = new THREE.BoxGeometry(0.5, 0.035, 0.2, 12, 1, 4), at = shape.attributes.position;
    for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) - 0.045 * (1 - (at.getX(i) / 0.25) ** 2) - 0.012 * (1 - (at.getZ(i) / 0.1) ** 2));
    shape.computeVertexNormals();
    const seat = new THREE.Mesh(shape, rubber);
    seat.position.y = -LONG;
    seat.castShadow = true;
    hang.add(seat);
    // Fingers are wider than chains, so a bigger block that nobody sees takes the tap.
    const reach = new THREE.Mesh(new THREE.BoxGeometry(0.75, LONG + 0.25, 0.5), new THREE.MeshBasicMaterial({ visible: false }));
    reach.position.y = -LONG / 2 - 0.08;
    hang.add(reach);
    group.add(hang);
    let angle = 0, speed = 0;
    const face = new THREE.Vector3();
    return {
      reach,
      angle: () => angle,
      still: () => Math.abs(angle) + Math.abs(speed) < 0.12,
      at: () => seat.getWorldPosition(new THREE.Vector3()),
      /** Away from whoever pushes. Someone who pushes along with the swing makes it go higher. */
      push(from) { const side = group.worldToLocal(face.copy(from)).z > 0 ? 1 : -1; speed += (Math.abs(speed) > 0.25 ? Math.sign(speed) : side) * 1.15; },
      step(dt) {
        if (!angle && !speed) return false;
        for (let i = 0; i < 4; i++) { speed += (-(GRAVITY / LONG) * Math.sin(angle) - speed * 0.16) * (dt / 4); angle += speed * (dt / 4); }
        if (Math.abs(angle) > MOST) { angle = Math.sign(angle) * MOST; speed *= 0.5; }
        if (Math.abs(angle) < 0.002 && Math.abs(speed) < 0.004) angle = speed = 0;
        hang.rotation.x = angle;
        return true;
      },
    };
  });
  return { group, seats, step: (dt) => seats.map((seat) => seat.step(dt)).some(Boolean), under: (ray) => { const [hit] = ray.intersectObjects(seats.map((seat) => seat.reach)); return hit && seats.find((seat) => seat.reach === hit.object); } };
}
