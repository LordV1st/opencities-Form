// What there is to find in the sky over Oelde, and what to say about it. Works without the page and without the map, so it can be tested.
import { number, wayOf } from "./bau.js";
import { aheadOf, arrowOf, heavenAt, moonTo, passesOver, PLANETS, risesFrom, seenIn, spotOf, stationAt, sunTo, times, wayOver } from "./gestirne.js";
import { clock } from "./laden.js";
import { EDGE } from "./licht.js";
import { riseOf } from "./ortung.js";

/** So many degrees over the horizon something can be found, even if a house may still hide it. */
const LOW = 2;
/** Of a thinner moon nobody finds anything, because it stands close to the sun. This much of it has to shine. */
const THIN = 0.02;
/** How many degrees beside it a phone may point and still mean it: a single light, the middle of a constellation, and what everybody looks for. */
const REACH = { star: 4, planet: 7, figure: 12, sun: 7, moon: 8, iss: 9 };
/** What is worth a button besides the sun, the moon, the station and the planets, as far as it comes up in the next 24 hours. */
const BEST = ["wagen", "Polarstern", "Ori", "Cas", "Cyg", "Leo", "Sirius", "Wega"];
/** Whoever holds a phone up to the sun also looks there. */
const CARE = "Nie ohne Schutz in die echte Sonne schauen";
const SUN = "sonne", MOON = "mond", ISS = "iss";
/** Works something out for a moment, and then not again for ten minutes unless it is about something else. */
const lasting = (work) => { let last = [], got; return (now, about) => { const step = Math.floor(now / 600_000); if (last[0] !== step || last[1] !== about) { got = work(now, about); last = [step, about]; } return got; }; };
/** Where something stands, in words. */
const placed = (at) => { const { up, toward } = spotOf(at); return `${Math.max(0, Math.round(up))} Grad hoch im ${wayOf(toward)}en`; };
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
  const to = (id) => (is) => (id === SUN ? is.sun : id === MOON ? is.moon.at : fixed.has(id) ? times(is.frame, fixed.get(id).arrow) : is.planets.find((p) => p.id === id)?.at);
  const kindOf = (id) => (id === SUN ? "sun" : id === MOON ? "moon" : id === ISS ? ISS : fixed.get(id)?.kind ?? "planet");
  /** How the page calls everything that has a button. */
  const called = (id) => fixed.get(id)?.name ?? { [SUN]: "Sonne", [MOON]: "Mond", [ISS]: "ISS" }[id] ?? PLANETS.find((p) => p[0] === id)[1];
  /** Whether something can be seen at a moment, as far as the light goes. The moon also shows by day, and the sun whenever it is up. */
  const shows = (id) => (is) => (id === SUN ? riseOf(is.sun) > EDGE : id === MOON ? is.moon.lit >= THIN : is.dark);
  /** The next 24 hours, when the sun and the moon come up and when the station comes over. */
  const soon = lasting((now) => aheadOf(place, now)), sunrise = lasting((now) => risesFrom((when) => sunTo(place, when), now, EDGE)), moonrise = lasting((now) => risesFrom((when) => moonTo(place, when), now)), passes = lasting((now, track) => passesOver(track, place, now));
  /** Whether the way of the station is known for a moment. The map can show the light of another year. */
  const known = (track, now) => Boolean(stationAt(track, place, now));
  /** The next pass that people can see, or else just the next one. */
  const passOf = (track, now) => { const all = passes(now, track).filter((p) => p.to > now); return all.find((p) => p.seen) ?? all[0] ?? null; };

  return {
    /** Everything at a moment: the sky as `heavenAt` gives it, and the space station while it is over the horizon. */
    at(when, track = null) { const station = stationAt(track, place, when); return { ...heavenAt(place, when), station: station?.at[2] > 0 ? station : null }; },
    /** What a phone can point at then, each with an arrow, with how many degrees beside it still count, and whether it is so `large` that nobody needs a ring around it. */
    things(is) {
      const list = [...[SUN, MOON].filter((id) => shows(id)(is)).map((id) => [id, to(id)(is)]), [ISS, is.station?.at], ...(is.dark ? [...is.planets.map((p) => [p.id, p.at]), ...[...fixed.keys()].map((id) => [id, to(id)(is)])] : [])];
      return list.filter(([id, at]) => at && (id === SUN || riseOf(at) > LOW)).map(([id, at]) => { const kind = kindOf(id); return { id, to: at, reach: REACH[kind], large: kind === "figure" }; });
    },
    /** What to say about something that a phone points at: its name, two lines, and what to take care of on the way there. */
    tell(id, is) {
      if (id === SUN) return ["Sonne", [placed(is.sun), CARE], CARE];
      if (id === MOON) return ["Mond", [is.moon.phase, `Zu ${Math.round(is.moon.lit * 100)} Prozent hell, ${round(is.moon.far, 1000)} km entfernt`]];
      if (id === ISS) { const { far, high, lit, day } = is.station; return ["Internationale Raumstation", [`${round(far, 10)} km entfernt, ${round(high, 10)} km über der Erde`, !lit ? "Im Erdschatten, für das Auge unsichtbar" : day ? "Am Tag für das Auge unsichtbar" : "Ein heller Punkt, der nicht blinkt"]]; }
      const star = fixed.get(id), planet = is.planets.find((p) => p.id === id);
      if (planet) return [planet.name, [`Planet, ${millions(planet.far)} entfernt`, placed(planet.at)]];
      return [star.name, [star.about, id === "Polarstern" ? "Steht immer fast genau im Norden" : placed(to(id)(is))]];
    },
    /** What has a button at a moment: what shows right then comes first, and then what shows in the next 24 hours, each with that time. The sun always has one. The moon and the station have one without a time too, because people ask for them. */
    finds(now, track = null) {
      const list = soon(now), is = this.at(now, track), ready = new Set(this.things(is).map((t) => t.id)), over = known(track, now), pass = over && passOf(track, now);
      const rest = [...is.planets.map((p) => p.id), ...BEST].map((id) => ({ id, when: ready.has(id) ? now : seenIn(list, to(id), shows(id))?.when })).filter((f) => f.when);
      // The sun can be found as soon as it is up, so its button says when it rises.
      const all = [{ id: SUN, when: ready.has(SUN) ? now : sunrise(now)?.when }, { id: MOON, when: ready.has(MOON) ? now : seenIn(list, to(MOON), shows(MOON))?.when }, ...(over ? [{ id: ISS, when: ready.has(ISS) ? now : pass?.from }] : []), ...rest];
      // The sun, the moon and the station are what most people look for, so they always come first.
      const first = (f) => ([SUN, MOON, ISS].includes(f.id) ? 0 : f.when);
      return all.sort((a, b) => first(a) - first(b)).map((f) => ({ ...f, name: called(f.id), now: f.when === now }));
    },
    /** What to say about something that doesn't show at a moment, and when it does: a title, a text and the time, and for the station that of its highest point and its whole `pass`. */
    later(id, now, track = null) {
      if (id === ISS) {
        if (!known(track, now)) return { title: "Die Bahn der ISS ist nicht bekannt", text: "Die Karte kennt sie nur für die nächsten anderthalb Tage." };
        const pass = passOf(track, now);
        if (!pass) return { title: "Heute keine ISS über Oelde", text: "In den nächsten 24 Stunden kommt sie nicht vorbei." };
        const { from, start, end, top, seen, day } = pass, eye = seen ? "Ein heller Punkt, der nicht blinkt." : day ? "Am Tag, also für das Auge unsichtbar." : "Im Erdschatten, also für das Auge unsichtbar.";
        return { title: seen ? `Die ISS ist um ${clock(from)} Uhr zu sehen` : `ISS über Oelde um ${clock(from)} Uhr`, text: `Von ${wayOf(start)}en nach ${wayOf(end)}en, bis ${Math.round(top.up)} Grad hoch. ${eye}`, when: top.when, pass };
      }
      const next = seenIn(soon(now), to(id), shows(id)), when = next?.when;
      if (id === SUN && next) { const rises = sunrise(now); return { title: `Die Sonne geht um ${clock(rises.when)} Uhr auf`, text: `Im ${wayOf(rises.toward)}en. Ab ${clock(when)} Uhr steht sie hoch genug über den Häusern.`, when }; }
      if (id === MOON) {
        if (!next) return soon(now).some((is) => is.moon.phase === "Neumond") ? { title: "Heute ist Neumond", text: "Der Mond steht neben der Sonne und ist nicht zu sehen." } : { title: "Der Mond ist heute nicht zu sehen", text: "Nur eine schmale Sichel leuchtet, und die steht nah an der Sonne." };
        const { phase } = next.moon, rises = moonrise(now);
        return { title: `Der Mond zeigt sich ab ${clock(when)} Uhr`, text: rises?.when <= when ? `Er geht um ${clock(rises.when)} Uhr im ${wayOf(rises.toward)}en auf, als ${phase.replace(/^\w+(?= )/, (word) => word.toLowerCase())}.` : `${phase}.`, when };
      }
      return next ? { title: `${called(id)}: ab ${clock(when)} Uhr`, text: `Dann ${placed(to(id)(next))}.`, when } : { title: `${called(id)}: heute nicht zu sehen`, text: "Steht in den nächsten 24 Stunden nur am Tag oder zu tief am Himmel." };
    },
    /** The way of the station over the sky around a moment. */
    way: (track, when) => wayOver(track, place, when),
  };
}
