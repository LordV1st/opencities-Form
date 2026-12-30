// Draws models for draw.py, always the same way: how they look, and what can be measured in them. render.mjs opens this page.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { applyEdits, flatten } from "../../../packages/opencities/src/engine/data.ts";
import { modelGeometry } from "../../../packages/opencities/src/engine/models.ts";
import { readNear } from "../../../packages/opencities/src/engine/near.ts";
import { partGeometry } from "../../../packages/opencities/src/engine/parts.ts";

const PLAIN = new THREE.Color("#c9c2b6"), GLASS = new THREE.Color("#3b4248");
/** A mesh whose corners carry their own paint. */
const painted = (geometry, color) => new THREE.Mesh(geometry.setAttribute("color", new THREE.BufferAttribute(color, 3)), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }));

/** The average color of each picture on the sheet of a landmark. */
const averages = async (image, spots) => {
  const sheet = await createImageBitmap(new Blob([image])), { width, height } = sheet, dot = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
  dot.imageSmoothingQuality = "high";
  return spots.map(([x, y, wide, high]) => { dot.clearRect(0, 0, 1, 1); dot.drawImage(sheet, x * width, y * height, wide * width, high * height, 0, 0, 1, 1); return dot.getImageData(0, 0, 1, 1).data; });
};

const READ = {
  glb: async (file) => (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file, "")).scene,
  /** What loads up close for a landmark. Its pictures, such as signs and roof tiles, are plain areas in their average color, and glass with a room behind it is dark. */
  bin: async (file) => {
    const { head, index, place, normal, color, image } = readNear(await new Response(new Blob([file]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
    const paint = new Float32Array(head.corners * 3), c = new THREE.Color(), g = new THREE.BufferGeometry(), means = image ? await averages(image, head.spots) : [];
    for (let i = 0; i < head.corners; i++) {
      // The kind of surface, and which picture is on it. The color of glass is a number for its room.
      const kind = place[i * 4 + 3] & 15, mean = kind >= 10 && means[place[i * 4 + 3] >> 4], [red, green, blue] = [0, 1, 2].map((j) => (color[i * 4 + j] / 255) * (mean ? mean[j] / 255 : 1));
      (kind >= 14 ? GLASS : c.setRGB(red, green, blue, THREE.SRGBColorSpace)).toArray(paint, i * 3);
    }
    g.setIndex(new THREE.BufferAttribute(index, 1)).setAttribute("position", new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(place, 4), 3, 0)).setAttribute("normal", new THREE.BufferAttribute(normal, 4, true));
    const mesh = painted(g, paint);
    mesh.position.fromArray(head.low);
    mesh.scale.setScalar(head.step);
    return mesh;
  },
  /** A file from buildings/ or models/, drawn with the shapes of the map around `origin`, and with two sides, as on the map. Windows are left out, because only the map's own shader draws them. */
  json: async (file, origin) => {
    const made = JSON.parse(new TextDecoder().decode(file));
    const g = made.sections ? partGeometry(applyEdits({ buildings: [] }, { buildings: { [made.id]: made }, businesses: [] }, origin).parts, () => 0, () => 0) : modelGeometry([{ ...made, foot: 0 }], () => 0);
    const paint = Float32Array.from(g.getAttribute("aPaint").array);
    for (let i = 0; i < paint.length; i += 3) if (paint[i] < 0) PLAIN.toArray(paint, i);
    const mesh = painted(g, paint);
    if (made.at) { const [east, north] = flatten(origin)(made.at); mesh.position.set(east / 2, 0, -north / 2); }
    return mesh;
  },
};

const light = new THREE.Vector3();
/** Measures instead of light: how far each spot is from the camera in meters, how bright it would be as grey clay, whether it is the inside of a surface that only has a front, and how squarely it faces the camera. */
const measuring = ({ side, map, alphaTest, transparent }, inside) => new THREE.ShaderMaterial({
  blending: THREE.NoBlending,
  side: inside ? THREE.DoubleSide : side,
  defines: { ...(map && (alphaTest || transparent) && { CUT: Math.max(alphaTest, 0.35).toFixed(3) }), ...(side === THREE.DoubleSide && { BOTH: 1 }) },
  uniforms: { map: { value: map }, uMap: { value: map?.matrix ?? new THREE.Matrix3() }, uLight: { value: light } },
  vertexShader: `#include <common>
    #include <skinning_pars_vertex>
    uniform mat3 uMap; varying vec3 vSpot, vOut; varying vec2 vAt;
    void main() {
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <defaultnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      #include <project_vertex>
      vSpot = mvPosition.xyz; vOut = transformedNormal; vAt = (uMap * vec3(uv, 1.0)).xy;
    }`,
  fragmentShader: `uniform sampler2D map; uniform vec3 uLight; varying vec3 vSpot, vOut; varying vec2 vAt;
    void main() {
      #ifdef CUT
        if (texture2D(map, vAt).a < CUT) discard;
      #endif
      vec3 n = normalize(vOut) * (gl_FrontFacing ? 1.0 : -1.0);
      #ifdef BOTH
        float back = 0.0;
      #else
        float back = gl_FrontFacing ? 0.0 : 1.0;
      #endif
      // The way a face really lies, and not the one that makes it look round.
      gl_FragColor = vec4(-vSpot.z, pow(dot(n, uLight) * 0.5 + 0.5, 1.5), back, abs(normalize(cross(dFdx(vSpot), dFdy(vSpot))).z));
    }`,
});

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), gl = renderer.getContext();
const scene = new THREE.Scene(), sky = new THREE.Color("#dfe3e6"), sun = new THREE.DirectionalLight("#fff6ea", 2.6), models = {};
scene.add(new THREE.HemisphereLight("#eef3f8", "#9a938a", 1.5), sun);

