/* Agent Vahagn PWA service worker.
   Caches only the small app shell. The large animated-background chunk
   files (bg-*.js) and music are deliberately NOT cached: they are tens of
   MB and would blow the storage quota / slow install. */
"use strict";
var CACHE = "agent-vahagn-shell-v4";
var SHELL = [
  "/", "/index.html", "/agent-vahagn.html", "/features.html",
  "/downloads.html", "/directory.html", "/privacy.html", "/contact.html",
  "/changelog.html", "/404.html", "/styles.css", "/anim.js",
  "/site-extras.js", "/checker.js", "/manifest.webmanifest"
];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(SHELL.map(function (u) {
      return c.add(u).catch(function () { /* one miss must not fail install */ });
    }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; /* translate etc: network */
  if (/^\/bg-.*\.js$/.test(url.pathname)) return;    /* huge chunks: network */
  if (req.mode === "navigate") {
    /* Network-first for pages so visitors always get the newest build. */
    e.respondWith(fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) {
        return hit || caches.match("/index.html");
      });
    }));
    return;
  }
  /* Network-first for assets too: cache-first hid every fix on
     Android Brave (Arin 2026-12-30). Cache is offline fallback only. */
  e.respondWith(fetch(req).then(function (res) {
    if (res.ok) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
    }
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true });
  }));
});
