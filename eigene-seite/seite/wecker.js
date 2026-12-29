// Waits in the browser of whoever runs the page, also while the inbox is closed, and shows that a letter came. The knock itself is
// empty, see live/melden.js, so these words are all that it ever says.
self.addEventListener("push", (e) => e.waitUntil(self.registration.showNotification("Neue Nachricht im Eingang", { body: "Zum Lesen antippen.", icon: "/eingang.png", tag: "eingang", renotify: true, lang: "de" })));
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const [open] = await self.clients.matchAll({ type: "window" });
    await (open ? open.focus() : self.clients.openWindow("/eingang"));
  })());
});
