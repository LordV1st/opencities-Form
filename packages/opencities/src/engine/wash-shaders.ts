import { fog, opened } from "./shaders.ts";

/** How many meters the colors rise over the ground at a spot, between the picture before and this one. `uUp` holds what the largest number stands for in each of them, and how far two waves are apart in height. */
const risen = /* glsl */ `
  uniform sampler2D uFromRise, uToRise; uniform vec4 uFromBox, uToBox; uniform vec3 uUp; uniform float uTurn;
  float risenIn(sampler2D heights, vec4 box, float up, vec2 at) { vec2 uv = (at - box.xy) * box.zw, inside = step(abs(uv - 0.5), vec2(0.5)); return up * inside.x * inside.y * texture2D(heights, uv).r; }
  float risen(vec2 at) { float now = risenIn(uToRise, uToBox, uUp.y, at); return uTurn < 1.0 ? mix(risenIn(uFromRise, uFromBox, uUp.x, at), now, smoothstep(0.0, 1.0, uTurn)) : now; }
`;

/** The shape of the ground, or of a blanket that lies over it. */
export const washVertex = /* glsl */ `
  ${risen}
  uniform float uLifted;
  varying vec3 vPos; varying float vDist;
  void main() {
    vPos = position;
    if (uLifted > 0.0) vPos.y += uLifted * risen(position.xz);
    vec4 mv = modelViewMatrix * vec4(vPos, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

export const washFragment = /* glsl */ `
  ${fog}
  ${opened}
  ${risen}
  uniform sampler2D uFrom, uTo, uDrift, uNoise; uniform vec4 uDriftBox; uniform vec3 uMist, uMark; uniform float uBlows, uTime, uSee, uBehind, uLifted, uStep;
  varying vec3 vPos; varying float vDist;
  /** Rounds off the pixels of a picture, which are as large as a house: a smooth curve through four by four of them, in four looks. Past its edge there is nothing. */
  vec4 soft(sampler2D from, vec4 box) {
    vec2 uv = (vPos.xz - box.xy) * box.zw, size = vec2(textureSize(from, 0)), inside = step(abs(uv - 0.5), vec2(0.5));
    vec2 at = uv * size - 0.5, f = fract(at), base = at - f;
    vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0, w3 = f * f * f / 6.0, w2 = 1.0 - w0 - w1 - w3, a = w0 + w1, b = w2 + w3;
    vec2 p = (base - 0.5 + w1 / a) / size, q = (base + 1.5 + w3 / b) / size;
    return inside.x * inside.y * ((texture2D(from, p) * a.x + texture2D(from, vec2(q.x, p.y)) * b.x) * a.y + (texture2D(from, vec2(p.x, q.y)) * a.x + texture2D(from, q) * b.x) * b.y);
  }
  /** Noise drawn out along the way the air goes, so it looks like wisps. */
  float wisps(vec2 at, vec2 way) {
    float sum = 0.0;
    for (int i = -3; i <= 3; i++) sum += texture2D(uNoise, (at + way * float(i) * 26.0) / 5000.0).r;
    return smoothstep(0.42, 0.7, sum / 7.0);
  }
  void main() {
    #ifdef PITS
    if (inPit(vPos.xz)) discard;
    #endif
    // Behind a house or a tree there is its ground only for someone who looks down. From the side it would be the ground far behind.
    // Close by, the colors let the streets show through, so that people find their way.
    float down = normalize(cameraPosition - vPos).y, see = uSee * mix(1.0, smoothstep(0.25, 0.6, down), uBehind) * mix(0.66, 1.0, smoothstep(400.0, 2600.0, vDist)) * (1.0 - 0.75 * smoothstep(uFar * 0.32, uFar * 1.25, vDist));
    if (see < 0.01) discard;
    vec4 c = uTurn < 1.0 ? mix(soft(uFrom, uFromBox), soft(uTo, uToBox), smoothstep(0.0, 1.0, uTurn)) : soft(uTo, uToBox);
    c.rgb *= mix(1.0, 0.8, uNight);
    if (uUp.x + uUp.y > 0.0 && c.a > 0.0) {
      // Which way the blanket leans, in meters up for each meter to the east and to the south.
      float up = risen(vPos.xz);
      vec2 leans = vec2(risen(vPos.xz + vec2(uStep, 0.0)), risen(vPos.xz + vec2(0.0, uStep))) / uStep - up / uStep;
      // Light from the northwest shows its slopes.
      c.rgb *= mix(1.0, 0.5 + 0.72 * max(0.0, dot(normalize(vec3(-leans.x, 1.0, -leans.y)), vec3(-0.45, 0.72, -0.53))), uLifted);
      // Waves run from the highest line down to the edge. Each is about as wide everywhere, so there is none where the slope hardly tells where it would lie, and none where they would be too thin to see.
      float slope = length(leans), phase = fract(up / uUp.z + uTime * 0.2) - 0.5, wide = clamp(vDist * 0.005, 5.0, 26.0), off = phase * uUp.z / max(slope, 0.001) / wide;
      float wave = exp(-off * off) * smoothstep(0.01, 0.05, slope) * (1.0 - smoothstep(0.25, 0.6, slope * wide / uUp.z));
      c.rgb += (vec3(c.a) - c.rgb) * wave * 0.5;
    }
    if (uBlows > 0.0) {
      vec4 air = texture2D(uDrift, (vPos.xz - uDriftBox.xy) * uDriftBox.zw);
      vec2 way = air.rg * 2.0 - 1.0; float much = length(way);
      if (air.b > 0.01 && much > 0.05) {
        way /= much;
        // Two pictures take turns, so that the wisps can go on forever without being drawn out more and more.
        // Each jumps back while nobody sees it, and isn't worked out then.
        float p = fract(uTime / 7.0), q = fract(p + 0.5), far = 110.0 * (0.35 + 0.65 * air.b), other = smoothstep(0.2, 0.8, abs(1.0 - 2.0 * p)), mist = 0.0;
        if (other < 1.0) mist += (1.0 - other) * wisps(vPos.xz - way * far * p, way);
        if (other > 0.0) mist += other * wisps(vPos.xz - way * far * q + 977.0, way);
        mist *= air.b * uBlows * 0.75;
        c = vec4(uMist * mist, mist) + c * (1.0 - mist);
      }
    }
    if (uMark.z > 0.0) {
      // A white ring with a dark edge around the spot that someone chose. It is as large as a pixel of the picture, and from far away as large as people can see.
      float r = max(uMark.z, vDist * 0.016), off = abs(length(vPos.xz - uMark.xy) - r) / r, edge = 1.0 - smoothstep(0.2, 0.3, off), ring = 1.0 - smoothstep(0.1, 0.18, off);
      if (edge > 0.0) { gl_FragColor = mix(c * see, vec4(mix(vec3(0.16, 0.07, 0.06), vec3(1.0), ring), 1.0), edge); return; }
    }
    gl_FragColor = c * see;
  }
`;
