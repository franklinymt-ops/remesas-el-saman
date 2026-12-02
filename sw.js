// Service worker — Remesas El Samán
// Guarda la "cáscara" de la página para abrir rápido/offline.
// Las tasas (Apps Script y tipos de cambio) NUNCA se guardan: siempre van a la red.
const CACHE = "elsaman-v2";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./logo-192.webp", "./logo-512.webp"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Solo archivos de este mismo sitio; APIs externas pasan directo a la red
  if (url.origin !== location.origin) return;

  // Página: red primero (siempre la versión nueva), caché si no hay internet
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put("./index.html", copy));
        return res;
      }).catch(() => caches.match("./index.html"))
    );
    return;
  }

  // Íconos y manifest: caché primero
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
