// Offline support: the whole app is saved on the device after the first visit.
const CACHE = "cherry-water-v1"

const BASE_FILES = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/favicon.svg",
  "/icon-192.png",
  "/icon-512.png",
]

// Save the app shell and every built file (listed in precache.json at build time).
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)

      let files = BASE_FILES

      try {
        const response = await fetch("/precache.json", { cache: "no-store" })

        if (response.ok) files = files.concat(await response.json())
      } catch {
        // Offline during install: the runtime cache below will fill in later.
      }

      await cache.addAll(files)

      await self.skipWaiting()
    })(),
  )
})

// Remove caches from older versions.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key !== CACHE) await caches.delete(key)
      }

      await self.clients.claim()
    })(),
  )
})

// Pages: use the network when it answers quickly, otherwise the saved copy.
// Files: use the saved copy first, then the network.
self.addEventListener("fetch", (event) => {
  const { request } = event

  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE)

        try {
          const controller = new AbortController()

          const timer = setTimeout(() => controller.abort(), 3000)

          const response = await fetch(request, { signal: controller.signal })

          clearTimeout(timer)

          cache.put("/index.html", response.clone())

          return response
        } catch {
          return (await cache.match("/index.html")) ?? (await cache.match("/")) ?? Response.error()
        }
      })(),
    )

    return
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE)

      const saved = await cache.match(request)

      if (saved) return saved

      const response = await fetch(request)

      if (response.ok) cache.put(request, response.clone())

      return response
    })(),
  )
})
