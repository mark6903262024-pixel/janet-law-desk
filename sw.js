/* Service worker للنسخة المثبتة من اللوحة.
   الغرض: تفتح من غير نت، وتشتغل القوانين وقضاياي وحاسبة المواعيد.
   كل التطبيق جوه index.html (صفحة مشفّرة بتتفك على الجهاز)، فمفيش أي طلب شبكة غير الملفات الأساسية. */

const CACHE = 'janet-desk-202612271202-notranslate';
const CORE = [
    './',
    './index.html',
    './main-24cd850a.js',
    './app-app4.css',
    './manifest.webmanifest',
    './assets/icon-192.png',
    './assets/icon-512.png',
    './assets/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE);
        // ملف واحد فاشل ما يوقفش التثبيت كله
        await Promise.all(CORE.map((u) => cache.add(u).catch(() => {})));
        await self.skipWaiting();
    })());
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    let url;
    try { url = new URL(req.url); } catch { return; }
    if (url.origin !== self.location.origin) return;

    // التنقل: جرّب الشبكة، وحدّث النسخة المخزنة، وارجع للمخزنة لو مفيش نت
    if (req.mode === 'navigate') {
        event.respondWith((async () => {
            try {
                const fresh = await fetch(req);
                const cache = await caches.open(CACHE);
                cache.put('./index.html', fresh.clone());
                return fresh;
            } catch {
                const cache = await caches.open(CACHE);
                return (await cache.match('./index.html')) || (await cache.match('./')) || Response.error();
            }
        })());
        return;
    }

    // الباقي: المخزن الأول، وبعدين الشبكة
    event.respondWith((async () => {
        const cache = await caches.open(CACHE);
        const hit = await cache.match(req);
        if (hit) return hit;
        try {
            const fresh = await fetch(req);
            if (fresh && fresh.ok) cache.put(req, fresh.clone());
            return fresh;
        } catch {
            return Response.error();
        }
    })());
});
