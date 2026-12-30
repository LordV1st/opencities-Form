// The phone as a window: the map looks where it points, from where the person stands. The theme of the aircraft holds it up to
// the sky and says which one is there. The button for the own spot looks around the town with it, and up to the moon, the stars and the
// space station, see sternhimmel.js. The page loads this when someone first asks for it. Where the phone is and how it is held stays on
// the device, so keep it that way: the privacy page says so.
import { $, focusOn, heldDown, make, number } from "./bau.js";
import { holding } from "./handy.js";
import { clock } from "./laden.js";
import { follow, NO_SPOT } from "./ortung.js";
import { aimedAt, awayOf, closestOf, lookOf, sighted, wayTo } from "./peilen.js";
import { daytime } from "./tageszeit.js";
import { flightOf, noneOf, planes, titleOf, tripOf } from "./themen/flug.js";

/** How often the words change at most, in milliseconds. */
const PACE = 250;
/** One press of a button goes so many times higher or lower. Whoever holds it goes on after so many milliseconds, by this much in a second. */
const PRESS = 1.5, HELD = 350, CLIMB = 3;
/** How often the buttons for the sky say anew when each thing shows, in milliseconds. */
const ANEW = 2000;
/** What the page gave when the mode was opened, or null while it is off. */
let page = null, /** Where the phone is, and how it is held, see `holding` in handy.js. */ at = null, how = null, /** How many meters over the ground people want to be, once the map has said it. It stays for the next time. */ high, /** The button for that which someone holds: which way it goes, and when it goes on. */ climb = null;
let /** Where the map looks from. */ eye = null, /** The one in the middle, and the one that someone is looking for. */ aimed = null, wanted = null, /** What stands out on the map, which is one of them. */ marked = null, frame = 0, told = 0, quit = null, came = null;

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
const mark = (id) => { if (id === marked) return; marked = id; if (page.planes) void page.city.planes({ mark: id }); else stars?.mark(id); };

