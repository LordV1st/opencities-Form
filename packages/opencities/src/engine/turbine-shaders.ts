/** Finds the spot of a corner in the world, for each part of a turbine. Thin parts far away stay about a pixel wide, so they don't flicker or vanish. */
const spot = /* glsl */ `
  attribute vec4 aLook; // 1 for Enercon's drop, how it warns pilots, 1 when chosen, and its height at the hub
  uniform float uScale, uDense;
  varying vec4 vLook; varying float vDist;
  float atLeast(vec3 middle, float half_) { return max(1.0, 0.62 * uDense * max(1.0, -(viewMatrix * vec4(middle, 1.0)).z) / uScale / max(half_, 0.001)); }
  #ifdef TOWER
    attribute vec4 aSize; // radius at the foot and the neck, height, 1 for concrete below
    varying vec3 vUp; // meters above the ground, and the way around
    vec3 worldAt(out vec3 normal_) {
      float y = position.y, r = mix(aSize.x, aSize.y, y);
      if (aSize.w > 0.5) r = y < 0.62005 ? mix(aSize.x, aSize.y * 1.16, y / 0.62) : mix(aSize.y * 1.04, aSize.y, (y - 0.62) / 0.38);
      vec3 middle = instanceMatrix[3].xyz + vec3(0.0, y > 0.0 ? y * aSize.z : -2.0, 0.0);
      vUp = vec3(y * aSize.z, position.xz);
      normal_ = normalize(vec3(position.x, 0.02, position.z));
      return middle + vec3(position.x, 0.0, position.z) * r * atLeast(middle, r);
    }
  #else
    attribute vec3 aCore; attribute float aThin;
    varying vec3 vPart; varying float vLong; // the spot in the shape itself, and meters from the tip of a blade
    vec3 worldAt(out vec3 normal_) {
      vec3 wide = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)), middle = (instanceMatrix * vec4(aCore, 1.0)).xyz;
      vPart = position; vLong = (1.0 - position.y) * wide.y;
      normal_ = normalize(mat3(instanceMatrix) * (normal / (wide * wide)));
      return middle + mat3(instanceMatrix) * (position - aCore) * atLeast(middle, aThin * wide.x);
    }
  #endif`;
