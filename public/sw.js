self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting())
})

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim())
})

// Network only. Chrome needs a fetch handler before it will install the site as an app.
self.addEventListener("fetch", () => {})
