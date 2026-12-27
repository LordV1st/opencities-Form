// What the builder and a page with live data both need to know about MobiData BW. It loads nothing, so it also runs outside of Node.

/** The feeds that know charging stations in North Rhine-Westphalia. */
export const FEEDS = ["ecomovement", "e_clearing_net", "wirelane", "chargecloud", "enbw"].map((s) => `datex2_${s}`);
/** A charging point's number as every source can be compared by: DE*WLN*EP001745 and DEWLNEP001745 are the same one. */
export const numberOf = (id) => id.replace(/[\s*]/g, "").toUpperCase();
