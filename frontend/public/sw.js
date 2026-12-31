// Opens Tripmate without internet, using what this phone saw last.
// Names match src/lib/offline.ts. Documents are saved by src/lib/files.ts.
const PAGES = "tripmate-pages";
const STATIC = "tripmate-static";
const DATA = "tripmate-data";
const MAX_STATIC = 300;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/_next/static/")) event.respondWith(fromPhoneFirst(event));
  else if (request.mode === "navigate") event.respondWith(openPage(event, url));
  // Links to private files run out in minutes, so they are never saved.
  else if (url.pathname.startsWith("/api/") && !/\/(file|screenshot)$|^\/api\/dev\//.test(url.pathname)) {
    event.respondWith(latest(event));
  }
});

/** Code files never change under the same name. */
async function fromPhoneFirst(event) {
  const cache = await caches.open(STATIC);
  const saved = await cache.match(event.request);
  if (saved) return saved;
  const res = await fetch(event.request);
  if (res.ok) {
    const copy = res.clone();
    event.waitUntil(
      cache.put(event.request, copy).then(async () => {
        const all = await cache.keys();
        for (const old of all.slice(0, Math.max(0, all.length - MAX_STATIC))) await cache.delete(old);
      }),
    );
  }
  return res;
}

async function openPage(event, url) {
  const cache = await caches.open(PAGES);
  try {
    const res = await fetch(event.request);
    if (res.ok && !res.redirected) event.waitUntil(cache.put(url.pathname, res.clone()));
    return res;
  } catch {
    return (
      (await cache.match(url.pathname)) ??
      new Response(
        "<!doctype html><meta name=viewport content='width=device-width'><title>Offline</title><body style='font:17px/1.5 system-ui;margin:0;padding:25vh 24px;text-align:center;background:#faf8f5;color:#1f2a2c'><h1 style='font-size:24px'>You’re offline</h1><p>This page isn’t saved on this phone yet.</p><p><a style='color:#14736b;font-weight:700' href='/'>My trips</a></p>",
        { headers: { "content-type": "text/html; charset=utf-8" } },
      )
    );
  }
}

async function latest(event) {
  const { request } = event;
  try {
    const res = await fetch(request);
    const cache = await caches.open(DATA);
    if (res.ok) event.waitUntil(cache.put(request.url, res.clone()));
    // Removed, or not theirs any more.
    else if ([401, 403, 404].includes(res.status)) event.waitUntil(cache.delete(request.url));
    return res;
  } catch (error) {
    const saved = await (await caches.open(DATA)).match(request.url);
    if (saved) return saved;
    throw error;
  }
}
