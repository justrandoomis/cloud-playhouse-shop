// Imported by the Workbox service worker. Remove only obsolete Cute Smile caches.
self.addEventListener('activate', (event) => {
  event.waitUntil(Promise.all(
    ['cute-smile-v1', 'cute-smile-images-v1', 'supabase-images'].map(name => caches.delete(name))
  ));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window' });
    const existing = windows.find(client => client.visibilityState === 'visible') ?? windows[0];
    if (existing) return existing.focus();
    return self.clients.openWindow('/');
  })());
});
