/* Agent Vahagn PWA service worker.
   Caches only the small app shell. Background videos and music load
   from GitHub Releases and are deliberately NOT cached. */
"use strict";
var CACHE = "agent-vahagn-shell-v14-voicefix";
var SHELL = [
  "/", "/index.html", "/agent-vahagn.html", "/features.html",
  "/downloads.html", "/directory.html", "/privacy.html", "/contact.html",
  "/changelog.html", "/404.html", "/styles.css", "/anim.js",
  "/site-extras.js", "/agent-chat.js", "/local-models.js", "/piper-voices.js", "/piper-worker.js",
  "/local-model-worker.js", "/manifest.webmanifest",
  "/assets/icon.svg", "/globe-dog.webp"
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
