// The phone as a window: the map looks where it points, from where the person stands. The theme of the aircraft holds it up to
// the sky and says which one is there, and the button for the own spot looks around the town with it. The page loads this when
// someone first asks for it. Where the phone is and how it is held stays on the device, so keep it that way: the privacy page says so.
import { $, focusOn } from "./bau.js";
import { follow, level, NO_SPOT, turnedBy } from "./ortung.js";
import { aimedAt, awayOf, closestOf, lookOf, sighted, wayTo } from "./peilen.js";
import { flightOf, noneOf, planes, titleOf, tripOf } from "./themen/flug.js";

/** How long a phone may take to say where it points, once it knows where it is, in milliseconds. */
const PATIENCE = 5000;
/** How often the words change at most, in milliseconds. */
const PACE = 250;
/** What helps an iPhone to know north. */
const HELP = { unsure: ["Handy kurz flach halten", ["Hochkant, wie beim Lesen. Danach wieder", "hochhalten."]], weak: ["Kompass stellt sich ein …", ["Das Handy in der Luft wie eine", "liegende Acht bewegen."]] };
/** What the page gave when the mode was opened, or null while it is off. */
let page = null, /** Where the phone is, and where it points, or the word for why it doesn't know that yet, see `compass` in ortung.js. */ at = null, held = null, /** How many degrees the person has pushed the sky to the right of where the compass has it. */ pushed = 0;
let /** Where the map looks from. */ eye = null, /** The one in the middle, and the one that someone is looking for. */ aimed = null, wanted = null, frame = 0, told = 0, wait = 0, quit = null, awake = null, came = null;

/** The screen would go dark while someone holds the phone up and doesn't touch it. */
const stayAwake = async () => { try { if (page && !document.hidden) { const lock = await navigator.wakeLock?.request("screen"); if (page) awake = lock; else void lock?.release(); } } catch { /* Without it the phone keeps to its own time. */ } };
const pose = () => turnedBy(held, pushed);

const look = () => {
  if (!at || !held?.ahead) return;
  const { ahead, up } = pose(), first = !eye;
  eye = page.city.outlook({ at, ahead, up });
  if (first && eye) page.hint(`${page.planes ? "Das Handy auf ein Flugzeug richten." : "Das Handy drehen und neigen."} Passt die Richtung nicht ganz, das Bild mit dem Finger zur Seite schieben.`, 10_000);
};
const say = (title, lines = []) => {
  if ($("seen").textContent !== title) $("seen").textContent = title;
  [...$("sky").querySelectorAll("p")].forEach((p, i) => { if (p.textContent !== (lines[i] ?? "")) p.textContent = lines[i] ?? ""; });
};
/** Points the arrow to an aircraft, if it looks for them, and from time to time says anew what is there. */
const step = (now) => {
  frame = requestAnimationFrame(step);
  const drawn = page.city.planeStatus()?.all ?? [], sought = drawn.filter((p) => p.id === wanted);
  const all = eye ? sighted(eye, pose(), sought.length ? sought : drawn) : [], hit = aimedAt(all, aimed), goal = hit ?? closestOf(all), ring = $("ring");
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
  else if (HELP[held]) say(...HELP[held]);
  else if (!eye) say("Richtung wird gesucht …");
  else if (!p) say(lookOf(pose()), [page.planes ? noneOf(page.city) : "Von etwas weiter oben gesehen, damit kein Haus im Weg steht."]);
  else if (hit) say(titleOf(p), [tripOf(p), `${flightOf(p)}, ${awayOf(hit.far)}`].filter(Boolean));
  else say(wayTo(goal), [`Dort fliegt: ${titleOf(p)}`, `${flightOf(p)}, ${awayOf(goal.far)}`]);
};

/** Fingers push the sky to where it really is, because a compass is often some degrees off. The one that does it, and where it was last. */
let finger = null;
$("city").addEventListener("pointerdown", (e) => { if (page && e.target.tagName === "CANVAS") finger ??= { id: e.pointerId, x: e.clientX }; });
$("city").addEventListener("pointermove", (e) => {
  if (e.pointerId !== finger?.id || !held?.ahead) return;
  // High up in the sky, the same way on the picture is a larger turn.
  const wide = (2 * Math.tan((page.city.gaze().fov * Math.PI) / 360)) / $("city").clientHeight, flat = Math.max(0.3, level(held.ahead));
  pushed -= (((e.clientX - finger.x) * wide) / flat) * (180 / Math.PI);
  finger.x = e.clientX;
  look();
});
for (const name of ["pointerup", "pointercancel"]) $("city").addEventListener(name, (e) => { if (e.pointerId === finger?.id) finger = null; });

const stop = ({ why, id } = {}) => {
  if (!page) return;
  const { city, toast, done } = page;
  page = finger = null;
  quit(); clearTimeout(wait); cancelAnimationFrame(frame);
  void awake?.release(); awake = null;
  void city.planes({ mark: null });
  city.outlook(null);
  $("sky").hidden = $("ring").hidden = true;
  document.body.classList.remove("skies");
  if (why) toast(why);
  done(id);
  focusOn([came, $("t-themen")]);
};
document.addEventListener("visibilitychange", stayAwake);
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
    at = held = eye = aimed = null; pushed = told = 0; wanted = given.id ?? null;
    document.body.classList.add("skies");
    $("sky").hidden = false; $("flight").hidden = true;
    $("sky").querySelector("small").hidden = !page.planes;
    $("sky").setAttribute("aria-label", page.planes ? "Flugzeuge am Himmel finden" : "Mit dem Handy umsehen");
    void stayAwake();
    quit = (page.phone ?? follow)({
      onSpot: (spot) => {
        const past = page.beyond(spot.at);
        if (past > spot.accuracy) return stop({ why: "Dieser Standort liegt außerhalb der Karte. Mit dem Handy umsehen geht nur in Oelde." });
        // A rough first reading may lie outside although the person doesn't. The next one is better.
        if (past > 0) return;
        if (!at) wait = setTimeout(() => { if (!held) stop({ why: "Dieses Gerät meldet nicht, wohin es zeigt." }); }, PATIENCE);
        at = spot.at;
        look();
      },
      onPose: (now) => { held = now; look(); },
      onError: (what) => stop({ why: NO_SPOT[what] }),
    });
    frame = requestAnimationFrame(step);
    $("land").focus({ preventScroll: true });
  },
  stop,
};
