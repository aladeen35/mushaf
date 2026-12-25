/* Khulood 3.0.0: offline cache. Network first, so updates arrive; cache when offline. */
const V = "khulood-3.0.0";
const SHELL = ["./","index.html","css/app.css","js/app.js","js/android-tts.js","firebase-config.js","manifest.webmanifest","about.html","privacy.html","data/book.js","data/quran.js","data/hadith.js","data/extra.js","img/khulood-logo.webp","img/khulood-emblem.webp","img/bushra-tech.webp","vendor/d3.min.js","vendor/topojson-client.min.js","vendor/countries-50m.json","fonts/readex-pro-arabic-wght-normal.woff2","fonts/readex-pro-latin-wght-normal.woff2","fonts/noto-naskh-arabic-arabic-400-normal.woff2","fonts/noto-naskh-arabic-arabic-500-normal.woff2","fonts/noto-naskh-arabic-arabic-600-normal.woff2","fonts/noto-naskh-arabic-arabic-700-normal.woff2","fonts/noto-naskh-arabic-latin-400-normal.woff2","fonts/amiri-arabic-400-normal.woff2","fonts/amiri-arabic-700-normal.woff2","fonts/amiri-latin-400-normal.woff2","fonts/amiri-quran-arabic-400-normal.woff2"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { const cp = r.clone(); caches.open(V).then((c) => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
