// Service worker de Vacaciones
// - Primero intenta descargar de internet (así siempre ves la última versión);
//   solo si no hay conexión usa la copia guardada.
// - Seguridad: solo guarda y sirve archivos de la propia app (carpeta /vacaciones/) en su propia caché
//   «vacaciones-…»; nunca toca ni lee las cachés de otras apps de carlosmera10.github.io.
// - Si cambias este archivo o cualquier archivo de la app, sube el número de CACHE.
const CACHE = "vacaciones-v6";
const FILES = ["./", "index.html", "app.js", "theme.js", "styles.css", "app.webmanifest", "icon-192.png", "icon-512.png"];
const SCOPE = new URL(self.registration.scope).pathname; // p. ej. /vacaciones/

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k.startsWith("vacaciones-") && k !== CACHE).map(k => caches.delete(k))
  )));
  self.clients.claim();
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Solo archivos propios: mismo origen y dentro de la carpeta de la app. Lo demás (GitHub, otras apps) no se toca.
  if (url.origin !== location.origin || !url.pathname.startsWith(SCOPE)) return;
  if (url.pathname.endsWith("/sw.js")) return;

  e.respondWith(
    fetch(req, { cache: "no-store" })
      .then(res => {
        if (res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.open(CACHE).then(c =>
        c.match(req, { ignoreSearch: true }).then(r => r || (req.mode === "navigate" ? c.match("index.html") : undefined))
      ).then(r => r || Response.error()))
  );
});
