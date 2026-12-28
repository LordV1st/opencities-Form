import type { Dress, Look } from "./field-shaders.ts";
import { SEASONS, STUBBLE } from "./field-shaders.ts";
import { KIND } from "./field-shapes.ts";
import type { Leafing, TreeName, Year } from "./trees.ts";

/**
 * When a crop reached each stage, as days of the year from 1 to 365. A stage that nobody knows may be left out, and is then drawn at its usual distance from the others.
 * - `sown`, `up` when its first leaves show, `shoot` when its stems begin to grow, `ear` when ears or tassels show, `ripe` when it turns yellow, and `cut` when it is harvested
 * - `bloom` for rape, fruit trees and the dandelions of a meadow, and `over` when the blossom ends
 * - `green` when grass turns green after the winter
 */
export type Stages = Partial<Record<"sown" | "up" | "shoot" | "ear" | "ripe" | "cut" | "bloom" | "over" | "green", number>>;
export type CropName = Exclude<keyof typeof KIND, "other">;
/** A day of the year, and what a place's plants do in it. Whatever isn't named is drawn with dates that are usual in the north of Germany. */
export type Calendar = { day: number; crops?: Partial<Record<CropName, Stages>>; trees?: Partial<Record<TreeName, Partial<Leafing>>> };

const YEAR = 365;
/** Dates that are usual in the north of Germany, for what a calendar doesn't name. Where someone watches a crop, they are the means of the years since 2011 within 60 km of Oelde (`eigene-seite/naturkalender.json`). */
const USUAL: Record<CropName, Stages> = {
  wheat: { sown: 284, up: 296, shoot: 107, ear: 146, ripe: 194, cut: 214 }, barley: { sown: 268, up: 279, shoot: 100, ear: 128, ripe: 172, cut: 190 }, rye: { sown: 279, up: 291, shoot: 101, ear: 129, ripe: 190, cut: 211 }, oats: { sown: 85, up: 99, shoot: 132, ear: 158, ripe: 200, cut: 215 },
  maize: { sown: 114, up: 129, shoot: 158, ear: 194, ripe: 255, cut: 268 }, rape: { sown: 238, up: 249, shoot: 78, bloom: 105, ripe: 191, cut: 205 }, beet: { sown: 96, up: 114, cut: 291 }, potato: { sown: 110, up: 138, ear: 166, ripe: 235, cut: 262 }, bean: { sown: 82, up: 104, ear: 156, ripe: 208, cut: 222 },
  vegetable: { sown: 104, up: 122, cut: 280 }, asparagus: {}, ley: { green: 74, cut: 130 }, meadow: { green: 74, bloom: 95, cut: 148 }, flowers: {}, fallow: {},
  orchard: { bloom: 101, over: 117 }, berries: {}, nursery: {}, firs: {}, coppice: {},
};
/** Half of a tree's leaves have fallen about 17 days after half of them turned: within 60 km of Oelde it was 16 to 19 in the years since 2011. An alder drops them while they are green. */
const TREES: Record<TreeName, Leafing> = { oak: { leaf: 111, color: 297, fall: 316 }, lime: { leaf: 104, color: 291, fall: 307 }, maple: { leaf: 100, color: 291, fall: 307 }, young: { leaf: 97, color: 291, fall: 307 }, beech: { leaf: 108, color: 291, fall: 307 }, birch: { leaf: 97, color: 284, fall: 302 }, alder: { leaf: 99, color: 306, fall: 310 }, poplar: { leaf: 104, color: 284, fall: 302 }, larch: { leaf: 95, color: 299, fall: 316 } };

