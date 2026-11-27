// Service worker for the Little Sky clock.
// Phones (Android Chrome and home-screen apps on iPhone) can only show
// notifications through a service worker, so the page sends them here.

self.addEventListener("install", function () {
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(self.clients.claim());
});

// A push from the server at a matching time. Works even when the page is closed.
self.addEventListener("push", function (event) {
  var data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { /* not JSON */ }
  var title = data.title || "I love you 💙";
  var options = {
    body: data.body || "",
    tag: "love-" + (data.time || Date.now()),
    icon: "icon.svg",
    badge: "icon.svg"
  };
  event.waitUntil(Promise.all([
    self.registration.showNotification(title, options),
    // Let any open page update its counter straight away.
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
      list.forEach(function (c) { c.postMessage({ type: "love", count: data.count }); });
    })
  ]));
});

// Tapping the notification brings the clock page back into view.
self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if ("focus" in list[i]) return list[i].focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow("./");
    })
  );
});
