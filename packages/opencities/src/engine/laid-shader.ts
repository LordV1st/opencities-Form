import { ACROSS, DOWN, KINDS, SIDE } from "./laid/kinds.mjs";

/** The number of a kind of stones, as `stoneAt` wants it. */
export const stoneOf = (name: string) => `${KINDS.indexOf(name)}.0`;
/**
 * Real bricks and tiles, laid by the shader. Each place in the pattern gets one of the stones in the picture by chance, so no edge has to fit another and nothing repeats.
 * `cell` is the place, `on` the spot on its stone from 0 to 1, counted from the lower left, and `dx` and `dy` how that changes from pixel to pixel. It gives how much brighter or darker the spot is than all of them together, which leaves the color to the wall or the roof.
 */
export const stones = /* glsl */ `
  uniform mediump sampler2DArray uLaid;
  vec3 stoneAt(float kind, vec2 cell, vec2 on, vec2 dx, vec2 dy) {
    // With two stones to a pixel, only their mean is left.
    float seen = 1.0 - smoothstep(0.7, 2.0, max(length(dx), length(dy)));
    if (seen <= 0.0) return vec3(1.0);
    vec3 roll = fract(cell.xyx * vec3(0.1031, 0.1030, 0.0973)); roll += dot(roll, roll.yzx + 33.33);
    const vec2 MANY = vec2(${ACROSS}.0, ${DOWN}.0);
    // Away from the edge, or the stone beside it in the picture would show.
    on = clamp(vec2(on.x, 1.0 - on.y), 0.6 * MANY / ${SIDE}.0, 1.0 - 0.6 * MANY / ${SIDE}.0);
    return mix(vec3(1.0), 2.0 * textureGrad(uLaid, vec3((min(floor(fract((roll.xx + roll.yz) * roll.zy) * MANY), MANY - 1.0) + on) / MANY, kind), dx / MANY, dy / MANY).rgb, seen);
  }`;
