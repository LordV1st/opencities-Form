// What the networks report about each charging point on the map, through MobiData BW. The times are those of the reports.

/** The edges of the map, as far as places/de/oelde/place.json reaches. A test compares them. */
export const EDGES = { lat_min: 51.7717, lat_max: 51.8795, lon_min: 8.0571, lon_max: 8.2315 };
/** The feeds that know stations in this map. */
const FEEDS = ["ecomovement", "e_clearing_net", "wirelane", "chargecloud", "enbw"].map((s) => `datex2_${s}`);
const HOME = "https://api.mobidata-bw.de/ocpdb/api";
const SAYS = { AVAILABLE: "free", CHARGING: "busy", BLOCKED: "busy", RESERVED: "busy", OUTOFORDER: "off", INOPERATIVE: "off" };
/** A feed that heard nothing for an hour is stuck. A point that said nothing for 30 days may have lost its connection. Milliseconds. */
const STUCK = 3_600_000, SILENT = 30 * 86_400_000;

/** The same number is written with and without stars. */
const numberOf = (id) => id.replace(/[\s*]/g, "").toUpperCase();

/** Each point's last report by its number: what it said, when, and why it no longer counts, if so. */
export function reportsOf(locations, sources, now) {
  const heard = new Map(sources.items.map((s) => [s.uid, Date.parse(s.realtime_data_updated_at)])), out = {};
  for (const l of locations.items) for (const pool of l.charging_pool ?? []) for (const e of pool.evses ?? []) {
    const said = SAYS[e.status], at = Date.parse(e.status_last_updated), feed = heard.get(l.source);
    if (!said || !Number.isFinite(at)) continue;
    out[numberOf(e.evse_id)] = { said, at, ...(!(now - feed < STUCK) ? { old: "feed" } : now - at > SILENT ? { old: "point" } : {}) };
  }
  return out;
}

export const laden = {
  every: 60, keep: 600,
  about: `Ladesäulen: <a href="https://mobidata-bw.de/pages/datenschutz" rel="noopener">MobiData BW</a>, betrieben von der NVBW – Nahverkehrsgesellschaft Baden-Württemberg mbH, Rosensteinstraße 37B, 70191 Stuttgart`,
  async load(get, now) {
    const [locations, sources] = await Promise.all([get(`${HOME}/ocpi/3.0/locations?${new URLSearchParams({ ...EDGES, limit: "500", source_uids: FEEDS.join(",") })}`), get(`${HOME}/public/v1/sources`)]);
    return reportsOf(locations, sources, now);
  },
};
