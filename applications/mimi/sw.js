const CACHE = "mimi-fly-letters-v8";
const CORE = [
  "/applications/mimi/",
  "/km-companion.js?v=3",
  "/km-activity-progress.js?v=arabic-corner-1",
  "/applications/mimi/manifest.webmanifest",
  "/applications/mimi/game-navigation.css?v=letters-2",
  "/applications/lis-arabe/data.js?v=play-1",
  "/applications/arabe/parcours.js?v=1",
  "/mon-mimi/nunito-latin.woff2",
  "/applications/arabe/naskh.woff2",
  "/applications/mimi/letter-school.css?v=1",
  "/applications/mimi/letter-lessons.js?v=1",
  "/applications/mimi/letter-school.js?v=1",
  "/applications/mimi/letter-guide.js?v=3",
  "/km-activity-return.js?v=family-nav-2",
  "/applications/mimi/assets/mimi-flight-cycle-8f.webp",
  "/applications/mimi/assets/mimi-waddle-cycle-8f.webp",
  "/applications/mimi/assets/mimi-world-parallax-background.webp"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(CORE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith("mimi-fly-") && key !== CACHE).map((key) => caches.delete(key)))));
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  // Byte-range responses (notably mobile audio) cannot be cached as complete files.
  if (event.request.headers.has("range")) return;
  if (event.request.mode === "navigate") {
    event.respondWith(fetch(event.request).then((response) => {
      const copy = response.clone(); caches.open(CACHE).then((cache) => cache.put("/applications/mimi/", copy)); return response;
    }).catch(() => caches.match("/applications/mimi/")));
    return;
  }
  event.respondWith(caches.match(event.request).then((cached) => cached ?? fetch(event.request).then((response) => {
    const copy = response.clone(); caches.open(CACHE).then((cache) => cache.put(event.request, copy)); return response;
  })));
});
