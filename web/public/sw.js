/* Candimate — service worker.
   The React build uses hashed file names, so nothing needs caching here. This worker's job is to
   replace the old one: it deletes the caches the previous version created, then stays out of the
   way (every request goes straight to the network). Keeping a fetch handler keeps the app installable. */

self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', () => {})
