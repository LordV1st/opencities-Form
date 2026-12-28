// The weather that was measured last: the map follows it, a small button names temperature and wind, and its page in the sheet
// says the rest. It is no theme, because it is always on and leaves the colors of the themes alone.
import { $, make } from "./bau.js";
import { buttons, rows, sheet } from "./blatt.js";
import { follow } from "./live.js";
import { airOf, symbolOf, wordsOf } from "./wetter.js";

let city = null, walks = false, /** Whether someone would rather see the sun. */ fair = false;
const live = follow("wetter", () => show()), now = () => (live.state.fresh ? live.state.data : null);

const page = {
  id: "weather", get title() { return now() ? wordsOf(now()).title : "Wetter"; },
  body() {
    if (!now()) return [make("p", "Zurzeit gibt es keine aktuellen Wetterdaten. Die Karte zeigt so lange schönes Wetter.")];
    const { rows: list, stations } = wordsOf(now()), note = make("p", `${stations} Quelle: `, { className: "note" }), about = make("details");
    note.append(make("a", "Deutscher Wetterdienst", { href: "https://www.dwd.de/", target: "_blank", rel: "noopener" }), ", bearbeitet.");
    about.append(make("summary", "Daten und Genauigkeit"), $("about-weather").content.cloneNode(true));
    return [rows(list), buttons([{ name: "Schönes Wetter zeigen", pressed: fair, press: () => { fair = !fair; show(); } }]), note, about];
  },
};
const show = () => {
  // The answer may come before the map.
  if (!city) return;
  const data = now(), button = $("weather");
  city.weather(data && !fair ? airOf(data) : null);
  // Until the first answer there is nothing to say.
  button.hidden = walks || !(data || live.state.failed);
  button.disabled = !data;
  button.querySelector("use").setAttribute("href", `#${data ? symbolOf(data) : "i-cloud"}`);
  button.querySelector("span").textContent = data ? wordsOf(data).short : "Keine aktuellen Wetterdaten";
  if (data) button.setAttribute("aria-label", `Wetter: ${wordsOf(data).rows.map((row) => row.join(" ")).join(", ")}. Einzelheiten zeigen`); else button.removeAttribute("aria-label");
  sheet.fresh("weather");
};

export const weather = {
  /** Asks while the map still loads, so that it opens in the right weather. */
  start: () => live.start(),
  /** The map is there. */
  mount(map) { city = map; show(); },
  /** The button makes room while someone walks. */
  walking(on) { walks = on; show(); },
  open() { if (sheet.page === page) sheet.close(); else sheet.push(page, true); },
};
