// The phone as a window: the map looks where it points, from where the person stands. The theme of the aircraft holds it up to
// the sky and says which one is there, and the button for the own spot looks around the town with it. The page loads this when
// someone first asks for it. Where the phone is and how it is held stays on the device, so keep it that way: the privacy page says so.
import { $, focusOn, heldDown, number } from "./bau.js";
import { holding } from "./handy.js";
import { follow, NO_SPOT } from "./ortung.js";
import { aimedAt, awayOf, closestOf, lookOf, sighted, wayTo } from "./peilen.js";
import { flightOf, noneOf, planes, titleOf, tripOf } from "./themen/flug.js";

/** How often the words change at most, in milliseconds. */
const PACE = 250;
/** One press of a button goes so many times higher or lower. Whoever holds it goes on after so many milliseconds, by this much in a second. */
const PRESS = 1.5, HELD = 350, CLIMB = 3;
/** What the page gave when the mode was opened, or null while it is off. */
let page = null, /** Where the phone is, and how it is held, see `holding` in handy.js. */ at = null, how = null, /** How many meters over the ground people want to be, once the map has said it. It stays for the next time. */ high, /** The button for that which someone holds: which way it goes, and when it goes on. */ climb = null;
let /** Where the map looks from. */ eye = null, /** The one in the middle, and the one that someone is looking for. */ aimed = null, wanted = null, frame = 0, told = 0, quit = null, came = null;

/** Looks out from there, and from so many times higher if someone wants to. */
const look = (by) => {
  const pose = how.pose, first = !eye;
  if (!at || !pose) return;
  eye = page.city.outlook({ at, ...pose, high, by });
  if (!eye) return;
  high = eye.high;
  const over = `${number(eye.over, eye.over < 3 ? 1 : 0)} m`;
  if ($("above").textContent !== over) $("above").textContent = over;
  if (by) { $("higher").setAttribute("aria-disabled", eye.highest); $("lower").setAttribute("aria-disabled", eye.lowest); }
  if (first) page.hint(`${page.planes ? "Das Handy auf ein Flugzeug richten." : "Das Handy drehen und neigen."} Passt die Richtung nicht ganz, das Bild mit dem Finger zur Seite schieben.`, 10_000);
};
const say = (title, lines = []) => {
  if ($("seen").textContent !== title) $("seen").textContent = title;
  [...$("sky").querySelectorAll("p")].forEach((p, i) => { if (p.textContent !== (lines[i] ?? "")) p.textContent = lines[i] ?? ""; });
};
/** Points the arrow to an aircraft, if it looks for them, and from time to time says anew what is there. */
const step = (now) => {
  frame = requestAnimationFrame(step);
  if (climb && now > climb.due) { look(CLIMB ** (climb.way * Math.min(0.1, (now - climb.due) / 1000))); climb.due = now; }
  const drawn = page.city.planeStatus()?.all ?? [], sought = drawn.filter((p) => p.id === wanted);
  const all = eye ? sighted(eye, how.pose, sought.length ? sought : drawn) : [], hit = aimedAt(all, aimed), goal = hit ?? closestOf(all), ring = $("ring");
  ring.hidden = !eye || !page.planes;
  ring.classList.toggle("hit", Boolean(hit));
  ring.classList.toggle("lost", Boolean(goal && !hit));
  if (goal && !hit) ring.style.setProperty("--to", `${Math.round(goal.arrow)}deg`);
  if ((hit?.id ?? null) !== aimed) { aimed = hit?.id ?? null; told = 0; void page.city.planes({ mark: aimed }); }
  // Whoever was led to one may now look around.
  if (hit) wanted = null;
  if (now - told < PACE) return;
  told = now;
  $("flight").hidden = !hit;
  const p = goal && planes(page.city).find((one) => one.id === goal.id);
  if (!at) say("Standort wird gesucht …");
  else if (how.help) say(...how.help);
  else if (!eye) say("Richtung wird gesucht …");
  else if (!p) say(lookOf(how.pose), [page.planes ? noneOf(page.city) : "„Höher“ und „Tiefer“ ändern, von wie weit oben der Blick kommt."]);
  else if (hit) say(titleOf(p), [tripOf(p), `${flightOf(p)}, ${awayOf(hit.far)}`].filter(Boolean));
  else say(wayTo(goal), [`Dort fliegt: ${titleOf(p)}`, `${flightOf(p)}, ${awayOf(goal.far)}`]);
};

for (const [id, way] of [["higher", 1], ["lower", -1]]) {
  const press = () => look(PRESS ** way);
  heldDown($(id), { down() { climb = { way, due: performance.now() + HELD }; press(); }, up() { climb = null; }, press });
}

const stop = ({ why, id } = {}) => {
  if (!page) return;
  const { city, toast, done } = page;
  page = climb = null;
  quit(); how.stop(); cancelAnimationFrame(frame);
  void city.planes({ mark: null });
  city.outlook(null);
  $("sky").hidden = $("ring").hidden = $("height").hidden = true;
  document.body.classList.remove("skies");
  if (why) toast(why);
  done(id);
  focusOn([came, $("t-themen")]);
};
$("land").onclick = () => stop();
// Whoever presses it moves the phone, and another one may come into the middle meanwhile.
let meant = null;
$("flight").onpointerdown = () => { meant = aimed; };
$("flight").onclick = (e) => stop({ id: e.detail ? meant : aimed });
addEventListener("keydown", (e) => { if (page && e.key === "Escape") { e.stopPropagation(); stop(); } }, true);

export const heaven = {
  get on() { return Boolean(page); },
  /** Opens it, right after the phone allowed to read its compass. `beyond` says how far outside the map a spot is, `planes` whether it looks for aircraft, `id` is one to lead people to, `phone` follows the phone in place of `follow` where the page does so already, and `done` hears when it ends, with the id of an aircraft whose card should open. */
  start(given) {
    page = given;
    came = document.activeElement;
    at = eye = aimed = null; told = 0; wanted = given.id ?? null;
    document.body.classList.add("skies");
    $("sky").hidden = $("height").hidden = false; $("flight").hidden = true;
    $("sky").querySelector("small").hidden = !page.planes;
    $("sky").setAttribute("aria-label", page.planes ? "Flugzeuge am Himmel finden" : "Mit dem Handy umsehen");
    how = holding({ city: page.city, on: $("city"), changed: () => look(), silent: (why) => stop({ why }) });
    quit = (page.phone ?? follow)({
      onSpot: (spot) => {
        const past = page.beyond(spot.at);
        if (past > spot.accuracy) return stop({ why: "Dieser Standort liegt außerhalb der Karte. Mit dem Handy umsehen geht nur in Oelde." });
        // A rough first reading may lie outside although the person doesn't. The next one is better.
        if (past > 0) return;
        at = spot.at;
        how.waits();
        look();
      },
      onPose: how.take,
      onError: (what) => stop({ why: NO_SPOT[what] }),
    });
    frame = requestAnimationFrame(step);
    $("land").focus({ preventScroll: true });
  },
  stop,
};
