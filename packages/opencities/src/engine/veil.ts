/** A still copy of the view, which lies over the map while something below it changes. The view has to be drawn right before, because a browser forgets the last picture. */
export function veilOver(view: HTMLCanvasElement) {
  const copy = document.createElement("canvas"), since = performance.now();
  Object.assign(copy, { width: view.width, height: view.height });
  copy.getContext("2d")?.drawImage(view, 0, 0);
  copy.setAttribute("aria-hidden", "true");
  Object.assign(copy.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none" });
  view.after(copy);
  // An empty canvas gives its memory back right away.
  const remove = () => { copy.remove(); copy.width = 0; };
  return {
    /** How long it has been there, in milliseconds. */
    age: () => performance.now() - since,
    lift(time: number) { copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: time, easing: "ease-out", fill: "forwards" }).finished.then(remove, remove); },
    remove,
  };
}
