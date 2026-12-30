import { painted } from "./sky.ts";

/** What everything in the sky shares. It is as far away as can be, so it only has a direction, and houses and hills are drawn over it. */
const sky = /* glsl */ `
  ${painted}
  uniform float uStorm, uNight, uThrough;
  /** How much of what is up there people see. Clouds hide it, but for whoever looks around the map shows what is behind them. */
  float seen(vec3 d) { return mix(mix(1., painted(d).a, uDrawn) * (1. - uStorm), 1., .8 * uThrough); }`;
const place = /* glsl */ `
  uniform float uScale, uDense;
  /** The size of the picture in pixels of the page. */
  vec2 page() { return 2. * uScale / uDense / vec2(projectionMatrix[0][0], projectionMatrix[1][1]); }
  const vec4 NOWHERE = vec4(2., 2., 2., 1.);
  /** Where a direction is on the picture. Its depth is always in the middle, so that nothing cuts it off. */
  vec4 toward(vec3 ahead) { vec4 at = projectionMatrix * vec4(ahead, 1.); at.z = 0.; return at; }`;

/** Stars, planets and the space station. */
export const starVertex = /* glsl */ `
  attribute vec4 aStar; // its color, and how bright it is as people who count stars say it: the brighter, the smaller the number
  attribute float aKind; // 0 for a star, 1 for a planet, 2 for the space station, 3 for one without the sun on it
  uniform mat3 uTurn; uniform float uTime;
  varying vec3 vInk; varying float vShow; flat varying vec2 vShape;
  ${sky} ${place}
  void main() {
    vec3 d = uTurn * position, ahead = mat3(viewMatrix) * d; float mag = aStar.w, faint = smoothstep(1., 5., mag), wide = 2.6 + 3.6 * pow(max(0., 4.6 - mag), .82);
    // The glow of a town and the thick air above the horizon swallow the faint ones first.
    float show = mix(1., .34, faint) * smoothstep(-.01, mix(.05, .42, faint), d.y) * smoothstep(mix(.25, .7, faint), mix(.7, 1., faint), uNight);
    // The air makes stars flicker, the more of it is in the way. Planets shine quietly.
    if (aKind < .5) show *= 1. - (.12 + .3 * smoothstep(.6, .05, d.y)) * (.5 + .5 * sin(uTime * (5. + 4. * fract(position.x * 91.7)) + position.y * 311.));
    if (aKind > 1.5) { show = smoothstep(-.02, .02, d.y); wide = aKind > 2.5 ? 13. : 22.; }
    vInk = aStar.rgb; vShow = show * (aKind > 1.5 ? 1. : seen(d)); vShape = vec2(wide, aKind);
    gl_PointSize = wide * uDense;
    gl_Position = ahead.z < 0. && vShow > .01 ? toward(ahead) : NOWHERE;
  }`;
export const starFragment = /* glsl */ `
  varying vec3 vInk; varying float vShow; flat varying vec2 vShape;
  void main() {
    float r = length(gl_PointCoord - .5) * 2., far = r * vShape.x * .5, core = .8 + vShape.x * .055;
    // Something bright looks larger to the eye, with a glow around it. In the shadow of the earth only a ring says where the station is.
    float light = vShape.y > 2.5 ? .8 * smoothstep(1.3, .3, abs(far - 4.6)) + .8 * smoothstep(1.6, .8, far) : exp(-far * far / (core * core)) + .36 * pow(max(0., 1. - r), 2.2);
    gl_FragColor = vec4(mix(vInk, vec3(1.), .5 * exp(-far * far * 1.4) * step(vShape.y, 2.5)) * light * vShow, 0.);
  }`;

