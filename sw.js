// FOCO: opens without internet and never leaves anyone stuck on an old version.
// Data sync (JSONBin) always goes straight to the network.
const CACHE = "foco-v57";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192-n6.png", "icon-512-n6.png", "icon-maskable-512-n11.png", "icon-96-n6.png", "apple-touch-icon-n6.png", "favicon-48-n6.png", "favicon-32-n6.png", "icon-n6.svg", "letra/manrope.woff2", "letra/space-grotesk.woff2"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" }))))); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => /^foco-/.test(k) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// the page asks the new version to take over (button "Actualizar")
self.addEventListener("message", (e) => { if (e.data === "skip-waiting") self.skipWaiting(); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;           // JSONBin, fonts: straight to the network
  // the install card (name, logos) always comes from the network, so installing never picks up an old logo
  if (u.pathname.endsWith("/manifest.webmanifest")) { e.respondWith(fetch(e.request, { cache: "no-cache" }).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request).then((r) => r || Response.error()))); return; }
  // the saved copy opens at once, with or without signal; the network copy is fetched behind it and is the one used
  // next time. When sw.js changes, the "Actualizar" banner appears as always
  const nav = e.request.mode === "navigate", key = nav ? "index.html" : e.request;
  const net = fetch(nav ? new Request("index.html", { cache: "no-cache" }) : e.request).then(async (r) => { if (r.ok) { const copy = r.clone(); await (await caches.open(CACHE)).put(key, copy); } return r; });
  e.waitUntil(net.catch(() => {}));
  e.respondWith(caches.open(CACHE).then((c) => c.match(key)).then((r) => r || net).catch(() => (nav ? caches.match("index.html").then((r) => r || Response.error()) : Response.error())));
});
// Avisos: llegan aunque la app esté cerrada.
self.addEventListener("push", (e) => {
  let o = {}; try { o = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(String(o.t || "FOCO"), { body: String(o.b || ""), icon: "icon-192-n6.png", badge: "favicon-48-n6.png", tag: "foco-" + (o.k || "x"), lang: "es", vibrate: [120, 60, 120] }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((cs) => { for (const c of cs) if (c.url.startsWith(self.registration.scope) && "focus" in c) return c.focus(); return self.clients.openWindow("./"); }));
});
