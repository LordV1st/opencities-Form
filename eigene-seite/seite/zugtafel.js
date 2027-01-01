import { make } from "./bau.js";
import { beside, callWords } from "./fahrplan.js";

/** How long until a train comes. `lead` and `unit` stand before and after the time. */
export function waiting(train, now, lead = "in", unit = " Min.") {
  if (now >= (train.leaves ?? train.at + 6000)) return null;
  if (now >= train.at) return train.leaves ? "Am Gleis" : "Jetzt";
  const seconds = Math.ceil((train.at - now) / 1000);
  // Nobody counts the seconds of hours.
  if (seconds >= 7200) return lead + " " + Math.round(seconds / 3600) + " Std.";
  if (seconds >= 3600) return lead + " " + Math.round(seconds / 60) + " Min.";
  return lead + " " + Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0") + unit;
}

const detail = ({ simulated, calls: [call] }) => simulated ? "Simulierte " + callWords(call) : callWords(call) + " · " + beside(call);

let throughOnly = false;
export function trainPanel(trains, info, showStation, nextBus, refresh) {
  const box = make("section", "", { className: "train-board" });
  const title = make("div"), go = make("button", "Zum Bahnhof", { onclick: showStation });
  box.setAttribute("aria-label", "Bahnhof Oelde");
  const filter = make("button", "Nur Durchfahrten"), list = make("ol");
  title.append(go, filter);
  const next = make("ol", "", { className: "next-train" });
  const rows = trains.map(train => {
    const item = make("li"), words = make("div"), timer = make("b");
    words.append(make("b", train.name), make("small", detail(train)));
    item.append(words, timer);
    return { train, item, timer };
  });
  const empty = make("li", "Keine weiteren Züge im aktuellen Zeitraum.");
  let visible = [];
  function tick() {
    const now = Date.now(), shown = [];
    for (const row of rows) {
      if (throughOnly && row.train.leaves) continue;
      const wait = waiting(row.train, now);
      if (!wait) continue;
      row.timer.textContent = wait;
      shown.push(row.item);
      if (shown.length === 5) break;
    }
    if (!shown.length) shown.push(empty);
    if (shown.length !== visible.length || shown.some((item, i) => item !== visible[i])) {
      visible = shown;
      next.replaceChildren(shown[0]);
      list.replaceChildren(...shown.slice(1));
    }
  }
  function draw() {
    filter.setAttribute("aria-pressed", String(throughOnly));
    tick();
  }
  filter.onclick = () => { throughOnly = !throughOnly; draw(); };
  box.append(next, title, list, make("small", info.source + " · Geschätzte Wartezeit bis zur Bahnsteigmitte in Oelde."));
  draw();
  // Only update the mounted panel, independently of the network and map render loop.
  const interval = setInterval(() => {
    if (!box.isConnected) clearInterval(interval);
    else if (!document.hidden && Date.now() >= nextBus) refresh();
    else if (!document.hidden) tick();
  }, 1000);
  return box;
}
