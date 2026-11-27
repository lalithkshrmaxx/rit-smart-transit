// Service Worker for RIT Smart Transit PWA
const CACHE_NAME = 'rit-transit-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Handle notification click: bring user back to the app
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow('/');
      }
    })
  );
});

// Handle background push event if configured with FCM or WebPush
self.addEventListener('push', (event) => {
  let data = { title: '🚌 RIT Bus Alert', body: 'Your bus is approaching!' };
  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body,
    icon: '/pwa-icon.svg',
    badge: '/pwa-icon.svg',
    vibrate: [300, 100, 300, 100, 300],
    tag: 'bus-approaching-alert',
    renotify: true,
    data: data.data || {},
  };

  event.waitUntil(self.registration.showNotification(data.title, options));
});
