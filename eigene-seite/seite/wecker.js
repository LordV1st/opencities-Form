// Waits in the browser of whoever runs the page, also while the inbox is closed, and shows that a letter came. The knock itself is
// empty, see live/melden.js, so these words are all that it ever says.
self.addEventListener("push", (e) => e.waitUntil(self.registration.showNotification("Neue Nachricht im Eingang", { body: "Zum Lesen antippen.", icon: "/eingang.png", tag: "eingang", renotify: true, lang: "de" })));
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  // An inbox that was open before this program came counts too, or a second one would ask for the password again.
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((pages) => {
    const open = pages.find(({ url }) => url.startsWith(self.registration.scope));
    open?.postMessage("look");
    return open ? open.focus() : self.clients.openWindow(self.registration.scope);
  }));
});
