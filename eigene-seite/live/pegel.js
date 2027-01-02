// What our own sensors measure: how high the water stands, what the weather is like and how wet the soil is. They send over The Things Network, a radio network for sensors, and that
// hands on each message to a program of its own, sammler/sammler.js, which keeps all of them in the database `oelde-verlauf` (D1). From
// there this file reads the last day, and it never writes. README.md says how to set it up, under "Live-Daten".
//
// The database holds the bytes as the sensor sent them. What they mean is read here each time anew, so a mistake in it can be put
// right for all the time before too.

/** How far back the values go, in milliseconds. The page shows as much, see SPAN in seite/pegel.js. */
export const SPAN = 86_400_000;
/** What a sensor said last still goes out when it is older than that, up to so many milliseconds. So the page can tell one that fell silent from one that has never said anything. */
const KEPT = 7 * SPAN;

/** The bytes of a message, or nothing when it has fewer than `least`. The decoder that someone set in The Things Network can be wrong or missing, so what we know how to read is read here. */
const bytesOf = ({ frm_payload: raw }, least) => {
  if (typeof raw !== "string" || !/^[A-Za-z0-9+/]+={0,2}$/.test(raw) || raw.length % 4) return null;
  const plain = atob(raw), bytes = new Array(plain.length);
  for (let i = 0; i < plain.length; i++) bytes[i] = plain.charCodeAt(i);
  return bytes.length < least ? null : bytes;
};
/** Takes numbers out of a message bit by bit: how many bits the next one has, or a minus for bits that nobody needs. A day has a thousand messages and Cloudflare gives 10 ms for all of them, so it counts instead of writing the bits out as text. */
const bitsOf = (bytes, sizes) => {
  const found = [];
  let from = 0;
  for (const size of sizes) {
    const to = from + Math.abs(size);
    if (size > 0) { let n = 0; for (let i = from; i < to; i++) n = n * 2 + ((bytes[i >> 3] >> (7 - (i & 7))) & 1); found.push(n); }
    from = to;
  }
  return found;
};

/**
 * How many centimeters an Apollon-Q of Sentinum looks down to the water, null when it saw none. The distance stands at byte 7 and whether
 * it is valid at byte 9: https://docs.sentinum.de/en/apollon-q-t/r/tr-dataconverter-en. What The Things Network made of ours in December
 * 2026 was off by one byte, 12288 instead of 304 mm. Ours is still being tried out, so DEVICES leaves it out until it hangs where it belongs.
 */
export const apollon = (up) => { const bytes = bytesOf(up, 10); return bytes ? (bytes[9] ? null : (bytes[7] * 256 + bytes[8]) / 10) : undefined; };

/**
 * How many centimeters an LDDS75 of Dragino looks down to the water, by sound and by some 1.4 cm wrong at this height. It sees nothing closer than 28 cm or farther than 7.5 m, and says 20 mm then, or 0 without its probe:
 * https://wiki.dragino.com/xwiki/bin/view/Main/User%20Manual%20for%20LoRaWAN%20End%20Nodes/LDDS75%20-%20LoRaWAN%20Distance%20Detection%20Sensor%20User%20Manual/
 */
export const ldds = (up) => { const bytes = up?.f_port === 2 ? bytesOf(up, 5) : null, mm = bytes && bytes[2] * 256 + bytes[3]; return bytes ? (mm < 280 || mm > 7500 ? null : mm / 10) : undefined; };

/** How often the bucket of a MeteoRain Gen2 of Barani has tipped so far, from 0 to 4095 and around again. https://www.baranidesign.com/faq-articles/2026/6/23/barani-meteox-iot-pro-gen2-gt-allmeteo-via-akenza-master-guide */
export const meteorain = (up) => { const bytes = bytesOf(up, 6); return bytes ? bitsOf(bytes, [-9, 12])[0] : undefined; };

/**
 * The air around a MeteoHelix of Barani over ten minutes: degrees, percent of humidity, pressure at its own height in hectopascals and sunlight in
 * watts per square meter. A number whose bits are all 1 is one that it couldn't measure, and then it is null here:
 * https://www.baranidesign.com/meteohelix-message-decoder. Its counter of rain stays at 0, because no rain gauge hangs on ours.
 */
