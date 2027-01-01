/** The picture of rooftops around the eye: how wide a cell of it is in meters, and how many it has across. */
export const CELL = 3, ACROSS = 128;
/** How many lamps shine in puddles, and from how far, in meters. */
export const LAMPS = 10, SHINES = 90;

/** `rained` wets the ground at a spot. `c` is its color in the light of the day, `n` which way it faces, `street` how much of it is paved, `wide` how much of a puddle can show there and `d` how many meters off it is. Goes after `heaven` and `floorShader`, and is called after `onGround`, which finds out what stands over the spot. */
export const puddleShader = /* glsl */ `
  uniform sampler2D uMirrorRoofs; uniform float uMirrorTop; uniform vec2 uMirrorAt; uniform vec3 uMirrorLamps[${LAMPS}]; uniform int uMirrorCount;
  float roofAt(vec2 p) { return texture2D(uMirrorRoofs, (p - uMirrorAt) / ${(CELL * ACROSS).toFixed(1)} + 0.5).r; }
  /** What still water mirrors: the sky, and the outlines of the buildings around, with made-up windows. The last number becomes how far away the first of them is. */
  vec3 housesIn(vec3 at, vec3 c, vec2 way, float climb, inout float wall) {
    // Under a roof, or in a courtyard of a shape that is only roughly known, every step would meet a wall.
    if (roofAt(at.xz) > at.y + 0.5) return c;
    float far = 2.0, before = 0.0;
    for (int i = 0; i < 15; i++) {
      if (at.y + climb * far > uMirrorTop) return c;
      if (roofAt(at.xz + way * far) > at.y + climb * far) {
        for (int k = 0; k < 5; k++) { float mid = (before + far) * 0.5; if (roofAt(at.xz + way * mid) > at.y + climb * mid) far = mid; else before = mid; }
        vec2 hit = at.xz + way * far;
        wall = far;
        float up = climb * far, side = hit.x * 0.7 + hit.y * 0.7;
        vec2 pane = vec2(side / 2.6, up / 3.0), in_ = abs(fract(pane) - 0.5);
        float glass = (1.0 - smoothstep(0.16, 0.30, in_.x)) * (1.0 - smoothstep(0.22, 0.34, in_.y)) * (1.0 - smoothstep(25.0, 70.0, far));
        vec3 brick = mix(vec3(0.46, 0.33, 0.28), vec3(0.52, 0.50, 0.47), step(0.5, speck(floor(hit / 14.0))));
        vec3 front = mix(brick, vec3(0.24, 0.26, 0.29), glass * 0.8) * uShade * 0.8;
        vec3 lit = step(0.6, speck(floor(pane) + 7.0)) * vec3(1.0, 0.72, 0.42);
        return mix(front, c, (1.0 - uNight) * 0.25 + 0.3 * smoothstep(20.0, 120.0, far)) + uNight * glass * lit * 0.8;
      }
      before = far;
      // Never more than a house is deep, or some would be stepped over.
      far += min(far * 0.5, 10.0);
    }
    return c;
  }
  vec3 lampsIn(vec3 at, vec2 way, float climb, float still, float wall) {
    vec3 sum = vec3(0.0);
    for (int i = 0; i < ${LAMPS}; i++) {
      if (i >= uMirrorCount) break;
      vec2 delta = uMirrorLamps[i].xz - at.xz; float away = dot(delta, way);
      if (away < 0.5 || away > wall) continue;
      float beside = (delta.x * way.y - delta.y * way.x) / (0.16 + away * mix(0.045, 0.02, still)), rise = (climb - (uMirrorLamps[i].y - at.y) / away) / mix(0.55, 0.2, still);
      sum += exp(-beside * beside - rise * rise) / (1.0 + away * 0.012);
    }
    return vec3(1.0, 0.70, 0.38) * sum;
  }
  vec2 ringsAt(vec2 at) {
    vec2 sum = vec2(0.0);
    for (int i = 0; i < 2; i++) {
      vec2 p = at * (i == 0 ? 2.1 : 3.3) + float(i) * 0.37, cell = floor(p), d = fract(p) - 0.5;
      float own = speck(cell), clock = uTime * 1.4 + own * 9.0, t = fract(clock);
      d += (vec2(speck(cell + floor(clock)), speck(cell - floor(clock) + 5.0)) - 0.5) * 0.5;
      float far = length(d) - t * 0.42;
      sum += normalize(d + 0.001) * sin(far * 60.0) * exp(-far * far * 700.0) * (1.0 - t);
    }
    return sum;
  }
  vec3 rained(vec3 c, vec3 at, vec3 n, float street, float wide, float d) {
    float rain = uWet * (1.0 - uSnow) * street;
    if (rain < 0.01) return c;
    float slope = length(n.xz) / max(n.y, 0.1), level = 1.0 - smoothstep(0.03, 0.08, slope);
    float need = 0.60 + 0.25 * (1.0 - uWet), dips = wide > 0.01 && level > 0.0 ? cloud(at.xz * 0.19 + 60.0) * 0.66 : 0.0;
    if (dips + 0.34 > need) dips += cloud(at.xz * 0.63 + 4.0) * 0.24 + cloud(at.xz * 2.3) * 0.10;
    float stands = wide * level * smoothstep(need, need + 0.045, dips) * rain, damp = rain * (1.0 - stands);
    c *= mix(1.0, 0.5, rain) * mix(1.0, 0.8, stands);
    vec3 eye = normalize(cameraPosition - at), up = vec3(0.0, 1.0, 0.0);
    float near = 1.0 - smoothstep(8.0, 26.0, d);
    if (stands * near > 0.01) up.xz += ringsAt(at.xz) * 0.055 * stands * near + (vec2(cloud(at.xz * 3.1 + uTime * 0.7), cloud(at.xz * 3.1 + 30.0 - uTime * 0.6)) - 0.5) * 0.03 * stands * near;
    if (d < 22.0 && damp > 0.01) up.xz += (vec2(cloud(at.xz * 6.0), cloud(at.xz * 6.0 + 40.0)) - 0.5) * 0.09 * damp * (1.0 - smoothstep(6.0, 22.0, d));
    up = normalize(up);
    float bare = 1.0 - clamp(dot(eye, up), 0.0, 1.0), much = 0.04 + 0.96 * bare * bare * bare;
    float shine = much * mix((0.26 + 0.3 * uNight) * damp, 0.95, stands);
    if (shine < 0.004) return c;
    vec3 r = reflect(-eye, up); r.y = abs(r.y);
    float run = max(length(r.xz), 0.001), climb = r.y / run; vec2 way = r.xz / run;
    vec3 seen = heaven(r); float wall = 1e5;
    // Someone who looks down steeply sees hardly anything in a puddle but its bottom, and under a tree its leaves.
    float leaves = covered() * smoothstep(0.25, 0.55, climb), shows = stands * smoothstep(0.06, 0.11, shine) * (1.0 - leaves);
    seen = mix(seen, vec3(0.11, 0.12, 0.08) * uShade, leaves);
    if (shows > 0.01) seen = mix(seen, housesIn(at, seen, way, climb, wall), shows);
    c = mix(c, seen, shine);
    // Farther away than the lamps it knows, none can lie behind a spot.
    if (uNight > 0.05 && d < ${SHINES.toFixed(1)}) c += uNight * (1.0 - leaves) * lampsIn(at, way, climb, stands, wall) * mix(0.45 * damp, 1.0, stands) * (0.12 + 0.88 * much);
    return c;
  }
`;
