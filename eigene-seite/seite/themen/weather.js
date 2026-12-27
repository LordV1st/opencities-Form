// The weather that was measured last: the map follows it, a small display names temperature and wind, and its card says the rest.
import { follow } from "../live.js";
import { airOf, symbolOf, wordsOf } from "../wetter.js";

/** `city` gives the map once it is there, `walks` whether someone walks through it, and `alone` closes what else is open. The rest are the helpers of the page. */
export function weathering({ $, make, put, city, walks, alone }) {
  const button = $("weather"), card = $("sky");
  /** Whether someone would rather see the sun. */
  let fair = false;
  const live = follow("wetter", () => show());
  const leave = () => { card.hidden = true; button.setAttribute("aria-expanded", "false"); };
  const show = () => {
    // The answer may come before the map.
    if (!city()) return;
    const { fresh, failed, data } = live.state, now = fresh ? data : null;
    city().weather(now && !fair ? airOf(now) : null);
    // Until the first answer there is nothing to say.
    button.hidden = walks() || !(data || failed);
    button.disabled = !now;
    button.querySelector("use").setAttribute("href", `#${now ? symbolOf(now) : "i-cloud"}`);
    if (!now) {
      put(button.querySelector("span"), "Keine aktuellen Wetterdaten");
      button.removeAttribute("aria-label");
      return leave();
    }
    const { short, title, rows, stations } = wordsOf(now);
    put(button.querySelector("span"), short);
    button.setAttribute("aria-label", `Wetter: ${rows.map((row) => row.join(" ")).join(", ")}. Einzelheiten zeigen`);
    put(card.querySelector("h2"), title);
    put(card.querySelector("dl"), ...rows.flatMap(([what, value]) => [make("dt", what), make("dd", value)]));
    $("fair").setAttribute("aria-pressed", fair);
    put($("stations"), `${stations} Quelle: `, make("a", "Deutscher Wetterdienst", { href: "https://www.dwd.de/", target: "_blank", rel: "noopener" }), ", bearbeitet.");
  };
  button.onclick = () => { alone(); card.hidden = false; button.setAttribute("aria-expanded", "true"); };
  card.querySelector("#sky > button:last-child").onclick = leave;
  $("fair").onclick = () => { fair = !fair; show(); };
  return { start: live.start, show, leave };
}
