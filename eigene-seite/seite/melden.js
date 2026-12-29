// The switch in the inbox that lets this device say when a letter comes. On an iPhone and iPad that only works from the Home
// Screen, so in Safari it says how to get there. live/melden.js sends the news, and wecker.js shows it.
import { make } from "./bau.js";

const KEYS = { name: "ECDSA", namedCurve: "P-256" }, SCOPE = "/eingang";
const able = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
/** An iPad says that it is a Mac, but no Mac has a screen to touch. */
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
/** What it means here when live/post.js says no. */
const WHY = { 409: "Es melden sich schon zehn Geräte. Erst eines davon ausschalten, dann geht es hier.", 502: "Der Dienst für Mitteilungen nimmt dieses Gerät gerade nicht an. Bitte später noch einmal versuchen." };
const address = async () => (await navigator.serviceWorker.getRegistration(SCOPE))?.pushManager.getSubscription();
/** Whether news reach this device. The browser and the storage at Cloudflare both have to know it, and the storage may have been emptied since. */
const joined = async (ask) => { const mine = await address(); return Boolean(mine) && (await (await ask(`geraet?${new URLSearchParams({ endpoint: mine.endpoint })}`)).json()).joined; };

/** Lets this device join in. The device makes its own keys, so nobody has to set anything up for it at Cloudflare. */
const join = async (ask) => {
  await navigator.serviceWorker.register("/wecker.js", { scope: SCOPE });
  const { pushManager } = await navigator.serviceWorker.ready, pair = await crypto.subtle.generateKey(KEYS, true, ["sign", "verify"]);
  await (await pushManager.getSubscription())?.unsubscribe();
  const mine = await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: await crypto.subtle.exportKey("raw", pair.publicKey) });
  try { await ask("geraet", "POST", JSON.stringify({ endpoint: mine.endpoint, key: await crypto.subtle.exportKey("jwk", pair.privateKey) })); } catch (error) { await mine.unsubscribe(); throw error; }
};
const leave = async (ask) => {
  const mine = await address();
  await mine?.unsubscribe();
  if (mine) await ask("geraet", "DELETE", JSON.stringify({ endpoint: mine.endpoint }));
};

/** Fills `box` with the switch. `ask` puts a question to live/post.js, `tell` says something above it, and `failed` why something didn't work. */
export async function bell(box, { ask, tell, failed }) {
  const show = (text, name, press) => {
    const button = name && make("button", name, { onclick: async () => {
      button.disabled = true;
      tell("");
      try { await press(); box.querySelector("button")?.focus(); } catch (error) { button.disabled = false; failed(error, WHY); }
    } });
    box.replaceChildren(make("p", text), ...(button ? [button] : []));
    box.hidden = false;
  };
  const off = (text = "Dieses Gerät kann sich melden, wenn eine neue Nachricht kommt.") => show(text, "Mitteilungen einschalten", async () => {
    // The first thing after the press, because Safari only asks then.
    if ((await Notification.requestPermission()) !== "granted") return stands();
    await join(ask);
    on("Eingeschaltet. Zur Probe kommt gleich eine Mitteilung, auch wenn keine neue Nachricht da ist.");
  });
  const on = (text = "Dieses Gerät meldet sich, wenn eine neue Nachricht kommt. Bis sie in der Liste steht, kann es eine Minute dauern.") => show(text, "Mitteilungen ausschalten", async () => { await leave(ask); off("Ausgeschaltet."); });
  const shut = () => show("Mitteilungen sind für den Eingang gesperrt. Erlauben lassen sie sich in den Einstellungen des Geräts oder des Browsers unter „Mitteilungen“.");
  const stands = async () => (Notification.permission === "denied" ? shut() : (await joined(ask)) ? on() : off());
  if (!able) return show(apple ? "Mitteilungen bei neuen Nachrichten gibt es vom Home-Bildschirm aus: auf „Teilen“ tippen, dann auf „Zum Home-Bildschirm“, und den Eingang von dort öffnen." : "Dieser Browser kann nicht melden, wenn eine neue Nachricht kommt.");
  return stands();
}