type Frame = [day: number, look: Look];
const { spring, summer } = SEASONS;
const hex = (color: string) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)), blend = (a: string, b: string, k: number) => `#${hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * k).toString(16).padStart(2, "0")).join("")}`;
/** A look on its way from one to another, from 0 to 1. */
export const between = (a: Look, b: Look, k: number) => PARTS.map((_, i) => { const from = a[i] ?? 0, to = b[i] ?? 0; return typeof from === "string" ? blend(from, to as string, k) : from + ((to as number) - from) * k; }) as unknown as Look;
/** What the places of a look are called here. */
const PARTS = ["main", "other", "tall", "cover", "carries", "leaf", "top", "bare"] as const;
/** The same look with some of its colors or numbers changed. */
const but = (look: Look, next: Partial<Record<(typeof PARTS)[number], string | number>>) => PARTS.map((name, i) => next[name] ?? look[i] ?? 0) as unknown as Look;
const EARTH = { main: "#8b755a", other: "#9d8668" };
const earth = (look: Look) => but(look, { ...EARTH, tall: 0, cover: 0, carries: 0, bare: 0 });
/** Grass in winter is dull and lies down. */
const DULL = { main: "#808a5e", other: "#8d956b", leaf: "#87905f", tall: 0.06, carries: 0, bare: 1 };

