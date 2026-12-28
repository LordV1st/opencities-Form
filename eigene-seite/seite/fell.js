// Hair for an animal in the window of rundum.js. A model says only how long the hair is at each corner and which way it lies (`_FUR`, see tier_packen.py),
// and here it grows: the same mesh again and again, each time a little farther out, with fewer and fewer spots left of it. So a coat costs hardly any download.
import { AddEquation, CustomBlending, DataTexture, InstancedBufferAttribute, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Matrix4, OneFactor, RepeatWrapping, RGFormat, Vector3, ZeroFactor } from "three";

/** The picture of the hairs seen from above: `ACROSS` hairs beside each other in `SIZE` dots. Red is how far up a hair still is at a dot, and green how light it is. */
const SIZE = 512, ACROSS = 96;
/** The space between two hairs, in meters. Real ones stand closer, but nobody can tell. */
const APART = 0.00078;

/** Numbers from 0 to 1 that are the same on every visit. */
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

function hairs() {
  const dots = new Uint8Array(SIZE * SIZE * 2), roll = dice(7), step = SIZE / ACROSS, reach = Math.ceil(step * 0.75);
  for (let i = 0; i < ACROSS * ACROSS; i++) {
    const x = ((i % ACROSS) + roll()) * step, y = (Math.floor(i / ACROSS) + roll()) * step, tall = 0.35 + 0.65 * roll() ** 0.7, light = roll(), wide = step * (0.5 + 0.25 * roll());
    for (let v = -reach; v <= reach; v++) for (let u = -reach; u <= reach; u++) {
      const px = Math.floor(x) + u, py = Math.floor(y) + v, far = Math.hypot(px + 0.5 - x, py + 0.5 - y) / wide, up = 255 * tall * (1 - far * far), at = (((py + SIZE) % SIZE) * SIZE + ((px + SIZE) % SIZE)) * 2;
      if (far < 1 && up > dots[at]) { dots[at] = up; dots[at + 1] = 255 * light; }
    }
  }
  const picture = new DataTexture(dots, SIZE, SIZE, RGFormat);
  picture.wrapS = picture.wrapT = RepeatWrapping;
  picture.minFilter = LinearMipmapLinearFilter; picture.magFilter = LinearFilter;
  picture.generateMipmaps = true; picture.anisotropy = 4; picture.needsUpdate = true;
  return picture;
}

/** How many meters of the model lie on the whole width of its picture. */
function breadth({ index, attributes: { position, uv } }, size) {
  const [a, b, c] = [0, 0, 0].map(() => new Vector3()), [d, e, f] = [0, 0, 0].map(() => new Vector3());
  let real = 0, flat = 0;
  for (let i = 0; i < index.count; i += 3) {
    [a, b, c].forEach((v, k) => v.fromBufferAttribute(position, index.getX(i + k)));
    [d, e, f].forEach((v, k) => v.set(uv.getX(index.getX(i + k)), uv.getY(index.getX(i + k)), 0));
    real += b.sub(a).cross(c.sub(a)).length(); flat += e.sub(d).cross(f.sub(d)).length();
  }
  return Math.sqrt(real / flat) * size;
}

/** Lets hair grow on every mesh of a model that asks for it, in `layers` layers. Gives back what has to be given back at the end. */
export function grow(model, layers) {
  const bald = [];
  model.traverse((o) => { if (o.isMesh && o.geometry.attributes._fur) bald.push(o); });
  if (!bald.length) return [];
  const picture = hairs();
  return [picture, ...bald.map((skin) => {
    // The mesh is named after its longest hair, such as "fell-21" for 21 mm.
    const long = Number(skin.name.match(/(\d+)$/)?.[1] ?? 10) / 1000, size = skin.scale.x, geometry = skin.geometry.clone(), material = skin.material.clone();
    geometry.setAttribute("layer", new InstancedBufferAttribute(Float32Array.from({ length: layers }, (_, i) => (i + 1) / layers), 1));
    // The edges of the hairs are soft through the dots' coverage. The picture itself stays solid there, or the page would shine through.
    Object.assign(material, { alphaToCoverage: true, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: ZeroFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneFactor });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { hairs: { value: picture }, tall: { value: long / size }, often: { value: breadth(skin.geometry, size) / (ACROSS * APART) } });
      shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>
        attribute float layer; attribute vec4 _fur; uniform float tall; varying float vLayer; varying float vLong;`)
        // A hair rises first and then lies down along the body.
        .replace("#include <begin_vertex>", `#include <begin_vertex>
        vLayer = layer; vLong = _fur.w;
        transformed += tall * _fur.w * (normalize(objectNormal) * (0.55 * layer - 0.25 * layer * layer) + normalize(_fur.xyz + 1e-5) * (0.55 * layer + 0.45 * layer * layer));`);
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>
        uniform sampler2D hairs; uniform float often; varying float vLayer; varying float vLong;`)
        .replace("#include <map_fragment>", `#include <map_fragment>
        if (vLong < 0.04) discard;
        // From farther away, single hairs would only flicker. There the coat is smooth.
        vec2 spot = vMapUv * often, step = fwidth(spot) * ${ACROSS}.0;
        float near = smoothstep(1.5, 0.45, max(step.x, step.y));
        vec2 hair = mix(vec2(0.5), texture2D(hairs, spot).rg, near);
        diffuseColor.a = clamp((hair.r - vLayer) / max(fwidth(hair.r), 0.02) + 0.5, 0.0, 1.0);
        if (diffuseColor.a < 0.05) discard;
        // Deep between the hairs it is dark, and no two hairs are alike.
        diffuseColor.rgb *= mix(1.0, mix(0.55, 1.18, vLayer) * mix(0.84, 1.16, hair.g), near);`);
    };
    const coat = new InstancedMesh(geometry, material, layers), still = new Matrix4();
    for (let i = 0; i < layers; i++) coat.setMatrixAt(i, still);
    coat.position.copy(skin.position); coat.scale.copy(skin.scale); coat.quaternion.copy(skin.quaternion);
    coat.receiveShadow = true;
    coat.frustumCulled = false;
    skin.parent.add(coat);
    return coat;
  })];
}
