// The phone as a window: the map looks where it points, from where the person stands. The theme of the aircraft holds it up to
// the sky and says which one is there. The button for the own spot looks around the town with it, and up to the moon, the stars and the
// space station. What there is to find is up to a finder, see finden.js. The page loads this when someone first asks for it. Where the
// phone is and how it is held stays on the device, so keep it that way: the privacy page says so.
import { $, focusOn, heldDown, number } from "./bau.js";
import { planeFinder, starFinder } from "./finden.js";
import { holding } from "./handy.js";
import { follow, NO_SPOT } from "./ortung.js";
import { aimedAt, lookOf, sighted } from "./peilen.js";

/** How often the words change at most, in milliseconds. */
const PACE = 250;
/** One press of a button goes so many times higher or lower. Whoever holds it goes on after so many milliseconds, by this much in a second. */
const PRESS = 1.5, HELD = 350, CLIMB = 3;
/** What the page gave when the mode was opened, or null while it is off. */
let page = null, /** Where the phone is, and how it is held, see `holding` in handy.js. */ at = null, how = null, /** How many meters over the ground people want to be, once the map has said it. It stays for the next time. */ high, /** The button for that which someone holds: which way it goes, and when it goes on. */ climb = null;
let /** Where the map looks from. */ eye = null, /** What there is to find, or null until the real sky has loaded. */ finder = null, /** The id of the one in the middle. */ aimed = null, frame = 0, told = 0, quit = null, came = null;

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
/** Points the arrow to what someone looks for, and from time to time says anew what is there. */
const step = (now) => {
  frame = requestAnimationFrame(step);
  if (climb && now > climb.due) { look(CLIMB ** (climb.way * Math.min(0.1, (now - climb.due) / 1000))); climb.due = now; }
  const all = eye && finder ? sighted(eye, how.pose, finder.things()) : [], hit = aimedAt(all, aimed), goal = hit ?? finder?.goal(all) ?? null, ring = $("ring");
  ring.hidden = !eye || !finder?.ring(hit, goal);
  ring.classList.toggle("hit", Boolean(hit));
  ring.classList.toggle("lost", Boolean(goal && !hit));
  if (goal && !hit) ring.style.setProperty("--to", `${Math.round(goal.arrow)}deg`);
  if ((hit?.id ?? null) !== aimed) { aimed = hit?.id ?? null; told = 0; finder.aim(aimed); }
  if (now - told < PACE) return;
  told = now;
  $("flight").hidden = !hit || !page.planes;
  if (!at) say("Standort wird gesucht …");
  else if (how.help) say(...how.help);
  else if (!eye) say("Richtung wird gesucht …");
  else if (finder) say(...finder.say(hit, goal, how.pose));
  else say(lookOf(how.pose), ["„Höher“ und „Tiefer“ ändern, von wie weit oben der Blick kommt."]);
};

for (const [id, way] of [["higher", 1], ["lower", -1]]) {
  const press = () => look(PRESS ** way);
  heldDown($(id), { down() { climb = { way, due: performance.now() + HELD }; press(); }, up() { climb = null; }, press });
}

/** Ends it for something else, such as a link that someone opened. */
const stop = ({ why, id } = {}) => {
  if (!page) return;
  const { city, toast, done } = page;
  finder?.stop();
  page = climb = finder = null;
  quit(); how?.stop(); how = null; cancelAnimationFrame(frame);
  city.outlook(null);
  $("center-flight").hidden = true;
  $("sky").hidden = $("ring").hidden = $("height").hidden = true;
  document.body.classList.remove("skies");
  if (why) toast(why);
  done(id);
  focusOn([came, $("t-themen")]);
};
/** Ends it for whoever is done looking. A passenger comes `back` to the card of their flight. */
const leave = () => stop({ id: page?.back });
$("land").onclick = leave;
// Whoever presses it moves the phone, and another one may come into the middle meanwhile.
let meant = null;
$("flight").onpointerdown = () => { meant = aimed; };
$("flight").onclick = (e) => stop({ id: e.detail ? meant : aimed });
addEventListener("keydown", (e) => { if (page && e.key === "Escape") { e.stopPropagation(); leave(); } }, true);

export const heaven = {
  get on() { return Boolean(page); },
  /** Whether someone sits in an aircraft, where they only watch, as on a bus. */
  get seated() { return Boolean(page?.back); },
  /** A passenger can follow the town, or turn the view by dragging or using the arrow keys. */
  board(given) {
    page = { ...given, back: given.id };
    came = document.activeElement;
    const { city, id, name } = given, map = $("city"), center = $("center-flight");
    const controller = new AbortController(), { signal } = controller;
    let yaw = 0, pitch = 0, finger = null;
    const update = () => {
      const eye = city.outlook({ id, yaw, pitch });
      if (!eye) return stop({ why: "Für diesen Flug gibt es keine aktuellen Positionsdaten mehr." });
      ({ pitch } = eye);
    };
    const turn = (x, y) => {
      yaw += x; pitch += y;
      update();
    };
    map.addEventListener("pointerdown", (e) => {
      if (finger || e.button !== 0) return;
      finger = e;
      map.setPointerCapture(e.pointerId);
    }, { signal });
    map.addEventListener("pointermove", (e) => {
      if (finger?.pointerId !== e.pointerId) return;
      const scale = 1.2 / map.clientHeight;
      turn((e.clientX - finger.clientX) * scale, (e.clientY - finger.clientY) * scale);
      finger = e;
    }, { signal });
    map.addEventListener("lostpointercapture", () => { finger = null; }, { signal });
    addEventListener("keydown", (e) => {
      // With Alt or Cmd the arrows are the browser's way back.
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const by = { ArrowLeft: [0.1, 0], ArrowRight: [-0.1, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
      if (by) { e.preventDefault(); e.stopPropagation(); turn(...by); }
    }, { signal, capture: true });
    center.addEventListener("click", () => { yaw = pitch = 0; update(); }, { signal });
    document.body.classList.add("skies");
    $("sky").hidden = center.hidden = $("sky").querySelector("small").hidden = false;
    $("flight").hidden = true;
    $("sky").setAttribute("aria-label", "Blick aus dem Flugzeug");
    say(name, ["3D-Ansicht mit Live-Flugdaten", "Ziehen oder Pfeiltasten zum Umsehen"]);
    const check = setInterval(update, 500);
    quit = () => { controller.abort(); clearInterval(check); };
    center.focus({ preventScroll: true });
    update();
  },
  /** Opens it, right after the phone allowed to read its compass. `beyond` says how far outside the map a spot is, `planes` whether it looks for aircraft and `id` is one to lead people to, and otherwise `stars` promises the real sky, with `glance`, `live`, `now` and `behind` for `starFinder`, `phone` follows the phone in place of `follow` where the page does so already, and `done` hears when it ends, with the id of an aircraft whose card should open. */
  start(given) {
    page = given;
    came = document.activeElement;
    at = eye = aimed = null; told = 0;
    finder = given.planes ? planeFinder(given.city, given.id) : null;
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
    // Whoever has closed it meanwhile, or opened it anew, needs no stars from this time.
    void given.stars?.then((stars) => { if (stars && page === given) finder = starFinder(stars, given); });
    frame = requestAnimationFrame(step);
    $("land").focus({ preventScroll: true });
  },
  stop, leave,
};
