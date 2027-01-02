import { aheadOf, type View } from "./ahead.ts";
import { effectsOf, type Weather } from "./air.ts";
import { meaning, tapsOf } from "./gesture.ts";
import { vehicleFrame, type VehiclePose } from "./vehicle.ts";
import * as THREE from "three";
import { buildCity, type SceneData } from "./build.ts";
import { sceneryPlan } from "./scenery-plan.ts";
import { demandFor, prepareDemand } from "./demand.ts";
import { stream, type Mounted } from "./tiles.ts";
import { zeroOf } from "./sea.mjs";
import { onPhone } from "./detail.ts";
import { readsAstc } from "./ktx2.ts";
import { type Packed, squaresFrom, unpack, withHeights } from "./pack.ts";
import { MARK, spread, widened } from "./spread.ts";
import { bringIn, cut, listed, turnOf, type Rows, type Spot, type Squares } from "./squares.ts";
import type { Ask } from "./helper.ts";
import type { Part } from "./parts.ts";
import { applyEdits, type Business, type Edits, type Facts, flatten, howKnown, type Landmark, type Place, type Sight } from "./data.ts";
import type { Daylight, Sun } from "./light.ts";
import { AMONG, climbed, HIGHEST, LOWEST, type Pane, seatOf, standAt, steady, windowOf } from "./pane.ts";
import { apart, blocksOf, clearFor, holds, pick, seenOf, shell, type Solid, solidsOf } from "./pick.ts";
import { postUnder } from "./posts.ts";
import { type Car, drivesLeft } from "./traffic.ts";
import { STYLES } from "./styles.ts";
import { streetDemand, streetKeys, streetReady, STREET_MARGIN } from "./explore/street-stream.ts";
import type { explorer, Passing, StreetLoading } from "./explore/index.ts";
import type { PaintName, Way } from "./explore/kit.ts";
import type { ShopFile } from "./explore/shops.ts";
import type { SmallMap } from "./explore/map.ts";
import type { wear } from "./explore/vr.ts";
import type { Cutout } from "./photo.ts";
import { highestOf } from "./hills.ts";
import { type Here, type HereMark, hereOf, swing } from "./here.ts";
import { besides, type Neighbor } from "./beside.ts";
import { CLOSE, closerOf, eyeOf as eyeAt, NEARBY, probeOf, raised, type Stance, thingsAt, topOf, wayOut } from "./closer.ts";

/** Someone who roams, as others see them: a spot on Earth in degrees, meters above the sea, and which way they face. */
export type Presence = { lat: number; lon: number; y: number; turn: number; /** Off the ground. */ air: boolean; /** Held up, instead of falling. */ hover: boolean; way: Way; coat: PaintName };
/** How near someone roaming must come for a stop of the tour to count, in meters: from a building's walls, or from the spot itself in a park. */
const THERE = { building: 150, peak: 900, fall: 400, camp: 400, icefall: 700 };

export type Picked = { type: "building"; id: string; known: number; facts: Facts; edit?: Edits["buildings"][string]; at: [lat: number, lon: number]; /** From the lowest ground beside it to its top, in meters. Missing while its shape is still on the way. */ tall?: number } | { type: "business"; business: Business } | { type: "sight"; id: string; sight: Sight };
export type CameraPose = {
  at: [lat: number, lon: number];
  /** Degrees clockwise from north. */
  facing: number;
  /** Angle above the ground, in radians. */
  rise: number;
  distance: number;
  /** Elevation to look at in meters. If omitted the view follows the ground. */
  height?: number;
  /** Or how far above the ground around it to look, as in `gaze().lift`. The view keeps it until people move farther out. */
  lift?: number;
};
export type Options = {
  /** Optional rolling timetable. Keep the route geometry and vehicle pools between updates. */
  prepareTransit?: {
    rail: (file: import("./rails.ts").Rails) => void;
    bus: (file: import("./bus-times.ts").BusFile) => void;
  };
  /** Such as "us/chicago". */
  place: string;
  /** Where the place folders are served. */
  base?: string;
  /** Open the original scene in one piece. When omitted, use squares where available. */
  streamBuildings?: boolean;
  /** Require streamed squares and never download the complete scene as a fallback. */
  requireSquares?: boolean;
  /** Open at a particular geographic camera pose. */
  camera?: CameraPose;
  /** How close people may come to things, in meters, such as 2 to read a sign. With it, zooming goes toward what they point at, and what they looked at stays in sight when they move away. Two quick taps with a finger zoom too, so a single one counts a moment later. Without it people stay about 90 meters above the houses. */
  closest?: number;
  /** Whoever roams goes at the speed of people, from a stroll to a run, by how far they push the stick, and flies slowly close to the ground. Their figure then needs `clips/walk.glb`, `clips/sprint.glb` and `clips/dash.glb` too. Without it they are as fast as a car, to cross a whole city. */
  gentle?: boolean;
  /** Works out how much of the sky each spot between houses and trees sees, and lets sunny ground and walls throw light back. Only for places with ground heights and without neighboring maps, which wouldn't have it. See "Light between the houses" in BUILDING.md. */
  skylight?: boolean;
  /** How many pixels are drawn at most for one of the page's. Without it there are 2, and fewer take less memory. It can't change later, because each change takes new memory before the old is free. */
  sharpest?: number;
  /** The page may have asked for `place.json` already, with a preload link. Browsers only use that for an ordinary request, so the server itself has to say that nobody may keep an old copy. */
  preloaded?: boolean;
  /** What screen readers call the map. */
  label?: string;
  /** A line at the bottom of the card of a stop or a bus, in the page's own words, such as that the times aren't live. */
  busNote?: string;
  /** Marks the bus stops only while `busLines` shows the ways of lines, instead of always. */
  stopsWithLines?: boolean;
  /** The light it opens in, instead of the afternoon. */
  time?: Daylight;
  /** What screen readers call the × of that card. */
  busClose?: string;
  /** Puts a button on the card of a bus, to ride in it. `press` hears which bus, and can hand it to `board` on the running city. */
  busRide?: import("./bus-card.ts").BusRide;
  /** Someone tapped the map, and what the tap was for is done. The two quick taps that zoom don't count. */
  onTap?: () => void;
  groundAction?: (east: number, south: number) => (() => void) | null;
  /** The page names the sources of the map itself, where people see them, so the map leaves out its own line. The licenses require one of the two. */
  ownCredit?: boolean;
  /** `tapped` is true when someone clicked it on the map, and false when a search, a link or the page chose it. */
  onPick?: (picked: Picked | null, how: { tapped: boolean }) => void;
  /** Someone clicked a field, or null when it is no longer chosen. Only places with fields call it. */
  onField?: (field: import("./fields.ts").FieldFacts | null) => void;
  /** Someone clicked a wind turbine, or null when it is no longer chosen. Only places with turbines call it. */
  onTurbine?: (turbine: import("./turbines.ts").TurbineFacts | null) => void;
  /** Someone clicked a pylon of a power line, or null when it is no longer chosen. Only places with power lines call it. */
  onPylon?: (pylon: import("./power.ts").PylonFacts | null) => void;
  /** Someone clicked a solar plant, or null when it is no longer chosen. Only places with solar plants call it. */
  onSolar?: (plant: import("./solar.ts").SolarFacts | null) => void;
  /** Someone clicked a street whose traffic was counted, or null when it is no longer chosen. Only places with a traffic.json call it. */
  onStreet?: (street: import("./counted.ts").StreetFacts | null) => void;
  /** Someone clicked one of the areas that the page laid over the city, by its place in the list, or a spot without one, which is null. Where areas lie over each other, the first in the list counts, and `all` has every one of them. */
  onArea?: (area: number | null, all?: number[]) => void;
  /** Someone tapped one of the things that the page named with `things`, by its place in the list. */
  onThing?: (thing: number) => void;
  /** Someone tapped the ground while water stands on it, or null when that is let go. `water` has the classes of the federal maps. `depth` is 0 for less than 10 cm of water, 1 from 10 cm, 2 from 30 cm, 3 from 50 cm, 4 from 1 m, 5 from 2 m and 6 from 4 m on. `speed` is 0 for less than 0.2 m/s, 1 from 0.2, 2 from 0.5, 3 from 1 and 4 from 2 m/s on, and null where `depth` is 0, because the maps give none there. It may load first, and fails without a connection. */
  onFlood?: (tap: { at: [lat: number, lon: number]; water: Promise<import("./flood.ts").Water> } | null) => void;
  /** The cabin in the shaft that `shaft` opens has moved. `depth` is in meters, `riding` says that it goes from stop to stop by itself, `layer` is the number of the layer around it, from 0, `degrees` how warm it is there, and `finds` what stands in the wall in front of it. */
  onShaft?: (ride: import("./shaft.ts").Ride) => void;
  /** Someone in the shaft tapped a find in the wall. It gives the name that the find has in `bore.json`. */
  onFind?: (find: string) => void;
  /** Someone tapped a spot, on the ground or on a house, while `wash` lays colors over the land, or null when that is let go. */
  onWash?: (at: [lat: number, lon: number] | null) => void;
  /** Someone tapped one of the pillars or instruments that the page put up, by its id, or null when it is let go. */
  onPillar?: (id: string | null) => void;
  /** Someone tapped one of the aircraft that the page shows, or its name, by its id, or null when it is let go. */
  onPlane?: (id: string | null) => void;
  /** Someone tapped one of the streams of lights that the page shows, or the name of its place, by its id, or null when it is let go. */
  onStream?: (id: string | null) => void;
  /** Someone tapped one of the animals that live on the map, or null when it is let go. Only places with animals call it. */
  onAnimal?: (animal: AnimalFacts | null) => void;
  /** Someone clicked a building while the page has colors on the roofs, or null when it is no longer chosen. `roof` is the number of the one they meant, or null where the building has none. */
  onRoof?: (tap: { roof: number | null; building: { id: string; facts: Facts; edit?: Edits["buildings"][string] } | null } | null) => void;
  /** Someone tapped one of the signs that the page put up with `readings`, by its id. */
  onReading?: (id: string) => void;
  /** Someone clicked a route for cycling or walking, or one of its numbered junctions, or null when it is no longer chosen. Only places with routes call it. */
  onTrail?: (trail: import("./trails.ts").TrailFacts | import("./trails.ts").Junction | null) => void;
  /** Someone clicked a charging station, or null when it is no longer chosen. Only places with charging stations call it. */
  onCharging?: (station: import("./charging.ts").ChargingFacts | null) => void;
  /** Someone clicked a street while `rounds` shows tours of dustcarts, or one of the carts, or null when it is no longer chosen. */
  onRound?: (what: import("./rounds.ts").RoundTap | null) => void;
  /** Someone clicked something that `road` shows, or null when it is no longer chosen. */
  onRoad?: (id: string | null) => void;
  /** The season the fields open in, or null to keep the photo of the ground. */
  season?: import("./fields.ts").Season | null;
  /** Someone clicked a stop of the tour, on the map or while roaming. Giving true keeps its page closed. */
  onStop?: (stop: Landmark) => boolean;
  onReady?: (city: CityView) => void;
  /** The buses drive, a moment after the city is ready. Only in places that have them. */
  onBuses?: () => void;
  /** The fields, the wind turbines, the power lines, the solar plants, the routes for cycling and walking, the charging stations, the trains or old maps and photos are there, a moment after the city is ready. Only in places that have them. */
  onLayer?: (layer: "fields" | "turbines" | "power" | "solar" | "trails" | "charging" | "rails" | "past") => void;
  onError?: (error: Error) => void;
  /** The middle of the view moved into the city next door, or back, which is null. */
  onEdge?: (to: Neighbor | null) => void;
  /** Whether the requested building detail needs a retry. */
  onTileError?: (failed: boolean) => void;
};
export type CityView = Awaited<ReturnType<typeof start>>;
type Pose = { angle: number; rise: number; distance: number; at: [lat: number, lon: number] };
export type Gaze = { cam: Pose; goal: Pose; lift: number };
/** An animal that lives on the map: its spot, or the one it is on its way to, how high over the ground the middle of its body is there, how high it is itself and how much it measures at most, in meters, and the compass direction in which people look at it best, from the front and a little from the side. */
export type AnimalFacts = { id: string; kind: string; at: [lat: number, lon: number]; high: number; size: readonly [high: number, long: number]; facing: number; /** How close someone on foot gets before it flees if they don't move, in meters. */ lets: number };
/** How close people come, in meters. A page may start closer, or go closer with `setCamera`. */
const NEAREST = 90;
/** How close they come to a bus or to themselves while the view follows, where a page lets them come closer. */
const FOLLOWED = 15;
/** How many seconds a train or a bus still drives by the time of a ride after someone got off, and before they get in. */
const STAYS = 20, WAITS = 60;
/** Something that drives and that the view stays with. With a `turn`, the view turns as it does, and `way` is how it looked last. `y` is its height, if that isn't the ground's. */
type Followed = { at: (flow: number) => { x: number; y?: number; z: number; turn?: number } | null; way?: number };
/** How the view follows a dustcart: from how far, from how high and from how far beside its back, in meters and as angles. */
const BEHIND_CART = { distance: 30, rise: 0.48, beside: 0.42 };
/** How far away a view has to be, in meters, to name the parts of a city instead of its buildings. */
const FAR_NAMES = 3500;
/** How far people see at least in a park, where the mountains are the point. */
const CLEAR = 11_000;
/** How far the haze sits, so the city stays clear however far out the view is. */
const hazeAt = (distance: number) => 1500 + distance * 4.5;
/** Whoever holds the phone up like a window looks from so many meters over the ground, above most roofs and trees, unless they choose another height. */
const OVER = 28;
/** How far in front of them the middle of the city around them is then, in meters. */
const OUTLOOK = 400;

/** Puts a 3D place inside an element that has a height. Returns a function that removes it. */
export function mountCity(target: string | HTMLElement, options: Options) {
  const el = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
  if (!el) throw new Error(`No element matches ${target}`);
  let stop = () => {};
  const life = new AbortController();
  start(el, options, life).then((view) => {
    if (life.signal.aborted) return view.remove();
    stop = view.remove;
    options.onReady?.(view);
    // Whatever still loads or works for this map stops, such as its helper.
  }, (e: Error) => { if (life.signal.aborted) return; life.abort(); options.onError?.(e); });
  return () => { life.abort(); stop(); };
}

/** Where the camera starts: the place's own opening view. */
const homeOf = (place: Place) => {
  const [x, y] = place.view?.at ? flatten(place.center)(place.view.at) : [0, 0];
  return { angle: (-(place.view?.facing ?? 0) * Math.PI) / 180, rise: place.view?.rise ?? 0.34, distance: place.view?.distance ?? Math.min(2400, place.reach * 0.55), x: x / 2, z: -y / 2 };
};
const viewOf = (place: Place, pose: CameraPose) => {
  const [lat, lon] = pose.at, center = place.center[1];
  const turn = ((lon - center + 180) % 360 + 360) % 360 - 180;
  const [x, y] = flatten(place.center)([lat, center + turn]);
  return { angle: -pose.facing * Math.PI / 180, rise: pose.rise, distance: pose.distance, x: x / 2, z: -y / 2 };
};
/** How wide the camera sees up and down, in degrees. Tall screens get more. */
const fovFor = (width: number, height: number) => (width < 640 && width / height < 0.8 ? 54 : 38);
/** Where the camera is over the ground, for choosing which squares come first. */
const eyeOf = (at: ReturnType<typeof homeOf>, width: number, height: number) => ({ x: at.x + Math.sin(at.angle) * Math.cos(at.rise) * at.distance, z: at.z + Math.cos(at.angle) * Math.cos(at.rise) * at.distance, angle: at.angle, half: Math.atan((Math.tan((fovFor(width, height) * Math.PI) / 360) * width) / height) });

const integrityOf = /^sha256-[A-Za-z0-9+/]{43}=$/;
const validPlan = (plan: Squares) => /^[a-zA-Z0-9_-]+$/.test(plan.made) && Array.isArray(plan.spots)
  && [plan.sceneIntegrity, plan.baseIntegrity].every((hash) => hash === undefined || integrityOf.test(hash))
  && plan.spots.every((s) => s && /^\d+_-?\d+_-?\d+$/.test(s.key) && Array.isArray(s.box) && s.box.length === 4
    && s.box.every(Number.isFinite) && s.box[0] <= s.box[2] && s.box[1] <= s.box[3] && Number.isFinite(s.high) && s.high >= 0
    && (s.integrity === undefined || integrityOf.test(s.integrity))
    && (s.bytes === undefined || Number.isSafeInteger(s.bytes) && s.bytes > 0))
  && new Set(plan.spots.map((s) => s.key)).size === plan.spots.length;

const rings = (row: unknown, from: number): row is unknown[] => Array.isArray(row) && row.length >= from + 6 && (row.length - from) % 2 === 0 && row.slice(from).every(Number.isFinite);
const id = (value: unknown) => value === 0 || typeof value === "string";
const part = (row: unknown) => rings(row, 10) && row.slice(0, 6).every(Number.isFinite)
  && typeof row[6] === "string" && typeof row[7] === "string" && Number.isFinite(row[8]) && id(row[9]);

function readSquare(rows: Rows) {
  if (!rows || !Array.isArray(rows.b) || !Array.isArray(rows.p) || !Array.isArray(rows.t)
    || !rows.b.every((r) => rings(r, 3) && Number.isSafeInteger(r[0]) && id(r[1]) && Number.isFinite(r[2]))
    || !rows.p.every(part) || !rows.t.every(part)
    || (rows.x !== undefined && (!Array.isArray(rows.x) || !rows.x.every((x) => Array.isArray(x) && Number.isFinite(x[0]) && /^[wr]\d+$/.test(x[1]) && Number.isFinite(x[2]))))
    || (rows.m !== undefined && (!Array.isArray(rows.m) || !rows.m.every((entry) => {
      if (!Array.isArray(entry) || !Number.isSafeInteger(entry[0])) return false;
      const m = entry[1];
      return m && Number.isFinite(m.foot) && Array.isArray(m.corners) && m.corners.length % 3 === 0
        && Array.isArray(m.faces) && (m.near === undefined || (Array.isArray(m.near) && m.near.length === 2 && m.near.every(Number.isFinite)));
    })))) throw new Error("This map square is invalid.");
  return rows;
}

/** A landing must see the squares committed or rolled back, rather than an intermediate state. */
export function landingChecks(resolve: () => void) {
  let assembling = false;
  const check = () => { if (!assembling) resolve(); };
  return {
    get assembling() { return assembling; },
    check,
    async during<T>(assemble: () => Promise<T>, resume: () => void) {
      assembling = true;
      try {
        return await assemble();
      } finally {
        assembling = false;
        try { resume(); } finally { check(); }
      }
    },
  };
}