let /** The real sky once it is there, or null in the theme of the aircraft. */ stars = null, /** Another time that the map shows meanwhile, with what a theme had lent it `before`. `pass` says that the station flies over right now. */ lent = null, /** The buttons for what there is to find, and when they were last right. */ offered = [], checked = 0, /** What the button beside „Fertig“ does right now. */ press = null;
/** Each button says when it can be found. They keep their order until the map shows another time, so that none moves away under a finger. */
const offer = (anew) => {
  const old = new Map(offered.map((b, i) => [b.dataset.id, { b, i }])), finds = stars.finds().map((f, i) => ({ ...f, i: (!anew && old.get(f.id)?.i) ?? i - 0.5 })).sort((a, b) => a.i - b.i);
  offered = finds.map(({ id, name, now, when }) => {
    const b = old.get(id)?.b ?? make("button", "", { onclick: () => seek(id === wanted ? null : id) }), said = now ? "jetzt" : `${id === "iss" ? "um" : "ab"} ${clock(when)} Uhr`;
    if (b.dataset.said !== said) { Object.assign(b.dataset, { id, said }); b.replaceChildren(make("span", name), make("small", said)); }
    return b;
  });
  const box = $("finds");
  if (offered.length !== box.childElementCount || offered.some((b, i) => box.children[i] !== b)) box.replaceChildren(...offered);
  box.hidden = !offered.length;
  checked = performance.now();
};
/** Someone looks for one of them, or for none any more. */
const seek = (id) => { wanted = id; told = 0; for (const b of offered) b.setAttribute("aria-pressed", b.dataset.id === id); };
/** Shows the sky of another time, or with null the one that the map had before. */
const lend = (next) => {
  if (!lent && !next) return;
  const before = lent ? lent.before : daytime.lent;
  stars.run(next?.pass ?? null);
  // While the station goes over it, the light of the town stays as it is, because new shadows for every moment would be too much for a phone.
  const when = next && (next.pass ? next.pass.top.when : next.when);
  lent = next && { ...next, before };
  page.sky(next ? { when, air: null, name: `Himmel um ${clock(when)} Uhr`, icon: "i-light", taken() {} } : before);
  offer(true);
  seek(next?.id ?? null);
};
const act = (name, does) => { const b = $("later"); press = does; b.hidden = !does; if (does && b.textContent !== name) b.textContent = name; };
$("later").onclick = () => press?.();
/** What there is in the sky by itself, or where to turn for what someone wants to find. */
const tellSky = (hit, goal, sought) => {
  const time = lent ? `Der Himmel um ${clock(stars.when)} Uhr${lent.pass ? `, ${stars.fast}-mal so schnell` : ""}.` : "", missing = wanted && !sought ? stars.later(wanted) : null;
  if (lent) act("Zurück zu jetzt", () => lend(null)); else act(missing?.pass ? "Überflug ansehen" : `${clock(missing?.when ?? 0)} Uhr zeigen`, missing?.when ? () => lend({ ...missing, id: wanted }) : null);
  if (missing) say(missing.title, [missing.text]);
  else if (hit) say(...stars.tell(hit.id));
  else if (goal) say(wayTo(goal), [`Dort: ${stars.tell(goal.id)[0]}`, time].filter(Boolean));
  else say(lookOf(how.pose), [time || page.behind?.() || "Einen Namen antippen, dann zeigt ein Pfeil dorthin."]);
};
const tellPlane = (hit, goal) => {
  const p = goal && planes(page.city).find((one) => one.id === goal.id);
  if (!p) say(lookOf(how.pose), [noneOf(page.city)]);
  else if (hit) say(titleOf(p), [tripOf(p), `${flightOf(p)}, ${awayOf(hit.far)}`].filter(Boolean));
  else say(wayTo(goal), [`Dort fliegt: ${titleOf(p)}`, `${flightOf(p)}, ${awayOf(goal.far)}`]);
};
/** Points the arrow to an aircraft, or to what someone wants to find in the sky, and from time to time says anew what is there. */
const step = (now) => {
  frame = requestAnimationFrame(step);
  if (climb && now > climb.due) { look(CLIMB ** (climb.way * Math.min(0.1, (now - climb.due) / 1000))); climb.due = now; }
  if (lent?.pass && !stars.running) lend(null);
  const drawn = page.planes ? page.city.planeStatus()?.all ?? [] : stars?.things() ?? [], sought = drawn.filter((p) => p.id === wanted);
  const all = eye ? sighted(eye, how.pose, sought.length ? sought : drawn) : [], hit = aimedAt(all, aimed), goal = hit ?? (page.planes ? closestOf(all) : sought.length ? all[0] : null), ring = $("ring");
  // A constellation is larger than the ring, and its lines light up instead.
  ring.hidden = !eye || !(page.planes || goal) || Boolean(hit && drawn.find((p) => p.id === hit.id).large);
  ring.classList.toggle("hit", Boolean(hit));
  ring.classList.toggle("lost", Boolean(goal && !hit));
  if (goal && !hit) ring.style.setProperty("--to", `${Math.round(goal.arrow)}deg`);
  if ((hit?.id ?? null) !== aimed) { aimed = hit?.id ?? null; told = 0; }
  // Whoever was led to one may now look around.
  if (hit && hit.id === wanted) seek(null);
  mark(aimed ?? (page.planes ? null : wanted));
  if (now - told < PACE) return;
  told = now;
  $("flight").hidden = !hit || !page.planes;
  if (!at) say("Standort wird gesucht …");
  else if (how.help) say(...how.help);
  else if (!eye) say("Richtung wird gesucht …");
  else if (page.planes) tellPlane(hit, goal);
  else if (stars) tellSky(hit, goal, sought.length);
  else say(lookOf(how.pose), ["„Höher“ und „Tiefer“ ändern, von wie weit oben der Blick kommt."]);
  if (stars && now - checked > ANEW) offer();
};
/** The real sky is there. */
const starry = (sky) => { if (!sky || !page || page.planes) return; stars = sky; stars.look(true); offer(true); };

for (const [id, way] of [["higher", 1], ["lower", -1]]) {
  const press = () => look(PRESS ** way);
  heldDown($(id), { down() { climb = { way, due: performance.now() + HELD }; press(); }, up() { climb = null; }, press });
}

const stop = ({ why, id } = {}) => {
  if (!page) return;
  const { city, toast, done } = page;
  if (stars) { lend(null); stars.look(false); }
  mark(null);
  page = climb = stars = press = null; offered = [];
  quit(); how.stop(); cancelAnimationFrame(frame);
  city.outlook(null);
  $("sky").hidden = $("ring").hidden = $("height").hidden = $("finds").hidden = $("later").hidden = true;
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
  /** Opens it, right after the phone allowed to read its compass. `beyond` says how far outside the map a spot is, `planes` whether it looks for aircraft, `id` is one to lead people to, and otherwise `stars` promises the real sky, `sky` shows the light of another time and `behind` says what is in front of the stars right now, `phone` follows the phone in place of `follow` where the page does so already, and `done` hears when it ends, with the id of an aircraft whose card should open. */
  start(given) {
    page = given;
    came = document.activeElement;
    at = eye = aimed = null; marked = null; told = 0; wanted = given.id ?? null;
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
    void given.stars?.then(starry);
    frame = requestAnimationFrame(step);
    $("land").focus({ preventScroll: true });
  },
  stop,
};
