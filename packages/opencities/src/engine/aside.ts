import { Color, DepthTexture, LessEqualCompare, LinearFilter, NearestFilter, RedFormat, type TextureDataType, type WebGLRenderer, WebGLRenderTarget } from "three";

/** Draws something that isn't for anyone's eyes, such as a shadow map. While someone wears a headset, three.js would otherwise draw it from where they look. */
export function aside(renderer: Pick<WebGLRenderer, "xr">, draw: () => void) {
  const { enabled } = renderer.xr;
  renderer.xr.enabled = false;
  try { draw(); } finally { renderer.xr.enabled = enabled; }
}
/** Draws into a picture of its own, which starts out clear, and leaves the renderer as it was. */
export function into(renderer: WebGLRenderer, target: WebGLRenderTarget, draw: () => void) {
  const before = renderer.getRenderTarget(), color = renderer.getClearColor(new Color()), alpha = renderer.getClearAlpha();
  renderer.setRenderTarget(target); renderer.setClearColor(0x000000, 0); renderer.clear();
  aside(renderer, draw);
  renderer.setRenderTarget(before); renderer.setClearColor(color, alpha);
}
/** A picture of how far away everything is from the sun, for `sunOn` in shaders.ts. The graphics chip compares its depths and blends the answers by itself, which takes a quarter of the readings. */
export function sunPicture(side: number, type: TextureDataType) {
  const depthTexture = new DepthTexture(side, side, type);
  depthTexture.compareFunction = LessEqualCompare;
  depthTexture.minFilter = depthTexture.magFilter = LinearFilter;
  // Nobody reads its colors, so they are as small as they can be. Four numbers for each spot would be 64 MB for each of the city's two pictures.
  return new WebGLRenderTarget(side, side, { format: RedFormat, minFilter: NearestFilter, magFilter: NearestFilter, depthTexture });
}