export const helix = (up) => {
  const bytes = bytesOf(up, 11);
  if (!bytes || bytes[0] >> 6 !== 1) return undefined;
  const [warm, wet, heavy, sunny] = bitsOf(bytes, [-7, 11, -12, 9, 14, 10]), known = (n, bits, of) => (n === 2 ** bits - 1 ? null : tenth(of));
  return [known(warm, 11, warm / 10 - 100), known(wet, 9, wet / 5), known(heavy, 14, heavy / 20 + 500), known(sunny, 10, sunny * 2)];
};

/**
 * How many percent of the soil around a Dragino SE01 are water, null when it says exactly 0, as one that has lost its probe does (`oelde-dragino-se01-02` in December 2026). Only messages on
 * port 2 have numbers of right now: https://wiki.dragino.com/docs/LoRaWAN-End-Node/soil-agriculture-sensors/se01-lb/
 */
export const soil = (up) => { const bytes = up?.f_port === 2 ? bytesOf(up, 11) : null, wet = bytes && (bytes[4] * 256 + bytes[5]) / 100; return !bytes || wet > 100 ? undefined : wet ? tenth(wet) : null; };

const tenth = (n) => Math.round(n * 10) / 10;
const VARIES = 60, steady = (from, gust, varied) => (varied > VARIES ? gust : from) % 360;
/**
 * The wind of a MeteoWind of Barani over ten minutes: how fast on average, its strongest gust of three seconds, both in meters a second, and
 * from which direction in degrees. The first kind sends 10 bytes with speeds: https://www.baranidesign.com/iot-wind-open-message-format.
 * The second kind sends how often its cups turn in a second, and the speed comes from the calibration of cups made since 2023. Its guide
 * shows 14 bytes: https://www.baranidesign.com/faq-articles/2026/6/23/meteowind-gen2-gt-allmeteo-via-akenza-integration-guide. Ours sends 12
 * that begin the same way. That is DEDUCED from five messages of 31 December 2026, in which every number made sense. The decoder in The
 * Things Network took them for something else and said 161 km/h.
 * Between buildings the wind can turn so much that its mean direction says nothing. Each message also says by how many degrees it varied, and
 * from where the strongest gust came, which stays much the same. So beyond `VARIES` degrees that one counts.
 */
export const meteowind = (up) => {
  const bytes = bytesOf(up, 10);
  if (bytes?.length === 10) { const [mean, more, ...ways] = bitsOf(bytes, [-11, 9, 9, -17, 9, 9, 7]); return [tenth(mean / 10), tenth((mean + more) / 10), steady(...ways)]; }
  if (bytes?.length !== 12 && bytes?.length !== 14) return undefined;
  const [mean, more, ...ways] = bitsOf(bytes, [-9, 12, 9, -25, 9, 9, 8]), speed = (turns) => (turns ? tenth(-0.00065 * turns * turns + 0.675 * turns + 0.2) : 0);
  return [speed(mean * 0.02), speed(mean * 0.02 + more * 0.1), steady(...ways)];
};

/**
 * The sensors by the ids that seite/pegel.js knows them by.
 *   device  the "End device ID" in The Things Network
 *   read    takes what it measured out of its `uplink_message`: centimeters of water, for a sensor that hangs over it centimeters down to it, or whatever seite/pegel.js can read. Null when the sensor says that it couldn't measure, undefined when the message has nothing
 *   decoded whether `read` needs what the decoder in The Things Network made of the message, and not only its bytes. The database sends it along only then
 *   range   only for a probe in the water: the lowest and the highest in centimeters that it can measure. What lies on these two or beyond is no height, but it does say that the last height no longer holds
 * The first one is a Dragino PS-LB, a probe that lies in the water of the cistern and feels its pressure, up to 5 m deep and by 1 cm wrong, so that one that lies dry may say a little more than 0.
 * It sends once an hour. https://wiki.dragino.com/docs/LoRaWAN-End-Node/flow-pressure-weight-sensors/ps-lb-ps-ls/
 * All are known from real messages of 31 December 2026.
 */
