const CACHE_NAME = "optimus-shell-v2";
const SHELL_FILES = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest",
  "./icon-180.png",
  "./icon-192.png",
  "./icon-512.png",
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith("optimus-shell-") && key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  const shellUrl = new URL("./", self.registration.scope);
  if (!url.pathname.startsWith(shellUrl.pathname)) return;

  const isShellAsset = SHELL_FILES.some(file => new URL(file, self.registration.scope).href === url.href);
  if (request.mode !== "navigate" && !isShellAsset) return;
  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response.ok) {
        const cache = await caches.open(CACHE_NAME);
        const key = request.mode === "navigate" ? new URL("./index.html", self.registration.scope) : request;
        await cache.put(key, response.clone());
      }
      return response;
    } catch (error) {
      const key = request.mode === "navigate" ? new URL("./index.html", self.registration.scope) : request;
      const cached = await caches.match(key);
      if (cached) return cached;
      throw error;
    }
  })());
});
