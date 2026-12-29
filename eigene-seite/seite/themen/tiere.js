import { lazy, TAP, upright } from "../bau.js";
import { around } from "../blick.js";
import { aboutModel, areasOf, cardOf, closeOf, collections, inSquare, KINDS, noteOf, squaresOf, STEPS } from "../tiere.js";
import { nearest } from "./naechste.js";

let /** All animals with how often they were reported, once they are here. */ all = [], squares = [], from = null, /** The address of each picture, once they are here. */ pictures = null, on = false, /** Which animals people chose to see, from KINDS. */ kind = "alle", /** The one that they chose, or null. */ one = null;
const seen = nearest(), shown = () => (kind === "alle" ? all : all.filter((a) => a.kind === kind)), areas = () => areasOf(squares, one ? [one] : shown());
// `bauen.mjs` puts the map's center and what it draws into KARTE.
const wanted = lazy(async () => {
  const [{ default: animals }, { default: file }] = await Promise.all([import("../../tiere.json", { with: { type: "json" } }), import("../../tiermeldungen.json", { with: { type: "json" } })]);
  from = file; squares = squaresOf(file, KARTE); all = animals.all.map((a) => ({ ...a, ...file.animals[a.id] }));
});
/** The search doesn't need the pictures. */
const drawn = lazy(() => import("oelde:tierbilder").then(({ default: files }) => { pictures = files; }));
/** Whether the animal that people chose has no squares, because its place stays a secret. Then the map shows how far the city reaches. */
const nowhere = () => Boolean(one) && !areas().length;
/** Lays the squares on the map. */
const lay = async (city) => { await Promise.all([city.areas({ list: areas(), choose: null }), city.border({ on: nowhere() })]); };

/** The view of an animal that lives on the map. */
const poseOf = (city, here) => closeOf(here, city.knoll(here.at), upright());

/** Animals that people reported in Oelde. Each can be turned around on its own, with its parts explained. They also live on the map, in made-up places, and can be tapped there while the theme is off. */
export const tiere = {
  id: "tiere", name: "Tiere", short: "Tiere", group: "energie", icon: "i-paw", color: "#5a4b9a", roomy: true,
  line: "Zwölf Tiere aus Oelde in 3D", words: ["Tier", "Tierwelt", "Wildtiere", "Säugetiere", "Vögel", "Vogel", "Insekten", "Insekt", "Artenvielfalt", "Fauna", "GBIF"], layer: "city", taps: ["onArea", "onAnimal"],
  async on(city) { on = true; await Promise.all([wanted(), drawn()]); if (on) await lay(city); },
  off(city) { on = false; kind = "alle"; one = null; void city.areas({ list: null }); void city.border({ on: false }); },
  // Where fields and woods fill the view and only few streets.
  near: ({ within, distance }) => (distance > 900 && distance < 7000 && within("Straße") < 8 ? 0.55 : 0),
  over: ({ above }) => above(8000),
  panel: (city, { refresh, visit, look }) => ({
    text: pictures ? `Diese Tiere wurden in Oelde gemeldet. Ein Bild ${TAP}, dann zeigt die Karte, wo.` : "Die Tiere werden geladen …",
    choices: Object.entries(KINDS).map(([key, name]) => ({ name, pressed: key === kind && !one, press: () => { if ((key === kind && !one) || !all.length) return; kind = key; one = null; city.select(null); void lay(city); refresh(); look(); } })),
    pictures: (pictures ? shown() : []).map((a) => ({ name: a.name, picture: pictures[a.id], pressed: a === one, press: () => visit(a.id) })),
    // No more than nine animals have squares.
    legend: nowhere() ? [] : STEPS.slice(0, one ? undefined : -1).map(({ least, color, name }) => ({ color, name: `${name} ${one ? (least > 1 ? "Meldungen" : "Meldung") : least > 1 ? "Tierarten" : "Tierart"} im Feld` })),
    note: from ? noteOf(from) : undefined,
  }),
  onPhoto: () => ({ theme: one ? `Tiere: ${one.name}` : tiere.name, credit: from ? `Meldungen: ${collections(from)} über GBIF, CC BY 4.0` : "" }),
  /** The map says which of the areas people tapped, or which of the animals that live on it. */
  async find(what) {
    if (!what.kind) return { square: areas()[what].square };
    await wanted();
    return { id: what.id, animal: all.find((a) => a.id === what.kind), here: true };
  },
  card({ animal, square, here }, city, { visit, lookAround }) {
    const turn = (a) => ({ name: "Rundum ansehen", icon: "i-turn", press: () => lookAround({ ...a, model: a.id, note: aboutModel(a) }) });
    if (square) {
      const { others, ...card } = inSquare(square, one ? all : shown(), one);
      return { ...card, items: others.length ? [...(one ? [{ head: "Hier auch gemeldet" }] : []), ...others.map(({ animal: a, ...item }) => ({ ...item, press: () => visit(a.id) }))] : [], more: one ? [turn(one)] : [] };
    }
    // On a phone the animal needs the room above the card.
    if (here) return { ...cardOf(animal, true), low: true, more: [turn(animal)] };
    const list = shown(), to = (label, icon, by) => ({ label, icon, press: () => visit(list.at((list.indexOf(animal) + by) % list.length).id) });
    return { ...cardOf(animal), beside: [to("Voriges Tier", "i-back", -1), to("Nächstes Tier", "i-next", 1)], more: [turn(animal)] };
  },
  entries: async () => { await wanted(); return all.map(({ id, name, words, latin }) => ({ name, kind: "Tier", words: [...words, latin], inside: id })); },
  close: ({ here }) => here && "Heranzoomen",
  get more() { return one?.next ?? `Zum nächsten ${kind === "alle" ? "Tier" : kind}`; },
  next(city, from) {
    const homes = city.animals((one ? [one] : shown()).map((a) => a.id)), here = homes.length ? city.animal({ id: seen(homes, from).id }) : null;
    return here && { pose: poseOf(city, here), choose: () => city.animal({ choose: here.id }) };
  },
  /** `id` is an animal of the list, or one that lives on the map. */
  async visit(city, id) {
    const here = city.animal({ id });
    if (here) return { pose: poseOf(city, here) };
    await wanted();
    const animal = all.find((a) => a.id === id);
    if (kind !== "alle" && animal.kind !== kind) kind = "alle";
    one = animal;
    void lay(city);
    const seen = nowhere() ? squares : areas();
    return { opens: { animal }, poseIn: (room) => around(seen.flatMap(({ ring }) => ring), room, 3500) };
  },
};
