// Small movements of an animal in the window of rundum.js: it breathes, turns its ears and looks around. The model itself holds still. The graphics chip bends it anew for each picture, so nothing more has to load.
import { MeshDepthMaterial, Vector3, Vector4 } from "three";

const { floor, max, min, PI, sin } = Math, soft = (t) => { const k = min(1, max(0, t)); return k * k * (3 - 2 * k); };
/** Numbers from 0 to 1 that look like chance and are the same on every visit. */
const dice = (n) => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - floor(v); };

/** How far a movement has gone after `t` seconds, from -1 to 1. Breath comes and goes every `every` seconds. What is `quick` waits about as long, and then looks somewhere else within so many seconds, and back ahead every third time or so. `no` keeps two movements apart. */
export function goes({ every, quick }, t, no = 0) {
  if (!quick) return sin((2 * PI * t) / every);
  const to = (k) => (k < 1 || dice(k * 3.7 + no) < 0.35 ? 0 : dice(k * 5.3 + no) * 2 - 1), k = floor(t / every), part = soft((t - (k + 0.55 * dice(k + no * 1.9)) * every) / quick);
  return to(k - 1) + (to(k) - to(k - 1)) * part;
}

/**
 * Lets a model move by the `list` of its movements. One that turns bends everything that lies `way` from the spot `at`, by up to `by` degrees around `axis`. It sets in softly over so many meters (`soft`), and `wide` keeps it within so many meters around that way, for an ear. With `fur`, what has no hair stays out of it, such as antlers between the ears. The next one in the list takes along what the one before has turned. One that swells pushes the skin out by `swell` meters, in an egg of `size` around `at`. A list needs one of each. All of it in meters and directions east, up and south.
 * `on(dt, still)` goes on by that many seconds, comes to rest while it should be `still`, and says whether it still moves. `move(spot)` says where a spot of the model is by then.
 */
export function stir(model, list) {
  const turns = list.filter((one) => one.axis).map((one) => ({ ...one, at: new Vector3(...one.at), way: new Vector3(...one.way).normalize(), axis: new Vector3(...one.axis).normalize() })), swells = list.filter((one) => one.swell);
  /** What changes from picture to picture, shared by all materials: the angle of each turn, and how far each swelling has come. */
  const angles = { value: turns.map(() => 0) }, pushes = { value: swells.map(() => 0) };
  const said = `uniform vec4 turnAt[${turns.length}], turnWay[${turns.length}], swellAt[${swells.length}]; uniform vec3 turnAxis[${turns.length}], swellSize[${swells.length}]; uniform float turnBy[${turns.length}], swellBy[${swells.length}];
    void stir(vec3 rest, inout vec3 spot, inout vec3 way) {
      for (int i = 0; i < ${swells.length}; i++) spot += way * swellAt[i].w * swellBy[i] * (1.0 - smoothstep(0.3, 1.0, length((rest - swellAt[i].xyz) / swellSize[i])));
      for (int i = 0; i < ${turns.length}; i++) {
        vec3 off = rest - turnAt[i].xyz, k = turnAxis[i], from = spot - turnAt[i].xyz;
        float far = dot(off, turnWay[i].xyz), a = turnBy[i] * smoothstep(0.0, turnAt[i].w, far) * (1.0 - smoothstep(0.75, 1.0, length(off - far * turnWay[i].xyz) / turnWay[i].w)), c = cos(a), s = sin(a);
        if (a == 0.0) continue;
        spot = turnAt[i].xyz + from * c + cross(k, from) * s + k * dot(k, from) * (1.0 - c);
        way = way * c + cross(k, way) * s + k * dot(k, way) * (1.0 - c);
      }
    }
  `;
  const bend = (material, uniforms, body) => {
    const before = material.onBeforeCompile, key = material.customProgramCacheKey();
    material.customProgramCacheKey = () => `${key} ${said}`;
    material.onBeforeCompile = (shader, renderer) => {
      before.call(material, shader, renderer);
      Object.assign(shader.uniforms, uniforms);
      // After everything else that shapes it, such as the hair.
      shader.vertexShader = said + shader.vertexShader.replace("#include <project_vertex>", `${body}
        #include <project_vertex>`);
    };
  };
  const seen = new Set();
  model.updateMatrixWorld(true);
  model.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh) return;
    // A packed mesh counts in steps of its own, so each gets the spots in those.
    const into = o.matrixWorld.clone().invert(), step = into.getMaxScaleOnAxis(), at = (v, w) => { const { x, y, z } = v.clone().applyMatrix4(into); return new Vector4(x, y, z, w); }, way = (v) => v.clone().transformDirection(into);
    const uniforms = {
      turnAt: { value: turns.map((one) => at(one.at, one.soft * step)) }, turnWay: { value: turns.map((one) => { const { x, y, z } = way(one.way); return new Vector4(x, y, z, (one.fur && !o.geometry.attributes._fur ? 1e-6 : one.wide ?? 1e3) * step); }) }, turnAxis: { value: turns.map((one) => way(one.axis)) }, turnBy: angles,
      swellAt: { value: swells.map((one) => at(new Vector3(...one.at), one.swell * step)) }, swellSize: { value: swells.map((one) => new Vector3(...one.size).multiplyScalar(step)) }, swellBy: pushes,
    };
    if (seen.has(o.material)) o.material = o.material.clone();
    seen.add(o.material);
    bend(o.material, uniforms, `stir(position, transformed, objectNormal);
        transformedNormal = normalMatrix * objectNormal; vNormal = normalize(transformedNormal);`);
    // Its shadow moves too.
    if (o.castShadow) bend(o.customDepthMaterial = new MeshDepthMaterial(), uniforms, "vec3 any = vec3(0.0); stir(position, transformed, any);");
  });
  let t = 0, awake = 0;
  const off = new Vector3(), side = new Vector3();
  return {
    on(dt, still) {
      t += dt; awake += ((still ? 0 : 1) - awake) * min(1, dt * 4);
      turns.forEach((one, i) => { angles.value[i] = ((one.by * PI) / 180) * awake * goes(one, t, i); });
      swells.forEach((one, i) => { pushes.value[i] = awake * goes(one, t, turns.length + i); });
      return awake > 0.002;
    },
    move(rest) {
      const spot = rest.clone();
      turns.forEach(({ at, way, axis, soft: over, wide = 1e3, fur }, i) => {
        // An ear turns in its place, and a spot doesn't say whether it belongs to it or to what stands beside it.
        if (fur) return;
        const far = off.copy(rest).sub(at).dot(way), aside = side.copy(off).addScaledVector(way, -far).length();
        spot.sub(at).applyAxisAngle(axis, angles.value[i] * soft(far / over) * soft((1 - aside / wide) / 0.25)).add(at);
      });
      return spot;
    },
  };
}
