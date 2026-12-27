import { fog, sunlight } from "./shaders.ts";

/** Draws a corner as if it were a little nearer, so that a roof just below it never flickers through from far away. */
const nearer = /* glsl */ `
  void pull(vec4 mv, float by) {
    gl_Position = projectionMatrix * mv;
    vec4 close = projectionMatrix * vec4(mv.xyz * (1.0 - min(0.3, by / max(1.0, length(mv.xyz)))), 1.0);
    if (close.w > 0.0) gl_Position.z = close.z / close.w * gl_Position.w;
  }`;
export const panelVertex = /* glsl */ `
  attribute vec2 aCell; attribute vec4 aLook;
  varying vec2 vCell; flat varying vec4 vLook; varying vec3 vOut; varying vec3 vPos; varying float vDist;
  ${nearer}
  void main() {
    vCell = aCell; vLook = aLook; vOut = normal; vPos = position;
    vec4 mv = viewMatrix * vec4(position, 1.0);
    vDist = -mv.z; pull(mv, 0.05 + 0.003 * vDist);
  }`;
/** Glass over dark cells, in a frame. What isn't built yet is see-through and blue. */
export const panelFragment = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform vec3 uSky; uniform vec3 uMid; uniform float uStorm; uniform float uOn; uniform float uShow;
  varying vec2 vCell; flat varying vec4 vLook; varying vec3 vOut; varying vec3 vPos; varying float vDist;
  // How much of a pixel this wide falls between a and b in each repeat. Far away it settles on the average, so frames never shimmer.
  float upTo(float x, float a, float b) { return floor(x) * (b - a) + clamp(fract(x) - a, 0.0, b - a); }
  float band(float x, float a, float b, float w) { w = max(w, 0.0005); return (upTo(x + w * 0.5, a, b) - upTo(x - w * 0.5, a, b)) / w; }
  void main() {
    vec3 n = normalize(vOut), eye = normalize(cameraPosition - vPos);
    bool back = dot(n, eye) < 0.0, metal = vLook.w > 0.5;
    if (back && vLook.y > 0.5) discard;
    vec3 face = back ? -n : n;
    float sun = max(dot(face, uSun), 0.0) * (1.0 - uStorm * 0.75);
    #ifdef PHOTO
    if (sun > 0.0 && !back) sun *= reached(vPos, face);
    #endif
    vec3 light = uShade * mix(vec3(0.50, 0.54, 0.62), vec3(0.64, 0.68, 0.75), 0.5 + 0.5 * face.y) + uBeam * sun * 0.62;
    vec3 cell = vLook.x < 0.5 ? vec3(0.125, 0.175, 0.285) : vLook.x < 1.5 ? vec3(0.075, 0.105, 0.165) : vec3(0.040, 0.047, 0.066);
    vec3 frame = vLook.x < 0.5 ? vec3(0.74, 0.76, 0.78) : vLook.x < 1.5 ? vec3(0.62, 0.64, 0.67) : vec3(0.13, 0.135, 0.145);
    vec2 px = fwidth(vCell);
    float size = max(px.x, px.y), inside = band(vCell.x, 0.022, 0.978, px.x) * band(vCell.y, 0.016, 0.984, px.y);
    vec3 c = cell;
    // The cells of a module, with silver lines between them, up close.
    float close = 1.0 - smoothstep(0.012, 0.05, size);
    if (close > 0.0) {
      vec2 at = (fract(vCell) - vec2(0.022, 0.016)) / vec2(0.956, 0.968) * vec2(6.0, 10.0), wide = px * vec2(6.0, 10.0);
      float line = 1.0 - band(at.x, 0.02, 0.98, wide.x) * band(at.y, 0.02, 0.98, wide.y), wire = band(at.x * 3.0, 0.45, 0.55, wide.x * 3.0);
      c = mix(c, frame * 0.55, close * (0.55 * line + 0.22 * wire));
    }
    c = mix(frame, c, inside);
    float glass = inside;
    if (metal || back) { c = metal ? vec3(0.58, 0.60, 0.62) : mix(vec3(0.60), vec3(0.78, 0.79, 0.80), inside); glass = 0.0; }
    vec3 lit = c * light;
    if (glass > 0.0) {
      vec3 r = reflect(-eye, n);
      vec3 mirrored = mix(mix(uHorizon, uMid, smoothstep(0.0, 0.55, r.y)), uSky, smoothstep(0.5, 1.1, r.y) * (1.0 - uStorm));
      float graze = pow(1.0 - max(dot(n, eye), 0.0), 4.0);
      lit = mix(lit, mirrored, glass * (0.07 + 0.55 * graze));
      lit += uGlare * glass * (1.0 - uStorm) * (0.9 * pow(max(dot(r, uDisc), 0.0), 260.0) + 0.10 * pow(max(dot(r, uDisc), 0.0), 18.0));
    }
    if (!back) lit = mix(lit, vec3(0.92, 0.94, 0.97) * light, uSnow * 0.75 * smoothstep(0.5, 0.8, n.y));
    // With the layer open they stand out, and the chosen plant is golden.
    float shown = back ? 0.4 : 1.0;
    lit = mix(lit, vec3(0.10, 0.50, 0.98) * (0.45 + 0.55 * light), shown * uOn * (0.28 + 0.30 * smoothstep(150.0, 900.0, vDist)) * (0.4 + 0.6 * inside));
    lit = mix(lit, vec3(1.0, 0.78, 0.20) * (0.5 + 0.5 * light), shown * step(0.5, vLook.z) * (0.70 + 0.15 * smoothstep(150.0, 900.0, vDist)) * (0.5 + 0.5 * inside));
    float see = uShow;
    #ifdef GHOST
      lit = mix(vec3(0.25, 0.62, 0.98) * (1.0 - 0.45 * uNight), lit, 0.18);
      if (vLook.z > 0.5) lit = mix(lit, vec3(1.0, 0.84, 0.34), 0.6);
      see *= 0.62 + 0.3 * (1.0 - inside);
    #endif
    gl_FragColor = vec4(haze(lit, vDist), see);
  }`;

/** The shadow of tables and car park roofs, laid on the ground below them. */
export const panelShadowVertex = /* glsl */ `
  attribute float aLow; uniform vec3 uSun; varying float vDist;
  ${nearer}
  void main() {
    vec3 p = position - uSun * ((position.y - aLow) / max(0.12, uSun.y));
    p.y = aLow + 0.12;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    vDist = -mv.z; pull(mv, 0.4 + 0.004 * vDist);
  }`;
export const panelShadowFragment = /* glsl */ `
  uniform float uStorm, uFar, uDark; uniform vec3 uGround; varying float vDist;
  void main() { gl_FragColor = vec4(vec3(0.13, 0.16, 0.24) * uGround, uDark * (1.0 - uStorm * 0.8) * (1.0 - smoothstep(uFar * 0.4, uFar, vDist))); }`;

export const postVertex = /* glsl */ `
  varying vec3 vOut; varying float vDist;
  void main() {
    vec4 mv = viewMatrix * instanceMatrix * vec4(position, 1.0);
    vOut = normal; vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
export const postFragment = /* glsl */ `
  ${fog}
  uniform float uStorm; varying vec3 vOut; varying float vDist;
  void main() {
    vec3 n = normalize(vOut);
    gl_FragColor = vec4(haze(vec3(0.50, 0.52, 0.54) * (uShade * 0.55 + uBeam * 0.4 * max(dot(n, uSun), 0.0) * (1.0 - uStorm * 0.75)), vDist), 1.0);
  }`;

/** A dot over each plant while the layer is open, as large as its power. Up close the modules show themselves, so it fades. */
export const dotVertex = /* glsl */ `
  attribute vec3 aDot; // its width in pixels, 1 when chosen, 1 when planned
  uniform float uDense, uOn, uShow; varying float vShow; flat varying vec2 vKind;
  ${nearer}
  void main() {
    vec4 mv = viewMatrix * vec4(position, 1.0); float d = length(mv.xyz);
    vKind = aDot.yz; vShow = uOn * smoothstep(420.0, 900.0, d) * (aDot.z > 0.5 ? uShow : 1.0);
    pull(mv, 30.0 + d * 0.02);
    gl_PointSize = uDense * aDot.x * (1.0 + 0.25 * aDot.y) * mix(1.0, 0.72, smoothstep(3000.0, 9000.0, d));
    if (vShow < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;
export const dotFragment = /* glsl */ `
  varying float vShow; flat varying vec2 vKind;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0, w = fwidth(r);
    vec3 c = vKind.x > 0.5 ? vec3(1.0, 0.80, 0.22) : vKind.y > 0.5 ? vec3(0.56, 0.80, 1.0) : vec3(0.07, 0.42, 0.90);
    c = mix(c, vec3(1.0), smoothstep(0.74 - w, 0.74 + w, r));
    gl_FragColor = vec4(c, vShow * (1.0 - smoothstep(1.0 - 2.0 * w, 1.0, r)));
  }`;
