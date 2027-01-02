// What people find with a phone that they hold up: aircraft, or the sun, the moon, the stars and the space station. Both are a finder, which
// himmel.js asks in every picture for the `things` that a phone can point at, for the `goal` of the arrow and what to `say`. It hears
// with `aim` which of them is in the middle, or null. This also fills the buttons below the words.
import { $, make, refill } from "./bau.js";
import { clock } from "./laden.js";
import { awayOf, closestOf, lookOf, wayTo } from "./peilen.js";
import { flightOf, noneOf, planes, titleOf, tripOf } from "./themen/flug.js";

/** How often the buttons for the sky say anew when each thing shows, in milliseconds. */
const ANEW = 2000;

/** The aircraft over the map. `wanted` is the id of one to lead people to, and otherwise the closest is the goal. */
export function planeFinder(city, wanted) {
  return {
    things() { const drawn = city.planeStatus()?.all ?? [], sought = drawn.filter((p) => p.id === wanted); return sought.length ? sought : drawn; },
    goal: closestOf,
    ring: () => true,
    // Whoever was led to one may now look around.
    aim(id) { if (id) wanted = null; void city.planes({ mark: id }); },
    say(hit, goal, pose) {
      const p = goal && planes(city).find((one) => one.id === goal.id);
      if (!p) return [lookOf(pose), [noneOf(city)]];
      if (hit) return [titleOf(p), [tripOf(p), `${flightOf(p)}, ${awayOf(hit.far)}`].filter(Boolean)];
      return [wayTo(goal), [`Dort fliegt: ${titleOf(p)}`, `${flightOf(p)}, ${awayOf(goal.far)}`]];
    },
    stop() { void city.planes({ mark: null }); },
  };
}

/** The real sky, see sternhimmel.js. `glance` shows the map at another time for a while, `live` says whether it shows the time that it is, `now` brings that back, and `behind` says what is in front of the stars right now. */
export function starFinder(stars, { glance, live, now: goLive, behind }) {
  let aimed = null, wanted = null, /** Another time that the map shows meanwhile. `pass` says that the station flies over right now. */ other = null, /** The buttons for what there is to find, and when they were last right. */ offered = [], checked = 0;
  /** Each button says when its thing shows. They keep their order until the map shows another time, so that none moves away under a finger. */
  const offer = (anew) => {
    const old = anew ? [] : offered.map((b) => b.dataset.id), box = $("finds");
    // A new one, such as the station once its way has come, goes to where it belongs.
    const all = stars.finds().map((f, i) => ({ ...f, place: old.includes(f.id) ? old.indexOf(f.id) : i - 0.5 })).sort((a, b) => a.place - b.place), now = all.map(({ id, name, now, when }) => {
      const b = offered.find((one) => one.dataset.id === id) ?? make("button", "", { onclick: () => seek(id === wanted ? null : id) }), said = !when ? "heute nicht" : now && live() ? "jetzt" : `${now || id === "iss" ? "um" : "ab"} ${clock(when)} Uhr`;
      if (b.dataset.said !== said) { Object.assign(b.dataset, { id, said }); b.replaceChildren(make("span", name), make("small", said)); }
      return b;
    });
    if (now.length !== box.childElementCount || now.some((b, i) => box.children[i] !== b)) refill(box, () => box.replaceChildren(...now));
    offered = now;
    box.hidden = !now.length;
    checked = performance.now();
  };
  const mark = () => stars.mark(aimed ?? wanted);
  /** Someone looks for one of them, or for none any more. What is in the middle already is found. */
  const seek = (id) => { wanted = id === aimed ? null : id; for (const b of offered) b.setAttribute("aria-pressed", b.dataset.id === wanted); mark(); };
  /** Shows the sky of another time, or with null the one that it was. */
  const show = (next) => {
    if (!other && !next) return;
    other = next;
    stars.run(next?.pass ?? null);
    glance(next && { when: next.when, air: null, name: `Himmel um ${clock(next.when)} Uhr`, icon: "i-light" });
    offer(true);
    seek(next?.id ?? null);
  };
  const act = (name, does) => { const b = $("later"); b.hidden = !does; b.onclick = does; if (does && b.textContent !== name) b.textContent = name; };
  stars.look(true);
  offer(true);
  return {
    things() {
      if (other?.pass && !stars.running) show(null);
      if (performance.now() - checked > ANEW) offer();
      const all = stars.things(), sought = all.filter((t) => t.id === wanted);
      return sought.length ? sought : all;
    },
    goal: (all) => all.find((t) => t.id === wanted) ?? null,
    // A constellation is larger than the ring, and its lines light up instead.
    ring: (hit, goal) => Boolean(goal) && !(hit && stars.things().find((t) => t.id === hit.id)?.large),
    aim(id) { aimed = id; if (id && id === wanted) seek(null); else mark(); },
    say(hit, goal, pose) {
      const time = !live() && `Der Himmel um ${clock(stars.when)} Uhr${other?.pass ? `, ${stars.fast}-mal so schnell` : ""}.`, missing = wanted && !stars.things().some((t) => t.id === wanted) ? stars.later(wanted) : null;
      // Whoever watches the station and then looks for the moon gets to the moon from there.
      if (missing?.when && other?.id !== wanted) act(missing.pass ? "Überflug ansehen" : `${clock(missing.when)} Uhr zeigen`, () => show({ ...missing, id: wanted })); else if (!live()) act("Zurück zu jetzt", () => { show(null); goLive(); offer(true); }); else act();
      if (missing) return [missing.title, [missing.text]];
      if (hit) return stars.tell(hit.id);
      if (goal) { const [name, , care] = stars.tell(goal.id); return [wayTo(goal), [`Dort: ${name}`, [time, care].filter(Boolean).join(" ")].filter(Boolean)]; }
      return [lookOf(pose), [time || behind() || "Einen Namen antippen, dann zeigt ein Pfeil dorthin."]];
    },
    stop() { show(null); stars.look(false); $("finds").hidden = true; act(); },
  };
}
