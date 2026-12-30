import { make, monthOf, number, powerOf, runs, sunny, TAP, upright } from "../bau.js";
import { nearest } from "./naechste.js";

/** The tower of St. Johannes with its weathercock, in meters, to compare with. A test holds it against the map. */
export const CHURCH = 43.6;
const sum = (list) => powerOf(list.reduce((all, t) => all + t.kw, 0));
/** The steps of the slider, from the turbines that stand to those that somebody only applied for. In between comes every year in which some with a permit should start. `list` has the planned ones to show, and `fresh` those that the step before doesn't have. */
export const stepsOf = (all) => {
  const plans = all.filter((t) => !t.since), dated = plans.filter((t) => t.permit && t.planned !== true), steps = [{ name: "Heute", mark: "Heute", list: [] }];
  for (const year of [...new Set(dated.map((t) => t.planned.slice(0, 4)))].sort()) steps.push({ name: `Bis Ende ${year}`, mark: year, list: dated.filter((t) => t.planned.slice(0, 4) <= year) });
  // The last step has everything else, such as one with a permit but without a year.
  if (plans.length > dated.length) steps.push({ name: "Mit Anträgen", mark: "Anträge", list: plans });
  return steps.map((step, i) => ({ ...step, fresh: step.list.filter((t) => !steps[i - 1].list.includes(t)) }));
};
/** What a step says about its turbines, or about those of today. */
const wordsOf = ({ name, list }, built) => {
  const asked = list.filter((t) => !t.permit).length, one = (n, yes, no) => (n === 1 ? yes : no);
  if (!list.length) return `${built.length} ${one(built.length, "Windrad steht", "Windräder stehen")} auf der Karte, zusammen ${sum(built)}.`;
  if (!asked) return `${name} ${one(list.length, "soll ein Windrad", `sollen ${list.length} Windräder`)} dazukommen, zusammen ${sum(list)}. ${one(list.length, "Es ist", "Alle sind")} genehmigt.`;
  return `${list.length - asked} geplante Windräder sind genehmigt, ${asked} noch nicht, zusammen ${sum(list)}. Ob diese ${asked} gebaut werden dürfen, ist offen.`;
};

