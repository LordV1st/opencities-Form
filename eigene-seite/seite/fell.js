// Hair for an animal in the window of rundum.js. A model says only how long the hair is at each corner and which way it lies (`_FUR`, see tier_packen.py),
// and here it grows: the same mesh again and again, each time a little farther out, with fewer and fewer spots left of it. So a coat costs hardly any download.
import { AddEquation, CustomBlending, DataTexture, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh, OneFactor, RepeatWrapping, RGFormat, Vector3, ZeroFactor } from "three";

/** The picture of the hairs seen from above: `ACROSS` hairs beside each other in `SIZE` dots. Red is how far up a hair still is at a dot, and green how light it is. */
const SIZE = 512, ACROSS = 96;
/** The space between two hairs, for each meter that the longest one is long. Real ones stand closer, but nobody can tell. */
const APART = 0.037;
/** How often each layer looks for hairs between itself and the one below. Without it, a hair up close is a row of dots. */
const LOOKS = 4;
/** How many layers an animal gets, and the fewest that still look like a coat. Phones start with fewer. Whoever still draws too slowly gets fewer again, and so does the next animal. */
let layers = matchMedia("(pointer: coarse)").matches ? 12 : 22;
const FEWEST = 6;

/** Numbers from 0 to 1 that are the same on every visit. */
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