/** What a field shows after its harvest until it is sown again. Nobody knows what follows on it, so it stays earth with a little green. */
const after = (look: Look, cut: number, sown: number): Frame[] => [
  [cut, STUBBLE], [cut + 14, but(STUBBLE, { top: "#cbb780" })], [cut + 28, but(STUBBLE, { main: "#b9a679", other: "#ab9a6f", top: "#b9a679", leaf: "#c0ad80" })],
  [cut + 32, earth(look)], [cut + 60, but(earth(look), { main: "#878a5b", other: "#94906a", tall: 0.05, cover: 0.4 })], [sown - 3, but(earth(look), { main: "#89805a", other: "#968a69" })],
];
/** Grain: green over the winter if it was sown before, tall in May, yellow in summer. */
const grain = (kind: "wheat" | "barley" | "rye" | "oats") => ({ sown, up, shoot, ear, ripe, cut }: Required<Stages>): Frame[] => {
  const young = spring[kind], ripened = summer[kind], waits = sown > cut, tall = ripened[2];
  return [
    [sown, earth(young)], [up, but(earth(young), { main: "#87805a", other: "#968d67", tall: 0.02, cover: 0.2 })], [up + (waits ? 40 : 18), but(young, { main: "#7a8a51", other: "#88935d", tall: 0.07, cover: 0.6, carries: 0 })],
    ...(waits ? [[shoot - 38, but(young, { main: "#6f8a4b", other: "#7f9559", tall: 0.09, cover: 0.75, carries: 0 })]] as Frame[] : []),
    [shoot, but(young, { tall: 0.24, cover: 1, carries: 0 })], [ear - 3, but(young, { tall: tall * 0.75, carries: 0 })], [ear + 3, but(young, { tall: tall * 0.85, carries: 1 })], [ear + 18, but(young, { tall, carries: 1 })],
    [ripe - 14, between(but(young, { tall, carries: 1 }), ripened, 0.22)], [ripe, between(but(young, { tall, carries: 1 }), ripened, 0.78)], [ripe + 9, ripened], [cut - 1, ripened], ...after(young, cut, sown),
  ];
};
/** Plants in rows, with earth between them until they meet. They are gone in one day. */
const rows = (kind: "maize" | "beet" | "potato" | "vegetable" | "bean") => ({ sown, up, shoot, ear, ripe, cut }: Required<Stages>): Frame[] => {
  const young = spring[kind], grown = summer[kind], [, , tall, cover] = grown, ripened = kind === "maize" ? but(grown, { main: "#8f8a4f", other: "#9b9259", leaf: "#948d52" }) : kind === "potato" || kind === "bean" ? but(grown, { main: "#8f8357", other: "#9a8d62", leaf: "#93875a", carries: 0 }) : grown, meets = Math.min(shoot, up + (ear - up) * 0.5);
  return [
    [sown, earth(young)], [up, but(young, { tall: 0.03, cover: 0.05, carries: 0 })], [up + (meets - up) * 0.6, but(young, { tall: 0.1, cover: 0.2, carries: 0 })], [meets, but(young, { tall: tall * 0.22, cover: cover * 0.5, carries: 0 })],
    [ear - (ear - meets) * 0.3, but(grown, { tall: tall * 0.8, carries: 0 })], [ear, grown], [ripe - 24, grown], [ripe, between(grown, ripened, 0.7)], [cut - 1, ripened],
    // What stays of maize are its stumps.
    ...(kind === "maize" ? [[cut, but(ripened, { main: "#b7a676", other: "#a99768", leaf: "#b7a676", tall: 0.14, cover: 0.16, carries: 0 })]] as Frame[] : []), [cut + (kind === "maize" ? 24 : 0), earth(young)],
  ];
};
const rape = ({ sown, up, shoot, bloom, over, ripe, cut }: Required<Stages>): Frame[] => {
  const open = spring.rape, green = but(open, { main: "#668645", other: "#769451", carries: 0 }), low = but(green, { main: "#64804a", other: "#738d57", tall: 0.14, cover: 0.75 });
  return [
    [sown, earth(open)], [up, but(earth(open), { main: "#87805a", other: "#968d67", tall: 0.02, cover: 0.15 })], [up + 38, low], [shoot - 12, low], [shoot, but(green, { tall: 0.3, cover: 0.95 })], [bloom - 12, but(green, { tall: 0.95 })],
    // The first day of bloom is the one with every twentieth flower open. About a week later the whole field is yellow.
    [bloom - 3, but(green, { tall: 1.15 })], [bloom - 2, but(green, { tall: 1.15, carries: 1, main: "#74904a", top: "#a9b43c" })], [bloom, between(but(green, { tall: 1.2, carries: 1 }), open, 0.35)], [bloom + 7, open], [over - 6, open],
    [over, but(open, { main: "#97a94c", other: "#8ba052", carries: 1, top: "#c9c545" })], [over + 1, but(open, { main: "#93a64c", other: "#889e52", leaf: "#7c9750", carries: 2, top: "#93a857" })], [over + (ripe - over) * 0.7, but(open, { main: "#869a4e", other: "#7d9252", leaf: "#7c9750", carries: 2, top: "#93a857" })], [ripe, summer.rape], [cut - 1, summer.rape], ...after(open, cut, sown),
  ];
};
/** Grass: some of it is always just mown from the first cut until October. */
const grass = (kind: "meadow" | "ley") => ({ green, bloom, cut }: Required<Stages>): Frame[] => {
  const dull = but(spring[kind], DULL), fresh = but(spring[kind], { main: "#6e9447", other: "#7ea258", tall: 0.12, carries: 0, bare: 1 }), flowers = kind === "meadow";
  return [
    [15, dull], [green, but(dull, { main: "#7c8e58", other: "#8a9964" })], [green + 24, fresh],
    ...(flowers ? [[bloom - 2, fresh], [bloom + 9, but(spring.meadow, { bare: 1 })], [bloom + 32, but(spring.meadow, { bare: 1 })], [bloom + 42, but(spring.meadow, { carries: 0, bare: 1 })]] as Frame[] : []),
    [cut - 1, but(spring[kind], { tall: 0.35, carries: 0, bare: 1 })], [cut, but(summer[kind], { main: "#95a368", other: "#a2ab74", tall: 0.06, carries: 0 })], [cut + 21, summer[kind]], [262, but(summer[kind], { carries: 0 })], [296, but(summer[kind], { tall: 0.1, carries: 0, bare: 1 })], [345, dull],
  ];
};
/** Trees and bushes in rows. `bare` takes their leaves away. */
const WOOD = { main: "#80735f", other: "#87906a", leaf: "#8b7d6a", cover: 0.3, bare: 1 };
const woody = (kind: "orchard" | "berries" | "nursery" | "coppice") => ({ bloom, over }: Required<Stages>): Frame[] => {
  const bare = but(spring[kind], WOOD), leaves = kind === "orchard" ? but(spring.orchard, { main: "#7c9b50", leaf: "#83a355" }) : but(spring[kind], { main: "#7f9f55", leaf: "#86a65b" });
  return [
    [20, bare], ...(kind === "orchard" ? [[bloom - 3, but(bare, { other: spring[kind][1] })], [bloom + 4, but(spring[kind], { main: "#ece4df", leaf: "#f7f0ec" })], [over - 6, but(spring[kind], { main: "#e4ddd2", leaf: "#efe8dd" })], [over, leaves]] as Frame[] : [[88, but(bare, { other: spring[kind][1] })], [112, leaves]] as Frame[]),
    [over + 26, spring[kind]], [190, summer[kind]], [264, summer[kind]], [288, but(summer[kind], { main: "#a48a48", leaf: "#b0944d" })], [306, but(bare, { other: summer[kind][1] })], [345, bare],
  ];
};
const FRAMES: Record<CropName, (stages: Required<Stages>) => Frame[]> = {
  wheat: grain("wheat"), barley: grain("barley"), rye: grain("rye"), oats: grain("oats"), maize: rows("maize"), beet: rows("beet"), potato: rows("potato"), bean: rows("bean"), vegetable: rows("vegetable"), rape, meadow: grass("meadow"), ley: grass("ley"),
  orchard: woody("orchard"), berries: woody("berries"), nursery: woody("nursery"), coppice: woody("coppice"), firs: () => [[20, summer.firs], [140, spring.firs], [200, summer.firs]],
  asparagus: () => [[30, earth(spring.asparagus)], [95, spring.asparagus], [172, spring.asparagus], [205, summer.asparagus], [270, summer.asparagus], [300, but(summer.asparagus, { main: "#b39a55", leaf: "#bda35a" })], [318, earth(spring.asparagus)]],
  flowers: () => [[30, but(spring.flowers, { ...DULL, main: "#938a66", other: "#9c936f", tall: 0.25 })], [95, but(spring.flowers, { tall: 0.12, carries: 0 })], [135, spring.flowers], [195, summer.flowers], [265, summer.flowers], [300, but(summer.flowers, { main: "#a0946c", other: "#968a64", leaf: "#a0946c", tall: 0.6, carries: 0 })]],
  fallow: () => [[30, but(summer.fallow, { main: "#99906b", other: "#8f8a66", tall: 0.4, carries: 0 })], [95, but(spring.fallow, { tall: 0.15 })], [135, spring.fallow], [195, summer.fallow], [290, but(summer.fallow, { tall: 0.55 })]],
};
/** Days from one day of the year to the next time another one comes. */
const until = (from: number, to: number) => (((to - from) % YEAR) + YEAR) % YEAR;
/** Fills in what a calendar leaves out. A stage lies between its neighbors that are known as it usually does, so a short spring squeezes everything in it. */
function whole(kind: CropName, stages: Stages = {}): Required<Stages> {
  const usual = USUAL[kind], names = Object.keys(usual) as (keyof Stages)[], known = names.filter((n) => stages[n] !== undefined), full: Stages = { ...usual };
  if (known.length) for (const n of names) {
    const nearest = (way: (k: keyof Stages) => number) => known.reduce((best, k) => (way(k) < way(best) ? k : best));
    const before = nearest((k) => until(usual[k]!, usual[n]!)), after = nearest((k) => until(usual[n]!, usual[k]!)), gone = until(usual[before]!, usual[n]!), all = until(usual[before]!, usual[after]!);
    full[n] = 1 + ((stages[before]! + (all ? (gone / all) * until(stages[before]!, stages[after]!) : gone) - 1) % YEAR);
  }
  // A calendar may also name a stage that has no usual day here. What nobody named gets a number all the same, and only the kinds that have it are drawn with it.
  for (const [n, day] of Object.entries(stages) as [keyof Stages, number | undefined][]) if (day !== undefined) full[n] = day;
  return { shoot: full.up! + 26, ear: full.up! + 62, ripe: full.cut! - 6, over: (full.bloom ?? 102) + 28, ...full } as Required<Stages>;
}
/** Puts the frames of a year in order, beginning with the first. Where a stage came unusually early, the frames around it move closer together. */
export function inOrder(frames: Frame[]): Frame[] {
  const days = frames.map(([day]) => day);
  for (let i = 1; i < days.length; i++) while (days[i] < days[i - 1] - YEAR / 6) days[i] += YEAR;
  days[days.length - 1] = Math.min(days[days.length - 1], days[0] + YEAR - 0.5);
  for (let i = days.length - 2; i > 0; i--) days[i] = Math.min(days[i], days[i + 1] - 0.5);
  for (let i = 1; i < days.length; i++) days[i] = Math.max(days[i], days[i - 1] + 0.5);
  return frames.map(([, look], i) => [days[i], look]);
}
/** The look on a day, from frames in order. After the last one comes the first again. */
export function lookOn(frames: Frame[], day: number): Look {
  const first = frames[0][0], at = first + until(first, day), i = frames.findLastIndex(([d]) => d <= at), [from, look] = frames[i], [to, next] = frames[i + 1] ?? [first + YEAR, frames[0][1]];
  return between(look, next, Math.min(1, (at - from) / Math.max(0.5, to - from)));
}