const seen = nearest();
let /** All steps, once the theme is on. */ steps = [], /** The turbines that stand. */ built = [], /** The step that people chose. */ at = 0, /** The turbine whose house the view came close to last. From there its button leads down to the door. */ up = null, /** What `up` becomes with the next card. The old one goes first. */ soon = null;
/** The card of a planned one is taller, so on a phone the view aims farther down to keep all of it above the card. */
const above = (since) => (since ? {} : { down: 0.29 });
/** The house on top of the tower, from behind its blades, so that they never sweep past in front of it, and from the side that gets more sun. */
const houseOf = (city, { at: spot, hub, house, since }, facing) => ({ ...above(since), at: spot, facing: sunny([facing + 295, facing + 65]), distance: (12 + house * 2.4) * (upright() ? 1.3 : 1), rise: 0.16, lift: city.knoll(spot) + hub });
/** The foot of the tower with its door. */
const footOf = (city, { at: spot, foot, since }, door) => ({ ...above(since), at: spot, facing: (door + 160) % 360, distance: (10 + foot * 4) * (upright() ? 1.3 : 1), rise: 0.2, lift: city.knoll(spot) + 3 });
/** The turbines that a step is about: those of today, or the ones that it adds. */
const meant = () => (at ? steps[at].fresh : built);
export const wind = {
  id: "wind", name: "Windräder", group: "energie", icon: "i-wind", color: "#2470ad",
  line: "Heute und geplant, mit Höhe und Leistung", words: ["Windkraft", "Windkraftanlage", "Windenergie", "Windpark", "Strom", "Energie", "Geplante Windräder", "Windräder von morgen", "Repowering", "Genehmigung"], layer: "turbines", taps: "onTurbine",
  /** Whoever starts to walk still sees the planned ones that they asked for, as high as they would stand there. */
  get stays() { return at > 0; },
  on(city) { const { all } = city.turbines({ on: true, planned: [] }); at = 0; steps = stepsOf(all); built = all.filter((t) => t.since); },
  off(city) { at = 0; city.turbines({ on: false, planned: [] }); },
  near: ({ count, distance }, city) => (distance > 250 ? count(city.turbines().all.filter((t) => t.since), Math.max(700, distance * 0.8)) : 0),
  now: () => (at ? `Windräder: ${steps[at].mark}` : wind.name),
  /** A photo says that what it shows isn't built. */
  onPhoto: () => (at ? { theme: `Windräder: ${steps[at].name}, geplant`, credit: "Planung: LANUK NRW, Marktstammdatenregister (dl-de/by-2-0)" } : { theme: wind.name }),
  /** All plans at once, so that they appear one after the other while the slider moves and the view stays. */
  over: ({ near, all }) => (at ? all(steps.at(-1).list.map((t) => t.at), 1500) : near(built.map((t) => t.at), 1500, 5)),
  panel(city, { refresh, look }) {
    const step = steps[at];
    // Only the first step away from today moves the view. After that, people keep the one that they chose.
    const change = (to) => { const first = !at; at = to; city.turbines({ planned: steps[at].list.map((t) => t.id) }); refresh(); if (first) look(); };
    return {
      ...(steps.length > 1 && { slider: { label: "Zeitpunkt", steps, at, change, marks: steps.map(({ mark }, i) => ({ at: i, name: mark })) } }),
      text: wordsOf(step, built),
      legend: [
        { color: "#126be6", name: "Steht schon" },
        ...(step.list.some((t) => t.permit) ? [{ color: "#8fccff", name: "Genehmigt: blau und durchsichtig" }] : []),
        ...(step.list.some((t) => !t.permit) ? [{ mark: make("i", "", { className: "ring" }), color: "#fff", name: "Noch nicht genehmigt: blasser, Punkt als Ring" }] : []),
      ],
      note: `${at ? "Genehmigt heißt nicht gebaut, und Termine können sich ändern." : steps.length > 1 ? "Der Regler zeigt, was geplant ist." : ""} Für Höhe, Leistung und mehr ein Windrad oder seinen Punkt ${TAP}.`.trim(),
    };
  },
  card(t, city) {
    return {
      name: `Windrad ${t.model ?? ""}`.trim(),
      // Those that only the state knows have no date in the register.
      ...(!t.since && { notice: t.permit ? `Genehmigt im ${monthOf(t.permit)}.` : t.asked ? `Beantragt im ${monthOf(t.asked)}, noch nicht genehmigt.` : "Geplant, eine Genehmigung ist nicht bekannt.", note: t.planned === true ? "" : `Laut Register geplant für ${monthOf(t.planned)}.` }),
      rows: [["Höhe", `${number(t.tip)} m bis zur Flügelspitze`], ["Rotor", `${number(t.rotor)} m Durchmesser`], ["Leistung", powerOf(t.kw)], ...(t.since ? [["In Betrieb", runs(t)]] : [])],
      ...(!t.since && { bars: [{ name: "Dieses Rad", value: t.tip, color: "#8fccff" }, { name: "Höchstes jetzt", value: Math.max(...city.turbines().all.filter((o) => o.since).map((o) => o.tip)), color: "#126be6" }, { name: "St. Johannes", value: CHURCH, color: "#a4564a" }], foot: t.replaces ? "Es soll ältere Windräder ersetzen. Ob und wann, kann sich ändern." : "Ob und wann es gebaut wird, kann sich ändern." }),
    };
  },
  closed() { up = soon; soon = null; },
  close: ({ id }) => (up === id ? "Zum Turmfuß" : "Heranzoomen"), more: "Nächstes Windrad",
  visit(city, id) {
    const { all, facing, door } = city.turbines(), t = all.find((t) => t.id === id), down = up === id;
    return { pose: down ? footOf(city, t, door) : houseOf(city, t, facing), choose() { soon = down ? null : id; city.turbines({ choose: id }); } };
  },
  /** From one turbine to the nearest that hasn't been shown yet, among those that the slider is at. The view looks at the front of its rotor. */
  next(city, from) {
    const t = seen(meant(), from);
    return { pose: { at: t.at, facing: (city.turbines().facing + 158) % 360, distance: t.tip * 2.6, ...above(t.since), rise: 0.16, lift: t.tip * 0.5 }, choose: () => city.turbines({ choose: t.id }) };
  },
};
