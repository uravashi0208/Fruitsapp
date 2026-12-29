/// <reference lib="webworker" />
/* eslint-disable no-restricted-globals */
/**
 * PWA service worker (Workbox, injected by CRA's build).
 *   • App shell + all hashed JS/CSS are precached → instant repeat visits, works offline
 *   • Navigation requests fall back to the cached index.html (client-side routing)
 *   • Product images: cache-first (30 days, max 80)      • Catalogue/settings: stale-while-revalidate
 *   • Auth, orders, payments, admin and every non-GET request are NEVER cached
 */
import { clientsClaim } from 'workbox-core';
import { precacheAndRoute, createHandlerBoundToURL } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { StaleWhileRevalidate, CacheFirst } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';

declare const self: ServiceWorkerGlobalScope;

clientsClaim();
precacheAndRoute(self.__WB_MANIFEST);

// SPA navigations → index.html (except file-like paths and the API/docs)
registerRoute(
  ({ request, url }: { request: Request; url: URL }) =>
    request.mode === 'navigate' && !/\.[a-z0-9]+$/i.test(url.pathname) && !url.pathname.startsWith('/api'),
  createHandlerBoundToURL(process.env.PUBLIC_URL + '/index.html'),
);

registerRoute(
  ({ request, url }: { request: Request; url: URL }) => request.destination === 'image' && url.origin === self.location.origin,
  new CacheFirst({ cacheName: 'vf-images', plugins: [new ExpirationPlugin({ maxEntries: 80, maxAgeSeconds: 30 * 24 * 3600 })] }),
);

registerRoute(
  ({ request, url }: { request: Request; url: URL }) =>
    request.method === 'GET' && /\/api\/(products|categories|settings|sliders)(\/|\?|$)/.test(url.pathname),
  new StaleWhileRevalidate({ cacheName: 'vf-catalogue', plugins: [new ExpirationPlugin({ maxEntries: 60, maxAgeSeconds: 24 * 3600 })] }),
);

// Let the page ask a waiting worker to take over (used by the "update available" flow)
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
