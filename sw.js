const CACHE_NAME = "triphisab-v2";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js"
];

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.allSettled(
      APP_SHELL.map(async url => {
        try {
          const res = await fetch(url);
          if (res && (res.ok || res.type === "opaque")) {
            await cache.put(url, res.clone());
          }
        } catch {}
      })
    );
  })());
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = e.request.url;
  if (url.includes("firestore.googleapis.com") || (url.includes("firebase") && !url.includes("gstatic.com"))) {
    return;
  }

  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request)
        .then(res => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(c => c.put("./index.html", clone));
          return res;
        })
        .catch(() => caches.match("./index.html", { ignoreSearch: true }))
    );
    return;
  }

  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(cached => {
      const netFetch = fetch(e.request)
        .then(res => {
          if (res && (res.ok || res.type === "opaque")) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
          }
          return res;
        })
        .catch(() => cached);
      return cached || netFetch;
    })
  );
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  const upiUrl = e.notification.data && e.notification.data.upiUrl;
  e.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
      if (list.length > 0) {
        list[0].focus();
        if (upiUrl) list[0].postMessage({ type: "OPEN_UPI", upiUrl });
        return;
      }
      return clients.openWindow("./");
    })
  );
});
