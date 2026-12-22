const CACHE_NAME = "triphisab-v1";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(APP_SHELL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", e => {
  const url = e.request.url;
  // Let Firestore API requests bypass SW cache so Firestore offline persistence handles sync
  if (url.includes("firestore.googleapis.com") || url.includes("firebase")) {
    if (!url.includes("gstatic.com")) return;
  }
  e.respondWith(
    fetch(e.request)
      .then(res => {
        if (e.request.method === "GET" && res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
        }
        return res;
      })
      .catch(() => caches.match(e.request).then(r => r || caches.match("./index.html")))
  );
});
