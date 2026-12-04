/* Service Worker MON BUDGET — Notifications en arrière-plan (application fermée) */
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Réception d'une notification Push (Firebase Cloud Messaging / Web Push) même app fermée
self.addEventListener('push', (event) => {
  let payload = {
    title: 'MON BUDGET',
    body: 'Nouvelle notification de votre budget.',
    url: '/',
  };

  if (event.data) {
    try {
      const json = event.data.json();
      const notif = json.notification || json.data || json;
      payload = {
        title: notif.title || payload.title,
        body: notif.body || payload.body,
        url: (json.data && json.data.url) || '/',
      };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/icon.svg',
      badge: '/icon.svg',
      tag: 'mon-budget-push',
      renotify: true,
      data: { url: payload.url },
    })
  );
});

// Ouvre ou ramène l'application au premier plan lorsqu'on clique sur la notification
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientsList) => {
      for (const client of clientsList) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
