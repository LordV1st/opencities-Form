// The stage in the window of fenster.js: a picture of its own beside the map, which people turn with a finger, the mouse or the keyboard. It is drawn only when something moves, and people get everything back that it needed. It loads only with what stands on it.
import { WebGLRenderer } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { noPicture } from "./fenster.js";
import { pace, shareFor } from "./tempo.js";

const { max, min } = Math;

/** What draws on the stage. Some devices give a page only one picture in 3D, and the map has that one. */
const painter = () => { try { return new WebGLRenderer({ antialias: true, alpha: true }); } catch (error) { noPicture(); throw error; } };

/**
 * Puts a scene into a box of the page. `says` is what screen readers say about it, and `keys` what each key does. `calm` is true for people who want nothing to move by itself.
 * `fit(shape, first)` hears how wide the box is for its height, when it opens and whenever that changes, and puts the camera there. `draw(dt)` moves everything on by that many seconds just before a picture, and says whether another one has to follow.
 * On a device that draws too slowly, `lighter(share)` may make the scene simpler, and gives back what share of the work still has to stay after that. The stage saves the rest with fewer pixels.
 */
export function stageIn(box, { scene, camera, calm, says, keys, fit, draw, lighter = (share) => share }) {
  const renderer = painter(), canvas = renderer.domElement, steer = new OrbitControls(camera, canvas);
  let frame = 0, last = 0, still = true, first = true, /** What share of the pixels along each side is left on a slow device. It starts anew in each window, because the next thing may be lighter. */ sharp = 1, /** What share of the work the next picture still has to save. */ share = 1;
  /** Never fewer than half of what the screen shows, and hardly fewer than the page itself has. */
  const pixels = () => { const all = min(devicePixelRatio, 2); renderer.setPixelRatio(min(all, max(0.75, all / 2, all * sharp))); };
  /** Waits until everything is drawn, and says when that was. Reading a pixel is the only way that every browser keeps to. */
  const done = () => { const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return performance.now(); };
  const jerks = pace(), wake = () => { if (frame) return; if (still) last = performance.now(); still = false; frame = requestAnimationFrame(next); };
  function next(now) {
    // With half of the pixels, there is nothing left to save.
    const measured = !still && sharp > 0.5 && jerks(now - last);
    frame = 0;
    const dt = min(0.05, max(0, now - last) / 1000), more = draw(dt);
    last = now;
    // The canvas says so too, for whoever checks a device.
    if (share < 1) { sharp *= Math.sqrt(lighter(share)); share = 1; pixels(); canvas.dataset.lighter = "true"; }
    const start = measured && done();
    renderer.render(scene, camera);
    if (measured) share = shareFor(done() - start);
    if (more) wake(); else still = !frame;
  }
  const watch = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = box;
    if (!w || !h) return;
    pixels();
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    fit(camera.aspect, first);
    first = false;
    camera.updateProjectionMatrix();
    // Another size empties the canvas, so it is drawn again right away.
    cancelAnimationFrame(frame);
    next(performance.now());
  });
  steer.enableDamping = !calm;
  steer.addEventListener("change", wake);
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", says);
  canvas.onkeydown = (e) => { if (!keys[e.key]) return; e.preventDefault(); keys[e.key](); };
  box.append(canvas);
  watch.observe(box);
  return {
    renderer, steer, wake,
    /** Gives everything back, also what `more` lists. */
    end(...more) {
      cancelAnimationFrame(frame); watch.disconnect(); steer.dispose();
      scene.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const part of [o.material.map, o.material.normalMap, o.material]) part?.dispose(); });
      for (const part of more) part?.dispose();
      renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
