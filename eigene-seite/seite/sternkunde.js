// What there is to find in the sky over Oelde, and what to say about it. Works without the page and without the map, so it can be tested.
import { number, wayOf } from "./bau.js";
import { aheadOf, arrowOf, heavenAt, passesOver, risesFrom, seenIn, spotOf, stationAt, STARRY, times, wayOver } from "./gestirne.js";
import { clock } from "./laden.js";

/** So many degrees over the horizon something can be found, even if a house may still hide it. */
const LOW = 2;
/** How many degrees beside it a phone may point and still mean it: a single light, the middle of a constellation, and what everybody looks for. */
const REACH = { star: 4, planet: 7, figure: 12, moon: 8, iss: 9 };
/** What is worth a button besides the moon, the station and the planets, as far as it comes up in the next 24 hours. */
const BEST = ["wagen", "Polarstern", "Ori", "Cas", "Cyg", "Leo", "Sirius", "Wega"];
const MOON = "mond", ISS = "iss";
/** Where something stands, in words. */
const placed = (at) => { const { up, toward } = spotOf(at); return `${Math.round(up)} Grad hoch im ${wayOf(toward)}en`; };
const round = (n, to) => number(Math.round(n / to) * to);
const millions = (km) => (km < 1e9 ? `${round(km / 1e6, 1)} Millionen km` : `${number(km / 1e9, 1)} Milliarden km`);

