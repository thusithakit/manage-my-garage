// Service Worker for Manage My Garage PWA background push notifications

self.addEventListener("push", (event) => {
  let data = { title: "Weekly Mileage Check 🚗", body: "Time to log your vehicle expenses!" };

  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data = { title: "Weekly Mileage Check 🚗", body: event.data.text() };
    }
  }

  const options = {
    body: data.body,
    icon: "/icons/icon-192x192.png",
    badge: "/icons/icon-192x192.png",
    vibrate: [100, 50, 100],
    data: {
      url: data.clickAction || "/",
    },
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const urlToOpen = new URL(event.notification.data?.url || "/", self.location.origin).href;

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      // Focus if window is already open
      for (const client of windowClients) {
        if (client.url === urlToOpen && "focus" in client) {
          return client.focus();
        }
      }
      // Open new window otherwise
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});
