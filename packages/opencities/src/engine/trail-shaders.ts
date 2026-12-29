import { nearer } from "./solar-shaders.ts";

/** How much of something shows through the haze, as for everything else on the map. */
export const haze = "uniform float uFar; float clear(float d) { return 1.0 - 0.9 * smoothstep(uFar * 0.32, uFar * 1.25, d); }";
/** Marks can give way to whoever comes close, because they would only hide what is there: the line around it between these distances in meters, and its light and its color between those. Around what people chose, light and color give way so many times as far away. The line and the light go by how far away each spot of them is, and the color by how far away the whole area is, because `overlay.ts` can only draw all of it or nothing. */
export const RING = [10, 40] as const, LIGHT = [40, 160] as const, CHOSEN = 4;
/** How much of such a mark shows from so many meters away, as a word of a shader. */
export const nearby = (away: string, [from, to]: readonly [number, number]) => `smoothstep(${from.toFixed(1)}, ${to.toFixed(1)}, ${away})`;
/** A route on the ground, as wide on the screen from everywhere. Routes that share a street lie side by side, by `aPlace.x` widths. */
export const trailVertex = /* glsl */ `
  attribute vec2 aSide; attribute vec3 aPlace; // how far beside the street, -1 or 1 for its two edges, and its width, below zero where it gives way up close
  attribute vec3 aColor; attribute vec3 aEdge; attribute float aRoute;
  #ifdef TIMED
  attribute float aAt; uniform float uNow; // a line that changes its color where something has passed it
  varying float vPassed;
  #endif
  uniform float uScale, uDense, uWide, uLeast, uLift, uChosen, uSee;
  varying vec3 vColor; varying vec3 vEdge; varying float vAcross; varying float vPixels; varying float vShow;
  ${haze}
  ${nearer}
  void main() {
    vec3 at = position + vec3(0.0, uLift, 0.0);
    float d = max(1.0, length((viewMatrix * vec4(at, 1.0)).xyz)), one = uChosen < -0.5 ? 0.0 : abs(aRoute - uChosen) < 0.5 ? 1.0 : -1.0;
    float room = max(uLeast, uWide * uDense * d / uScale), wide = room * abs(aPlace.z) * (1.0 + 0.3 * max(0.0, one));
    #ifdef TIMED
    vPassed = uNow - aAt;
    #endif
    vColor = aColor; vEdge = aEdge; vAcross = aPlace.y; vPixels = wide * uScale / (d * uDense); vShow = (one < -0.5 ? 0.3 : 1.0) * clear(d) * (aPlace.z < 0.0 ? step(0.5, uSee) * ${nearby("d", RING)} : 1.0); // one that gives way never shows through the house that it is about
    vec4 mv = viewMatrix * vec4(at + vec3(aSide.x, 0.0, aSide.y) * (aPlace.x * room * 2.05 + aPlace.y * wide), 1.0);
    pull(mv, uLift * 0.2 + 0.004 * d);
  }`;
export const trailFragment = /* glsl */ `
  uniform float uSee, uShow; varying vec3 vColor; varying vec3 vEdge; varying float vAcross; varying float vPixels; varying float vShow;
  #ifdef TIMED
  uniform vec3 uDone; varying float vPassed;
  #endif
  void main() {
    vec3 color = vColor;
    #ifdef TIMED
    if (vPassed > 0.0) color = uDone;
    #endif
    float edge = 1.0 - clamp(1.15 / vPixels, 0.2, 0.42), a = abs(vAcross), w = fwidth(vAcross);
    gl_FragColor = vec4(mix(color, vEdge, smoothstep(edge - w, edge + w, a)), uSee * uShow * vShow * (1.0 - smoothstep(1.0 - w, 1.0, a) * 0.6));
  }`;

/** The round sign of a numbered junction. It keeps its size on the screen and shrinks a little with distance. */
export const signVertex = /* glsl */ `
  attribute vec2 aCell; attribute float aOn; uniform float uDense, uShow, uNear; varying vec2 vCell; varying float vOn; varying float vShow;
  ${haze}
  void main() {
    vec4 mv = viewMatrix * vec4(position, 1.0); float d = length(mv.xyz);
    vCell = aCell; vOn = aOn; vShow = uShow * (1.0 - smoothstep(uNear * 0.8, uNear, d)) * clear(d);
    gl_Position = projectionMatrix * mv; gl_PointSize = uDense * mix(33.0, 24.0, smoothstep(1500.0, 9000.0, d)) * (1.0 + 0.25 * aOn);
    if (vShow < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;
export const signFragment = /* glsl */ `
  uniform sampler2D uText; uniform vec2 uGrid; varying vec2 vCell; varying float vOn; varying float vShow;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0, w = fwidth(r);
    float ink = texture2D(uText, (vCell + vec2(gl_PointCoord.x, 1.0 - gl_PointCoord.y)) / uGrid).r;
    vec3 c = mix(vec3(0.74, 0.07, 0.10), vec3(1.0), max(ink, smoothstep(0.80 - w, 0.80 + w, r)));
    if (vOn > 0.5) c = mix(c, vec3(1.0, 0.80, 0.22), smoothstep(0.80 - w, 0.80 + w, r));
    gl_FragColor = vec4(c, vShow * (1.0 - smoothstep(1.0 - 2.0 * w, 1.0, r)));
  }`;