export const turbineVertex = /* glsl */ `
  ${spot}
  varying vec3 vOut; varying vec3 vWorld;
  void main() {
    vLook = aLook; vWorld = worldAt(vOut);
    vec4 mv = viewMatrix * vec4(vWorld, 1.0);
    vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
/** What isn't built yet is see-through and blue. */
export const turbineFragment = /* glsl */ `
  uniform vec3 uSun, uBeam, uShade, uHorizon; uniform float uNight, uStorm, uFar, uShow;
  varying vec4 vLook; varying float vDist; varying vec3 vOut; varying vec3 vWorld;
  #ifdef TOWER
    varying vec3 vUp;
  #else
    varying vec3 vPart; varying float vLong;
  #endif
  const vec3 RED = vec3(0.74, 0.12, 0.09);
  float edge(float a, float b, float v) { float w = max(fwidth(v), 0.001); return smoothstep(a - w, a + w, v) * (1.0 - smoothstep(b - w, b + w, v)); }
  void main() {
    vec3 n = normalize(vOut), toEye = normalize(cameraPosition - vWorld), c = vec3(0.90, 0.91, 0.90);
    if (dot(n, toEye) < 0.0) n = -n;
    #ifdef TOWER
      float hub = vLook.w, close = 1.0 - smoothstep(60.0, 400.0, vDist);
      if (hub >= 138.0 && vUp.x < hub * 0.62) {
        // Rings of concrete, one on top of the other.
        c = vec3(0.80, 0.80, 0.77) * (1.0 - 0.10 * close * edge(-0.03, 0.03, abs(fract(vUp.x / 3.8) - 0.5) - 0.47));
      } else c *= 1.0 - 0.07 * close * edge(-0.02, 0.02, abs(fract(vUp.x / 22.0) - 0.5) - 0.495);
      // Enercon paints the foot green, lighter from ring to ring.
      float ring = floor(vUp.x / (hub * 0.03));
      if (vLook.x > 0.5 && ring < 5.0) c = mix(vec3(0.10, 0.36, 0.22), vec3(0.72, 0.83, 0.73), ring / 4.6);
      if (vLook.y > 1.5) c = mix(c, RED, edge(40.0, 43.0, vUp.x));
      // The door, a few steps up.
      float across = abs(mod(atan(vUp.z, vUp.y) - 2.6 + 3.14159, 6.28318) - 3.14159);
      if (vDist < 300.0 && vUp.x > 1.2 && vUp.x < 3.4 && across < 0.17) c = vec3(0.42, 0.47, 0.47) * (across > 0.15 || vUp.x > 3.3 ? 0.7 : 1.0);
      if (vDist < 300.0 && vUp.x < 1.2 && across < 0.24) c = vec3(0.55) * (0.75 + 0.25 * step(0.5, fract(vUp.x * 4.0)));
    #endif
    #ifdef HOUSE
      if (vLook.y > 1.5) c = mix(c, RED, edge(-0.17, 0.17, vPart.y));
      c *= 1.0 - 0.35 * edge(-0.44, -0.40, vPart.z) * step(0.4, abs(vPart.x)) * step(abs(vPart.y), 0.1);
    #endif
    #ifdef BLADES
      if (vLook.y > 0.5) c = mix(c, RED, max(edge(-1.0, 6.0, vLong), edge(12.0, 18.0, vLong)));
    #endif
    vec3 light = uShade * 0.74 + uBeam * 0.42 * max(dot(n, uSun), 0.0) * (1.0 - uStorm * 0.75);
    light *= 0.94 + 0.06 * n.y;
    c *= light;
    c = mix(c, vec3(1.0, 0.80, 0.26) * (0.55 + 0.45 * light), vLook.z * 0.55);
    float see = uShow;
    #ifdef GHOST
      float rim = 1.0 - abs(dot(n, toEye));
      c = mix(mix(vec3(0.20, 0.52, 0.88), c, 0.25) * (1.0 - 0.45 * uNight), vec3(0.75, 0.92, 1.0), 0.55 * rim * rim);
      if (vLook.z > 0.5) c = mix(c, vec3(1.0, 0.84, 0.34), 0.6);
      see *= 0.72 + 0.2 * rim;
    #endif
    gl_FragColor = vec4(mix(c, uHorizon, 0.92 * smoothstep(uFar * 0.4, uFar * 1.5, vDist)), see);
  }`;

/** The shadow, laid on the ground as if it were flat around each turbine. `aFoot` is where it stands, and `aLean` how the ground rises east and south. */
export const turbineShadowVertex = /* glsl */ `
  ${spot}
  attribute vec3 aFoot; attribute vec2 aLean; uniform vec3 uSun;
  void main() {
    vec3 out_, p = worldAt(out_); vLook = aLook;
    p -= uSun * ((p.y - aFoot.y - dot(aLean, p.xz - aFoot.xz)) / max(0.08, uSun.y - dot(aLean, uSun.xz)));
    p.y += 0.25;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    vDist = -mv.z; gl_Position = projectionMatrix * mv;
    // Drawn as if a little nearer, so that bumps in the ground and crops don't cover it.
    vec4 nearer = projectionMatrix * vec4(mv.xyz * (1.0 - min(0.35, 10.0 / max(1.0, length(mv.xyz)))), 1.0);
    if (nearer.w > 0.0) gl_Position.z = nearer.z / nearer.w * gl_Position.w;
  }`;
export const turbineShadowFragment = /* glsl */ `
  uniform float uStorm, uFar, uDark, uShow; uniform vec3 uGround; varying float vDist; varying vec4 vLook;
  void main() { gl_FragColor = vec4(vec3(0.13, 0.16, 0.24) * uGround, uShow * uDark * (1.0 - uStorm * 0.8) * (1.0 - smoothstep(uFar * 0.4, uFar, vDist))); }`;

/** The red lights that warn pilots after dark. All of them blink together. */
export const lampVertex = /* glsl */ `
  uniform float uScale, uDense, uNight, uFar; varying float vShow;
  void main() {
    vec4 mv = viewMatrix * vec4(position, 1.0); float d = -mv.z;
    vShow = uNight * (1.0 - smoothstep(uFar, uFar * 3.0, d));
    gl_Position = projectionMatrix * mv; gl_PointSize = max(uDense * 7.0, 5.0 * uScale / max(1.0, d));
    if (vShow < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;
export const lampFragment = /* glsl */ `
  uniform float uOn; varying float vShow;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4((vec3(1.0, 0.10, 0.05) * pow(max(0.0, 1.0 - r), 2.0) + vec3(1.0, 0.65, 0.5) * (1.0 - smoothstep(0.12, 0.32, r))) * vShow * uOn, 1.0);
  }`;
