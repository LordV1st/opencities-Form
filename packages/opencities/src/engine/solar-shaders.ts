import { fog, sunlight } from "./shaders.ts";

/** Draws a corner as if it were a little nearer, so that a roof just below it never flickers through from far away. */
export const nearer = /* glsl */ `
  void pull(vec4 mv, float by) {
    gl_Position = projectionMatrix * mv;
    vec4 close = projectionMatrix * vec4(mv.xyz * (1.0 - min(0.3, by / max(1.0, length(mv.xyz)))), 1.0);
    if (close.w > 0.0) gl_Position.z = close.z / close.w * gl_Position.w;
  }`;
export const panelVertex = /* glsl */ `
  attribute vec2 aCell; attribute vec4 aLook; attribute vec3 aSize;
  varying vec2 vCell; flat varying vec4 vLook; flat varying vec3 vSize; varying vec3 vOut; varying vec3 vPos; varying float vDist;
  ${nearer}
  void main() {
    vCell = aCell; vLook = aLook; vSize = vec3(aSize.xy * 0.02, aSize.z); vOut = normal; vPos = position;
    vec4 mv = viewMatrix * vec4(position, 1.0);
    vDist = -mv.z; pull(mv, 0.05 + 0.003 * vDist);
  }`;
/** Glass over dark cells, in a frame. What isn't built yet is see-through and blue. */
export const panelFragment = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform vec3 uSky; uniform vec3 uMid; uniform float uStorm; uniform float uOn; uniform float uShow;
  varying vec2 vCell; flat varying vec4 vLook; flat varying vec3 vSize; varying vec3 vOut; varying vec3 vPos; varying float vDist;
  // How much of a pixel this wide falls between a and b in each repeat. Far away it settles on the average, so frames and wires never shimmer.
  float upTo(float x, float a, float b) { return floor(x) * (b - a) + clamp(fract(x) - a, 0.0, b - a); }
  float band(float x, float a, float b, float w) { w = max(w, 0.0005); return (upTo(x + w * 0.5, a, b) - upTo(x - w * 0.5, a, b)) / w; }
  float within(vec2 p, vec2 edge, vec2 w) { return band(p.x, edge.x, 1.0 - edge.x, w.x) * band(p.y, edge.y, 1.0 - edge.y, w.y); }
  vec3 dice(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
  // Old blue cells are cut from many crystals, and each one shines differently.
  float crystal(vec2 p) {
    vec2 on = floor(p), in1 = fract(p); float near = 9.0, tone = 0.0;
    for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) { vec2 c = vec2(float(i), float(j)); vec3 d = dice(on + c); float far = length(c + d.xy - in1); if (far < near) { near = far; tone = d.z; } }
    return tone;
  }
  void main() {
    vec3 n = normalize(vOut), eye = normalize(cameraPosition - vPos);
    bool back = dot(n, eye) < 0.0, metal = vLook.w > 0.5;
    if (back && vLook.y > 0.5) discard;
    vec3 face = back ? -n : n;
    lookAround(vPos, face, vPos);
    float sun = max(dot(face, uSun), 0.0) * (1.0 - uStorm * 0.75);
    #ifdef PHOTO
    if (sun > 0.0 && !back) sun *= reached(vPos, face);
    #endif
    vec3 light = skylit(uShade * overcast(mix(vec3(0.50, 0.54, 0.62), vec3(0.64, 0.68, 0.75), 0.5 + 0.5 * face.y), uStorm), face) + uBeam * sun * 0.62;
    // From here on, x runs along the short side of a module and y along its long one. 1 is a whole module.
    float kind = vLook.x; bool upright = vSize.y >= vSize.x, half2 = kind > 1.5;
    vec2 m = upright ? vCell : vCell.yx, meters = upright ? vSize.xy : vSize.yx, px = fwidth(m), here = fract(m);
    if (metal) { m = px = here = vec2(0.5); meters = vec2(1.0); }
    vec3 luck = mix(vec3(0.5), dice(floor(m) + vSize.z * 7.0), 1.0 - smoothstep(0.25, 0.8, max(px.x, px.y)));
    vec3 cell = kind < 0.5 ? vec3(0.080, 0.128, 0.250) : kind < 1.5 ? vec3(0.048, 0.068, 0.128) : vec3(0.027, 0.031, 0.045);
    vec3 frame = kind > 1.5 && kind < 2.5 ? vec3(0.060, 0.063, 0.070) : vec3(0.66, 0.68, 0.70);
    vec3 sheet = kind < 1.5 ? vec3(0.62, 0.64, 0.66) : kind < 2.5 ? vec3(0.052, 0.055, 0.064) : vec3(0.36, 0.38, 0.41), wire = vec3(0.60, 0.62, 0.65);
    cell *= 1.0 + (luck.x - 0.5) * (kind < 0.5 ? 0.30 : 0.18);
    // A slit between two modules, the frame, a border, and then the cells: six across, cut in half since about 2019.
    float body = within(m, 0.007 / meters, px), inside = within(m, 0.034 / meters, px);
    vec2 border = 0.050 / meters, many = vec2(6.0, max(1.0, floor(6.0 * meters.y / meters.x + 0.5)) * (half2 ? 2.0 : 1.0)), at = (here - border) / (1.0 - 2.0 * border) * many, wide = px / (1.0 - 2.0 * border) * many;
    float cells = within(m, border, px) * band(at.x, 0.010, 0.990, wide.x) * band(at.y, half2 ? 0.018 : 0.010, half2 ? 0.982 : 0.990, wide.y);
    if (half2) cells *= 1.0 - band(m.y, 0.5 - 0.007 / meters.y, 0.5 + 0.007 / meters.y, px.y);
    // Round corners of cells that were sawn from one crystal.
    if (kind > 0.5 && kind < 1.5) { vec2 off = abs(fract(at) - 0.5); float soft = wide.x + wide.y; cells *= 1.0 - (1.0 - smoothstep(0.2, 0.6, soft)) * clamp((off.x + off.y - 0.92) / max(soft, 0.001) + 0.5, 0.0, 1.0); }
    float fine = 1.0 - smoothstep(0.004, 0.022, max(px.x * meters.x, px.y * meters.y));
    if (kind < 0.5 && fine > 0.0) cell *= mix(1.0, 0.66 + 0.72 * crystal((m + luck.yz * 9.0) * meters * 34.0), fine);
    float bars = kind < 0.5 ? 3.0 : kind < 1.5 ? 4.0 : 9.0, silver = band(at.x * bars, kind > 1.5 ? 0.484 : 0.476, kind > 1.5 ? 0.516 : 0.524, wide.x * bars);
    vec3 c = mix(sheet, mix(cell, wire, silver * (kind > 1.5 ? 0.45 : 0.8)), cells);
    c = mix(mix(vec3(0.022, 0.024, 0.030), frame, body), c, inside);
    // The clamps that hold two modules at a time.
    float clamps = (1.0 - band(m.x, 0.020 / meters.x, 1.0 - 0.020 / meters.x, px.x)) * (band(m.y, 0.22 - 0.035 / meters.y, 0.22 + 0.035 / meters.y, px.y) + band(m.y, 0.78 - 0.035 / meters.y, 0.78 + 0.035 / meters.y, px.y));
    c = mix(c, vec3(0.62, 0.64, 0.66), clamps);
    float glass = inside * (1.0 - clamps);
    if (metal) { c = vec3(0.58, 0.60, 0.62); glass = 0.0; }
    else if (back) {
      // Behind, a white or dark sheet, or glass that lets the cells show, with the box where the cables leave.
      vec3 rear = kind < 1.5 ? vec3(0.74, 0.75, 0.76) : kind < 2.5 ? vec3(0.09) : mix(vec3(0.42, 0.44, 0.46), vec3(0.10, 0.11, 0.13), cells);
      vec2 q = half2 ? vec2(abs(here.x - 0.5) < 0.17 ? here.x - 0.5 : abs(here.x - 0.5) - 0.34, here.y - 0.5) : here - vec2(0.5, 0.90);
      vec2 near2 = 1.0 - smoothstep(vec2(0.0), max(px * meters, 0.002), abs(q * meters) - (half2 ? vec2(0.035, 0.03) : vec2(0.06, 0.05)));
      rear = mix(rear, vec3(0.035), near2.x * near2.y * (1.0 - smoothstep(0.05, 0.3, max(px.x, px.y))));
      c = mix(mix(vec3(0.05), frame, body), rear, inside); glass = 0.0;
    }
    vec3 lit = c * light;
    if (glass > 0.0) {
      // No two modules lie exactly alike, so each mirrors another bit of the sky.
      vec3 tip = normalize(n + (luck - 0.5) * 0.045), r = reflect(-eye, tip);
      vec3 mirrored = mix(mix(uHorizon, uMid, smoothstep(0.0, 0.55, r.y)), uSky, smoothstep(0.5, 1.1, r.y) * (1.0 - uStorm));
      float graze = pow(1.0 - max(dot(tip, eye), 0.0), 4.0);
      lit = mix(lit, mirrored, glass * (0.06 + 0.55 * graze));
      lit += uGlare * glass * (1.0 - uStorm) * (0.9 * pow(max(dot(r, uDisc), 0.0), 260.0) + 0.10 * pow(max(dot(r, uDisc), 0.0), 18.0));
    }
    if (!back) lit = mix(lit, vec3(0.92, 0.94, 0.97) * light, uSnow * 0.75 * smoothstep(0.5, 0.8, n.y));
    // With the layer open they stand out, and the chosen plant is golden. From close by, people see their real colors.
    float away = smoothstep(25.0, 110.0, vDist), shown = (back ? 0.4 : 1.0) * away, plain = 0.4 + 0.6 * inside;
    lit = mix(lit, vec3(0.10, 0.50, 0.98) * (0.45 + 0.55 * light), shown * uOn * (0.22 + 0.36 * smoothstep(120.0, 900.0, vDist)) * plain);
    lit = mix(lit, vec3(1.0, 0.78, 0.20) * (0.5 + 0.5 * light), shown * step(0.5, vLook.z) * (0.52 + 0.33 * smoothstep(60.0, 500.0, vDist)) * plain);
    float see = uShow;
    #ifdef GHOST
      lit = mix(vec3(0.25, 0.62, 0.98) * (1.0 - 0.45 * uNight), lit, 0.18);
      lit = mix(lit, vec3(1.0, 0.84, 0.34), step(0.5, vLook.z) * 0.6 * away);
      see *= 0.62 + 0.3 * (1.0 - inside);
    #endif
    gl_FragColor = vec4(haze(lit, vDist), see);
  }`;

/** The shadow of modules, laid on the roof or the ground below them. `aBase` is which way that faces, and how high above it a corner is. */
export const panelShadowVertex = /* glsl */ `
  attribute vec4 aBase; uniform vec3 uSun; uniform vec2 uPull; varying float vDist; varying float vSunny;
  ${nearer}
  void main() {
    float toward = dot(aBase.xyz, uSun);
    vec4 mv = viewMatrix * vec4(position - uSun * (aBase.w / max(0.12, toward)), 1.0);
    vSunny = smoothstep(0.02, 0.2, toward); vDist = -mv.z; pull(mv, uPull.x + uPull.y * vDist);
  }`;
export const panelShadowFragment = /* glsl */ `
  uniform float uStorm, uDark, uEnd; uniform vec3 uGround; varying float vDist; varying float vSunny;
  void main() { gl_FragColor = vec4(vec3(0.13, 0.16, 0.24) * uGround, uDark * vSunny * (1.0 - uStorm * 0.8) * (1.0 - smoothstep(uEnd * 0.4, uEnd, vDist))); }`;

/** Rails, beams, clamps and the edges of modules, up close. `aKind` is 0 for aluminum, 1 for a black frame, 2 for concrete and 3 for zinc-coated steel, and 0.5 more in the shade below. */
export const fittingVertex = /* glsl */ `
  attribute float aKind; varying vec3 vOut; varying float vDist; flat varying float vKind;
  ${nearer}
  void main() {
    vec4 mv = viewMatrix * vec4(position, 1.0);
    vOut = normal; vKind = aKind * 0.5; vDist = -mv.z; pull(mv, 0.045 + 0.003 * vDist);
  }`;
export const fittingFragment = /* glsl */ `
  ${fog}
  uniform float uStorm; varying vec3 vOut; varying float vDist; flat varying float vKind;
  void main() {
    vec3 n = normalize(vOut); float kind = floor(vKind), below = step(0.4, fract(vKind));
    vec3 c = kind < 0.5 ? vec3(0.66, 0.68, 0.70) : kind < 1.5 ? vec3(0.065, 0.068, 0.076) : kind < 2.5 ? vec3(0.55, 0.54, 0.51) : vec3(0.48, 0.50, 0.52);
    vec3 light = uShade * (0.50 + 0.18 * n.y) + uBeam * 0.62 * max(dot(n, uSun), 0.0) * (1.0 - uStorm * 0.75);
    gl_FragColor = vec4(haze(c * light * mix(1.0, 0.55, below), vDist), 1.0);
  }`;

/** Short grass between and under the tables of a solar park, over the photo, which shows the real tables there. */
export const lawnVertex = /* glsl */ `
  attribute vec2 aEdge; varying vec2 vEdge; varying vec3 vPos; varying vec3 vOut; varying float vDist;
  ${nearer}
  void main() {
    vEdge = aEdge; vPos = position; vOut = normal;
    vec4 mv = viewMatrix * vec4(position, 1.0);
    vDist = -mv.z; pull(mv, 0.25 + 0.003 * vDist);
  }`;
export const lawnFragment = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform float uStorm; varying vec2 vEdge; varying vec3 vPos; varying vec3 vOut; varying float vDist;
  float dice(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1.0, 0.0)), f.x), mix(dice(i + vec2(0.0, 1.0)), dice(i + 1.0), f.x), f.y); }
  void main() {
    // The edge is ragged. Where two pieces meet, one covers the other's.
    float large = soft(vPos.xz * 0.11), mid = soft(vPos.xz * 0.9);
    if (min(vEdge.x, vEdge.y) < 0.15 + 0.9 * mid) discard;
    float close = 1.0 - smoothstep(25.0, 110.0, vDist), tuft = mix(0.5, soft(vPos.xz * 7.0) * 0.55 + soft(vPos.xz * 23.0) * 0.45, close);
    vec3 c = mix(vec3(0.385, 0.440, 0.265), vec3(0.535, 0.510, 0.365), smoothstep(0.35, 0.85, large * 0.6 + mid * 0.4));
    c *= 0.72 + 0.56 * tuft;
    c = mix(c, vec3(0.90, 0.92, 0.95), uSnow * 0.8);
    #ifdef PHOTO
    c = onGround(c, vPos, vDist < 1600.0 ? mix(unblocked(vPos, normalize(vOut)), 1.0, smoothstep(1200.0, 1600.0, vDist)) : 1.0, uStorm, vec3(0.0));
    #else
    c *= uGround;
    #endif
    gl_FragColor = vec4(haze(c, vDist), 1.0);
  }`;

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
