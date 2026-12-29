// A page of its own for the phone in someone's hand, because nobody can try a compass out on a computer. It shows what the phone
// says beside what the map makes of it, and records it for ortung.test.mjs. Nothing leaves the phone unless someone shares the file.
import { askCompass, frontOf, sense, turnOf } from "../seite/ortung.js";

const $ = (id) => document.getElementById(id), whole = (n) => (Number.isFinite(n) ? `${Math.round(n)}°` : "nichts");
/** What to do while it records, and for how many seconds. */
const STEPS = [
  [7, "Das Handy hochkant halten, wie beim Lesen, und stehen bleiben."],
  [7, "Schnell eine Vierteldrehung nach rechts, mit dem ganzen Körper. Dann stehen bleiben."],
  [7, "Schnell wieder zurück. Dann stehen bleiben."],
  [7, "Das Handy aufrecht halten, wie beim Fotografieren."],
  [7, "Weiter nach hinten kippen, wie auf ein Flugzeug am Himmel."],
  [7, "Wieder halten wie beim Lesen."],
  [8, "Das Handy quer legen und halten wie beim Lesen."],
];
const DOUBT = { weak: "Kompass meldet noch nichts", unsure: "noch unsicher" };
let rows = null, since = 0, taken = 0;

const heard = ({ pose, doubt }, e) => {
  const turned = turnOf(), facing = pose && frontOf(pose), needle = e.webkitCompassHeading;
  for (const [id, way, by] of [["map", facing, 0], ["needle", needle, turned]]) {
    $(id).setAttribute("visibility", Number.isFinite(way) ? "visible" : "hidden");
    $(id).setAttribute("transform", `rotate(${-((way ?? 0) + by)})`);
  }
  const values = [["Blickrichtung der Karte", `${whole(facing)}${doubt ? `, ${DOUBT[doubt]}` : ""}`], ["Kompass des Handys", whole(needle)], ["Ungenau um bis zu", e.webkitCompassAccuracy < 0 ? "stellt sich ein" : whole(e.webkitCompassAccuracy)], ["Drehung, Neigung, Kippung", [e.alpha, e.beta, e.gamma].map(whole).join(" / ")], ["Bild gedreht um", whole(turned)]];
  $("values").innerHTML = values.map(([name, value]) => `<dt>${name}</dt><dd>${value}</dd>`).join("");
  // Twenty readings a second are enough, and keep the file small.
  if (!rows || e.timeStamp - taken < 48) return;
  since ||= e.timeStamp;
  taken = e.timeStamp;
  rows.push([Math.round(e.timeStamp - since), ...[e.alpha, e.beta, e.gamma, needle, e.webkitCompassAccuracy].map((n) => (Number.isFinite(n) ? n.toFixed(1) : "")), turned, facing?.toFixed(1), doubt].join(";"));
};

$("start").onclick = async () => {
  if (!(await askCompass())) return void ($("says").textContent = "Der Browser hat den Zugriff auf Bewegung und Ausrichtung abgelehnt. Die Seite schließen, neu öffnen und dann „Erlauben“ wählen.");
  sense(heard);
  $("says").textContent = "Der rote Pfeil soll immer nach Norden zeigen, egal wie das Handy gedreht oder geneigt wird.";
  $("start").hidden = true;
  // An `svg` has no `hidden` of its own.
  for (const id of ["rose", "key", "values", "measure", "note"]) $(id).removeAttribute("hidden");
};

$("measure").onclick = async () => {
  $("measure").hidden = $("share").hidden = true;
  rows = [];
  since = taken = 0;
  const awake = await navigator.wakeLock?.request("screen").catch(() => null);
  for (const [i, [seconds, text]] of STEPS.entries()) {
    rows.push(`# ${i + 1}: ${text}`);
    for (let left = seconds; left > 0; left--) { $("says").textContent = `${i + 1} von ${STEPS.length}: ${text} Noch ${left} s.`; await new Promise((done) => setTimeout(done, 1000)); }
  }
  void awake?.release();
  const system = /OS (\d+[_\d]*)|Android \d+/.exec(navigator.userAgent)?.[0] ?? "unbekannt";
  const text = [`Kompass, ${system.replaceAll("_", ".")}`, "ms;alpha;beta;gamma;Kompass;Genauigkeit;Bild gedreht;Karte;Zweifel", ...rows].join("\n");
  rows = null;
  $("says").textContent = "Fertig. Die Aufzeichnung lässt sich jetzt teilen oder in Dateien sichern.";
  $("measure").hidden = $("share").hidden = false;
  $("measure").textContent = "Noch einmal aufzeichnen";
  $("share").onclick = async () => {
    const file = new File([text], "kompass.txt", { type: "text/plain" });
    if (navigator.canShare?.({ files: [file] })) return void (await navigator.share({ files: [file] }).catch(() => {}));
    const url = URL.createObjectURL(file);
    Object.assign(document.createElement("a"), { href: url, download: file.name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
};