/** The lines of the constellations, and the way of the space station. */
export const lineVertex = /* glsl */ `
  attribute vec3 aEnd; attribute vec2 aSide; attribute float aFigure;
  uniform mat3 uTurn; uniform vec4 uInk; uniform vec2 uMark; uniform float uApart, uShow;
  varying vec4 vInk; varying float vSide; flat varying float vWide;
  ${sky} ${place}
  void main() {
    vec3 a = uTurn * position, b = uTurn * aEnd, d = aSide.x < .5 ? a : b, way = b - a; bool marked = aFigure == uMark.x;
    // A line leaves the stars at both of its ends alone.
    way *= min(.2, uApart / length(way)); a += way; b -= way;
    a = mat3(viewMatrix) * a; b = mat3(viewMatrix) * b;
    const float LEAST = -.02;
    vWide = 1.1 + (marked ? 1.1 * uMark.y : 0.); vSide = aSide.y * (vWide * .5 + 1.);
    vInk = mix(uInk, vec4(1., .79, .3, .95), marked ? uMark.y : 0.);
    vInk.a *= uShow * smoothstep(-.02, .1, d.y) * smoothstep(.6, 1., uNight) * seen(normalize(d));
    if (a.z > LEAST && b.z > LEAST) { gl_Position = NOWHERE; return; }
    // What lies behind the eye would turn up on the wrong side.
    if (a.z > LEAST) a = mix(b, a, (LEAST - b.z) / (a.z - b.z)); else if (b.z > LEAST) b = mix(a, b, (LEAST - a.z) / (b.z - a.z));
    vec4 from = toward(a), to = toward(b), at = aSide.x < .5 ? from : to; vec2 all = page(), along = (to.xy / to.w - from.xy / from.w) * all; float far = length(along);
    along = far > 1e-4 ? along / far : vec2(1., 0.);
    at.xy += vec2(-along.y, along.x) * vSide * 2. / all * at.w;
    gl_Position = at;
  }`;
export const lineFragment = /* glsl */ `
  varying vec4 vInk; varying float vSide; flat varying float vWide;
  void main() { gl_FragColor = vec4(vInk.rgb * vInk.a * smoothstep(vWide * .5 + .6, vWide * .5 - .4, abs(vSide)), 0.); }`;

/** The moon, with the sun on the side where it really is. */
export const moonVertex = /* glsl */ `
  uniform vec3 uAt, uRight, uHigher; uniform float uHalf; varying vec2 vSpot; varying float vSeen;
  ${sky} ${place}
  void main() {
    vSpot = position.xy; vSeen = seen(uAt); vec3 ahead = mat3(viewMatrix) * (uAt + (uRight * vSpot.x + uHigher * vSpot.y) * uHalf);
    gl_Position = ahead.z < 0. ? toward(ahead) : NOWHERE;
  }`;
export const moonFragment = /* glsl */ `
  uniform sampler2D uFace; uniform vec3 uShines, uAt, uSky; uniform float uNight; varying vec2 vSpot; varying float vSeen;
  void main() {
    float r = length(vSpot), w = fwidth(r), disc = (1. - smoothstep(1. - w, 1., r)) * smoothstep(-.03, 0., uAt.y) * vSeen; if (disc < .004) discard;
    vec3 n = vec3(vSpot, sqrt(max(0., 1. - r * r))); float lit = smoothstep(-.03, .16, dot(n, uShines)), night = smoothstep(.1, .8, uNight);
    // Low over the horizon it is as red as the sun is there.
    vec3 light = mix(vec3(1., .74, .47), vec3(1., .985, .94), smoothstep(0., .24, uAt.y)) * mix(.42, 1., texture2D(uFace, vSpot * .5 + .5).r);
    // At night the dark part dims the stars behind it, and a little light from the earth shows it. By day only the bright part is there, as pale as the air in front of it.
    vec4 dark = mix(vec4(light * vec3(.075, .085, .11) + uSky * .3, .55), vec4(light, 1.), lit), pale = vec4(mix(light, vec3(.95, .97, 1.), .45), 1.) * lit * .66;
    gl_FragColor = mix(pale, dark, night) * disc;
  }`;

/** Names beside what they belong to, always upright and equally large. */
export const nameVertex = /* glsl */ `
  attribute vec3 aAt; attribute vec4 aCut, aBox; attribute vec4 aInk; varying vec2 vUv; varying vec4 vInk;
  ${place}
  void main() {
    vec3 ahead = mat3(viewMatrix) * aAt; vec4 at = toward(ahead); vInk = aInk; vUv = mix(aCut.xy, aCut.zw, position.xy);
    // Whole pixels of the screen keep the letters sharp.
    vec2 all = page() * uDense, corner = (at.xy / at.w * .5 + .5) * all + aBox.xy * uDense;
    at.xy = ((floor(corner + .5) + position.xy * floor(aBox.zw * uDense + .5)) / all * 2. - 1.) * at.w;
    gl_Position = ahead.z < 0. && aInk.a > .01 ? at : NOWHERE;
  }`;
export const nameFragment = /* glsl */ `
  uniform sampler2D uNames; varying vec2 vUv; varying vec4 vInk;
  // The picture holds the letters in one color and the dark around them in the other.
  void main() { vec2 much = texture2D(uNames, vUv).rg; gl_FragColor = vec4(vInk.rgb * much.r, max(much.r, much.g * .75)) * vInk.a; }`;