/** The frames of the last calendar. They hold for all its days, so a slider through the year works them out once. */
let last: { crops: Calendar["crops"]; frames: [name: CropName, frames: Frame[]][] } | null = null;
/** How every kind of crop looks on that day. */
export function dressOn({ day, crops }: Calendar): Dress {
  if (last?.crops !== crops || !last) last = { crops, frames: (Object.keys(FRAMES) as CropName[]).map((name) => [name, inOrder(FRAMES[name](whole(name, crops?.[name])))]) };
  const looks = Object.fromEntries(last.frames.map(([name, frames]) => [name, lookOn(frames, day)])) as Record<CropName, Look>;
  // The barley that gets bales is barley all the same.
  return { ...looks, other: spring.other, cut: looks.barley };
}
/** The dates of every tree. Where only one of its color and its fall is known, the other one is as far away as usual. */
export const leavesOn = ({ day, trees = {} }: Calendar): Year => ({ day, trees: Object.fromEntries((Object.entries(TREES) as [TreeName, Leafing][]).map(([name, usual]) => { const own = trees[name] ?? {}, turns = usual.fall - usual.color, { leaf = usual.leaf, color = own.fall === undefined ? usual.color : own.fall - turns, fall = color + turns } = own; return [name, { leaf, color, fall }]; })) as Year["trees"] });

