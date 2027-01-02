/** The sky in a direction, the same as the one overhead but without its stars. */
export const heaven = /* glsl */ `
  uniform vec3 uSky; uniform vec3 uMid; uniform float uStorm; uniform float uSway; uniform float uTime;
  vec3 heaven(vec3 d) {
    vec3 c = mix(uHorizon, mix(uMid, uHorizon * 0.88, uStorm), smoothstep(-0.01, 0.12, d.y));
    return mix(c, mix(uSky, uHorizon * 0.68, uStorm), smoothstep(0.08, 0.4, d.y));
  }
`;
