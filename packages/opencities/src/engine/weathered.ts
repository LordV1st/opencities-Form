/** What snow, rain, the shade of houses and the light do to a color on the ground, so that blades and their lawn stay alike, and leaves with the ground they lie on. `away` is how many meters off the spot is, and `snow` how much of it snow covers. Goes after `sunlight` and `lamplight`. */
export const weathered = /* glsl */ `
  uniform float uStorm;
  vec3 weathered(vec3 c, vec3 spot, float away, float snow) {
    c = mix(c, vec3(0.90, 0.92, 0.95), uSnow * snow);
    c *= 1.0 - 0.14 * uWet * (1.0 - uSnow);
    return onGround(c, spot, unblocked(spot, vec3(0.0, 1.0, 0.0), away), uStorm, lamplight(spot));
  }`;
