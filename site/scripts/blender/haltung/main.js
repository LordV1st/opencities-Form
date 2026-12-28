// Writes down one moment of a model that moves: every corner where its bones hold it then. haltung.mjs opens this in a browser.
import { AnimationMixer, BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, Vector3 } from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const { scene, animations } = await new GLTFLoader().loadAsync("model.glb"), query = new URLSearchParams(location.search), mixer = new AnimationMixer(scene);
mixer.clipAction(animations.find((a) => a.name.includes(query.get("clip")))).play();
mixer.update(Number(query.get("at")));
scene.updateMatrixWorld(true);
const still = new Group();
scene.traverse((o) => {
  if (!o.isSkinnedMesh) return;
  o.skeleton.update();
  const { index, attributes: { position, normal, uv } } = o.geometry, places = new Float32Array(position.count * 3), ways = new Float32Array(position.count * 3), at = new Vector3(), beside = new Vector3();
  for (let i = 0; i < position.count; i++) {
    at.fromBufferAttribute(position, i);
    beside.fromBufferAttribute(normal, i).multiplyScalar(0.001).add(at);
    for (const v of [at, beside]) o.applyBoneTransform(i, v).applyMatrix4(o.matrixWorld);
    at.toArray(places, i * 3);
    beside.sub(at).normalize().toArray(ways, i * 3);
  }
  const shape = new BufferGeometry().setIndex(index).setAttribute("position", new BufferAttribute(places, 3)).setAttribute("normal", new BufferAttribute(ways, 3)).setAttribute("uv", uv), { map, name, alphaTest } = o.material;
  still.add(Object.assign(new Mesh(shape, new MeshStandardMaterial({ map, name, alphaTest, side: DoubleSide, metalness: 0 })), { name: o.name }));
});
const file = new Uint8Array(await new GLTFExporter().parseAsync(still, { binary: true }));
let text = "";
for (let i = 0; i < file.length; i += 32768) text += String.fromCharCode(...file.subarray(i, i + 32768));
window.ready = btoa(text);
