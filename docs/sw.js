'use strict';
// Bump RELEASE when changing any app-shell asset.
const RELEASE = '1';
const prefix = 'word-flasher:' + self.registration.scope + ':';
const name = prefix + RELEASE;
const root = new URL('./', self.location);
const urls = ['./','./index.html','./style.css','./app.js','./manifest.webmanifest','./apple-touch-icon.png','./icon-192.png','./icon-512.png'].map(p => new URL(p, root).href);
const assets = new Set(urls);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(name);
    await cache.addAll(urls.map(url => new Request(url, {cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys()).filter(k => k.startsWith(prefix) && k !== name).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== root.origin) return;
  const shellNavigation = request.mode === 'navigate' && (url.pathname === root.pathname || url.pathname === root.pathname + 'index.html');
  // Cache only static application files. Never cache entered messages or arbitrary requests.
  if (!shellNavigation && !assets.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(name);
    return (await cache.match(shellNavigation ? root.href : url.href)) || fetch(request);
  })());
});
