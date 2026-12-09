// Retire the initial cache-based worker. New releases do not register a worker.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('heckle-')).map(key => caches.delete(key))))
    .then(() => self.registration.unregister())
));
