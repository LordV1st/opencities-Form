// Small movements of an animal in the window of rundum.js: it breathes, turns its ears and looks around. The model itself holds still. The graphics chip bends it anew for each picture, so nothing more has to load.
import { MathUtils, MeshDepthMaterial, Vector3, Vector4 } from "three";

const { floor, min, PI, sin } = Math, { smoothstep, seededRandom } = MathUtils;

/** How far a movement has gone after `t` seconds, from -1 to 1. Breath comes and goes every `every` seconds. What is `quick` waits about as long, and then looks somewhere else within so many seconds, and back ahead every third time or so. It seems like chance, but is the same on every visit, and `no` keeps two movements apart. */
export function goes({ every, quick }, t, no) {
  if (!quick) return sin((2 * PI * t) / every);
  const dice = (k, what) => seededRandom(((no << 12) + k) * 3 + what), to = (k) => (k < 1 || dice(k, 0) < 0.35 ? 0 : dice(k, 1) * 2 - 1), k = floor(t / every), start = (k + 0.55 * dice(k, 2)) * every;
  return to(k - 1) + (to(k) - to(k - 1)) * smoothstep(t, start, start + quick);
}

/**
 * Lets a model move by the `list` of its movements. One that turns bends everything that lies `way` from the spot `at`, by up to `by` degrees around `axis`. It sets in softly over so many meters (`soft`), and `wide` keeps it within so many meters around that way, for an ear. With `fur`, what has no hair stays out of it, such as antlers between the ears. The next one in the list takes along what the one before has turned. The breath pushes the skin out by `swell` meters, in an egg of `size` around `at`. A list has one breath and at least one turn. All of it in meters and directions east, up and south.
 * `on(dt, still)` goes on by that many seconds, comes to rest while it should be `still`, and says whether it still moves. `move(spot)` says where a spot of the model is by then.
 */
export function stir(model, list) {
  const turns = list.filter((one) => one.axis).map((one) => ({ ...one, at: new Vector3(...one.at), way: new Vector3(...one.way).normalize(), axis: new Vector3(...one.axis).normalize() })), breath = list.find((one) => one.swell), many = turns.length;
  /** What changes from picture to picture, shared by all materials: the angle of each turn, and how far the breath has come. */
  const angles = { value: turns.map(() => 0) }, push = { value: 0 };
  const said = `uniform vec4 turnAt[${many}], turnWay[${many}], swellAt; uniform vec3 turnAxis[${many}], swellSize; uniform float turnBy[${many}], swellBy;
    void stir(vec3 rest, inout vec3 spot, inout vec3 way) {
      spot += way * swellAt.w * swellBy * (1.0 - smoothstep(0.3, 1.0, length((rest - swellAt.xyz) / swellSize)));
      for (int i = 0; i < ${many}; i++) {
        vec3 off = rest - turnAt[i].xyz, k = turnAxis[i], from = spot - turnAt[i].xyz;
        float far = dot(off, turnWay[i].xyz);
        if (turnBy[i] == 0.0 || far <= 0.0) continue;
        float a = turnBy[i] * smoothstep(0.0, turnAt[i].w, far) * (1.0 - smoothstep(0.75, 1.0, length(off - far * turnWay[i].xyz) / turnWay[i].w)), c = cos(a), s = sin(a);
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
  model.updateMatrixWorld(true);
  model.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh) return;
    // A packed mesh counts in steps of its own, so each gets the spots in those.
    const into = o.matrixWorld.clone().invert(), step = into.getMaxScaleOnAxis(), at = (v, w) => new Vector4(...v.clone().applyMatrix4(into), w * step), way = (v) => v.clone().transformDirection(into), uniforms = {
      turnAt: { value: turns.map((one) => at(one.at, one.soft)) }, turnWay: { value: turns.map((one) => new Vector4(...way(one.way), (one.fur && !o.geometry.attributes._fur ? 1e-6 : one.wide ?? 1e3) * step)) }, turnAxis: { value: turns.map((one) => way(one.axis)) }, turnBy: angles,
      swellAt: { value: at(new Vector3(...breath.at), breath.swell) }, swellSize: { value: new Vector3(...breath.size).multiplyScalar(step) }, swellBy: push,
    };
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
      push.value = awake * goes(breath, t);
      return awake > 0.002;
    },
    move(rest) {
      const spot = rest.clone();
      turns.forEach(({ at, way, axis, soft, wide = 1e3 }, i) => {
        const far = off.copy(rest).sub(at).dot(way), aside = side.copy(off).addScaledVector(way, -far).length() / wide;
        spot.sub(at).applyAxisAngle(axis, angles.value[i] * smoothstep(far, 0, soft) * (1 - smoothstep(aside, 0.75, 1))).add(at);
      });
      return spot;
    },
  };
}
