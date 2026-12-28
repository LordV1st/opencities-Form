import { fog, opened } from "./shaders.ts";

export const washFragment = /* glsl */ `
  ${fog}
  ${opened}
  uniform sampler2D uFrom, uTo, uDrift, uNoise; uniform vec4 uFromBox, uToBox, uDriftBox; uniform vec3 uMist, uMark; uniform float uTurn, uBlows, uTime, uSee, uBehind;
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
