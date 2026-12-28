// The stage in the window of fenster.js: a picture of its own beside the map, which people turn with a finger, the mouse or the keyboard. It is drawn only when something moves, and people get everything back that it needed. It loads only with what stands on it.
import { WebGLRenderer } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { noPicture } from "./fenster.js";

/** What draws on the stage. Some devices give a page only one picture in 3D, and the map has that one. */
const painter = () => { try { return new WebGLRenderer({ antialias: true, alpha: true }); } catch (error) { noPicture(); throw error; } };

/**
 * Puts a scene into a box of the page. `says` is what screen readers say about it, and `keys` what each key does. `calm` is true for people who want nothing to move by itself.
 * `fit(shape, first)` hears how wide the box is for its height, when it opens and whenever that changes, and puts the camera there. `draw(dt)` moves everything on by that many seconds just before a picture, and says whether another one has to follow.
 */
export function stageIn(box, { scene, camera, calm, says, keys, fit, draw }) {
  const renderer = painter(), canvas = renderer.domElement, steer = new OrbitControls(camera, canvas);
  let frame = 0, last = 0, still = true, first = true;
  const wake = () => { if (frame) return; if (still) last = performance.now(); still = false; frame = requestAnimationFrame(next); };
  function next(now) {
    frame = 0;
    const dt = Math.min(0.05, Math.max(0, now - last) / 1000), more = draw(dt);
    last = now;
    renderer.render(scene, camera);
    if (more) wake(); else still = !frame;
  }
  const watch = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = box;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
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
      for (const part of more) part.dispose();
      renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