function hairs() {
  const dots = new Uint8Array(SIZE * SIZE * 2), roll = dice(7), step = SIZE / ACROSS, reach = Math.ceil(step * 0.75);
  for (let i = 0; i < ACROSS * ACROSS; i++) {
    const x = ((i % ACROSS) + roll()) * step, y = (Math.floor(i / ACROSS) + roll()) * step, tall = 0.35 + 0.65 * roll() ** 0.7, light = roll(), wide = step * (0.5 + 0.25 * roll());
    for (let v = -reach; v <= reach; v++) for (let u = -reach; u <= reach; u++) {
      const px = Math.floor(x) + u, py = Math.floor(y) + v, far = ((px + 0.5 - x) ** 2 + (py + 0.5 - y) ** 2) / wide ** 2, up = 255 * tall * (1 - far), at = (((py + SIZE) % SIZE) * SIZE + ((px + SIZE) % SIZE)) * 2;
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

/** The corners of all triangles that have hair. On the others, such as a beak, every layer would be drawn for nothing. */
function furry({ index, attributes: { _fur } }) {
  const kept = [];
  for (let i = 0; i < index.count; i += 3) { const three = [0, 1, 2].map((k) => index.getX(i + k)); if (three.some((c) => _fur.getW(c) > 0)) kept.push(...three); }
  return kept;
}

/** Lets hair grow on every mesh of a model that asks for it. `lighter` takes away layers until only this share of the work is left, and gives back what the picture still has to save after that. `picture` has to be given back at the end. A model without hair gets null. */
export function grow(model) {
  const bald = [], coats = [], /** How far apart two layers are, if the longest hair counts as 1. */ apart = { value: 0 };
  model.traverse((o) => { if (o.isMesh && o.geometry.attributes._fur) bald.push(o); });
  if (!bald.length) return null;
  const picture = hairs();
  for (const skin of bald) {
    // The mesh is named after its longest hair, such as "fell-21" for 21 mm. `skin.name` may have a number added, so that no two are the same.
    const long = Number(skin.userData.name.match(/^fell-(\d+)/)[1]) / 1000, size = skin.scale.x, geometry = new InstancedBufferGeometry().setIndex(furry(skin.geometry)), material = skin.material.clone();
    for (const [name, values] of Object.entries(skin.geometry.attributes)) geometry.setAttribute(name, values);
    coats.push(geometry);
    // The edges of the hairs are soft through the dots' coverage. The picture itself stays solid there, or the page would shine through.
    Object.assign(material, { alphaToCoverage: true, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: ZeroFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneFactor });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { apart, hairs: { value: picture }, tall: { value: long / size }, often: { value: breadth(skin.geometry, size) / (ACROSS * APART * long) }, most: { value: 2 / (ACROSS * APART * long) } });
      shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>
        attribute vec4 _fur; uniform float tall, apart; varying float vLayer; varying float vLong; varying vec3 vStep;`)
        // A hair rises first and then lies down along the body. `vStep` is how far it gets from one layer to the next.
        .replace("#include <begin_vertex>", `#include <begin_vertex>
        float layer = float(gl_InstanceID + 1) * apart;
        vLayer = layer; vLong = _fur.w;
        vec3 rise = normalize(objectNormal) * tall * _fur.w, lie = normalize(_fur.xyz + 1e-5) * tall * _fur.w;
        transformed += rise * (0.55 * layer - 0.25 * layer * layer) + lie * (0.55 * layer + 0.45 * layer * layer);
        vStep = mat3(modelViewMatrix) * (rise * (0.55 - 0.5 * layer) + lie * (0.55 + 0.9 * layer)) * apart;`);
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>
        uniform sampler2D hairs; uniform float often, most, apart; varying float vLayer; varying float vLong; varying vec3 vStep;`)
        .replace("#include <map_fragment>", `#include <map_fragment>
        if (vLong < 0.04) discard;
        // From farther away, single hairs would only flicker. There the coat is smooth.
        vec2 spot = vMapUv * often, right = dFdx(spot), down = dFdy(spot), wide = (abs(right) + abs(down)) * ${ACROSS}.0;
        float near = smoothstep(1.5, 0.45, max(wide.x, wide.y));
        // The upper half of the layers is empty then.
        if (near <= 0.0 && vLayer > 0.51) discard;
        // Whoever looks past this layer to the one below sees a spot of the skin that lies a little aside: as far as the hairs lean, and as far as the look goes on.
        vec3 a = -dFdx(vViewPosition), b = -dFdy(vViewPosition), skinward = cross(a, b);
        float away = dot(vViewPosition, skinward);
        vec3 aside = vStep - vViewPosition * dot(vStep, skinward) / (abs(away) < 1e-12 ? 1e-12 : away);
        // The same on the picture of the hairs, from how the picture and the skin lie on the screen.
        float aa = dot(a, a), ab = dot(a, b), bb = dot(b, b), as = dot(a, aside), bs = dot(b, aside);
        vec2 way = (right * (bb * as - ab * bs) + down * (aa * bs - ab * as)) / max(aa * bb - ab * ab, 1e-3 * aa * bb);
        way *= min(1.0, most * length(vStep) / max(length(way), 1e-9));
        // A hair passes here if one that is tall enough stands a little farther along, as far as it comes below this layer.
        float over = -1.0, light = 0.5, high = vLayer;
        for (int i = 0; i < ${LOOKS}; i++) {
          float t = float(i) / ${LOOKS}.0, at = vLayer - t * apart;
          vec2 hair = texture2D(hairs, spot + way * t).rg;
          if (hair.r - at > over) { over = hair.r - at; light = hair.g; high = at; }
        }
        over = mix(0.5 - vLayer, over, near);
        diffuseColor.a = clamp(over / max(fwidth(over), 0.02) + 0.5, 0.0, 1.0);
        if (diffuseColor.a < 0.05) discard;
        // Deep between the hairs it is dark, and no two hairs are alike.
        diffuseColor.rgb *= mix(1.0, mix(0.55, 1.18, high) * mix(0.84, 1.16, light), near);`);
    };
    const coat = new Mesh(geometry, material);
    coat.receiveShadow = true;
    coat.frustumCulled = false;
    skin.add(coat);
  }
  const cut = () => { apart.value = 1 / layers; for (const coat of coats) coat.instanceCount = layers; };
  cut();
  return { picture, lighter(share) { const wanted = layers * share; layers = Math.max(FEWEST, Math.round(wanted)); cut(); return layers > FEWEST ? 1 : Math.min(1, wanted / layers); } };
}
