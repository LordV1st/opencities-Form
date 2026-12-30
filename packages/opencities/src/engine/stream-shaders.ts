import { nearer } from "./solar-shaders.ts";
import { haze } from "./trail-shaders.ts";

/** How many meters right of the middle of its road the first line lies, as cars do. Each line is some pixels farther out, so those who come never cover those who go, from far away or from close by. */
const LANE = 1.8;
/** A spot on the right side of a road, `beside` pixels from its middle. `side` points to the right there. */
const lane = /* glsl */ `
  uniform float uScale, uDense;
  ${haze}
  ${nearer}
  float pixel(vec3 at) { return uDense * max(1.0, length((viewMatrix * vec4(at, 1.0)).xyz)) / uScale; }
  vec3 onLane(vec3 at, vec2 side, float beside) { return at + vec3(side.x, 0.0, side.y) * (${LANE.toFixed(1)} + beside * pixel(at)); }
  // It lies on the road, and never dips into a hill that is drawn coarser. Places may be farther away than the camera draws anything. Their lights still show, behind everything else.
  void lay(vec4 mv) { pull(mv, 0.6 + 0.004 * length(mv.xyz)); gl_Position.z = min(gl_Position.z, gl_Position.w * 0.99999); }`;
/** At night the lights add up, so a busy road is brighter. By day they cover what is behind them, because nothing glows against a bright ground. */
const shine = /* glsl */ `
  uniform float uNight;
  void shine(vec3 ink, float see) { if (see < 0.003) discard; gl_FragColor = vec4(ink * see, see * mix(1.0, 0.7, uNight)); }`;

/** The line along a road, wider the more people take it. Its corners come from `shapeOf` in `ribbon.ts`: how many pixels beside the road its middle lies, -1 or 1 for its two edges, and half its width in pixels. */
export const roadVertex = /* glsl */ `
  attribute vec2 aSide; attribute vec3 aPlace, aColor; varying vec3 vInk; varying float vAcross; varying float vSee;
  ${lane}
  void main() {
    vInk = aColor; vAcross = aPlace.y;
    vec3 at = onLane(position, aSide, aPlace.x) + vec3(aSide.x, 0.0, aSide.y) * aPlace.y * aPlace.z * pixel(position);
    vec4 mv = viewMatrix * vec4(at, 1.0); vSee = clear(length(mv.xyz));
    lay(mv);
  }`;
export const roadFragment = /* glsl */ `
  uniform float uSee; varying vec3 vInk; varying float vAcross; varying float vSee;
  ${shine}
  void main() { shine(vInk, uSee * vSee * (1.0 - smoothstep(0.45, 1.0, abs(vAcross)))); }`;

/** A light and the way it has just come. `position.x` goes from the light, 0, to the end of its tail, 1, and `position.y` across. Where `position.z` is 1, it is a corner of the round glow around the light. */
export const lightVertex = /* glsl */ `
  attribute vec4 aHead, aTail, aSides; attribute vec3 aInk; // where the light is and how many pixels beside the road, where it was a moment ago and how much it shows, and which way is right at both
  varying vec3 vInk; varying vec2 vAt; varying float vSee; flat varying float vRound;
  ${lane}
  void main() {
    vRound = position.z; vInk = aInk; vAt = position.xy; vSee = aTail.w;
    vec3 head = onLane(aHead.xyz, aSides.xy, aHead.w);
    vec4 mv = viewMatrix * vec4(head, 1.0); float d = length(mv.xyz), one = max(0.5, pixel(head) * mix(1.7, 1.0, smoothstep(1000.0, 9000.0, d))); vSee *= clear(d);
    // The glow ends at 0.9, so its corners need not be farther out.
    if (vRound > 0.5) { vAt *= 0.9; mv.xy += vAt * one * 5.0; }
    else {
      vec4 end = viewMatrix * vec4(onLane(aTail.xyz, aSides.zw, aHead.w), 1.0);
      vec3 across = normalize(cross(mv.xyz - end.xyz + vec3(0.0, 0.001, 0.0), mv.xyz));
      mv.xyz = mix(mv.xyz, end.xyz, position.x) + across * position.y * one * mix(1.5, 0.6, position.x);
    }
    lay(mv);
  }`;
export const lightFragment = /* glsl */ `
  uniform float uSee; varying vec3 vInk; varying vec2 vAt; varying float vSee; flat varying float vRound;
  ${shine}
  void main() {
    float off = length(vAt), core = vRound > 0.5 ? smoothstep(0.42, 0.12, off) : 0.0;
    float see = vRound > 0.5 ? max(core, 0.28 * (1.0 - off) * (1.0 - off) * step(off, 1.0)) : (1.0 - vAt.x) * (1.0 - smoothstep(0.5, 1.0, abs(vAt.y))) * 0.62;
    shine(mix(vInk, vec3(1.0), core * 0.35 * uNight), uSee * vSee * see);
  }`;
