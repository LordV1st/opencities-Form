/** How many pieces the tail of a light has, so that it bends with its way. */
export const PIECES = 3;
/** How long the tail of a light is, in meters. */
export const TAIL = 620;
/** A light with its tail, on its way between the city and a place around it. All lights of a stream follow the same arch, a little beside each other. Each leaves it only close to where it starts and where it ends.
 * `position.x` goes from the head, 0, to the end of the tail, 1, and `position.y` across. Where `position.z` is 1, it is a corner of the round glow around the head. */
export const streamVertex = /* glsl */ `
  attribute vec3 aCity, aPlace, aInk; attribute vec2 aLane; attribute vec4 aTrip; // to the right and up from the middle of the stream, in meters. When it starts, which part of the round its way takes, the number of its stream, and whether it goes into the city
  uniform vec4 uPlaces[PLACES]; // where the middle of each place is, and how much its lights show
  uniform float uScale, uDense, uClock, uBack; uniform vec3 uCity; // the middle of the city
  varying vec3 vInk; varying vec2 vAt; varying float vSee; flat varying float vRound;
  vec3 onWay(float far, vec3 from, vec3 to, vec3 aside, vec3 start, vec3 end) {
    float t = clamp(far, 0.0, 1.0); t = mix(t, smoothstep(0.0, 1.0, t), 0.35);
    float s = 1.0 - t, mid = 4.0 * s * t;
    return mix(from, to, t) + vec3(aside.x * (2.0 - mid), aside.y, aside.z * (2.0 - mid)) * mid + start * s * s * s * s + end * t * t * t * t;
  }
  void main() {
    vec4 place = uPlaces[int(aTrip.z)];
    float gone = fract(uClock + aTrip.x) / aTrip.y, tail = min(0.1, TAIL / distance(place.xyz, uCity));
    vSee = place.w * smoothstep(0.0, 0.06, gone) * (1.0 - smoothstep(1.0, 1.0 + tail, gone));
    // Most of them wait for their turn.
    if (gone > 1.0 + tail || place.w < 0.004) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
    bool into = (aTrip.w > 0.5) != (uBack > 0.5);
    vec3 from = into ? place.xyz : uCity, to = into ? uCity : place.xyz, start = (into ? aPlace : aCity) - from, end = (into ? aCity : aPlace) - to;
    // Like cars, each stream keeps to its right, so those that come never meet those that go.
    vec3 aside = normalize(vec3(from.z - to.z, 0.0, to.x - from.x)) * aLane.x + vec3(0.0, aLane.y, 0.0);
    float back = gone - position.x * tail;
    vec4 mv = viewMatrix * vec4(onWay(back, from, to, aside, start, end), 1.0);
    float wide = uDense * max(1.0, -mv.z) / uScale;
    vRound = position.z; vInk = aInk; vAt = position.xy;
    // The glow ends at 0.9, so its corners need not be farther out.
    if (vRound > 0.5) { vAt *= 0.9; mv.xy += vAt * wide * 6.0; }
    else {
      vec4 ahead = viewMatrix * vec4(onWay(back + 0.01, from, to, aside, start, end), 1.0), behind = viewMatrix * vec4(onWay(back - 0.01, from, to, aside, start, end), 1.0);
      mv.xyz += normalize(cross(ahead.xyz - behind.xyz + vec3(0.0, 0.001, 0.0), mv.xyz)) * position.y * wide * mix(1.5, 0.6, position.x);
    }
    gl_Position = projectionMatrix * mv;
    // Places may be farther away than the camera draws anything. Their lights still show, behind everything else.
    gl_Position.z = min(gl_Position.z, gl_Position.w * 0.99999);
  }`;
/** At night the lights add up, so a busy stream is brighter. By day they cover what is behind them, because nothing glows against a bright ground. */
export const streamFragment = /* glsl */ `
  uniform float uNight; varying vec3 vInk; varying vec2 vAt; varying float vSee; flat varying float vRound;
  void main() {
    float off = length(vAt), core = vRound > 0.5 ? smoothstep(0.42, 0.12, off) : 0.0;
    float see = vRound > 0.5 ? max(core, 0.28 * (1.0 - off) * (1.0 - off) * step(off, 1.0)) : (1.0 - vAt.x) * (1.0 - vAt.x) * (1.0 - smoothstep(0.5, 1.0, abs(vAt.y))) * 0.62;
    see *= vSee;
    if (see < 0.003) discard;
    gl_FragColor = vec4(mix(vInk, vec3(1.0), core * 0.3 * uNight) * see, see * mix(1.0, 0.12, uNight));
  }`;
