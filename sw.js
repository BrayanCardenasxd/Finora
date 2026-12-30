const CACHE = "finora-13";
const FILES = ["./", "index.html", "app.css", "app.js", "report.js", "parser.js", "icons.js", "manifest.webmanifest", "finora-180.png", "finora-512.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "billete.jpg", "config.js", "firebase.js", "nube.js"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("finora-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => clients.claim()));
});
// Copia guardada primero (abre sin internet); se actualiza por detrás cuando hay señal.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  // Los logos vienen de otros sitios: se guardan aparte para verlos sin internet.
  if (new URL(e.request.url).origin !== location.origin) {
    if (e.request.destination !== "image") return;
    e.respondWith(caches.open("logos").then(async (c) => (await c.match(e.request)) || fetch(e.request).then((r) => {
      if (r.ok || r.type === "opaque") c.put(e.request, r.clone()).catch(() => {});
      return r;
    })));
    return;
  }
  const fresh = fetch(e.request).then(async (r) => {
    if (r.ok) await (await caches.open(CACHE)).put(e.request, r.clone());
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));
  // La configuración se pide primero a internet para que un cambio se note de una vez.
  if (e.request.url.endsWith("/config.js")) return e.respondWith(fresh.catch(() => caches.match(e.request)));
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit || fresh));
});
