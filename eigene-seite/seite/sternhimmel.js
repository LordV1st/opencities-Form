// The real sky over the map: the stars, the planets, the sun, the moon and the space station where they stand over Oelde at the time that the
// map shows. „Umsehen“ leads people to them, see himmel.js. Everything is worked out right here, and the way of the station comes from
// this page's own address, so nobody hears who looks at what. This file, its list of stars and its picture of the moon load with the
// first night on the map or the first look around. sterne.mjs makes both.
import chart from "../sterne.json";
import face from "./mond.webp";
import { follow } from "./live.js";
import { skyOf } from "./sternkunde.js";
import { daytime } from "./tageszeit.js";

const sky = skyOf(chart, KARTE.center), live = follow("iss", () => {});
/** A pass of the station takes some minutes, so it runs this many times as fast. */
const FAST = 10;
/** While nothing moves fast, everything gets its new place this often, in milliseconds. */
const REST = 1000;
let /** What draws it, once the map has it. */ drawn = null, /** What stands where, what of it a phone can point at, and when that was worked out. */ is = null, things = [], done = 0, /** A pass that runs by itself: from when to when, and when that began. */ runs = null, /** The way of the station, and the moments that it is for. */ way = null, looks = false;
/** The moment that the sky shows. The clock of the map only ticks once a minute, which is too slow for the station. */
const moment = () => (runs ? Math.min(runs.to, runs.from + (performance.now() - runs.began) * FAST) : daytime.live ? Date.now() : daytime.when);
const track = () => live.state.data;
const place = () => {
  const when = moment();
  is = sky.at(when, track()); things = sky.things(is);
  if (!is.station) way = null; else if (!way || when < way.from || when > way.to) { const spots = sky.way(track(), when); way = { spots, from: when - 600_000, to: when + 600_000 }; }
  done = performance.now();
  // Nobody would know what a dot without a name is, which stands still for a minute and then jumps.
  drawn?.show({ ...is, ...(looks ? { path: way?.spots } : { station: null }) });
};

/** While someone looks around, what moves fast has its new place in each picture. */
let next = 0;
const go = () => { next = requestAnimationFrame(go); if (runs || is.station || performance.now() - done > REST) place(); };

export const starSky = {
  /** The map is there. */
  async mount(city) { drawn = await city.firmament({ ...chart, sun: { id: "sonne", name: "Sonne" }, moon: { id: "mond", name: "Mond", face: new URL(face, import.meta.url).href }, station: { id: "iss", name: "ISS" } }); place(); },
  /** The map shows another time. */
  fresh: place,
  /** Someone looks around with the phone, or not any more. For them the sky has its names, everything moves on by itself, and the page asks where the station is. */
  look(on) {
    looks = on; runs = null;
    drawn?.dress({ names: on, mark: null });
    if (on) live.start(); else live.stop();
    cancelAnimationFrame(next); (on ? go : place)();
  },
  /** Everything that a phone can point at right now. */
  things: () => things,
  /** Lets something stand out. */
  mark: (id) => drawn?.dress({ mark: id }),
  /** What there is to find, by name and with the time. */
  finds: () => sky.finds(is.when, track()),
  tell: (id) => sky.tell(id, is),
  later: (id) => sky.later(id, is.when, track()),
  /** Lets the station fly over, a little faster than it does, or stops that with null. It ends by itself, and `running` says so. */
  run(pass) { runs = pass && { from: pass.from - 20_000, to: pass.to + 30_000, began: performance.now() }; place(); },
  get running() { return Boolean(runs) && moment() < runs.to; },
  fast: FAST,
  get when() { return is.when; },
};
