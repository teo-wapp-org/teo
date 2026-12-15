// Service Worker de Teo PWA (#101):
// - Estrategia network-first: nunca sirve datos autenticados cacheados ni respuestas de API obsoletas.
// - Precache solo de íconos de marca y respuesta limpia sin conexión para navegaciones.
// - Listo para recibir eventos `push` y abrir el caso correspondiente al tocar la notificación.
const CACHE_NAME = "teo-static-v1";
const STATIC_ASSETS = ["/brand/icon-192.png", "/brand/icon-512.png", "/brand/logo-oscuro.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Solo cachear íconos estáticos de /brand/
  if (url.pathname.startsWith("/brand/")) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req)),
    );
    return;
  }

  // Navegaciones HTML: siempre red primero; fallback offline amigable si se corta el internet
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(
        () =>
          new Response(
            `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sin conexión · Teo</title><style>body{font-family:system-ui,sans-serif;background:#0B1F3A;color:#F5F8FC;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px;text-align:center}main{max-width:360px}button{margin-top:16px;background:#00D97E;color:#0B1F3A;border:0;border-radius:10px;padding:10px 18px;font-weight:700;cursor:pointer}</style></head><body><main><h1>Sin conexión a internet</h1><p>Teo sigue atendiendo a tus clientes desde la nube. Reintenta cuando recuperes la señal.</p><button onclick="location.reload()">Reintentar</button></main></body></html>`,
            { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } },
          ),
      ),
    );
  }
});

self.addEventListener("push", (event) => {
  const payload = (() => {
    try {
      return event.data ? event.data.json() : {};
    } catch {
      return { title: "Teo", body: event.data?.text() || "Tienes una actualización en tu panel." };
    }
  })();

  const title = payload.title || "Teo";
  const options = {
    body: payload.body || "Nuevo aviso en tu comercio.",
    icon: "/brand/icon-192.png",
    badge: "/brand/icon-192.png",
    data: { url: payload.url || "/app" },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || "/app";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const c of clients) {
        if ("focus" in c && c.url.includes(target)) return c.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow(target);
      return undefined;
    }),
  );
});
