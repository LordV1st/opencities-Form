// Where someone is while they walk, drive or fly: the name of their street, and a small map of the city around them that
// grows when they tap it. On the large one a tap takes them somewhere else.
import { $, TAP } from "./bau.js";

let map = null, city = null, timer = 0, /** Counts the walks, so that nothing slow of the last one shows up in the next. */ walk = 0, /** Says the name of the street at a spot, once the names have come. */ streetAt = () => "", names = null;
/** The large map covers the city, which rests meanwhile. */
const size = (large) => { $("plan").classList.toggle("large", large); map?.big(large); city?.rest(large); };

export const guide = {
  get large() { return $("plan").classList.contains("large"); },
  shrink: () => size(false),
  /** Fetches the names of the streets, which can go on while the walker loads. They are a help and nothing more, so nobody hears when they are missing. */
  names(of) { names ??= Promise.all([of.roadFacts(), import("./strasse.js")]).then(([facts, { streetsOf }]) => { streetAt = streetsOf(facts); }).catch(() => { names = null; }); },
  /** `look` is called again and again, for whatever else depends on where they are. */
  async start(on, me, look) {
    const own = ++walk;
    city = on;
    $("plan").hidden = false;
    const tick = () => { const name = streetAt(me.at); if ($("street").textContent !== name) $("street").textContent = name; $("street").hidden = !name; look(); };
    timer = setInterval(tick, 300); tick();
    const small = await city.map($("small"), () => size(false)).catch((error) => { console.warn(error); return null; });
    if (own !== walk) return small?.remove();
    // Without it, nothing may cover the city or keep it at rest.
    if (!small) { size(false); $("plan").hidden = true; return; }
    map = small;
    size(guide.large);
  },
  stop() {
    walk++;
    clearInterval(timer);
    size(false);
    map?.remove();
    map = null;
    $("plan").hidden = $("street").hidden = true;
  },
};
$("plan").querySelector(".tip").textContent = `Eine Stelle ${TAP}, um dort weiterzugehen.`;
$("grow").onclick = () => size(true);
$("shrink").onclick = () => size(false);