async function start(el: HTMLElement, { place: id, base = "https://opencities.dev/places", prepareTransit, groundAction, label, onPick, onStop, onTileError, streamBuildings, requireSquares, camera: initialPose, closest, gentle, skylight, sharpest = 2, onEdge, onBuses, onLayer, onField, onTurbine, onPylon, onSolar, onStreet, onArea, onThing, onFlood, onShaft, onFind, onWash, onPillar, onReading, onPlane, onStream, onAnimal, onRoof, onTrail, onRound, onCharging, onRoad, onTap, season, stopsWithLines, time, busNote, busClose, busRide, ownCredit, preloaded }: Options, life: AbortController) {
  const gone = () => life.signal.aborted;
  const folder = `${base}/${id}`;
  const get = async <T>(name: string, fallback?: T, request?: RequestInit, at = folder, read = (r: Response): Promise<T> => r.json()): Promise<T> => {
    const r = await fetch(`${at}/${name}`, { signal: life.signal, ...request });
    if (!r.ok) { if (fallback !== undefined) return fallback; throw new Error(`${id} could not be loaded (${r.status}).`); }
    return read(r);
  };
  let borderOn = false, borderLoading: Promise<void> | null = null, namesOn = false, streetNames: import("./street-names.ts").StreetNames | null = null, namesLoading: Promise<void> | null = null, covers: import("./street-names.ts").Cover[] = [];
  /** The areas that the page wants over the city, also while their code still loads. */
  let laid: import("./overlay.ts").Area[] | null = null, /** The small things that the page can tell about. */ posts: { at: [lat: number, lon: number]; tall: number; wide: number }[] = [];
  /** How much water the page wants on the ground, also while it still loads. */
  let wetness: 0 | 1 | 2 = 0;
  /** Whether the page wants the ground open, also while the shaft still loads. */
  let sunk = false;
  /** The colors that the page wants over the land, also while their code still loads. */
  let dyed: import("./wash.ts").Wash | null = null;
  /** Houses that the page wants to see although nobody has built them, also while their code still loads. */
  let drafting: import("./draft-shapes.ts").Draft | null = null, /** The houses that should stand on it. */ drafts: import("./draft-shapes.ts").DraftHouse[] = [], drafted: import("./draft.ts").Drafted | null = null, /** The one before, which stays until the new one is there, so that no street of both goes away in between. */ outgoing: import("./draft.ts").Drafted | null = null, /** Whether its bricks and tiles come from a picture. */ pictured = false;
  const clearDraft = () => { outgoing?.dispose(); outgoing = null; };
  /** The pillars or the instruments that the page wants to see, also while their code still loads. */
  let wanting: import("./pillars.ts").Pillar[] | import("./instruments.ts").Instrument[] | null = null;
  /** The way of the sun, and the day of it that the page wants to see, also while its code still loads. */
  let sunPath: import("./sunpath.ts").SunPath | null = null, sunDay: import("./sunpath.ts").SunDay | null = null;
  /** The aircraft that the page wants to see, also while their code still loads. */
  let flights: import("./planes.ts").Plane[] | null = null;
  let firmament: import("./firmament.ts").Firmament | null = null, /** How often a page has asked for the real sky, so that only the last chart counts. */ charted = 0;
  /** The streams of lights that the page wants to see, also while their code still loads, and whether they go the other way. */
  let flowing: Pick<import("./streams.ts").Host, "list" | "roads"> | null = null, backward = false;
  /** The same for the roofs that the page wants in colors. */
  let painted: import("./roof-paint.ts").PaintedRoofs | null = null;
  /** The tours of dustcarts that the page wants to see, also while their code still loads, and where the carts are, for cars that brake for them. */
  let touring: import("./rounds.ts").Rounds | null = null;
  const carts: import("./traffic.ts").Body[] = [];
  /** The season that the page wants to see on the fields. */
  let grown = season === undefined ? "summer" as const : season;
  /** The day of the year that the page wants to see instead, also while its code still loads, and what the fields look like then. */
  let calendar: import("./seasons.ts").Calendar | null = null, seasons: ReturnType<typeof import("./seasons.ts").seasonsOf> | null = null, ofDay: import("./fields.ts").Dress | null = null;
  let fields: import("./fields.ts").Fields | null = null, turbines: import("./turbines.ts").Turbines | null = null, power: import("./power.ts").Power | null = null, solar: import("./solar.ts").Solar | null = null, borderLine: ReturnType<typeof import("./border-line.ts").borderLine> | null = null, streets: import("./counted.ts").Counted | null = null, overlay: import("./overlay.ts").Overlay | null = null, flood: import("./flood.ts").Flood | null = null, flooding: Promise<import("./flood.ts").Flood | null> | null = null, shaft: import("./shaft.ts").Shaft | null = null, digging: Promise<import("./shaft.ts").Shaft | null> | null = null, wash: import("./wash.ts").Washed | null = null, pillars: import("./pillars.ts").Pillars | import("./instruments.ts").Instruments | null = null, planes: import("./planes.ts").Planes | null = null, streams: import("./streams.ts").Streams | null = null, fauna: import("./fauna.ts").Fauna | null = null, olden: ReturnType<typeof import("./past.ts").pastOf> | null = null, roofPaint: import("./roof-paint.ts").RoofPaint | null = null, trails: import("./trails.ts").Trails | null = null, rounds: import("./rounds.ts").RoundsShown | null = null, charging: import("./charging.ts").Charging | null = null, road: import("./road.ts").RoadNews | null = null, roadNews: import("./road-events.ts").RoadEvent[] = [], roadPick: string | null = null, buses: import("./buses.ts").Buses | null = null, things: import("./street-things.ts").StreetThings | null = null, parked: import("./parked-cars.ts").ParkedCars | null = null, passers: import("./passers.ts").Passers | null = null, sports: import("./sports.ts").Sports | null = null, busInfo: ReturnType<typeof import("./bus-card.ts").busCard> | null = null, /** The bus, dustcart or anything else that the view stays with, until someone moves the map. */ ride: Followed | null = null, /** Whether the view turns with the chosen aircraft, also until then. */ watches = false;
  /** The spot of the person with the phone, and whether the view stays there and turns with them. */
  let mark: HereMark | null = null, follows = false;
  /** What contributors wrote, with every shape. Only cutting the whole map needs the shapes, and the squares already hold them. */
  const allEdits = () => get<Edits>("edits.json", { buildings: {}, businesses: [] });
  const editsHere = get<Edits | null>("edits-light.json", null).then((e) => e ?? allEdits());
  const placeAsked = get<Place>("place.json", undefined, preloaded ? undefined : { cache: "no-cache" });
  /** The large files may be on a server of their own, which place.json names. */
  const large = async <T>(name: string, fallback?: T, request?: RequestInit) => get<T>(name, fallback, request, (await placeAsked).files);
  const canonical = (integrity?: string) => requireSquares
    ? Promise.reject(new Error("This viewer requires streamed squares."))
    : large<SceneData>("scene.json", undefined, { integrity });
  const prefetched = streamBuildings === false && !requireSquares ? canonical() : null;
  // Whoever closes the map early never waits for these.
  void editsHere.catch(() => {});
  void prefetched?.catch(() => {});
  const place = await placeAsked, files = place.files ?? folder, tiles = STYLES[place.style]?.tiles;
  // The middle of the view stays over ground with houses. Most maps are a square, so their corners can be visited too.
  const [west, south, east, north] = place.bounds ?? [-place.reach, -place.reach, place.reach, place.reach], longest = Math.max(east - west, north - south);
  /** How far away the view may go. A phone held upright shows less from side to side, so it may go farther for a whole city. */
  let widest = longest * (place.bounds ? 1.4 : 0.95);
  const sightsHere = place.kind === "park" ? get<{ sights: Record<string, Sight> }>("sights.json", { sights: {} }).catch(() => ({ sights: {} })) : { sights: {} };
  /** Finer ground and streams come in large files of their own, and no house stands without them. So the squares of the first view wait there until those and the base are here, or they would hold them up. */
  const heavy = place.finer || place.water;
  let missing = 0;
  /** Loads a file of the ground. The last one asks for the squares before it is read, which takes a phone a while. */
  const urgent = async <T>(name: string, at = folder, request?: RequestInit) => {
    missing++;
    return JSON.parse(await get(name, undefined, request, at, (r) => r.text()).finally(() => { if (!--missing && heavy) askFirst(); })) as T;
  };
  // Streams and lakes change the ground that everything stands on, so they are read along with it. Without them, the plain blue shapes stay.
  const waterHere = place.water ? Promise.all([urgent<import("./water.ts").WaterFile>("water.json"), import("./water.ts")]).then(([file, code]) => ({ file, code })).catch(() => null) : null;
  const skylightHere = skylight && !place.beside?.length ? import("./skylight.ts").catch(() => null) : null;
  // The counts say how many cars the city starts with. Without them, cars are spread evenly.
  const countsHere = place.traffic ? Promise.all([get<import("./flows.ts").TrafficFile>("traffic.json"), import("./flows.ts")]).then(([file, code]) => ({ file, code, find: code.streetFinder(file) })).catch(() => null) : null;
  // So do its finer heights. Without them, the ground keeps its own squares.
  const reliefHere = place.finer ? urgent<import("./relief.ts").ReliefFile>("relief.json").catch(() => null) : null;
  const available = streamBuildings === false ? undefined : place.squares;
  const plan = available?.stream && !validPlan(available) ? undefined : available, within = `squares/${plan?.made}`;
  if (requireSquares && !plan?.stream) throw new Error(`${id} does not have a streamed map.`);
  const facts: Record<string, Facts> = {};
  let factsAsked: Promise<void> | null = null, factsHere = false;
  /** What the map says about each building. Nothing on the screen needs it, so it comes after the first view. */
  const factsLoaded = () => (factsAsked ??= get<Record<string, Facts>>("facts.json", {}).then((f) => { Object.assign(facts, f); }, () => {}).then(() => { factsHere = true; }));
  let streetsAsked: Promise<ReturnType<typeof import("./road-facts.ts").roadFactsOf>> | null = null;
  // Only a missing file means that there is nothing to know. Anything else may work next time.
  const readStreets = async () => { const [{ roadFactsOf }, r] = await Promise.all([import("./road-facts.ts"), fetch(`${files}/road-facts.json`, { signal: life.signal })]); if (!r.ok && r.status !== 404) throw new Error(`road-facts.json could not be loaded (${r.status}).`); return roadFactsOf(r.ok ? await r.json() : null, data); };
  const roadFacts = () => (streetsAsked ??= readStreets().catch((error) => { streetsAsked = null; throw error; }));
  // Finer ground and its houses take a phone seconds to work out. A helper does that beside the page, so the page keeps answering. Without one, the page does it.
  const helperHere = place.finer && plan && !plan.stream ? import("./helper.ts").then(({ helperOf }) => helperOf(life.signal)).catch(() => null) : null;
  let grounded = (_: Ask | null) => {};
  /** How to ask the helper for houses, or null when the page has to make them. They stand on the ground, so they wait for it. */
  const asking = new Promise<Ask | null>((r) => { grounded = r; });
  /** Reads a square, and has the helper make its houses from the same text. */
  const readBoth = async (file: string, key: string) => {
    const text = await get(`${within}/${file}.json`, undefined, undefined, files, (r) => r.text()), rows = JSON.parse(text) as Rows, [spot, small] = key.split("-");
    rows.made = asking.then((ask) => ask && ask(small ? "small" : "square", spot, text));
    return rows;
  };
  const early = new Map<string, Promise<Rows>>(), square = squaresFrom(plan?.spots ?? [], helperHere ? readBoth : (name) => large<Rows>(`${within}/${name}.json`));
  const askFirst = () => {
    if (!plan || plan.stream) return;
    const from = eyeOf(initialPose ? viewOf(place, initialPose) : homeOf(place), Math.max(1, el.clientWidth), Math.max(1, el.clientHeight));
    for (const { key } of plan.spots.filter((s) => turnOf(s, from) < 0)) { const file = square(key); file.catch(() => {}); early.set(key, file); }
  };
  let local: Promise<ReturnType<typeof cut>> | null = null;
  /** The whole map in one file, cut here when squares are unavailable. */
  const fromWhole = async (streaming = false) => {
    const [scene, edits] = await Promise.all([prefetched ?? canonical(streaming ? plan?.sceneIntegrity : undefined), allEdits(), factsLoaded()]);
    life.signal.throwIfAborted();
    return cut(applyEdits(scene, edits, place.center), place.center, tiles, (b) => howKnown(b, facts, edits), streaming);
  };
  const localSquares = () => (local ??= fromWhole());
  let spare: ReturnType<typeof fromWhole> | null = null;
  /** The same squares as the streamed ones, cut from the whole map. A failed download can be tried again. */
  const spareSquares = () => (spare ??= fromWhole(true).catch((error) => { spare = null; throw error; }));
  let spots = plan?.spots, streaming = plan?.stream === true;
  const useLocal = async () => {
    life.signal.throwIfAborted();
    const all = await localSquares();
    spots = all.spots;
    streaming = false;
    early.clear();
    return all.base;
  };
  if (!heavy) askFirst();
  const data: Packed<SceneData> = plan ? await urgent<Packed<SceneData>>(`${within}/${plan.packed ? "base-packed" : "base"}.json`, files, plan.stream ? { integrity: plan.baseIntegrity } : undefined).then((packed) => unpack(packed, Boolean(helperHere))).then((data) => {
    if (plan.stream && (!data || data.reach !== place.reach || !["buildings", "stadiums", "roads", "green", "water", "land", "piers", "islands"].every((k) => Array.isArray(data[k as keyof SceneData])))) throw new Error("This map's base is invalid.");
    return data;
  }).catch((error) => {
    if (requireSquares) throw error;
    return useLocal();
  }) : await useLocal(), edits = await editsHere;
  life.signal.throwIfAborted();
  const style = STYLES[place.style] ?? STYLES.city;
  /** The ground from the helper, or null when the page has to make it. Then the page needs the heights, which are still packed. */
  const beside = Promise.all([helperHere, waterHere, reliefHere]).then(([helper, water, relief]) => {
    const { hills, heights, decks = [], joinedFrom } = data;
    if (helper && hills && relief) return helper.start({ hills, heights, relief, water: water && water.file, decks, small: onPhone(), glass: style.glass, joinedFrom });
    helper?.end();
    return null;
  }).catch(() => null).then((b) => { if (!b && data.hills) data.hills = withHeights(data.hills, data.heights); data.heights = undefined; grounded(b && b.ask); return b; });
  const parkSights: Record<string, Sight> = (await sightsHere).sights;
  /** Lets the page answer before the next piece of work. */
  const breath = () => new Promise<void>((r) => setTimeout(r, 0));
  await breath();
  life.signal.throwIfAborted();
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  /** Someone holds the city still, with `pause`. */
  let paused = false;

  const box = document.createElement("div");
  box.style.cssText = "position:relative;width:100%;height:100%;overflow:hidden;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none";
  const view = document.createElement("canvas");
  view.tabIndex = 0;
  view.setAttribute("role", "application");
  view.setAttribute("aria-label", label ?? `3D map of ${place.name}. Arrow keys move, Shift with arrows turns and tilts, plus and minus zoom.`);
  view.style.cssText = "display:block;width:100%;height:100%;cursor:grab;touch-action:none;opacity:0;transition:opacity .7s;outline-offset:-3px";
  const credit = document.createElement("div");
  // The map licenses require this credit wherever the city is shown. Keep it readable. See ATTRIBUTION.md.
  credit.style.cssText = "position:absolute;right:0;bottom:0;padding:3px 8px;background:rgba(10,10,10,.6);color:#fff;font:500 11px/1.5 system-ui,sans-serif;border-top-left-radius:6px";
  if (requireSquares) credit.style.pointerEvents = "auto";
  const cited = new Set<string>();
  const cite = (text: string, url: string) => {
    if (cited.has(text)) return;
    const a = document.createElement("a");
    a.textContent = text;
    // The link comes from a contributor's file, so only a web address can be opened.
    if (/^https?:\/\//i.test(url)) Object.assign(a, { href: url, target: "_blank", rel: "noopener" });
    a.style.cssText = "color:inherit;text-decoration:none";
    if (cited.size) credit.append(" | ");
    cited.add(text);
    credit.append(a);
  };
  const credits = (sources: Place["sources"]) => { for (const s of sources) if (!/public domain/i.test(s.license)) cite(`© ${s.name}`, s.url); };
  cite("OpenCities", "https://opencities.dev");
  credits(place.sources);
  box.append(view, ...(ownCredit ? [] : [credit]));
  el.append(box);

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: view, antialias: true, stencil: true, powerPreference: "high-performance" });
  } catch {
    box.remove();
    throw new Error("This browser can't show 3D. Try turning on hardware acceleration.");
  }
  let creatingVehicle = false, rendererClosing = false;
  const disposeRenderer = () => {
    box.remove();
    // The car builds a reflection map with this renderer. Let an in-flight local decode finish first.
    if (creatingVehicle) { rendererClosing = true; return; }
    renderer.dispose();
    if (requireSquares && !renderer.getContext().isContextLost()) renderer.forceContextLoss();
  };
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  THREE.ColorManagement.enabled = false;
  await breath();
  if (gone()) { disposeRenderer(); life.signal.throwIfAborted(); }
  const from = (a: [number, number]): [number, number] => { const [x, y] = flatten(place.center)(a); return [x / 2, y / 2]; }, { near, mid } = place.photoSpots ?? {};
  const taken = { ...(near && { near: from(near) }), ...(mid && { mid: from(mid) }) };
  const counts = await countsHere;
  const extras = { wide: Boolean(place.bounds), base: files, photos: place.photos, spots: taken, left: drivesLeft(place.id), ...(place.merry && { christmas: place.center }), first: Boolean(plan), stream: streaming, scenery: streaming ? sceneryPlan(plan?.scenery, Boolean(place.photos)) : undefined, sharp: place.ground, paved: Boolean(place.paving), parked: Boolean(place.parking), cleared: Boolean(place.cars), water: await waterHere, ...(counts && { flows: (routes: import("./routes.ts").Route[]) => counts.code.flowsOf(counts.file, routes, counts.find) }), relief: await reliefHere, beside, windows: (key: string) => get(`${within}/${key}-windows.json`, undefined, undefined, files, (r) => r.text()), wake: () => wake(), lamps: Boolean(place.things), skylight: await skylightHere };
  const city = await buildCity(data, style, extras, breath).catch((error) => {
    disposeRenderer(); throw error;
  });
  await breath();
  if (gone()) { city.dispose(); disposeRenderer(); life.signal.throwIfAborted(); }
  // At once, so that nobody sees the afternoon turn into night.
  if (time) { city.setTime(time); city.settle(1); }
  type Held = { rows: Rows; mounted: Mounted; solids?: Solid[]; walls?: Solid[] };
  const held = new Map<string, Held>();
  let heldVersion = 0, mapVersion = -1, mapSolids: Solid[] = [];
  /** Walls that no square of the map holds, such as those of the houses from `draft`. */
  let loose: Solid[] = [], looseParts: Rows["p"] | null = null;
  const residentWalls = (square: Held) => (square.walls ??= solidIn(square.rows, true));
  const mapWalls = () => {
    if (heldVersion !== mapVersion) { mapVersion = heldVersion; mapSolids = [...Array.from(held.values()).flatMap(residentWalls), ...loose]; }
    return mapSolids;
  };
  const flat = flatten(place.center);
  /** From latitude and longitude to meters east and south of the middle of the map. */
  const spotOf = (at: [lat: number, lon: number]): [x: number, z: number] => { const [x, y] = flat(at); return [x / 2, -y / 2]; };
  /** The way back. */
  const latLon = (x: number, z: number): [lat: number, lon: number] => [place.center[0] - z / 111320, place.center[1] + x / (111320 * Math.cos((place.center[0] * Math.PI) / 180))];
  /** The view that people get from behind something that drives, which they can ride in. `turn` is where it goes, in radians. */
  const behind = (x: number, z: number, turn: number, { distance, rise, beside }: { distance: number; rise: number; beside: number }, lift: number) => ({ at: latLon(x, z), facing: ((turn - beside) * 180) / Math.PI, distance, rise, lift });
  type Square = { rows: Rows; box?: Spot["box"]; walls?: Solid[] };
  const here: Square[] = [], solidIn = (rows: Rows, all = false) => solidsOf({ ...data, ...listed(rows) }, city.ground, all);
  const blocks = blocksOf(place.landmarks, flat), known: Solid[] = [...blocks];
  let counted = 0, every: Solid[] | null = null;
  const bring = (square: Square) => { here.push(square); every = null; heldVersion++; };
  /** What can be tapped so far. Worked out when someone taps. */
  const solids = () => {
    while (counted < here.length) known.push(...solidIn(here[counted++].rows));
    return streaming ? [...blocks, ...Array.from(held.values()).flatMap((square) => (square.solids ??= solidIn(square.rows)))] : known;
  };
  /** Street taps need unnamed walls too. A whole map keeps the same walls, except while its squares are still arriving. */
  const wallsOf = (square: Square) => (square.walls ??= solidIn(square.rows, true)), walls = streaming ? mapWalls : () => (every ??= [...here.flatMap(wallsOf), ...loose]);
  /** The walls around a spot, from the squares there alone, because this is asked with every move of a finger. */
  const wallsNear = (x: number, z: number) => {
    const close = ([west, south, east, north]: Spot["box"]) => x > west / 2 - NEARBY && x < east / 2 + NEARBY && -z > south / 2 - NEARBY && -z < north / 2 + NEARBY;
    const beside = loose.filter(({ box: b }) => x > b.min.x - NEARBY && x < b.max.x + NEARBY && z > b.min.z - NEARBY && z < b.max.z + NEARBY);
    return [...(streaming ? Array.from(held).flatMap(([key, square]) => (close(squareByKey.get(key)!.box) ? residentWalls(square) : [])) : here.flatMap((square) => (!square.box || close(square.box) ? wallsOf(square) : []))), ...beside];
  };
  type VehicleFrame = ReturnType<typeof vehicleFrame>;
  let vehicle: { frame: VehicleFrame | null; remove: () => void } | null = null, loadingVehicle = false;
  /** The vehicle that a page steers itself. In one that drives by itself, people look around as on the map. */
  const steered = () => (aboard ? null : vehicle?.frame ?? null);
  /** What someone rides in, from `board`: a train, a bus or a car that drives by itself. While they look out of its front, it is the `vehicle` too. */
  let aboard: (Followed & { seat: import("./aboard.ts").Seat | null; front: ReturnType<typeof import("./aboard.ts").windshield> | null; getOff: (over: boolean) => void }) | null = null, /** What waits for them to get in, or what they got `off` from, and for how many more seconds it drives by the time of the ride. */ left: { boarded: import("./aboard.ts").Boarded; rest: number; off?: boolean } | null = null;
  /** Someone looks out of their phone as if it were a window: where their eye is and how many meters `over` the ground, which way they look, and how far away the map was before. `x`, `z` and `high` are what the page asked for, and `stand` is what `standAt` found there among so many `squares`. */
  type Phone = { x: number; z: number; high: number; stand: ReturnType<typeof standAt>; squares: number; eye: THREE.Vector3; over: number; turn: THREE.Quaternion; from: number };
  type Cabin = { id: string; yaw: number; pitch: number; over: number };
  let outlook: Phone | Cabin | null = null;
  /** Whether the view is that of an eye in the city, and not the map from above. */
  const inside = () => Boolean(person || vehicle?.frame || outlook);
  const camera = new THREE.PerspectiveCamera(38, 1, 4, 60_000), look = new THREE.Vector3();
  const up = place.view?.lookUp ?? 40, park = place.kind === "park", /** Also for a city in the mountains, when its style says how clear the air is. */ air = city.clear ?? (park ? CLEAR : 0);
  const home = homeOf(place);
  const next = place.beside?.length ? besides({
    sky: city.pictures.uniforms,
    place: { ...place, beside: place.beside }, low: zeroOf(data.hills, place), renderer, base, rest: breath, gone, wake: () => wake(), eye: () => eyeOf(goal, width, height),
    get: async <T>(url: string, read = (r: Response): Promise<T> => r.json()) => { const r = await fetch(url, { signal: life.signal, ...(url.endsWith("place.json") && { cache: "no-cache" }) }); if (!r.ok) throw new Error(`${url} could not be loaded (${r.status}).`); return read(r); },
    credit: (sources) => credits(sources),
  }) : null;
  next?.teach(city.scene);
  /** The ground of this city, or of the one next to it. */
  const groundAt = (x: number, z: number) => next?.ground(x, z) ?? city.ground(x, z);
  const startAt = initialPose ? viewOf(place, initialPose) : home;
  /** Without `closest`. With it, `closer` keeps the distance to whatever is in front of the camera. */
  let nearest = Math.min(NEAREST, initialPose?.distance ?? NEAREST);
  const goal = { ...startAt }, cam = { ...startAt };
  let focusHeight = initialPose?.height;

  // The chosen building, and tags for businesses.
  const glow = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: "#f5c044", transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }));
  const edge = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: "#f5c044", transparent: true, depthWrite: false }));
  let chosenAt = 0;
  edge.renderOrder = 23;
  edge.visible = false;
  city.scene.add(edge);
  glow.renderOrder = 22;
  glow.visible = false;
  city.scene.add(glow);
  // They belong to a building, so they show wherever it does.
  edge.userData.house = glow.userData.house = true;
  type Tag = { node: HTMLElement; at: THREE.Vector3; /** A stop on the tour, by its number. */ pin?: string; /** How wide it is with what it says, in pixels, and how high. */ wide?: number; tall?: number; /** The moving ring around the stop someone is on the way to. */ ring?: Animation; /** A peak or a waterfall, named from this many meters away unless a hill is in front. */ from?: number; fame?: number; /** The page behind it. */ sight?: string; /** What a tap on it does, when it is neither of those. */ tap?: () => void; /** What the browser tells beside the mouse, for one without words. */ tip?: string; /** Down in a valley or on a slope, not up on a summit. */ low?: boolean; /** Named only on a view from farther away than so many meters, and never for someone who walks, rides or looks through a phone. */ beyond?: number; /** Moves aside at the edge of the map and beside what `covered` told, so that all of it can be read. */ whole?: boolean };
  /** The rank of a sign of `readings`. */
  const METER = 100, /** Whoever is this close to a sensor, in meters, looks at that one. */ BESIDE = 60, /** A sign that would jump farther than this from one picture to the next glides there, in pixels. */ JUMP = 14, /** How many seconds a sign takes to grow under the mouse. */ GROWS = 0.35;
  /** Behind the names that the page puts on the map. */
  const GOLD = "#f5c044";
  let pointed: Tag | null = null, /** What stands over the marked pillar. */ title: Tag | null = null;
  const tags: Tag[] = [], /** The names of the parts of a city. */ districts: Tag[] = [], /** What sensors say, by their id, with the line from each sign to its place and the arrow of one that waits at the edge. */ meters = new Map<string, Tag & { says: HTMLElement; line: HTMLElement; arrow: HTMLElement; /** Where it stood in the last picture: `fromX` and `fromY` from its place or, for a round mark, from the corner of the map, and how far it still has to glide. */ last?: { x: number; y: number; fromX: number; fromY: number; small: boolean; slipX: number; slipY: number }; /** What it says while the mouse is on it, how wide it is then, how far it has grown to that from 0 to 1, and the mark that says that there is more. */ more: HTMLElement; long?: number; open?: number; hint: HTMLElement; /** The icons that point somewhere on the map, in degrees. */ turns: [icon: Element, turn: number][]; /** What it said last. */ said?: string; /** How it looks: whether it is a round mark, and how far it has grown. */ dressed?: string }>(), tagAt = (text: string, at: THREE.Vector3, color: string, tap?: () => void) => {
    const node = document.createElement(tap ? "button" : "span");
    node.textContent = text;
    node.style.cssText = `position:absolute;left:0;top:0;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border:0;border-radius:8px;padding:5px 10px;background:${color};color:#102638;font:600 14px/1.3 system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.3);${tap ? "cursor:pointer" : "pointer-events:none"}`;
    if (tap) node.addEventListener("click", tap);
    box.append(node);
    const tag = { node, at };
    tags.push(tag);
    return tag;
  }, untag = (tag: Tag) => { const i = tags.indexOf(tag); tag.node.remove(); if (i >= 0) tags.splice(i, 1); };
  // Peaks and waterfalls people know, with the falls first because they are smaller.
  const wild = "rgba(10,10,10,.55)", pages = new Map(Object.entries(parkSights).map(([key, s]) => [`${s.kind} ${s.name}`, key]));
  for (const [name, , fame, ...path] of data.falls ?? []) if (fame > 1) sight("fall", name, path[0] / 2, -path[1] / 2, 6500, fame + 3);
  for (const [name, x, y, , known] of data.peaks ?? []) if (known) sight("peak", name, x / 2, -y / 2, 3000 + known * 1500, known);
  // Other spots chosen by hand, such as a famous camp, the most important first.
  Object.values(parkSights).filter((s) => s.kind === "camp" || s.kind === "icefall").forEach((s, i) => { const [x, y] = flatten(place.center)(s.at); sight(s.kind, s.name, x / 2, -y / 2, 9000, 6 - i / 10); });
  function sight(kind: Sight["kind"], name: string, x: number, z: number, from: number, fame: number) {
    const page = pages.get(`${kind} ${name}`), tag: Tag = tagAt(name, new THREE.Vector3(x, city.ground(x, z) + 12, z), wild, page ? () => select(page, true, true) : undefined);
    Object.assign(tag.node.style, { color: "#fff", fontWeight: "500", fontSize: "13px", padding: "3px 8px", pointerEvents: "none" });
    // Taps reach it through the map, so dragging or zooming over a name still moves the map. It stays a button for keyboards and screen readers.
    tag.sight = page;
    tag.from = from;
    tag.fame = fame;
    tag.low = kind === "camp" || kind === "icefall";
  }
  /** Whether the ground leaves a spot in view. A `low` one, such as a camp in a valley, is easily hidden by the brow of the hill someone stands on, so the ground is read more closely. */
  const inView = (at: THREE.Vector3, low = false) => {
    const eye = camera.position, long = eye.distanceTo(at), n = Math.min(60, Math.ceil(long / 80));
    const hidden = (t: number, slack: number) => city.ground(eye.x + (at.x - eye.x) * t, eye.z + (at.z - eye.z) * t) > eye.y + (at.y - eye.y) * t + slack;
    // The rock right around a peak or a fall doesn't count.
    if (low) for (let d = 3; long - d > 160; d += Math.min(40, 2 + d * 0.1)) { if (hidden(d / long, Math.min(1, d * 0.02))) return false; }
    else for (let i = 1; i < n && long * (1 - i / n) > 160; i++) if (hidden(i / n, 8)) return false;
    return true;
  };
  /** The named sight under a tap or the mouse, with some room around it for fingers. */
  const nameUnder = (e: { clientX: number; clientY: number }, room: number) => [...(pointedAt ? [pointedAt] : []), ...tags].find((t) => { if (!(t.sight ?? t.pin ?? t.tap) || t.node.style.visibility === "hidden") return false; const r = t.node.getBoundingClientRect(); return e.clientX > r.left - room && e.clientX < r.right + room && e.clientY > r.top - room && e.clientY < r.bottom + room; });
  /** What a tap on such a name does. */
  const tapUnder = (e: { clientX: number; clientY: number }, room: number) => { const t = nameUnder(e, room); return t && (t.tap ?? (() => choose((t.sight ?? t.pin)!))); };
  /** What the page asked to see of the past last. */
  const wish = { year: null as string | null, houses: false };
  /** Whether an old map or photo shows, without anything of today that a tap could choose. */
  const bare = () => Boolean(olden?.year && !olden.houses);
  // A finger that taps may tap once more, so what is under it is found right away and only chosen a moment later. Each of these gives what chooses it, or null when it isn't there.
  /** For the bus or stop at a spot on the screen, in pixels, whose card opens. */
  const chooseBus = (px: number, py: number, slack: number) => {
    const what = buses?.under(px, py, camera, width, height, slack, Boolean(person), () => clearAt(px, py)) ?? null;
    return what && (() => { if (!person) select(null); busInfo?.open(what); if (!aboard) ride = "bus" in what && !follows ? { at: () => { const at = buses?.anchor(what, false); return at ? { x: at.x, z: at.z } : null; } } : null; });
  };
  /** How far away the first solid thing is at a spot on the screen, in pixels. */
  const clearAt = (px: number, py: number) => clearFor(rayFrom(px, py), everySolid());
  /** What people see through a spot on the screen, from -1 to 1 each way. */
  const rayAt = (x: number, y: number) => { const caster = new THREE.Raycaster(); caster.setFromCamera(new THREE.Vector2(x, y), camera); return caster.ray; };
  /** The ray through a spot on the screen, in pixels, and how many meters so many pixels are for each meter of distance. */
  const rayFrom = (px: number, py: number) => rayAt((px / width) * 2 - 1, 1 - (py / height) * 2), metersOf = (pixels: number) => (pixels * 2 * Math.tan((camera.fov * Math.PI) / 360)) / height;
  // Buildings without a map id have nothing to tell, but they still stand in front of others.
  const everySolid = () => [...solids(), ...(streaming ? mapWalls() : walls())];
  /** The map id of the building at a spot on the screen, from -1 to 1 each way. */
  const under = (x: number, y: number) => (bare() ? null : pick(rayAt(x, y), everySolid(), city.ground)?.id || null);
  /** Chooses something and says so. From then on people mean that when they come closer. */
  const take = <T>(layer: { choose(id: string): T }, id: string, tell?: (what: T) => void) => { closer?.forget(); tell?.(layer.choose(id)); };
  /** The wind turbine or the pylon that people mean at a spot on the screen, in pixels, and what chooses it. */
  const tallAt = (px: number, py: number, slack: number) => {
    const hit = <T>(layer: { under(px: number, py: number, eye: THREE.PerspectiveCamera, width: number, height: number, slack: number): import("./dots.ts").Hit | null; choose(id: string): T } | null, tell?: (what: T) => void) => { const what = layer?.under(px, py, camera, width, height, slack); return what ? [{ ...what, choose: () => take(layer!, what.id, tell) }] : []; };
    return [...hit(turbines, onTurbine), ...hit(power, onPylon)].sort((a, b) => a.off - b.off)[0] ?? null;
  };
  /** For that one. A dot lies over everything, and otherwise no building may stand in front of it. */
  const chooseTall = (px: number, py: number, slack: number) => {
    const what = tallAt(px, py, slack);
    if (!what) return null;
    const first = what.dot ? null : pick(rayAt((px / width) * 2 - 1, 1 - (py / height) * 2), everySolid(), city.ground);
    if (first && first.box.distanceToPoint(camera.position) < what.far - 40) return null;
    return () => { select(null); what.choose(); };
  };
  /** For the solar plant at a spot on the screen, in pixels, unless a building stands in front of it. Modules on a roof belong to their building until someone looks at the solar plants. */
  const chooseSolar = (px: number, py: number, slack: number) => {
    if (!solar) return null;
    const ray = rayFrom(px, py), what = solar.under(ray, metersOf(slack), camera, [px, py, width, height]);
    if (!what || (!what.ground && !solar.on)) return null;
    // A roof counts as high as its ridge here, so modules at its eaves are a little behind it.
    if (!what.dot && clearFor(ray, everySolid()) < what.far - (what.ground ? 4 : 30)) return null;
    return () => { select(null); take(solar!, what.id, onSolar); };
  };
  /** For the charging station at a spot on the screen, in pixels, unless a building stands in front of it. */
  const chooseCharging = (px: number, py: number, slack: number) => {
    const what = charging?.under(px, py, camera, width, height, slack);
    if (!what || (!what.dot && clearAt(px, py) < what.far - 3)) return null;
    return () => { select(null); take(charging!, what.id, onCharging); };
  };
  /** While a page has colors on the roofs, a tap on a building asks for the roof there. */
  const chooseRoof = (px: number, py: number) => {
    if (!roofPaint?.on) return null;
    const ray = rayAt((px / width) * 2 - 1, 1 - (py / height) * 2), all = everySolid(), front = pick(ray, all, city.ground);
    // A hill hides the building there, and its roof with it.
    if (!front && pick(ray, all)) return null;
    const roof = roofPaint.under(ray, front, front?.id ? all.filter((s) => s.id === front.id) : undefined);
    if (!front && roof === null) return null;
    return () => {
      select(null);
      roofPaint!.choose(roof);
      onRoof?.({ roof, building: front?.id ? { id: front.id, facts: facts[front.id] ?? {}, edit: edits.buildings[front.id] } : null });
    };
  };
  /** For roadworks or a jam at a spot on the screen, in pixels. Its sign lies over everything else. */
  const chooseRoad = (px: number, py: number, slack: number) => {
    const id = road?.under(px, py, camera, width, height, slack);
    return id ? () => { select(null); onRoad?.(road!.choose(id)); } : null;
  };
  /** For the route or the junction at a spot on the screen, in pixels, while routes show, unless a building stands in front of it. */
  const chooseTrail = (px: number, py: number, slack: number) => {
    const what = trails?.under(px, py, camera, width, height, slack);
    if (!what || (!what.sign && clearAt(px, py) < what.far - 6)) return null;
    return () => { select(null); onTrail?.(trails!.choose(what.id, what.way)); };
  };
  /** For a dustcart or a street of its tour at a spot on the screen, in pixels, unless a building stands in front of the street. */
  const chooseRound = (px: number, py: number, slack: number) => {
    const what = rounds?.under(px, py, camera, width, height, slack);
    if (!what || (!what.dot && clearAt(px, py) < what.far - 6)) return null;
    return () => { select(null); onRound?.(rounds!.choose(what.tap)); };
  };
  /** Where a ray meets the ground, or what lies `over` it by so many meters, and how far away that is, or null when it never does. */
  const groundUnder = (ray: THREE.Ray, over?: (x: number, z: number) => number) => {
    const p = new THREE.Vector3(), met = () => p.y <= city.ground(p.x, p.z) + (over?.(p.x, p.z) ?? 0);
    let above = 0, below = 0;
    for (let t = 1; t < 40_000 && !below; t *= 1.02) { ray.at(t, p); if (met()) below = t; else above = t; }
    if (!below) return null;
    for (let i = 0; i < 12; i++) { const t = (above + below) / 2; ray.at(t, p); if (met()) below = t; else above = t; }
    return { x: p.x, z: p.z, far: below };
  };
  /** For the counted street or the field at a spot on the screen, from -1 to 1 each way, unless something stands in front of it. `slack` is how many pixels a tap may miss a street by. */
  const chooseGround = (x: number, y: number, slack: number) => {
    // On an old map or photo, neither of them is to be seen.
    if ((!groundAction && !fields && !streets && !flood?.level) || olden?.year) return null;
    const p = groundUnder(rayAt(x, y));
    if (!p) return null;
    if (flood?.level) return () => { flood!.choose(true); onFlood?.({ at: latLon(p.x, p.z), water: flood!.at(p) }); };
    const action = groundAction?.(p.x, p.z);
    if (action) return action;
    // From high above, a street is thinner than a finger, but a field beside it should still be easy to hit.
    const street = streets?.at(p.x, p.z, Math.min(40, 6 + (slack * 2 * Math.tan((camera.fov * Math.PI) / 360) * p.far) / height)) ?? null;
    if (street !== null) return () => { onStreet?.(streets!.choose(street)); wake(); };
    const field = fields?.at(p.x, p.z);
    return field ? () => { onField?.(fields!.choose(field)); } : null;
  };
  /** Whether a page has colors over the whole land. The fields are plain like the photo below them, because ripe crops have colors like theirs. */
  const plain = () => Boolean(laid || dyed);
  /** Shows the fields in their season. */
  const dress = () => {
    const next = plain() ? null : ofDay ?? grown;
    if (!fields || fields.shown === next) return;
    const had = fields.chosen;
    fields.show(next);
    if (had && !fields.chosen) onField?.(null);
  };
  /** What people see along a ray, and how far away: the ground, or a house in front of it. The spot is a little inside the house, because a wall can stand just outside the outline of what holds for it. */
  const spotUnder = (ray: THREE.Ray, over?: (x: number, z: number) => number) => { const below = groundUnder(ray, over), far = clearFor(ray, everySolid()); if (far >= (below?.far ?? Infinity)) return below; const { x, z } = ray.at(far + 2, new THREE.Vector3()); return { x, z, far }; };
  /** While a page has colors over the whole land, a tap asks for the spot. */
  const chooseWash = (px: number, py: number) => {
    if (!wash?.on) return null;
    const p = spotUnder(rayFrom(px, py), wash.over);
    return () => { select(null); if (p) { const at = latLon(p.x, p.z); wash!.choose(at); onWash?.(at); } };
  };
  /** While a page has areas over the city, a tap asks for the area whose color people see there, on the ground, on a house or on its column. */
  const chooseArea = (px: number, py: number, slack: number) => {
    if (!overlay?.on) return null;
    const all = overlay.tapped(px, py, camera, width, height, rayFrom(px, py), spotUnder, metersOf(slack)), area = all[0] ?? null;
    return () => { select(null); overlay!.choose(area); onArea?.(area, all); };
  };
  /** For one of the things that the page named, unless a building stands in front of it. */
  const chooseThing = (px: number, py: number, slack: number) => {
    if (!posts.length || !onThing) return null;
    const ray = rayFrom(px, py), hit = postUnder(ray, posts.map(({ at, tall, wide }) => { const [x, z] = spotOf(at); return { x, z, low: city.surface(x, z), tall, wide }; }), metersOf(slack), metersOf(1.5));
    if (!hit || clearFor(ray, everySolid()) < hit.far - 3) return null;
    return () => { select(null); onThing(hit.i); };
  };
  /** For the pillar at a spot on the screen, in pixels, unless a building stands in front of it. */
  const choosePillar = (px: number, py: number, slack: number) => {
    const what = pillars?.under(px, py, camera, width, height, slack);
    if (!what || clearAt(px, py) < what.far - 3) return null;
    return () => { select(null); take(pillars!, what.id, onPillar); };
  };
  const animalFacts = ({ x, z, view, ...animal }: import("./fauna.ts").Animal): AnimalFacts => ({ ...animal, at: latLon(x, z), facing: (((view * 180) / Math.PI) % 360 + 360) % 360 }), tellAnimal = (animal: import("./fauna.ts").Animal | null) => onAnimal?.(animal && animalFacts(animal));
  const takePlane = (id: string) => { if (outlook) return; letGo(); take(planes!, id, onPlane); watches = true; };
  /** For the aircraft at a spot on the screen, in pixels, unless a building stands in front of it. */
  const choosePlane = (px: number, py: number, slack: number) => {
    const what = planes?.under(px, py, camera, width, height, slack);
    return what && clearAt(px, py) >= what.far ? () => takePlane(what.id) : null;
  };
  const takeStream = (id: string) => { letGo(); take(streams!, id, onStream); };
  /** For the stream of lights at a spot on the screen, in pixels, unless there is a building. Roads are everywhere in a town, so whoever taps a house means the house, and whatever is smaller than a road counts first. */
  const chooseStream = (px: number, py: number, slack: number) => {
    const what = streams?.under(px, py, camera, width, height, slack);
    return what && clearAt(px, py) === Infinity ? () => takeStream(what.id) : null;
  };
  /** For the animal at a spot on the screen, in pixels, unless a building stands in front of it. */
  const chooseAnimal = (px: number, py: number, slack: number) => {
    const what = fauna?.under(px, py, camera, width, height, slack);
    if (!what || clearAt(px, py) < what.far - 1) return null;
    return () => { select(null); take(fauna!, what.id, tellAnimal); };
  };
  /** Everything besides buildings and the ground that a tap can choose, what counts first at the front, with how many pixels a mouse and a finger may miss it by. */
  const small = [[chooseThing, 3, 9], [choosePillar, 3, 9], [choosePlane, 6, 16], [chooseBus, 3, 10], [chooseRoad, 2, 8], [chooseRound, 4, 11], [chooseTrail, 4, 11], [chooseCharging, 3, 9], [chooseTall, 4, 10], [chooseSolar, 3, 9], [chooseStream, 3, 9]] as const;
  /** For an animal, an area, something small or a roof at a spot on the screen, in pixels, if there is any. An animal is only there up close, so it counts before the area that it stands in. The card of a bus or a stop closes when people tap something else. */
  const chooseSmall = (px: number, py: number, slackOf: (mouse: number, finger: number) => number): (() => void) | null => {
    if (olden?.year) return null;
    let does = chooseAnimal(px, py, slackOf(4, 12)) ?? chooseArea(px, py, slackOf(3, 9)) ?? chooseWash(px, py);
    for (const [at, mouse, finger] of small) {
      if (does) break;
      does = at(px, py, slackOf(mouse, finger));
      if (does && at === chooseBus) return does;
    }
    does ??= chooseRoof(px, py);
    return does && (() => { busInfo?.close(); does!(); });
  };
  /** The side to look from: open country far below, and not much of a turn. A cliff shows its face there, and a fall its whole drop. */
  const facing = (x: number, z: number, distance: number) => {
    const at = new THREE.Vector3(x, city.ground(x, z) + 12, z), eye = new THREE.Vector3();
    let best = goal.angle, score = Infinity;
    for (let i = -8; i < 8; i++) {
      const angle = goal.angle + (i * Math.PI) / 8;
      let low = 0, hidden = 0;
      for (let k = 1; k <= 8; k++) { const d = (distance * k) / 8, up = city.ground(x + Math.sin(angle) * d, z + Math.cos(angle) * d); low += up / 8; eye.set(0, at.y + d * 0.2, 0); if (up > eye.y) hidden++; }
      const s = low + hidden * 400 + Math.abs(i) * 5;
      if (s < score) [best, score] = [angle, s];
    }
    return best;
  };
  /** The nearest direction that shows a landmark, turning and climbing only as far as the buildings around it ask for. */
  const clearView = (mine: Solid[], c: THREE.Vector3, distance: number, /** Looks from about level with it, starting from this direction. */ from?: number) => {
    // Only what stands between the landmark and the farthest place to look from can hide it.
    const nearby = new THREE.Box3().setFromCenterAndSize(c, new THREE.Vector3(distance * 2, 4000, distance * 2)), all = [...solids(), ...(streaming ? mapWalls() : walls())].filter((o) => o.box.intersectsBox(nearby)), spots = [...mine].sort((a, b) => b.high - a.high).slice(0, 5).flatMap((o) => { const m = o.box.getCenter(new THREE.Vector3()); return [0.3, 0.6, 0.95].map((k) => new THREE.Vector3(m.x, o.low + (o.high - o.low) * k, m.z)); });
    const start = from ?? goal.angle, first = from === undefined ? Math.min(1, Math.max(0.25, goal.rise)) : 0.25, ids = new Set(mine.map((o) => o.id));
    let best = { angle: start, rise: first }, score = -Infinity;
    for (const rise of [first, 0.6, 0.95].filter((r, i) => !i || (r > first && from === undefined))) for (const turn of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6]) {
      const angle = start + (turn * Math.PI) / 6, across = Math.cos(rise) * distance, eye = new THREE.Vector3(c.x + Math.sin(angle) * across, c.y + Math.sin(rise) * distance, c.z + Math.cos(angle) * across);
      eye.y = Math.max(eye.y, city.ground(eye.x, eye.z) + 25);
      const seen = seenOf(eye, spots, all, ids, city.ground), s = seen - Math.abs(turn) * 0.04 - (rise - first) * 0.3;
      if (s > score) [best, score] = [{ angle, rise }, s];
      // Good enough from here, so nobody is turned around for nothing.
      if (!turn && seen >= 0.8) return best;
    }
    return best;
  };
  /** The buildings of a stop. They are looked for again until the map has them. */
  const parts = new Map<string, Solid[]>(), partsOf = (stop: Landmark) => { let mine = parts.get(stop.id); if (!mine?.length) parts.set(stop.id, (mine = parkSights[stop.id] ? [] : solids().filter((o) => o.id === stop.id || stop.also?.includes(o.id)))); return mine; };
  /** The height that clears every building along a line, with some room. */
  const clearOf = (x0: number, z0: number, x1: number, z1: number, least: number, skip: Solid[] = []) => {
    const way = new THREE.Box3(new THREE.Vector3(Math.min(x0, x1) - 15, -1e4, Math.min(z0, z1) - 15), new THREE.Vector3(Math.max(x0, x1) + 15, 1e4, Math.max(z0, z1) + 15)), long = Math.hypot(x1 - x0, z1 - z0) || 1;
    let clear = least;
    for (const o of [...solids(), ...(streaming ? mapWalls() : walls())]) {
      if (o.high + 15 <= clear || !o.box.intersectsBox(way) || skip.some((m) => m.id === o.id)) continue;
      for (let k = 0; k < 1; k += 15 / long) if (apart(o.ring, x0 + (x1 - x0) * k, -(z0 + (z1 - z0) * k)) < 12) { clear = o.high + 15; break; }
    }
    return clear;
  };
  /** Where a flight to a stop turns in: in the air, a little away, with a clear view of it. */
  const approach = (stop: Landmark) => {
    const s = parkSights[stop.id], spot = s?.at ?? stop.at;
    if (!spot) return null;
    const [x, y] = flat(spot), mine = partsOf(stop), box = mine.reduce((o, m) => o.union(m.box), new THREE.Box3()), c = mine.length ? box.getCenter(new THREE.Vector3()) : new THREE.Vector3(x / 2, city.ground(x / 2, -y / 2), -y / 2);
    const size = mine.length ? box.getSize(new THREE.Vector3()) : new THREE.Vector3(), far = s ? THERE[s.kind] * 2.2 : THERE.building + Math.hypot(size.x, size.z) / 2 + Math.max(230, size.y * 0.9);
    const came = person && Math.hypot(person.at.x - c.x, person.at.z - c.z) > 1 ? Math.atan2(person.at.x - c.x, person.at.z - c.z) : goal.angle;
    let angle = s ? facing(c.x, c.z, far) : clearView(mine, c, far, came).angle;
    // A spot where the next city's map takes over ends the flight, just like one past the end of this map.
    const past = (a: number) => { const x = c.x + Math.sin(a) * far, z = c.z + Math.cos(a) * far; return Math.max(west - x, x - east, -north - z, z + south) + (next?.keeps(x, z) ?? true ? 0 : 1e6); };
    if (past(angle) > 0) angle = [1, -1, 2, -2, 3].map((k) => angle + (k * Math.PI) / 3).reduce((a, b) => (past(b) < past(a) ? b : a), angle);
    const px = c.x + Math.sin(angle) * far, pz = c.z + Math.cos(angle) * far, top = mine.length ? box.max.y - size.y * 0.35 : c.y + (s?.kind === "peak" ? 60 : 40);
    // High enough to fly straight there, over whatever stands in between.
    return { x: px, z: pz, facing: angle, high: clearOf(px, pz, c.x, c.z, Math.max(top, city.ground(px, pz) + 60), mine), cx: c.x, cz: c.z, cy: c.y };
  };
  /** How many meters someone roaming still has to go until a stop counts, below 0 once it does. */
  const shortOf = (stop: Landmark, p: THREE.Vector3) => {
    const s = parkSights[stop.id], spot = s?.at ?? stop.at, mine = partsOf(stop);
    if (mine.length) return p.y < Math.max(...mine.map((o) => o.high)) + 300 ? Math.min(...mine.map((o) => apart(o.ring, p.x, -p.z))) - THERE.building : Infinity;
    if (!spot) return Infinity;
    const [x, y] = flat(spot);
    return Math.hypot(x / 2 - p.x, -y / 2 - p.z, city.ground(x / 2, -y / 2) - p.y) - (s ? THERE[s.kind] : THERE.building * 2);
  };
  /** The stop that someone is being flown to. Others on the way don't count. */
  let bound: Landmark | null = null;
  /** Where someone was last looked for, and where they were before they set off. */
  let steps: { who: unknown; at: THREE.Vector3; from: THREE.Vector3; off: boolean } | null = null;
  let lit: Tag | null = null;
  /** Shows a sight's name as chosen, or none. */
  const light = (t: Tag | null) => {
    if (lit) Object.assign(lit.node.style, { background: wild, color: "#fff" });
    lit = t;
    if (lit) Object.assign(lit.node.style, { background: "#ffffff", color: "#102638" });
  };
  let chosen: Tag | null = null, wanted: string | null = null, wantedTapped = false;
  /** `tapped` says that someone clicked it on the map. It stays true when a slow part of the map delays the answer. */
  const select = (b: string | null, fly = false, tapped = false) => {
    if (gone()) return;
    // The card of a bus closes, and the view no longer stays with it. Whoever rides along gets off only if the view flies to the building.
    if (b) { busInfo?.close(); if (!aboard || fly) ride = null; }
    for (const [layer, tell] of [[fields, onField], [turbines, onTurbine], [power, onPylon], [solar, onSolar], [streets, onStreet], [trails, onTrail], [rounds, onRound], [charging, onCharging], [road, onRoad], [overlay, onArea], [flood, onFlood], [wash, onWash], [pillars, onPillar], [planes, onPlane], [streams, onStream], [fauna, tellAnimal], [roofPaint, onRoof]] as const) if (layer && layer.chosen !== null) { layer.choose(null); tell?.(null); }
    roadPick = null;
    wanted = b;
    wantedTapped = tapped;
    const named = b ? tags.find((t) => t.sight === b) ?? null : null;
    light(named);
    if (selectionFailed) { selectionFailed = null; reportError(); }
    if (b && !named && !factsHere) {
      const request = ++selectRequest;
      void factsLoaded().then(() => { if (!gone() && wanted === b && selectRequest === request) select(b, fly, tapped); });
      return;
    }
    if (b && !named && buildingStream && !solids().some((s) => s.id === b)) {
      if (person || enteringStreet || vehicle) {
        // Someone who roams keeps only the squares around them. A pin farther off still opens its page.
        const at = person && tapped ? marks.find((m) => m.id === b)?.at : undefined;
        if (at) onPick?.({ type: "building", id: b, known: howKnown(b, facts, edits), facts: facts[b] ?? {}, edit: edits.buildings[b], at }, { tapped });
        return;
      }
      const request = ++selectRequest;
      void complete().then(() => {
        if (selectRequest === request && wanted === b) select(b, fly, tapped);
      }, () => {
        if (!gone() && selectRequest === request && wanted === b) { selectionFailed = b; reportError(); }
      });
      return;
    }
    selectRequest++;
    // Its square is still on the way.
    if (b && !named && coming?.busy() && !solids().some((s) => s.id === b)) return void coming.whole.then(() => { if (wanted === b && !gone()) select(b, fly, tapped); });
    if (chosen) { untag(chosen); chosen = null; }
    const mine = b ? solids().filter((s) => s.id === b) : [];
    // The blocks of a bridge are only for clicking. Lit up, they would hide the bridge itself, so its name shows alone.
    const lit = mine.filter((s) => !s.open);
    glow.visible = lit.length > 0;
    edge.visible = glow.visible;
    glow.geometry.dispose();
    edge.geometry.dispose();
    if (b && mine.length) {
      glow.geometry = shell(lit);
      edge.geometry = new THREE.EdgesGeometry(glow.geometry, 30);
      chosenAt = performance.now();
      const all = mine.reduce((o, s) => o.union(s.box), new THREE.Box3()), c = all.getCenter(new THREE.Vector3()), name = edits.buildings[b]?.name ?? facts[b]?.name;
      if (name) chosen = tagAt(name, new THREE.Vector3(c.x, all.max.y + 6, c.z), "#ffffff");
      // Someone who looks at a house from close by already sees what they tapped.
      if (fly && !(closest && tapped && goal.distance < NEAREST)) {
        const kept = tapped ? framed : null;
        flyTo({ x: c.x, z: c.z, distance: Math.min(closest ? Math.max(NEAREST, goal.distance) : goal.distance, Math.max(150, all.getSize(new THREE.Vector3()).length() * 2)) });
        framed ??= kept;
      }
      const lat = place.center[0] - c.z / 111320, lon = place.center[1] + c.x / (111320 * Math.cos((place.center[0] * Math.PI) / 180));
      onPick?.({ type: "building", id: b, known: howKnown(b, facts, edits), facts: facts[b] ?? {}, edit: edits.buildings[b], at: [Math.round(lat * 1e6) / 1e6, Math.round(lon * 1e6) / 1e6], tall: all.max.y - all.min.y }, { tapped });
    } else if (b && named) {
      const s = parkSights[b], spot = s.kind === "camp" || s.kind === "icefall", distance = s.kind === "peak" ? 2500 : spot ? 3200 : Math.min(2600, Math.max(900, (s.height ?? 0) * 3.2));
      const { x, y, z } = named.at, angle = facing(x, z, distance), drop = s.height ? s.height * 0.35 : 220;
      // Some summits stand far back from the edge, so the view settles on the face below.
      let back = 0;
      if (!spot) for (let d = 40; d <= 900 && !back; d += 40) if (city.ground(x + Math.sin(angle) * d, z + Math.cos(angle) * d) < y - drop) back = d;
      if (fly) flyTo({ x: x + Math.sin(angle) * back, z: z + Math.cos(angle) * back, distance, angle, rise: s.kind === "peak" ? 0.08 : spot ? 0.4 : 0.16 });
      onPick?.({ type: "sight", id: b, sight: s }, { tapped });
    } else onPick?.(null, { tapped });
    wake();
  };
  /** Lets go of whatever has a card right now, on the way to something else. A ride goes on until the view moves elsewhere. */
  const letGo = () => { busInfo?.close(); if (!aboard) ride = null; select(null); };
  /** What a click on something does: a stop of the tour can start a flight there, and anything else opens its page. */
  const choose = (id: string | null) => { const stop = id && marks.find((m) => m.id === id || m.also?.includes(id)); if (!stop || !onStop?.(stop)) select(id, !person && !follows && !aboard, true); };
  let marks: Landmark[] = [], seenMarks = new Set<string>(), aimed: string | null = null, /** How far over the ground the pins of a page's own spots stand, or null for a tour. */ own: number | null = null;
  const pins = new Map<string, Tag>();
  /** A round sign with a white edge. The map itself hears the tap on it, so a drag that starts there still moves the map. */
  const PILL = { pointerEvents: "none", borderRadius: "999px", minHeight: "0", border: "2px solid #fff", boxSizing: "content-box" };
  /** Puts a pin over each stop of the tour. A peak or a waterfall already has its name on the map, so its number joins that. */
  const pinTour = () => {
    marks.forEach((m, i) => {
      let tag = pins.get(m.id);
      const s = parkSights[m.id], said = `${i + 1}. ${m.name}`;
      if (!tag) {
        const where = s?.at ?? m.at;
        if (!where) return;
        const [x, y] = flat(where);
        tag = tagAt("", new THREE.Vector3(x / 2, city.ground(x / 2, -y / 2) + (own ?? (s ? 12 : 40)), -y / 2), "", () => choose(m.id));
        tag.pin = m.id;
        Object.assign(tag.node.style, PILL, { padding: "0", minWidth: "30px", height: "30px", font: "700 15px/30px system-ui,sans-serif", textAlign: "center" });
        pins.set(m.id, tag);
      }
      const mine = s || own !== null ? [] : solids().filter((o) => o.id === m.id);
      // A bridge's towers stand far from its middle, so only the part under the pin counts.
      const here = mine.filter((o) => holds(o.ring, tag!.at.x, -tag!.at.z)), under = m.shape && here.length ? here : mine;
      if (mine.length) {
        const top = mine.reduce((a, o) => (o.high > a.high ? o : a)), low = Math.min(...mine.map((o) => o.low));
        // A tower at one side of its block, such as Sydney Tower, carries the pin itself.
        if (!m.shape && top.high - low > 1.25 * (Math.max(low, ...here.map((o) => o.high)) - low)) top.box.getCenter(tag.at);
        tag.at.y = Math.max(...under.map((o) => o.high)) + 10;
      }
      const seen = seenMarks.has(m.id), near = Boolean(s) || aimed === m.id;
      const says = near ? `${seen ? "✓" : i + 1} ${m.name}` : seen ? "✓" : String(i + 1);
      // Measuring a tag again takes time, and a page's list has dozens of them.
      if (tag.node.textContent !== says) { tag.node.textContent = says; tag.wide = undefined; }
      tag.node.setAttribute("aria-label", seen ? `${said} ✓` : said);
      Object.assign(tag.node.style, { background: seen ? "#1d6b4c" : "#f3c56b", color: seen ? "#fff" : "#102638", padding: near ? "0 10px" : "0" });
      // The stop someone is on the way to asks to be clicked: its ring grows and fades, or stays still for people who prefer less motion.
      const calls = aimed === m.id && own === null;
      if (calls === Boolean(tag.ring)) return;
      tag.ring?.cancel();
      tag.ring = calls ? tag.node.animate(still ? [{ boxShadow: "0 0 0 5px rgba(243,197,107,.75)" }, { boxShadow: "0 0 0 5px rgba(243,197,107,.75)" }] : [{ boxShadow: "0 0 0 0 rgba(243,197,107,.95)" }, { boxShadow: "0 0 0 20px rgba(243,197,107,0)" }], { duration: 1300, iterations: Infinity, easing: "ease-out" }) : undefined;
    });
  };
  const businessTags = new Map<Business, Tag>();
  const nameBusinesses = () => {
    const all = edits.businesses.some((b) => b.building) ? solids() : [];
    for (const b of edits.businesses) {
      const [x, y] = flat(b.at), host = b.building ? all.filter((s) => s.id === b.building) : [], ground = city.ground(x / 2, -y / 2);
      const high = host.length ? Math.min(ground + 14, Math.max(...host.map((s) => s.high)) + 3) : ground + 6;
      const tag = businessTags.get(b);
      if (tag) tag.at.y = high;
      else businessTags.set(b, tagAt(b.name, new THREE.Vector3(x / 2, high, -y / 2), "#ffffff", () => {
        wanted = selectionFailed = null;
        reportError();
        onPick?.({ type: "business", business: b }, { tapped: true });
      }));
    }
  };

  const limit = () => {
    goal.rise = Math.min(1.45, Math.max(0.07, goal.rise));
    goal.distance = Math.min(widest, Math.max(closest ? 0.5 : nearest, goal.distance));
    const x = Math.min(east, Math.max(west, goal.x)), z = Math.min(-south, Math.max(-north, goal.z));
    // Where another city goes on, so does the view.
    if (next?.covers(goal.x, goal.z)) return stayOut();
    const [to] = [[x, z] as [number, number], ...(next?.clamp(goal.x, goal.z) ?? [])].sort((a, b) => Math.hypot(a[0] - goal.x, a[1] - goal.z) - Math.hypot(b[0] - goal.x, b[1] - goal.z));
    [goal.x, goal.z] = to;
    stayOut();
  };
  /** Tells the page when the middle of the view is in another city, a little past the border so it doesn't change back and forth. */
  let over: Neighbor | null = null;
  const PAST = 100;
  const edgeOf = () => {
    if (!next || !onEdge || person || vehicle || enteringStreet) return;
    const here = next.owner(goal.x, goal.z);
    if ((here?.id ?? null) === (over?.id ?? null)) return;
    if (here && [[PAST, 0], [-PAST, 0], [0, PAST], [0, -PAST]].some(([a, b]) => next.owner(goal.x + a, goal.z + b)?.id !== here.id)) return;
    over = here;
    onEdge(here);
  };
  let width = 1, height = 1, frame = 0, before = 0, visible = true;
  /** Someone wears a headset. It has its own pictures and its own clock, so the page's wait until `worn` ends. */
  let headset: Awaited<ReturnType<typeof wear>> | null = null, worn: XRSession | null = null;
  /** How many pixels a photo has for one of the page's, while one is drawn, or 0. */
  let sharp = 0;
  /** How many pixels are drawn for one of the page's. */
  const dense = () => sharp || renderer.getPixelRatio();
  const measure = () => { city.fine.value = dense() / renderer.getPixelRatio(); city.scale.value = (height * dense()) / (2 * Math.tan((camera.fov * Math.PI) / 360)); };
  const lens = () => {
    camera.fov = inside() && !(outlook && "id" in outlook) ? (camera.aspect < 0.8 ? 68 : 55) : fovFor(width, height);
    if (inside()) camera.clearViewOffset(); else camera.setViewOffset(width, height, 0, -height * 0.1, width, height);
  };
  const resize = () => {
    if (worn) return;
    width = Math.max(1, box.clientWidth);
    height = Math.max(1, box.clientHeight);
    const ratio = Math.min(devicePixelRatio, sharpest), now = renderer.getSize(new THREE.Vector2());
    // Setting a size empties the canvas, even the same one, and most who call this only want another lens.
    if (ratio !== renderer.getPixelRatio()) renderer.setPixelRatio(ratio);
    if (now.x !== width || now.y !== height) renderer.setSize(width, height, false);
    camera.aspect = width / height;
    if (place.bounds) widest = longest * Math.min(1.8, Math.max(1.4, 0.95 / camera.aspect));
    lens();
    measure();
  };
  /** The ground's height around a spot, averaged so the view glides over hills instead of bouncing. */
  const level = (x: number, z: number, wide = 1) => [[0, 0], [250, 0], [-250, 0], [0, 250], [0, -250], [180, 180], [-180, 180], [180, -180], [-180, -180]].reduce((sum, [a, b]) => sum + groundAt(x + a * wide, z + b * wide), 0) / 9;
  /** How far above the ground the view looks. It changes gently after someone comes in from another city. */
  let aloft = initialPose?.lift ?? up;
  /** Someone was shown a landmark, so the view looks at that instead, until they move farther out. */
  let framed: { aloft: number; distance: number } | null = initialPose?.lift === undefined ? null : { aloft, distance: startAt.distance };
  /** Between mountains, someone who comes close looks at the spot itself, not at the peaks above it or the slope behind. */
  const nearOf = (distance: number) => (park ? Math.min(1, distance / home.distance) : 1);
  const stanceOf = ({ x, z, angle, rise, distance }: typeof goal, height?: number, lift = up): Stance => { const near = nearOf(distance); return { x, y: height ?? lift * near + level(x, z, near), z, angle, rise, distance }; };
  /** Where the view is going, with the height it looks at. */
  const stance = () => stanceOf(goal, focusHeight, framed?.aloft);
  const goTo = ({ x, y, z, angle, rise, distance }: Stance) => {
    const near = nearOf(distance);
    Object.assign(goal, { x, z, angle, rise, distance });
    focusHeight = undefined;
    framed = { aloft: (y - level(x, z, near)) / near, distance };
  };
  /** Flies on to somewhere else. What people looked at from close by no longer says how high to look. */
  const flyTo = (to: Partial<typeof goal>) => { if (closest) framed = null; Object.assign(goal, to); };
  /** How far to the side of what it looks at a camera is. */
  const across = ({ rise, distance }: Pick<Stance, "rise" | "distance">) => Math.cos(rise) * distance;
  /** How high the camera stays over the ground. A page that shows something as small as a charging station may come lower. */
  const lowest = (v: Pick<Stance, "rise" | "distance">) => (closest ? Math.min(25, Math.max(0.5, across(v) * 0.12)) : nearest < 40 ? nearest * 0.2 : 25);
  const lifted = (v: Stance, high: number) => { const eye = eyeAt(v); return raised(v, groundAt(eye.x, eye.z) + high); };
  /** Someone who is close can turn and drag the view anywhere, but never into the ground or into a house. */
  const stayOut = () => {
    if (!closest || person || vehicle) return;
    const now = stance(), v = lifted(now, lowest(now)), near = v.distance < NEAREST && !bare() ? wallsNear(v.x, v.z) : [];
    const free = (u: Stance) => { const eye = eyeAt(u); return !near.some((s) => !s.open && eye.y > s.low && eye.y < topOf(s) && holds(s.ring, eye.x, -eye.z)); };
    // Over a low roof it is enough to look down more steeply. Over a tall house the camera also has to be farther away.
    const ways = function* () { for (const by of [1, 1.5, 2.2, 3.3, 5, 7.5, 11]) for (let rise = v.rise; rise < Math.max(1.25, v.rise + 0.01); rise += 0.05) yield { ...v, rise, distance: v.distance * by }; };
    let to = v;
    for (const way of ways()) if (free(way)) { to = way; break; }
    goal.rise = to.rise; goal.distance = to.distance;
  };
  /** Puts a camera where a view of the map has its eye, and `at` where it looks. */
  const point = (eye: THREE.PerspectiveCamera, view: View, at: THREE.Vector3) => {
    const near = nearOf(view.distance);
    at.set(view.x, focusHeight ?? aloft * near + level(view.x, view.z, near), view.z);
    eye.position.copy(eyeAt({ ...view, y: at.y }));
    // Never inside a hill.
    eye.position.y = Math.max(eye.position.y, groundAt(eye.position.x, eye.position.z) + lowest(view));
    eye.lookAt(at);
    eye.updateMatrixWorld();
  };
  const aim = () => {
    point(camera, cam, look);
    // Something as small as a charging station can fill the view, and nothing in front of it may be cut off.
    camera.near = Math.max(Math.min(4, Math.max(0.5, cam.distance * 0.2)), cam.distance / 60);
    camera.updateProjectionMatrix();
  };
  const heading = aheadOf(), later = new THREE.PerspectiveCamera();
  /** The camera in a moment, while the view of the map moves. Null once it stands, and for whoever doesn't look at the map from above. */
  const soon = () => {
    const to = inside() || shaft?.inside ? null : heading.view(cam, goal);
    if (to) point(later.copy(camera, false), to, new THREE.Vector3());
    return to && later;
  };
  const chase = (ride: VehicleFrame) => {
    camera.position.set(...ride.eye);
    camera.near = 0.3;
    camera.updateProjectionMatrix();
    camera.lookAt(look.set(...ride.look));
    camera.updateMatrixWorld();
    city.far.value = (air || 3200) * city.sight();
    city.follow(camera.position, look, 60);
  };
  const foot = new THREE.Vector3();
  /** From how far away the map would show as much as someone sees from so many meters over the ground. */
  const sightFrom = (over: number) => Math.min(4000, Math.max(100, (over * OUTLOOK) / OVER));
  /** Looks where the phone points. */
  const peer = ({ eye, over, turn }: Phone, by: number) => {
    const { y } = camera.position, far = sightFrom(over);
    camera.position.lerp(eye, by);
    // Up and down goes more slowly, like in a lift.
    camera.position.y = y + (eye.y - y) * (1 - (1 - by) ** 0.4);
    camera.quaternion.slerp(turn, by);
    camera.near = 0.5;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    camera.getWorldDirection(look).setY(0).normalize().multiplyScalar(OUTLOOK).add(camera.position);
    look.y = groundAt(look.x, look.z);
    city.far.value = Math.max(hazeAt(Math.max(OUTLOOK, far)), air) * city.sight();
    // Turning on the spot shouldn't load the ground of a whole circle, so it is sharp below the eye.
    city.follow(camera.position, foot.set(camera.position.x, groundAt(camera.position.x, camera.position.z), camera.position.z), far);
  };
  /** Keep the city in view even after the aircraft passes it. Turning only moves the eye's direction. */
  const windowSeat = (seat: Cabin) => {
    const eye = camera.position;
    if (!planes?.eye(seat.id, eye)) return;
    look.set(0, groundAt(0, 0), 0);
    const distance = eye.distanceTo(look), { turn, pitch } = seatOf(eye, look, seat.yaw, seat.pitch);
    seat.over = eye.y - look.y;
    seat.pitch = pitch;
    camera.quaternion.copy(turn);
    camera.near = Math.max(1, distance / 1000);
    camera.far = Math.max(60_000, distance + 25_000);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    city.far.value = Math.max(air, distance * 1.65, 16_000);
    city.follow(camera.position, look, distance);
  };
  /** What of the page lies over the map, in pixels. */
  const coverBoxes = () => covers.map((c) => ({ left: (c.left + 1) / 2 * width, right: (c.right + 1) / 2 * width, top: (1 - c.top) / 2 * height, bottom: (1 - c.bottom) / 2 * height }));
  /** The spot nearest to this one where a tag of this width can be read as a whole. It moves down from under a bar at the top, such as a search, up from the edge of a sheet at the bottom, and beside anything else at its height. */
  const clearSpot = (x: number, y: number, wide: number, tall: number): [x: number, y: number] => {
    const GAP = 8, half = wide / 2 + GAP;
    const over = coverBoxes(), bar = (c: typeof over[number]) => c.bottom < height / 2 && c.right - c.left > c.bottom - c.top;
    const aside = (at: number) => {
      let from = half, to = width - half;
      for (const c of over) if (!bar(c) && at > c.top && at - tall < c.bottom) { if (c.left > width / 2) to = Math.min(to, c.left - half); else if (c.right < width / 2) from = Math.max(from, c.right + half); }
      return Math.min(to, Math.max(from, x));
    };
    // Bars can lie below each other, so the upper one comes first.
    let at = y;
    for (const c of over.filter(bar).sort((a, b) => a.top - b.top)) if (Math.abs(aside(at) - (c.left + c.right) / 2) < half + (c.right - c.left) / 2 && at > c.top - GAP && at - tall < c.bottom + GAP) at = c.bottom + GAP + tall;
    for (const c of over) if (c.top > height / 2 && c.left < width / 2 && c.right > width / 2 && at > c.top - GAP && at - tall < c.top) at = c.top - GAP;
    // Two tags away from its place it would name something else, so it doesn't show at all.
    return [aside(at), at - y > 2 * tall ? 0 : at];
  };
  const hideTags = () => { for (const t of tags) t.node.style.visibility = "hidden"; for (const { line } of meters.values()) line.style.visibility = "hidden"; };
  /** The sign that the mouse or the keyboard is on. */
  let pointedAt: Tag | null = null;
  const pointAt = (tag: Tag | null) => {
    if (view.title !== (tag?.tip ?? "")) view.title = tag?.tip ?? "";
    if (tag === pointedAt) return;
    pointedAt = tag; nudge();
  };
  /** Gives a sign its words, or only its icon in a round mark with an arrow. `open` says how far it has grown to say all that it can, from 0 to 1, and `wide` how wide it is on the way there: its edge uncovers the rest, and takes along the mark that says that there is more, which fades. */
  const worded = ({ node, says, more, hint, arrow }: { node: HTMLElement; says: HTMLElement; more: HTMLElement; hint: HTMLElement; arrow: HTMLElement }, on: boolean, open = 0, wide = 0) => {
    const moves = open > 0 && open < 1;
    says.style.display = on ? "" : "none"; arrow.style.display = on ? "none" : "";
    Object.assign(more.style, { display: on && open ? "flex" : "none", opacity: moves ? `${Math.max(0, open * 1.4 - 0.4)}` : "" });
    Object.assign(hint.style, { display: on && open < 1 && more.firstChild ? "" : "none", opacity: moves ? `${Math.max(0, 1 - open * 3)}` : "", position: moves ? "absolute" : "", right: moves ? "11px" : "" });
    Object.assign(node.style, on ? { width: moves ? `${wide - 23}px` : "", padding: "0 11px 0 8px" } : { width: `${MARK - 4}px`, padding: "0" }, { overflow: moves ? "hidden" : "visible", justifyContent: moves ? "flex-start" : "center" });
  };
  /** Puts up the signs of `readings`, so that all of them show from any height: beside each other where their places lie close together, and as a round mark at the edge while a place is out of the picture. Beside a sensor, all others wait at the edge, so that none covers what is written there. */
  const placeMeters = (used: [x: number, y: number, wide: number, tall: number][], dt: number) => {
    if (!meters.size) return;
    const list = [...meters.values()], ids = [...meters.keys()], told = pillars?.chosen, v = new THREE.Vector3(), away = Boolean(olden?.year) || inside(), beside = list.map((m) => camera.position.distanceTo(m.at) < BESIDE), one = beside.includes(true);
    const seen = away ? [] : list.map((m, i) => {
      // One with its icon alone keeps the width that it had with its words.
      if (m.wide === undefined) { m.dressed = undefined; worded(m, true); m.wide = m.node.getBoundingClientRect().width; m.long = undefined; if (m.more.firstChild) { worded(m, true, 1); m.long = m.node.getBoundingClientRect().width; } }
      const wide = m.wide, { x, y, z } = v.copy(m.at).applyMatrix4(camera.matrixWorldInverse);
      if (z < 0) { v.applyMatrix4(camera.projectionMatrix); return { x: (v.x * 0.5 + 0.5) * width, y: (-v.y * 0.5 + 0.5) * height, wide, tall: MARK, aside: one && !beside[i] }; }
      const far = (width + height) / Math.max(1e-6, Math.hypot(x, y)); return { x: width / 2 + x * far, y: height / 2 - y * far, wide, tall: MARK };
    });
    const room = { left: 8, right: width - 8, top: 8, bottom: height - 8 }, panels = coverBoxes(), puts = spread(seen, room, [...panels, ...used.map(([x, y, w, h]) => ({ left: x - w / 2, right: x + w / 2, top: y - h, bottom: y }))]);
    // The arrow of the wind turns with the map. The right side of the picture is always level, also straight from above.
    const facing = (Math.atan2(camera.matrixWorld.elements[2], camera.matrixWorld.elements[0]) * 180) / Math.PI;
    for (const [i, m] of list.entries()) {
      // Whoever stands right beside a sensor needs no mark for it, and no sign above a device that says the same.
      const { node, line, arrow, last } = m, put = puts[i];
      if (!put || (beside[i] && (put.small || told === ids[i]))) { node.style.visibility = line.style.visibility = "hidden"; m.last = undefined; m.open = 0; continue; }
      const { small, turn } = put, { x: toX, y: toY, wide } = seen[i], tells = m === pointedAt && !small && Boolean(m.long), fromX = small ? put.x : put.x - toX, fromY = small ? put.y : put.y - toY;
      // It grows softly, and shrinks the same way.
      const goal = Number(tells), step = dt / GROWS, open = m.open = small || !m.long ? 0 : still ? goal : tells ? Math.min(1, (m.open ?? 0) + step) : Math.max(0, (m.open ?? 0) - step), grown = open * open * (3 - 2 * open);
      // It moves along with the map at once. Only where it has to make room, or turns into a round mark and back, it glides.
      const jumps = last && !still && (last.small !== small || Math.hypot(last.fromX - fromX, last.fromY - fromY) > JUMP), stays = Math.exp(-dt * 14);
      const slipX = (jumps ? last.x - put.x : last?.slipX ?? 0) * stays, slipY = (jumps ? last.y - put.y : last?.slipY ?? 0) * stays, at = put.x + slipX, y = put.y + slipY, x = grown ? at + (widened({ x: at, y, wide, tall: MARK }, m.long!, room, panels) - at) * grown : at, long = small ? 0 : Math.hypot(toX - x, toY - y);
      m.last = { x: at, y, fromX, fromY, small, slipX, slipY };
      node.style.visibility = "visible"; line.style.visibility = long > 3 ? "visible" : "hidden";
      // Most of the time nothing about it changes from one picture to the next.
      if (m.dressed !== `${small} ${grown}`) { m.dressed = `${small} ${grown}`; worded(m, !small, grown, wide + ((m.long ?? wide) - wide) * grown); node.style.zIndex = grown ? "1" : ""; m.tip = small ? node.getAttribute("aria-label") ?? "" : undefined; }
      for (const [icon, to] of m.turns) (icon as SVGElement).style.transform = `rotate(${to - facing}deg)`;
      if (small) arrow.style.transform = `rotate(${turn}deg) translateY(-22px)`;
      node.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
      used.push([put.x, put.y, small ? MARK : wide, MARK]);
      // It begins in the middle of the sign, which covers that end.
      if (long > 3) { const midY = y - MARK / 2; Object.assign(line.style, { width: `${Math.hypot(toX - x, toY - midY)}px`, transform: `translate(${x}px, ${midY}px) rotate(${Math.atan2(toY - midY, toX - x)}rad)` }); }
    }
  };
  const placeTags = (dt: number) => {
    let named = 0, metered = false;
    // A chosen building shows its name where its pin was.
    const hidden = chosen || lit ? wanted : null;
    const v = new THREE.Vector3(), used: [x: number, y: number, wide: number, tall: number][] = [], /** What is in front of the camera but farther away than it draws has less than this, and what is behind it more. */ behind = (camera.far + camera.near) / (camera.far - camera.near);
    for (const t of [...tags].sort((a, b) => Number(b === chosen || b === lit) - Number(a === chosen || a === lit) || Number(b.pin === aimed && Boolean(aimed)) - Number(a.pin === aimed && Boolean(aimed)) || Number(Boolean(b.pin)) - Number(Boolean(a.pin)) || (b.fame ?? 99) - (a.fame ?? 99))) {
      // After what people chose and the stops of a tour, and before all names.
      if (!metered && t !== chosen && t !== lit && t.pin === undefined) { metered = true; placeMeters(used, dt); }
      if (t.fame === METER) continue;
      // The names of villages are there all the time, but nobody sees them from close by. Asking how wide they are would make the browser lay out the page.
      if (t.beyond && (inside() || cam.distance <= t.beyond)) { t.node.style.visibility = "hidden"; continue; }
      v.copy(t.at).project(camera);
      const across = (v.x * 0.5 + 0.5) * width, above = (-v.y * 0.5 + 0.5) * height, w = (t.wide ||= t.node.offsetWidth), h = t.whole ? (t.tall ||= t.node.offsetHeight) + 6 : 34;
      // From the street, or beside a tower, the top is out of view, so the pin of a tour waits at the edge, below the buttons and the small map.
      const waits = t.pin && own === null, out = across <= 0 || across >= width, [clearX, clearY] = t.whole && !out ? clearSpot(across, above, w, h + 10) : [across, above];
      const x = waits && !out ? Math.min(width - w / 2 - 8, Math.max(w / 2 + 8, across)) : clearX, y = waits ? Math.max(above, !person ? 80 : width < 1024 ? 240 : 150) : clearY;
      const show = !(t.pin && t.pin === hidden) && !(olden?.year && t !== chosen && t !== lit) && !(t.sight && pins.has(t.sight) && t !== lit) && v.z < (t.from ? behind : 1) && x > 0 && x < width && y > 30 && y < height && (t === chosen || t === lit || t.pin !== undefined || (t.from ? camera.position.distanceTo(t.at) < t.from : t.beyond ? true : cam.distance < 1400)) && !used.some(([a, b, c, d]) => Math.abs(a - x) < (c + w) / 2 + 6 && b - d < y && y - h < b) && (!t.from || t === lit || (named < (width < 640 ? 4 : 8) && inView(t.at, t.low)));
      t.node.style.visibility = show ? "visible" : "hidden";
      if (!show) continue;
      if (t.from) named++;
      used.push([x, y, w, h]);
      t.node.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    }
  };
  let coming: ReturnType<typeof bringIn> | null = null, person: Awaited<ReturnType<typeof explorer>> | null = null, shops: Promise<ShopFile | null> | null = null, bumps: Promise<import("./explore/bumps.ts").BumpsFile | null> | null = null;
  // Landmarks with a detailed version show it when the view comes close.
  let close: ReturnType<typeof import("./near.ts").nearby> | null = null;
  const sights: import("./near.ts").Spot[] = [];
  let looking = false, closeEpoch = 0;
  /** Whoever asks for walls gets them anew. */
  const wallsChanged = () => { every = null; collisionSquares = []; heldVersion++; if (!streaming) person?.resurface(walls()); };
  const rewall = (rows: Rows) => {
    for (const square of [...here, ...held.values()]) if (square.rows === rows) square.walls = undefined;
    wallsChanged();
    wake();
  };
  const closeUp = (rows?: Rows) => {
    for (const [index, m] of rows?.m ?? []) {
      if (!m.near || !m.name) continue;
      const box = new THREE.Box3(), sum = [0, 0, 0];
      for (let i = 0; i < m.corners.length; i += 3) { for (const j of [0, 1, 2]) sum[j] += m.corners[i + j]; box.expandByPoint(new THREE.Vector3(sum[0] / 10, sum[1] / 10, -sum[2] / 10)); }
      sights.push({ index, name: m.name, at: new THREE.Vector3(m.near[0] / 10, m.foot / 10, -m.near[1] / 10), box });
    }
    for (const [group, name, triangles] of rows?.x ?? []) {
      const plain = rows!.p.filter((p) => p[8] === group), box = new THREE.Box3();
      for (const p of plain) for (let i = 10; i < p.length; i += 2) { const x = (p[i] as number) / 2, z = -(p[i + 1] as number) / 2, y = city.ground(x, z); box.expandByPoint(new THREE.Vector3(x, y, z)); box.expandByPoint(new THREE.Vector3(x, y + p[0] / 2, z)); }
      const get = async (signal: AbortSignal) => {
        const parts = local ? (await local).details.get(name) : await fetch(`${files}/${within}/${name}.json`, { signal }).then((r) => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.json() as Promise<Part[]>; });
        if (!Array.isArray(parts) || !parts.length || !parts.every(part)) throw new Error(`${name} is invalid.`);
        // From now on people bump into the real walls, and stand on the real roofs. They change after the shape does.
        if (rows!.p.includes(plain[0])) { rows!.p = [...rows!.p.filter((p) => p[8] !== group), ...parts]; setTimeout(() => { if (!gone()) rewall(rows!); }, 0); }
        return parts;
      };
      sights.push({ index: group, name, at: box.getCenter(new THREE.Vector3()), box, sections: { get, triangles, known: rows!.k?.[name] ?? 0 } });
    }
    if (!sights.length || !opened || looking || gone()) return;
    looking = true;
    const epoch = closeEpoch;
    import("./near.ts").then(({ nearby }) => { if (!gone() && epoch === closeEpoch) { close = nearby(sights, `${files}/near`, city.closeUp, wake, new Set(city.closeUp.small && readsAstc(renderer) ? place.astc : [])); wake(); } }, () => {});
  };
  const dropCloseUp = (rows: Rows) => {
    const before = sights.length;
    for (const index of [...(rows.m ?? []).filter(([, model]) => model.near).map(([i]) => i), ...(rows.x ?? []).map(([group]) => group)]) {
      const at = sights.findIndex((s) => s.index === index);
      if (at >= 0) sights.splice(at, 1);
    }
    if (sights.length === before) return;
    // The detailed landmark loader follows resident squares.
    closeEpoch++;
    close?.dispose();
    close = null;
    looking = false;
    closeUp();
  };
  /** Runs `show`, which draws the city, or the land of another year, with the hole of the shaft in it. */
  const inYear = (show: () => void) => { const all = shaft ? () => shaft!.draw(show, sharp > 0) : show; if (olden && !shaft?.within) olden.draw(all); else all(); };
  /** Draws the city as the camera sees it right now, or the land of another year. */
  const paint = () => inYear(() => (next ? next.render(city.scene, camera, look, person || vehicle?.frame ? 60 : outlook ? sightFrom(outlook.over) : cam.distance, city.far.value, city.scale.value) : renderer.render(city.scene, camera)));
  /** The same on the screen, with the glow of its lights. */
  const present = () => { paint(); if (!shaft?.within) city.finish(renderer); };
  /** Moves everything on and draws it. `picture` does the last part for a photo, which needs more than one. */
  const draw = (now: number, picture = present) => {
    frame = 0;
    const elapsed = now - before, dt = Math.max(0, Math.min(0.05, elapsed / 1000 || 0)), follow = still ? 1 : Math.min(1, dt * 9);
    // What moves by itself, such as cars, clouds and rotors. The camera, and whatever fades in or out, goes on while someone holds the city still.
    const flow = still || paused ? 0 : dt;
    before = now;
    // The camera of the shaft has another lens.
    if (shaft) lens();
    if (mark) {
      // Someone who looks out from right above it would see nothing but its beam.
      mark.step(dt, outlook ? outlook.over : cam.distance);
      // Fingers on the map hold it still.
      if (follows && !person && !fingers.size) Object.assign(goal, { x: mark.now.x, z: mark.now.z }, mark.now.facing !== null && { angle: goal.angle + swing(goal.angle, -mark.now.facing) });
    }
    if (aboard && (person || ride !== aboard)) aboard.getOff(false);
    if (person || steered()) ride = null;
    const seat = ride?.at(flow);
    if (aboard && !seat) aboard.getOff(true);
    // Once they are far away or some time has gone by, nobody sees that it goes back to the real time.
    const its = left?.boarded.seat();
    if (left && (!its || (left.rest -= dt) <= 0 || (left.off && Math.hypot(its.x - cam.x, its.z - cam.z) > 3000))) { left.boarded.leave(); left = null; }
    if (seat) {
      // The view goes as fast as what someone rides in, so that stays where it is in the picture.
      const dx = seat.x - goal.x, dz = seat.z - goal.z;
      if (aboard && Math.hypot(dx, dz) < 40) { cam.x += dx; cam.z += dz; }
      Object.assign(goal, { x: seat.x, z: seat.z });
      // The view stays behind a cart around every corner, and whoever turns it keeps the side that they chose.
      if (seat.turn !== undefined) { goal.angle -= swing(ride!.way ?? seat.turn, seat.turn); ride!.way = seat.turn; }
    }
    for (const k of ["angle", "rise", "distance", "x", "z"] as const) cam[k] += (goal[k] - cam[k]) * follow;
    heading.step(goal, now / 1000);
    if (!closest && framed && goal.distance > framed.distance * 1.4) framed = null;
    // On a hill the spot of the person with the phone is higher or lower than the ground around it, and it should stay in the middle.
    const over = follows && mark ? mark.now : ride && (closest || aboard) ? goal : null;
    aloft += ((over ? Math.min(follows ? 4 : up, goal.distance * 0.15) + (seat?.y ?? groundAt(over.x, over.z)) - level(over.x, over.z) : framed?.aloft ?? up) - aloft) * follow * (closest && framed && !over ? 1 : 0.3);
    // Whoever lets go of the bus or of themselves stays that close to the ground.
    if (closest && over) { framed = { aloft, distance: goal.distance }; goal.distance = Math.max(FOLLOWED, goal.distance); }
    edgeOf();
    if (person) {
      headset?.sense(dt, elapsed);
      look.copy(person.step(dt, camera, flow));
      if (headset) { headset.place(); city.scale.value = headset.scale(); }
      city.far.value = (air || headset?.far || 3200) * city.sight();
      city.follow(camera.position, look, 60, headset?.far);
      // Move the scenery focus before releasing the landing's pinned trees.
      if (releaseLanding) cancelLanding();
    }
    else if (vehicle?.frame) { if (aboard?.front) vehicle.frame = aboard.front.frame(aboard.seat!, dt); chase(vehicle.frame); }
    else if (outlook && "id" in outlook) windowSeat(outlook);
    else if (outlook) peer(outlook, still ? 1 : steady(dt));
    else { aim(); city.far.value = Math.max(hazeAt(cam.distance), air) * city.sight(); city.follow(camera.position, look, cam.distance); }
    if (shaft && !shaft.step(elapsed, dt, flow, camera.position, width, height)) { shaft.dispose(); shaft = digging = null; }
    // The room below the ground is drawn instead of the city, which waits meanwhile.
    if (shaft?.within) { picture(); hideTags(); return again(); }
    shaft?.camera(camera, look, width, height);
    updateDemand();
    checkLanding();
    if (changedSquares) {
      changedSquares = false;
      if (edits.businesses.length) nameBusinesses();
      pinTour();
    }
    if (shadeAfter && performance.now() >= shadeAfter) shade();
    // A parked view may have missed a change in daylight or weather.
    const settle = still || (person && dt === 0) ? 1 : Math.min(1, dt * 2.6);
    city.settle(settle);
    // While roaming, the spot is where the eye is. On the map it is a little in front of the middle, where people see the most, less so from farther than `full` meters.
    const roams = inside(), eye = camera.position, away = roams ? Math.max(0, eye.y - city.ground(eye.x, eye.z)) : cam.distance;
    const spotNear = (share: number, full: number) => { const k = roams ? 1 : share * Math.min(1, full / Math.max(1, cam.distance)); return [look.x + (eye.x - look.x) * k, look.z + (eye.z - look.z) * k] as const; };
    city.mirror(eye, heldVersion, () => wallsNear(eye.x, eye.z));
    if (seasons?.step(flow)) wake();
    if (fields?.step(flow, ...spotNear(0.35, 260), away)) wake();
    turbines?.step(still ? 0 : dt, flow, camera.position);
    power?.step(still ? 0 : dt, camera.position);
    things?.step(...spotNear(0.3, 300), away, camera, height);
    drafted?.step(dt, ...spotNear(0.3, 300), city.light.uSun.value.y > 0.02);
    if (parked?.step(camera)) wake();
    const driver = person?.driver(), others = person ? [...carts, { ...person.at, r: 0.3, pace: person.speed() }, ...(driver ? [{ ...driver, r: 0.3, pace: 0 }] : [])] : carts;
    passers?.step(flow, camera.position, look, others, pillars?.feet ?? null);
    sports?.step(flow, camera.position, look);
    fauna?.step(flow, camera.position, look, others);
    solar?.step(still ? 0 : dt, camera.position);
    borderLine?.step();
    if (streetNames?.step(dt, camera, soon)) wake();
    overlay?.step(still ? 0 : dt, flow);
    // Its pictures take a lot of memory, so they go once the ground is dry. The browser still has the files.
    if (flood && !flood.step(dt, flow, ...spotNear(0.3, 1200))) { flood.dispose(); flood = flooding = null; }
    if (wash && !wash.step(dt, flow, away)) { wash.dispose(); wash = null; }
    if (pillars && !pillars.step(dt, camera.position, flow)) { pillars.dispose(); pillars = null; }
    const top = pillars?.title ?? null;
    if (title && title.node.textContent !== top?.name) { untag(title); title = null; }
    if (top) { title ??= Object.assign(tagAt(top.name, new THREE.Vector3(), GOLD), { from: 1400 }); title.at.copy(top.at); }
    const was = watches && !roams && !follows ? planes?.where() : null;
    // Whoever holds the phone up compares them with the real sky, which nobody can hold still.
    planes?.step(dt, outlook ? dt : flow, camera, roams, outlook && "id" in outlook ? outlook.id : undefined);
    const is = was && planes!.where();
    // The view turns with the chosen aircraft, which would soon be out of the picture. Right over the spot that people look at it stays in sight by itself.
    if (is) goal.angle += swing(Math.atan2(was.x - goal.x, was.z - goal.z), Math.atan2(is.x - goal.x, is.z - goal.z)) * THREE.MathUtils.smoothstep(Math.hypot(is.x - goal.x, is.z - goal.z) / goal.distance, 0.2, 0.5);
    if (streams && !streams.step(dt, flow, away)) { streams.dispose(); streams = null; }
    sunPath?.step(dt, camera, look, { width, height, roams: roams || Boolean(outlook) });
    if (roofPaint?.step(still ? 0 : dt, look.x, look.z)) wake();
    trails?.step(still ? 0 : dt, cam.distance, roams);
    if (rounds && !rounds.step(dt, flow, camera.position, look, away, roams)) { rounds.dispose(); rounds = null; }
    road?.step(flow, camera.position, Boolean(person || vehicle));
    charging?.step(still ? 0 : dt, camera.position);
    if (buses) {
      const at = person?.at ?? vehicle?.frame, walking = Boolean(at);
      if (buses.step(flow, look, cam.distance, at ? { at, inside: Boolean(aboard), ...(person?.lights() ?? { signals: [], round: 0 }) } : null, camera.position)) wake();
      const what = busInfo?.what;
      if (what) {
        const spot = buses.anchor(what, walking);
        if (!spot) busInfo!.close();
        else {
          const v = spot.project(camera);
          busInfo!.follow((v.x * 0.5 + 0.5) * width, (0.5 - v.y * 0.5) * height, v.z < 1, width, height);
        }
      }
    }
    if (firmament?.step(dt, camera)) wake();
    city.pictures.update(renderer, dt, place.center[0], still, wake, flow);
    // Other traffic still moves, but not through the car that the view follows.
    city.avoid(steered());
    if (city.update(flow)) wake();
    // The highlight fades to an outline, so the building's own colors show.
    glow.material.opacity = still ? 0 : 0.42 * Math.max(0, Math.min(1, 2.2 - (now - chosenAt) / 900));
    edge.material.opacity = still ? 0.6 : Math.max(0.3, Math.min(1, 3 - (now - chosenAt) / 1200));
    close?.step(renderer, camera);
    // Both eyes share one picture, which the cut between two maps can't follow yet, so a headset shows this map alone.
    if (headset) { hideTags(); city.clip(camera.position, city.far.value); city.before(renderer); return renderer.render(city.scene, headset.eyes); }
    city.before(renderer);
    if (next) {
      next.look(camera, look, roams ? 2200 : 900 + cam.distance * 2);
      next.step(settle, flow, !!person);
    }
    picture();
    olden?.step(camera.position, cam.distance);
    if (framing || shaft?.inside || (outlook && "id" in outlook)) hideTags(); else placeTags(dt);
    again();
  };
  /** How many pictures a second the page wants at most, or 0 for none, and when the last one was drawn. */
  let most = Infinity, drawn = 0;
  /** The page lets the map rest, or the device took the memory for the graphics back. */
  let resting = false, lost = false;
  const stopped = () => resting || lost || !most;
  /** Stops drawing until `wake`. */
  const halt = () => { cancelAnimationFrame(frame); frame = 0; shaft?.rest(); };
  /** Waits with the next picture until it is due. Screens are never exactly on time. */
  const due = (now: number) => { if (now - drawn < 1000 / most - 4) { frame = requestAnimationFrame(due); return; } drawn = now; draw(now); };
  /** Asks for the next picture, as long as something may move. */
  const again = () => { if ((!still || person || city.growing()) && visible && !stopped() && !worn && !frame && !gone()) frame = requestAnimationFrame(due); };
  /** Takes the headset off. The page goes on once the session has really ended. */
  const takeOff = () => {
    renderer.xr.setAnimationLoop(null);
    renderer.xr.enabled = false;
    if (headset) { headset.remove(); city.clip(null); }
    headset = null;
    void worn?.end().catch(() => {});
  };
  /** Someone is framing a photo. */
  let framing = false;
  /** Nothing is drawn until the first view is whole. */
  let opened = false, weather: Weather = null;
  /** Whether a picture of the map can reach the screen. */
  const shows = () => opened && visible && !worn && !gone();
  const wake = () => { if (!shows() || stopped() || frame) return; before = performance.now(); frame = requestAnimationFrame(due); };
  const nudge = () => { limit(); if (still) wake(); };

  const squareByKey = new Map(streaming ? spots!.map((spot) => [spot.key, spot]) : []), demand = prepareDemand(streaming ? spots! : [], data.hills && streaming ? data.hills : undefined);
  const nextFocus = new THREE.Vector3();
  type Controller = ReturnType<typeof stream<Rows>>;
  let buildingStream: Controller | null = null, finishingStream: Controller | null = null;
  let whole = false, completing: Promise<void> | null = null, settled = () => {};
  const assembly = landingChecks(() => resolveLanding());
  const checkLanding = assembly.check;
  let selectionFailed: string | null = null, selectRequest = 0, tileError = false, reportQueued = false, changedSquares = false;
  let shadeAfter = 0, shadeBy = 0, shadeTimer: ReturnType<typeof setTimeout> | undefined;
  const shade = () => {
    clearTimeout(shadeTimer);
    shadeAfter = shadeBy = 0;
    city.shade();
  };
  const wakeShade = () => {
    if (!shadeAfter || gone()) return;
    const remaining = shadeAfter - performance.now();
    if (remaining > 0) shadeTimer = setTimeout(wakeShade, Math.ceil(remaining));
    else wake();
  };
  const squaresChanged = () => {
    changedSquares = true;
    if (!opened || gone() || assembly.assembling) return;
    const now = performance.now();
    shadeBy ||= now + 350;
    shadeAfter = Math.min(now + 125, shadeBy);
    clearTimeout(shadeTimer);
    shadeTimer = setTimeout(wakeShade, Math.ceil(Math.max(0, shadeAfter - now)));
    wake();
  };
  const reportError = () => {
    if (!opened || !onTileError || reportQueued || gone()) return;
    reportQueued = true;
    queueMicrotask(() => {
      reportQueued = false;
      const failed = Boolean(selectionFailed || streetFailed || buildingStream?.status().failed.length || city.sceneryStatus().failed.length);
      if (!gone() && failed !== tileError) { tileError = failed; onTileError(failed); }
    });
  };
  type Landing = { x: number; z: number; finish: ((ready: boolean) => void) | null };
  let landing: Landing | null = null, streetFailed = false, enteringStreet = false, entering = 0;
  let retryStreet: (() => void) | null = null, checking = false, releaseLanding = false;
  let collisionSquares: Held[] = [], collisionSolids: Solid[] = [];
  const streetSolids = (x: number, z: number) => {
    if (whole) return mapWalls();
    const squares = streetKeys(demand, { x, z }, STREET_MARGIN).flatMap(({ key }) => { const live = held.get(key); return live ? [live] : []; });
    if (squares.length !== collisionSquares.length || squares.some((s, i) => s !== collisionSquares[i])) {
      collisionSquares = squares;
      collisionSolids = [...squares.flatMap(residentWalls), ...loose];
    }
    return collisionSolids;
  };
  const hasSquare = (key: string) => held.has(key);
  const safety = (x: number, z: number) => {
    const trees = city.treesReady(x, z);
    return streetReady(demand, { x, z }, hasSquare) && trees;
  };
  const cancelLanding = () => {
    const pending = landing;
    landing = null;
    releaseLanding = false;
    pending?.finish?.(false);
    city.cancelTreesPrep();
  };
  const resolveLanding = () => {
    if (!landing?.finish || checking || gone()) return;
    checking = true;
    try {
      const target = landing, { x, z } = target;
      if (safety(x, z)) {
        const finish = target.finish;
        target.finish = null;
        finish?.(true);
      } else {
        const keys = streetKeys(demand, target).map((s) => s.key), status = buildingStream?.status();
        const blocked = status?.failed.some((key) => keys.includes(key))
          || (status && !status.pending.length && keys.some((key) => !held.has(key)));
        const treesFailed = city.treesFailed(x, z);
        if (blocked || treesFailed) { streetFailed = true; cancelLanding(); reportError(); }
      }
    } finally { checking = false; }
  };
  const streetLoading: StreetLoading = {
    prepare(x, z) {
      cancelLanding();
      streetFailed = false;
      reportError();
      return new Promise<boolean>((finish) => {
        landing = { x, z, finish };
        updateDemand();
        checkLanding();
        wake();
      });
    },
    ready: (x, z) => !landing && safety(x, z),
    solids: streetSolids,
    placed() { releaseLanding = true; },
  };
  const updateDemand = () => {
    if (!buildingStream || assembly.assembling) return;
    const ride = vehicle?.frame;
    if (ride) nextFocus.copy(look);
    else nextFocus.set(goal.x, look.y, goal.z);
    const { ranked, warm } = demandFor(demand, camera, look, nextFocus, city.far.value * 1.25);
    if (!person && !landing && !ride) { buildingStream.update(ranked, warm); return; }
    const who = ride ?? (person && { x: person.at.x, z: person.at.z, facing: person.facing(), speed: person.speed() });
    const near = streetDemand(demand, who, landing);
    const always = new Set(near.map((s) => s.key));
    buildingStream.update([...near, ...ranked.filter((s) => !always.has(s.key))], warm);
  };
  const loadSquare = async (key: string, signal: AbortSignal, last: boolean) => {
    if (last && !requireSquares) {
      const rows = (await spareSquares()).rows.get(key);
      if (!rows) throw new Error(`${key} is missing.`);
      return rows;
    }
    const spot = squareByKey.get(key)!;
    return readSquare(await large<Rows>(`${within}/${key}.json`, undefined, { signal, integrity: spot.integrity }));
  };
  const mountSquare = (key: string, rows: Rows) => {
    const mounted = city.mountSquare(squareByKey.get(key)!, rows, opened && !still);
    held.set(key, { rows, mounted });
    heldVersion++;
    closeUp(rows);
    squaresChanged();
    return { bytes: mounted.bytes, dispose() {
      // Completed squares now belong to the whole map, instead of either loader.
      if (whole) return;
      held.delete(key);
      heldVersion++;
      dropCloseUp(rows);
      mounted.dispose();
      squaresChanged();
    } };
  };
  const whenSettled = (controller: Controller, showBaseAfter?: number) => new Promise<void>((resolve) => {
    const finish = () => { clearTimeout(timer); settled = () => {}; life.signal.removeEventListener("abort", finish); resolve(); };
    const timer = showBaseAfter ? setTimeout(finish, showBaseAfter) : undefined;
    settled = () => { if (!controller.status().pending.length) finish(); };
    if (gone()) finish();
    else { life.signal.addEventListener("abort", finish, { once: true }); settled(); }
  });
  const change = () => { settled(); checkLanding(); reportError(); wake(); };

  /** Keep the loaded squares and fetch only what is missing. This is for explicit completion and distant building links. */
  const complete = (): Promise<void> => {
    if (gone()) return Promise.reject(life.signal.reason);
    if (!buildingStream) return coming?.whole.then(() => {}) ?? Promise.resolve();
    return (completing ??= assembly.during(async () => {
      const current = buildingStream!;
      current.update(current.status().active.map((key) => ({ key, bytes: held.get(key)!.mounted.bytes })), []);
      const missing = spots!.filter((spot) => !held.has(spot.key)).map(({ key, bytes }) => ({ key, bytes: bytes ?? 6_000_000 }));
      const loader = stream({ budget: Infinity, requests: 6, load: loadSquare, mount: mountSquare, change });
      finishingStream = loader;
      const rebuilt: Mounted[] = [];
      try {
        loader.update(missing, []);
        await whenSettled(loader);
        life.signal.throwIfAborted();
        const failed = loader.status().failed;
        if (failed.length) {
          if (requireSquares) throw new Error("Some map squares could not be loaded.");
          const { rows } = await spareSquares();
          for (const key of failed) {
            life.signal.throwIfAborted();
            const piece = rows.get(key);
            if (!piece) throw new Error(`${key} is missing.`);
            rebuilt.push(mountSquare(key, piece));
            await breath();
          }
        }
        life.signal.throwIfAborted();
        if (held.size !== spots!.length) throw new Error("The complete map could not be loaded.");
        whole = true;
        buildingStream = null;
        current.dispose();
        shade();
      } catch (error) {
        for (const square of rebuilt) square.dispose();
        throw error;
      } finally {
        finishingStream = null;
        loader.dispose();
      }
    }, () => {
      if (!whole) {
        squaresChanged();
        updateDemand();
      }
      reportError();
      wake();
    }).finally(() => { completing = null; }));
  };

  const fingers = new Map<number, [number, number]>();
  let walked = 0, doing: "tilt" | "pinch" | "tap" | null = null, began: [number, number][] = [];
  const two = () => { const [a, b] = [...fingers.values()]; return { gap: Math.hypot(a[0] - b[0], a[1] - b[1]), lean: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
  /** Slides the map with the pointer, so the ground stays under it. */
  const slide = (dx: number, dy: number) => {
    // Whoever rides along looks around instead.
    if (aboard) { if (aboard.front) aboard.front.look(dx, dy); else if (doing !== "pinch") turnBy(dx, dy); return; }
    ride = null;
    watches = false;
    if (shaft?.inside) return turnBy(dx, dy);
    const over = () => groundAt(goal.x, goal.z) - level(goal.x, goal.z), was = closest && framed && goal.distance < 250 ? over() : null;
    const per = (2 * goal.distance * Math.tan((camera.fov * Math.PI) / 360)) / height, across = -dx * per, along = (-dy * per) / Math.max(0.35, Math.sin(goal.rise));
    goal.x += Math.cos(goal.angle) * across + Math.sin(goal.angle) * along;
    goal.z += -Math.sin(goal.angle) * across + Math.cos(goal.angle) * along;
    // Close to the ground the view goes along with every rise and dip.
    if (was !== null) framed = { ...framed!, aloft: framed!.aloft + over() - was };
  };
  const probe = closest ? probeOf() : null;
  /** The closest spot that people see at a pixel of the view, or null for the sky. They see through the columns on areas and come closer to what is behind them. */
  const seenAt = (px: number, py: number) => { let seen = null as THREE.Vector3 | null; const look = () => inYear(() => { seen = probe!.at(renderer, city.scene, camera, px, py, width, height); }); if (overlay) overlay.without(look); else look(); return seen; };
  /** The middle of what someone chose: a pillar, an instrument, the post of a charging station, the house of a wind turbine, the arms of a pylon or some modules of a solar plant. */
  const chosenSpot = () => (charging?.chosen ? charging.middle(charging.chosen, look) : pillars?.middle ?? turbines?.middle(camera.position) ?? power?.middle(camera.position) ?? solar?.middle ?? null);
  /** What the dot at a spot on the screen stands for. It lies over everything else, so people mean that and not what is behind it. */
  const dotAt = (px: number, py: number) => olden?.year ? null : [overlay?.under(px, py, camera, width, height), charging?.under(px, py, camera, width, height, 0), turbines?.under(px, py, camera, width, height, 0), power?.under(px, py, camera, width, height, 0), solar?.under(rayAt((px / width) * 2 - 1, 1 - (py / height) * 2), 0, camera, [px, py, width, height])].find((what) => what?.dot)?.dot ?? null;
  /** What people mean at a spot on the screen. A turbine or a pylon is so thin that a finger easily ends up beside them, and what is there may be kilometers farther away. */
  const meantAt = (px: number, py: number) => {
    const dot = dotAt(px, py);
    if (dot) return dot;
    const seen = seenAt(px, py), tall = olden?.year ? null : tallAt(px, py, 12)?.spot;
    return tall && (!seen || camera.position.distanceTo(seen) > camera.position.distanceTo(tall) * 1.5) ? tall : seen;
  };
  /** The houses around a spot and all trees, as far as they are drawn. */
  const standing = ({ x, z }: THREE.Vector3): { walls: Solid[]; trees: Int16Array | null; streamed?: boolean } => (bare() ? { walls: [], trees: null } : { walls: wallsNear(x, z), trees: city.treesKnown(), streamed: streaming });
  const closer = closest ? closerOf({
    closest, get farthest() { return widest; }, up, ground: groundAt, stance, go: (to) => { goTo(to); nudge(); }, things: standing,
    found: ([px, py] = [width / 2, height * 0.6]) => meantAt(px, py),
    chosen: () => { const spot = chosenSpot(), v = spot?.clone().project(camera); return v && v.z < 1 && Math.abs(v.x) < 0.85 && Math.abs(v.y) < 0.85 ? spot : null; },
  }) : null, taps = closest ? tapsOf() : null;
  /** Goes `by` times as far away, toward or away from a spot on the screen, in pixels. The bus and the person that the view follows stay in its middle. */
  const zoomBy = (by: number, at?: [px: number, py: number], twist = 0) => {
    if (shaft?.inside) return shaft.zoom(by);
    if (closer && !person && !ride && !follows) return closer.zoom(by, at, twist);
    goal.angle += twist;
    goal.distance = Math.max(closest ? FOLLOWED : nearest, goal.distance * by);
    nudge();
  };
  const turnBy = (dx: number, dy: number) => { if (shaft?.inside) shaft.drag(dx, dy, height); else { goal.angle -= dx * 0.006; goal.rise += dy * 0.005; } };
  /** The find in the wall of the shaft that someone points at. */
  const findUnder = (e: PointerEvent) => { const r = view.getBoundingClientRect(); return shaft?.find(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2) ?? null; };
  /** Zooms toward the spot where the only finger came down. */
  const tapZoom = (by: number, [x, y]: [number, number]) => { const r = view.getBoundingClientRect(); zoomBy(by, [x - r.left, y - r.top]); };
  /** Whether a tap on the map chooses nothing right now. */
  const deaf = () => Boolean(outlook || framing || vehicle?.frame);
  /** What a tap on the map is for: it chooses whatever is under it right now. */
  const meantBy = (e: PointerEvent): (() => void) | null => {
    if (deaf()) return null;
    if (shaft?.inside) { const find = findUnder(e); return find ? () => onFind?.(find) : null; }
    const slackOf = (mouse: number, finger: number) => (e.pointerType === "mouse" ? mouse : finger), name = tapUnder(e, slackOf(2, 9));
    if (name) return () => { busInfo?.close(); name(); };
    if (bare()) return () => choose(null);
    const r = view.getBoundingClientRect(), small = chooseSmall(e.clientX - r.left, e.clientY - r.top, slackOf);
    if (small) return small;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
    const first = pick(ray.ray, solids()), hit = first?.id ?? null;
    if (!hit && next) {
      // A tap on the city next door goes there first.
      const { origin: o, direction: d } = ray.ray, k = d.y < 0 ? (look.y - aloft - o.y) / d.y : 0, x = o.x + d.x * k, z = o.z + d.z * k;
      if (k > 0 && k < 6000 && next.owner(x, z)) return () => { busInfo?.close(); Object.assign(goal, { x, z }); nudge(); };
    }
    const below = first ? null : chooseGround(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2, slackOf(3, 9));
    return () => { busInfo?.close(); choose(hit); below?.(); };
  };
  /** A finger that stays down after a tilt doesn't drag the map. */
  const lift = (e: PointerEvent) => { fingers.delete(e.pointerId); began = [...fingers.values()]; if (!fingers.size || doing !== "tilt") doing = null; };
  const on = {
    pointerleave: () => pointAt(null),
    pointerdown: (e: PointerEvent) => { if (steered() || outlook) return; if (!fingers.size) walked = 0; else walked = 99; fingers.set(e.pointerId, [e.clientX, e.clientY]); began = [...fingers.values()]; doing = fingers.size === 1 && e.pointerType === "touch" && taps?.second([e.clientX, e.clientY]) ? "tap" : null; if (doing) closer?.begin(); view.setPointerCapture(e.pointerId); view.style.cursor = "grabbing"; },
    pointermove: (e: PointerEvent) => {
      const was = fingers.get(e.pointerId);
      if (!was) { if (e.pointerType === "mouse") { const name = shaft?.inside ? null : nameUnder(e, 2) ?? null; pointAt(name); view.style.cursor = name ?? (shaft?.inside && findUnder(e)) ? "pointer" : "grab"; } return; }
      const dx = e.clientX - was[0], dy = e.clientY - was[1];
      walked += Math.abs(dx) + Math.abs(dy);
      if (fingers.size === 2) {
        const a = two();
        fingers.set(e.pointerId, [e.clientX, e.clientY]);
        // Once it is clear what the fingers are doing, they keep doing it until they lift.
        const now = [...fingers.values()];
        if (!doing && (doing = meaning(began, now)) === "pinch") closer?.begin();
        // Up looks toward the horizon, and down looks from above.
        if (doing === "tilt") turnBy(0, dy * 0.7);
        if (doing === "pinch") {
          const b = two(), twist = swing(a.lean, b.lean), r = view.getBoundingClientRect(), was = goal.distance;
          if (closer) {
            closer.along(() => slide(dx / 2, dy / 2));
            return zoomBy(a.gap / Math.max(1, b.gap), [(now[0][0] + now[1][0]) / 2 - r.left, (now[0][1] + now[1][1]) / 2 - r.top], twist);
          }
          goal.angle += twist;
          slide(dx / 2, dy / 2);
          // Zooms toward the fingers. The view is centered a little below the middle of the map.
          const to = Math.min(widest, Math.max(nearest, was * (a.gap / Math.max(1, b.gap)))), k = 1 - to / was;
          slide((r.left + r.width / 2 - (now[0][0] + now[1][0]) / 2) * k, (r.top + r.height * 0.6 - (now[0][1] + now[1][1]) / 2) * k);
          goal.distance = to;
        }
      } else if (fingers.size === 1 && doing !== "tilt") {
        fingers.set(e.pointerId, [e.clientX, e.clientY]);
        // Whoever keeps the finger down after a quick tap zooms with it: down comes closer, as on other maps.
        if (doing === "tap") tapZoom(Math.exp(-dy * 0.008), began[0]);
        else if (e.buttons & 2 || e.metaKey || e.shiftKey || e.ctrlKey) turnBy(dx, dy);
        else slide(dx, dy);
      }
      nudge();
    },
    pointerup: (e: PointerEvent) => {
      // Pressed on another map, such as the last city, so it isn't a tap on this one.
      if (!fingers.has(e.pointerId)) return;
      const twice = doing === "tap";
      lift(e);
      if (steered() || outlook) return;
      view.style.cursor = "grab";
      // A drag never counts as a tap.
      if (walked > 8 || fingers.size || e.button) return;
      const at: [number, number] = [e.clientX, e.clientY];
      // Each further quick tap zooms once more.
      if (twice) { tapZoom(0.5, at); return taps?.tap(at, () => {}); }
      const does = meantBy(e), means = () => { if (!deaf()) does?.(); onTap?.(); };
      if (taps && e.pointerType === "touch") taps.tap(at, means); else means();
    },
    pointercancel: (e: PointerEvent) => lift(e),
    contextmenu: (e: Event) => e.preventDefault(),
    keydown: (e: KeyboardEvent) => {
      if (steered() || outlook) return;
      const does: Record<string, () => void> = {
        ArrowLeft: () => (e.shiftKey ? turnBy(-25, 0) : slide(60, 0)), ArrowRight: () => (e.shiftKey ? turnBy(25, 0) : slide(-60, 0)),
        ArrowUp: () => (e.shiftKey ? turnBy(0, 16) : slide(0, 60)), ArrowDown: () => (e.shiftKey ? turnBy(0, -16) : slide(0, -60)),
        "+": () => zoomBy(1 / 1.2), "=": () => zoomBy(1 / 1.2), "-": () => zoomBy(1.2),
      };
      if (!does[e.key] || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      does[e.key]();
      nudge();
    },
  };
  for (const [name, f] of Object.entries(on)) view.addEventListener(name, f as EventListener);
  // Whoever goes on to a button of the page doesn't tap the map again.
  const beyond = (e: Event) => { if (e.target !== view) taps?.settle(); };
  addEventListener("pointerdown", beyond, true);
  let rolled = { at: -Infinity, x: 0, y: 0 };
  view.addEventListener("wheel", (e) => {
    e.preventDefault();
    if (vehicle?.frame || outlook) return;
    const by = Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * (e.ctrlKey ? 0.012 : 0.0035));
    if (!closer) return zoomBy(by);
    const r = view.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    // After a pause, or somewhere else, people point at something new.
    if (e.timeStamp - rolled.at > 400 || Math.hypot(x - rolled.x, y - rolled.y) > 20) { closer.begin(); rolled = { at: e.timeStamp, x, y }; } else rolled.at = e.timeStamp;
    zoomBy(by, [x, y]);
  }, { passive: false });
  // A new size empties the canvas after this moment's picture is drawn, so it is drawn again right away and nothing flashes. A map that rests behind something of the page gets its picture back too, and nothing loads for it. One that lies hidden under another map doesn't need it.
  const sizes = new ResizeObserver(() => { resize(); if (shows() && !box.closest("[inert]")) present(); wake(); });
  sizes.observe(box);
  const watch = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) wake(); else { cancelAnimationFrame(frame); frame = 0; } });
  watch.observe(box);
  resize();
  let disposed = false, minutes: ReturnType<typeof setInterval> | undefined;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    entering++;
    cancelLanding();
    taps?.stop();
    removeEventListener("pointerdown", beyond, true);
    buildingStream?.dispose();
    finishingStream?.dispose();
    clearTimeout(shadeTimer);
    clearInterval(minutes);
    for (const { mounted } of held.values()) mounted.dispose();
    held.clear();
    coming?.stop();
    takeOff();
    person?.leave();
    vehicle?.remove();
    cancelAnimationFrame(frame);
    sizes.disconnect();
    watch.disconnect();
    glow.removeFromParent();
    edge.removeFromParent();
    glow.geometry.dispose();
    glow.material.dispose();
    edge.geometry.dispose();
    edge.material.dispose();
    close?.dispose();
    next?.dispose();
    busInfo?.dispose();
    buses?.dispose();
    city.pictures.dispose(renderer);
    fields?.dispose();
    streets?.dispose();
    turbines?.dispose();
    power?.dispose();
    things?.dispose();
    drafted?.dispose(); clearDraft();
    parked?.dispose();
    passers?.dispose();
    sports?.dispose();
    solar?.dispose();
    borderLine?.dispose();
    streetNames?.dispose();
    overlay?.dispose();
    flood?.dispose();
    shaft?.dispose();
    wash?.dispose();
    pillars?.dispose();
    planes?.dispose();
    sunPath?.dispose();
    firmament?.dispose();
    streams?.dispose();
    fauna?.dispose();
    roofPaint?.dispose();
    olden?.dispose();
    trails?.dispose();
    rounds?.dispose();
    road?.dispose();
    charging?.dispose();
    probe?.dispose();
    mark?.remove();
    city.dispose();
    disposeRenderer();
  };
  try {
    if (streaming) {
      for (const step of city.first()) { step(); await breath(); life.signal.throwIfAborted(); }
      buildingStream = stream({ budget: city.closeUp.small ? 90_000_000 : 150_000_000, requests: 6, load: loadSquare, mount: mountSquare, change });
      aim();
      city.far.value = Math.max(hazeAt(cam.distance), air) * city.sight();
      updateDemand();
      // A stalled connection must not hold the usable ground map behind every retry.
      await whenSettled(buildingStream, 2500);
      life.signal.throwIfAborted();
      nameBusinesses();
      pinTour();
    } else {
      let shown = false, shadedAt = 0;
      const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
      const load = async (key: string) => {
        const first = early.get(key);
        early.delete(key);
        if (!local) for (const wait of [0, 1000, 3000]) {
          await pause(wait);
          try { return await (wait || !first ? square(key) : first); } catch { life.signal.throwIfAborted(); }
        }
        const rows = (await localSquares()).rows.get(key);
        if (!rows) throw new Error(`${key} is missing.`);
        return rows;
      };
      const steps = (spot: Spot, rows: Rows) => [...city.square(spot, rows, shown && !still), () => {
        bring({ rows, box: spot.box });
        closeUp(rows);
        if (!shown) return;
        if (performance.now() - shadedAt > 2500) { city.shade(); shadedAt = performance.now(); }
        wake();
      }];
      await breath();
      coming = bringIn({ spots: spots!, load, steps, small: (rows, small) => [...city.small(rows, small, !still), wake], first: city.first(), eye: () => eyeOf(goal, width, height), gone });
      await coming.opening;
      shown = true;
      shadedAt = performance.now();
      void coming.whole.then(() => { if (gone()) return; city.shade(); nameBusinesses(); pinTour(); wake(); });
    }
    life.signal.throwIfAborted();
    view.addEventListener("webglcontextlost", () => { lost = true; halt(); });
    view.addEventListener("webglcontextrestored", () => { lost = false; city.restore(renderer, wake); next?.restore(); close?.restore(); roofPaint?.again(); overlay?.again(); things?.again(); drafted?.again(); pillars?.again(); sunPath?.again(); passers?.again(); sports?.again(); fauna?.again(); rounds?.again(); void flood?.again(); void olden?.again().then(wake, () => {}); wake(); });
    await city.load(renderer, () => { reportError(); wake(); }, breath);
    await breath();
    life.signal.throwIfAborted();
  } catch (error) {
    dispose();
    throw error;
  }
  opened = true;
  reportError();
  closeUp();
  void factsLoaded();
  wake();
  view.style.opacity = "1";
  // The fields, the wind turbines, the power lines, the lamps and signs, the parked cars, the people, the solar plants, the routes, the charging stations and the buses come after the first view, only where a place has them.
  if (place.fields) void Promise.all([get<import("./fields.ts").FieldFile | null>("fields.json", null), import("./fields.ts")]).then(([file, { fieldsOf }]) => {
    if (!file || gone()) return;
    fields = fieldsOf({ file, ground: city.surface, hills: city.hills, scene: city.scene, small: city.closeUp.small, defines: city.skin.defines, uniforms: city.skin.uniforms, season: grown, wake });
    dress();
    wake();
    onLayer?.("fields");
  }, () => {});
  if (place.turbines) void Promise.all([get<import("./turbines.ts").TurbineFile | null>("turbines.json", null), import("./turbines.ts")]).then(([file, { turbinesOf }]) => {
    if (!file || gone()) return;
    turbines = turbinesOf({ file, ground: city.ground, scene: city.scene, uniforms: { ...city.skin.uniforms, ...city.light }, scale: city.scale, dense, spot: spotOf, still, wake });
    turbines.blow(effectsOf(weather).wind);
    wake();
    onLayer?.("turbines");
  }, () => {});
  if (place.power) void Promise.all([get<import("./power.ts").PowerFile | null>("power.json", null), import("./power.ts")]).then(([file, { powerOf }]) => {
    if (!file || gone()) return;
    power = powerOf({ file, low: zeroOf(data.hills, place), ground: city.ground, scene: city.scene, uniforms: { ...city.skin.uniforms, ...city.light }, scale: city.scale, dense, spot: spotOf, still, wake });
    wake();
    onLayer?.("power");
  }, () => {});
  /** Without the file, the lamps are the usual ones. */
  const guess = () => { if (gone()) return; city.relight(); wake(); };
  if (place.things) void Promise.all([get<import("./street-things.ts").StreetThingsFile | null>("street-things.json", null), import("./street-things.ts")]).then(([file, { streetThingsOf }]) => {
    if (gone()) return;
    if (!file) return guess();
    things = streetThingsOf({ file, ground: city.surface, scene: city.scene, uniforms: { ...city.skin.uniforms, ...city.light }, defines: city.skin.defines, small: city.closeUp.small, dense, wake });
    city.relight(things.lights.map(([x, up, z, wide]) => [x, city.ground(x, z) + up, z, wide]));
    wake();
  }, guess);
  if (place.cars) void Promise.all([get<import("./parked-cars.ts").ParkedCarsFile | null>("parked-cars.json", null), import("./parked-cars.ts")]).then(([file, { parkedCarsOf }]) => {
    if (!file || gone()) return;
    parked = parkedCarsOf({ file, ground: city.surface, scene: city.scene, uniforms: { ...city.skin.uniforms, ...city.light }, defines: city.skin.defines, scale: city.scale, small: city.closeUp.small });
    wake();
  }, () => {});
  if (place.strolls) void Promise.all([get<import("./passers.ts").StrollsFile | null>("strolls.json", null), import("./passers.ts")]).then(([file, { passersOf }]) => {
    if (!file || gone()) return;
    passers = passersOf({ file, renderer, ground: city.surface, scene: city.scene, uniforms: { ...city.skin.uniforms, ...city.light }, defines: city.skin.defines, scale: city.scale, small: city.closeUp.small, wake });
    wake();
  }, () => {});
  if (place.sports) void Promise.all([get<import("./sports-plan.ts").SportsFile | null>("sports.json", null), import("./sports.ts")]).then(([file, { sportsOf }]) => {
    if (!file || gone()) return;
    sports = sportsOf({ file, renderer, ground: city.surface, spot: spotOf, scene: city.scene, uniforms: { ...city.skin.uniforms, ...city.light }, defines: city.skin.defines, scale: city.scale, small: city.closeUp.small, wake });
    wake();
  }, () => {});
  if (place.fauna) void Promise.all([get<import("./fauna-life.ts").FaunaFile | null>("fauna.json", null), import("./fauna.ts")]).then(([file, { faunaOf }]) => {
    if (!file || gone()) return;
    fauna = faunaOf({ file, renderer, ground: city.surface, hides: (x, z) => fields?.hides(x, z) ?? null, scene: city.scene, uniforms: { ...city.skin.uniforms, ...city.light }, defines: city.skin.defines, scale: city.scale, small: city.closeUp.small, wake });
    wake();
  }, () => {});
  // Modules lie on roofs, so they wait for every building.
  if (place.solar) void Promise.all([get<import("./solar.ts").SolarFile | null>("solar.json", null), import("./solar.ts"), complete()]).then(([file, { solarOf }]) => {
    if (!file || gone()) return;
    if (file.halls.length) {
      city.closeUp.raise(file.halls);
      city.shade();
      if (!streaming) bring({ rows: { b: [], p: file.halls, t: [] } });
    }
    solar = solarOf({ file, ground: city.ground, scene: city.scene, defines: city.skin.defines, uniforms: city.skin.uniforms, dense, spot: spotOf, latLon, still, wake });
    wake();
    onLayer?.("solar");
  }, () => {});
  if (counts) void import("./counted.ts").then(({ countedOf }) => { if (!gone()) streets = countedOf({ file: counts.file, find: counts.find, ground: city.ground, scene: city.scene }); }, () => {});
  if (place.trails) void Promise.all([get<import("./trails.ts").TrailFile | null>("trails.json", null), import("./trails.ts")]).then(([file, { trailsOf }]) => {
    if (!file || gone()) return;
    trails = trailsOf({ file, ground: city.surface, decks: data.decks ?? [], scene: city.scene, uniforms: city.skin.uniforms, scale: city.scale, dense, spot: spotOf, from: latLon, still, wake });
    wake();
    onLayer?.("trails");
  }, () => {});
  if (place.charging) void Promise.all([get<import("./charging.ts").ChargingFile | null>("charging.json", null), import("./charging.ts")]).then(([file, { chargingOf }]) => {
    if (!file || gone()) return;
    charging = chargingOf({ file, ground: city.surface, scene: city.scene, uniforms: { ...city.skin.uniforms, ...city.light }, dense, spot: spotOf, still, wake });
    wake();
    onLayer?.("charging");
  }, () => {});
  if (place.past && city.bygone) onLayer?.("past");
  city.share(carts);
  if (place.buses) void Promise.all([get<import("./bus-times.ts").BusFile | null>("buses.json", null), import("./buses.ts"), import("./bus-card.ts")]).then(([file, { busesOf }, { busCard }]) => {
    if (!file || gone()) return;
    prepareTransit?.bus(file);
    buses = busesOf({ file, ground: city.surface, scene: city.scene, uniforms: { ...city.skin.uniforms, ...city.light }, defines: city.skin.defines, small: city.closeUp.small, scale: city.scale, dense, decks: data.decks ?? [], cars: () => city.cars, stopsWithLines });
    city.share(buses.bodies);
    busInfo = busCard(box, buses, wake, () => { if (!aboard) ride = null; }, busNote, busClose, busRide && { ...busRide, free: () => !person });
    // Nothing draws by itself for people who prefer less motion, but the times go on.
    if (still) minutes ??= setInterval(wake, 60_000);
    wake();
    onBuses?.();
  }, () => {});
  if (next) setTimeout(() => void next.start(), initialPose ? 0 : 600);
  // Tracks and trains wait until the first view is up, so they never slow it down.
  if (place.rails) void get<import("./rails.ts").Rails>("rails.json").then(async (rails) => { prepareTransit?.rail(rails); await city.addRails(rails, breath); if (gone()) return; if (still && rails.timeZone) minutes ??= setInterval(wake, 60_000); wake(); onLayer?.("rails"); }).catch(() => {});
  window.addEventListener("online", () => {
    // A failed key can be outside current demand but still blocked on the next visit.
    const buildingsRetried = buildingStream?.retry();
    const sceneryRetried = city.retryScenery();
    if (!buildingsRetried && !sceneryRetried) return;
    reportError();
    wake();
  }, { signal: life.signal });

  return {
    place, facts, edits, sights: parkSights,
    /** Load all building squares. Scenery still follows the camera. */
    complete,
    /**
     * What the map says about each street: its name, direction, lanes, speed limit, sidewalks and bike lanes. Null when this place doesn't have it.
     * The file is downloaded the first time someone asks, never while the place opens. A failed download can be tried again.
     */
    roadFacts,
    /** Which streamed squares are mounted, waiting, or need a retry. */
    tileStatus: () => buildingStream?.status() ?? null,
    /** Trees and aerial tiles currently held by the camera. */
    sceneryStatus: () => extras.scenery ? city.sceneryStatus() : null,
    /** How many tiles of the sharp ground are there, from the finest level on, and how many are still on their way. Null where a place has none. */
    groundStatus: () => city.groundStatus(),
    /** How many trees are drawn with all their leaves, near the camera. Null until the trees have come. */
    treeStatus: () => city.treeStatus(),
    /** Which landmarks show their detailed version, near the camera, and how much of the graphics memory each one takes. */
    closeStatus: () => close?.status() ?? [],
    terrainStatus: city.terrainStatus,
    /** Which trains run right now and where. Give `clock` to set the seconds of the timetable, such as at the start of a film. */
    trains: (clock?: number) => { const rails = city.rails(); if (rails && clock !== undefined) { rails.clock(clock); wake(); } return rails ? { clock: rails.clock(), at: rails.trains } : null; },
    retryTiles() {
      streetFailed = false;
      buildingStream?.retry();
      city.retryScenery();
      if (selectionFailed) select(selectionFailed, true, wantedTapped);
      retryStreet?.();
      reportError();
      wake();
    },
    /** What the fingers on the map do right now: zoom and turn it, tilt it, or zoom it with one finger after a quick tap. Null while they push it, and without any. */
    get gesture() { return doing; },
    zoom(by: number) { zoomBy(by); },
    turn() { if (shaft?.inside) return shaft.turn(Math.PI / 4, 0); goal.angle += Math.PI / 4; nudge(); },
    tilt() { if (shaft?.inside) return shaft.tilt(); goal.rise = goal.rise > 0.9 ? home.rise : goal.rise > 0.5 ? 1.3 : 0.7; nudge(); },
    reset() { ride = null; focusHeight = undefined; framed = null; Object.assign(goal, home, { angle: home.angle + Math.round((goal.angle - home.angle) / (2 * Math.PI)) * 2 * Math.PI }); nudge(); },
    /** The same pose, but no lower over the houses than elsewhere, except for something small. Only changes anything with `closest`, for what a page shows by itself. */
    settled(pose: CameraPose): CameraPose {
      if (!closest) return pose;
      const v = stanceOf(viewOf(place, pose), pose.height, pose.lift), far = across(v), { rise, distance } = lifted(v, far < 20 ? far * 0.2 : Math.min(25, 4 + (far - 20) * 0.875));
      return { ...pose, rise, distance };
    },
    /** The same pose, but from the closest side from which no house, tree or hill hides what it looks at. Only changes anything with `closest`, and only a view of something small. */
    clear(pose: CameraPose): CameraPose {
      if (!closest || pose.distance > CLOSE) return pose;
      const v = stanceOf(viewOf(place, pose), pose.height, pose.lift), spot = new THREE.Vector3(v.x, v.y, v.z), { walls, trees, streamed } = standing(spot), { angle, rise } = wayOut(spot, v, thingsAt(spot, walls, trees, groundAt, undefined, streamed), v.distance);
      return { ...pose, facing: pose.facing - ((angle - v.angle) * 180) / Math.PI, rise };
    },
    /** Positions the map camera immediately, so other views can follow the same pose. */
    setCamera(pose: CameraPose) {
      aboard?.getOff(false);
      if (inside() || gone()) return;
      if (shaft?.inside) shaft.up(paint);
      const next = viewOf(place, pose);
      focusHeight = pose.height;
      if (pose.lift !== undefined) framed = { aloft: aloft = pose.lift, distance: next.distance };
      else if (closest) framed = null;
      nearest = Math.min(NEAREST, next.distance);
      ride = null;
      Object.assign(goal, next);
      Object.assign(cam, next);
      aim();
      wake();
    },
    /** How far the ground right at a spot lies over the ground around it, in meters. With this in `lift`, `setCamera` looks at small things there. */
    knoll(at: [number, number]) { const [x, z] = spotOf(at); return groundAt(x, z) - level(x, z, park ? 0 : 1); },
    /** Where the view is and where it is going, so the map of the next city can go on from there. */
    gaze: () => { const to = ({ angle, rise, distance, x, z }: typeof goal) => ({ angle, rise, distance, at: [place.center[0] - z / 111320, place.center[1] + x / (111320 * Math.cos((place.center[0] * Math.PI) / 180))] as [number, number] }); return { cam: to(cam), goal: to(goal), lift: aloft, fov: camera.fov, /** Whether the view goes along with something that moves by itself, such as a bus, an aircraft or the person with the phone. */ follows: Boolean(ride || follows || (watches && planes?.chosen) || (outlook && "id" in outlook)) }; },
    /** Goes on from the view of another map, without a jump. */
    adopt(from: Gaze) {
      for (const [mine, theirs] of [[cam, from.cam], [goal, from.goal]] as const) { const [x, y] = flat(theirs.at); Object.assign(mine, { angle: theirs.angle, rise: theirs.rise, distance: theirs.distance, x: x / 2, z: -y / 2 }); }
      aloft = from.lift;
      aim();
      wake();
    },
    /** Whether someone is dragging the map right now. */
    dragging: () => fingers.size > 0,
    /** Whether the cities next door that are in view have been drawn. */
    joined: () => next?.settled() ?? true,
    /** Moves the view to a latitude and longitude, from this many meters away. */
    goTo(at: [lat: number, lon: number], distance = 800) { ride = null; const [x, y] = flat(at); flyTo({ x: x / 2, z: -y / 2, distance }); nudge(); },
    /** Highlights a building, or a peak or waterfall with a page, by its map id and moves to it. With null, whatever is chosen is let go. */
    select: (building: string | null) => (building === null ? letGo() : select(building, true)),
    /** Chooses whatever is at a spot on the screen, from -1 to 1 each way, while someone walks. It leaves them where they are. Without a spot it takes what the view aims at, which resize() puts a little below the middle. It says whether anything is there, even if its page takes a moment. */
    tap(x = 0, y = -0.2) {
      if (framing || shaft?.inside) return false;
      const px = ((x + 1) / 2) * width, py = ((1 - y) / 2) * height, r = box.getBoundingClientRect();
      const name = tapUnder({ clientX: r.left + px, clientY: r.top + py }, 6);
      if (name) { name(); return true; }
      // Under colors over the whole land a tap always asks for theirs, also where there are none. Only an animal comes before them.
      const does = chooseSmall(px, py, () => 6);
      if (does) { does(); const over = [overlay, wash].find((l) => l?.on); return !over || over.chosen !== null || Boolean(fauna?.chosen); }
      const hit = under(x, y), below = hit ? null : chooseGround(x, y, 6);
      busInfo?.close();
      choose(hit);
      below?.();
      return Boolean(hit ?? below);
    },
    /** While someone frames a photo, no names stand over the city, taps choose nothing, and what was chosen is let go. */
    framing(on: boolean) { framing = on; city.framing(on); if (on) letGo(); wake(); },
    /**
     * Takes a photo of a part of the view, in pixels of the page, as the city stands right now. It has about `pixels` pixels, however small the screen is, and comes as a canvas, so a page can write on it. The city's data needs its credit there too, see ATTRIBUTION.md.
     * Names, pins and cards aren't on it. Nor is the glow of Christmas lights, which works on the finished picture of the screen.
     */
    async photo(part: Cutout, pixels?: number): Promise<HTMLCanvasElement> {
      const { photoOf } = await import("./photo.ts");
      if (!opened || resting || worn || gone()) throw new Error("There is no city to take a photo of.");
      const photo = photoOf(renderer, shaft?.within ? shaft.eye : camera, { width, height }, part, pixels), show = (scale: number, picture?: () => void) => { sharp = scale; measure(); cancelAnimationFrame(frame); draw(performance.now(), picture); };
      // Lines and dots that keep their width on the screen keep it on the photo. After that the page gets its own picture back, because it shows the last tile.
      try { show(photo.scale, () => photo.take(paint)); } finally { show(0); }
      return photo.sheet;
    },
    /** Whether a building with a page is at a spot on the screen, from -1 to 1 each way. It chooses nothing. */
    has: (x: number, y: number) => under(x, y) !== null,
    /** What stands where the view aims, in the middle and at this share of its height from the top: the spot on the ground, or just inside the house that people see there, and that house's map id if it has one. With `through`, it is the ground behind any house, which is quick enough to ask for several times a second. */
    aimsAt(down = 0.6, through = false) { const y = 1 - 2 * down, p = (through ? groundUnder : spotUnder)(rayAt(0, y), wash?.over); return p && { at: latLon(p.x, p.z), get building() { return under(0, y); } }; },
    /** Shows the stops of a tour as numbered pins. `seen` holds the ids already visited, and `aim` the one someone is on the way to, which shows its name. With `above`, they are spots of the page's own: their pins stand so many meters over the ground, leave the picture with their spot, and nothing asks people to click the one in `aim`. */
    tour(stops: Landmark[], seen: string[] = [], aim: string | null = null, above: number | null = null) {
      if (gone()) return;
      own = above;
      for (const [id, tag] of pins) if (!stops.some((m) => m.id === id)) { untag(tag); pins.delete(id); }
      marks = stops; seenMarks = new Set(seen); aimed = aim;
      pinTour();
      wake();
    },
    /** Writes a name over a spot, such as a street that someone searched for. Without a spot, the last one goes away. */
    point(at: [lat: number, lon: number] | null, text = "") {
      if (gone()) return;
      if (pointed) { untag(pointed); pointed = null; }
      if (at) { const [x, y] = flat(at); pointed = tagAt(text, new THREE.Vector3(x / 2, groundAt(x / 2, -y / 2) + 8, -y / 2), GOLD); }
      wake();
    },
    /** Names the parts of a city, such as its villages, on a view from far away. They show only from `FAR_NAMES` and farther. A new list takes the place of the last one. */
    names(list: { name: string; at: [lat: number, lon: number]; /** The main one, in larger letters. */ main?: boolean }[]) {
      if (gone()) return;
      districts.splice(0).forEach(untag);
      for (const { name, at, main } of list) {
        const [x, z] = spotOf(at), tag: Tag = tagAt(name, new THREE.Vector3(x, groundAt(x, z) + 30, z), "none");
        Object.assign(tag.node.style, { color: "#fff", padding: "0 4px", boxShadow: "none", font: `700 ${main ? 21 : 17}px/1.3 system-ui,sans-serif`, letterSpacing: ".02em", textShadow: "0 0 3px #000,0 1px 4px rgba(0,0,0,.9),0 0 12px rgba(0,0,0,.6)" });
        tag.beyond = FAR_NAMES; districts.push(tag);
      }
      wake();
    },
    /** Shows what sensors measure, each on a sign that keeps its size, so that people see it from far away too. All of them always show: signs that would hide each other move apart, with a line to their place, and one whose place is out of the picture waits at the edge as a round mark with an arrow, as all others do for whoever is right beside a sensor. `covered` says where nothing may stand. Each has its `name` for screen readers, a short `text` such as "33 cm", a `color` behind white letters and an `icon`. `more` lists what else is measured there, each with a `text` and an `icon`: a mark on the sign says that there is more, and it grows to show that while the mouse or the keyboard is on it. An icon with a `turn` points in that compass direction, however the map is turned. `up` is how many meters above the ground it is, for one on a roof. A tap on one goes to `onReading`. A new list takes the place of the last one, and an empty one takes them away. It gives the ids of those that show. */
    readings(list?: { id: string; name: string; at: [lat: number, lon: number]; up?: number; text: string; color: string; icon?: Element; turn?: number; more?: { text: string; icon?: Element; turn?: number }[] }[]): string[] {
      if (list && !gone()) {
        for (const [id, tag] of meters) if (!list.some((r) => r.id === id)) { untag(tag); tag.line.remove(); meters.delete(id); }
        for (const { id, name, at, up = 0, text, color, icon, turn, more = [] } of list) {
          const [x, z] = spotOf(at), spot = new THREE.Vector3(x, groundAt(x, z) + up + 5, z);
          let tag = meters.get(id);
          if (!tag) {
            const tap = () => { select(null); onReading?.(id); };
            const says = document.createElement("span"), line = document.createElement("span"), arrow = document.createElement("span"), rest = document.createElement("span"), hint = document.createElement("span");
            // While the sign grows, its edge cuts them off, and nothing is squeezed.
            says.style.flex = "none";
            rest.style.cssText = "display:none;flex:none;align-items:center;gap:5px";
            // A small arrow to the right, behind a thin line.
            hint.style.cssText = "display:none;height:16px;margin-left:3px;padding-left:6px;border-left:1px solid rgba(255,255,255,.6)";
            hint.append(document.createElement("i")); (hint.firstChild as HTMLElement).style.cssText = "display:block;width:6px;height:6px;margin:4px 2px 0 0;border:solid #fff;border-width:2px 2px 0 0;transform:rotate(45deg)";
            // A line that ends in a dot on the place.
            line.style.cssText = "position:absolute;left:0;top:0;height:2px;margin-top:-1px;transform-origin:0 50%;pointer-events:none;visibility:hidden;border-radius:2px;box-shadow:0 0 0 1px rgba(255,255,255,.85)";
            line.append(document.createElement("i")); (line.firstChild as HTMLElement).style.cssText = "position:absolute;right:-5px;top:-4px;width:10px;height:10px;border-radius:50%;background:inherit;box-shadow:0 0 0 2px #fff";
            arrow.style.cssText = "position:absolute;left:50%;top:50%;margin:-5px 0 0 -7px;border:7px solid transparent;border-top:0;border-bottom:9px solid #fff;filter:drop-shadow(0 1px 1px rgba(0,0,0,.5));display:none";
            const [other] = meters.values();
            // All lines lie below all signs.
            if (other) other.line.before(line); else box.append(line);
            meters.set(id, tag = Object.assign(tagAt("", spot, color, tap), { tap, fame: METER, says, line, arrow, more: rest, hint, turns: [] }));
            const own = tag; own.node.addEventListener("focus", () => pointAt(own)); own.node.addEventListener("blur", () => pointAt(null));
            Object.assign(tag.node.style, { overflow: "visible", maxWidth: "none" }, PILL, { display: "flex", alignItems: "center", justifyContent: "center", gap: "5px", minWidth: "0", height: `${MARK - 4}px`, color: "#fff", font: `700 15px/${MARK - 4}px system-ui,sans-serif` });
          }
          tag.at.copy(spot); tag.node.style.background = tag.line.style.background = color;
          // Measuring a tag again takes time.
          const said = JSON.stringify([text, turn, ...more.flatMap((m) => [m.text, m.turn])]);
          if (tag.said === said) continue;
          tag.said = said; tag.turns = [{ icon, turn }, ...more].flatMap((m) => (m.icon && m.turn !== undefined ? [[m.icon, m.turn] as [Element, number]] : []));
          tag.more.replaceChildren(...more.flatMap((m) => { const words = document.createElement("span"); words.textContent = m.text; if (m.icon) (m.icon as SVGElement).style.marginLeft = "6px"; return [...(m.icon ? [m.icon] : []), words]; }));
          tag.says.textContent = text; tag.node.replaceChildren(...(icon ? [icon] : []), tag.says, tag.more, tag.hint, tag.arrow); tag.node.setAttribute("aria-label", `${name}: ${[text, ...more.map((m) => m.text)].join(", ")}`); tag.wide = undefined;
        }
        wake();
      }
      return [...meters].filter(([, { node }]) => node.style.visibility === "visible").map(([id]) => id);
    },
    /** Marks where the person with the phone is, which way they look and how sure that is. With `follow`, the view stays with them and turns so that they look up the screen. Without a spot, the mark goes away. */
    here(spot: Here | null, follow = false) {
      if (gone()) return;
      if (!spot) { mark?.remove(); mark = null; }
      else (mark ??= hereOf({ ground: groundAt, scene: city.scene, spot: spotOf, dense, still })).set(spot);
      follows = follow && Boolean(mark);
      if (follows) ride = null;
      wake();
    },
    /**
     * Looks out from a spot on the ground, like through a window that someone holds up: `ahead` is where it points, and `up` the way to
     * its upper edge, each as an arrow of length 1 to the east, to the north and up. Aircraft are then where they really are in the sky.
     * The eye is a little over the roofs, so that no house or tree of the map hides what people see, or `high` meters over the ground, and `by`
     * times as high for whoever goes up or down. It gives where the eye is, in meters as `planeStatus()` counts them, how many of them it is `over`
     * the ground, the `high` to ask for next, and whether that is the `lowest` or the `highest` there is, or null when all of that doesn't work right now.
     * An aircraft id instead puts the eye at its real height, looking at the center of the map with yaw and pitch offsets in radians. It gives the `pitch` that was possible.
     * With null, the map comes back over the same spot, from as far away as before.
     */
    outlook(next: (Pane & { at: [lat: number, lon: number]; high?: number; by?: number }) | { id: string; yaw: number; pitch: number } | null) {
      if (next) aboard?.getOff(false);
      if (gone() || person || enteringStreet || vehicle || loadingVehicle) return null;
      if (!next) {
        if (!outlook) return null;
        if ("id" in outlook) {
          outlook = null;
          camera.far = 60_000;
          planes?.jump(false);
          resize(); wake();
          return null;
        }
        goal.distance = outlook.from;
        outlook = null;
        camera.getWorldDirection(look);
        goal.angle = Math.atan2(-look.x, -look.z);
        Object.assign(cam, goal);
        planes?.jump(false);
        city.close(false);
        resize(); wake();
        return null;
      }
      if ("id" in next) {
        if ((outlook && !("id" in outlook)) || !planes?.eye(next.id, foot)) return null;
        const first = !outlook;
        outlook = { ...next, over: foot.y };
        if (first) { letGo(); follows = false; planes.jump(true); resize(); }
        windowSeat(outlook);
        wake();
        return { x: camera.position.x, y: camera.position.y, z: camera.position.z, over: outlook.over, pitch: outlook.pitch };
      }
      if (outlook && "id" in outlook) return null;
      const [x, z] = spotOf(next.at), { turn } = windowOf(next), high = climbed(next.high ?? OVER, next.by, outlook?.over), squares = streaming ? held.size : here.length, first = !outlook;
      // More houses may have come in since.
      const stays = outlook && outlook.squares === squares && Math.hypot(outlook.x - x, outlook.z - z) <= 1;
      if (!stays || high !== outlook!.high) {
        const stand = stays ? outlook!.stand : standAt(x, z, wallsNear(x, z), topOf), spot = (high < AMONG && stand.beside) || { x, z }, level = groundAt(spot.x, spot.z);
        const eye = new THREE.Vector3(spot.x, spot === stand.beside ? level + high : Math.max(level + high, stand.roof), spot.z), over = eye.y - level;
        outlook = { x, z, high, stand, squares, eye, over, turn, from: outlook?.from ?? goal.distance };
        // The first spot of a phone may be off by a kilometer. The map loads around this one, and comes back over it.
        Object.assign(goal, { x, z, distance: sightFrom(over) });
        limit();
        // On the street, cars and lamps are as large as they are.
        city.close(over < AMONG);
      }
      const { eye, over } = outlook!;
      outlook!.turn = turn;
      if (first) {
        if (shaft?.inside) shaft.up(paint);
        letGo(); ride = null; follows = false; framed = null;
        planes?.jump(true);
        resize();
        peer(outlook!, 1);
      }
      wake();
      return { x: eye.x, y: eye.y, z: eye.z, over, high, lowest: high <= LOWEST, highest: high >= HIGHEST };
    },
    /** Moves the view to a stop of the tour and leaves it for people to click. */
    show(stop: Landmark) {
      const s = parkSights[stop.id], at = s?.at ?? stop.at;
      if (!at || person || gone()) return;
      ride = null;
      select(null);
      const [x, y] = flat(at), distance = s ? (s.kind === "peak" ? 2500 : s.kind === "fall" ? Math.min(2600, Math.max(900, (s.height ?? 0) * 3.2)) : 3200) : 0, mine = solids().filter((o) => o.id === stop.id);
      if (!mine.length) { flyTo({ x: x / 2, z: -y / 2, distance: distance || 480, ...(s && { angle: facing(x / 2, -y / 2, distance), rise: s.kind === "peak" ? 0.08 : s.kind === "fall" ? 0.16 : 0.4 }) }); return nudge(); }
      const box = mine.reduce((o, m) => o.union(m.box), new THREE.Box3()), size = box.getSize(new THREE.Vector3()).length(), c = box.getCenter(new THREE.Vector3()), far = Math.min(stop.shape ? 2400 : 1300, Math.max(260, size * (stop.shape ? 1.5 : 2.4)));
      goTo({ x: c.x, y: c.y, z: c.z, distance: far, ...clearView(mine, c, far) });
      nudge();
    },
    /** Flies the person roaming to a stop of the tour, close enough to count. It gives false if they take over or leave. */
    async fly(stop: Landmark) {
      const who = person;
      let way = who && !gone() ? approach(stop) : null;
      if (!who || !way) return false;
      // People who prefer less motion skip the long part of the flight.
      if (still && Math.hypot(who.at.x - way.cx, who.at.z - way.cz) > 1500 && (!await who.soar(way) || person !== who || gone())) return false;
      const over = () => clearOf(who.at.x, who.at.z, way!.x, way!.z, way!.high);
      // The highest ground on the way, so the whole flight is one arc.
      const peakOf = () => { let most = -Infinity; for (let k = 0; k <= 60; k++) most = Math.max(most, city.ground(who.at.x + (way!.x - who.at.x) * k / 60, who.at.z + (way!.z - who.at.z) * k / 60)); return most + 80; }, peak = peakOf();
      let known = partsOf(stop).length, top = over(), next = performance.now() + 400;
      const mine = bound = stop, trip = who.fly(() => {
        if (gone() || person !== who) return null;
        // The buildings near the stop arrive on the way.
        if (performance.now() > next) { next = performance.now() + 400; const now = partsOf(stop).length; if (now !== known) { known = now; way = approach(stop) ?? way; top = over(); } }
        const room = known ? THERE.building : parkSights[stop.id] ? THERE[parkSights[stop.id].kind] : THERE.building * 2;
        return { ...way!, over: top, peak, left: shortOf(stop, who.at) + room * 0.1 };
      });
      wake();
      const there = await trip;
      if (bound === mine) bound = null;
      if (there && person === who) steps = { who, at: who.at.clone(), from: who.at.clone(), off: true };
      return there && person === who && !gone();
    },
    /** Starts the tour over from where someone is, so what they are already next to doesn't count at once. */
    restart() { steps = null; },
    /** Opens the page of a stop while someone roams. */
    open(stop: Landmark) { select(stop.id, false, true); },
    /** The stops that the person roaming has reached, which can be two next to each other. Only moving there counts, not appearing beside them. */
    reached(stops: Landmark[]) {
      if (!person || gone()) { steps = null; return []; }
      const p = person.at;
      // Nobody steers this far between two looks, so the map took them there.
      if (steps?.who !== person || (!bound && steps.at.distanceTo(p) > 120)) steps = { who: person, at: p.clone(), from: p.clone(), off: false };
      steps.at.copy(p);
      steps.off ||= steps.from.distanceTo(p) > 40;
      return steps.off ? stops.filter((stop) => (!bound || bound.id === stop.id) && shortOf(stop, p) < 0) : [];
    },
    /** How far a spot is from the person roaming, in meters, and how far to turn for it, in degrees clockwise. */
    toward(at: [lat: number, lon: number]) {
      if (!person || gone()) return null;
      const [x, y] = flat(at), dx = x / 2 - person.at.x, dz = -y / 2 - person.at.z, turn = Math.atan2(dx, -dz) + person.facing();
      return { meters: Math.hypot(dx, dz), turn: (Math.atan2(Math.sin(turn), Math.cos(turn)) * 180) / Math.PI };
    },
    /** Tints every building by how much is known about it. */
    needsHelp(show: boolean) { city.setHelp(show); next?.setHelp(show); wake(); },
    /** Turns the light between the houses on or off, to compare. With `now` the next picture has all of it. */
    deepen(on: boolean, now?: boolean) { city.deepen(on, now); wake(); },
    /** How far that light is, or null in a city without it. */
    depth: () => city.depth(),
    /** Moves the sun, or brings out the moon and the city's lights. Places open in the afternoon. Besides the lights with a name it takes the place of the sun at any moment, such as `{ up: 14, toward: 180 }` for noon in winter. */
    time(t: Daylight) { city.setTime(t); next?.setTime(t); wake(); },
    /** Shows the fields in spring or in summer, or with null only the photo of the ground. It gives what grows on the map and the season that the page asked for, or null where there are no fields. */
    fields(next?: import("./fields.ts").Season | null) { if (!fields) return null; if (next !== undefined) { grown = next; dress(); } return { ...fields.crops(), season: plain() ? null : grown, status: fields.status(), at: (at: [lat: number, lon: number]) => { const f = fields!.at(...spotOf(at)); return f && fields!.facts(f); } }; },
    /** Shows trees and fields on a day of the year, or with null as they always are. `crops` and `trees` name the days when each kind was sown, in bloom, ripe or without leaves. The rest follows dates that are usual in the north of Germany. Its code loads when someone first asks for it. */
    async calendar(next: import("./seasons.ts").Calendar | null) {
      calendar = next;
      if (!seasons) {
        if (!next) return;
        const [{ seasonsOf }] = await Promise.all([import("./seasons.ts"), city.warmYear(renderer)]);
        if (gone()) return;
        seasons ??= seasonsOf({ fields: (dressed) => { ofDay = dressed; dress(); }, trees: city.year });
      }
      seasons.show(calendar);
      wake();
    },
    /** The wind turbines, the oldest first and the planned ones last. `on` puts a dot over each one, `planned` shows the ones that aren't built yet, all of them or the ones whose numbers are in a list, and `choose` takes a number from the register. It gives null where there are none. */
    turbines(next: { on?: boolean; planned?: boolean | string[]; choose?: string } = {}) { if (!turbines) return null; const had = turbines.chosen; if (next.on !== undefined) turbines.show(next.on); if (next.planned !== undefined) turbines.plan(next.planned); if (had && !turbines.chosen) onTurbine?.(null); if (next.choose) { letGo(); take(turbines, next.choose, onTurbine); } return { on: turbines.on, planned: turbines.planned, /** Where they face, and on which side their doors are, as compass directions in degrees. */ facing: turbines.facing, door: turbines.door, all: turbines.all(), status: turbines.status }; },
    /** The power lines and their pylons. `on` colors them by their voltage and puts a dot over each pylon, and `choose` takes a pylon's id. It gives null where there are none. */
    power(next: { on?: boolean; choose?: string } = {}) { if (!power) return null; const had = power.chosen; if (next.on !== undefined) power.show(next.on); if (had && !power.chosen) onPylon?.(null); if (next.choose) { letGo(); take(power, next.choose, onPylon); } return { on: power.on, all: power.all(), lines: power.lines() }; },
    /** The solar plants, the oldest first and the planned ones last. `on` makes them stand out, `planned` shows the ones that aren't built yet, and `choose` takes a number from the register. It gives null where there are none. */
    solar(next: { on?: boolean; planned?: boolean; choose?: string } = {}) { if (!solar) return null; const had = solar.chosen; if (next.on !== undefined) solar.show(next.on); if (next.planned !== undefined) solar.plan(next.planned); if (had && !solar.chosen) onSolar?.(null); if (next.choose) { letGo(); take(solar, next.choose, onSolar); } return { on: solar.on, planned: solar.planned, all: solar.all(), status: solar.status }; },
    /** The city's border as a line on the ground, which `on` shows or hides. It loads when someone first asks for it, and fails when it can't be loaded. It gives null where a place doesn't offer it. */
    async border(next: { on?: boolean } = {}) {
      if (!place.borderLine) return null;
      if (next.on !== undefined) {
        borderOn = next.on;
        borderLine?.show(borderOn);
        if (borderOn && !borderLine) borderLoading ??= Promise.all([get<import("./border-line.ts").BorderFile>("border.json"), import("./border-line.ts")]).then(([file, code]) => {
          if (gone()) return;
          borderLine = code.borderLine({ file, ground: city.ground, scene: city.scene, scale: city.scale, dense, spot: spotOf });
          borderLine.show(borderOn);
          wake();
          // Without a connection it can be tried again.
        }).finally(() => { if (!borderLine) borderLoading = null; });
        wake();
        if (borderOn) await borderLoading;
      }
      return { on: borderOn };
    },
    /** The names of the streets, painted onto them, which `on` shows or hides. They load when someone first asks for them, and that fails when they can't be loaded. It gives null where nothing is known about the streets of a place. */
    async streetNames(next: { on?: boolean } = {}) {
      if (next.on !== undefined) {
        namesOn = next.on;
        streetNames?.show(namesOn);
        if (namesOn && !streetNames) namesLoading ??= Promise.all([roadFacts(), import("./street-names.ts")]).then(([facts, code]) => {
          if (gone() || !facts) return;
          streetNames = code.streetNamesOf({ facts, ground: city.surface, scene: city.scene, uniforms: { ...city.skin.uniforms, ...city.light }, defines: city.skin.defines, scale: city.scale, dense, walls, trees: city.treesKnown, streamed: streaming, still, wake });
          streetNames.cover(covers); streetNames.show(namesOn);
        }).finally(() => { if (!streetNames) { namesLoading = null; namesOn = false; } });
        wake();
        if (namesOn) { await namesLoading; wake(); if (!streetNames) return null; }
      }
      return { on: namesOn, shown: streetNames?.shown() ?? [] };
    },
    /** What of the page lies over the map right now, such as its buttons and panels, as `getBoundingClientRect` gives it. The names of the streets stay out from below it, and the signs of `streams` move beside it. A page tells it again whenever that changes. */
    covered(list: { left: number; top: number; right: number; bottom: number }[]) {
      const r = box.getBoundingClientRect(), x = (v: number) => ((v - r.left) / width) * 2 - 1, y = (v: number) => 1 - ((v - r.top) / height) * 2;
      covers = list.map((c) => ({ left: x(c.left), right: x(c.right), top: y(c.top), bottom: y(c.bottom) }));
      streetNames?.cover(covers);
      wake();
    },
    /** What a page has to tell about small things that stand on the map, such as wayside crosses. A tap on one goes to `onThing`, by its place in the list. `tall` and `wide` are meters, from the ground up and from its middle to its side. */
    things(list: { at: [lat: number, lon: number]; tall: number; wide: number }[] | null) { posts = list ?? []; },
    /** Lays areas over the whole city, for what holds for an area and not for one building, or takes them off with null. A tap then goes to `onArea`. `choose` marks one, by its place in the list, and tells `onArea` too. */
    async areas(next: { list?: import("./overlay.ts").Area[] | null; choose?: number | null }) {
      if (next.list !== undefined) { laid = next.list; dress(); }
      if (!overlay) {
        if (!laid) return;
        const { overlayOf } = await import("./overlay.ts");
        if (gone() || !laid) return;
        if (!overlay) (overlay = overlayOf({ ground: city.ground, surface: city.surface, scene: city.scene, uniforms: { ...city.skin.uniforms, ...city.light }, scale: city.scale, dense, spot: spotOf, still, wake })).show(laid);
      } else if (next.list !== undefined) overlay.show(next.list);
      if (typeof next.choose === "number") { letGo(); overlay.choose(next.choose); onArea?.(overlay.chosen); } else if (next.choose === null) overlay.choose(null);
    },
    areaStatus: () => overlay?.status() ?? null,
    /** Lets water stand on the ground, as deep as the federal maps of heavy rain say: 0 is dry, 1 the lighter rain and 2 the heavier one. It rises and sinks slowly, and foam shows which way it flows and how fast. A tap on the ground then goes to `onFlood`. Its files load when someone first asks for water, and it fails when they can't be loaded. It gives null in a place without such maps. */
    async flood(next: { level?: 0 | 1 | 2 } = {}) {
      const { terrain } = city, maps = place.flood;
      if (!maps || !terrain) return null;
      if (next.level !== undefined) wetness = next.level;
      if (wetness && !flood) {
        flooding ??= import("./flood.ts")
          .then(({ floodOf }) => floodOf({ maps, base: `${files}/flood/${maps.made}`, renderer, scene: city.scene, terrain, defines: city.skin.defines, uniforms: { ...city.light, ...city.skin.uniforms }, small: city.closeUp.small, still, dense, wake }))
          .then((made) => { if (gone()) { made.dispose(); return null; } return (flood = made); })
          // Without a connection it can be tried again.
          .finally(() => { if (!flood) flooding = null; });
        await flooding;
      }
      if (flood && flood.level !== wetness) { if (!wetness && flood.chosen) { flood.choose(null); onFlood?.(null); } flood.rise(wetness); }
      return { level: wetness, now: 0, ...flood?.status() };
    },
    /**
     * Opens the ground over the deepest borehole of a place, or closes it again: a shaft through the real layers, with a cabin. The view goes along once the cabin is below the ground.
     * `depth` sends the cabin there, in meters, and 0 brings people up again. `ride` takes it from stop to stop, and with null it stays where it is. `middle` is where the middle of the view lies, from 0 at the top to 1 at the bottom, for a page that covers a part of it. Every move goes to `onShaft`, and a tap on something in the wall to `onFind`.
     * Its files load when someone first asks for it, and it fails when they can't be loaded, also for the first ride. It gives null in a place without a `bore.json`. `scan` is the address of the scan that hangs there, for a page that shows it on its own.
     */
    async shaft(next: { on?: boolean; depth?: number; ride?: number[] | null; middle?: number } = {}) {
      if (!place.bore) return null;
      if (next.on !== undefined) sunk = next.on;
      if (sunk && !shaft) {
        digging ??= Promise.all([import("./shaft.ts"), get<import("./shaft.ts").Bore>("bore.json")])
          .then(([{ shaftOf }, bore]) => { const [x, z] = spotOf(bore.at); return shaftOf({ bore, at: { x, z }, ground: groundAt, renderer, scene: city.scene, uniforms: { ...city.skin.uniforms, ...city.light }, still, held: () => paused, small: city.closeUp.small, file: (name) => get<Blob>(`shaft/${name}`, undefined, undefined, files, (r) => r.blob()), wake, sink: city.sink, moved: (ride) => onShaft?.(ride) }); })
          .then((made) => { if (gone()) { made.dispose(); return null; } return (shaft = made); })
          // Without a connection it can be tried again.
          .finally(() => { if (!shaft) digging = null; });
        await digging;
      }
      if (!shaft) return null;
      if (shaft.wanted !== sunk) shaft.open(sunk, paint);
      if (next.middle !== undefined) shaft.place(next.middle);
      if (next.depth !== undefined) await shaft.go(next.depth);
      if (next.ride !== undefined) await shaft.ride(next.ride);
      if (!shaft) return null;
      return { ...shaft.now(), inside: shaft.inside, bore: shaft.bore, scan: (find: string) => `${files}/shaft/find-${find}${city.closeUp.small ? "-small" : ""}.glb` };
    },
    /** Lays a picture of colors over the whole land, for what changes from spot to spot, such as how hot it gets, or takes it off with null. One picture turns into the next, air can drift over it, and it can rise over the ground like a blanket. A tap then goes to `onWash`. `choose` marks a spot as if someone had tapped it. `washStatus` says which spot is marked. */
    async wash(next: { picture?: import("./wash.ts").Wash | null; choose?: [lat: number, lon: number] }) {
      const { terrain } = city;
      if (!terrain) return;
      if (next.picture !== undefined) { dyed = next.picture; dress(); }
      if (!wash) {
        if (!dyed) return;
        const { washOf } = await import("./wash.ts");
        if (gone() || !dyed) return;
        wash ??= washOf({ scene: city.scene, terrain, defines: city.skin.defines, uniforms: { ...city.light, ...city.skin.uniforms }, spot: spotOf, still, wake });
      }
      if (!dyed && wash.chosen) { wash.choose(null); onWash?.(null); }
      wash.show(dyed);
      if (next.choose) { letGo(); wash.choose(next.choose); onWash?.(next.choose); }
    },
    washStatus: () => wash?.status() ?? null,
    /** Stands houses with their gardens on the map although nobody has built them, such as what a plan would allow, or takes them away again with null. The real map stays as it is under them. `houses` alone changes only the houses on the plan that is there, such as their colors. It resolves once all of them stand. */
    async draft({ plan, houses }: { plan?: import("./draft-shapes.ts").Draft | null; houses?: import("./draft-shapes.ts").DraftHouse[] }) {
      const stones = !pictured && (houses ?? plan?.houses)?.length ? city.closeUp.stones(renderer) : null;
      if (plan !== undefined) {
        drafting = plan; drafts = plan?.houses ?? [];
        const { draftOf } = plan ? await import("./draft.ts") : {};
        if (gone() || drafting !== plan) return;
        clearDraft(); outgoing = drafted;
        drafted = plan && draftOf!({ draft: plan, ground: city.surface, scene: city.scene, renderer, camera, uniforms: { ...city.skin.uniforms, ...city.light }, defines: city.skin.defines, small: city.closeUp.small, spot: spotOf, stand: (parts, fresh) => city.closeUp.raise(parts, { fresh, pictured }), shade: () => city.shade(), rest: breath, still, over: Boolean(outgoing), wake });
        if (!plan) clearDraft();
      }
      // They may come while the plan is still on its way.
      if (houses) drafts = houses;
      const mine = drafted;
      if (stones) {
        // Houses wait no longer than a moment for the picture. If it comes later, they stand up again, as with other colors.
        let late = false;
        const dressed = stones.then((here) => { pictured = here; if (here && late && !gone() && drafted === mine) void mine?.build(drafts); });
        await Promise.race([dressed, new Promise((done) => setTimeout(done, 1500))]);
        late = true;
        if (gone() || drafted !== mine) return;
      }
      const up = drafted ? [drafted.build(drafts), ...(plan ? [drafted.lay()] : [])] : [], parts = drafted?.walls ?? null;
      // Their walls stop walks and taps, as those of the map do.
      if (parts !== looseParts) { looseParts = parts; loose = parts ? solidsOf({ ...data, buildings: [], parts, models: [] }, city.ground, true) : []; wallsChanged(); }
      await Promise.all(up);
      if (plan && drafted === mine) clearDraft();
      // Whoever roams meanwhile learns where the roofs are now that all of them stand.
      if (!gone()) wallsChanged();
    },
    draftStatus: () => drafted?.status() ?? null,
    /** Puts up pillars that say something by their height and color, such as how warm each year was, or lets them sink into the ground again with null. A new list of the same ones changes what they say, and the chosen one stays chosen. `inlays` are words on the ground beside them. `mark` makes one stand out, by its id, with its name over it, or none with null. A tap on one marks it too and goes to `onPillar`, and `choose` does the same as a tap. With `instruments` instead of a `list` they are devices that measure something, such as a weather station, each with a plate for its number. */
    async pillars(next: { list?: import("./pillars.ts").Pillar[] | null; instruments?: import("./instruments.ts").Instrument[]; inlays?: import("./pillars.ts").Inlay[]; mark?: string | null; choose?: string }) {
      if (next.list !== undefined || next.instruments) {
        const { instruments, list = null, inlays } = next, asked = instruments ?? list;
        wanting = asked;
        // The same ones that only say something else stay up.
        const told = instruments ? pillars?.kind === "instruments" && pillars.say(instruments) : list && !inlays && pillars?.kind === "pillars" && pillars.say(list);
        if (pillars?.chosen && !told) { pillars.choose(null); onPillar?.(null); }
        if (!asked) pillars?.sink();
        else if (!told) {
          const host = { ground: city.surface, scene: city.scene, uniforms: { ...city.skin.uniforms, ...city.light }, defines: city.skin.defines, spot: spotOf, still, wake };
          const make = instruments ? await import("./instruments.ts").then((m) => () => m.instrumentsOf({ ...host, list: instruments })) : await import("./pillars.ts").then((m) => () => m.pillarsOf({ ...host, list: list!, inlays }));
          if (gone() || wanting !== asked) return;
          pillars?.dispose();
          pillars = make();
          wake();
        }
      }
      if (next.mark !== undefined) pillars?.mark(next.mark);
      if (next.choose && pillars) { letGo(); take(pillars, next.choose, onPillar); }
    },
    /** Where animals of these kinds live on the map: an id for `animal` and the spot of each home. It is empty where none lives, and while they still load. */
    animals: (kinds: readonly string[]): { id: string; at: [lat: number, lon: number] }[] => fauna?.homes(kinds).map(({ id, x, z }) => ({ id, at: latLon(x, z) })) ?? [],
    /** An animal that lives on the map, by its `id` or that of its home, or null where there is none. Without an `id` it is the one that people chose. `choose` does the same as a tap on it. `keep` lets it stay where it is although nobody has chosen it, for someone who is on the way there, until it gets null. */
    animal({ id, choose: chooses, keep }: { id?: string; choose?: string; keep?: string | null }): AnimalFacts | null {
      if (!fauna) return null;
      if (keep !== undefined) fauna.keep(keep);
      if (chooses) { letGo(); take(fauna, chooses, tellAnimal); }
      const wanted = id ?? fauna.chosen, found = wanted ? fauna.find(wanted) : null;
      return found && animalFacts(found);
    },
    pillarStatus: () => pillars?.status() ?? null,
    /** Shows where the sun goes over a `day` and where it stands at a moment of it, for whoever wants to know where the sun comes from, or no longer with null. On the map it is a dome over the ground in the middle of the free part, which the page describes with `middle` and `room` as shares of the height of the map. For whoever walks it is at the sky, and houses hide it as they hide the real sun. The light itself comes from `time()`, with `exact` for shadows as they really are. Give the same `day` again while only the moment changes. */
    async sunpath(next: { day: import("./sunpath.ts").SunDay; sun: Sun; free?: { middle: number; room: number } } | null) {
      sunDay = next?.day ?? null;
      if (!next) { sunPath?.dispose(); sunPath = null; return; }
      const { sunPathOf } = await import("./sunpath.ts");
      // Another day or none may have been asked for meanwhile.
      if (gone() || sunDay !== next.day) return;
      sunPath ??= sunPathOf({ scene: city.scene, ground: city.surface, still, wake, scale: city.scale, dense });
      sunPath.show(next.day, next.sun, next.free);
    },
    /** For tests: where the dome stands and how large it is, or null while nobody sees one. */
    sunpathStatus: () => sunPath?.status() ?? null,
    /** Shows aircraft in the sky, the most important first, or none with null. The page gives a new list whenever it hears something new, and in between they fly on. A tap on one goes to `onPlane`, and `choose` does the same as a tap. `mark` lets one stand out and tells nobody, or none with null. On the map they fly at a fifth of their height, and over people who walk where they really are. */
    async planes(next: { list?: import("./planes.ts").Plane[] | null; choose?: string; mark?: string | null }) {
      if (next.list !== undefined) flights = next.list;
      if (!planes) {
        if (!flights) return;
        const { planesOf } = await import("./planes.ts");
        if (gone() || !flights) return;
        planes ??= planesOf({ scene: city.scene, uniforms: { ...city.skin.uniforms, ...city.light }, scale: city.scale, dense, ground: city.ground, low: zeroOf(data.hills, place), top: highestOf(data.hills), spot: spotOf, still, wake, tag: (text, at, tap) => tagAt(text, at, "#ffffff", tap), untag, tap: takePlane });
      }
      if (!flights) { if (planes.chosen) onPlane?.(null); planes.dispose(); planes = null; return wake(); }
      if (next.list !== undefined && planes.set(flights)) onPlane?.(null);
      if (next.mark !== undefined) planes.choose(next.mark);
      if (next.choose) takePlane(next.choose);
    },
    /**
     * The real sky at night, from a chart of the stars that the page brings along: see `Chart` in firmament.ts. What comes back takes where
     * everything stands with `show` and how it looks with `dress`, so the page works out the moment, and the viewer knows nothing about the
     * clock. Until the first `show`, and after null, the sky has stars of its own. For the light of the real moon, give it to `time()` too.
     */
    async firmament(chart: import("./firmament.ts").Chart | null) {
      firmament?.dispose(); firmament = null;
      const mine = ++charted;
      if (!chart) return null;
      const { firmamentOf } = await import("./firmament.ts");
      if (gone() || mine !== charted) return null;
      const next = await firmamentOf({ chart, renderer, camera, scene: city.scene, sky: city.pictures.uniforms, uniforms: { ...city.skin.uniforms, ...city.light }, scale: city.scale, dense, still, wake });
      if (gone() || mine !== charted) { next.dispose(); return null; }
      firmament = next;
      const { show, dress } = next;
      return { show, dress };
    },
    /** Where each of them is drawn right now, and which one is chosen, or null while nobody sees any. */
    planeStatus: () => { const now = planes?.status(); return now ? { ...now, all: now.all.map((p) => ({ ...p, at: latLon(p.x, p.z) })) } : null; },
    /** Shows streams of lights between the city and the places around it, one light for each person or whatever else they count, or lets them fade with null. They take the fastest way on `roads`, whose junctions the list names. The most important come first in the list, because there isn't room for every name. With `back` they go the other way. A tap on one, or on the name of its place, goes to `onStream`, and `choose` does the same as a tap. */
    async streams(next: { show?: Pick<import("./streams.ts").Host, "list" | "roads"> | null; back?: boolean; choose?: string }) {
      if (next.back !== undefined) backward = next.back;
      if (next.show !== undefined) {
        flowing = next.show;
        if (streams?.chosen) { streams.choose(null); onStream?.(null); }
        if (!flowing) streams?.leave();
        else {
          const { streamsOf } = await import("./streams.ts");
          if (gone() || flowing !== next.show) return;
          streams?.dispose();
          streams = streamsOf({ ...flowing, left: drivesLeft(place.id), ground: city.surface, decks: data.decks ?? [], reach: place.reach, scene: city.scene, uniforms: { ...city.skin.uniforms, ...city.light }, scale: city.scale, dense, spot: spotOf, still, wake, tag: (text, at, tap) => tagAt(text, at, "#ffffff", tap), untag, tap: takeStream });
        }
      }
      if (flowing) streams?.turn(backward);
      if (next.choose && flowing && streams) takeStream(next.choose);
    },
    /** How many lights there are and how many are on their way, which stream is chosen, how far each shows and which way they go, or null while nobody sees any. */
    streamStatus: () => streams?.status() ?? null,
    /** Lays colors on roofs, for what holds for a single roof, or takes them off with null. A tap on a building then goes to `onRoof`. */
    async roofs(next: import("./roof-paint.ts").PaintedRoofs | null) {
      painted = next;
      if (!roofPaint) {
        if (!painted) return;
        const { roofPaintOf } = await import("./roof-paint.ts");
        if (gone() || !painted) return;
        roofPaint ??= roofPaintOf({ scene: city.scene, uniforms: { ...city.skin.uniforms, ...city.light }, still, wake });
      }
      roofPaint.show(painted);
    },
    roofStatus: () => roofPaint?.status() ?? null,
    /** Shows the land as an old map or photo has it, without what stands there today, or today again with null. `houses` puts today's houses on the old ground. It gives the years there are, from the oldest on, and the one that shows, or null in a place without any. */
    async past(next: { year?: string | null; houses?: boolean } = {}) {
      const { past } = place;
      if (!past || !city.bygone) return null;
      if (next.year !== undefined) wish.year = next.year;
      if (next.houses !== undefined) wish.houses = next.houses;
      if (next.year && !olden) {
        const { pastOf } = await import("./past.ts");
        if (gone()) return null;
        olden ??= pastOf(city.bygone, files, past, renderer, still);
      }
      if (olden) olden.houses = wish.houses;
      if (olden && next.year !== undefined) {
        // While its code was on the way, someone may have asked for another year, or for today.
        const put = await olden.load(wish.year);
        if (put && !gone()) {
          olden.cover(paint, camera.position);
          put();
          // The light between the houses knows only today's trees.
          city.deepen(wish.year === null);
          // What was chosen may not stand there any more.
          letGo();
        }
      }
      wake();
      return { years: past.years, year: olden?.year ?? null, houses: olden?.houses ?? false };
    },
    /** The routes for cycling and walking. `show` lays the ones of a kind on the ground, or none with null, and `choose` takes the id of a route or the number of a junction, or null to let it go. It gives null where there are none. */
    trails(next: { show?: import("./trails.ts").TrailKind | null; choose?: string | null } = {}) { if (!trails) return null; const had = trails.chosen; if (next.show !== undefined) trails.show(next.show); if (next.choose === null) trails.choose(null); if (had && !trails.chosen) onTrail?.(null); if (next.choose) { letGo(); onTrail?.(trails.choose(next.choose)); } return { on: trails.on, chosen: trails.chosen, ...trails.all(), status: trails.status }; },
    /**
     * Tours of dustcarts. `show` lays the streets of their districts on the ground with their carts, or takes them away with null. `at` sets their
     * clock, in seconds from the start of the tours, and `play` lets it run: as fast as in life close by, and faster from far above. With `ride`, the
     * view stays with the cart of a district until someone moves the map. `meetRound` says from where. A tap on a street or a cart goes to `onRound`,
     * and `choose` does the same as such a tap.
     */
    async rounds(next: { show?: import("./rounds.ts").Rounds | null; at?: number; play?: boolean; ride?: number; choose?: import("./rounds.ts").RoundTap | null }) {
      if (next.show !== undefined) touring = next.show;
      if (!rounds) {
        if (!touring) return;
        const { roundsOf } = await import("./rounds.ts");
        if (gone() || !touring) return;
        rounds ??= roundsOf({ file: touring.file, renderer, ground: city.surface, decks: data.decks ?? [], scene: city.scene, uniforms: { ...city.skin.uniforms, ...city.light }, defines: city.skin.defines, small: city.closeUp.small, scale: city.scale, dense, bodies: carts, rest: breath, still, wake });
      }
      if (next.show !== undefined) { if (rounds.chosen) { rounds.choose(null); onRound?.(null); } await rounds.show(touring); }
      // They can be gone by now.
      if (gone() || !rounds) return;
      rounds.set(next);
      const { ride: district } = next;
      if (district !== undefined && rounds.cart(district)) { letGo(); follows = false; ride = { at: () => rounds?.cart(district) ?? null }; nudge(); }
      if (next.choose !== undefined) { letGo(); onRound?.(rounds.choose(next.choose)); }
    },
    /** Where someone best joins the cart of a district, shortly before its next halt or before its first one on the street `along`: `at` for the clock of `rounds`, and the view of the cart at that moment. A page flies there and then rides along. Null when that cart isn't out. */
    meetRound(district: number, along?: string) {
      const at = rounds?.meets(district, along) ?? null, to = at === null ? null : rounds!.cart(district, at);
      return to && { at: at!, pose: behind(to.x, to.z, to.turn, BEHIND_CART, 3) };
    },
    /** How far the tours of `rounds` are, and for each cart where it is and how many of its bins are empty. */
    roundStatus() { const now = rounds?.status(); return now ? { ...now, carts: now.carts.map((c) => ({ ...c, at: latLon(...c.at) })) } : null; },
    /** For tests: where a spot `high` meters above the ground is on the screen, from -1 to 1 each way, and how many meters in front of it something else is drawn. Only with `closest`. */
    inFront(x: number, z: number, high: number) {
      const spot = new THREE.Vector3(x, groundAt(x, z) + high, z), v = spot.clone().project(camera), first = probe && v.z < 1 && seenAt((v.x * 0.5 + 0.5) * width, (0.5 - v.y * 0.5) * height);
      return { x: v.x, y: v.y, away: camera.position.distanceTo(spot), hidden: first ? Math.max(0, camera.position.distanceTo(spot) - camera.position.distanceTo(first)) : 0 };
    },
    /** The charging stations. `on` puts a dot over each one, `states` is what each charging point last said, by its number, or null without live data, and `choose` takes the id of a station. It gives null where there are none. */
    charging(next: { on?: boolean; states?: ReadonlyMap<string, import("./charging.ts").PointState> | null; choose?: string } = {}) { if (!charging) return null; const had = charging.chosen; if (next.on !== undefined) charging.show(next.on); if (next.states !== undefined) charging.hear(next.states); if (had && !charging.chosen) onCharging?.(null); if (next.choose) { letGo(); take(charging, next.choose, onCharging); } return { on: charging.on, chosen: charging.chosen, all: charging.all(), status: charging.status }; },
    /** Shows roadworks, closed lanes and jams on the motorways, as they are right now, in place of those from before. Cars slow down and change lanes there. `choose` marks one of them. Give an empty list to take all away. It gives those that are on this map. */
    async road(next: { events?: import("./road-events.ts").RoadEvent[]; choose?: string } = {}) {
      if (next.events) { roadNews = next.events; if (!roadNews.length) roadPick = null; }
      // What someone chooses while the news still loads waits for it.
      if (next.choose) { letGo(); roadPick = next.choose; }
      if (next.events && (road || next.events.length)) {
        const { roadOf } = await import("./road.ts");
        // Newer events may have come while this was loading.
        if (gone() || roadNews !== next.events) return road?.all() ?? [];
        road ??= roadOf({ routes: city.routes, ground: city.surface, scene: city.scene, skin: city.skin, scale: city.scale, dense, spot: from, from: latLon, wake, rest: breath });
        const had = road.chosen, told = road.tell(next.events);
        city.heed(road.parts());
        if (had && !road.chosen) onRoad?.(null);
        await told;
      }
      if (roadPick && road && !gone()) { const id = roadPick; roadPick = null; onRoad?.(road.choose(id)); }
      return road?.all() ?? [];
    },
    /** Shows the ways of these bus lines on the map, by their number, of all lines with true, or none with false. It gives false where there are no buses. */
    busLines(show: boolean | string[]) {
      if (!buses) return false;
      buses.always(show === false ? [] : buses.file.lines.flatMap((l, i) => (show === true || show.includes(l.ref) ? [i] : [])));
      busInfo?.close();
      wake();
      return true;
    },
    /** The time of day of the traffic, in seconds after midnight, and how many vehicles are on the streets. With a number, the time is set to it first, for pictures and tests. Null where nothing was counted. */
    trafficAt(clock?: number) { const at = city.trafficClock(clock); if (clock !== undefined) wake(); return at === null ? null : { clock: at, vehicles: city.trafficState.filter((c) => c.seen).length }; },
    /** What closes the card of a stop or a bus, or null while none is open. */
    busCard: () => (busInfo?.what ? busInfo.close : null),
    /** Every bus that is out right now. With a number, the timetable's clock is set to it first, in seconds after midnight, for pictures and tests. */
    buses(clock?: number, pace?: number) { if (!buses) return null; const at = buses.clock(clock, pace); wake(); return { clock: at, buses: buses.buses(), lines: buses.lines(), open: (what: import("./buses.ts").What) => { busInfo?.open(what); }, enter: () => busInfo?.enter() ?? false, stops: buses.file.stops.map((s, i) => ({ stop: i, name: s.name, letter: s.letter, at: latLon(s.at[0] / 10, -s.at[1] / 10) })) }; },
    /** What people can get into around a spot, at most `reach` meters away: the next train of each route and the next bus of each line, with where they go and when they leave there, in seconds after midnight, and the motorways, with the way that their cars go, as a compass direction. */
    timetable(starts: number[][], trains: import("./rails.ts").ScheduledTrain[], ids?: Map<string, string>) {
      buses?.schedule(starts, ids);
      city.rails()?.schedule(trains);
      wake();
    },
    rides(at: [lat: number, lon: number], reach = 400) { const [x, z] = spotOf(at); return { trains: city.rails()?.leaving(x, z, reach) ?? [], buses: buses?.leaving(x, z, reach) ?? [], cars: city.motorways(x, z, reach) }; },
    /**
     * Gets a seat in a train, a bus or a car that drives by itself, from the list of `rides`. The train or bus waits at the stop closest to the spot `at`, and leaves a moment later. Without a spot, someone gets into a bus that is out right now.
     * A page flies to `pose()`, which goes along with it, and then calls `ride()`. The view stays behind it, and with true people look out of its front. They can look around meanwhile. The ride ends with `leave()`, when the page moves the view, or when the vehicle leaves the map. Then `ended` hears whether it was that.
     */
    async board(what: import("./aboard.ts").Wish, at?: [lat: number, lon: number], ended?: (over: boolean) => void) {
      const { BEHIND, windshield } = await import("./aboard.ts");
      aboard?.getOff(false);
      if (gone() || person || vehicle || loadingVehicle || enteringStreet) return null;
      left?.boarded.leave(); left = null;
      const track = "track" in what && what.track;
      const kind = "train" in what ? "train" : "bus" in what ? "bus" : "car", [x, z] = at ? spotOf(at) : [goal.x, goal.z], boarded = "train" in what ? city.rails()?.board(what.train, x, z) : "bus" in what ? buses?.board(what.bus, at && { x, z }, what.departure) : city.boardCar(what.car, x, z);
      if (!boarded) return null;
      left = { boarded, rest: WAITS };
      wake();
      const trip: NonNullable<typeof aboard> = {
        seat: null, front: null,
        at(flow) { const s = (trip.seat = boarded.seat(flow)); return s && { x: s.x, y: s.y, z: s.z, turn: s.heading }; },
        getOff(over) {
          lookOut(false);
          aboard = null;
          if (ride === trip) ride = null;
          if (track) boarded.leave();
          else left = { boarded, rest: STAYS, off: true };
          ended?.(over);
        },
      };
      const chase = track ? { distance: kind === "train" ? 105 : 44, rise: 0.53, beside: 0.63 } : BEHIND[kind];
      const seen = () => { const s = boarded.seat(); return s && behind(s.x, s.z, s.heading, chase, chase.distance * 0.15 + s.y - level(s.x, s.z)); };
      let last = seen();
      if (!last) { boarded.leave(); left = null; return null; }
      /** Looks out of the front, or back at it from behind. */
      const lookOut = (on: boolean) => {
        if (on === Boolean(trip.front)) return;
        trip.front = on ? windshield() : null;
        vehicle = on ? { frame: trip.front!.frame(trip.seat!, 0), remove: () => trip.getOff(false) } : null;
        if (!on) { city.cancelTreesPrep(); Object.assign(cam, goal); }
        city.close(on);
        resize();
        wake();
      };
      return {
        preview: Boolean(track && (boarded.preview ?? true)),
        /** The view from behind it. Once it has left the map, that is the last one. */
        pose: () => (last = seen() ?? last),
        ride(front = false) {
          if (aboard !== trip) { aboard?.getOff(false); if (person || vehicle || !(trip.seat = boarded.seat())) return false; select(null); follows = false; left = null; ride = aboard = trip; }
          lookOut(front);
          nudge();
          return true;
        },
        /** Whether someone looks out of the front. */
        get front() { return aboard === trip && Boolean(trip.front); },
        leave() { if (aboard === trip) trip.getOff(false); else if (left?.boarded === boarded && !left.off) { boarded.leave(); left = null; } },
      };
    },
    /** Holds everything still that moves by itself: cars, buses, trains, clouds, water, plants and rotors. Buses and trains catch up with the clock every half a minute, as for people who prefer less motion. */
    pause(on: boolean) { paused = on; wake(); },
    /** Draws at most so many pictures a second, or none at all with 0, to save the battery of a phone that nobody touches. Without a number it draws as many as the screen shows. */
    pace(fps = Infinity) {
      if (most === fps) return;
      most = fps;
      if (most) return wake();
      halt();
    },
    /** Rain or snow as in a picture book, or with numbers the weather that there really is, which also turns the wind turbines. */
    weather(w: Weather) { weather = w; city.setWeather(w); next?.setWeather(w); turbines?.blow(effectsOf(w).wind); wake(); },
    /** Draw an externally simulated vehicle. The caller supplies every position and decides when to move. */
    async attachVehicle(url: string, mountRoad: (scene: THREE.Scene, center: [number, number]) => () => void) {
      aboard?.getOff(false);
      if (gone() || vehicle || loadingVehicle || person || enteringStreet || outlook) throw new Error("A street view is already in use.");
      loadingVehicle = true;
      let assetURL: string | undefined, car: import("./explore/car.ts").Car | undefined, unmountRoad: (() => void) | undefined;
      try {
        const signal = AbortSignal.any([life.signal, AbortSignal.timeout(20_000)]);
        const [{ loadCar }, asset] = await Promise.all([import("./explore/car.ts"), fetch(url, { signal }).then(async (response) => {
          if (!response.ok) throw new Error(`${url} could not be loaded (${response.status})`);
          return response.blob();
        })]);
        life.signal.throwIfAborted();
        assetURL = URL.createObjectURL(asset);
        creatingVehicle = true;
        car = await loadCar(assetURL, renderer, city.light, "#dc381f");
        life.signal.throwIfAborted();
        const coupe = car;
        unmountRoad = mountRoad(city.scene, [...place.center]);
        life.signal.throwIfAborted();
        const state = {
          frame: null as VehicleFrame | null,
          remove() {
            if (vehicle !== state) return;
            vehicle = null;
            try { unmountRoad?.(); } finally {
              coupe.dispose();
              if (!gone()) {
                city.cancelTreesPrep();
                city.close(false);
                if (state.frame) {
                  Object.assign(goal, { x: state.frame.x, z: state.frame.z });
                  limit();
                  Object.assign(cam, goal);
                }
                resize();
                wake();
              }
            }
          },
        };
        coupe.group.visible = coupe.jets.visible = false;
        city.scene.add(coupe.group, coupe.jets);
        vehicle = state;
        return {
          pose(pose: VehiclePose) {
            if (vehicle !== state || gone()) return;
            const first = !state.frame, ride = vehicleFrame(place.center, pose);
            state.frame = ride;
            if (first) {
              city.close(true);
              coupe.group.visible = coupe.jets.visible = true;
              resize();
            }
            coupe.pose(pose.dt, { x: ride.x, y: ride.y, z: ride.z, heading: ride.heading, slope: ride.slope, speed: pose.speed, wheel: pose.wheel, high: 0, air: false, hovering: false, boost: false, rising: 0 });
            chase(ride);
            updateDemand();
            wake();
          },
          ready() {
            const ride = state.frame;
            return Boolean(ride && vehicle === state && !gone() && !assembly.assembling && !coming?.busy()
              && ride.x >= west && ride.x <= east && ride.z >= -north && ride.z <= -south && safety(ride.x, ride.z));
          },
          remove: state.remove,
        };
      } catch (error) {
        try { unmountRoad?.(); } finally { car?.dispose(); }
        throw error;
      } finally {
        if (assetURL !== undefined) URL.revokeObjectURL(assetURL);
        creatingVehicle = loadingVehicle = false;
        if (rendererClosing) disposeRenderer();
      }
    },
    /** Puts a person in the city, on the street nearest to a spot, to the place's own starting spot, or to the middle of the view if someone has moved it. Facing is a compass direction in degrees. With a stop of the tour, they start in the air a short flight from it. With `where`, they arrive exactly at the spot, at that height above the sea and looking that way, as someone who was invited there. */
    async explore(folder: string, avatar: string, at?: [lat: number, lon: number], facing = 0, stop?: Landmark, where?: { y: number; facing: number }) {
      aboard?.getOff(false);
      if (person || enteringStreet || vehicle || loadingVehicle || outlook || gone()) return null;
      const request = ++entering, cancelled = () => gone() || entering !== request;
      enteringStreet = true;
      try {
        const [{ explorer }] = await Promise.all([import("./explore/index.ts"), streaming ? undefined : complete()]);
        if (cancelled()) return null;
        const own = !at && place.walk && Math.hypot(goal.x - home.x, goal.z - home.z) < 1 ? place.walk : null, start = at ?? own?.at, spot = start && flat(start), way = own?.facing ?? facing;
        select(null);
        const high = stop && approach(stop), solid = streaming ? [] : walls();
        const next = await explorer({ buses: () => buses, stands: () => things, parked: () => parked, tunnels: data.hills?.tunnels, pits: data.hills?.pits, city, renderer, solids: solid, street: streaming ? streetLoading : undefined, cancelled, gentle, crops: () => fields, bumps: () => (bumps ??= place.bumps ? large<import("./explore/bumps.ts").BumpsFile | null>("bumps.json", null).catch(() => (bumps = null)) : Promise.resolve(null)), decks: data.decks ?? [], floors: data.floors, deckPaths: data.deckPaths, green: data.green, roads: data.roads, reach: place.reach, highest: highestOf(city.hills), left: drivesLeft(place.id), shops: (shops ??= large<ShopFile | null>("street.json", null).catch(() => null)), spot: (a) => { const [x, y] = flat(a); return [x / 2, -y / 2]; } }, folder, avatar, where && spot ? { x: Math.max(-place.reach, Math.min(place.reach, spot[0] / 2)), z: Math.max(-place.reach, Math.min(place.reach, -spot[1] / 2)), facing: where.facing, exact: true, high: where.y - zeroOf(data.hills, place), hold: true } : high ? { ...high, exact: true } : spot ? { x: spot[0] / 2, z: -spot[1] / 2, facing: (-way * Math.PI) / 180, exact: Boolean(own), rise: own?.rise } : { x: goal.x, z: goal.z, facing: goal.angle });
        if (cancelled()) { next?.leave(); return null; }
        if (!next) return null;
        if (shaft?.inside) shaft.up(paint);
        person = next;
        // More walls may have come while the figure was loading.
        if (!streaming && walls() !== solid) person.resurface(walls());
        city.close(true);
        resize(); wake();
        return person;
      } finally {
        if (entering === request) enteringStreet = false;
      }
    },
    /** Shows the city in a headset, for whoever is roaming. Call it right from a click, because browsers ask for one. `help` names the controls, and `ended` is told when they take it off. It gives false when it didn't start. */
    async wear(help: string, ended: () => void) {
      if (!person || worn || gone() || !navigator.xr) return false;
      const session = await navigator.xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor", "layers"] }), who = person;
      if (!who || worn || gone()) { await session.end().catch(() => {}); return false; }
      worn = session;
      cancelAnimationFrame(frame); frame = 0;
      session.addEventListener("end", () => {
        // After three.js has given the page its own size back.
        setTimeout(() => {
          if (worn !== session) return;
          if (headset) takeOff();
          worn = null;
          if (!gone()) { resize(); wake(); }
          ended();
        }, 0);
      });
      try {
        const { wear: put } = await import("./explore/vr.ts"), made = await put({ session, renderer, scene: city.scene, camera, person: who, help });
        // They left the street, or took it off, while it was getting ready.
        if (person !== who || worn !== session || gone()) { made.remove(); await session.end().catch(() => {}); return false; }
        headset = made;
        before = performance.now();
        renderer.xr.setAnimationLoop(() => { if (person && headset) draw(performance.now()); });
        return true;
      } catch (error) {
        renderer.xr.enabled = false;
        await session.end().catch(() => {});
        throw error;
      }
    },
    /** Takes the headset off from the page. */
    unwear() { if (headset) takeOff(); },
    /** Draws a small map of the same city on a canvas while someone walks. A click on it takes them there. */
    async map(canvas: HTMLCanvasElement, onGo?: () => void, /** Cities someone can go on to, named at the edge of the large map. */ next: { id: string; name: string; center: [number, number] }[] = [], /** Goes to another map: a city, or a spot past the edge of this one. */ onLeave?: (at: [lat: number, lon: number], city?: string) => void): Promise<SmallMap | null> {
      const { smallMap } = await import("./explore/map.ts"), who = person;
      if (!who || gone()) return null;
      return smallMap(canvas, data, streaming ? walls : walls(), (b) => ({ name: edits.buildings[b]?.name ?? facts[b]?.name, known: Boolean(facts[b]?.wikidata) }), place.reach, {
        at: who.at, facing: who.facing,
        leave(x, z, city) { if (person === who && !gone()) onLeave?.([place.center[0] - z / 111320, place.center[1] + x / (111320 * Math.cos((place.center[0] * Math.PI) / 180))], city); },
        go(x, z) {
          const go = () => {
            if (person !== who || gone()) return;
            retryStreet = null;
            void who.go(x, z).then((arrived) => {
              if (person !== who || gone()) return;
              if (!arrived) { if (streetFailed) retryStreet = go; return; }
              // A short fade, so the new street doesn't jump into view.
              if (!still) view.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: "ease-out" });
              onGo?.();
            });
          };
          go();
        },
      }, next.map(({ id, name, center }) => { const [x, y] = flat(center); return { id, name, x: x / 2, y: -y / 2 }; }));
    },
    /** Pause hidden maps. Keep the other side of this crossing for a return trip. */
    rest(on: boolean, keep?: string) {
      if (resting === on) return;
      resting = on;
      if (on) {
        next?.park(keep);
        halt();
      } else if (person && !gone()) {
        // Paint the transferred camera before the layer is revealed. No time
        // elapsed in this map while it was parked at its starting position.
        view.style.transition = "none";
        before = performance.now();
        draw(before);
      } else wake();
    },
    /** The person as another map needs them: where they are on Earth, and everything they are doing. */
    pass(): (Omit<Passing, "x" | "z"> & { at: [lat: number, lon: number] }) | null {
      // With a headset on, people stay in this map.
      if (!person || worn || gone()) return null;
      const { x, z, ...rest } = person.pass(), low = zeroOf(data.hills, place);
      return { ...rest, y: rest.y + low, from: rest.from + low, at: [place.center[0] - z / 111320, place.center[1] + x / (111320 * Math.cos((place.center[0] * Math.PI) / 180))] };
    },
    /** The person roaming here, if there is one. */
    walker: () => person,
    /** What other people at this map see of the person: where they are on Earth, and how they get around. */
    presence(): Presence | null {
      const p = this.pass();
      return p && { lat: p.at[0], lon: p.at[1], y: p.y, turn: p.turn, air: p.air, hover: p.air && p.pack, way: p.way, coat: p.coat };
    },
    /** Shows another person who roams this map, or moves them. `car` is the file of the car. */
    meet(id: string, avatar: string, { lat, lon, y, ...how }: Presence, car: string, name = "") {
      const [e, n] = flat([lat, lon]);
      person?.meet(id, avatar, { ...how, x: e / 2, y: y - zeroOf(data.hills, place), z: -n / 2 }, car, name);
    },
    /** Puts the person on the street nearest to a spot. */
    async visit(at: [lat: number, lon: number]) {
      const [x, y] = flat(at), done = await person?.go(x / 2, -y / 2);
      wake();
      return Boolean(done);
    },
    /** The same traffic appears in the neighbor's picture and in its own map. */
    traffic(id: string) { return id === place.id ? city.trafficState : next?.traffic(id); },
    /** Puts the person already waiting in this map exactly where they were in another one. */
    take({ at, ...rest }: Omit<Passing, "x" | "z"> & { at: [lat: number, lon: number] }, from?: { place: Place; traffic(id: string): Car[] | undefined }) {
      if (from) {
        const ahead = from.traffic(place.id), behind = from.traffic(from.place.id);
        if (ahead) city.resumeTraffic(ahead);
        if (behind) next?.resumeTraffic(from.place.id, behind);
      }
      const [x, y] = flat(at), low = zeroOf(data.hills, place);
      person?.take({ ...rest, x: x / 2, z: -y / 2, y: rest.y - low, from: rest.from - low });
      wake();
    },
    /** Goes back to the map, above where the person was. */
    leave() {
      entering++;
      enteringStreet = false;
      retryStreet = null;
      streetFailed = false;
      cancelLanding();
      reportError();
      if (!person) { wake(); return; }
      collisionSquares = [];
      collisionSolids = [];
      ride = null;
      flyTo({ x: person.at.x, z: person.at.z, ...(closest && { distance: Math.max(NEAREST, goal.distance) }) });
      takeOff();
      person.leave(); person = null;
      city.close(false);
      resize(); wake();
    },
    remove() { life.abort(); dispose(); },
  };
}
