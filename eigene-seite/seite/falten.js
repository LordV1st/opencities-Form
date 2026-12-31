// How much room the menu takes beside the map of a computer: all of it, a `slim` strip with its buttons, or none once it is
// `shut`. karte.css draws all three, and leaves a menu alone that has no room of its own, as on a phone. Until the menu is back,
// what there is to read lies over the map, see `beside` in blatt.js. The page keeps nothing on the device, so the menu is
// whole again on the next visit.
import { $ } from "./bau.js";
import { sheet } from "./blatt.js";

/** How the menu was before someone shut it, because it comes back like that. */
let before;
/** Folds the menu, or opens it without `how`. Whoever pressed a button that is gone now goes on from `next`, and whoever walks goes on walking. */
const set = (how, next) => {
  const { body } = document;
  sheet.fold(() => { if (how) body.dataset.menu = how; else delete body.dataset.menu; });
  const name = how === "slim" ? "Menü vergrößern" : "Menü verkleinern";
  $("narrow").title = name;
  $("narrow").setAttribute("aria-label", name);
  $(body.classList.contains("roams") ? "walk" : next).focus({ preventScroll: true });
};
$("narrow").onclick = () => set(document.body.dataset.menu ? undefined : "slim", "narrow");
$("fold").onclick = () => { before = document.body.dataset.menu; set("shut", "unfold"); };
/** Brings back a menu that is shut. */
export const bringMenu = () => { if (document.body.dataset.menu === "shut") set(before, "fold"); };
$("unfold").onclick = bringMenu;
