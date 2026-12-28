// Where someone is while they walk, drive or fly: the name of their street, and a small map of the city around them that
// grows when they tap it. On the large one a tap takes them somewhere else.
import { $, TAP } from "./bau.js";
import { named, streetAt } from "./strasse.js";

let map = null, timer = 0, /** Counts the walks, so that nothing slow of the last one shows up in the next. */ walk = 0, streets = null;
const size = (large) => {
  $("plan").classList.toggle("large", large);
  $("grow").hidden = large;
  for (const el of [$("shrink"), $("plan").querySelector(".tip")]) el.hidden = !large;
  map?.big(large);
};

export const guide = {
  get large() { return $("plan").classList.contains("large"); },
  shrink: () => size(false),
  async start(city, me) {
    const own = ++walk, tell = () => { const name = streetAt(streets ?? [], me.at); if ($("street").textContent !== name) $("street").textContent = name; $("street").hidden = !name; };
    $("plan").hidden = false;
    size(false);
    timer = setInterval(tell, 600);
    // The names are a help and nothing more, so nobody hears when they are missing.
    const facts = streets ? null : await city.roadFacts().catch(() => null), small = own === walk && await city.map($("small"), () => size(false));
    if (facts) streets = named(facts);
    if (own !== walk) return small?.remove();
    if (!small) { $("plan").hidden = true; return; }
    map = small;
    size(guide.large);
    tell();
  },
  stop() {
    walk++;
    clearInterval(timer);
    map?.remove();
    map = null;
    size(false);
    $("plan").hidden = $("street").hidden = true;
  },
};
$("plan").querySelector(".tip").textContent = `Eine Stelle ${TAP}, um dort weiterzugehen.`;
$("grow").onclick = () => size(true);
$("shrink").onclick = () => size(false);