/** Everything about the sky over a `place`, from the `chart` in sterne.json. */
export function skyOf(chart, place) {
  const hundredths = ([a, b]) => arrowOf(a / 100, b / 100), nameOf = (id) => chart.figures.find((f) => f.id === id).name;
  /** What stands still between the stars, by its id. A star has its name as its id. */
  const fixed = new Map([
    ...chart.figures.filter((f) => f.at).map(({ id, name, at, part }) => [id, { kind: "figure", name, arrow: hundredths(at), about: part ? `Sieben Sterne im Sternbild ${nameOf(part)}` : "Sternbild" }]),
    ...chart.named.map(([name, figure, i]) => [name, { kind: "star", name, arrow: hundredths(chart.stars[i]), about: `Stern im Sternbild ${nameOf(figure)}` }]),
  ]);
  /** The arrow to something at one of the moments that `heavenAt` gives. */
  const to = (id) => (is) => (id === MOON ? is.moon.at : fixed.has(id) ? times(is.frame, fixed.get(id).arrow) : is.planets.find((p) => p.id === id)?.at);
  const kindOf = (id) => (id === MOON ? "moon" : id === ISS ? ISS : fixed.get(id)?.kind ?? "planet");
  let ahead = null, passes = null;
  /** The next 24 hours and the next times that the station comes over. Both take a moment to work out, so they stay for ten minutes. */
  const soon = (now) => { const step = Math.floor(now / 600_000); if (ahead?.step !== step) ahead = { step, list: aheadOf(place, now) }; return ahead.list; };
  const over = (track, now) => { const step = Math.floor(now / 600_000); if (passes?.track !== track || passes.step !== step) passes = { track, step, list: passesOver(track, place, now) }; return passes.list.filter((p) => p.to > now); };
  /** The next pass that people can see, or else just the next one. */
  const passOf = (track, now) => { const all = over(track, now); return all.find((p) => p.seen) ?? all[0] ?? null; };

  return {
    /** Everything at a moment: the sky as `heavenAt` gives it, the space station while it is over the horizon, and whether stars show. */
    at(when, track = null) { const is = heavenAt(place, when), station = stationAt(track, place, when); return { ...is, when, dark: spotOf(is.sun).up <= STARRY, station: station?.at[2] > 0 ? station : null }; },
    /** What a phone can point at then, each with an arrow, with how many degrees beside it still count, and whether it is so `large` that nobody needs a ring around it. */
    things(is) {
      const list = [[MOON, is.moon.at], [ISS, is.station?.at], ...(is.dark ? [...is.planets.map((p) => [p.id, p.at]), ...[...fixed.keys()].map((id) => [id, to(id)(is)])] : [])];
      return list.filter(([, at]) => at && spotOf(at).up > LOW).map(([id, at]) => { const kind = kindOf(id); return { id, to: at, reach: REACH[kind], large: kind === "figure" }; });
    },
    /** What to say about something that a phone points at. */
    tell(id, is) {
      if (id === MOON) return ["Mond", [is.moon.phase, `Zu ${Math.round(is.moon.lit * 100)} Prozent hell, ${round(is.moon.far, 1000)} km entfernt`]];
      if (id === ISS) { const { far, high, lit } = is.station; return ["Internationale Raumstation", [`${round(far, 10)} km entfernt, ${round(high, 10)} km über der Erde`, !lit ? "Im Erdschatten, für das Auge unsichtbar" : is.dark ? "Ein heller Punkt, der nicht blinkt" : "Am Tag für das Auge unsichtbar"]]; }
      const star = fixed.get(id), planet = is.planets.find((p) => p.id === id);
      if (planet) return [planet.name, [`Planet, ${millions(planet.far)} entfernt`, placed(planet.at)]];
      return [star.name, [star.about, id === "Polarstern" ? "Steht immer fast genau im Norden" : placed(to(id)(is))]];
    },
    /** What has a button at a moment: what shows right then comes first, and then what shows in the next 24 hours, each with that time. */
    finds(now, track = null) {
      const list = soon(now), is = this.at(now, track), ready = new Set(this.things(is).map((t) => t.id)), pass = track && passOf(track, now);
      const rest = [...is.planets.map((p) => p.id), ...BEST].map((id) => ({ id, when: ready.has(id) ? now : seenIn(list, to(id))?.when }));
      const all = [{ id: MOON, when: ready.has(MOON) ? now : seenIn(list, to(MOON), true)?.when }, ...(track ? [{ id: ISS, when: ready.has(ISS) ? now : pass?.from }] : []), ...rest].filter((f) => f.when);
      // The moon and the station are what most people look for, so they always come first.
      const first = (f) => (f.id === MOON || f.id === ISS ? 0 : f.when);
      return all.sort((a, b) => first(a) - first(b)).map((f) => ({ ...f, name: f.id === MOON ? "Mond" : f.id === ISS ? "ISS" : fixed.get(f.id)?.name ?? is.planets.find((p) => p.id === f.id).name, now: f.when === now }));
    },
    /** What to say about something that doesn't show at a moment, and when it does: a title, a text and the time, or for the station its whole `pass`. */
    later(id, now, track = null) {
      const moonAt = (when) => heavenAt(place, when).moon, next = id === ISS ? null : seenIn(soon(now), to(id), id === MOON);
      if (id === ISS) {
        const pass = passOf(track, now);
        if (!pass) return { title: "Heute keine ISS über Oelde", text: "In den nächsten 24 Stunden kommt sie nicht vorbei." };
        const { dark } = this.at(pass.top.when), eye = pass.seen ? "Ein heller Punkt, der nicht blinkt." : dark ? "Im Erdschatten, also für das Auge unsichtbar." : "Am Tag, also für das Auge unsichtbar.";
        return { title: pass.seen ? `Die ISS ist um ${clock(pass.from)} Uhr zu sehen` : `ISS über Oelde um ${clock(pass.from)} Uhr`, text: `Von ${wayOf(pass.start)}en nach ${wayOf(pass.end)}en, bis ${Math.round(pass.top.up)} Grad hoch. ${eye}`, when: pass.from, pass };
      }
      if (id === MOON) {
        const { phase } = moonAt(next?.when ?? now), rises = risesFrom((when) => moonAt(when).at, now);
        return { title: next ? `Der Mond zeigt sich ab ${clock(next.when)} Uhr` : "Der Mond steht heute zu tief", text: rises ? `Er geht um ${clock(rises.when)} Uhr im ${wayOf(rises.toward)}en auf, als ${phase.replace(/^\w+(?= )/, (word) => word.toLowerCase())}.` : `${phase}.`, when: next?.when };
      }
      const name = fixed.get(id)?.name ?? heavenAt(place, now).planets.find((p) => p.id === id).name;
      return next ? { title: `${name}: ab ${clock(next.when)} Uhr`, text: `Dann ${placed(to(id)(next))}.`, when: next.when } : { title: `${name}: heute nicht zu sehen`, text: "Steht in den nächsten 24 Stunden nur am Tag oder zu tief am Himmel." };
    },
    /** The way of the station over the sky around a moment. */
    way: (track, when) => wayOver(track, place, when),
  };
}
