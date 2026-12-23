const CACHE = "turnos-20261223-180406";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "no-cache" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.endsWith("/sw.js")) return;
  if (e.request.mode === "navigate") {
    const net = fetch(url.href, { cache: "no-cache" }).then(async r => {
      if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put("./", copy)).catch(() => {})); }
      return r.ok ? r : null;
    }).catch(() => null);
    const late = new Promise(done => setTimeout(done, 3000, null));
    const saved = () => caches.open(CACHE).then(c => c.match("./"));
    e.waitUntil(net);
    e.respondWith(Promise.race([net, late]).then(async r => r || (await saved()) || (await net) || Response.error()));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) cache.put(e.request, r.clone()); return r; }).catch(() => null);
    return hit || (await net) || cache.match("index.html");
  }));
});