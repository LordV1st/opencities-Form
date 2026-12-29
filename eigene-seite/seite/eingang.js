// The inbox at /eingang, for whoever runs the page: the letters that visitors sent, each with its photos and the spot on the map.
// Nothing on the map leads here. The password goes along with every question and is kept nowhere. What strangers wrote is only
// ever shown as text, and their pictures only as JPEG.
import { $, link, make } from "./bau.js";
import { keyOf, KINDS, noteOf, unpack, whenOf } from "./brief.js";
import { bell } from "./melden.js";
import { zipOf } from "./zip.js";

let key = "";
const tell = (text) => { $("told").textContent = text; };
const ask = async (path, method = "GET", body) => {
  const answer = await fetch(`/post/${path}`, { method, body, headers: { Authorization: key } });
  if (!answer.ok) throw Object.assign(new Error(`${answer.status}`), { status: answer.status });
  return answer;
};
/** Why something didn't work, in words that help. */
const WHY = {
  401: "Dieses Passwort stimmt nicht.", 404: "Diese Nachricht ist nicht mehr da.", 429: "Zu viele falsche Versuche. In einer Stunde geht es wieder.",
  502: "Der Dienst für Mitteilungen nimmt dieses Gerät gerade nicht an. Bitte später noch einmal versuchen.",
  503: "Der Eingang ist noch nicht eingerichtet, oder der Speicher bei Cloudflare antwortet gerade nicht. Wie man ihn einrichtet, steht in README.md unter „Der Eingang für Nachrichten“.",
};
const failed = (error) => { console.warn(error); tell(WHY[error.status] ?? "Keine Verbindung. Bitte noch einmal versuchen."); };
const count = (n) => (n === 1 ? "1 Foto" : `${n} Fotos`);

/** The letters that have been in the list. A deleted one stays among them, because the storage may name it for another minute. */
const seen = new Set();
/** Puts the letters that are new on top, and leaves the others as they are. */
const show = (list) => {
  const fresh = list.filter(({ id }) => !seen.has(id));
  tell(seen.size || fresh.length ? "" : "Noch keine Nachrichten.");
  $("letters").prepend(...fresh.sort((a, b) => b.at - a.at).map((it) => {
    seen.add(it.id);
    const li = make("li"), open = make("button", "Öffnen", { onclick: () => unfold(it, li, open) });
    li.append(make("h2", KINDS[it.kind].name), make("p", [whenOf(it.at), ...(it.photos ? [count(it.photos)] : []), it.spot].filter(Boolean).join(" · "), { className: "when" }), ...(it.start ? [make("p", it.start.length < 100 ? it.start : `${it.start} …`, { className: "start" })] : []), open);
    return li;
  }));
};
/** Takes a letter apart into its words and its pictures, each with its name, what it shows and its file. Nothing else of it stays in memory. */
const fetched = async (id) => {
  const { words, photos, map } = unpack(new Uint8Array(await (await ask(id)).arrayBuffer())), file = (bytes) => new Blob([bytes], { type: "image/jpeg" });
  return { words, photos: photos.length, pictures: [...photos.map((bytes, i) => [`foto-${i + 1}.jpg`, `Foto ${i + 1}`, file(bytes)]), ...(map ? [["karte.jpg", "Bild der Karte mit der Stelle", file(map)]] : [])] };
};
/** Shows all of a letter in place of its button. */
const unfold = async (it, li, open) => {
  open.disabled = true;
  try {
    const { words, photos, pictures } = await fetched(it.id), { text, email, spot } = words, links = pictures.map(([, , file]) => URL.createObjectURL(file)), row = make("div", "", { className: "row" }), shots = make("div", "", { className: "shots" });
    // A press makes a picture as wide as the page. The app on the Home Screen has no other window to show it in.
    shots.append(...pictures.map(([, alt], i) => {
      const large = make("button", "", { type: "button", onclick: () => large.setAttribute("aria-pressed", String(large.classList.toggle("large"))) });
      large.setAttribute("aria-pressed", "false");
      large.append(make("img", "", { src: links[i], alt }));
      return large;
    }));
    const load = make("button", "Herunterladen", { className: "lead", onclick: async () => {
      const files = await Promise.all(pictures.map(async ([name, , file]) => [name, new Uint8Array(await file.arrayBuffer())])), zip = new File([zipOf([["Angaben.txt", noteOf(words, { photos, time: it.at, home: location.origin })], ...files], it.at)], `oelde-post-${it.id}.zip`, { type: "application/zip" });
      // An app on the Home Screen of an iPhone can't put away files by itself, but the sheet for sharing can.
      if (matchMedia("(display-mode: standalone)").matches && navigator.canShare?.({ files: [zip] })) return void navigator.share({ files: [zip] }).catch((error) => { if (error.name !== "AbortError") failed(error); });
      const href = URL.createObjectURL(zip);
      make("a", "", { href, download: zip.name }).click();
      setTimeout(() => URL.revokeObjectURL(href), 60_000);
    } });
    row.append(load);
    if (spot?.view) row.append(Object.assign(link("Stelle auf der Karte", `/#${spot.view}`), { className: "button" }));
    if (email) row.append(make("a", `Antworten an ${email}`, { className: "button", href: `mailto:${email}` }));
    // The first press only asks, so that no letter is gone by mistake.
    const drop = make("button", "Löschen", { onclick: async () => {
      if (drop.textContent === "Löschen") { drop.textContent = "Wirklich löschen?"; return void setTimeout(() => { drop.textContent = "Löschen"; }, 5000); }
      drop.disabled = true;
      try { await ask(it.id, "DELETE"); li.remove(); links.forEach((href) => URL.revokeObjectURL(href)); tell("Gelöscht. In der Liste kann die Nachricht noch bis zu einer Minute auftauchen."); } catch (error) { drop.disabled = false; failed(error); }
    } });
    row.append(drop);
    li.querySelector(".start")?.remove();
    open.replaceWith(...(text ? [make("p", text, { className: "text" })] : []), ...(pictures.length ? [shots] : []), row);
    load.focus();
    tell("");
  } catch (error) { open.disabled = false; failed(error); }
};
const look = async () => show((await (await ask("alle")).json()).letters);
$("enter").onsubmit = async (e) => {
  e.preventDefault();
  key = keyOf($("key").value);
  tell("Wird geöffnet …");
  try { await look(); $("enter").hidden = true; $("key").value = ""; await bell($("bell"), { ask, tell, failed }); } catch (error) { failed(error); }
};
// Whoever comes back to the open inbox, such as after a notification, finds what has come meanwhile.
document.addEventListener("visibilitychange", () => { if (!document.hidden && $("enter").hidden) look().catch(failed); });
