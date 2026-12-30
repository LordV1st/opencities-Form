import { Color, type WebGLRenderer, type WebGLRenderTarget } from "three";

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
