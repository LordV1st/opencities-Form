// The window for something in 3D on its own, such as a monument to turn around, or the globe. Meanwhile the map rests, so a phone never draws both.
import { $ } from "./bau.js";
import { rows } from "./blatt.js";

/** What the open window shows, or null. */
let shown = null;
const closed = () => { if (!shown) return; const frame = shown; shown = null; frame.open = false; frame.shut?.(); frame.city.rest(false); frame.does.replaceChildren(); };

/** Opens the window, unless it is open already. `name` stands above it, `told` below it says what is going on, `facts` are rows of a label and a value, `note`, as words or with links in it, says what is measured, modeled or estimated, and `city` is the map behind it. What comes back has the `box` to draw into, the row for the buttons (`does`), `open` until people close it, and `tell` and `facts` for other words and rows. Whoever draws sets `shut`, which gives everything back. */
export function openWindow({ name, told, facts = [], note, city }) {
  const dialog = $("round");
  if (dialog.open) return null;
  // A browser tells about a closed window only a little later.
  closed();
  const frame = shown = { city, box: $("round-stage"), does: $("round-does"), open: true, shut: null, tell: (text) => { $("round-told").textContent = text; }, facts: (list) => $("round-facts").replaceChildren(...rows(list).children) };
  $("round-h").textContent = name;
  frame.facts(facts);
  $("round-note").replaceChildren(...[note].flat());
  frame.tell(told);
  frame.does.replaceChildren();
  city.rest(true);
  dialog.showModal();
  return frame;
}
$("round").addEventListener("close", () => { if (!$("round").open) closed(); });
$("round-shut").onclick = () => $("round").close();
$("round").onclick = (e) => { if (e.target === $("round")) $("round").close(); };