export const DEVICES = {
  arena: { device: "oelde-dragino-ps-01", decoded: true, read: ({ decoded_payload: said }) => said?.Water_deep_cm ?? undefined, range: [2, 500] },
  wehr: { device: "ldds75-001", read: ldds },
  "luft-1": { device: "meteohelix001", read: helix },
  "regen-1": { device: "meteorain-002", read: meteorain },
  "wind-1": { device: "meteowind-001", read: meteowind },
  "luft-2": { device: "meteohelix002", read: helix },
  "regen-2": { device: "meteorain-003", read: meteorain },
  "wind-2": { device: "meteowind-002", read: meteowind },
  eiswiese: { device: "oelde-dragino-se01-03", read: soil },
  benningloh: { device: "oelde-dragino-se01-04", read: soil },
  moorwiese: { device: "oelde-dragino-se01-05", read: soil },
};

/** What a sensor measured, null when it couldn't, or undefined when the message has nothing. `up` is its `uplink_message`. */
export function measured({ read, range }, up) {
  const said = up && read(up);
  if (said === null || !range) return said;
  if (typeof said !== "number") return undefined;
  return said > range[0] && said < range[1] ? tenth(said) : null;
}

/** Every message of the last day, and of a sensor that has been silent for longer its last one. The key of the table is `sensor, zeit`, so the database reads only these lines and not the whole history, which the free plan would soon refuse. */
const ASK = `SELECT m.sensor, m.zeit, m.port, m.roh, CASE WHEN s.value IN (SELECT value FROM json_each(?4)) THEN m.gelesen END AS gelesen FROM json_each(?1) AS s CROSS JOIN messung AS m
  ON m.sensor = s.value AND m.zeit >= max(?3, min(?2, (SELECT max(zeit) FROM messung WHERE sensor = s.value))) ORDER BY m.sensor, m.zeit`;

/** A line of the table in the form of the `uplink_message` that it was made from. */
const messageOf = ({ port, roh, gelesen }) => ({ f_port: port, frm_payload: roh, decoded_payload: gelesen ? JSON.parse(gelesen) : undefined });
/** What a sensor measured, as `[time, value]`, the oldest first. Messages without a measurement are left out. Null says from when on it could not measure, so one is enough until the next number. */
function seriesOf(device, lines) {
  const list = [];
  for (const line of lines) {
    const value = measured(device, messageOf(line));
    if (value !== undefined && !(value === null && list.at(-1)?.[1] === null)) list.push([line.zeit, value]);
  }
  return list;
}

/** Whom the page thanks for the numbers. seite/pegel.js says the same. */
const COURTESY = "Mit freundlicher Genehmigung der Stadt Oelde";

export const pegel = {
  every: 300, keep: 900, optional: true,
  credit: { name: "Sensoren in Oelde", url: "https://www.oelde.de/", courtesy: COURTESY, used: "Messwerte für Wasserstand, Wetter und Bodenfeuchte" },
  about: `Sensoren: eigene Messgeräte für Wasserstand, Wetter und Bodenfeuchte in Oelde. Sie senden über das Funknetz <a href="https://www.thethingsnetwork.org/" rel="noopener">The Things Network</a>, und ein eigenes Programm hebt ihre Messungen in einer Datenbank bei Cloudflare in der EU auf. Darin steht nichts über Besucher. Ihr Browser fragt nur diese Seite, das Funknetz erfährt nichts von Ihnen`,
  /** The last day of each sensor by its id: `[time, what it measured]`, the oldest first, with null from when on it could not measure. */
  async load(get, now, notes, env) {
    if (!env?.VERLAUF) throw new Error("The database VERLAUF isn't connected");
    const all = Object.values(DEVICES), ids = (some) => JSON.stringify(some.map(({ device }) => device)), lines = new Map(all.map(({ device }) => [device, []]));
    const { results } = await env.VERLAUF.prepare(ASK).bind(ids(all), now - SPAN, now - KEPT, ids(all.filter(({ decoded }) => decoded))).all();
    for (const line of results) lines.get(line.sensor).push(line);
    return Object.fromEntries(Object.entries(DEVICES).map(([id, device]) => [id, seriesOf(device, lines.get(device.device))]));
  },
};
