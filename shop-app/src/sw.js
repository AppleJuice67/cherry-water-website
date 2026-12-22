// Offline support: the whole app is saved on the device after the first visit.
//
// The build (vite.config.ts) fills in the two values below and publishes this file
// as /sw.js. Because they change with every new version, the browser notices the
// update and saves the complete new version, not only the pages that get opened.
const CACHE = "cherry-water-__BUILD_ID__"

const FILES = ["__BUILD_FILES__"]

const SHELL = "/index.html"

// Save one file. Files in /assets/ have a unique name for each version of their
// content, so one that is already on the device does not need downloading again.
async function save(cache, url) {
  const saved = url.startsWith("/assets/") ? await caches.match(url) : undefined

  const response = saved ?? (await fetch(new Request(url, { cache: "reload" })))

  // Stop here on any error, so a half-saved version never replaces a working one.
  if (!response.ok) throw new Error(`Could not save ${url} (${response.status})`)

  await cache.put(url, response)
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)

      try {
        await Promise.all(FILES.map((url) => save(cache, url)))
      } catch (error) {
        await caches.delete(CACHE)

        throw error
      }

      await self.skipWaiting()
    })(),
  )
})

// Keep this version and the one before it: a page that was open during the update
// still needs its old files. Anything older is removed.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const older = (await caches.keys()).filter(
        (key) => key.startsWith("cherry-water-") && key !== CACHE,
      )

      await Promise.all(older.slice(0, -1).map((key) => caches.delete(key)))

      await self.clients.claim()
    })(),
  )
})

async function savedShell() {
  return (await caches.open(CACHE)).match(SHELL)
}

// Pages: use the network when it answers well and quickly, otherwise the saved copy.
// The saved copy is only written during install, so an error page can't replace it.
async function openPage(request) {
  const controller = new AbortController()

  const timer = setTimeout(() => controller.abort(), 3000)

  try {
    const response = await fetch(request, { signal: controller.signal })

    // Redirects, such as a Wi-Fi sign-in page, are left for the browser to follow.
    if (response.ok || response.type === "opaqueredirect") return response

    return (await savedShell()) ?? response
  } catch {
    return (await savedShell()) ?? Response.error()
  } finally {
    clearTimeout(timer)
  }
}

// Files: use the saved copy first, then the network.
async function openFile(request) {
  const cache = await caches.open(CACHE)

  const saved = (await cache.match(request)) ?? (await caches.match(request))

  if (saved) return saved

  const response = await fetch(request)

  if (response.ok) await cache.put(request, response.clone())

  return response
}

self.addEventListener("fetch", (event) => {
  const { request } = event

  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return

  event.respondWith(request.mode === "navigate" ? openPage(request) : openFile(request))
})