/** Reads a model, and says how large it is. */
window.load = async (name, origin) => {
  const model = await READ[name.split(".").pop()](await (await fetch(name)).arrayBuffer(), origin), meshes = [];
  model.traverse((mesh) => {
    if (!mesh.isMesh) return;
    // Some files leave the light to the viewer.
    if (!mesh.geometry.hasAttribute("normal")) { if (mesh.geometry.index) mesh.geometry = mesh.geometry.toNonIndexed(); mesh.geometry.computeVertexNormals(); }
    const look = mesh.material, measured = (inside) => (Array.isArray(look) ? look.map((m) => measuring(m, inside)) : measuring(look, inside));
    for (const { map } of [look].flat()) map?.updateMatrix();
    meshes.push({ mesh, look, front: measured(false), any: measured(true) });
  });
  scene.add(model);
  model.updateMatrixWorld(true);
  const { min, max } = new THREE.Box3().setFromObject(model, true);
  model.visible = false;
  models[name] = { model, meshes };
  return { low: min.toArray(), high: max.toArray() };
};

/** Takes a picture of a model through a camera of cameras.py, in light that comes from `from` as the camera sees it, and sends each part of it as `to` with its kind. */
window.take = async (name, { view, project, width, height }, from, to) => {
  const { model, meshes } = models[name], camera = new THREE.Camera(), many = width * height;
  camera.matrix.fromArray(view).invert();
  camera.matrixAutoUpdate = false;
  camera.updateMatrixWorld(true);
  camera.projectionMatrix.fromArray(project);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  light.fromArray(from).normalize();
  sun.position.copy(light).transformDirection(camera.matrixWorld);
  const draw = (what) => { for (const own of meshes) own.mesh.material = own[what]; renderer.render(scene, camera); };

  model.visible = true;
  scene.background = sky;
  renderer.setSize(width, height);
  draw("look");
  const look = new Uint8Array(many * 4);
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, look);

  const target = new THREE.WebGLRenderTarget(width, height, { type: THREE.FloatType }), seen = new Float32Array(many * 4);
  const [far, hole] = [0, 1].map(() => new Float32Array(many)), [clay, square] = [0, 1].map(() => new Uint8Array(many));
  const measure = (what) => { draw(what); renderer.readRenderTargetPixels(target, 0, 0, width, height, seen); };
  scene.background = null;
  renderer.setClearColor(0, 0);
  renderer.setRenderTarget(target);
  measure("front");
  for (let i = 0; i < many; i++) { far[i] = seen[i * 4]; clay[i] = seen[i * 4 + 1] * 255; square[i] = seen[i * 4 + 3] * 255; }
  measure("any");
  for (let i = 0; i < many; i++) hole[i] = seen[i * 4] * seen[i * 4 + 2];
  renderer.setRenderTarget(null);
  target.dispose();
  model.visible = false;
  // As a Blob, because Playwright takes a long look at every other kind of body.
  await Promise.all(Object.entries({ look, far, hole, clay, square }).map(([kind, data]) => fetch(`${to}.${kind}`, { method: "POST", body: new Blob([data]) })));
};