/** Moves a place through the year. `fields` and `trees` show what they are given, and the trees go there step by step, because each of them has its own day. */
export function seasonsOf(show: { fields: (dress: Dress | null) => void; trees: (year: Year | null) => void }) {
  let aim: Year | null = null, now: Year | null = null, settled = true;
  return {
    /** Shows a day of the year, or with null everything as it always is. */
    show(next: Calendar | null) {
      show.fields(next && dressOn(next));
      aim = next && leavesOn(next);
      settled = !aim || !now;
      if (settled) show.trees((now = aim && structuredClone(aim)));
    },
    /** Moves the trees on, and says whether they are still on their way. Without any time they are there at once. */
    step(dt: number) {
      if (!aim || !now || settled) return false;
      const k = dt ? 1 - Math.exp(-dt * 5) : 1;
      let left = 0;
      const moved = (from: number, way: number) => { left = Math.max(left, Math.abs(way) * (1 - k)); return from + way * k; };
      // From December to January it is one day and not a whole year.
      now.day = (moved(now.day, ((aim.day - now.day + 1.5 * YEAR) % YEAR) - YEAR / 2) + YEAR) % YEAR;
      for (const [name, dates] of Object.entries(aim.trees) as [TreeName, Leafing][]) { const own = now.trees[name]; for (const what of ["leaf", "color", "fall"] as const) own[what] = moved(own[what], dates[what] - own[what]); }
      settled = left < 0.05;
      if (settled) now = structuredClone(aim);
      show.trees(now);
      return !settled;
    },
  };
}
