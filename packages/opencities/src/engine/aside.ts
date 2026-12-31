import { Color, DepthTexture, LessEqualCompare, LinearFilter, NearestFilter, type Object3D, PerspectiveCamera, RedFormat, type Scene, type TextureDataType, type WebGLRenderer, WebGLRenderTarget } from "three";

/** Draws something that isn't for anyone's eyes, such as a shadow map. While someone wears a headset, three.js would otherwise draw it from where they look. */
export function aside(renderer: Pick<WebGLRenderer, "xr">, draw: () => void) {
  const { enabled } = renderer.xr;
  renderer.xr.enabled = false;
  try { draw(); } finally { renderer.xr.enabled = enabled; }
}
/** Draws into a picture of its own, which starts out clear unless it is no longer `fresh`, and leaves the renderer as it was. */
export function into(renderer: WebGLRenderer, target: WebGLRenderTarget, draw: () => void, fresh = true) {
  const before = renderer.getRenderTarget(), color = renderer.getClearColor(new Color()), alpha = renderer.getClearAlpha(), { autoClear } = renderer;
  renderer.setRenderTarget(target); renderer.setClearColor(0x000000, 0); if (fresh) renderer.clear();
  renderer.autoClear = false;
  aside(renderer, draw);
  renderer.autoClear = autoClear; renderer.setRenderTarget(before); renderer.setClearColor(color, alpha);
}
/** Builds the shaders of something before `scene` shows it, so that the map doesn't stand still then. Beside another map, a surface first learns what to leave out, because that changes its shader. See `teach` in beside.ts. */
export function early(renderer: WebGLRenderer, what: Object3D, scene: Scene) {
  (scene.userData.teach as ((o: Object3D) => void) | undefined)?.(what);
  return renderer.compileAsync(what, new PerspectiveCamera(), scene);
}
/** A picture of how far away everything is from the sun, for `sunOn` in shaders.ts. The graphics chip compares its depths and blends the answers by itself, which takes a quarter of the readings. */
export function sunPicture(side: number, type: TextureDataType) {
  const depthTexture = new DepthTexture(side, side, type);
  depthTexture.compareFunction = LessEqualCompare;
  depthTexture.minFilter = depthTexture.magFilter = LinearFilter;
  // Nobody reads its colors, so they are as small as they can be. Four numbers for each spot would be 64 MB for each of the city's two pictures.
  return new WebGLRenderTarget(side, side, { format: RedFormat, minFilter: NearestFilter, magFilter: NearestFilter, depthTexture });
}
