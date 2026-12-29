// Cuts the wind turbines near one city out of the list of permits that North Rhine-Westphalia keeps, for turbines.mjs. Its server doesn't answer every data center, so this runs in a browser.
// Open https://www.opengeodata.nrw.de/produkte/umwelt_klima/energie/ee/, paste this file into the console and call `copy(await permits([431600, 5732500, 450400, 5751300]))` with the west, south, east and north end of the map in meters (EPSG:25832). Then save the clipboard as `turbine-permits.json` in the folder of the place, and run `npm run turbines`.
// The list also has the numbers of the files at the authorities. They stay out, because nobody needs them on a map.

const PAGE = "https://www.opengeodata.nrw.de/produkte/umwelt_klima/energie/ee/", LIST = `${PAGE}Anlagen-Genehmigungsmonitoring-NRW_EPSG25832_Excel.xlsx`, SHEET = "Anlagendaten im GenMon";
/** Which column of the list becomes what here. */
const COLUMNS = { id: "Anlagen_ID", kind: "Antragsart", asked: "Datum_Antragseingang", permit: "Datum_Genehmigungsbescheid", first: "Datum_Genehmigungsbescheid_Erstantrag", refused: "Datum_Ablehnung", withdrawn: "Datum_Ruecknahme", east: "UTM_32_Ost", north: "UTM_32_Nord", kw: "Leistung_kW", hub: "Nabenhoehe_m", rotor: "Rotordurchmesser_m", type: "Anlagentyp" };
const DAYS = ["asked", "permit", "first", "refused", "withdrawn"];

/** Reads the files in an Excel file, which is a zip archive, by their names. */
function archive(bytes) {
  const v = new DataView(bytes.buffer), files = {};
  let end = bytes.length - 22;
  while (v.getUint32(end, true) !== 0x06054b50) end--;
  for (let i = 0, at = v.getUint32(end + 16, true); i < v.getUint16(end + 10, true); i++) {
    const [name, extra, note] = [28, 30, 32].map((k) => v.getUint16(at + k, true));
    files[new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + name))] = { method: v.getUint16(at + 10, true), packed: v.getUint32(at + 20, true), at: v.getUint32(at + 42, true) };
    at += 46 + name + extra + note;
  }
  return async (name) => {
    const { method, packed, at } = files[name], from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = new Blob([bytes.subarray(from, from + packed)]).stream();
    return new DOMParser().parseFromString(await new Response(method ? raw.pipeThrough(new DecompressionStream("deflate-raw")) : raw).text(), "text/xml");
  };
}

/** The permits and applications within a box, as the text of `turbine-permits.json`. */
async function permits([west, south, east, north]) {
  const read = archive(new Uint8Array(await (await fetch(LIST)).arrayBuffer())), all = (xml, tag) => [...xml.getElementsByTagName(tag)];
  const words = all(await read("xl/sharedStrings.xml"), "si").map((si) => si.textContent), sheets = all(await read("xl/workbook.xml"), "sheet"), links = all(await read("xl/_rels/workbook.xml.rels"), "Relationship");
  const table = async (name) => {
    const id = sheets.find((s) => s.getAttribute("name") === name).getAttribute("r:id"), xml = await read(`xl/${links.find((l) => l.getAttribute("Id") === id).getAttribute("Target")}`);
    return all(xml, "row").map((row) => Object.fromEntries(all(row, "c").map((c) => { const text = c.getElementsByTagName("v")[0]?.textContent; return [c.getAttribute("r").replace(/\d+/, ""), text === undefined ? null : c.getAttribute("t") === "s" ? words[text].trim() : Number(text)]; })));
  };
  const state = (await table("Vorwort")).flatMap(Object.values).join(" ").match(/Datenstand (\d\d)\.(\d\d)\.(\d{4})/), [head, ...rows] = await table(SHEET);
  const at = Object.fromEntries(Object.entries(COLUMNS).map(([name, column]) => { const found = Object.keys(head).find((c) => head[c] === column); if (!found) throw new Error(`The list has no column ${column} anymore.`); return [name, found]; }));
  // Excel counts the days from the end of 1899.
  const dayOf = (n) => (typeof n === "number" ? new Date(Date.UTC(1899, 11, 30 + n)).toISOString().slice(0, 10) : null);
  const found = rows.map((row) => Object.fromEntries(Object.entries(at).map(([name, c]) => [name, DAYS.includes(name) ? dayOf(row[c]) : row[c] ?? null])))
    .filter((r) => r.east >= west && r.east <= east && r.north >= south && r.north <= north)
    // Whoever gives up a change still has the first permit.
    .filter((r) => r.first || !(r.refused || r.withdrawn))
    .map(({ east: x, north: y, kind, permit, first, refused, withdrawn, ...r }) => JSON.stringify({ ...r, permit: first ?? permit, ...(kind === "Repowering" && { replaces: true }), utm: [x, y] }))
    .sort();
  return `{\n  "source": "LANUK NRW, Genehmigungsmonitoring Windenergie",\n  "license": "Datenlizenz Deutschland Zero 2.0",\n  "url": "${PAGE}",\n  "read": "${new Date().toISOString().slice(0, 10)}",\n  "state": "${state.slice(1).reverse().join("-")}",\n  "permits": [\n${found.map((r) => `    ${r}`).join(",\n")}\n  ]\n}\n`;
}
